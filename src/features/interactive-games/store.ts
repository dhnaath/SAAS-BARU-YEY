import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import {
  GameCategory,
  GamePlatform,
  GameRecord,
  GameStatus,
} from "./types";
import { createGameId } from "./gamesLibraryUtils";

const LEGACY_GAMES_KEY = "aio_games_v1";
const LEGACY_MIGRATION_FLAG = "interactive_games_t03_migrated_v1";

interface LegacyGameItem {
  id?: string;
  title?: string;
  category?: string;
  platform?: string;
  status?: string;
  rating?: number;
  hoursPlayed?: number;
  strategicTakeaway?: string;
}

function mapLegacyCategory(raw?: string): GameCategory {
  if (raw === "Simulasi Bisnis") return "Simulasi Bisnis";
  if (raw === "Logistik & Optimasi") return "Logistik & Optimasi";
  if (raw === "Geopolitik & Diplomasi") return "Geopolitik & Diplomasi";
  if (raw === "Taktik & Catur") return "Taktik & Catur";
  if (raw === "Ekonomi Pasar") return "Ekonomi Pasar";
  if (raw === "Desain Sistem & Puzzle") return "Desain Sistem & Puzzle";
  if (raw === "Narasi Interaktif") return "Narasi Interaktif";
  return "Simulasi Bisnis";
}

function mapLegacyPlatform(raw?: string): GamePlatform {
  if (raw === "PC / Steam") return "PC / Steam";
  if (raw === "Board Game") return "Board Game";
  if (raw === "Web / Browser") return "Web / Browser";
  if (raw === "Console") return "Console";
  if (raw === "Mobile") return "Mobile";
  return "PC / Steam";
}

function mapLegacyStatus(raw?: string): GameStatus {
  if (raw === "Sedang Dimainkan") return "Sedang Dimainkan";
  if (raw === "Selesai") return "Selesai";
  if (raw === "Arsip") return "Arsip";
  return "Backlog";
}

function readSafeLegacyGames(): GameRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG) === "1") return [];
    const sanitized = loadSanitizedLocalCollection<LegacyGameItem>(
      LEGACY_GAMES_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.games
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    const currentYear = new Date().getFullYear();
    return sanitized
      .filter(
        (g) => g && typeof g.title === "string" && g.title.trim().length > 0
      )
      .map((g) => ({
        id: g.id || createGameId("game"),
        title: g.title!.trim(),
        studio: "",
        releaseYear: currentYear,
        category: mapLegacyCategory(g.category),
        platform: mapLegacyPlatform(g.platform),
        status: mapLegacyStatus(g.status),
        rating:
          typeof g.rating === "number" && g.rating > 0
            ? Math.min(10, Math.max(1, g.rating))
            : null,
        hoursPlayed:
          typeof g.hoursPlayed === "number" && g.hoursPlayed > 0
            ? Math.round(g.hoursPlayed * 10) / 10
            : 0,
        isFavorite: false,
        tags: [],
        mechanicsFocus: "",
        strategicTakeaway: (g.strategicTakeaway || "").trim(),
        sessionNotes: [],
        createdAt: now,
        updatedAt: now,
      }));
  } catch {
    return [];
  }
}

interface InteractiveGamesState {
  games: GameRecord[];
  upsertGame: (game: GameRecord) => void;
  deleteGame: (id: string) => void;
  replaceGames: (games: GameRecord[]) => void;
}

const INITIAL_GAMES: GameRecord[] = [];

export const useInteractiveGamesStore = create<InteractiveGamesState>()(
  persist(
    (set) => ({
      games: INITIAL_GAMES,
      upsertGame: (game) =>
        set((state) => {
          const exists = state.games.some((g) => g.id === game.id);
          return {
            games: exists
              ? state.games.map((g) => (g.id === game.id ? game : g))
              : [game, ...state.games],
          };
        }),
      deleteGame: (id) =>
        set((state) => ({
          games: state.games.filter((g) => g.id !== id),
        })),
      replaceGames: (games) => set({ games }),
    }),
    {
      name: "interactive-games-t03-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.games.length === 0) {
          const migrated = readSafeLegacyGames();
          if (migrated.length > 0) {
            state.replaceGames(migrated);
          }
        }
      },
    }
  )
);
