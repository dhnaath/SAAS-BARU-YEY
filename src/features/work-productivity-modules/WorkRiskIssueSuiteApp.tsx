import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, ArrowRight, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T03MasterDetailShell,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkRiskIssueTab =
  | "risk-assessment-matrix"
  | "risk-alert-automation"
  | "risk-register"
  | "issue-escalation-workflow"
  | "root-cause-analysis"
  | "incident-report-template";

type RiskStatus = "Terbuka" | "Dimitigasi" | "Dipantau" | "Ditutup";

interface RiskEntry {
  id: string;
  title: string;
  category: string;
  likelihood: number; // 1-5
  impact: number; // 1-5
  owner: string;
  mitigationPlan: string;
  status: RiskStatus;
}

interface RiskAlertRule {
  id: string;
  ruleName: string;
  minScoreThreshold: number; // 1-25
  recipient: string;
  cadence: "Seketika" | "Harian" | "Mingguan";
  enabled: boolean;
}

type EscalationStage = "Dilaporkan" | "Triase L1" | "Eskalasi L2" | "Terselesaikan";

interface EscalatedIssue {
  id: string;
  title: string;
  severity: "Kritis" | "Tinggi" | "Sedang";
  reporter: string;
  owner: string;
  stage: EscalationStage;
  reportedDate: string;
}

interface RcaRecord {
  id: string;
  incidentTitle: string;
  date: string;
  whys: [string, string, string, string, string];
  rootCause: string;
  correctiveAction: string;
}

interface IncidentReportDoc {
  id: string;
  title: string;
  incidentDate: string;
  severity: "SEV-1" | "SEV-2" | "SEV-3";
  body: string;
}

interface WorkRiskIssueState {
  risks: RiskEntry[];
  alertRules: RiskAlertRule[];
  issues: EscalatedIssue[];
  rcas: RcaRecord[];
  incidentReports: IncidentReportDoc[];

  upsertRisk: (item: RiskEntry) => void;
  deleteRisk: (id: string) => void;

  addAlertRule: (item: RiskAlertRule) => void;
  toggleAlertRule: (id: string) => void;
  deleteAlertRule: (id: string) => void;

  addIssue: (item: EscalatedIssue) => void;
  advanceIssue: (id: string, stage: EscalationStage) => void;
  deleteIssue: (id: string) => void;

  addRca: (item: RcaRecord) => void;
  deleteRca: (id: string) => void;

  upsertIncidentReport: (doc: IncidentReportDoc) => void;
  deleteIncidentReport: (id: string) => void;
}

const useWorkRiskIssueStore = create<WorkRiskIssueState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      risks: [],
      alertRules: [],
      issues: [],
      rcas: [],
      incidentReports: [],

      upsertRisk: (item) =>
        set((s) => ({
          risks: s.risks.some((r) => r.id === item.id)
            ? s.risks.map((r) => (r.id === item.id ? item : r))
            : [item, ...s.risks],
        })),
      deleteRisk: (id) =>
        set((s) => ({ risks: s.risks.filter((r) => r.id !== id) })),

      addAlertRule: (item) =>
        set((s) => ({ alertRules: [item, ...s.alertRules] })),
      toggleAlertRule: (id) =>
        set((s) => ({
          alertRules: s.alertRules.map((a) =>
            a.id === id ? { ...a, enabled: !a.enabled } : a
          ),
        })),
      deleteAlertRule: (id) =>
        set((s) => ({ alertRules: s.alertRules.filter((a) => a.id !== id) })),

      addIssue: (item) => set((s) => ({ issues: [item, ...s.issues] })),
      advanceIssue: (id, stage) =>
        set((s) => ({
          issues: s.issues.map((i) => (i.id === id ? { ...i, stage } : i)),
        })),
      deleteIssue: (id) =>
        set((s) => ({ issues: s.issues.filter((i) => i.id !== id) })),

      addRca: (item) => set((s) => ({ rcas: [item, ...s.rcas] })),
      deleteRca: (id) => set((s) => ({ rcas: s.rcas.filter((r) => r.id !== id) })),

      upsertIncidentReport: (doc) =>
        set((s) => ({
          incidentReports: s.incidentReports.some((d) => d.id === doc.id)
            ? s.incidentReports.map((d) => (d.id === doc.id ? doc : d))
            : [doc, ...s.incidentReports],
        })),
      deleteIncidentReport: (id) =>
        set((s) => ({
          incidentReports: s.incidentReports.filter((d) => d.id !== id),
        })),
    }),
    {
      name: "work_prod_risk_issue_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const ESC_STAGES: EscalationStage[] = [
  "Dilaporkan",
  "Triase L1",
  "Eskalasi L2",
  "Terselesaikan",
];

