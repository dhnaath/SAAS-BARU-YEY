export type TicketChannel = "email" | "portal" | "chat" | "phone" | "system";

export type TicketPriority = "critical" | "high" | "medium" | "low";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_requester"
  | "resolved"
  | "closed";

export type TicketCategory =
  | "bug"
  | "access"
  | "integration"
  | "facility"
  | "security"
  | "other";

export type TicketMessageKind = "inbound" | "reply" | "internal_note" | "system";

export interface TicketMessage {
  id: string;
  kind: TicketMessageKind;
  authorName: string;
  authorRole?: string;
  body: string;
  createdAt: string;
}

export interface TicketItem {
  id: string;
  code: string; // e.g., TKT-1042
  subject: string;
  channel: TicketChannel;
  priority: TicketPriority;
  status: TicketStatus;
  category: TicketCategory;
  affectedSystem: string;
  requesterName: string;
  requesterOrg?: string;
  requesterContact?: string;
  assigneeName: string | null; // null = Belum Ditugaskan
  slaHours: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  messages: TicketMessage[];
}
