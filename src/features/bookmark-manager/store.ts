import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_BOOKMARK_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import { Bookmark, Folder, Tag, LinkCheck, Collection, BookmarkStatus } from "./types";

interface BookmarkStore {
  bookmarks: Bookmark[];
  folders: Folder[];
  tags: Tag[];
  linkChecks: LinkCheck[];
  collections: Collection[];
  selectedFolderId: string | null;
  selectedTag: string | null;

  // Actions
  addBookmark: (bookmark: Omit<Bookmark, "id" | "addedAt">) => void;
  updateBookmark: (id: string, updates: Partial<Bookmark>) => void;
  deleteBookmark: (id: string) => void;
  setBookmarkStatus: (id: string, status: BookmarkStatus) => void;
  moveBookmark: (id: string, folderId: string | null) => void;
  checkLink: (id: string) => Promise<boolean>;
  checkAllLinks: () => Promise<void>;
  
  // Folder Actions
  addFolder: (name: string, parentFolderId?: string | null) => void;
  updateFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  setSelectedFolderId: (id: string | null) => void;

  // Tag Actions
  addTag: (name: string, color?: string) => void;
  deleteTag: (id: string) => void;
  setSelectedTag: (tag: string | null) => void;

  // Collection Actions
  createCollection: (name: string, description: string, bookmarkIds: string[], isPublic?: boolean) => void;
  updateCollection: (id: string, updates: Partial<Collection>) => void;
  deleteCollection: (id: string) => void;
}

const INITIAL_FOLDERS: Folder[] = [
  { id: "f-root-1", name: "Engineering & Tech", parentFolderId: null, order: 1 },
  { id: "f-sub-11", name: "Frontend Architecture", parentFolderId: "f-root-1", order: 1 },
  { id: "f-sub-12", name: "Cloud & Microservices", parentFolderId: "f-root-1", order: 2 },
  { id: "f-root-2", name: "Keuangan & Valuasi", parentFolderId: null, order: 2 },
  { id: "f-sub-21", name: "Valuasi Bisnis", parentFolderId: "f-root-2", order: 1 },
  { id: "f-sub-22", name: "Analisis Sensitivitas", parentFolderId: "f-root-2", order: 2 },
  { id: "f-root-3", name: "Design & UX Research", parentFolderId: null, order: 3 },
  { id: "f-root-4", name: "Bacaan Nanti", parentFolderId: null, order: 4 },
];

const INITIAL_TAGS: Tag[] = [
  { id: "t-1", name: "react", color: "#3b82f6" },
  { id: "t-2", name: "typescript", color: "#6366f1" },
  { id: "t-3", name: "tailwind", color: "#06b6d4" },
  { id: "t-4", name: "valuasi", color: "#8b5cf6" },
  { id: "t-5", name: "research", color: "#ec4899" },
  { id: "t-6", name: "architecture", color: "#10b981" },
  { id: "t-7", name: "security", color: "#ef4444" },
  { id: "t-8", name: "performance", color: "#f59e0b" },
];

const INITIAL_BOOKMARKS: Bookmark[] = [];

const INITIAL_LINK_CHECKS: LinkCheck[] = [];

const INITIAL_COLLECTIONS: Collection[] = [];