const INCIDENT_TEMPLATES = [
  {
    key: "post-mortem",
    label: "Laporan Insiden & Post-Mortem Operasional",
    title: "Laporan Insiden: Ringkasan & Tindak Perbaikan",
    body: [
      "1. Ringkasan Insiden",
      "- Waktu deteksi & waktu pemulihan:",
      "- Dampak terhadap layanan / operasional:",
      "",
      "2. Kronologi Kejadian",
      "- [HH:MM] ...",
      "",
      "3. Akar Penyebab (Root Cause)",
      "- ...",
      "",
      "4. Tindakan Korektif & Pencegahan",
      "- Tindakan segera:",
      "- Pencegahan jangka panjang (PIC & tenggat):",
    ].join("\n"),
  },
];

const TAB_META: Record<
  WorkRiskIssueTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "risk-assessment-matrix": {
    title: "Risk Assessment Matrix",
    subtitle:
      "Petakan probabilitas dan dampak risiko dalam matriks 5×5 untuk memprioritaskan mitigasi secara objektif.",
    templateCode: "T01 5×5 Risk Heatmap",
  },
  "risk-alert-automation": {
    title: "Risk Alert Automation",
    subtitle:
      "Tetapkan ambang skor peringatan dini agar risiko tinggi segera memicu pemberitahuan kepada penanggung jawab.",
    templateCode: "T29 Alert Configuration",
  },
  "risk-register": {
    title: "Risk Register",
    subtitle:
      "Registri pengendalian risiko menyeluruh berisi skor, pemilik risiko, status, dan rencana mitigasi.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "issue-escalation-workflow": {
    title: "Issue Escalation Workflow",
    subtitle:
      "Pantau eskalasi kendala operasional dari pelaporan awal, triase tingkat 1, eskalasi lanjutan, hingga tuntas.",
    templateCode: "T04 4-Stage Escalation Board",
  },
  "root-cause-analysis": {
    title: "Root Cause Analysis",
    subtitle:
      "Telusuri akar masalah secara mendalam menggunakan metode 5-Whys serta tetapkan langkah perbaikan permanen.",
    templateCode: "T02 5-Whys Diagnostic Tool",
  },
  "incident-report-template": {
    title: "Incident Report Template",
    subtitle:
      "Susun laporan insiden dan post-mortem tanpa saling menyalahkan dengan templat standar yang siap disalin.",
    templateCode: "T02 Document Editor",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function riskBand(score: number): string {
  if (score >= 15) return "Kritis";
  if (score >= 9) return "Tinggi";
  if (score >= 4) return "Sedang";
  return "Rendah";
}

export interface WorkRiskIssueSuiteAppProps {
  activeTab: WorkRiskIssueTab;
  onChangeTab: (tab: WorkRiskIssueTab) => void;
  onBackToHub: () => void;
}

export function WorkRiskIssueSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkRiskIssueSuiteAppProps) {
  const store = useWorkRiskIssueStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Risk form & T03
  const [rSearch, setRSearch] = useState("");
  const [rStatusFilter, setRStatusFilter] = useState("ALL");
  const [selRiskId, setSelRiskId] = useState<string | null>(null);
  const [creatingRisk, setCreatingRisk] = useState(false);
  const [rTitle, setRTitle] = useState("");
  const [rCat, setRCat] = useState("");
  const [rLike, setRLike] = useState(3);
  const [rImp, setRImp] = useState(3);
  const [rOwner, setROwner] = useState("");
  const [rMit, setRMit] = useState("");

  // Alert rules (T29)
  const [alertSec, setAlertSec] = useState("list");
  const [arName, setArName] = useState("");
  const [arMin, setArMin] = useState("12");
  const [arRecip, setArRecip] = useState("");
  const [arCad, setArCad] = useState<RiskAlertRule["cadence"]>("Seketika");

  // Issue escalation
  const [isTitle, setIsTitle] = useState("");
  const [isSev, setIsSev] = useState<EscalatedIssue["severity"]>("Tinggi");
  const [isRep, setIsRep] = useState("");
  const [isOwn, setIsOwn] = useState("");

  // RCA 5-Whys
  const [rcaTitle, setRcaTitle] = useState("");
  const [w1, setW1] = useState("");
  const [w2, setW2] = useState("");
  const [w3, setW3] = useState("");
  const [w4, setW4] = useState("");
  const [w5, setW5] = useState("");
  const [rcaRoot, setRcaRoot] = useState("");
  const [rcaAction, setRcaAction] = useState("");

  // Incident Report
  const [selIncId, setSelIncId] = useState<string | null>(null);
  const [incTitle, setIncTitle] = useState("");
  const [incDate, setIncDate] = useState(todayIso());
  const [incSev, setIncSev] = useState<IncidentReportDoc["severity"]>("SEV-2");
  const [incBody, setIncBody] = useState("");
  const [copiedInc, setCopiedInc] = useState(false);

  const shellSections = useMemo(
    () => [
      {
        id: "risk-assessment-matrix",
        label: `Risk Matrix (${store.risks.length})`,
        active: activeTab === "risk-assessment-matrix",
        onSelect: () => onChangeTab("risk-assessment-matrix"),
      },
      {
        id: "risk-alert-automation",
        label: `Alerts (${store.alertRules.length})`,
        active: activeTab === "risk-alert-automation",
        onSelect: () => onChangeTab("risk-alert-automation"),
      },
      {
        id: "risk-register",
        label: `Risk Register (${store.risks.length})`,
        active: activeTab === "risk-register",
        onSelect: () => onChangeTab("risk-register"),
      },
      {
        id: "issue-escalation-workflow",
        label: `Escalation (${store.issues.length})`,
        active: activeTab === "issue-escalation-workflow",
        onSelect: () => onChangeTab("issue-escalation-workflow"),
      },
      {
        id: "root-cause-analysis",
        label: `RCA (${store.rcas.length})`,
        active: activeTab === "root-cause-analysis",
        onSelect: () => onChangeTab("root-cause-analysis"),
      },
      {
        id: "incident-report-template",
        label: `Incident Report (${store.incidentReports.length})`,
        active: activeTab === "incident-report-template",
        onSelect: () => onChangeTab("incident-report-template"),
      },
    ],
    [
      activeTab,
      store.risks.length,
      store.alertRules.length,
      store.issues.length,
      store.rcas.length,
      store.incidentReports.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "risk-assessment-matrix", label: "Risk Matrix", count: store.risks.length },
      { id: "risk-alert-automation", label: "Risk Alerts", count: store.alertRules.length },
      { id: "risk-register", label: "Risk Register" },
      { id: "issue-escalation-workflow", label: "Escalation", count: store.issues.length },
      { id: "root-cause-analysis", label: "RCA", count: store.rcas.length },
      { id: "incident-report-template", label: "Incident Report", count: store.incidentReports.length },
    ],
    [
      store.risks.length,
      store.alertRules.length,
      store.issues.length,
      store.rcas.length,
      store.incidentReports.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      risks: store.risks,
      alertRules: store.alertRules,
      issues: store.issues,
      rcas: store.rcas,
      incidentReports: store.incidentReports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-risk-issue-control-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredRisks = useMemo(() => {
    const q = rSearch.trim().toLowerCase();
    return store.risks.filter((r) => {
      if (rStatusFilter !== "ALL" && r.status !== rStatusFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q)
      );
    });
  }, [store.risks, rSearch, rStatusFilter]);

  const highRiskCount = store.risks.filter((r) => r.likelihood * r.impact >= 12).length;
  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkRiskIssueTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Productivity Workspace and Workflow Systems"
            aria-label="Kembali ke Productivity Workspace and Workflow Systems"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Risk & Issue Control"
            aria-label="Ekspor JSON Risk & Issue Control"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Control"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 flex items-center justify-between text-xs text-foreground">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB 1: RISK ASSESSMENT MATRIX (5x5) */}
      {activeTab === "risk-assessment-matrix" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Risiko", value: `${store.risks.length}`, sublabel: "Teridentifikasi" },
              {
                label: "Risiko Tinggi / Kritis",
                value: `${highRiskCount}`,
                sublabel: "Skor ≥ 12",
                tone: highRiskCount > 0 ? "danger" : "positive",
              },
              {
                label: "Dimitigasi",
                value: `${store.risks.filter((r) => r.status === "Dimitigasi").length}`,
                sublabel: "Langkah aktif",
              },
              {
                label: "Ditutup",
                value: `${store.risks.filter((r) => r.status === "Ditutup").length}`,
                sublabel: "Terselesaikan",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Matriks 5×5 Kemungkinan (Vertikal) × Dampak (Horizontal)
              </h2>
              <div className="grid grid-cols-6 gap-1.5 text-center text-xs">
                <div className="text-[11px] text-muted-foreground flex items-center justify-center">
                  L \ D
                </div>
                {[1, 2, 3, 4, 5].map((imp) => (
                  <div key={imp} className="font-semibold text-muted-foreground py-1 tabular-nums">
                    D{imp}
                  </div>
                ))}
                {[5, 4, 3, 2, 1].map((like) => (
                  <React.Fragment key={like}>
                    <div className="font-semibold text-muted-foreground flex items-center justify-center tabular-nums">
                      L{like}
                    </div>
                    {[1, 2, 3, 4, 5].map((imp) => {
                      const score = like * imp;
                      const count = store.risks.filter(
                        (r) => r.likelihood === like && r.impact === imp
                      ).length;
                      const cellBg =
                        score >= 15
                          ? "bg-destructive/15 border-destructive/40"
                          : score >= 9
                            ? "bg-amber-500/15 border-amber-500/40"
                            : "bg-muted/35 border-border/70";
                      return (
                        <div
                          key={`${like}-${imp}`}
                          className={`rounded-lg border p-2.5 flex flex-col items-center justify-center min-h-[54px] tabular-nums ${cellBg}`}
                        >
                          <span className="text-sm font-bold text-foreground">{count}</span>
                          <span className="text-[10px] text-muted-foreground">skor {score}</span>
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rTitle.trim()) return;
                  store.upsertRisk({
                    id: uid("rsk"),
                    title: rTitle.trim(),
                    category: rCat.trim() || "Operasional",
                    likelihood: rLike,
                    impact: rImp,
                    owner: rOwner.trim() || "Risk Owner",
                    mitigationPlan: rMit.trim(),
                    status: "Terbuka",
                  });
                  setRTitle("");
                  setRMit("");
                  setNotice("Risiko berhasil dinilai dan masuk ke Risk Register.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">Nilai Risiko Baru</h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Deskripsi Risiko</label>
                  <input
                    type="text"
                    value={rTitle}
                    onChange={(e) => setRTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                    <input
                      type="text"
                      value={rCat}
                      onChange={(e) => setRCat(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Pemilik Risiko</label>
                    <input
                      type="text"
                      value={rOwner}
                      onChange={(e) => setROwner(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                      Kemungkinan ({rLike}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={rLike}
                      onChange={(e) => setRLike(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                      Dampak ({rImp}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={rImp}
                      onChange={(e) => setRImp(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Skor Dihitung: <strong className="text-foreground">{rLike * rImp}</strong> (
                  {riskBand(rLike * rImp)})
                </p>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Rencana Mitigasi</label>
                  <textarea
                    rows={2}
                    value={rMit}
                    onChange={(e) => setRMit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Matriks &amp; Register
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: RISK ALERT AUTOMATION (T29) */}
      {activeTab === "risk-alert-automation" && (
        <T29ConfigShell
          sections={[
            {
              id: "list",
              label: "Aturan Peringatan Dini",
              desc: `${store.alertRules.filter((a) => a.enabled).length} aktif`,
            },
            { id: "new", label: "Tambah Ambang Peringatan", desc: "Skor 1–25" },
          ]}
          activeSectionId={alertSec}
          onSelectSection={setAlertSec}
        >
          {alertSec === "list" ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Aturan Peringatan Dini Risiko ({store.alertRules.length})
              </h2>
              {store.alertRules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada aturan peringatan dini dikonfigurasi.
                </div>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                  {store.alertRules.map((a) => {
                    const matched = store.risks.filter(
                      (r) => r.likelihood * r.impact >= a.minScoreThreshold && r.status !== "Ditutup"
                    ).length;
                    return (
                      <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-foreground">{a.ruleName}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Ambang Skor ≥ {a.minScoreThreshold} · Penerima {a.recipient} ·{" "}
                            {a.cadence} · {matched} risiko memenuhi
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => store.toggleAlertRule(a.id)}
                            className={`px-3 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                              a.enabled
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground"
                            }`}
                          >
                            {a.enabled ? "Aktif" : "Nonaktif"}
                          </button>
                          <button
                            type="button"
                            onClick={() => store.deleteAlertRule(a.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus aturan"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!arName.trim()) return;
                store.addAlertRule({
                  id: uid("ral"),
                  ruleName: arName.trim(),
                  minScoreThreshold: Math.min(25, Math.max(1, Number(arMin) || 12)),
                  recipient: arRecip.trim() || "Risk Lead",
                  cadence: arCad,
                  enabled: true,
                });
                setArName("");
                setArRecip("");
                setAlertSec("list");
                setNotice("Aturan peringatan risiko disimpan.");
              }}
              className="space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Buat Aturan Peringatan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Peringatan</label>
                <input
                  type="text"
                  value={arName}
                  onChange={(e) => setArName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Skor Minimum</label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={arMin}
                    onChange={(e) => setArMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Penerima</label>
                  <input
                    type="text"
                    value={arRecip}
                    onChange={(e) => setArRecip(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Frekuensi</label>
                  <select
                    value={arCad}
                    onChange={(e) =>
                      setArCad(e.target.value as RiskAlertRule["cadence"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Seketika">Seketika</option>
                    <option value="Harian">Harian</option>
                    <option value="Mingguan">Mingguan</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Aturan
              </button>
            </form>
          )}
        </T29ConfigShell>
      )}

      {/* TAB 3: RISK REGISTER (T03) */}
      {activeTab === "risk-register" && (
        <T03MasterDetailShell
          items={filteredRisks}
          selectedId={selRiskId}
          onSelect={(id) => {
            setCreatingRisk(false);
            setSelRiskId(id);
          }}
          searchQuery={rSearch}
          onSearchChange={setRSearch}
          searchPlaceholder="Cari deskripsi risiko, kategori, atau pemilik..."
          filterSlot={
            <select
              value={rStatusFilter}
              onChange={(e) => setRStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Terbuka">Terbuka</option>
              <option value="Dimitigasi">Dimitigasi</option>
              <option value="Dipantau">Dipantau</option>
              <option value="Ditutup">Ditutup</option>
            </select>
          }
          onNewClick={() => {
            setCreatingRisk(true);
            setSelRiskId(null);
          }}
          newLabel="Catat Risiko"
          emptyTitle="Belum ada risiko di Risk Register"
          emptyDesc="Catat potensi hambatan operasional beserta skor dampak dan langkah mitigasinya."
          renderRow={(r) => {
            const score = r.likelihood * r.impact;
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
                  <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                    {r.category} · Owner {r.owner} · Skor {score} ({riskBand(score)})
                  </p>
                </div>
                <span className="text-xs font-semibold text-foreground shrink-0">{r.status}</span>
              </div>
            );
          }}
          renderInspector={(r) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {r.category} · Skor {r.likelihood * r.impact} ({riskBand(r.likelihood * r.impact)})
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{r.title}</h3>
                <p className="text-xs text-muted-foreground">Owner: {r.owner}</p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <label className="block text-muted-foreground mb-1">Status Pengendalian</label>
                  <select
                    value={r.status}
                    onChange={(e) =>
                      store.upsertRisk({ ...r, status: e.target.value as RiskStatus })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="Terbuka">Terbuka</option>
                    <option value="Dimitigasi">Dimitigasi</option>
                    <option value="Dipantau">Dipantau</option>
                    <option value="Ditutup">Ditutup</option>
                  </select>
                </div>
                <div>
                  <p className="text-muted-foreground">Rencana Mitigasi</p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                    {r.mitigationPlan || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteRisk(r.id);
                  setSelRiskId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Risiko
              </button>
            </div>
          )}
          isCreating={creatingRisk}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rTitle.trim()) return;
                const item: RiskEntry = {
                  id: uid("rsk"),
                  title: rTitle.trim(),
                  category: rCat.trim() || "Operasional",
                  likelihood: rLike,
                  impact: rImp,
                  owner: rOwner.trim() || "Owner",
                  mitigationPlan: rMit.trim(),
                  status: "Terbuka",
                };
                store.upsertRisk(item);
                setRTitle("");
                setRMit("");
                setCreatingRisk(false);
                setSelRiskId(item.id);
                setNotice("Risiko baru disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Risiko</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Risiko</label>
                <input
                  type="text"
                  value={rTitle}
                  onChange={(e) => setRTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <input
                    type="text"
                    value={rCat}
                    onChange={(e) => setRCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Owner</label>
                  <input
                    type="text"
                    value={rOwner}
                    onChange={(e) => setROwner(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Mitigasi</label>
                <textarea
                  rows={2}
                  value={rMit}
                  onChange={(e) => setRMit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Risiko
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingRisk(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: ISSUE ESCALATION WORKFLOW */}
      {activeTab === "issue-escalation-workflow" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ESC_STAGES.map((stage, idx) => {
              const list = store.issues.filter((i) => i.stage === stage);
              const nextStage = ESC_STAGES[idx + 1];
              return (
                <section
                  key={stage}
                  className="rounded-2xl border border-border bg-card p-3.5 space-y-3 min-h-[250px]"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-bold text-foreground">{stage}</h2>
                    <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-8 text-center">Kosong</p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((iss) => (
                        <div
                          key={iss.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">{iss.title}</p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {iss.severity} · PIC {iss.owner} · {iss.reportedDate}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteIssue(iss.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus kendala"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => store.advanceIssue(iss.id, nextStage)}
                              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-border text-[11px] font-medium hover:bg-muted cursor-pointer"
                            >
                              Eskalasi: {nextStage}
                              <ArrowRight className="size-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <aside className="xl:col-span-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!isTitle.trim()) return;
                store.addIssue({
                  id: uid("iss"),
                  title: isTitle.trim(),
                  severity: isSev,
                  reporter: isRep.trim() || "Pelapor",
                  owner: isOwn.trim() || "Support Lead",
                  stage: "Dilaporkan",
                  reportedDate: todayIso(),
                });
                setIsTitle("");
                setNotice("Kendala masuk ke antrean eskalasi.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Laporkan Kendala</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Kendala</label>
                <input
                  type="text"
                  value={isTitle}
                  onChange={(e) => setIsTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tingkat Keparahan</label>
                <select
                  value={isSev}
                  onChange={(e) => setIsSev(e.target.value as EscalatedIssue["severity"])}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Kritis">Kritis</option>
                  <option value="Tinggi">Tinggi</option>
                  <option value="Sedang">Sedang</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pelapor</label>
                  <input
                    type="text"
                    value={isRep}
                    onChange={(e) => setIsRep(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">PIC</label>
                  <input
                    type="text"
                    value={isOwn}
                    onChange={(e) => setIsOwn(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Catat Kendala
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 5: ROOT CAUSE ANALYSIS (5-WHYS) */}
      {activeTab === "root-cause-analysis" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rcaTitle.trim() || !rcaRoot.trim()) return;
              store.addRca({
                id: uid("rca"),
                incidentTitle: rcaTitle.trim(),
                date: todayIso(),
                whys: [w1.trim(), w2.trim(), w3.trim(), w4.trim(), w5.trim()],
                rootCause: rcaRoot.trim(),
                correctiveAction: rcaAction.trim(),
              });
              setRcaTitle("");
              setW1("");
              setW2("");
              setW3("");
              setW4("");
              setW5("");
              setRcaRoot("");
              setRcaAction("");
              setNotice("Analisis Akar Masalah (5-Whys) berhasil disimpan.");
            }}
            className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">
              Formulir Analisis Akar Masalah (5-Whys)
            </h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Masalah / Insiden Utama
              </label>
              <input
                type="text"
                value={rcaTitle}
                onChange={(e) => setRcaTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            {(
              [
                ["Mengapa #1", w1, setW1],
                ["Mengapa #2", w2, setW2],
                ["Mengapa #3", w3, setW3],
                ["Mengapa #4", w4, setW4],
                ["Mengapa #5", w5, setW5],
              ] as const
            ).map(([label, val, setter]) => (
              <div key={label}>
                <label className="block text-xs text-muted-foreground mb-1">{label}</label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setter(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Kesimpulan Akar Penyebab (Root Cause)
              </label>
              <input
                type="text"
                value={rcaRoot}
                onChange={(e) => setRcaRoot(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Tindakan Perbaikan Permanen
              </label>
              <textarea
                rows={2}
                value={rcaAction}
                onChange={(e) => setRcaAction(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan RCA
            </button>
          </form>

          <aside className="lg:col-span-5 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Arsip RCA ({store.rcas.length})
              </h3>
            </div>
            {store.rcas.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada analisis akar masalah tersimpan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.rcas.map((r) => (
                  <div key={r.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-foreground">{r.incidentTitle}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">{r.date}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteRca(r.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus RCA"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-foreground">
                      <span className="text-muted-foreground">Akar: </span>
                      {r.rootCause}
                    </p>
                    {r.correctiveAction && (
                      <p className="text-[11px] text-muted-foreground">
                        Koreksi: {r.correctiveAction}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 6: INCIDENT REPORT TEMPLATE */}
      {activeTab === "incident-report-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Laporan Tersimpan ({store.incidentReports.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelIncId(null);
                    setIncTitle("");
                    setIncDate(todayIso());
                    setIncBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.incidentReports.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada laporan insiden tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.incidentReports.map((d) => (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelIncId(d.id);
                        setIncTitle(d.title);
                        setIncDate(d.incidentDate);
                        setIncSev(d.severity);
                        setIncBody(d.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selIncId === d.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{d.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {d.severity} · {d.incidentDate}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteIncidentReport(d.id);
                          if (selIncId === d.id) setSelIncId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus laporan"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <h3 className="text-xs font-semibold text-foreground">Templat Publik</h3>
              {INCIDENT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelIncId(null);
                    setIncTitle(tpl.title);
                    setIncBody(tpl.body);
                    setNotice("Templat laporan insiden dimuat ke editor.");
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl border border-border/80 hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!incTitle.trim() || !incBody.trim()) return;
              const id = selIncId ?? uid("inc");
              store.upsertIncidentReport({
                id,
                title: incTitle.trim(),
                incidentDate: incDate,
                severity: incSev,
                body: incBody.trim(),
              });
              setSelIncId(id);
              setNotice("Laporan insiden berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-sm font-semibold text-foreground">Editor Laporan Insiden</h2>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${incTitle} (${incSev})\n\n${incBody}`);
                    setCopiedInc(true);
                    setTimeout(() => setCopiedInc(false), 1800);
                  } catch {}
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                {copiedInc ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedInc ? "Tersalin" : "Salin Laporan"}
              </button>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Laporan</label>
              <input
                type="text"
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tanggal Kejadian</label>
                <input
                  type="date"
                  value={incDate}
                  onChange={(e) => setIncDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tingkat Insiden</label>
                <select
                  value={incSev}
                  onChange={(e) =>
                    setIncSev(e.target.value as IncidentReportDoc["severity"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="SEV-1">SEV-1 (Kritis)</option>
                  <option value="SEV-2">SEV-2 (Tinggi)</option>
                  <option value="SEV-3">SEV-3 (Sedang)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Laporan</label>
              <textarea
                rows={11}
                value={incBody}
                onChange={(e) => setIncBody(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Laporan Insiden
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default WorkRiskIssueSuiteApp;
