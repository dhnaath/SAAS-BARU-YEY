import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import {
  MusicCollection,
  MusicEnergy,
  MusicTrackRecord,
} from "./types";
import {
  createMusicId,
  parseDurationToSeconds,
} from "./musicLibraryUtils";

const LEGACY_TRACKS_KEY = "aio_music_tracks_v1";
const LEGACY_MIGRATION_FLAG = "music_library_t03_migrated_v1";

interface LegacyMusicTrack {
  id?: string;
  title?: string;
  artist?: string;
  album?: string;
  playlist?: string;
  duration?: string;
  durationSeconds?: number;
  bpm?: number;
  energy?: string;
  isLiked?: boolean;
}

function mapLegacyCollection(raw?: string): MusicCollection {
  if (raw === "Deep Work") return "Deep Work";
  if (raw === "Lo-Fi Beats") return "Lo-Fi Beats";
  if (raw === "Klasik & Piano") return "Klasik & Piano";
  if (raw === "Synthwave Sprint") return "Synthwave Sprint";
  if (raw === "Nature Ambient") return "Nature Ambient";
  if (raw === "Skor & Sinematik") return "Skor & Sinematik";
  if (raw === "Lisensi Produksi") return "Lisensi Produksi";
  return "Deep Work";
}

function mapLegacyEnergy(raw?: string): MusicEnergy {
  if (raw === "High") return "High";
  if (raw === "Medium") return "Medium";
  return "Low";
}

function readSafeLegacyTracks(): MusicTrackRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG) === "1") return [];
    const sanitized = loadSanitizedLocalCollection<LegacyMusicTrack>(
      LEGACY_TRACKS_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.tracks
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    return sanitized
      .filter(
        (t) => t && typeof t.title === "string" && t.title.trim().length > 0
      )
      .map((t) => {
        const parsedSec =
          typeof t.duration === "string"
            ? parseDurationToSeconds(t.duration)
            : 0;
        const durationSeconds =
          parsedSec > 0
            ? parsedSec
            : typeof t.durationSeconds === "number" && t.durationSeconds > 0
              ? Math.round(t.durationSeconds)
              : 0;
        return {
          id: t.id || createMusicId("trk"),
          title: t.title!.trim(),
          artist: (t.artist || "Artis Belum Dicatat").trim(),
          album: (t.album || "").trim(),
          collection: mapLegacyCollection(t.playlist),
          status: "Aktif",
          energy: mapLegacyEnergy(t.energy),
          license: "Pribadi / Streaming",
          durationSeconds,
          bpm:
            typeof t.bpm === "number" && t.bpm > 0 && t.bpm <= 300
              ? Math.round(t.bpm)
              : null,
          isLiked: Boolean(t.isLiked),
          tags: [],
          productionNotes: "",
          cueNotes: [],
          createdAt: now,
          updatedAt: now,
        };
      });
  } catch {
    return [];
  }
}

interface MusicLibraryState {
  tracks: MusicTrackRecord[];
  upsertTrack: (track: MusicTrackRecord) => void;
  deleteTrack: (id: string) => void;
  replaceTracks: (tracks: MusicTrackRecord[]) => void;
}

const INITIAL_TRACKS: MusicTrackRecord[] = [];

export const useMusicLibraryStore = create<MusicLibraryState>()(
  persist(
    (set) => ({
      tracks: INITIAL_TRACKS,
      upsertTrack: (track) =>
        set((state) => {
          const exists = state.tracks.some((t) => t.id === track.id);
          return {
            tracks: exists
              ? state.tracks.map((t) => (t.id === track.id ? track : t))
              : [track, ...state.tracks],
          };
        }),
      deleteTrack: (id) =>
        set((state) => ({
          tracks: state.tracks.filter((t) => t.id !== id),
        })),
      replaceTracks: (tracks) => set({ tracks }),
    }),
    {
      name: "music-library-t03-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.tracks.length === 0) {
          const migrated = readSafeLegacyTracks();
          if (migrated.length > 0) {
            state.replaceTracks(migrated);
          }
        }
      },
    }
  )
);
