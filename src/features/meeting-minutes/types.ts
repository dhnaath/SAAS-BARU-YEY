export type MinutesScope =
  | "manajemen"
  | "operasional"
  | "klien"
  | "produk"
  | "tata_kelola";

export type MinutesStatus =
  | "draft"
  | "follow_up"
  | "pending_approval"
  | "approved";

export interface MinutesActionItem {
  id: string;
  title: string;
  owner: string;
  dueDate?: string;
  done: boolean;
}

export interface MeetingMinuteRecord {
  id: string;
  docNumber: string; // e.g., MOM-2026-041
  title: string;
  scope: MinutesScope;
  status: MinutesStatus;
  meetingDate: string; // YYYY-MM-DD
  meetingTime?: string; // e.g., 09:30 - 11:00 WIB
  location?: string;
  chairperson: string;
  notetaker: string;
  attendees: string[];
  summary: string;
  decisions: string[];
  actionItems: MinutesActionItem[];
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
}
