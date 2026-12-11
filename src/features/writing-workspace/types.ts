export type WritingBlockType =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bullet"
  | "numbered"
  | "checklist"
  | "quote"
  | "divider";

export type WritingCategory =
  | "Artikel & Esai"
  | "Proposal"
  | "Strategi"
  | "Laporan"
  | "Panduan & SOP";

export type WritingStatus = "Draft" | "In Review" | "Final";

export type WritingCoverPresetId =
  | "none"
  | "slate-paper"
  | "warm-linen"
  | "cobalt-mist"
  | "forest-ink"
  | "amber-dusk";

export type WritingDataMode = "local" | "simulation";

export interface WritingBlock {
  id: string;
  type: WritingBlockType;
  text: string;
  checked?: boolean;
}

export interface WritingComment {
  id: string;
  author: string;
  text: string;
  resolved: boolean;
  createdAt: string;
}

export interface WritingManuscript {
  id: string;
  title: string;
  subtitle: string;
  authorOrClient: string;
  category: WritingCategory;
  status: WritingStatus;
  coverPreset: WritingCoverPresetId;
  tags: string[];
  blocks: WritingBlock[];
  comments: WritingComment[];
  createdAt: string;
  updatedAt: string;
}

export interface OutlineHeadingItem {
  blockId: string;
  level: 1 | 2 | 3;
  text: string;
}

export interface WritingStats {
  words: number;
  characters: number;
  readingMinutes: number;
  headingCount: number;
  blockCount: number;
}

export interface WritingTemplate {
  id: string;
  name: string;
  category: WritingCategory;
  description: string;
  coverPreset: WritingCoverPresetId;
  subtitle: string;
  tags: string[];
  blocks: Array<Omit<WritingBlock, "id">>;
}
