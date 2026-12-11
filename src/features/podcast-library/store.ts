import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import {
  PodcastCategory,
  PodcastEpisodeRecord,
} from "./types";
import { createPodcastId } from "./podcastLibraryUtils";

const LEGACY_PODCASTS_KEY = "aio_podcasts_v1";
const LEGACY_MIGRATION_FLAG = "podcast_library_t03_migrated_v1";

interface LegacyPodcastItem {
  id?: string;
  title?: string;
  showName?: string;
  host?: string;
  duration?: string;
  durationSeconds?: number;
  category?: string;
  audioUrl?: string;
  description?: string;
  date?: string;
  isBookmarked?: boolean;
}

function mapLegacyCategory(raw?: string): PodcastCategory {
  if (raw === "Strategi") return "Strategi";
  if (raw === "M&A & Finansial") return "M&A & Finansial";
  if (raw === "Teknologi") return "Teknologi";
  if (raw === "Leadership") return "Leadership";
  if (raw === "Ekonomi") return "Ekonomi";
  if (raw === "Desain & Produk") return "Desain & Produk";
  if (raw === "Produksi Audio") return "Produksi Audio";
  return "Strategi";
}

function parseLegacyDurationMinutes(
  durationText?: string,
  durationSeconds?: number
): number {
  if (typeof durationText === "string") {
    const match = durationText.match(/\d+/);
    if (match) {
      const parsed = Number(match[0]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  if (typeof durationSeconds === "number" && durationSeconds > 0) {
    return Math.round(durationSeconds / 60);
  }
  return 0;
}

function readSafeLegacyPodcasts(): PodcastEpisodeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG) === "1") return [];
    const sanitized = loadSanitizedLocalCollection<LegacyPodcastItem>(
      LEGACY_PODCASTS_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.episodes
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    return sanitized
      .filter(
        (ep) => ep && typeof ep.title === "string" && ep.title.trim().length > 0
      )
      .map((ep) => ({
        id: ep.id || createPodcastId("pod"),
        title: ep.title!.trim(),
        showName: (ep.showName || "Acara Podcast").trim(),
        host: (ep.host || "").trim(),
        category: mapLegacyCategory(ep.category),
        status: "Antrean",
        platform: "Arsip Lokal",
        durationMinutes: parseLegacyDurationMinutes(
          ep.duration,
          ep.durationSeconds
        ),
        listenedMinutes: 0,
        publishedDate: (ep.date || now.slice(0, 10)).trim(),
        audioUrl: ep.audioUrl?.trim() || undefined,
        isBookmarked: Boolean(ep.isBookmarked),
        tags: [],
        summary: (ep.description || "").trim(),
        keyTakeaways: "",
        chapterNotes: [],
        createdAt: now,
        updatedAt: now,
      }));
  } catch {
    return [];
  }
}

interface PodcastLibraryState {
  episodes: PodcastEpisodeRecord[];
  upsertEpisode: (episode: PodcastEpisodeRecord) => void;
  deleteEpisode: (id: string) => void;
  replaceEpisodes: (episodes: PodcastEpisodeRecord[]) => void;
}

const INITIAL_EPISODES: PodcastEpisodeRecord[] = [];

export const usePodcastLibraryStore = create<PodcastLibraryState>()(
  persist(
    (set) => ({
      episodes: INITIAL_EPISODES,
      upsertEpisode: (episode) =>
        set((state) => {
          const exists = state.episodes.some((e) => e.id === episode.id);
          return {
            episodes: exists
              ? state.episodes.map((e) => (e.id === episode.id ? episode : e))
              : [episode, ...state.episodes],
          };
        }),
      deleteEpisode: (id) =>
        set((state) => ({
          episodes: state.episodes.filter((e) => e.id !== id),
        })),
      replaceEpisodes: (episodes) => set({ episodes }),
    }),
    {
      name: "podcast-library-t03-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.episodes.length === 0) {
          const migrated = readSafeLegacyPodcasts();
          if (migrated.length > 0) {
            state.replaceEpisodes(migrated);
          }
        }
      },
    }
  )
);
