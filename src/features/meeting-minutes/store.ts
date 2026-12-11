import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import {
  MeetingMinuteRecord,
  MinutesActionItem,
  MinutesScope,
  MinutesStatus,
} from "./types";

export interface CreateMeetingMinuteInput {
  docNumber?: string;
  title: string;
  scope: MinutesScope;
  status: MinutesStatus;
  meetingDate: string;
  meetingTime?: string;
  location?: string;
  chairperson: string;
  notetaker: string;
  attendees: string[];
  summary: string;
  decisions: string[];
  actionItems: Omit<MinutesActionItem, "id">[];
}

interface MeetingMinutesStore {
  minutes: MeetingMinuteRecord[];
  selectedId: string | null;

  setSelectedId: (id: string | null) => void;
  createMinute: (input: CreateMeetingMinuteInput) => string;
  updateMinute: (id: string, updates: Partial<MeetingMinuteRecord>) => void;
  toggleActionItem: (minuteId: string, actionId: string) => void;
  addActionItem: (
    minuteId: string,
    item: Omit<MinutesActionItem, "id">
  ) => void;
  removeActionItem: (minuteId: string, actionId: string) => void;
  deleteMinute: (id: string) => void;
}

const INITIAL_MINUTES: MeetingMinuteRecord[] = [];

export function buildDocNumber(existingCount: number, dateStr?: string): string {
  const year =
    dateStr && /^\d{4}/.test(dateStr)
      ? dateStr.slice(0, 4)
      : String(new Date().getFullYear());
  const seq = String(existingCount + 1).padStart(3, "0");
  return `MOM-${year}-${seq}`;
}

export const useMeetingMinutesStore = create<MeetingMinutesStore>()(
  persist(
    (set, get) => ({
      minutes: INITIAL_MINUTES,
      selectedId: null,

      setSelectedId: (id) => set({ selectedId: id }),

      createMinute: (input) => {
        const now = new Date().toISOString();
        const id = `mom-${Date.now()}`;
        const docNumber =
          input.docNumber?.trim() ||
          buildDocNumber(get().minutes.length, input.meetingDate);

        const record: MeetingMinuteRecord = {
          id,
          docNumber,
          title: input.title,
          scope: input.scope,
          status: input.status,
          meetingDate: input.meetingDate,
          meetingTime: input.meetingTime,
          location: input.location,
          chairperson: input.chairperson,
          notetaker: input.notetaker,
          attendees: input.attendees,
          summary: input.summary,
          decisions: input.decisions,
          actionItems: input.actionItems.map((a, idx) => ({
            ...a,
            id: `act-${Date.now()}-${idx}`,
          })),
          createdAt: now,
          updatedAt: now,
          approvedAt: input.status === "approved" ? now : undefined,
        };

        set((state) => ({
          minutes: [record, ...state.minutes],
          selectedId: id,
        }));
        return id;
      },

      updateMinute: (id, updates) => {
        const now = new Date().toISOString();
        set((state) => ({
          minutes: state.minutes.map((m) => {
            if (m.id !== id) return m;
            const nextStatus = updates.status ?? m.status;
            const approvedAt =
              nextStatus === "approved" ? m.approvedAt ?? now : undefined;
            return {
              ...m,
              ...updates,
              approvedAt,
              updatedAt: now,
            };
          }),
        }));
      },

      toggleActionItem: (minuteId, actionId) => {
        const now = new Date().toISOString();
        set((state) => ({
          minutes: state.minutes.map((m) => {
            if (m.id !== minuteId) return m;
            return {
              ...m,
              updatedAt: now,
              actionItems: m.actionItems.map((a) =>
                a.id === actionId ? { ...a, done: !a.done } : a
              ),
            };
          }),
        }));
      },

      addActionItem: (minuteId, item) => {
        const now = new Date().toISOString();
        set((state) => ({
          minutes: state.minutes.map((m) => {
            if (m.id !== minuteId) return m;
            return {
              ...m,
              updatedAt: now,
              actionItems: [
                ...m.actionItems,
                { ...item, id: `act-${Date.now()}` },
              ],
            };
          }),
        }));
      },

      removeActionItem: (minuteId, actionId) => {
        const now = new Date().toISOString();
        set((state) => ({
          minutes: state.minutes.map((m) => {
            if (m.id !== minuteId) return m;
            return {
              ...m,
              updatedAt: now,
              actionItems: m.actionItems.filter((a) => a.id !== actionId),
            };
          }),
        }));
      },

      deleteMinute: (id) => {
        set((state) => ({
          minutes: state.minutes.filter((m) => m.id !== id),
          selectedId: state.selectedId === id ? null : state.selectedId,
        }));
      },
    }),
    {
      name: "ecosystem-meeting-minutes-storage",
      storage: createWorkspaceStorage(),
      version: 1,
    }
  )
);
