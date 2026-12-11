import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_MILESTONE_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  StrategicMilestone,
  Prerequisite,
  ReadinessStatus,
  Stakeholder,
  MilestoneUpdate,
  MilestoneStatus,
  PrerequisiteStatus,
} from "./types";

interface MilestoneStore {
  milestones: StrategicMilestone[];
  prerequisites: Prerequisite[];
  readinessCache: Record<string, ReadinessStatus>;
  stakeholders: Stakeholder[];
  updates: MilestoneUpdate[];
  selectedMilestoneId: string | null;

  // Actions
  createMilestone: (
    data: Omit<StrategicMilestone, "id" | "createdAt" | "updatedAt">
  ) => string;
  updateMilestone: (id: string, updates: Partial<StrategicMilestone>) => void;
  deleteMilestone: (id: string) => void;
  setMilestoneStatus: (id: string, status: MilestoneStatus) => void;

  addPrerequisite: (data: Omit<Prerequisite, "id">) => void;
  updatePrerequisite: (id: string, updates: Partial<Prerequisite>) => void;
  removePrerequisite: (id: string) => void;
  updatePrerequisiteStatus: (id: string, status: PrerequisiteStatus) => void;
  togglePrerequisiteCritical: (id: string) => void;

  addStakeholder: (data: Omit<Stakeholder, "id">) => void;
  removeStakeholder: (id: string) => void;

  addMilestoneUpdate: (milestoneId: string, content: string, authorName?: string) => void;
  setSelectedMilestoneId: (id: string | null) => void;
  calculateReadiness: (milestoneId: string) => ReadinessStatus;
}

const INITIAL_MILESTONES: StrategicMilestone[] = [];
const INITIAL_PREREQUISITES: Prerequisite[] = [];
const INITIAL_STAKEHOLDERS: Stakeholder[] = [];
const INITIAL_UPDATES: MilestoneUpdate[] = [];

export function computeReadinessFromList(
  milestoneId: string,
  allPrerequisites: Prerequisite[]
): ReadinessStatus {
  const prereqs = allPrerequisites.filter((p) => p.strategicMilestoneId === milestoneId);
  const criticals = prereqs.filter((p) => p.isCritical);

  const blockers: string[] = [];
  let overallStatus: "on_track" | "at_risk" | "delayed" = "on_track";

  const hasDelayedCritical = criticals.some(
    (p) => p.currentStatus === "delayed" || p.currentStatus === "needs_revision"
  );
  const hasAtRiskCritical = criticals.some((p) => p.currentStatus === "at_risk");

  if (hasDelayedCritical) {
    overallStatus = "delayed";
    criticals
      .filter((p) => p.currentStatus === "delayed" || p.currentStatus === "needs_revision")
      .forEach((p) => blockers.push(`${p.title} (${p.currentStatus.replace("_", " ")})`));
  } else if (hasAtRiskCritical) {
    overallStatus = "at_risk";
    criticals
      .filter((p) => p.currentStatus === "at_risk")
      .forEach((p) => blockers.push(`${p.title} (berisiko)`));
  } else {
    overallStatus = "on_track";
  }

  return {
    strategicMilestoneId: milestoneId,
    overallStatus,
    criticalBlockers: blockers,
    lastCalculatedAt: new Date().toISOString(),
  };
}

export const useMilestoneStore = create<MilestoneStore>()(
  persist(
    (set, get) => ({
      milestones: INITIAL_MILESTONES,
      prerequisites: INITIAL_PREREQUISITES,
      readinessCache: {},
      stakeholders: INITIAL_STAKEHOLDERS,
      updates: INITIAL_UPDATES,
      selectedMilestoneId: null,

      createMilestone: (data) => {
        const now = new Date().toISOString();
        const id = `sm-${Date.now()}`;
        const newMs: StrategicMilestone = {
          ...data,
          id,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          milestones: [...state.milestones, newMs],
          selectedMilestoneId: id,
        }));
        return id;
      },

      updateMilestone: (id, updates) => {
        set((state) => ({
          milestones: state.milestones.map((m) =>
            m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString() } : m
          ),
        }));
      },

      deleteMilestone: (id) => {
        set((state) => ({
          milestones: state.milestones.filter((m) => m.id !== id),
          prerequisites: state.prerequisites.filter((p) => p.strategicMilestoneId !== id),
          stakeholders: state.stakeholders.filter((s) => s.strategicMilestoneId !== id),
          updates: state.updates.filter((u) => u.strategicMilestoneId !== id),
          selectedMilestoneId: state.selectedMilestoneId === id ? null : state.selectedMilestoneId,
        }));
      },

      setMilestoneStatus: (id, status) => {
        set((state) => ({
          milestones: state.milestones.map((m) =>
            m.id === id ? { ...m, status, updatedAt: new Date().toISOString() } : m
          ),
        }));
      },

      addPrerequisite: (data) => {
        const newPre: Prerequisite = {
          ...data,
          id: `pre-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({ prerequisites: [...state.prerequisites, newPre] }));
      },

      updatePrerequisite: (id, updates) => {
        set((state) => ({
          prerequisites: state.prerequisites.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }));
      },

      removePrerequisite: (id) => {
        set((state) => ({
          prerequisites: state.prerequisites.filter((p) => p.id !== id),
        }));
      },

      updatePrerequisiteStatus: (id, status) => {
        set((state) => ({
          prerequisites: state.prerequisites.map((p) =>
            p.id === id ? { ...p, currentStatus: status } : p
          ),
        }));
      },

      togglePrerequisiteCritical: (id) => {
        set((state) => ({
          prerequisites: state.prerequisites.map((p) =>
            p.id === id ? { ...p, isCritical: !p.isCritical } : p
          ),
        }));
      },

      addStakeholder: (data) => {
        const newSh: Stakeholder = {
          ...data,
          id: `sh-${Date.now()}`,
        };
        set((state) => ({ stakeholders: [...state.stakeholders, newSh] }));
      },

      removeStakeholder: (id) => {
        set((state) => ({
          stakeholders: state.stakeholders.filter((s) => s.id !== id),
        }));
      },

      addMilestoneUpdate: (milestoneId, content, authorName = "Koordinator") => {
        const newUpd: MilestoneUpdate = {
          id: `upd-${Date.now()}`,
          strategicMilestoneId: milestoneId,
          content,
          authorName,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ updates: [newUpd, ...state.updates] }));
      },

      setSelectedMilestoneId: (id) => set({ selectedMilestoneId: id }),

      calculateReadiness: (milestoneId) => {
        return computeReadinessFromList(milestoneId, get().prerequisites);
      },
    }),
    {
      name: "ecosystem-milestone-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<MilestoneStore>;
        return {
          ...state,
          milestones: filterExactSeedRecords(
            Array.isArray(state.milestones) ? state.milestones : [],
            LEGACY_MILESTONE_SEED_FINGERPRINTS.milestones
          ),
          prerequisites: filterExactSeedRecords(
            Array.isArray(state.prerequisites) ? state.prerequisites : [],
            LEGACY_MILESTONE_SEED_FINGERPRINTS.prerequisites
          ),
          stakeholders: filterExactSeedRecords(
            Array.isArray(state.stakeholders) ? state.stakeholders : [],
            LEGACY_MILESTONE_SEED_FINGERPRINTS.stakeholders
          ),
          updates: filterExactSeedRecords(
            Array.isArray(state.updates) ? state.updates : [],
            LEGACY_MILESTONE_SEED_FINGERPRINTS.updates
          ),
        } as MilestoneStore;
      },
    }
  )
);
