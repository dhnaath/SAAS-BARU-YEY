import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import {
  FilmGenre,
  FilmPlatform,
  FilmRecord,
  FilmStatus,
} from "./types";
import { createFilmId } from "./filmLibraryUtils";

const LEGACY_MOVIES_KEY = "aio_movies_watchlist_v1";
const LEGACY_MIGRATION_FLAG = "film_library_t03_migrated_v1";

interface LegacyMovieItem {
  id?: string;
  title?: string;
  year?: number;
  genre?: string;
  status?: string;
  rating?: number;
  director?: string;
  platform?: string;
  takeaway?: string;
  runtime?: string;
}

function mapLegacyGenre(g?: string): FilmGenre {
  if (g === "Bisnis & Keuangan") return "Bisnis & Keuangan";
  if (g === "Teknologi") return "Teknologi";
  if (g === "Dokumenter") return "Dokumenter";
  if (g === "Biografi") return "Biografi";
  return "Sinema & Drama";
}

function mapLegacyStatus(s?: string): FilmStatus {
  if (s === "Sedang Ditonton") return "Sedang Ditonton";
  if (s === "Selesai") return "Selesai";
  return "Watchlist";
}

function mapLegacyPlatform(p?: string): FilmPlatform {
  if (p === "Netflix") return "Netflix";
  if (p === "HBO Max") return "HBO Max";
  if (p === "Apple TV+") return "Apple TV+";
  if (p === "Prime Video") return "Prime Video";
  if (p === "Bioskop") return "Bioskop";
  return "Arsip Lokal";
}

function parseLegacyRuntime(raw?: string): number {
  if (!raw) return 0;
  const match = raw.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function readSafeLegacyMovies(): FilmRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG) === "1") return [];
    const sanitized = loadSanitizedLocalCollection<LegacyMovieItem>(
      LEGACY_MOVIES_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.movies
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    return sanitized
      .filter((m) => m && typeof m.title === "string" && m.title.trim().length > 0)
      .map((m) => ({
        id: m.id || createFilmId("film"),
        title: m.title!.trim(),
        year: Number(m.year) || new Date().getFullYear(),
        director: (m.director || "").trim(),
        genre: mapLegacyGenre(m.genre),
        format: m.genre === "Dokumenter" ? "Dokumenter" : "Film Panjang",
        status: mapLegacyStatus(m.status),
        platform: mapLegacyPlatform(m.platform),
        runtimeMinutes: parseLegacyRuntime(m.runtime),
        rating:
          typeof m.rating === "number" && m.rating > 0
            ? Math.min(10, Math.max(1, m.rating))
            : null,
        isFavorite: false,
        tags: [],
        synopsis: "",
        takeaway: (m.takeaway || "").trim(),
        sceneNotes: [],
        createdAt: now,
        updatedAt: now,
      }));
  } catch {
    return [];
  }
}

interface FilmLibraryState {
  films: FilmRecord[];
  upsertFilm: (film: FilmRecord) => void;
  deleteFilm: (id: string) => void;
  replaceFilms: (films: FilmRecord[]) => void;
}

const INITIAL_FILMS: FilmRecord[] = [];

export const useFilmLibraryStore = create<FilmLibraryState>()(
  persist(
    (set) => ({
      films: INITIAL_FILMS,
      upsertFilm: (film) =>
        set((state) => {
          const exists = state.films.some((f) => f.id === film.id);
          return {
            films: exists
              ? state.films.map((f) => (f.id === film.id ? film : f))
              : [film, ...state.films],
          };
        }),
      deleteFilm: (id) =>
        set((state) => ({
          films: state.films.filter((f) => f.id !== id),
        })),
      replaceFilms: (films) => set({ films }),
    }),
    {
      name: "film-library-t03-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.films.length === 0) {
          const migrated = readSafeLegacyMovies();
          if (migrated.length > 0) {
            state.replaceFilms(migrated);
          }
        }
      },
    }
  )
);
