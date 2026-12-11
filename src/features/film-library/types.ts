export type FilmGenre =
  | "Dokumenter"
  | "Sinema & Drama"
  | "Bisnis & Keuangan"
  | "Teknologi"
  | "Biografi"
  | "Animasi & Visual"
  | "Serial";

export type FilmFormat =
  | "Film Panjang"
  | "Film Pendek"
  | "Dokumenter"
  | "Serial";

export type FilmStatus =
  | "Watchlist"
  | "Sedang Ditonton"
  | "Selesai"
  | "Arsip";

export type FilmPlatform =
  | "Bioskop"
  | "Netflix"
  | "Apple TV+"
  | "Prime Video"
  | "MUBI"
  | "HBO Max"
  | "Arsip Lokal";

export type FilmDataMode = "local" | "simulation";

export type FilmSortBy =
  | "updated_desc"
  | "title_asc"
  | "year_desc"
  | "rating_desc"
  | "runtime_asc";

export interface FilmSceneNote {
  id: string;
  timecode: string; // e.g. "00:18:40"
  note: string;
}

export interface FilmRecord {
  id: string;
  title: string;
  year: number;
  director: string;
  genre: FilmGenre;
  format: FilmFormat;
  status: FilmStatus;
  platform: FilmPlatform;
  runtimeMinutes: number;
  rating: number | null; // 1.0 - 10.0, null if not yet rated
  isFavorite: boolean;
  tags: string[];
  synopsis: string;
  takeaway: string;
  sceneNotes: FilmSceneNote[];
  watchedAt?: string;
  createdAt: string;
  updatedAt: string;
}
