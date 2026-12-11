import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import {
  ComplianceObligation,
  ShariaAuditItem,
  ShariaRiskItem,
  StandardsUpdateAlert,
} from "./types";

interface ShariaGovernanceState {
  audits: ShariaAuditItem[];
  obligations: ComplianceObligation[];
  risks: ShariaRiskItem[];
  alerts: StandardsUpdateAlert[];
  upsertAudit: (item: ShariaAuditItem) => void;
  deleteAudit: (id: string) => void;
  upsertObligation: (item: ComplianceObligation) => void;
  deleteObligation: (id: string) => void;
  upsertRisk: (item: ShariaRiskItem) => void;
  deleteRisk: (id: string) => void;
  upsertAlert: (item: StandardsUpdateAlert) => void;
  deleteAlert: (id: string) => void;
}

/**
 * All user collections start strictly empty (AGENTS.md §1).
 */
export const useShariaGovernanceStore = create<ShariaGovernanceState>()(
  persist(
    (set) => ({
      audits: [],
      obligations: [],
      risks: [],
      alerts: [],
      upsertAudit: (item) =>
        set((state) => ({
          audits: state.audits.some((a) => a.id === item.id)
            ? state.audits.map((a) => (a.id === item.id ? item : a))
            : [item, ...state.audits],
        })),
      deleteAudit: (id) =>
        set((state) => ({
          audits: state.audits.filter((a) => a.id !== id),
        })),
      upsertObligation: (item) =>
        set((state) => ({
          obligations: state.obligations.some((o) => o.id === item.id)
            ? state.obligations.map((o) => (o.id === item.id ? item : o))
            : [item, ...state.obligations],
        })),
      deleteObligation: (id) =>
        set((state) => ({
          obligations: state.obligations.filter((o) => o.id !== id),
        })),
      upsertRisk: (item) =>
        set((state) => ({
          risks: state.risks.some((r) => r.id === item.id)
            ? state.risks.map((r) => (r.id === item.id ? item : r))
            : [item, ...state.risks],
        })),
      deleteRisk: (id) =>
        set((state) => ({
          risks: state.risks.filter((r) => r.id !== id),
        })),
      upsertAlert: (item) =>
        set((state) => ({
          alerts: state.alerts.some((al) => al.id === item.id)
            ? state.alerts.map((al) => (al.id === item.id ? item : al))
            : [item, ...state.alerts],
        })),
      deleteAlert: (id) =>
        set((state) => ({
          alerts: state.alerts.filter((al) => al.id !== id),
        })),
    }),
    {
      name: "sharia-governance-workspace-storage",
      storage: createWorkspaceStorage(),
    }
  )
);