export const useBookmarkStore = create<BookmarkStore>()(
  persist(
    (set, get) => ({
      bookmarks: INITIAL_BOOKMARKS,
      folders: INITIAL_FOLDERS,
      tags: INITIAL_TAGS,
      linkChecks: INITIAL_LINK_CHECKS,
      collections: INITIAL_COLLECTIONS,
      selectedFolderId: null,
      selectedTag: null,

      addBookmark: (data) => {
        const newBm: Bookmark = {
          ...data,
          id: `bm-${Date.now()}`,
          addedAt: new Date().toISOString(),
          status: data.status || "active",
        };
        set((state) => ({ bookmarks: [newBm, ...state.bookmarks] }));
      },

      updateBookmark: (id, updates) => {
        set((state) => ({
          bookmarks: state.bookmarks.map((bm) => (bm.id === id ? { ...bm, ...updates } : bm)),
        }));
      },

      deleteBookmark: (id) => {
        set((state) => ({
          bookmarks: state.bookmarks.filter((bm) => bm.id !== id),
          collections: state.collections.map((col) => ({
            ...col,
            bookmarkIds: col.bookmarkIds.filter((bId) => bId !== id),
          })),
        }));
      },

      setBookmarkStatus: (id, status) => {
        set((state) => ({
          bookmarks: state.bookmarks.map((bm) => (bm.id === id ? { ...bm, status } : bm)),
        }));
      },

      moveBookmark: (id, folderId) => {
        set((state) => ({
          bookmarks: state.bookmarks.map((bm) => (bm.id === id ? { ...bm, folderId } : bm)),
        }));
      },

      checkLink: async (id) => {
        const bm = get().bookmarks.find((b) => b.id === id);
        if (!bm) return false;

        const isBrokenTarget = bm.url.includes("broken") || bm.url.includes("legacy-docs") || bm.url.includes("invalid");
        const status = isBrokenTarget ? 404 : 200;
        const reachable = status === 200;

        const linkCheck: LinkCheck = {
          id: `lc-${Date.now()}`,
          bookmarkId: id,
          checkedAt: new Date().toISOString(),
          httpStatus: status,
          isReachable: reachable,
          responseTimeMs: Math.floor(Math.random() * 200) + 80,
        };

        set((state) => ({
          linkChecks: [linkCheck, ...state.linkChecks],
          bookmarks: state.bookmarks.map((b) =>
            b.id === id
              ? {
                  ...b,
                  lastCheckedAt: linkCheck.checkedAt,
                  status: reachable ? (b.status === "broken" ? "active" : b.status) : "broken",
                }
              : b
          ),
        }));

        return reachable;
      },

      checkAllLinks: async () => {
        const currentBookmarks = get().bookmarks;
        for (const bm of currentBookmarks) {
          await get().checkLink(bm.id);
        }
      },

      addFolder: (name, parentFolderId = null) => {
        const newFolder: Folder = {
          id: `f-${Date.now()}`,
          name,
          parentFolderId: parentFolderId || null,
          order: get().folders.length + 1,
        };
        set((state) => ({ folders: [...state.folders, newFolder] }));
      },

      updateFolder: (id, name) => {
        set((state) => ({
          folders: state.folders.map((f) => (f.id === id ? { ...f, name } : f)),
        }));
      },

      deleteFolder: (id) => {
        set((state) => ({
          folders: state.folders.filter((f) => f.id !== id && f.parentFolderId !== id),
          bookmarks: state.bookmarks.map((bm) => (bm.folderId === id ? { ...bm, folderId: null } : bm)),
          selectedFolderId: state.selectedFolderId === id ? null : state.selectedFolderId,
        }));
      },

      setSelectedFolderId: (id) => set({ selectedFolderId: id }),

      addTag: (name, color = "#3b82f6") => {
        const normalized = name.toLowerCase().trim();
        if (!normalized) return;
        if (get().tags.some((t) => t.name.toLowerCase() === normalized)) return;
        const newTag: Tag = { id: `t-${Date.now()}`, name: normalized, color };
        set((state) => ({ tags: [...state.tags, newTag] }));
      },

      deleteTag: (id) => {
        const tag = get().tags.find((t) => t.id === id);
        if (!tag) return;
        set((state) => ({
          tags: state.tags.filter((t) => t.id !== id),
          bookmarks: state.bookmarks.map((bm) => ({
            ...bm,
            tags: bm.tags.filter((t) => t !== tag.name),
          })),
          selectedTag: state.selectedTag === tag.name ? null : state.selectedTag,
        }));
      },

      setSelectedTag: (tag) => set({ selectedTag: tag }),

      createCollection: (name, description, bookmarkIds, isPublic = true) => {
        const newCol: Collection = {
          id: `col-${Date.now()}`,
          name,
          description,
          bookmarkIds,
          isPublic,
          ownerId: "current-user",
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ collections: [newCol, ...state.collections] }));
      },

      updateCollection: (id, updates) => {
        set((state) => ({
          collections: state.collections.map((col) => (col.id === id ? { ...col, ...updates } : col)),
        }));
      },

      deleteCollection: (id) => {
        set((state) => ({
          collections: state.collections.filter((col) => col.id !== id),
        }));
      },
    }),
    {
      name: "ecosystem-bookmark-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<BookmarkStore>;
        return {
          ...state,
          bookmarks: filterExactSeedRecords(Array.isArray(state.bookmarks) ? state.bookmarks : [], LEGACY_BOOKMARK_SEED_FINGERPRINTS.bookmarks),
          linkChecks: filterExactSeedRecords(Array.isArray(state.linkChecks) ? state.linkChecks : [], LEGACY_BOOKMARK_SEED_FINGERPRINTS.linkChecks),
          collections: filterExactSeedRecords(Array.isArray(state.collections) ? state.collections : [], LEGACY_BOOKMARK_SEED_FINGERPRINTS.collections),
        } as BookmarkStore;
      },
    }
  )
);
