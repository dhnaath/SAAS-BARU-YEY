import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import { CreativeIdeaRecord, IdeaCategory, IdeaStage } from "./types";

const LEGACY_IDEAS_STORAGE_KEY = "wira_ideas_lab_v2";
const LEGACY_MIGRATION_FLAG_KEY = "creative_ideas_v2_migrated_from_v1";

interface LegacyIdeaItem {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  stage?: string;
  impact?: "Tinggi" | "Sedang" | "Rendah";
  effort?: "Mudah" | "Sedang" | "Kompleks";
  votes?: number;
  isStarred?: boolean;
  tags?: string[];
  checklist?: Array<{ id: string; text: string; done: boolean }>;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

function mapLegacyCategory(cat?: string): IdeaCategory {
  if (cat === "Produk & Layanan") return "Produk & Layanan";
  if (cat === "Strategi Bisnis") return "Strategi Bisnis";
  if (cat === "Efisiensi Operasional") return "Operasional";
  if (cat === "Pemasaran & Konten") return "Kampanye & Konten";
  if (cat === "R&D & Teknologi") return "R&D & Teknologi";
  return "Desain & Brand";
}

function mapLegacyStage(stage?: string): IdeaStage {
  if (stage === "Brainstorming") return "Brainstorming";
  if (stage === "Riset & Validasi") return "Riset & Validasi";
  if (stage === "Prototipe / Eksperimen") return "Prototipe";
  if (stage === "Siap Eksekusi") return "Siap Eksekusi";
  if (stage === "Selesai / Terwujud") return "Terwujud";
  if (stage === "Arsip") return "Arsip";
  return "Brainstorming";
}

function readSafeLegacyUserIdeas(): CreativeIdeaRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG_KEY) === "1") {
      return [];
    }
    const sanitized = loadSanitizedLocalCollection<LegacyIdeaItem>(
      LEGACY_IDEAS_STORAGE_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.ideas
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG_KEY, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    return sanitized
      .filter((item) => item && typeof item.title === "string" && item.title.trim().length > 0)
      .map((item) => {
        const impactScore =
          item.impact === "Tinggi" ? 9 : item.impact === "Rendah" ? 4 : 7;
        const feasibilityScore =
          item.effort === "Mudah" ? 9 : item.effort === "Kompleks" ? 4 : 7;
        const now = new Date().toISOString();
        return {
          id: item.id,
          title: item.title!.trim(),
          category: mapLegacyCategory(item.category),
          stage: mapLegacyStage(item.stage),
          targetAudience: "",
          summary: (item.description ?? "").trim(),
          tags: Array.isArray(item.tags) ? item.tags.filter(Boolean) : [],
          impactScore,
          noveltyScore: 7,
          feasibilityScore,
          baseHours: 8,
          baseBudget: 0,
          validationDays: 14,
          notes: (item.notes ?? "").trim(),
          experiments: Array.isArray(item.checklist)
            ? item.checklist.map((c) => ({
                id: c.id,
                activity: c.text,
                hours: 0,
                cost: 0,
                done: Boolean(c.done),
              }))
            : [],
          votes: typeof item.votes === "number" ? item.votes : 0,
          isStarred: Boolean(item.isStarred),
          createdAt: item.createdAt ?? now,
          updatedAt: item.updatedAt ?? now,
        };
      });
  } catch {
    return [];
  }
}

interface CreativeIdeasState {
  ideas: CreativeIdeaRecord[];
  saveIdea: (record: CreativeIdeaRecord) => void;
  deleteIdea: (id: string) => void;
  toggleStar: (id: string) => void;
  upvoteIdea: (id: string) => void;
  replaceIdeas: (records: CreativeIdeaRecord[]) => void;
}

const INITIAL_IDEAS: CreativeIdeaRecord[] = [];

export const useCreativeIdeasStore = create<CreativeIdeasState>()(
  persist(
    (set) => ({
      ideas: INITIAL_IDEAS,
      saveIdea: (record) =>
        set((state) => {
          const exists = state.ideas.some((i) => i.id === record.id);
          return {
            ideas: exists
              ? state.ideas.map((i) => (i.id === record.id ? record : i))
              : [record, ...state.ideas],
          };
        }),
      deleteIdea: (id) =>
        set((state) => ({
          ideas: state.ideas.filter((i) => i.id !== id),
        })),
      toggleStar: (id) =>
        set((state) => ({
          ideas: state.ideas.map((i) =>
            i.id === id ? { ...i, isStarred: !i.isStarred } : i
          ),
        })),
      upvoteIdea: (id) =>
        set((state) => ({
          ideas: state.ideas.map((i) =>
            i.id === id ? { ...i, votes: i.votes + 1 } : i
          ),
        })),
      replaceIdeas: (records) => set({ ideas: records }),
    }),
    {
      name: "creative-ideas-t07-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // One-time safe migration of non-seed user records from legacy localStorage key
        if (state.ideas.length === 0) {
          const migrated = readSafeLegacyUserIdeas();
          if (migrated.length > 0) {
            state.replaceIdeas(migrated);
          }
        }
      },
    }
  )
);
