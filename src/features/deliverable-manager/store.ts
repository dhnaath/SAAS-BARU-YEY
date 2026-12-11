import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_DELIVERABLE_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Deliverable,
  DeliverableStatus,
  Requirement,
  Submission,
  Review,
  Approval,
  Stakeholder,
} from "./types";

interface DeliverableStore {
  deliverables: Deliverable[];
  selectedDeliverableId: string | null;

  setSelectedDeliverableId: (id: string | null) => void;
  createDeliverable: (data: Omit<Deliverable, "id" | "createdAt" | "updatedAt">) => string;
  updateDeliverable: (id: string, updates: Partial<Deliverable>) => void;
  deleteDeliverable: (id: string) => void;

  // Requirements (DoD)
  addRequirement: (deliverableId: string, req: Omit<Requirement, "id" | "deliverableId">) => void;
  toggleRequirementStatus: (deliverableId: string, reqId: string, verifiedBy: string) => void;
  deleteRequirement: (deliverableId: string, reqId: string) => void;

  // Submissions (v1, v2, etc.)
  createSubmission: (
    deliverableId: string,
    submission: Omit<Submission, "id" | "deliverableId" | "version" | "submittedAt" | "reviews" | "approvals">
  ) => void;

  // Reviews
  addReview: (deliverableId: string, submissionId: string, review: Omit<Review, "id" | "submissionId" | "reviewedAt">) => void;

  // Approvals
  recordApproval: (
    deliverableId: string,
    submissionId: string,
    approval: Omit<Approval, "id" | "submissionId" | "decidedAt">
  ) => void;

  // Final Delivery
  markDelivered: (deliverableId: string) => void;

  // Stakeholders
  addStakeholder: (deliverableId: string, stakeholder: Omit<Stakeholder, "id" | "deliverableId">) => void;
  removeStakeholder: (deliverableId: string, stakeholderId: string) => void;

  // Bulk actions (T03 multi-select)
  bulkUpdateDeliverableStatus: (ids: string[], status: DeliverableStatus) => void;
  bulkDeleteDeliverables: (ids: string[]) => void;
}

const INITIAL_DELIVERABLES: Deliverable[] = [];

