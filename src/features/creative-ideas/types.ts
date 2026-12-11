export type IdeaStage =
  | "Brainstorming"
  | "Riset & Validasi"
  | "Prototipe"
  | "Siap Eksekusi"
  | "Terwujud"
  | "Arsip";

export type IdeaCategory =
  | "Produk & Layanan"
  | "Desain & Brand"
  | "Kampanye & Konten"
  | "Strategi Bisnis"
  | "R&D & Teknologi"
  | "Operasional";

export type CreativeIdeaDataMode = "local" | "simulation";

export interface IdeaExperimentRow {
  id: string;
  activity: string;
  hours: string; // numeric string so blank input stays distinguishable from 0
  cost: string;  // numeric string in IDR
  done: boolean;
}

export interface CreativeIdeaDraft {
  id: string | null; // null = new draft, string = editing existing saved idea
  title: string;
  category: IdeaCategory;
  stage: IdeaStage;
  targetAudience: string;
  summary: string;
  tagsText: string;
  impactScore: string;      // 1-10
  noveltyScore: string;     // 1-10
  feasibilityScore: string; // 1-10
  baseHours: string;        // hours
  baseBudget: string;       // IDR
  validationDays: string;   // days
  notes: string;
  experiments: IdeaExperimentRow[];
}

export interface CreativeIdeaRecord {
  id: string;
  title: string;
  category: IdeaCategory;
  stage: IdeaStage;
  targetAudience: string;
  summary: string;
  tags: string[];
  impactScore: number;      // 1-10
  noveltyScore: number;     // 1-10
  feasibilityScore: number; // 1-10
  baseHours: number;
  baseBudget: number;
  validationDays: number;
  notes: string;
  experiments: Array<{
    id: string;
    activity: string;
    hours: number;
    cost: number;
    done: boolean;
  }>;
  votes: number;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IdeaValidationErrors {
  title?: string;
  summary?: string;
  impactScore?: string;
  noveltyScore?: string;
  feasibilityScore?: string;
  baseHours?: string;
  baseBudget?: string;
  validationDays?: string;
  experiments?: Record<string, { activity?: string; hours?: string; cost?: string }>;
}

export interface IdeaCalculationSummary {
  hasAllScores: boolean;
  priorityIndex: number | null; // (impact * novelty * feasibility) / 10 => 0.1 - 100
  recommendation:
    | "Prioritas Utama"
    | "Layak Eksperimen"
    | "Perlu Penajaman"
    | "Lengkapi skor evaluasi";
  baseHours: number;
  experimentHours: number;
  totalHours: number;
  baseBudget: number;
  experimentCost: number;
  totalBudget: number;
  valuePerHour: number | null;
  experimentCount: number;
  completedExperiments: number;
  validationReadinessPct: number;
  requiredFieldsFilled: number;
  requiredFieldsTotal: number;
}

export interface IdeaBriefTemplate {
  id: string;
  name: string;
  category: IdeaCategory;
  description: string;
  draft: Omit<CreativeIdeaDraft, "id">;
}
