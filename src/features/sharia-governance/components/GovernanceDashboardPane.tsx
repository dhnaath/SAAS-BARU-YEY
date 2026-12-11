import React, { useMemo } from "react";
import { ArrowRight, Eye, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ComplianceObligation,
  GovernanceDataMode,
  GovernanceTab,
  ShariaAuditItem,
  ShariaRiskItem,
  StandardsUpdateAlert,
} from "../types";
import {
  AUDIT_STAGES,
  COMPLIANCE_STATUSES,
  COMPLIANCE_STATUS_TONE,
  RISK_LEVEL_TONE,
  formatGovDate,
} from "../governanceData";

interface GovernanceDashboardPaneProps {
  audits: ShariaAuditItem[];
  obligations: ComplianceObligation[];
  risks: ShariaRiskItem[];
  alerts: StandardsUpdateAlert[];
  dataMode: GovernanceDataMode;
  onNavigateTab: (tab: GovernanceTab) => void;
  onSwitchToSimulation: () => void;
}

export const GovernanceDashboardPane: React.FC<
  GovernanceDashboardPaneProps
> = ({
  audits,
  obligations,
  risks,
  alerts,
  dataMode,
  onNavigateTab,
  onSwitchToSimulation,
}) => {
  const hasAnyData =
    audits.length > 0 ||
    obligations.length > 0 ||
    risks.length > 0 ||
    alerts.length > 0;

  const stats = useMemo(() => {
    const activeAudits = audits.filter((a) => a.stage !== "Selesai").length;
    const needsFixObligations = obligations.filter(
      (o) => o.status === "Perlu Perbaikan"
    ).length;
    const openRisks = risks.filter((r) => r.status === "Terbuka").length;
    const activeAlerts = alerts.filter((al) => al.active).length;

    const auditByStage = AUDIT_STAGES.map((stage) => ({
      stage,
      count: audits.filter((a) => a.stage === stage).length,
    }));

    const obligationByStatus = COMPLIANCE_STATUSES.map((status) => ({
      status,
      count: obligations.filter((o) => o.status === status).length,
    }));

    return {
      activeAudits,
      needsFixObligations,
      openRisks,
      activeAlerts,
      auditByStage,
      obligationByStatus,
    };
  }, [audits, obligations, risks, alerts]);

  const attentionItems = useMemo(() => {
    const items: {
      id: string;
      code: string;
      title: string;
      typeLabel: string;
      statusLabel: string;
      tone: string;
      date: string;
      targetTab: GovernanceTab;
    }[] = [];

    for (const o of obligations) {
      if (o.status === "Perlu Perbaikan" || o.status === "Dalam Tinjauan") {
        items.push({
          id: o.id,
          code: o.code,
          title: o.title,
          typeLabel: "Kepatuhan",
          statusLabel: o.status,
          tone: COMPLIANCE_STATUS_TONE[o.status],
          date: o.nextReviewDate,
          targetTab: "compliance-register",
        });
      }
    }

    for (const a of audits) {
      if (a.stage !== "Selesai") {
        items.push({
          id: a.id,
          code: a.code,
          title: a.title,
          typeLabel: "Audit",
          statusLabel: a.stage,
          tone: "text-sky-700 dark:text-sky-400",
          date: a.dueDate,
          targetTab: "audit-workflow",
        });
      }
    }

    for (const r of risks) {
      if (r.status === "Terbuka") {
        items.push({
          id: r.id,
          code: r.code,
          title: r.title,
          typeLabel: "Risiko",
          statusLabel: `Dampak ${r.impact}`,
          tone: RISK_LEVEL_TONE[r.impact],
          date: r.updatedAt.slice(0, 10),
          targetTab: "risk-assessment",
        });
      }
    }

    return items.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).slice(0, 8);
  }, [audits, obligations, risks]);

  return (
    <div className="space-y-5">
      {/* T01 KPI Cards — strictly real counts, distinguishing empty state */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab("compliance-register")}
          className="text-left px-4 py-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Kewajiban Kepatuhan
          </div>
          <div className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {obligations.length}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {obligations.length === 0
              ? "Belum ada catatan"
              : `${stats.needsFixObligations} perlu perbaikan`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("audit-workflow")}
          className="text-left px-4 py-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Audit Syariah Aktif
          </div>
          <div className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {stats.activeAudits}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {audits.length === 0
              ? "Belum ada jadwal audit"
              : `dari ${audits.length} total audit`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("risk-assessment")}
          className="text-left px-4 py-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Risiko Syariah Terbuka
          </div>
          <div className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {stats.openRisks}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {risks.length === 0
              ? "Belum ada risiko tercatat"
              : `dari ${risks.length} risiko terdaftar`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("update-alerts")}
          className="text-left px-4 py-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Pengingat Standar Aktif
          </div>
          <div className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {stats.activeAlerts}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {alerts.length === 0
              ? "Belum ada pengingat"
              : `dari ${alerts.length} aturan pantau`}
          </div>
        </button>
      </div>

      {/* Empty State Banner when user has no records yet (T01 spec + AGENTS.md) */}
      {!hasAnyData ? (
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Dasbor Tata Kelola Syariah Belum Memiliki Data
          </p>
          <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed">
            Ringkasan kepatuhan, distribusi tahap audit, dan daftar prioritas akan terhitung otomatis begitu Anda mencatat kewajiban kepatuhan, jadwal audit, atau risiko pertama.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab("compliance-register")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Kewajiban Pertama</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("audit-workflow")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Buka Alur Audit</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Distribution 1: Audit Stages */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Distribusi Tahap Audit Syariah
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("audit-workflow")}
                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <span>Lihat Papan</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-3">
              {stats.auditByStage.map((row) => {
                const pct =
                  audits.length > 0
                    ? Math.round((row.count / audits.length) * 100)
                    : 0;
                return (
                  <div key={row.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-700 dark:text-neutral-300">
                        {row.stage}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-neutral-900 dark:bg-neutral-200 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Distribution 2: Compliance Status */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Status Register Kepatuhan
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("compliance-register")}
                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <span>Buka Register</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-3">
              {stats.obligationByStatus.map((row) => {
                const pct =
                  obligations.length > 0
                    ? Math.round((row.count / obligations.length) * 100)
                    : 0;
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={cn(
                          "font-medium",
                          COMPLIANCE_STATUS_TONE[row.status]
                        )}
                      >
                        {row.status}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-neutral-900 dark:bg-neutral-200 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Attention / Action Queue */}
          <section className="lg:col-span-2 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Daftar Prioritas & Tindak Lanjut ({attentionItems.length})
              </h3>
            </div>
            {attentionItems.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Tidak ada item terbuka yang membutuhkan tindak lanjut segera.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                {attentionItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigateTab(item.targetTab)}
                      className="w-full text-left px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px] text-neutral-400 tabular-nums shrink-0">
                            {item.code}
                          </span>
                          <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span>{item.typeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={cn("font-medium", item.tone)}>
                            {item.statusLabel}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                        {formatGovDate(item.date)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
