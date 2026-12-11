import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchDiagnosticsFeasibilityTab =
  | "diagnostic-assessment-tool"
  | "bottleneck-maturity-analytics"
  | "diagnosis-report-template"
  | "feasibility-scorecard"
  | "sensitivity-scenario-analytics"
  | "feasibility-study-template";

interface DiagnosticItem {
  id: string;
  functionArea: string;
  maturityScore: number; // 1-5
  bottleneckSeverity: number; // 1-5
  finding: string;
  rootCause: string;
  date: string;
}

interface ReportDoc {
  id: string;
  kind: "diagnosis" | "feasibility";
  title: string;
  subject: string;
  body: string;
  updatedAt: string;
}

interface FeasibilityEval {
  id: string;
  projectName: string;
  marketScore: number; // 1-5
  technicalScore: number; // 1-5
  financialScore: number; // 1-5
  legalScore: number; // 1-5
  operationalScore: number; // 1-5
  verdictNote: string;
  date: string;
}

interface ScenarioModel {
  id: string;
  projectName: string;
  initialCapex: number;
  baseAnnualNetCash: number;
  years: number;
  discountRatePct: number;
  upsidePct: number;
  downsidePct: number;
}

interface ResearchDiagnosticsFeasibilityState {
  diagnostics: DiagnosticItem[];
  reports: ReportDoc[];
  feasibilities: FeasibilityEval[];
  scenarios: ScenarioModel[];

  addDiagnostic: (d: DiagnosticItem) => void;
  deleteDiagnostic: (id: string) => void;
  upsertReport: (r: ReportDoc) => void;
  deleteReport: (id: string) => void;
  addFeasibility: (f: FeasibilityEval) => void;
  deleteFeasibility: (id: string) => void;
  addScenario: (s: ScenarioModel) => void;
  deleteScenario: (id: string) => void;
}

