export type GameCategory =
  | "Simulasi Bisnis"
  | "Logistik & Optimasi"
  | "Geopolitik & Diplomasi"
  | "Taktik & Catur"
  | "Ekonomi Pasar"
  | "Desain Sistem & Puzzle"
  | "Narasi Interaktif";

export type GamePlatform =
  | "PC / Steam"
  | "Board Game"
  | "Web / Browser"
  | "Console"
  | "Mobile";

export type GameStatus =
  | "Backlog"
  | "Sedang Dimainkan"
  | "Selesai"
  | "Arsip";

export type GameDataMode = "local" | "simulation";

export type GameSortBy =
  | "updated_desc"
  | "title_asc"
  | "rating_desc"
  | "hours_desc"
  | "year_desc";

export interface GameSessionNote {
  id: string;
  date: string; // YYYY-MM-DD
  durationHours: number;
  milestone: string;
  note: string;
}

export interface GameRecord {
  id: string;
  title: string;
  studio: string;
  releaseYear: number;
  category: GameCategory;
  platform: GamePlatform;
  status: GameStatus;
  rating: number | null; // 1.0 - 10.0, null if unrated
  hoursPlayed: number;
  isFavorite: boolean;
  tags: string[];
  mechanicsFocus: string;
  strategicTakeaway: string;
  sessionNotes: GameSessionNote[];
  createdAt: string;
  updatedAt: string;
}

export interface DecisionScenarioOption {
  label: string;
  actionDescription: string;
  impact: {
    cash: number;
    marketShare: number;
    morale: number;
    risk: number;
  };
}

export interface DecisionScenario {
  id: number;
  title: string;
  description: string;
  options: DecisionScenarioOption[];
}
