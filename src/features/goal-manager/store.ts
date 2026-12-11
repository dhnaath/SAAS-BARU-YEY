import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_GOAL_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Goal,
  Contributor,
  GoalMilestone,
  CheckIn,
  GoalStatus,
} from "./types";

interface GoalStore {
  goals: Goal[];
  contributors: Contributor[];
  milestones: GoalMilestone[];
  checkIns: CheckIn[];
  selectedGoalId: string | null;

  // Actions
  createGoal: (goal: Omit<Goal, "id" | "createdAt" | "updatedAt">) => string;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  setGoalStatus: (id: string, status: GoalStatus) => void;

  addContributor: (contributor: Omit<Contributor, "id">) => void;
  removeContributor: (id: string) => void;
  updateContributorProgress: (id: string, currentProgress: number) => void;

  addMilestone: (milestone: Omit<GoalMilestone, "id">) => void;
  toggleMilestone: (id: string) => void;

  addCheckIn: (goalId: string, note: string, numericValue?: number) => void;
  setSelectedGoalId: (id: string | null) => void;
  getGoalProgress: (goalId: string) => number;
}

const INITIAL_GOALS: Goal[] = [];
const INITIAL_CONTRIBUTORS: Contributor[] = [];
const INITIAL_MILESTONES: GoalMilestone[] = [];
const INITIAL_CHECKINS: CheckIn[] = [];

export function computeGoalProgressFromLists(
  goalId: string,
  goals: Goal[],
  contributors: Contributor[],
  milestones: GoalMilestone[],
  visited = new Set<string>()
): number {
  if (visited.has(goalId)) return 0;
  visited.add(goalId);

  const goal = goals.find((g) => g.id === goalId);
  if (!goal) return 0;
  if (goal.status === "achieved") return 100;

  // 1. Sub-goals roll-up
  const subgoals = goals.filter((g) => g.parentGoalId === goalId);
  if (subgoals.length > 0) {
    const totalSubProgress = subgoals.reduce(
      (acc, sub) =>
        acc +
        computeGoalProgressFromLists(sub.id, goals, contributors, milestones, visited),
      0
    );
    return Math.round(totalSubProgress / subgoals.length);
  }

  // 2. Numeric target
  if (goal.progressMetric?.type === "numeric_target") {
    const { startValue = 0, targetValue = 100, currentValue = 0 } =
      goal.progressMetric.config;
    const range = targetValue - startValue;
    if (range === 0) return 100;
    const pct = ((currentValue - startValue) / range) * 100;
    return Math.min(100, Math.max(0, Math.round(pct)));
  }

  // 3. Milestone based
  if (goal.progressMetric?.type === "milestone_based") {
    const goalMs = milestones.filter((m) => m.goalId === goalId);
    if (goalMs.length === 0) return 0;
    const achieved = goalMs.filter((m) => m.status === "achieved").length;
    return Math.round((achieved / goalMs.length) * 100);
  }

  // 4. Contributors based (task_completion or habit_consistency)
  const goalCons = contributors.filter((c) => c.goalId === goalId);
  if (goalCons.length > 0) {
    const totalWeight = goalCons.reduce((acc, c) => acc + c.weight, 0);
    if (totalWeight > 0) {
      const weightedSum = goalCons.reduce(
        (acc, c) => acc + c.currentProgress * (c.weight / totalWeight),
        0
      );
      return Math.min(100, Math.max(0, Math.round(weightedSum)));
    }
  }

  return 0;
}

export const useGoalStore = create<GoalStore>()(
  persist(
    (set, get) => ({
      goals: INITIAL_GOALS,
      contributors: INITIAL_CONTRIBUTORS,
      milestones: INITIAL_MILESTONES,
      checkIns: INITIAL_CHECKINS,
      selectedGoalId: null,

      createGoal: (goalData) => {
        const now = new Date().toISOString();
        const id = `goal-${Date.now()}`;
        const newGoal: Goal = {
          ...goalData,
          id,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          goals: [...state.goals, newGoal],
          selectedGoalId: id,
        }));
        return id;
      },

      updateGoal: (id, updates) => {
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
          ),
        }));
      },

      deleteGoal: (id) => {
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id && g.parentGoalId !== id),
          contributors: state.contributors.filter((c) => c.goalId !== id),
          milestones: state.milestones.filter((m) => m.goalId !== id),
          checkIns: state.checkIns.filter((ci) => ci.goalId !== id),
          selectedGoalId: state.selectedGoalId === id ? null : state.selectedGoalId,
        }));
      },

      setGoalStatus: (id, status) => {
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === id ? { ...g, status, updatedAt: new Date().toISOString() } : g
          ),
        }));
      },

      addContributor: (data) => {
        const newCon: Contributor = {
          ...data,
          id: `con-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({ contributors: [...state.contributors, newCon] }));
      },

      removeContributor: (id) => {
        set((state) => ({
          contributors: state.contributors.filter((c) => c.id !== id),
        }));
      },

      updateContributorProgress: (id, currentProgress) => {
        set((state) => ({
          contributors: state.contributors.map((c) =>
            c.id === id ? { ...c, currentProgress } : c
          ),
        }));
      },

      addMilestone: (data) => {
        const newMs: GoalMilestone = {
          ...data,
          id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({ milestones: [...state.milestones, newMs] }));
      },

      toggleMilestone: (id) => {
        set((state) => ({
          milestones: state.milestones.map((m) =>
            m.id === id
              ? { ...m, status: m.status === "achieved" ? "upcoming" : "achieved" }
              : m
          ),
        }));
      },

      addCheckIn: (goalId, note, numericValue) => {
        const goal = get().goals.find((g) => g.id === goalId);
        const currentProg = get().getGoalProgress(goalId);

        const newCheckIn: CheckIn = {
          id: `chk-${Date.now()}`,
          goalId,
          checkedAt: new Date().toISOString(),
          progressSnapshot: currentProg,
          note,
          numericValue,
        };

        if (goal?.progressMetric?.type === "numeric_target" && numericValue !== undefined) {
          set((state) => ({
            goals: state.goals.map((g) =>
              g.id === goalId && g.progressMetric
                ? {
                    ...g,
                    progressMetric: {
                      ...g.progressMetric,
                      config: { ...g.progressMetric.config, currentValue: numericValue },
                    },
                    updatedAt: new Date().toISOString(),
                  }
                : g
            ),
          }));
        }

        set((state) => ({ checkIns: [newCheckIn, ...state.checkIns] }));
      },

      setSelectedGoalId: (id) => set({ selectedGoalId: id }),

      getGoalProgress: (goalId) => {
        const { goals, contributors, milestones } = get();
        return computeGoalProgressFromLists(goalId, goals, contributors, milestones);
      },
    }),
    {
      name: "ecosystem-goal-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<GoalStore>;
        return {
          ...state,
          goals: filterExactSeedRecords(
            Array.isArray(state.goals) ? state.goals : [],
            LEGACY_GOAL_SEED_FINGERPRINTS.goals
          ),
          contributors: filterExactSeedRecords(
            Array.isArray(state.contributors) ? state.contributors : [],
            LEGACY_GOAL_SEED_FINGERPRINTS.contributors
          ),
          milestones: filterExactSeedRecords(
            Array.isArray(state.milestones) ? state.milestones : [],
            LEGACY_GOAL_SEED_FINGERPRINTS.milestones
          ),
          checkIns: filterExactSeedRecords(
            Array.isArray(state.checkIns) ? state.checkIns : [],
            LEGACY_GOAL_SEED_FINGERPRINTS.checkIns
          ),
        } as GoalStore;
      },
    }
  )
);
