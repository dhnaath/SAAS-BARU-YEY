export type InnovationStage =
  | "Eksplorasi"
  | "Prototipe"
  | "Uji Coba"
  | "Diterapkan"
  | "Arsip";

export type InnovationCategory =
  | "Media Interaktif"
  | "Produk & UX"
  | "Otomasi Alur"
  | "Riset Teknologi"
  | "Model Layanan";

export type InnovationHorizon = "H1 · Inti" | "H2 · Ekspansi" | "H3 · Eksperimen";

export type ImpactLevel = "Tinggi" | "Sedang" | "Rendah";
export type EffortLevel = "Kecil" | "Sedang" | "Besar";

export type ExperimentVerdict = "Berjalan" | "Tervalidasi" | "Perlu Iterasi" | "Dihentikan";

export type InnovationDataMode = "local" | "simulation";

export type InnovationSortBy =
  | "updated_desc"
  | "target_asc"
  | "title_asc"
  | "impact_desc";

export interface InnovationExperiment {
  id: string;
  date: string;
  title: string;
  finding: string;
  verdict: ExperimentVerdict;
}

export interface InnovationRecord {
  id: string;
  code: string;
  title: string;
  category: InnovationCategory;
  stage: InnovationStage;
  horizon: InnovationHorizon;
  impact: ImpactLevel;
  effort: EffortLevel;
  owner: string;
  targetDate: string; // YYYY-MM-DD or ""
  problemStatement: string;
  hypothesis: string;
  successMetric: string;
  keyRisk: string;
  referenceUrl: string;
  tags: string[];
  isStarred: boolean;
  experiments: InnovationExperiment[];
  createdAt: string;
  updatedAt: string;
}

export interface InnovationTemplate {
  id: string;
  name: string;
  summary: string;
  category: InnovationCategory;
  horizon: InnovationHorizon;
  impact: ImpactLevel;
  effort: EffortLevel;
  problemStatement: string;
  hypothesis: string;
  successMetric: string;
  keyRisk: string;
  tags: string[];
}
