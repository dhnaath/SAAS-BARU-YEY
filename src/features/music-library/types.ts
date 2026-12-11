export type MusicCollection =
  | "Deep Work"
  | "Lo-Fi Beats"
  | "Klasik & Piano"
  | "Synthwave Sprint"
  | "Nature Ambient"
  | "Skor & Sinematik"
  | "Lisensi Produksi";

export type MusicEnergy = "Low" | "Medium" | "High";

export type MusicStatus =
  | "Rotasi Utama"
  | "Aktif"
  | "Referensi"
  | "Arsip";

export type MusicLicense =
  | "Pribadi / Streaming"
  | "Bebas Royalti"
  | "Lisensi Komersial"
  | "Karya Sendiri";

export type MusicDataMode = "local" | "simulation";

export type MusicSortBy =
  | "updated_desc"
  | "title_asc"
  | "bpm_asc"
  | "bpm_desc"
  | "duration_asc";

export interface MusicCueNote {
  id: string;
  timestamp: string; // e.g. "01:12"
  section: string; // e.g. "Intro", "Build-up", "Outro"
  note: string;
}

export interface MusicTrackRecord {
  id: string;
  title: string;
  artist: string;
  album: string;
  collection: MusicCollection;
  status: MusicStatus;
  energy: MusicEnergy;
  license: MusicLicense;
  durationSeconds: number;
  bpm: number | null;
  musicalKey?: string;
  audioUrl?: string;
  isLiked: boolean;
  tags: string[];
  productionNotes: string;
  cueNotes: MusicCueNote[];
  createdAt: string;
  updatedAt: string;
}
