import React, { useCallback, useMemo, useState } from "react";
import {
  ArrowLeft,
  Database,
  Download,
  Eye,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useShariaGovernanceStore } from "./store";
import {
  ComplianceObligation,
  GovernanceDataMode,
  GovernanceTab,
  ShariaAuditItem,
  ShariaRiskItem,
  StandardsUpdateAlert,
} from "./types";
import { createGovernanceSimulationBundle } from "./governanceData";
import { GovernanceDashboardPane } from "./components/GovernanceDashboardPane";
import { AuditWorkflowPane } from "./components/AuditWorkflowPane";
import {
  ComplianceRegisterPane,
  RiskAssessmentPane,
} from "./components/ComplianceRiskPane";
import { StandardsFatwaAlertsPane } from "./components/StandardsFatwaAlertsPane";

interface ShariaGovernanceAppProps {
  activeTab: GovernanceTab;
  onChangeTab: (tab: GovernanceTab) => void;
  onBackToHub: () => void;
}

const TAB_HEADINGS: Record<GovernanceTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Sharia Governance Dashboard",
    subtitle:
      "Ringkasan kondisi kepatuhan syariah, alur audit aktif, risiko terbuka, dan pengingat pembaruan standar.",
  },
  "audit-workflow": {
    title: "Sharia Audit Workflow",
    subtitle:
      "Papan tahapan audit kepatuhan internal syariah dari perencanaan hingga penyelesaian tindak lanjut.",
  },
  "compliance-register": {
    title: "Sharia Compliance Register",
    subtitle:
      "Daftar kewajiban kepatuhan fatwa, standar PSAK/AAOIFI, dan kebijakan internal beserta bukti verifikasi.",
  },
  "risk-assessment": {
    title: "Sharia Risk Assessment",
    subtitle:
      "Identifikasi risiko ketidakpatuhan syariah, pemetaan kemungkinan × dampak, dan rencana mitigasi.",
  },
  "fatwa-library": {
    title: "Fatwa Ruling Library",
    subtitle:
      "Pustaka ringkas fatwa DSN-MUI tertelusur dengan nomor rujukan, tahun terbit, dan pokok ketentuan.",
  },
  "standards-directory": {
    title: "Sharia Standards Directory",
    subtitle:
      "Direktori standar AAOIFI, PSAK Syariah, dan POJK Syariah beserta cakupan teknisnya.",
  },
  "fatwa-lookup": {
    title: "Fatwa Reference Lookup",
    subtitle:
      "Pencarian lintas fatwa, direktori standar, dan register kepatuhan internal dalam satu layar.",
  },
  "update-alerts": {
    title: "Standards Update Alerts",
    subtitle:
      "Jadwal pengingat berkala untuk memeriksa pembaruan fatwa dan regulasi syariah terbaru.",
  },
};

