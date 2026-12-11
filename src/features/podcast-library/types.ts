export type PodcastCategory =
  | "Strategi"
  | "M&A & Finansial"
  | "Teknologi"
  | "Leadership"
  | "Ekonomi"
  | "Desain & Produk"
  | "Produksi Audio";

export type PodcastStatus =
  | "Antrean"
  | "Sedang Didengar"
  | "Selesai"
  | "Arsip";

export type PodcastPlatform =
  | "Spotify"
  | "Apple Podcasts"
  | "YouTube"
  | "Pocket Casts"
  | "RSS / Feed"
  | "Arsip Lokal";

export type PodcastDataMode = "local" | "simulation";

export type PodcastSortBy =
  | "updated_desc"
  | "title_asc"
  | "published_desc"
  | "duration_asc"
  | "progress_desc";

export interface PodcastChapterNote {
  id: string;
  timestamp: string; // e.g. "00:14:20"
  topic: string;
  note: string;
}

export interface PodcastEpisodeRecord {
  id: string;
  title: string;
  showName: string;
  host: string;
  episodeNumber?: string;
  category: PodcastCategory;
  status: PodcastStatus;
  platform: PodcastPlatform;
  durationMinutes: number;
  listenedMinutes: number;
  publishedDate: string; // ISO YYYY-MM-DD or display text
  audioUrl?: string;
  isBookmarked: boolean;
  tags: string[];
  summary: string;
  keyTakeaways: string;
  chapterNotes: PodcastChapterNote[];
  createdAt: string;
  updatedAt: string;
}
