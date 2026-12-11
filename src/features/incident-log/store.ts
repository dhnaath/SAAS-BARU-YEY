import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import {
  IncidentArea,
  IncidentPreventiveItem,
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from "./types";

export interface CreateIncidentInput {
  code?: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  area: IncidentArea;
  affectedSystem: string;
  pic: string;
  reportedBy: string;
  occurredAt: string;
  impactSummary: string;
  rca: string;
  correctiveAction: string;
}

interface IncidentLogStore {
  incidents: IncidentRecord[];
  selectedId: string | null;

  setSelectedId: (id: string | null) => void;
  createIncident: (input: CreateIncidentInput, actorName: string) => string;
  updateIncident: (
    id: string,
    updates: Partial<IncidentRecord>,
    actorName?: string,
    timelineNote?: string
  ) => void;
  togglePreventiveItem: (incidentId: string, itemId: string) => void;
  addPreventiveItem: (
    incidentId: string,
    item: Omit<IncidentPreventiveItem, "id">
  ) => void;
  removePreventiveItem: (incidentId: string, itemId: string) => void;
  deleteIncident: (id: string) => void;
}

const INITIAL_INCIDENTS: IncidentRecord[] = [];

export function buildIncidentCode(
  existingCount: number,
  isoOrDate?: string
): string {
  const year =
    isoOrDate && /^\d{4}/.test(isoOrDate)
      ? isoOrDate.slice(0, 4)
      : String(new Date().getFullYear());
  const seq = String(existingCount + 1).padStart(3, "0");
  return `INC-${year}-${seq}`;
}

export const useIncidentLogStore = create<IncidentLogStore>()(
  persist(
    (set, get) => ({
      incidents: INITIAL_INCIDENTS,
      selectedId: null,

      setSelectedId: (id) => set({ selectedId: id }),

      createIncident: (input, actorName) => {
        const now = new Date().toISOString();
        const id = `inc-${Date.now()}`;
        const code =
          input.code?.trim() ||
          buildIncidentCode(get().incidents.length, input.occurredAt);
        const isDone =
          input.status === "resolved" || input.status === "postmortem_done";

        const record: IncidentRecord = {
          id,
          code,
          title: input.title,
          severity: input.severity,
          status: input.status,
          area: input.area,
          affectedSystem: input.affectedSystem,
          pic: input.pic,
          reportedBy: input.reportedBy,
          occurredAt: input.occurredAt || now,
          resolvedAt: isDone ? now : undefined,
          impactSummary: input.impactSummary,
          rca: input.rca,
          correctiveAction: input.correctiveAction,
          preventiveItems: [],
          timeline: [
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              actor: actorName || input.reportedBy || "Pelapor",
              note: `Insiden ${code} dicatat dan ditugaskan ke ${input.pic}.`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          incidents: [record, ...state.incidents],
          selectedId: id,
        }));
        return id;
      },

      updateIncident: (id, updates, actorName, timelineNote) => {
        const now = new Date().toISOString();
        set((state) => ({
          incidents: state.incidents.map((inc) => {
            if (inc.id !== id) return inc;
            const nextStatus = updates.status ?? inc.status;
            const isDone =
              nextStatus === "resolved" || nextStatus === "postmortem_done";
            const resolvedAt = isDone ? inc.resolvedAt ?? now : undefined;

            const nextTimeline = timelineNote
              ? [
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: now,
                    actor: actorName || "Petugas",
                    note: timelineNote,
                  },
                  ...inc.timeline,
                ]
              : inc.timeline;

            return {
              ...inc,
              ...updates,
              resolvedAt,
              updatedAt: now,
              timeline: nextTimeline,
            };
          }),
        }));
      },

      togglePreventiveItem: (incidentId, itemId) => {
        const now = new Date().toISOString();
        set((state) => ({
          incidents: state.incidents.map((inc) =>
            inc.id === incidentId
              ? {
                  ...inc,
                  updatedAt: now,
                  preventiveItems: inc.preventiveItems.map((p) =>
                    p.id === itemId ? { ...p, done: !p.done } : p
                  ),
                }
              : inc
          ),
        }));
      },

      addPreventiveItem: (incidentId, item) => {
        const now = new Date().toISOString();
        set((state) => ({
          incidents: state.incidents.map((inc) =>
            inc.id === incidentId
              ? {
                  ...inc,
                  updatedAt: now,
                  preventiveItems: [
                    ...inc.preventiveItems,
                    { ...item, id: `prev-${Date.now()}` },
                  ],
                }
              : inc
          ),
        }));
      },

      removePreventiveItem: (incidentId, itemId) => {
        const now = new Date().toISOString();
        set((state) => ({
          incidents: state.incidents.map((inc) =>
            inc.id === incidentId
              ? {
                  ...inc,
                  updatedAt: now,
                  preventiveItems: inc.preventiveItems.filter(
                    (p) => p.id !== itemId
                  ),
                }
              : inc
          ),
        }));
      },

      deleteIncident: (id) => {
        set((state) => ({
          incidents: state.incidents.filter((inc) => inc.id !== id),
          selectedId: state.selectedId === id ? null : state.selectedId,
        }));
      },
    }),
    {
      name: "ecosystem-incident-log-storage",
      storage: createWorkspaceStorage(),
      version: 1,
    }
  )
);
