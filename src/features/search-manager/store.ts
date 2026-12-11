import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords, filterExactSeedRecordsByKey } from "../../core/legacySeed";
import { LEGACY_SEARCH_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  SearchIndexItem,
  SearchResult,
  SearchFilter,
  SavedSearch,
  SearchSynonym,
} from "./types";

interface SearchStore {
  index: SearchIndexItem[];
  savedSearches: SavedSearch[];
  synonyms: SearchSynonym[];
  recentQueries: string[];

  // Actions
  search: (query: string, filters?: SearchFilter) => { results: SearchResult[]; latencyMs: number };
  recordRecentQuery: (query: string) => void;
  saveSearch: (name: string, queryText: string, filters: SearchFilter) => void;
  deleteSavedSearch: (id: string) => void;
  reindexAll: () => void;
  addSynonym: (term: string, synonyms: string[]) => void;
}

const INITIAL_INDEX: SearchIndexItem[] = [];

const INITIAL_SAVED_SEARCHES: SavedSearch[] = [];

const INITIAL_SYNONYMS: SearchSynonym[] = [
  { id: "syn-1", term: "dod", synonyms: ["definition of done", "acceptance criteria", "requirements"] },
  { id: "syn-2", term: "rbac", synonyms: ["role based access control", "permissions", "roles"] },
  { id: "syn-3", term: "bug", synonyms: ["incident", "issue", "defect", "error"] },
];

export const useSearchStore = create<SearchStore>()(
  persist(
    (set, get) => ({
      index: INITIAL_INDEX,
      savedSearches: INITIAL_SAVED_SEARCHES,
      synonyms: INITIAL_SYNONYMS,
      recentQueries: [],

      search: (query, filters) => {
        const start = performance.now();
        const state = get();
        const cleanQ = query.trim().toLowerCase();

        if (!cleanQ && (!filters || Object.keys(filters).length === 0)) {
          return { results: [], latencyMs: 0 };
        }

        // Expand query with synonyms
        const queryTerms = cleanQ.split(/\s+/).filter(Boolean);
        const expandedTerms = new Set<string>(queryTerms);
        state.synonyms.forEach((syn) => {
          if (queryTerms.includes(syn.term.toLowerCase())) {
            syn.synonyms.forEach((s) => expandedTerms.add(s.toLowerCase()));
          }
        });

        // Filter and score index items
        const results: SearchResult[] = [];

        state.index.forEach((item) => {
          // Source app filter
          if (filters?.sourceApps && filters.sourceApps.length > 0) {
            if (!filters.sourceApps.includes(item.sourceApp)) return;
          }
          // Entity type filter
          if (filters?.entityTypes && filters.entityTypes.length > 0) {
            if (!filters.entityTypes.includes(item.entityType)) return;
          }
          // Tags filter
          if (filters?.tags && filters.tags.length > 0) {
            const hasTag = filters.tags.some((t) => item.tags.includes(t));
            if (!hasTag) return;
          }

          // Relevance scoring
          let score = 0;
          const highlights: string[] = [];

          if (cleanQ) {
            let matched = false;
            expandedTerms.forEach((term) => {
              if (item.title.toLowerCase().includes(term)) {
                score += 10;
                matched = true;
                highlights.push(term);
              }
              if (item.content.toLowerCase().includes(term)) {
                score += 4;
                matched = true;
                highlights.push(term);
              }
              if (item.tags.some((t) => t.toLowerCase().includes(term))) {
                score += 6;
                matched = true;
                highlights.push(term);
              }
            });

            if (!matched) return;
          } else {
            score = 1;
          }

          if (item.scoreBoost) {
            score *= item.scoreBoost;
          }

          // Snippet creation
          const snippet = item.content.slice(0, 160) + (item.content.length > 160 ? "..." : "");

          results.push({
            entityType: item.entityType,
            entityId: item.entityId,
            sourceApp: item.sourceApp,
            title: item.title,
            snippet,
            relevanceScore: Math.round(score * 10) / 10,
            highlights: Array.from(new Set(highlights)),
            metadata: item.metadata,
          });
        });

        results.sort((a, b) => b.relevanceScore - a.relevanceScore);

        const end = performance.now();
        return {
          results,
          latencyMs: Math.round((end - start) * 10) / 10,
        };
      },

      recordRecentQuery: (query) => {
        const cleanQ = query.trim().toLowerCase();
        if (!cleanQ) return;
        set((s) => {
          if (s.recentQueries[0] === cleanQ) return s;
          return {
            recentQueries: [cleanQ, ...s.recentQueries.filter((q) => q !== cleanQ)].slice(0, 10),
          };
        });
      },

      saveSearch: (name, queryText, filters) => {
        const newSaved: SavedSearch = {
          id: `sav-${Date.now()}`,
          userId: "u-self",
          name,
          queryText,
          filters,
          notifyOnNewResults: false,
          createdAt: new Date().toISOString().split("T")[0],
        };
        set((state) => ({ savedSearches: [...state.savedSearches, newSaved] }));
      },

      deleteSavedSearch: (id) => {
        set((state) => ({ savedSearches: state.savedSearches.filter((s) => s.id !== id) }));
      },

      reindexAll: () => {
        set((state) => ({
          index: state.index.map((item) => ({
            ...item,
            indexedAt: new Date().toISOString(),
          })),
        }));
      },

      addSynonym: (term, syns) => {
        const newSyn: SearchSynonym = {
          id: `syn-${Date.now()}`,
          term,
          synonyms: syns,
        };
        set((state) => ({ synonyms: [...state.synonyms, newSyn] }));
      },
    }),
    {
      name: "ecosystem-search-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<SearchStore>;
        return {
          ...state,
          index: filterExactSeedRecords(Array.isArray(state.index) ? state.index : [], LEGACY_SEARCH_SEED_FINGERPRINTS.index),
          savedSearches: filterExactSeedRecords(Array.isArray(state.savedSearches) ? state.savedSearches : [], LEGACY_SEARCH_SEED_FINGERPRINTS.savedSearches),
          recentQueries: filterExactSeedRecordsByKey(Array.isArray(state.recentQueries) ? state.recentQueries : [], (q) => q, LEGACY_SEARCH_SEED_FINGERPRINTS.recentQueries),
        } as SearchStore;
      },
    }
  )
);
