export type ResolutionDomain =
  | "kebijakan"
  | "anggaran"
  | "operasional"
  | "keamanan"
  | "organisasi";

export type ResolutionStatus =
  | "proposed"
  | "active"
  | "under_review"
  | "completed"
  | "superseded";

export type DecisionMechanism =
  | "consensus"
  | "majority_vote"
  | "executive"
  | "committee";

export interface ResolutionVoteTally {
  approve: number;
  reject: number;
  abstain: number;
}

export interface ResolutionHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  note: string;
}

export interface MeetingResolutionRecord {
  id: string;
  resolutionNumber: string; // e.g., RES-2026-019
  title: string;
  domain: ResolutionDomain;
  status: ResolutionStatus;
  mechanism: DecisionMechanism;
  votes?: ResolutionVoteTally;
  effectiveDate: string; // YYYY-MM-DD
  reviewDate?: string; // YYYY-MM-DD
  meetingRef: string; // e.g., MOM-2026-041 / Musyawarah Triwulan III
  proposedBy: string;
  owner: string;
  rationale: string;
  alternatives: string[];
  impactNotes: string;
  history: ResolutionHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
