import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_APPROVAL_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  ApprovalFlow,
  ApprovalRequest,
  ApprovalDecision,
  Delegate,
  DecisionType,
} from "./types";

interface ApprovalStore {
  flows: ApprovalFlow[];
  requests: ApprovalRequest[];
  delegates: Delegate[];
  selectedRequestId: string | null;

  // Actions
  submitDecision: (
    requestId: string,
    decision: DecisionType,
    comments: string,
    approverName?: string
  ) => { success: boolean; message: string };

  createRequest: (data: {
    flowId: string;
    title: string;
    entityType: string;
    entityId: string;
    entitySummary: string;
    requestedBy: string;
  }) => void;

  createFlow: (flow: Omit<ApprovalFlow, "id" | "createdAt">) => void;
  updateFlow: (id: string, flow: Partial<ApprovalFlow>) => void;
  deleteFlow: (id: string) => void;
  duplicateFlow: (id: string) => void;

  addDelegate: (delegate: Omit<Delegate, "id">) => void;
  deleteDelegate: (id: string) => void;

  cancelRequest: (requestId: string) => void;
  setSelectedRequestId: (id: string | null) => void;
}

const INITIAL_FLOWS: ApprovalFlow[] = [];

const INITIAL_REQUESTS: ApprovalRequest[] = [];

const INITIAL_DELEGATES: Delegate[] = [];

export const useApprovalStore = create<ApprovalStore>()(
  persist(
    (set, get) => ({
      flows: INITIAL_FLOWS,
      requests: INITIAL_REQUESTS,
      delegates: INITIAL_DELEGATES,
      selectedRequestId: null,

      submitDecision: (requestId, decision, comments, approverName = "Anda (Approver)") => {
        const req = get().requests.find((r) => r.id === requestId);
        if (!req || req.status !== "pending") {
          return { success: false, message: "Permintaan approval tidak dapat diproses." };
        }

        const flow = get().flows.find((f) => f.id === req.approvalFlowId);
        const currentStep = flow?.steps.find((s) => s.order === req.currentStepOrder);

        const newDecision: ApprovalDecision = {
          id: `dec-${Date.now()}`,
          approvalRequestId: requestId,
          stepOrder: req.currentStepOrder,
          approverId: "current_user",
          approverName,
          decision,
          comments: comments || "Tanpa catatan tambahan.",
          decidedAt: new Date().toISOString(),
        };

        const updatedDecisions = [...req.decisions, newDecision];

        if (decision === "rejected") {
          // Rejection terminates or rejects request
          set((state) => ({
            requests: state.requests.map((r) =>
              r.id === requestId
                ? {
                    ...r,
                    status: "rejected",
                    completedAt: new Date().toISOString(),
                    decisions: updatedDecisions,
                  }
                : r
            ),
          }));
          return { success: true, message: "Keputusan Ditolak tercatat. Permintaan ditolak." };
        }

        // Decision approved / delegated
        const totalSteps = flow?.steps.length || 1;
        const isLastStep = req.currentStepOrder >= totalSteps;

        // Check if step requirement met (simple 1 required or min requirement)
        const stepDecisions = updatedDecisions.filter(
          (d) => d.stepOrder === req.currentStepOrder && d.decision === "approved"
        );
        const minReq = currentStep?.minApprovalsRequired || 1;

        if (stepDecisions.length >= minReq) {
          if (isLastStep) {
            // Completed approved
            set((state) => ({
              requests: state.requests.map((r) =>
                r.id === requestId
                  ? {
                      ...r,
                      status: "approved",
                      completedAt: new Date().toISOString(),
                      decisions: updatedDecisions,
                    }
                  : r
              ),
            }));
            return {
              success: true,
              message: "Persetujuan final selesai! Permintaan resmi Berstatus Approved.",
            };
          } else {
            // Advance to next step
            set((state) => ({
              requests: state.requests.map((r) =>
                r.id === requestId
                  ? {
                      ...r,
                      currentStepOrder: r.currentStepOrder + 1,
                      decisions: updatedDecisions,
                    }
                  : r
              ),
            }));
            return {
              success: true,
              message: `Tahap ${req.currentStepOrder} disetujui. Request maju ke Tahap ${req.currentStepOrder + 1}.`,
            };
          }
        } else {
          // Still waiting for more approvals on this step
          set((state) => ({
            requests: state.requests.map((r) =>
              r.id === requestId ? { ...r, decisions: updatedDecisions } : r
            ),
          }));
          return {
            success: true,
            message: `Keputusan dicatat (${stepDecisions.length}/${minReq} persetujuan terpenuhi).`,
          };
        }
      },

      createRequest: (data) => {
        const flow = get().flows.find((f) => f.id === data.flowId);
        const newReq: ApprovalRequest = {
          id: `req-${Date.now()}`,
          approvalFlowId: data.flowId,
          flowName: flow?.name || "Standard Approval",
          title: data.title,
          entityType: data.entityType,
          entityId: data.entityId,
          entitySummary: data.entitySummary,
          requestedBy: data.requestedBy,
          currentStepOrder: 1,
          status: "pending",
          createdAt: new Date().toISOString(),
          completedAt: null,
          decisions: [],
        };

        set((state) => ({ requests: [newReq, ...state.requests] }));
      },

      createFlow: (flowData) => {
        const newFlow: ApprovalFlow = {
          ...flowData,
          id: `flow-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ flows: [...state.flows, newFlow] }));
      },

      updateFlow: (id, updates) => {
        set((state) => ({
          flows: state.flows.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        }));
      },

      deleteFlow: (id) => {
        set((state) => ({
          flows: state.flows.filter((f) => f.id !== id),
        }));
      },

      duplicateFlow: (id) => {
        const f = get().flows.find((x) => x.id === id);
        if (!f) return;
        const dupe: ApprovalFlow = {
          ...f,
          id: `flow-${Date.now()}`,
          name: `${f.name} (Copy)`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ flows: [...state.flows, dupe] }));
      },

      addDelegate: (data) => {
        const newDel: Delegate = {
          ...data,
          id: `del-${Date.now()}`,
        };
        set((state) => ({ delegates: [...state.delegates, newDel] }));
      },

      deleteDelegate: (id) => {
        set((state) => ({
          delegates: state.delegates.filter((d) => d.id !== id),
        }));
      },

      cancelRequest: (requestId) => {
        set((state) => ({
          requests: state.requests.map((r) =>
            r.id === requestId
              ? { ...r, status: "cancelled", completedAt: new Date().toISOString() }
              : r
          ),
        }));
      },

      setSelectedRequestId: (id) => set({ selectedRequestId: id }),
    }),
    {
      name: "ecosystem-approval-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<ApprovalStore>;
        return {
          ...state,
          flows: filterExactSeedRecords(Array.isArray(state.flows) ? state.flows : [], LEGACY_APPROVAL_SEED_FINGERPRINTS.flows),
          requests: filterExactSeedRecords(Array.isArray(state.requests) ? state.requests : [], LEGACY_APPROVAL_SEED_FINGERPRINTS.requests),
          delegates: filterExactSeedRecords(Array.isArray(state.delegates) ? state.delegates : [], LEGACY_APPROVAL_SEED_FINGERPRINTS.delegates),
        } as ApprovalStore;
      },
    }
  )
);
