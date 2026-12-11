import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import type {
  MindfulnessSessionEntry,
  NutritionLogEntry,
  StressCheckInEntry,
} from "./types";

interface PersonalWellbeingState {
  stressCheckIns: StressCheckInEntry[];
  mindfulnessSessions: MindfulnessSessionEntry[];
  nutritionLogs: NutritionLogEntry[];
  completedSelfCareIds: string[];

  upsertStressCheckIn: (item: StressCheckInEntry) => void;
  deleteStressCheckIn: (id: string) => void;

  addMindfulnessSession: (item: MindfulnessSessionEntry) => void;
  deleteMindfulnessSession: (id: string) => void;

  upsertNutritionLog: (item: NutritionLogEntry) => void;
  deleteNutritionLog: (id: string) => void;

  toggleSelfCareGuideId: (id: string) => void;
  resetSelfCareChecklist: () => void;
}

export const usePersonalWellbeingStore = create<PersonalWellbeingState>()(
  persist(
    (set) => ({
      // Strictly empty defaults per AGENTS.md
      stressCheckIns: [],
      mindfulnessSessions: [],
      nutritionLogs: [],
      completedSelfCareIds: [],

      upsertStressCheckIn: (item) =>
        set((s) => ({
          stressCheckIns: s.stressCheckIns.some((x) => x.id === item.id)
            ? s.stressCheckIns.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.stressCheckIns],
        })),
      deleteStressCheckIn: (id) =>
        set((s) => ({
          stressCheckIns: s.stressCheckIns.filter((x) => x.id !== id),
        })),

      addMindfulnessSession: (item) =>
        set((s) => ({
          mindfulnessSessions: [item, ...s.mindfulnessSessions],
        })),
      deleteMindfulnessSession: (id) =>
        set((s) => ({
          mindfulnessSessions: s.mindfulnessSessions.filter((x) => x.id !== id),
        })),

      upsertNutritionLog: (item) =>
        set((s) => ({
          nutritionLogs: s.nutritionLogs.some((x) => x.id === item.id)
            ? s.nutritionLogs.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.nutritionLogs],
        })),
      deleteNutritionLog: (id) =>
        set((s) => ({
          nutritionLogs: s.nutritionLogs.filter((x) => x.id !== id),
        })),

      toggleSelfCareGuideId: (id) =>
        set((s) => ({
          completedSelfCareIds: s.completedSelfCareIds.includes(id)
            ? s.completedSelfCareIds.filter((x) => x !== id)
            : [...s.completedSelfCareIds, id],
        })),
      resetSelfCareChecklist: () => set({ completedSelfCareIds: [] }),
    }),
    {
      name: "personal-wellbeing-workspace-storage",
      storage: createWorkspaceStorage(),
    }
  )
);
