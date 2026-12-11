import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_WORKFLOW_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  WorkflowDefinition,
  Stage,
  Transition,
  WorkflowInstance,
  WorkflowHistory,
} from "./types";

interface WorkflowStore {
  definitions: WorkflowDefinition[];
  instances: WorkflowInstance[];
  selectedDefinitionId: string | null;
  selectedInstanceId: string | null;

  setSelectedDefinitionId: (id: string | null) => void;
  setSelectedInstanceId: (id: string | null) => void;

  // Definitions
  createDefinition: (data: Omit<WorkflowDefinition, "id" | "createdAt">) => string;
  updateDefinition: (id: string, updates: Partial<WorkflowDefinition>) => void;
  deleteDefinition: (id: string) => void;

  // Stages & Transitions
  addStage: (defId: string, stage: Omit<Stage, "id" | "workflowDefinitionId">) => void;
  addTransition: (defId: string, transition: Omit<Transition, "id" | "workflowDefinitionId">) => void;
  deleteTransition: (defId: string, transitionId: string) => void;

  // Instance execution
  createInstance: (data: Omit<WorkflowInstance, "id" | "startedAt" | "status" | "history">) => string;
  advanceTransition: (
    instanceId: string,
    transitionId: string,
    performedBy: string,
    note?: string
  ) => { success: boolean; error?: string };
  moveInstanceToStage: (
    instanceId: string,
    toStageId: string,
    performedBy: string,
    note?: string
  ) => { success: boolean; error?: string };
  updateInstance: (instanceId: string, updates: Partial<WorkflowInstance>) => void;
  deleteInstance: (instanceId: string) => void;
  cancelInstance: (instanceId: string) => void;
}

const INITIAL_DEFINITIONS: WorkflowDefinition[] = [
  {
    id: "wf-def-review",
    name: "2-Stage Deliverable Review & Legal Sign-off",
    description: "Standard pipeline for formal client documents and architecture deliverables.",
    initialStageId: "stg-draft",
    applicableEntityTypes: ["deliverable", "document"],
    createdAt: "2026-09-10T00:00:00Z",
    version: 1,
    stages: [
      { id: "stg-draft", workflowDefinitionId: "wf-def-review", name: "Drafting", order: 1, isTerminal: false, slaHours: 48 },
      { id: "stg-peer", workflowDefinitionId: "wf-def-review", name: "Peer Review", order: 2, isTerminal: false, slaHours: 24 },
      { id: "stg-legal", workflowDefinitionId: "wf-def-review", name: "Legal & Compliance", order: 3, isTerminal: false, slaHours: 48 },
      { id: "stg-approved", workflowDefinitionId: "wf-def-review", name: "Approved / Done", order: 4, isTerminal: true },
    ],
    transitions: [
      {
        id: "tr-1",
        workflowDefinitionId: "wf-def-review",
        fromStageId: "stg-draft",
        toStageId: "stg-peer",
        label: "Submit to Peer Review",
        rules: [
          { id: "r-1", transitionId: "tr-1", type: "required_field", config: { field: "fileAttachment" }, errorMessage: "File attachment required" },
        ],
      },
      {
        id: "tr-2",
        workflowDefinitionId: "wf-def-review",
        fromStageId: "stg-peer",
        toStageId: "stg-legal",
        label: "Peer Sign-off",
        rules: [
          { id: "r-2", transitionId: "tr-2", type: "required_approval_count", config: { minApprovals: 1 }, errorMessage: "Requires at least 1 peer approval" },
        ],
      },
      {
        id: "tr-3",
        workflowDefinitionId: "wf-def-review",
        fromStageId: "stg-peer",
        toStageId: "stg-draft",
        label: "Request Revision",
        rules: [],
      },
      {
        id: "tr-4",
        workflowDefinitionId: "wf-def-review",
        fromStageId: "stg-legal",
        toStageId: "stg-approved",
        label: "Final Legal Sign-off",
        rules: [
          { id: "r-3", transitionId: "tr-4", type: "required_role", config: { role: "legal_approver" }, errorMessage: "Only authorized legal officers can sign off" },
        ],
      },
      {
        id: "tr-5",
        workflowDefinitionId: "wf-def-review",
        fromStageId: "stg-legal",
        toStageId: "stg-draft",
        label: "Legal Reject to Draft",
        rules: [],
      },
    ],
  },
  {
    id: "wf-def-bug",
    name: "Engineering Bug Triage & Fix Workflow",
    description: "Triage, reproduction, fix validation, and staging deployment pipeline.",
    initialStageId: "stg-triage",
    applicableEntityTypes: ["task"],
    createdAt: "2026-09-12T00:00:00Z",
    version: 1,
    stages: [
      { id: "stg-triage", workflowDefinitionId: "wf-def-bug", name: "Triage & Reproduction", order: 1, isTerminal: false, slaHours: 12 },
      { id: "stg-dev", workflowDefinitionId: "wf-def-bug", name: "In Development", order: 2, isTerminal: false, slaHours: 36 },
      { id: "stg-qa", workflowDefinitionId: "wf-def-bug", name: "QA Staging Verification", order: 3, isTerminal: false, slaHours: 24 },
      { id: "stg-closed", workflowDefinitionId: "wf-def-bug", name: "Closed & Released", order: 4, isTerminal: true },
    ],
    transitions: [
      { id: "tr-b1", workflowDefinitionId: "wf-def-bug", fromStageId: "stg-triage", toStageId: "stg-dev", label: "Confirmed Bug", rules: [] },
      { id: "tr-b2", workflowDefinitionId: "wf-def-bug", fromStageId: "stg-dev", toStageId: "stg-qa", label: "Ready for QA", rules: [] },
      { id: "tr-b3", workflowDefinitionId: "wf-def-bug", fromStageId: "stg-qa", toStageId: "stg-closed", label: "QA Passed", rules: [] },
      { id: "tr-b4", workflowDefinitionId: "wf-def-bug", fromStageId: "stg-qa", toStageId: "stg-dev", label: "Failed QA", rules: [] },
    ],
  },
];

