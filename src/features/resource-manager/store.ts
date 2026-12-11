import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_RESOURCE_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Resource,
  Allocation,
  ConflictRecord,
  AllocationStatus,
} from "./types";

interface ResourceStore {
  resources: Resource[];
  allocations: Allocation[];
  conflicts: ConflictRecord[];
  selectedResourceId: string | null;

  // Actions
  createResource: (res: Omit<Resource, "id" | "createdAt">) => string;
  updateResource: (id: string, updates: Partial<Resource>) => void;
  deleteResource: (id: string) => void;

  createAllocation: (alloc: Omit<Allocation, "id">) => { allocationId: string; hasConflict: boolean };
  updateAllocationStatus: (id: string, status: AllocationStatus) => void;
  releaseAllocation: (id: string) => void;

  resolveConflict: (conflictId: string, resolutionNote: string) => void;
  setSelectedResourceId: (id: string | null) => void;
}

const INITIAL_RESOURCES: Resource[] = [];

const INITIAL_ALLOCATIONS: Allocation[] = [];

const INITIAL_CONFLICTS: ConflictRecord[] = [];

export const useResourceStore = create<ResourceStore>()(
  persist(
    (set, get) => ({
      resources: INITIAL_RESOURCES,
      allocations: INITIAL_ALLOCATIONS,
      conflicts: INITIAL_CONFLICTS,
      selectedResourceId: null,

      createResource: (data) => {
        const id = `res-${Date.now()}`;
        const newRes: Resource = {
          ...data,
          id,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ resources: [...state.resources, newRes] }));
        return id;
      },

      updateResource: (id, updates) => {
        set((state) => ({
          resources: state.resources.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        }));
      },

      deleteResource: (id) => {
        set((state) => ({
          resources: state.resources.filter((r) => r.id !== id),
          allocations: state.allocations.filter((a) => a.resourceId !== id),
          conflicts: state.conflicts.filter((c) => c.resourceId !== id),
          selectedResourceId: state.selectedResourceId === id ? null : state.selectedResourceId,
        }));
      },

      createAllocation: (data) => {
        const { resources, allocations, conflicts } = get();
        const res = resources.find((r) => r.id === data.resourceId);
        const allocId = `alloc-${Date.now()}`;
        const newAlloc: Allocation = {
          ...data,
          id: allocId,
        };

        let hasConflict = false;
        let newConflicts = [...conflicts];

        // Exclusive resource conflict check
        if (res?.isExclusive) {
          const overlapping = allocations.filter((a) => {
            if (a.resourceId !== data.resourceId) return false;
            if (a.status !== "active" && a.status !== "planned") return false;

            // Check datetime overlap
            const startA = new Date(data.periodStart).getTime();
            const endA = new Date(data.periodEnd).getTime();
            const startB = new Date(a.periodStart).getTime();
            const endB = new Date(a.periodEnd).getTime();

            return Math.max(startA, startB) < Math.min(endA, endB);
          });

          if (overlapping.length > 0) {
            hasConflict = true;
            newConflicts.push({
              id: `conf-${Date.now()}`,
              resourceId: data.resourceId,
              resourceName: data.resourceName,
              conflictingAllocationIds: [allocId, ...overlapping.map((o) => o.id)],
              detectedAt: new Date().toISOString(),
              resolved: false,
              resolutionNote: `Tumpang tindih rentang waktu dengan ${overlapping.length} alokasi aktif.`,
            });
          }
        }

        set({
          allocations: [newAlloc, ...allocations],
          conflicts: newConflicts,
        });

        return { allocationId: allocId, hasConflict };
      },

      updateAllocationStatus: (id, status) => {
        set((state) => ({
          allocations: state.allocations.map((a) => (a.id === id ? { ...a, status } : a)),
        }));
      },

      releaseAllocation: (id) => {
        set((state) => ({
          allocations: state.allocations.map((a) =>
            a.id === id ? { ...a, status: "completed" } : a
          ),
        }));
      },

      resolveConflict: (conflictId, resolutionNote) => {
        set((state) => ({
          conflicts: state.conflicts.map((c) =>
            c.id === conflictId ? { ...c, resolved: true, resolutionNote } : c
          ),
        }));
      },

      setSelectedResourceId: (id) => set({ selectedResourceId: id }),
    }),
    {
      name: "ecosystem-resource-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<ResourceStore>;
        return {
          ...state,
          resources: filterExactSeedRecords(Array.isArray(state.resources) ? state.resources : [], LEGACY_RESOURCE_SEED_FINGERPRINTS.resources),
          allocations: filterExactSeedRecords(Array.isArray(state.allocations) ? state.allocations : [], LEGACY_RESOURCE_SEED_FINGERPRINTS.allocations),
          conflicts: filterExactSeedRecords(Array.isArray(state.conflicts) ? state.conflicts : [], LEGACY_RESOURCE_SEED_FINGERPRINTS.conflicts),
        } as ResourceStore;
      },
    }
  )
);
