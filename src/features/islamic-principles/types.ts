export type PrinciplesTab =
  | "library"
  | "maqasid"
  | "ethics-guide"
  | "assessment";

export type PrinciplesDataMode = "local" | "simulation";

export type PrincipleDomain =
  | "Kaidah Pokok"
  | "Muamalah & Akad"
  | "Risiko & Keadilan"
  | "Adat & Kepastian";

export interface PrincipleItem {
  id: string;
  code: string;
  title: string;
  arabicTranslit: string;
  arabicScript: string;
  domain: PrincipleDomain;
  conciseMeaning: string;
  explanation: string;
  sourceReference: string;
  businessApplications: string[];
  cautionNotes: string[];
}

export type MaqasidTier = "Daruriyyat" | "Hajiyyat" | "Tahsiniyyat";

export interface MaqasidPillar {
  id: string;
  code: string;
  name: string;
  arabicName: string;
  focus: string;
  summary: string;
  tiers: Record<MaqasidTier, string>;
  businessCheckpoints: string[];
  warningSignals: string[];
}

export interface EthicsChapter {
  id: string;
  number: string;
  title: string;
  arabicTerm: string;
  summary: string;
  paragraphs: string[];
  practicalStandards: string[];
  avoidPractices: string[];
}

export type AlignmentStatus =
  | "Selaras"
  | "Perlu Penyesuaian"
  | "Perlu Konsultasi Ahli";

export interface AssessmentDimensionScore {
  dimensionId: string;
  label: string;
  status: AlignmentStatus;
  notes: string;
}

export interface EthicalAssessmentRecord {
  id: string;
  title: string;
  decisionContext: string;
  category: "Produk & Layanan" | "Harga & Pemasaran" | "Kemitraan & Akad" | "Operasional & SDM" | "Keuangan & Investasi";
  owner: string;
  reviewDate: string; // YYYY-MM-DD
  stakeholders: string[];
  dimensions: AssessmentDimensionScore[];
  mitigationActions: string[];
  overallDisposition: "Lanjutkan dengan Pemantauan" | "Revisi Sebelum Eksekusi" | "Tunda & Konsultasi DPS/Ahli";
  createdAt: string;
  updatedAt: string;
}

export interface StudyNoteRecord {
  id: string;
  targetType: "principle" | "maqasid" | "ethics";
  targetId: string;
  targetLabel: string;
  content: string;
  updatedAt: string;
}

export interface AssessmentTemplate {
  id: string;
  name: string;
  summary: string;
  category: EthicalAssessmentRecord["category"];
  decisionContext: string;
  stakeholders: string[];
  mitigationActions: string[];
}
