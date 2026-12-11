import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_MEETING_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Meeting,
  MeetingSeries,
  AgendaItem,
  Note,
  Decision,
  ActionItem,
  Participant,
  ActionItemStatus,
  AgendaStatus,
} from "./types";

interface MeetingStore {
  meetings: Meeting[];
  series: MeetingSeries[];
  selectedMeetingId: string | null;

  setSelectedMeetingId: (id: string | null) => void;
  createMeeting: (meeting: Omit<Meeting, "id" | "createdAt" | "updatedAt">) => string;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  startMeeting: (id: string) => void;
  endMeeting: (id: string) => void;

  // Agenda
  addAgendaItem: (meetingId: string, item: Omit<AgendaItem, "id" | "meetingId">) => void;
  updateAgendaStatus: (meetingId: string, itemId: string, status: AgendaStatus) => void;
  removeAgendaItem: (meetingId: string, itemId: string) => void;

  // Notes
  addNote: (meetingId: string, note: Omit<Note, "id" | "meetingId" | "timestamp">) => void;
  deleteNote: (meetingId: string, noteId: string) => void;

  // Decisions
  addDecision: (meetingId: string, decision: Omit<Decision, "id" | "meetingId" | "decidedAt">) => void;
  deleteDecision: (meetingId: string, decisionId: string) => void;

  // Actions
  addActionItem: (meetingId: string, action: Omit<ActionItem, "id" | "meetingId">) => void;
  updateActionItemStatus: (meetingId: string, actionId: string, status: ActionItemStatus) => void;
  convertActionToTask: (meetingId: string, actionId: string) => string;

  // Participants
  toggleParticipantAttendance: (meetingId: string, personId: string) => void;
  addParticipant: (meetingId: string, participant: Omit<Participant, "id" | "meetingId">) => void;

  // Series
  createSeries: (series: Omit<MeetingSeries, "id" | "meetingIds">) => string;
}

const INITIAL_SERIES: MeetingSeries[] = [];

const INITIAL_MEETINGS: Meeting[] = [];

export const useMeetingStore = create<MeetingStore>()(
  persist(
    (set, get) => ({
      meetings: INITIAL_MEETINGS,
      series: INITIAL_SERIES,
      selectedMeetingId: null,

      setSelectedMeetingId: (id) => set({ selectedMeetingId: id }),

      createMeeting: (newMeetingData) => {
        const id = `mtg-${Date.now()}`;
        const newMeeting: Meeting = {
          ...newMeetingData,
          id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          meetings: [newMeeting, ...state.meetings],
          selectedMeetingId: id,
        }));
        return id;
      },

      updateMeeting: (id, updates) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString() } : m
          ),
        }));
      },

      deleteMeeting: (id) => {
        set((state) => ({
          meetings: state.meetings.filter((m) => m.id !== id),
          selectedMeetingId: state.selectedMeetingId === id ? null : state.selectedMeetingId,
        }));
      },

      startMeeting: (id) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === id
              ? {
                  ...m,
                  status: "in_progress",
                  actualStartTime: m.actualStartTime || new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      endMeeting: (id) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === id
              ? {
                  ...m,
                  status: "completed",
                  actualEndTime: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      addAgendaItem: (meetingId, item) => {
        const newItem: AgendaItem = {
          ...item,
          id: `ag-${Date.now()}`,
          meetingId,
        };
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, agendaItems: [...m.agendaItems, newItem], updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      updateAgendaStatus: (meetingId, itemId, status) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  agendaItems: m.agendaItems.map((a) => (a.id === itemId ? { ...a, status } : a)),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      removeAgendaItem: (meetingId, itemId) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  agendaItems: m.agendaItems.filter((a) => a.id !== itemId),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      addNote: (meetingId, note) => {
        const newNote: Note = {
          ...note,
          id: `nt-${Date.now()}`,
          meetingId,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, notes: [newNote, ...m.notes], updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      deleteNote: (meetingId, noteId) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, notes: m.notes.filter((n) => n.id !== noteId), updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      addDecision: (meetingId, decision) => {
        const newDecision: Decision = {
          ...decision,
          id: `dc-${Date.now()}`,
          meetingId,
          decidedAt: new Date().toISOString(),
        };
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, decisions: [newDecision, ...m.decisions], updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      deleteDecision: (meetingId, decisionId) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, decisions: m.decisions.filter((d) => d.id !== decisionId), updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      addActionItem: (meetingId, action) => {
        const newAction: ActionItem = {
          ...action,
          id: `ac-${Date.now()}`,
          meetingId,
        };
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, actionItems: [...m.actionItems, newAction], updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      updateActionItemStatus: (meetingId, actionId, status) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  actionItems: m.actionItems.map((a) => (a.id === actionId ? { ...a, status } : a)),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      convertActionToTask: (meetingId, actionId) => {
        const taskId = `task-conv-${Date.now().toString().slice(-4)}`;
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  actionItems: m.actionItems.map((a) =>
                    a.id === actionId ? { ...a, linkedTaskId: taskId, status: a.status === "open" ? "in_progress" : a.status } : a
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
        return taskId;
      },

      toggleParticipantAttendance: (meetingId, personId) => {
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  participants: m.participants.map((p) =>
                    p.personId === personId ? { ...p, attended: !p.attended } : p
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }));
      },

      addParticipant: (meetingId, participant) => {
        const newPart: Participant = {
          ...participant,
          id: `p-${Date.now()}`,
          meetingId,
        };
        set((state) => ({
          meetings: state.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, participants: [...m.participants, newPart], updatedAt: new Date().toISOString() }
              : m
          ),
        }));
      },

      createSeries: (seriesData) => {
        const id = `series-${Date.now()}`;
        const newSeries: MeetingSeries = {
          ...seriesData,
          id,
          meetingIds: [],
        };
        set((state) => ({
          series: [...state.series, newSeries],
        }));
        return id;
      },
    }),
    {
      name: "ecosystem-meeting-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<MeetingStore>;
        const nextMeetings = filterExactSeedRecords(Array.isArray(state.meetings) ? state.meetings : [], LEGACY_MEETING_SEED_FINGERPRINTS.meetings);
        const hasSelected = nextMeetings.some((m) => m.id === state.selectedMeetingId);
        return {
          ...state,
          series: filterExactSeedRecords(Array.isArray(state.series) ? state.series : [], LEGACY_MEETING_SEED_FINGERPRINTS.series),
          meetings: nextMeetings,
          selectedMeetingId: hasSelected ? (state.selectedMeetingId ?? null) : null,
        } as MeetingStore;
      },
    }
  )
);
