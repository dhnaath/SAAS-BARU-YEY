import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import {
  DecisionMechanism,
  MeetingResolutionRecord,
  ResolutionDomain,
  ResolutionStatus,
  ResolutionVoteTally,
} from "./types";

export interface CreateResolutionInput {
  resolutionNumber?: string;
  title: string;
  domain: ResolutionDomain;
  status: ResolutionStatus;
  mechanism: DecisionMechanism;
  votes?: ResolutionVoteTally;
  effectiveDate: string;
  reviewDate?: string;
  meetingRef: string;
  proposedBy: string;
  owner: string;
  rationale: string;
  alternatives: string[];
  impactNotes: string;
}

interface MeetingResolutionsStore {
  resolutions: MeetingResolutionRecord[];
  selectedId: string | null;

  setSelectedId: (id: string | null) => void;
  createResolution: (input: CreateResolutionInput, actorName: string) => string;
  updateResolution: (
    id: string,
    updates: Partial<MeetingResolutionRecord>,
    actorName?: string,
    historyNote?: string
  ) => void;
  deleteResolution: (id: string) => void;
}

const INITIAL_RESOLUTIONS: MeetingResolutionRecord[] = [];

export function buildResolutionNumber(
  existingCount: number,
  dateStr?: string
): string {
  const year =
    dateStr && /^\d{4}/.test(dateStr)
      ? dateStr.slice(0, 4)
      : String(new Date().getFullYear());
  const seq = String(existingCount + 1).padStart(3, "0");
  return `RES-${year}-${seq}`;
}

export const useMeetingResolutionsStore = create<MeetingResolutionsStore>()(
  persist(
    (set, get) => ({
      resolutions: INITIAL_RESOLUTIONS,
      selectedId: null,

      setSelectedId: (id) => set({ selectedId: id }),

      createResolution: (input, actorName) => {
        const now = new Date().toISOString();
        const id = `res-${Date.now()}`;
        const resolutionNumber =
          input.resolutionNumber?.trim() ||
          buildResolutionNumber(get().resolutions.length, input.effectiveDate);

        const record: MeetingResolutionRecord = {
          id,
          resolutionNumber,
          title: input.title,
          domain: input.domain,
          status: input.status,
          mechanism: input.mechanism,
          votes: input.mechanism === "majority_vote" ? input.votes : undefined,
          effectiveDate: input.effectiveDate,
          reviewDate: input.reviewDate,
          meetingRef: input.meetingRef,
          proposedBy: input.proposedBy,
          owner: input.owner,
          rationale: input.rationale,
          alternatives: input.alternatives,
          impactNotes: input.impactNotes,
          history: [
            {
              id: `hist-${Date.now()}`,
              timestamp: now,
              actor: actorName || input.proposedBy || "Notulis",
              note: `Ketetapan ${resolutionNumber} dicatat dari ${
                input.meetingRef || "rapat resmi"
              }.`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          resolutions: [record, ...state.resolutions],
          selectedId: id,
        }));
        return id;
      },

      updateResolution: (id, updates, actorName, historyNote) => {
        const now = new Date().toISOString();
        set((state) => ({
          resolutions: state.resolutions.map((r) => {
            if (r.id !== id) return r;
            const nextHistory = historyNote
              ? [
                  {
                    id: `hist-${Date.now()}`,
                    timestamp: now,
                    actor: actorName || "Pengguna",
                    note: historyNote,
                  },
                  ...r.history,
                ]
              : r.history;

            return {
              ...r,
              ...updates,
              updatedAt: now,
              history: nextHistory,
            };
          }),
        }));
      },

      deleteResolution: (id) => {
        set((state) => ({
          resolutions: state.resolutions.filter((r) => r.id !== id),
          selectedId: state.selectedId === id ? null : state.selectedId,
        }));
      },
    }),
    {
      name: "ecosystem-meeting-resolutions-storage",
      storage: createWorkspaceStorage(),
      version: 1,
    }
  )
);
