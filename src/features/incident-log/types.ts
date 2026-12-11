export type IncidentSeverity = "p1_critical" | "p2_major" | "p3_minor" | "p4_low";

export type IncidentStatus =
  | "investigating"
  | "mitigating"
  | "monitoring"
  | "resolved"
  | "postmortem_done";

export type IncidentArea =
  | "teknis"
  | "operasional"
  | "keamanan"
  | "fasilitas"
  | "vendor";

export interface IncidentPreventiveItem {
  id: string;
  title: string;
  owner: string;
  done: boolean;
}

export interface IncidentTimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  note: string;
}

export interface IncidentRecord {
  id: string;
  code: string; // e.g., INC-2026-084
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  area: IncidentArea;
  affectedSystem: string;
  pic: string;
  reportedBy: string;
  occurredAt: string; // ISO string
  resolvedAt?: string; // ISO string
  impactSummary: string;
  rca: string;
  correctiveAction: string;
  preventiveItems: IncidentPreventiveItem[];
  timeline: IncidentTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}