export const useDeliverableStore = create<DeliverableStore>()(
  persist(
    (set) => ({
      deliverables: INITIAL_DELIVERABLES,
      selectedDeliverableId: null,

      setSelectedDeliverableId: (id) => set({ selectedDeliverableId: id }),

      createDeliverable: (data) => {
        const id = `deliv-${Date.now()}`;
        const newDeliv: Deliverable = {
          ...data,
          id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          deliverables: [newDeliv, ...state.deliverables],
          selectedDeliverableId: id,
        }));
        return id;
      },

      updateDeliverable: (id, updates) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
          ),
        }));
      },

      deleteDeliverable: (id) => {
        set((state) => ({
          deliverables: state.deliverables.filter((d) => d.id !== id),
          selectedDeliverableId: state.selectedDeliverableId === id ? null : state.selectedDeliverableId,
        }));
      },

      addRequirement: (deliverableId, req) => {
        const newReq: Requirement = {
          ...req,
          id: `req-${Date.now()}`,
          deliverableId,
        };
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? { ...d, requirements: [...d.requirements, newReq], updatedAt: new Date().toISOString() }
              : d
          ),
        }));
      },

      toggleRequirementStatus: (deliverableId, reqId, verifiedBy) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? {
                  ...d,
                  requirements: d.requirements.map((r) =>
                    r.id === reqId
                      ? {
                          ...r,
                          status: r.status === "met" ? "pending" : "met",
                          verifiedBy: r.status === "met" ? undefined : verifiedBy,
                          verifiedAt: r.status === "met" ? undefined : new Date().toISOString().split("T")[0],
                        }
                      : r
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : d
          ),
        }));
      },

      deleteRequirement: (deliverableId, reqId) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? { ...d, requirements: d.requirements.filter((r) => r.id !== reqId), updatedAt: new Date().toISOString() }
              : d
          ),
        }));
      },

      createSubmission: (deliverableId, subData) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) => {
            if (d.id !== deliverableId) return d;
            const newVersion = `v${d.submissions.length + 1}`;
            // Mark previous active submissions as superseded
            const updatedExisting = d.submissions.map((s) => ({
              ...s,
              status: s.status === "approved" ? s.status : ("superseded" as const),
            }));
            const newSub: Submission = {
              ...subData,
              id: `sub-${Date.now()}`,
              deliverableId,
              version: newVersion,
              submittedAt: new Date().toISOString(),
              status: "pending_review" as const,
              reviews: [],
              approvals: [],
            };
            return {
              ...d,
              status: "submitted",
              submissions: [...updatedExisting, newSub],
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
      },

      addReview: (deliverableId, submissionId, review) => {
        const newRev: Review = {
          ...review,
          id: `rev-${Date.now()}`,
          submissionId,
          reviewedAt: new Date().toISOString(),
        };
        set((state) => ({
          deliverables: state.deliverables.map((d) => {
            if (d.id !== deliverableId) return d;
            return {
              ...d,
              status: d.status === "submitted" ? "in_review" : d.status,
              submissions: d.submissions.map((s) =>
                s.id === submissionId ? { ...s, reviews: [...s.reviews, newRev] } : s
              ),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
      },

      recordApproval: (deliverableId, submissionId, approval) => {
        const newApp: Approval = {
          ...approval,
          id: `app-${Date.now()}`,
          submissionId,
          decidedAt: new Date().toISOString(),
        };
        set((state) => ({
          deliverables: state.deliverables.map((d) => {
            if (d.id !== deliverableId) return d;
            let newStatus: DeliverableStatus = d.status;
            if (approval.decision === "approved") newStatus = "approved";
            if (approval.decision === "needs_revision") newStatus = "needs_revision";
            if (approval.decision === "rejected") newStatus = "rejected";

            return {
              ...d,
              status: newStatus,
              submissions: d.submissions.map((s) =>
                s.id === submissionId
                  ? {
                      ...s,
                      status:
                        approval.decision === "approved"
                          ? "approved"
                          : approval.decision === "rejected"
                          ? "rejected"
                          : "pending_review",
                      approvals: [...s.approvals, newApp],
                    }
                  : s
              ),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
      },

      markDelivered: (deliverableId) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? { ...d, status: "delivered", updatedAt: new Date().toISOString() }
              : d
          ),
        }));
      },

      addStakeholder: (deliverableId, stakeholder) => {
        const newStk: Stakeholder = {
          ...stakeholder,
          id: `st-${Date.now()}`,
          deliverableId,
        };
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? { ...d, stakeholders: [...d.stakeholders, newStk], updatedAt: new Date().toISOString() }
              : d
          ),
        }));
      },

      removeStakeholder: (deliverableId, stakeholderId) => {
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            d.id === deliverableId
              ? {
                  ...d,
                  stakeholders: d.stakeholders.filter((s) => s.id !== stakeholderId),
                  updatedAt: new Date().toISOString(),
                }
              : d
          ),
        }));
      },

      bulkUpdateDeliverableStatus: (ids, status) => {
        const idSet = new Set(ids);
        const now = new Date().toISOString();
        set((state) => ({
          deliverables: state.deliverables.map((d) =>
            idSet.has(d.id) ? { ...d, status, updatedAt: now } : d
          ),
        }));
      },

      bulkDeleteDeliverables: (ids) => {
        const idSet = new Set(ids);
        set((state) => ({
          deliverables: state.deliverables.filter((d) => !idSet.has(d.id)),
          selectedDeliverableId:
            state.selectedDeliverableId && idSet.has(state.selectedDeliverableId)
              ? null
              : state.selectedDeliverableId,
        }));
      },
    }),
    {
      name: "ecosystem-deliverable-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<DeliverableStore>;
        const nextDeliverables = filterExactSeedRecords(Array.isArray(state.deliverables) ? state.deliverables : [], LEGACY_DELIVERABLE_SEED_FINGERPRINTS.deliverables);
        const hasSelected = nextDeliverables.some((d) => d.id === state.selectedDeliverableId);
        return {
          ...state,
          deliverables: nextDeliverables,
          selectedDeliverableId: hasSelected ? (state.selectedDeliverableId ?? null) : null,
        } as DeliverableStore;
      },
    }
  )
);