export const ShariaGovernanceApp: React.FC<ShariaGovernanceAppProps> = ({
  activeTab,
  onChangeTab,
  onBackToHub,
}) => {
  const localAudits = useShariaGovernanceStore((s) => s.audits);
  const localObligations = useShariaGovernanceStore((s) => s.obligations);
  const localRisks = useShariaGovernanceStore((s) => s.risks);
  const localAlerts = useShariaGovernanceStore((s) => s.alerts);

  const upsertLocalAudit = useShariaGovernanceStore((s) => s.upsertAudit);
  const deleteLocalAudit = useShariaGovernanceStore((s) => s.deleteAudit);
  const upsertLocalObligation = useShariaGovernanceStore(
    (s) => s.upsertObligation
  );
  const deleteLocalObligation = useShariaGovernanceStore(
    (s) => s.deleteObligation
  );
  const upsertLocalRisk = useShariaGovernanceStore((s) => s.upsertRisk);
  const deleteLocalRisk = useShariaGovernanceStore((s) => s.deleteRisk);
  const upsertLocalAlert = useShariaGovernanceStore((s) => s.upsertAlert);
  const deleteLocalAlert = useShariaGovernanceStore((s) => s.deleteAlert);

  const [dataMode, setDataMode] = useState<GovernanceDataMode>("local");
  const [simBundle, setSimBundle] = useState(() =>
    createGovernanceSimulationBundle()
  );

  const audits = dataMode === "local" ? localAudits : simBundle.audits;
  const obligations =
    dataMode === "local" ? localObligations : simBundle.obligations;
  const risks = dataMode === "local" ? localRisks : simBundle.risks;
  const alerts = dataMode === "local" ? localAlerts : simBundle.alerts;

  const upsertAudit = useCallback(
    (item: ShariaAuditItem) => {
      if (dataMode === "local") upsertLocalAudit(item);
      else
        setSimBundle((prev) => ({
          ...prev,
          audits: prev.audits.some((a) => a.id === item.id)
            ? prev.audits.map((a) => (a.id === item.id ? item : a))
            : [item, ...prev.audits],
        }));
    },
    [dataMode, upsertLocalAudit]
  );

  const deleteAudit = useCallback(
    (id: string) => {
      if (dataMode === "local") deleteLocalAudit(id);
      else
        setSimBundle((prev) => ({
          ...prev,
          audits: prev.audits.filter((a) => a.id !== id),
        }));
    },
    [dataMode, deleteLocalAudit]
  );

  const upsertObligation = useCallback(
    (item: ComplianceObligation) => {
      if (dataMode === "local") upsertLocalObligation(item);
      else
        setSimBundle((prev) => ({
          ...prev,
          obligations: prev.obligations.some((o) => o.id === item.id)
            ? prev.obligations.map((o) => (o.id === item.id ? item : o))
            : [item, ...prev.obligations],
        }));
    },
    [dataMode, upsertLocalObligation]
  );

  const deleteObligation = useCallback(
    (id: string) => {
      if (dataMode === "local") deleteLocalObligation(id);
      else
        setSimBundle((prev) => ({
          ...prev,
          obligations: prev.obligations.filter((o) => o.id !== id),
        }));
    },
    [dataMode, deleteLocalObligation]
  );

  const upsertRisk = useCallback(
    (item: ShariaRiskItem) => {
      if (dataMode === "local") upsertLocalRisk(item);
      else
        setSimBundle((prev) => ({
          ...prev,
          risks: prev.risks.some((r) => r.id === item.id)
            ? prev.risks.map((r) => (r.id === item.id ? item : r))
            : [item, ...prev.risks],
        }));
    },
    [dataMode, upsertLocalRisk]
  );

  const deleteRisk = useCallback(
    (id: string) => {
      if (dataMode === "local") deleteLocalRisk(id);
      else
        setSimBundle((prev) => ({
          ...prev,
          risks: prev.risks.filter((r) => r.id !== id),
        }));
    },
    [dataMode, deleteLocalRisk]
  );

  const upsertAlert = useCallback(
    (item: StandardsUpdateAlert) => {
      if (dataMode === "local") upsertLocalAlert(item);
      else
        setSimBundle((prev) => ({
          ...prev,
          alerts: prev.alerts.some((al) => al.id === item.id)
            ? prev.alerts.map((al) => (al.id === item.id ? item : al))
            : [item, ...prev.alerts],
        }));
    },
    [dataMode, upsertLocalAlert]
  );

  const deleteAlert = useCallback(
    (id: string) => {
      if (dataMode === "local") deleteLocalAlert(id);
      else
        setSimBundle((prev) => ({
          ...prev,
          alerts: prev.alerts.filter((al) => al.id !== id),
        }));
    },
    [dataMode, deleteLocalAlert]
  );

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: dataMode,
      audits,
      obligations,
      risks,
      alerts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sharia-governance-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [dataMode, audits, obligations, risks, alerts]);

  const shellSections = useMemo(
    () => [
      {
        id: "dashboard",
        label: "Governance Dashboard",
        active: activeTab === "dashboard",
        onSelect: () => onChangeTab("dashboard"),
      },
      {
        id: "audit-workflow",
        label: `Audit Workflow (${audits.length})`,
        active: activeTab === "audit-workflow",
        onSelect: () => onChangeTab("audit-workflow"),
      },
      {
        id: "compliance-register",
        label: `Compliance Register (${obligations.length})`,
        active: activeTab === "compliance-register",
        onSelect: () => onChangeTab("compliance-register"),
      },
      {
        id: "risk-assessment",
        label: `Risk Assessment (${risks.length})`,
        active: activeTab === "risk-assessment",
        onSelect: () => onChangeTab("risk-assessment"),
      },
      {
        id: "fatwa-library",
        label: "Fatwa Ruling Library",
        active: activeTab === "fatwa-library",
        onSelect: () => onChangeTab("fatwa-library"),
      },
      {
        id: "standards-directory",
        label: "Standards Directory",
        active: activeTab === "standards-directory",
        onSelect: () => onChangeTab("standards-directory"),
      },
      {
        id: "fatwa-lookup",
        label: "Fatwa Reference Lookup",
        active: activeTab === "fatwa-lookup",
        onSelect: () => onChangeTab("fatwa-lookup"),
      },
      {
        id: "update-alerts",
        label: `Update Alerts (${alerts.length})`,
        active: activeTab === "update-alerts",
        onSelect: () => onChangeTab("update-alerts"),
      },
    ],
    [
      activeTab,
      audits.length,
      obligations.length,
      risks.length,
      alerts.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const heading = TAB_HEADINGS[activeTab];
  const hasExportable =
    audits.length > 0 ||
    obligations.length > 0 ||
    risks.length > 0 ||
    alerts.length > 0;

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={[
            { id: "dashboard" as GovernanceTab, label: "Dashboard" },
            { id: "audit-workflow" as GovernanceTab, label: "Audit", count: audits.length },
            { id: "compliance-register" as GovernanceTab, label: "Compliance", count: obligations.length },
            { id: "risk-assessment" as GovernanceTab, label: "Risk", count: risks.length },
            { id: "fatwa-library" as GovernanceTab, label: "Fatwa" },
            { id: "standards-directory" as GovernanceTab, label: "Standards" },
            { id: "fatwa-lookup" as GovernanceTab, label: "Lookup" },
            { id: "update-alerts" as GovernanceTab, label: "Alerts", count: alerts.length },
          ]}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onBackToHub}
              title="Kembali ke Semua Modul Syariah"
              aria-label="Kembali ke Semua Modul Syariah"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer aspect-square shrink-0"
            >
              <ArrowLeft size={18} className="shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportable}
              title="Ekspor JSON"
              aria-label="Ekspor JSON"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
            >
              <Download size={18} className="shrink-0" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Header + Dual Data Mode Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Sharia Governance & Standards
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi sementara di memori; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {heading.title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {heading.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "local"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Lokal</span>
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "simulation"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>
          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={() => setSimBundle(createGovernanceSimulationBundle())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Pane */}
      {activeTab === "dashboard" && (
        <GovernanceDashboardPane
          audits={audits}
          obligations={obligations}
          risks={risks}
          alerts={alerts}
          dataMode={dataMode}
          onNavigateTab={onChangeTab}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "audit-workflow" && (
        <AuditWorkflowPane
          audits={audits}
          onUpsertAudit={upsertAudit}
          onDeleteAudit={deleteAudit}
        />
      )}
      {activeTab === "compliance-register" && (
        <ComplianceRegisterPane
          obligations={obligations}
          dataMode={dataMode}
          onUpsert={upsertObligation}
          onDelete={deleteObligation}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "risk-assessment" && (
        <RiskAssessmentPane
          risks={risks}
          dataMode={dataMode}
          onUpsert={upsertRisk}
          onDelete={deleteRisk}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {(activeTab === "fatwa-library" ||
        activeTab === "standards-directory" ||
        activeTab === "fatwa-lookup" ||
        activeTab === "update-alerts") && (
        <StandardsFatwaAlertsPane
          mode={activeTab}
          obligations={obligations}
          alerts={alerts}
          dataMode={dataMode}
          onUpsertAlert={upsertAlert}
          onDeleteAlert={deleteAlert}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
    </div>
  );
};

export default ShariaGovernanceApp;