const INITIAL_INSTANCES: WorkflowInstance[] = [];

export const useWorkflowStore = create<WorkflowStore>()(
  persist(
    (set, get) => ({
      definitions: INITIAL_DEFINITIONS,
      instances: INITIAL_INSTANCES,
      selectedDefinitionId: "wf-def-review",
      selectedInstanceId: null,

      setSelectedDefinitionId: (id) => set({ selectedDefinitionId: id }),
      setSelectedInstanceId: (id) => set({ selectedInstanceId: id }),

      createDefinition: (data) => {
        const id = `wf-def-${Date.now()}`;
        const newDef: WorkflowDefinition = {
          ...data,
          id,
          createdAt: new Date().toISOString(),
          version: 1,
        };
        set((state) => ({
          definitions: [newDef, ...state.definitions],
          selectedDefinitionId: id,
        }));
        return id;
      },

      updateDefinition: (id, updates) => {
        set((state) => ({
          definitions: state.definitions.map((d) => (d.id === id ? { ...d, ...updates } : d)),
        }));
      },

      deleteDefinition: (id) => {
        set((state) => ({
          definitions: state.definitions.filter((d) => d.id !== id),
          selectedDefinitionId: state.selectedDefinitionId === id ? null : state.selectedDefinitionId,
        }));
      },

      addStage: (defId, stage) => {
        const newStage: Stage = {
          ...stage,
          id: `stg-${Date.now()}`,
          workflowDefinitionId: defId,
        };
        set((state) => ({
          definitions: state.definitions.map((d) =>
            d.id === defId ? { ...d, stages: [...d.stages, newStage] } : d
          ),
        }));
      },

      addTransition: (defId, transition) => {
        const newTrans: Transition = {
          ...transition,
          id: `tr-${Date.now()}`,
          workflowDefinitionId: defId,
        };
        set((state) => ({
          definitions: state.definitions.map((d) =>
            d.id === defId ? { ...d, transitions: [...d.transitions, newTrans] } : d
          ),
        }));
      },

      deleteTransition: (defId, transitionId) => {
        set((state) => ({
          definitions: state.definitions.map((d) =>
            d.id === defId
              ? { ...d, transitions: d.transitions.filter((t) => t.id !== transitionId) }
              : d
          ),
        }));
      },

      createInstance: (data) => {
        const id = `wf-inst-${Date.now()}`;
        const newInst: WorkflowInstance = {
          ...data,
          id,
          startedAt: new Date().toISOString(),
          status: "active",
          history: [],
        };
        set((state) => ({
          instances: [newInst, ...state.instances],
          selectedInstanceId: id,
        }));
        return id;
      },

      advanceTransition: (instanceId, transitionId, performedBy, note) => {
        const state = get();
        const instance = state.instances.find((i) => i.id === instanceId);
        if (!instance) return { success: false, error: "Instance not found" };

        const def = state.definitions.find((d) => d.id === instance.workflowDefinitionId);
        if (!def) return { success: false, error: "Workflow definition not found" };

        const transition = def.transitions.find((t) => t.id === transitionId);
        if (!transition) return { success: false, error: "Transition not found" };

        // Ensure transition is valid from current stage
        if (transition.fromStageId !== instance.currentStageId) {
          return { success: false, error: "Invalid transition from current stage" };
        }

        // Validate rules
        for (const rule of transition.rules) {
          if (rule.type === "required_field" && !performedBy) {
            return { success: false, error: rule.errorMessage };
          }
        }

        const targetStage = def.stages.find((s) => s.id === transition.toStageId);
        const isTerminal = targetStage?.isTerminal ?? false;

        const newHistoryEntry: WorkflowHistory = {
          id: `h-${Date.now()}`,
          workflowInstanceId: instanceId,
          fromStageId: transition.fromStageId,
          toStageId: transition.toStageId,
          transitionId,
          transitionLabel: transition.label,
          performedBy,
          performedAt: new Date().toISOString(),
          note,
        };

        set((s) => ({
          instances: s.instances.map((inst) =>
            inst.id === instanceId
              ? {
                  ...inst,
                  currentStageId: transition.toStageId,
                  status: isTerminal ? "completed" : "active",
                  completedAt: isTerminal ? new Date().toISOString() : undefined,
                  history: [...inst.history, newHistoryEntry],
                }
              : inst
          ),
        }));

        return { success: true };
      },

      moveInstanceToStage: (instanceId, toStageId, performedBy, note) => {
        const state = get();
        const instance = state.instances.find((i) => i.id === instanceId);
        if (!instance) return { success: false, error: "Item alur tidak ditemukan." };
        if (instance.currentStageId === toStageId) return { success: true };

        const def = state.definitions.find((d) => d.id === instance.workflowDefinitionId);
        if (!def) return { success: false, error: "Blueprint workflow tidak ditemukan." };

        const targetStage = def.stages.find((s) => s.id === toStageId);
        if (!targetStage) return { success: false, error: "Tahap tujuan tidak ditemukan." };

        // Prefer a defined transition if available
        const definedTrans = def.transitions.find(
          (t) => t.fromStageId === instance.currentStageId && t.toStageId === toStageId
        );

        const isTerminal = targetStage.isTerminal;
        const newHistoryEntry: WorkflowHistory = {
          id: `h-${Date.now()}`,
          workflowInstanceId: instanceId,
          fromStageId: instance.currentStageId,
          toStageId,
          transitionId: definedTrans?.id ?? `manual-${Date.now()}`,
          transitionLabel: definedTrans?.label ?? `Pindah ke ${targetStage.name}`,
          performedBy,
          performedAt: new Date().toISOString(),
          note,
        };

        set((s) => ({
          instances: s.instances.map((inst) =>
            inst.id === instanceId
              ? {
                  ...inst,
                  currentStageId: toStageId,
                  status: isTerminal ? "completed" : "active",
                  completedAt: isTerminal ? new Date().toISOString() : undefined,
                  history: [...inst.history, newHistoryEntry],
                }
              : inst
          ),
        }));

        return { success: true };
      },

      updateInstance: (instanceId, updates) => {
        set((state) => ({
          instances: state.instances.map((i) =>
            i.id === instanceId ? { ...i, ...updates } : i
          ),
        }));
      },

      deleteInstance: (instanceId) => {
        set((state) => ({
          instances: state.instances.filter((i) => i.id !== instanceId),
          selectedInstanceId:
            state.selectedInstanceId === instanceId ? null : state.selectedInstanceId,
        }));
      },

      cancelInstance: (instanceId) => {
        set((state) => ({
          instances: state.instances.map((i) =>
            i.id === instanceId ? { ...i, status: "cancelled", completedAt: new Date().toISOString() } : i
          ),
        }));
      },
    }),
    {
      name: "ecosystem-workflow-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<WorkflowStore>;
        const nextInstances = filterExactSeedRecords(Array.isArray(state.instances) ? state.instances : [], LEGACY_WORKFLOW_SEED_FINGERPRINTS.instances);
        const hasSelected = nextInstances.some((i) => i.id === state.selectedInstanceId);
        return {
          ...state,
          instances: nextInstances,
          selectedInstanceId: hasSelected ? (state.selectedInstanceId ?? null) : null,
        } as WorkflowStore;
      },
    }
  )
);
