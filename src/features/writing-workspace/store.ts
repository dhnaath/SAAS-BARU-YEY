import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import {
  WritingCategory,
  WritingManuscript,
  WritingStatus,
} from "./types";
import { createWritingId, markdownToBlocks } from "./writingWorkspaceUtils";

const LEGACY_WRITING_STORAGE_KEY = "aio_writing_documents_v1";
const LEGACY_MIGRATION_FLAG_KEY = "writing_workspace_t02_migrated_v1";

interface LegacyWritingDoc {
  id?: string;
  title?: string;
  client?: string;
  category?: string;
  status?: string;
  content?: string;
  updatedAt?: string;
}

function mapLegacyCategory(cat?: string): WritingCategory {
  if (cat === "Proposal") return "Proposal";
  if (cat === "Strategi") return "Strategi";
  if (cat === "Laporan") return "Laporan";
  if (cat === "SOP") return "Panduan & SOP";
  return "Artikel & Esai";
}

function mapLegacyStatus(status?: string): WritingStatus {
  if (status === "In Review") return "In Review";
  if (status === "Final") return "Final";
  return "Draft";
}

function readSafeLegacyUserManuscripts(): WritingManuscript[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG_KEY) === "1") {
      return [];
    }
    const sanitized = loadSanitizedLocalCollection<LegacyWritingDoc>(
      LEGACY_WRITING_STORAGE_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.docs
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG_KEY, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    return sanitized
      .filter(
        (d) =>
          d &&
          ((typeof d.title === "string" && d.title.trim().length > 0) ||
            (typeof d.content === "string" && d.content.trim().length > 0))
      )
      .map((d) => ({
        id: d.id || createWritingId("ms"),
        title: (d.title || "Naskah Tanpa Judul").trim(),
        subtitle: "",
        authorOrClient: (d.client || "Penulis").trim(),
        category: mapLegacyCategory(d.category),
        status: mapLegacyStatus(d.status),
        coverPreset: "none",
        tags: [],
        blocks: markdownToBlocks(d.content || ""),
        comments: [],
        createdAt: d.updatedAt || now,
        updatedAt: d.updatedAt || now,
      }));
  } catch {
    return [];
  }
}

interface WritingWorkspaceState {
  manuscripts: WritingManuscript[];
  upsertManuscript: (ms: WritingManuscript) => void;
  deleteManuscript: (id: string) => void;
  replaceManuscripts: (items: WritingManuscript[]) => void;
}

const INITIAL_MANUSCRIPTS: WritingManuscript[] = [];

export const useWritingWorkspaceStore = create<WritingWorkspaceState>()(
  persist(
    (set) => ({
      manuscripts: INITIAL_MANUSCRIPTS,
      upsertManuscript: (ms) =>
        set((state) => {
          const exists = state.manuscripts.some((item) => item.id === ms.id);
          return {
            manuscripts: exists
              ? state.manuscripts.map((item) => (item.id === ms.id ? ms : item))
              : [ms, ...state.manuscripts],
          };
        }),
      deleteManuscript: (id) =>
        set((state) => ({
          manuscripts: state.manuscripts.filter((item) => item.id !== id),
        })),
      replaceManuscripts: (items) => set({ manuscripts: items }),
    }),
    {
      name: "writing-workspace-t02-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.manuscripts.length === 0) {
          const migrated = readSafeLegacyUserManuscripts();
          if (migrated.length > 0) {
            state.replaceManuscripts(migrated);
          }
        }
      },
    }
  )
);