const useResearchDiagnosticsFeasibilityStore = create<ResearchDiagnosticsFeasibilityState>()(
  persist(
    (set) => ({
      diagnostics: [],
      reports: [],
      feasibilities: [],
      scenarios: [],

      addDiagnostic: (d) => set((s) => ({ diagnostics: [d, ...s.diagnostics] })),
      deleteDiagnostic: (id) =>
        set((s) => ({ diagnostics: s.diagnostics.filter((x) => x.id !== id) })),
      upsertReport: (r) =>
        set((s) => ({
          reports: s.reports.some((x) => x.id === r.id)
            ? s.reports.map((x) => (x.id === r.id ? r : x))
            : [r, ...s.reports],
        })),
      deleteReport: (id) =>
        set((s) => ({ reports: s.reports.filter((x) => x.id !== id) })),
      addFeasibility: (f) => set((s) => ({ feasibilities: [f, ...s.feasibilities] })),
      deleteFeasibility: (id) =>
        set((s) => ({ feasibilities: s.feasibilities.filter((x) => x.id !== id) })),
      addScenario: (sc) => set((s) => ({ scenarios: [sc, ...s.scenarios] })),
      deleteScenario: (id) =>
        set((s) => ({ scenarios: s.scenarios.filter((x) => x.id !== id) })),
    }),
    {
      name: "research_diagnostics_feasibility_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const DIAGNOSIS_TEMPLATES = [
  {
    key: "org-health",
    label: "Laporan Diagnosis Kesehatan Organisasi",
    title: "Laporan Temuan Diagnosis Bisnis",
    body: [
      "1. Ringkasan Eksekutif & Skor Kematangan",
      "Ikhtisar skor kematangan lintas fungsi dan titik hambatan paling kritis.",
      "",
      "2. Temuan Kunci per Fungsi (Komersial, Operasi, Keuangan, SDM)",
      "- Gejala yang diamati, akar masalah, dan bukti data pendukung.",
      "",
      "3. Peta Jalan Perbaikan (Quick Wins 30 Hari & Transformasi 90 Hari)",
      "- Urutan prioritas perbaikan beserta pemilik aksi.",
    ].join("\n"),
  },
];

const FEASIBILITY_TEMPLATES = [
  {
    key: "full-fs",
    label: "Studi Kelayakan Komprehensif (5 Aspek)",
    title: "Laporan Studi Kelayakan Proyek",
    body: [
      "1. Deskripsi Proyek & Tujuan Investasi",
      "Latar belakang, kapasitas, dan sasaran pasar.",
      "",
      "2. Kelayakan Pasar & Komersial",
      "Permintaan, proyeksi penjualan, dan strategi penetrasi.",
      "",
      "3. Kelayakan Teknis & Operasional",
      "Lokasi, teknologi, rantai pasok, dan kebutuhan SDM.",
      "",
      "4. Kelayakan Finansial & Analisis Sensitivitas",
      "CAPEX, OPEX, arus kas, NPV, IRR, Payback, dan skenario Best/Base/Worst.",
      "",
      "5. Kelayakan Legal, Perizinan & Lingkungan (AMDAL/UKL-UPL)",
      "Status izin, kepatuhan regulasi, dan mitigasi risiko hukum.",
    ].join("\n"),
  },
];

const TAB_META: Record<
  ResearchDiagnosticsFeasibilityTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "diagnostic-assessment-tool": {
    title: "Diagnostic Assessment Tool",
    subtitle:
      "Asesmen kematangan fungsi organisasi (skala 1–5) beserta tingkat keparahan hambatan dan akar masalahnya.",
    templateCode: "T02 Diagnostic Assessment",
  },
  "bottleneck-maturity-analytics": {
    title: "Maturity Analytics",
    subtitle:
      "Visualisasi tingkat kematangan lintas fungsi dan peringkat hambatan bisnis paling mendesak.",
    templateCode: "T01 Maturity Analytics",
  },
  "diagnosis-report-template": {
    title: "Diagnosis Report Template",
    subtitle:
      "Susun dan arsipkan laporan temuan diagnosis bisnis dengan pilihan templat terstruktur.",
    templateCode: "T02 Document Editor",
  },
  "feasibility-scorecard": {
    title: "Feasibility Scorecard",
    subtitle:
      "Nilai kelayakan proyek secara seimbang lintas 5 aspek: Pasar, Teknis, Finansial, Legal, dan Operasional.",
    templateCode: "T01 Multi-Aspect Scorecard",
  },
  "sensitivity-scenario-analytics": {
    title: "Scenario Analytics",
    subtitle:
      "Hitung proyeksi NPV dan Payback pada skenario Pesimis (Worst), Dasar (Base), dan Optimis (Best) secara real-time.",
    templateCode: "T08 Sensitivity Calculator",
  },
  "feasibility-study-template": {
    title: "Feasibility Study Template",
    subtitle:
      "Susun dokumen studi kelayakan 5 aspek untuk pengambilan keputusan investasi atau ekspansi.",
    templateCode: "T02 Document Editor",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function computeNpv(capex: number, annualCash: number, years: number, ratePct: number): number {
  const r = ratePct / 100;
  let pv = 0;
  for (let t = 1; t <= years; t++) {
    pv += annualCash / Math.pow(1 + r, t);
  }
  return pv - capex;
}

function formatIdr(v: number): string {
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
  return `${sign}Rp ${Math.round(abs).toLocaleString("id-ID")}`;
}

export interface ResearchDiagnosticsFeasibilityAppProps {
  activeTab: ResearchDiagnosticsFeasibilityTab;
  onChangeTab: (tab: ResearchDiagnosticsFeasibilityTab) => void;
  onBackToHub: () => void;
}

export function ResearchDiagnosticsFeasibilityApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchDiagnosticsFeasibilityAppProps) {
  const store = useResearchDiagnosticsFeasibilityStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Diagnostic state
  const [dgArea, setDgArea] = useState("");
  const [dgMat, setDgMat] = useState(3);
  const [dgBot, setDgBot] = useState(3);
  const [dgFind, setDgFind] = useState("");
  const [dgRoot, setDgRoot] = useState("");

  // Diagnosis report state
  const [selDiagRepId, setSelDiagRepId] = useState<string | null>(null);
  const [drTitle, setDrTitle] = useState("");
  const [drSubj, setDrSubj] = useState("");
  const [drBody, setDrBody] = useState("");
  const [copiedDr, setCopiedDr] = useState(false);

  // Feasibility scorecard state
  const [fsProj, setFsProj] = useState("");
  const [fsMkt, setFsMkt] = useState(4);
  const [fsTech, setFsTech] = useState(4);
  const [fsFin, setFsFin] = useState(3);
  const [fsLeg, setFsLeg] = useState(4);
  const [fsOps, setFsOps] = useState(3);
  const [fsNote, setFsNote] = useState("");

  // Scenario calculator state
  const [scProj, setScProj] = useState("");
  const [scCapex, setScCapex] = useState("500000000");
  const [scCash, setScCash] = useState("180000000");
  const [scYears, setScYears] = useState("5");
  const [scRate, setScRate] = useState("12");
  const [scUp, setScUp] = useState("20");
  const [scDown, setScDown] = useState("20");

  // Feasibility study doc state
  const [selFeasRepId, setSelFeasRepId] = useState<string | null>(null);
  const [frTitle, setFrTitle] = useState("");
  const [frSubj, setFrSubj] = useState("");
  const [frBody, setFrBody] = useState("");
  const [copiedFr, setCopiedFr] = useState(false);

  const liveScenario = useMemo(() => {
    const capex = Math.max(0, Number(scCapex) || 0);
    const baseCash = Math.max(0, Number(scCash) || 0);
    const years = Math.min(30, Math.max(1, Number(scYears) || 5));
    const rate = Math.max(0, Number(scRate) || 10);
    const up = Math.max(0, Number(scUp) || 0);
    const down = Math.max(0, Number(scDown) || 0);

    const worstCash = baseCash * (1 - down / 100);
    const bestCash = baseCash * (1 + up / 100);

    const npvWorst = computeNpv(capex, worstCash, years, rate);
    const npvBase = computeNpv(capex, baseCash, years, rate);
    const npvBest = computeNpv(capex, bestCash, years, rate);
    const paybackBase = baseCash > 0 ? (capex / baseCash).toFixed(1) : "—";

    return { capex, baseCash, years, rate, up, down, npvWorst, npvBase, npvBest, paybackBase };
  }, [scCapex, scCash, scYears, scRate, scUp, scDown]);

  const diagReports = useMemo(
    () => store.reports.filter((r) => r.kind === "diagnosis"),
    [store.reports]
  );
  const feasReports = useMemo(
    () => store.reports.filter((r) => r.kind === "feasibility"),
    [store.reports]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "diagnostic-assessment-tool",
        label: `Diagnostics (${store.diagnostics.length})`,
        active: activeTab === "diagnostic-assessment-tool",
        onSelect: () => onChangeTab("diagnostic-assessment-tool"),
      },
      {
        id: "bottleneck-maturity-analytics",
        label: "Maturity Analytics",
        active: activeTab === "bottleneck-maturity-analytics",
        onSelect: () => onChangeTab("bottleneck-maturity-analytics"),
      },
      {
        id: "diagnosis-report-template",
        label: `Diagnosis Report (${diagReports.length})`,
        active: activeTab === "diagnosis-report-template",
        onSelect: () => onChangeTab("diagnosis-report-template"),
      },
      {
        id: "feasibility-scorecard",
        label: `Scorecard (${store.feasibilities.length})`,
        active: activeTab === "feasibility-scorecard",
        onSelect: () => onChangeTab("feasibility-scorecard"),
      },
      {
        id: "sensitivity-scenario-analytics",
        label: `Scenarios (${store.scenarios.length})`,
        active: activeTab === "sensitivity-scenario-analytics",
        onSelect: () => onChangeTab("sensitivity-scenario-analytics"),
      },
      {
        id: "feasibility-study-template",
        label: `Study Doc (${feasReports.length})`,
        active: activeTab === "feasibility-study-template",
        onSelect: () => onChangeTab("feasibility-study-template"),
      },
    ],
    [
      activeTab,
      store.diagnostics.length,
      diagReports.length,
      store.feasibilities.length,
      store.scenarios.length,
      feasReports.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "diagnostic-assessment-tool", label: "Assessment", count: store.diagnostics.length },
      { id: "bottleneck-maturity-analytics", label: "Maturity" },
      { id: "diagnosis-report-template", label: "Diag Report", count: diagReports.length },
      { id: "feasibility-scorecard", label: "Feasibility", count: store.feasibilities.length },
      { id: "sensitivity-scenario-analytics", label: "Scenarios", count: store.scenarios.length },
      { id: "feasibility-study-template", label: "Study Doc", count: feasReports.length },
    ],
    [
      store.diagnostics.length,
      diagReports.length,
      store.feasibilities.length,
      store.scenarios.length,
      feasReports.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      diagnostics: store.diagnostics,
      reports: store.reports,
      feasibilities: store.feasibilities,
      scenarios: store.scenarios,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-diagnostics-feasibility-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maturityStats = useMemo(() => {
    const total = store.diagnostics.length;
    const avgMat =
      total > 0
        ? (store.diagnostics.reduce((s, d) => s + d.maturityScore, 0) / total).toFixed(1)
        : "0.0";
    const pct = total > 0 ? Math.round((Number(avgMat) / 5) * 100) : 0;
    const severe = store.diagnostics.filter((d) => d.bottleneckSeverity >= 4).length;
    const bars = store.diagnostics.slice(0, 8).map((d) => ({
      label: d.functionArea.slice(0, 10),
      value: d.maturityScore,
      displayValue: `${d.maturityScore}/5`,
    }));
    return { total, avgMat, pct, severe, bars };
  }, [store.diagnostics]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchDiagnosticsFeasibilityTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Research Foundations and Reference Frameworks"
            aria-label="Kembali ke Research Foundations and Reference Frameworks"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Diagnostics & Feasibility"
            aria-label="Ekspor JSON Diagnostics & Feasibility"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Diagnostics & Feasibility"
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

      {/* TAB 1: DIAGNOSTIC ASSESSMENT TOOL */}
      {activeTab === "diagnostic-assessment-tool" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dgArea.trim()) return;
              store.addDiagnostic({
                id: uid("dg"),
                functionArea: dgArea.trim(),
                maturityScore: dgMat,
                bottleneckSeverity: dgBot,
                finding: dgFind.trim(),
                rootCause: dgRoot.trim(),
                date: todayIso(),
              });
              setDgArea("");
              setDgFind("");
              setDgRoot("");
              setNotice("Asesmen fungsi organisasi berhasil disimpan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Asesmen Kematangan Fungsi</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Fungsi / Unit Bisnis</label>
              <input
                type="text"
                value={dgArea}
                onChange={(e) => setDgArea(e.target.value)}
                placeholder="Contoh: Rantai Pasok / Keuangan / Penjualan"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kematangan ({dgMat}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={dgMat}
                  onChange={(e) => setDgMat(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Keparahan Hambatan ({dgBot}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={dgBot}
                  onChange={(e) => setDgBot(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Temuan Gejala</label>
              <textarea
                rows={2}
                value={dgFind}
                onChange={(e) => setDgFind(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Akar Masalah (Root Cause)</label>
              <textarea
                rows={2}
                value={dgRoot}
                onChange={(e) => setDgRoot(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Asesmen
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Hasil Asesmen Fungsi ({store.diagnostics.length})
              </h3>
            </div>
            {store.diagnostics.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada asesmen fungsi organisasi tercatat.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.diagnostics.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{d.functionArea}</p>
                      <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                        Kematangan {d.maturityScore}/5 · Hambatan {d.bottleneckSeverity}/5 · {d.date}
                      </p>
                      {d.finding && <p className="text-xs text-foreground/85 mt-1">{d.finding}</p>}
                      {d.rootCause && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Akar masalah: {d.rootCause}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteDiagnostic(d.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus asesmen"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MATURITY ANALYTICS */}
      {activeTab === "bottleneck-maturity-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Fungsi Diaudit", value: `${maturityStats.total}` },
              {
                label: "Rata-rata Kematangan",
                value: `${maturityStats.avgMat} / 5`,
                tone: Number(maturityStats.avgMat) >= 3.5 ? "positive" : "default",
              },
              {
                label: "Hambatan Kritis (≥4/5)",
                value: `${maturityStats.severe}`,
                tone: maturityStats.severe > 0 ? "danger" : "default",
              },
              { label: "Indeks Kesehatan", value: `${maturityStats.pct}%` },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Skor Kematangan per Fungsi Organisasi"
                bars={maturityStats.bars}
                emptyLabel="Tambahkan asesmen pada tab Assessment untuk melihat grafik kematangan."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Indeks Kematangan Agregat"
                pct={maturityStats.pct}
                centerLabel="Kematangan"
                legend={[
                  { label: "Rata-rata Skor", value: `${maturityStats.avgMat} / 5` },
                  { label: "Fungsi Berhambatan Kritis", value: `${maturityStats.severe}` },
                  { label: "Total Fungsi", value: `${maturityStats.total}` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DIAGNOSIS REPORT TEMPLATE */}
      {activeTab === "diagnosis-report-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Laporan Diagnosis</p>
              {DIAGNOSIS_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelDiagRepId(null);
                    setDrTitle(tpl.title);
                    setDrBody(tpl.body);
                    setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl border border-border hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-foreground">
                  Laporan Tersimpan ({diagReports.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelDiagRepId(null);
                    setDrTitle("");
                    setDrSubj("");
                    setDrBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {diagReports.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada laporan diagnosis tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {diagReports.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => {
                        setSelDiagRepId(r.id);
                        setDrTitle(r.title);
                        setDrSubj(r.subject);
                        setDrBody(r.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selDiagRepId === r.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{r.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {r.subject} · {r.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteReport(r.id);
                          if (selDiagRepId === r.id) setSelDiagRepId(null);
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
          </aside>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!drTitle.trim()) return;
              const id = selDiagRepId ?? uid("drep");
              store.upsertReport({
                id,
                kind: "diagnosis",
                title: drTitle.trim(),
                subject: drSubj.trim() || "Organisasi",
                body: drBody,
                updatedAt: todayIso(),
              });
              setSelDiagRepId(id);
              setNotice("Laporan diagnosis berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Laporan Diagnosis</label>
                <input
                  type="text"
                  value={drTitle}
                  onChange={(e) => setDrTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Entitas / Unit</label>
                <input
                  type="text"
                  value={drSubj}
                  onChange={(e) => setDrSubj(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Laporan</label>
              <textarea
                rows={14}
                value={drBody}
                onChange={(e) => setDrBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Laporan
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${drTitle}\n\n${drBody}`);
                  setCopiedDr(true);
                  setTimeout(() => setCopiedDr(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedDr ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedDr ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: FEASIBILITY SCORECARD */}
      {activeTab === "feasibility-scorecard" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fsProj.trim()) return;
              store.addFeasibility({
                id: uid("fs"),
                projectName: fsProj.trim(),
                marketScore: fsMkt,
                technicalScore: fsTech,
                financialScore: fsFin,
                legalScore: fsLeg,
                operationalScore: fsOps,
                verdictNote: fsNote.trim(),
                date: todayIso(),
              });
              setFsProj("");
              setFsNote("");
              setNotice("Scorecard kelayakan proyek berhasil disimpan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Scorecard Kelayakan 5 Aspek</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nama Proyek / Investasi</label>
              <input
                type="text"
                value={fsProj}
                onChange={(e) => setFsProj(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            {[
              { label: "Kelayakan Pasar", val: fsMkt, set: setFsMkt },
              { label: "Kelayakan Teknis", val: fsTech, set: setFsTech },
              { label: "Kelayakan Finansial", val: fsFin, set: setFsFin },
              { label: "Kelayakan Legal & Izin", val: fsLeg, set: setFsLeg },
              { label: "Kelayakan Operasional", val: fsOps, set: setFsOps },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-semibold tabular-nums">{row.val}/5</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={row.val}
                  onChange={(e) => row.set(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Catatan Keputusan (Go / No-Go)</label>
              <textarea
                rows={2}
                value={fsNote}
                onChange={(e) => setFsNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Scorecard
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Daftar Evaluasi Kelayakan ({store.feasibilities.length})
              </h3>
            </div>
            {store.feasibilities.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada evaluasi kelayakan proyek tersimpan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.feasibilities.map((f) => {
                  const avg = (
                    (f.marketScore +
                      f.technicalScore +
                      f.financialScore +
                      f.legalScore +
                      f.operationalScore) /
                    5
                  ).toFixed(2);
                  const verdict =
                    Number(avg) >= 3.8
                      ? "Layak (Go)"
                      : Number(avg) >= 2.8
                        ? "Layak Bersyarat"
                        : "Belum Layak (No-Go)";
                  return (
                    <div key={f.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{f.projectName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          Rata-rata {avg}/5 · {verdict} · Pasar {f.marketScore} · Teknis {f.technicalScore} · Fin {f.financialScore} · Legal {f.legalScore} · Ops {f.operationalScore}
                        </p>
                        {f.verdictNote && (
                          <p className="text-xs text-foreground/85 mt-1">{f.verdictNote}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteFeasibility(f.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus evaluasi"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: SENSITIVITY SCENARIO ANALYTICS */}
      {activeTab === "sensitivity-scenario-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "NPV Skenario Pesimis",
                value: formatIdr(liveScenario.npvWorst),
                sublabel: `Arus kas -${liveScenario.down}%`,
                tone: liveScenario.npvWorst >= 0 ? "positive" : "danger",
              },
              {
                label: "NPV Skenario Dasar (Base)",
                value: formatIdr(liveScenario.npvBase),
                sublabel: `Diskonto ${liveScenario.rate}% · ${liveScenario.years} thn`,
                tone: liveScenario.npvBase >= 0 ? "positive" : "danger",
              },
              {
                label: "NPV Skenario Optimis",
                value: formatIdr(liveScenario.npvBest),
                sublabel: `Arus kas +${liveScenario.up}%`,
                tone: liveScenario.npvBest >= 0 ? "positive" : "danger",
              },
              {
                label: "Payback Dasar",
                value: `${liveScenario.paybackBase} thn`,
                sublabel: `CAPEX ${formatIdr(liveScenario.capex)}`,
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!scProj.trim()) return;
                store.addScenario({
                  id: uid("sc"),
                  projectName: scProj.trim(),
                  initialCapex: liveScenario.capex,
                  baseAnnualNetCash: liveScenario.baseCash,
                  years: liveScenario.years,
                  discountRatePct: liveScenario.rate,
                  upsidePct: liveScenario.up,
                  downsidePct: liveScenario.down,
                });
                setScProj("");
                setNotice("Model sensitivitas skenario berhasil disimpan.");
              }}
              className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Parameter Uji Sensitivitas NPV</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Proyek</label>
                <input
                  type="text"
                  value={scProj}
                  onChange={(e) => setScProj(e.target.value)}
                  placeholder="Contoh: Pembukaan Cabang Baru"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Investasi Awal / CAPEX (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={scCapex}
                    onChange={(e) => setScCapex(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Arus Kas Bersih Tahunan (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={scCash}
                    onChange={(e) => setScCash(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Umur (Thn)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={scYears}
                    onChange={(e) => setScYears(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">WACC (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={scRate}
                    onChange={(e) => setScRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Optimis (+%)</label>
                  <input
                    type="number"
                    min={0}
                    value={scUp}
                    onChange={(e) => setScUp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pesimis (-%)</label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={scDown}
                    onChange={(e) => setScDown(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Model Skenario
              </button>
            </form>

            <aside className="lg:col-span-6 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Arsip Uji Sensitivitas ({store.scenarios.length})
                </h3>
              </div>
              {store.scenarios.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada model skenario tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.scenarios.map((sc) => {
                    const base = computeNpv(sc.initialCapex, sc.baseAnnualNetCash, sc.years, sc.discountRatePct);
                    const worst = computeNpv(
                      sc.initialCapex,
                      sc.baseAnnualNetCash * (1 - sc.downsidePct / 100),
                      sc.years,
                      sc.discountRatePct
                    );
                    const best = computeNpv(
                      sc.initialCapex,
                      sc.baseAnnualNetCash * (1 + sc.upsidePct / 100),
                      sc.years,
                      sc.discountRatePct
                    );
                    return (
                      <div key={sc.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-foreground">{sc.projectName}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            CAPEX {formatIdr(sc.initialCapex)} · {sc.years} thn · WACC {sc.discountRatePct}%
                          </p>
                          <p className="text-xs font-medium text-foreground tabular-nums">
                            Worst {formatIdr(worst)} · Base {formatIdr(base)} · Best {formatIdr(best)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteScenario(sc.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus skenario"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 6: FEASIBILITY STUDY TEMPLATE */}
      {activeTab === "feasibility-study-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Studi Kelayakan</p>
              {FEASIBILITY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelFeasRepId(null);
                    setFrTitle(tpl.title);
                    setFrBody(tpl.body);
                    setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl border border-border hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-foreground">
                  Studi Tersimpan ({feasReports.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelFeasRepId(null);
                    setFrTitle("");
                    setFrSubj("");
                    setFrBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {feasReports.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada dokumen studi kelayakan tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {feasReports.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => {
                        setSelFeasRepId(r.id);
                        setFrTitle(r.title);
                        setFrSubj(r.subject);
                        setFrBody(r.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selFeasRepId === r.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{r.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {r.subject} · {r.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteReport(r.id);
                          if (selFeasRepId === r.id) setSelFeasRepId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus studi"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!frTitle.trim()) return;
              const id = selFeasRepId ?? uid("frep");
              store.upsertReport({
                id,
                kind: "feasibility",
                title: frTitle.trim(),
                subject: frSubj.trim() || "Proyek",
                body: frBody,
                updatedAt: todayIso(),
              });
              setSelFeasRepId(id);
              setNotice("Dokumen studi kelayakan berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Studi Kelayakan</label>
                <input
                  type="text"
                  value={frTitle}
                  onChange={(e) => setFrTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Proyek</label>
                <input
                  type="text"
                  value={frSubj}
                  onChange={(e) => setFrSubj(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Studi Kelayakan</label>
              <textarea
                rows={14}
                value={frBody}
                onChange={(e) => setFrBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Studi
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${frTitle}\n\n${frBody}`);
                  setCopiedFr(true);
                  setTimeout(() => setCopiedFr(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedFr ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedFr ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
