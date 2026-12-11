export type GovernanceTab =
  | "dashboard"
  | "audit-workflow"
  | "compliance-register"
  | "risk-assessment"
  | "fatwa-library"
  | "standards-directory"
  | "fatwa-lookup"
  | "update-alerts";

export type GovernanceDataMode = "local" | "simulation";

export type AuditStage =
  | "Direncanakan"
  | "Pemeriksaan"
  | "Tindak Lanjut"
  | "Selesai";

export interface ShariaAuditItem {
  id: string;
  code: string;
  title: string;
  scope: string;
  stage: AuditStage;
  auditor: string;
  dueDate: string; // YYYY-MM-DD
  standardRef: string;
  findings: string;
  updatedAt: string;
}

export type ComplianceStatus =
  | "Terpenuhi"
  | "Dalam Tinjauan"
  | "Perlu Perbaikan"
  | "Belum Dinilai";

export interface ComplianceObligation {
  id: string;
  code: string;
  title: string;
  authority: "DSN-MUI" | "OJK Syariah" | "AAOIFI" | "PSAK Syariah" | "Kebijakan Internal";
  referenceNo: string;
  status: ComplianceStatus;
  owner: string;
  nextReviewDate: string;
  evidenceNote: string;
  updatedAt: string;
}

export type RiskLevel = "Rendah" | "Sedang" | "Tinggi";

export interface ShariaRiskItem {
  id: string;
  code: string;
  title: string;
  category: "Akad & Transaksi" | "Pendapatan Non-Halal" | "Operasional" | "Reputasi & Kepatuhan";
  likelihood: RiskLevel;
  impact: RiskLevel;
  mitigationPlan: string;
  owner: string;
  status: "Terbuka" | "Dimitigasi" | "Ditutup";
  updatedAt: string;
}

export interface StandardsUpdateAlert {
  id: string;
  title: string;
  authority: "DSN-MUI" | "OJK Syariah" | "AAOIFI" | "PSAK Syariah";
  topic: string;
  cadence: "Bulanan" | "Kuartalan" | "Tahunan";
  nextCheckDate: string;
  active: boolean;
  notes: string;
  updatedAt: string;
}

export interface FatwaReferenceItem {
  id: string;
  number: string;
  authority: "DSN-MUI" | "AAOIFI";
  year: string;
  title: string;
  topic: string;
  status: "Berlaku" | "Diperbarui / Rujuk Versi Terbaru";
  summary: string;
  keyPoints: string[];
}

export interface ShariaStandardItem {
  id: string;
  code: string;
  issuer: "AAOIFI" | "PSAK Syariah" | "OJK Syariah";
  year: string;
  title: string;
  domain: string;
  status: "Aktif" | "Rujukan Teknis";
  scopeSummary: string;
}
