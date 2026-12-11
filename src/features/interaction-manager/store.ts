import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_INTERACTION_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Interaction,
  FollowUp,
  InteractionParticipant,
  FollowUpStatus,
} from "./types";

interface InteractionStore {
  interactions: Interaction[];
  followUps: FollowUp[];
  participants: InteractionParticipant[];
  selectedPersonId: string | null;

  // Actions
  logInteraction: (
    interaction: Omit<Interaction, "id" | "createdAt">,
    initialFollowUp?: { description: string; dueDate: string }
  ) => string;
  updateInteraction: (id: string, updates: Partial<Interaction>) => void;
  deleteInteraction: (id: string) => void;

  addFollowUp: (data: Omit<FollowUp, "id">) => void;
  updateFollowUpStatus: (id: string, status: FollowUpStatus) => void;
  convertFollowUpToTask: (followUpId: string, taskId: string) => void;

  setSelectedPersonId: (personId: string | null) => void;
}

const INITIAL_INTERACTIONS: Interaction[] = [];

const INITIAL_FOLLOWUPS: FollowUp[] = [];

export const useInteractionStore = create<InteractionStore>()(
  persist(
    (set, get) => ({
      interactions: INITIAL_INTERACTIONS,
      followUps: INITIAL_FOLLOWUPS,
      participants: [],
      selectedPersonId: null,

      logInteraction: (data, initialFollowUp) => {
        const id = `int-${Date.now()}`;
        const now = new Date().toISOString();
        const newInt: Interaction = {
          ...data,
          id,
          createdAt: now,
        };

        const newFollowUps = [...get().followUps];
        if (initialFollowUp && initialFollowUp.description.trim()) {
          newFollowUps.push({
            id: `fu-${Date.now()}`,
            interactionId: id,
            description: initialFollowUp.description.trim(),
            dueDate: initialFollowUp.dueDate || now.split("T")[0],
            status: "pending",
          });
        }

        set((state) => ({
          interactions: [newInt, ...state.interactions],
          followUps: newFollowUps,
        }));

        return id;
      },

      updateInteraction: (id, updates) => {
        set((state) => ({
          interactions: state.interactions.map((i) =>
            i.id === id ? { ...i, ...updates } : i
          ),
        }));
      },

      deleteInteraction: (id) => {
        set((state) => ({
          interactions: state.interactions.filter((i) => i.id !== id),
          followUps: state.followUps.filter((f) => f.interactionId !== id),
          participants: state.participants.filter((p) => p.interactionId !== id),
        }));
      },

      addFollowUp: (data) => {
        const newFu: FollowUp = {
          ...data,
          id: `fu-${Date.now()}`,
        };
        set((state) => ({ followUps: [...state.followUps, newFu] }));
      },

      updateFollowUpStatus: (id, status) => {
        set((state) => ({
          followUps: state.followUps.map((f) =>
            f.id === id ? { ...f, status } : f
          ),
        }));
      },

      convertFollowUpToTask: (followUpId, taskId) => {
        set((state) => ({
          followUps: state.followUps.map((f) =>
            f.id === followUpId ? { ...f, linkedTaskId: taskId } : f
          ),
        }));
      },

      setSelectedPersonId: (id) => set({ selectedPersonId: id }),
    }),
    {
      name: "ecosystem-interaction-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<InteractionStore>;
        return {
          ...state,
          interactions: filterExactSeedRecords(Array.isArray(state.interactions) ? state.interactions : [], LEGACY_INTERACTION_SEED_FINGERPRINTS.interactions),
          followUps: filterExactSeedRecords(Array.isArray(state.followUps) ? state.followUps : [], LEGACY_INTERACTION_SEED_FINGERPRINTS.followUps),
        } as InteractionStore;
      },
    }
  )
);
