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
  T03MasterDetailShell,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkKpiReviewTab =
  | "kpi-dashboard"
  | "kpi-scorecard"
  | "kpi-register"
  | "performance-review-template"
  | "performance-gap-analysis"
  | "review-cycle-automation";

type ScorecardPerspective =
  | "Operasional"
  | "Pelanggan & Pemangku"
  | "Kualitas & Proses"
  | "Pembelajaran & Tim";

interface KpiMetricRecord {
  id: string;
  name: string;
  perspective: ScorecardPerspective;
  unit: string;
  targetValue: number;
  actualValue: number;
  owner: string;
  cadence: "Mingguan" | "Bulanan" | "Kuartalan";
  formulaNote: string;
}

interface PerformanceReviewDoc {
  id: string;
  title: string;
  reviewee: string;
  period: string;
  body: string;
  updatedAt: string;
}

interface PerformanceGapItem {
  id: string;
  areaName: string;
  targetLevel: number; // 1-100
  currentLevel: number; // 1-100
  actionPlan: string;
  owner: string;
}

interface ReviewCycleRule {
  id: string;
  cycleName: string;
  frequency: "Bulanan" | "Kuartalan" | "Semesteran" | "Tahunan";
  participants: string;
  nextRunDate: string;
  enabled: boolean;
}

interface WorkKpiReviewState {
  kpis: KpiMetricRecord[];
  reviews: PerformanceReviewDoc[];
  gaps: PerformanceGapItem[];
  cycleRules: ReviewCycleRule[];

  upsertKpi: (item: KpiMetricRecord) => void;
  updateKpiActual: (id: string, actualValue: number) => void;
  deleteKpi: (id: string) => void;

  upsertReview: (doc: PerformanceReviewDoc) => void;
  deleteReview: (id: string) => void;

  addGap: (item: PerformanceGapItem) => void;
  deleteGap: (id: string) => void;

  addCycleRule: (item: ReviewCycleRule) => void;
  toggleCycleRule: (id: string) => void;
  deleteCycleRule: (id: string) => void;
}

const useWorkKpiReviewStore = create<WorkKpiReviewState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      kpis: [],
      reviews: [],
      gaps: [],
      cycleRules: [],

      upsertKpi: (item) =>
        set((s) => ({
          kpis: s.kpis.some((k) => k.id === item.id)
            ? s.kpis.map((k) => (k.id === item.id ? item : k))
            : [item, ...s.kpis],
        })),
      updateKpiActual: (id, actualValue) =>
        set((s) => ({
          kpis: s.kpis.map((k) => (k.id === id ? { ...k, actualValue } : k)),
        })),
      deleteKpi: (id) =>
        set((s) => ({ kpis: s.kpis.filter((k) => k.id !== id) })),

      upsertReview: (doc) =>
        set((s) => ({
          reviews: s.reviews.some((r) => r.id === doc.id)
            ? s.reviews.map((r) => (r.id === doc.id ? doc : r))
            : [doc, ...s.reviews],
        })),
      deleteReview: (id) =>
        set((s) => ({ reviews: s.reviews.filter((r) => r.id !== id) })),

      addGap: (item) => set((s) => ({ gaps: [item, ...s.gaps] })),
      deleteGap: (id) =>
        set((s) => ({ gaps: s.gaps.filter((g) => g.id !== id) })),

      addCycleRule: (item) =>
        set((s) => ({ cycleRules: [item, ...s.cycleRules] })),
      toggleCycleRule: (id) =>
        set((s) => ({
          cycleRules: s.cycleRules.map((c) =>
            c.id === id ? { ...c, enabled: !c.enabled } : c
          ),
        })),
      deleteCycleRule: (id) =>
        set((s) => ({ cycleRules: s.cycleRules.filter((c) => c.id !== id) })),
    }),
    {
      name: "work_prod_kpi_review_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const PERSPECTIVES: ScorecardPerspective[] = [
  "Operasional",
  "Pelanggan & Pemangku",
  "Kualitas & Proses",
  "Pembelajaran & Tim",
];

const REVIEW_TEMPLATES = [
  {
    key: "quarterly-review",
    label: "Evaluasi Kinerja Kuartalan",
    title: "Tinjauan Kinerja Kuartalan",
    body: [
      "1. Pencapaian Utama & Dampak Terukur",
      "- ...",
      "",
      "2. Evaluasi Target KPI Periode Ini",
      "- ...",
      "",
      "3. Kekuatan yang Perlu Dipertahankan",
      "- ...",
      "",
      "4. Area Pengembangan & Dukungan yang Dibutuhkan",
      "- ...",
      "",
      "5. Fokus & Komitmen Kuartal Berikutnya",
      "- ...",
    ].join("\n"),
  },
  {
    key: "one-on-one",
    label: "Catatan Check-in 1-on-1 Bulanan",
    title: "Catatan 1-on-1 & Pembinaan Kinerja",
    body: [
      "1. Apa yang berjalan sangat baik bulan ini?",
      "- ...",
      "",
      "2. Hambatan utama yang sedang dihadapi:",
      "- ...",
      "",
      "3. Kesepakatan tindak lanjut bersama:",
      "- ...",
    ].join("\n"),
  },
];

const TAB_META: Record<
  WorkKpiReviewTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "kpi-dashboard": {
    title: "KPI Dashboard",
    subtitle:
      "Pantau ketercapaian indikator kinerja utama dan perbarui angka realisasi aktual secara langsung.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "kpi-scorecard": {
    title: "KPI Scorecard",
    subtitle:
      "Kelompokkan indikator kinerja dalam 4 perspektif seimbang untuk melihat kesehatan eksekusi secara menyeluruh.",
    templateCode: "T01 Balanced Scorecard",
  },
  "kpi-register": {
    title: "KPI Register",
    subtitle:
      "Registri katalog metrik KPI lengkap dengan rumus perhitungan, satuan, pemilik indikator, dan ritme pelaporan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "performance-review-template": {
    title: "Performance Review Template",
    subtitle:
      "Susun dokumen evaluasi kinerja berkala dengan templat terstruktur yang dapat disimpan dan disalin.",
    templateCode: "T02 Document Editor",
  },
  "performance-gap-analysis": {
    title: "Performance Gap Analysis",
    subtitle:
      "Bandingkan level target terhadap kondisi saat ini untuk memetakan kesenjangan performa dan rencana tutup celah.",
    templateCode: "T01 Gap Analyzer",
  },
  "review-cycle-automation": {
    title: "Review Cycle Automation",
    subtitle:
      "Atur jadwal siklus tinjauan kinerja bulanan, kuartalan, atau tahunan beserta peserta utamanya.",
    templateCode: "T29 Cycle Configuration",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function calcKpiPct(k: KpiMetricRecord): number {
  if (k.targetValue <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((k.actualValue / k.targetValue) * 100)));
}

export interface WorkKpiReviewSuiteAppProps {
  activeTab: WorkKpiReviewTab;
  onChangeTab: (tab: WorkKpiReviewTab) => void;
  onBackToHub: () => void;
}

export function WorkKpiReviewSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkKpiReviewSuiteAppProps) {
  const store = useWorkKpiReviewStore();
  const [notice, setNotice] = useState<string | null>(null);

  // KPI form & T03
  const [kpiSearch, setKpiSearch] = useState("");
  const [kpiPerspFilter, setKpiPerspFilter] = useState("ALL");
  const [selKpiId, setSelKpiId] = useState<string | null>(null);
  const [creatingKpi, setCreatingKpi] = useState(false);

  const [kName, setKName] = useState("");
  const [kPersp, setKPersp] = useState<ScorecardPerspective>("Operasional");
  const [kUnit, setKUnit] = useState("%");
  const [kTarget, setKTarget] = useState("100");
  const [kActual, setKActual] = useState("0");
  const [kOwner, setKOwner] = useState("");
  const [kCad, setKCad] = useState<KpiMetricRecord["cadence"]>("Bulanan");
  const [kFormula, setKFormula] = useState("");

  // Review doc
  const [selRevId, setSelRevId] = useState<string | null>(null);
  const [revTitle, setRevTitle] = useState("");
  const [revPerson, setRevPerson] = useState("");
  const [revPeriod, setRevPeriod] = useState("Q1");
  const [revBody, setRevBody] = useState("");
  const [copiedRev, setCopiedRev] = useState(false);

  // Gap Analysis
  const [gapArea, setGapArea] = useState("");
  const [gapTarget, setGapTarget] = useState("90");
  const [gapCurr, setGapCurr] = useState("65");
  const [gapPlan, setGapPlan] = useState("");
  const [gapOwner, setGapOwner] = useState("");

  // Cycle Automation (T29)
  const [cycSec, setCycSec] = useState("list");
  const [cyName, setCyName] = useState("");
  const [cyFreq, setCyFreq] = useState<ReviewCycleRule["frequency"]>("Kuartalan");
  const [cyPart, setCyPart] = useState("");
  const [cyNext, setCyNext] = useState(todayIso());

  const shellSections = useMemo(
    () => [
      {
        id: "kpi-dashboard",
        label: `KPI Dashboard (${store.kpis.length})`,
        active: activeTab === "kpi-dashboard",
        onSelect: () => onChangeTab("kpi-dashboard"),
      },
      {
        id: "kpi-scorecard",
        label: "Scorecard",
        active: activeTab === "kpi-scorecard",
        onSelect: () => onChangeTab("kpi-scorecard"),
      },
      {
        id: "kpi-register",
        label: "KPI Register",
        active: activeTab === "kpi-register",
        onSelect: () => onChangeTab("kpi-register"),
      },
      {
        id: "performance-review-template",
        label: `Reviews (${store.reviews.length})`,
        active: activeTab === "performance-review-template",
        onSelect: () => onChangeTab("performance-review-template"),
      },
      {
        id: "performance-gap-analysis",
        label: `Gap Analysis (${store.gaps.length})`,
        active: activeTab === "performance-gap-analysis",
        onSelect: () => onChangeTab("performance-gap-analysis"),
      },
      {
        id: "review-cycle-automation",
        label: `Cycles (${store.cycleRules.length})`,
        active: activeTab === "review-cycle-automation",
        onSelect: () => onChangeTab("review-cycle-automation"),
      },
    ],
    [
      activeTab,
      store.kpis.length,
      store.reviews.length,
      store.gaps.length,
      store.cycleRules.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "kpi-dashboard", label: "KPI Dashboard", count: store.kpis.length },
      { id: "kpi-scorecard", label: "Scorecard" },
      { id: "kpi-register", label: "KPI Register" },
      { id: "performance-review-template", label: "Review Docs", count: store.reviews.length },
      { id: "performance-gap-analysis", label: "Gap Analysis", count: store.gaps.length },
      { id: "review-cycle-automation", label: "Review Cycles", count: store.cycleRules.length },
    ],
    [store.kpis.length, store.reviews.length, store.gaps.length, store.cycleRules.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      kpis: store.kpis,
      reviews: store.reviews,
      gaps: store.gaps,
      cycleRules: store.cycleRules,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-kpi-performance-review-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpiStats = useMemo(() => {
    const total = store.kpis.length;
    const onTrack = store.kpis.filter((k) => calcKpiPct(k) >= 80).length;
    const behind = store.kpis.filter((k) => calcKpiPct(k) < 50).length;
    const avgPct =
      total > 0
        ? Math.round(store.kpis.reduce((s, k) => s + calcKpiPct(k), 0) / total)
        : 0;
    const bars = store.kpis.slice(0, 6).map((k) => ({
      label: k.name.length > 12 ? `${k.name.slice(0, 10)}…` : k.name,
      value: calcKpiPct(k),
      displayValue: `${calcKpiPct(k)}%`,
    }));
    return { total, onTrack, behind, avgPct, bars };
  }, [store.kpis]);

  const filteredKpis = useMemo(() => {
    const q = kpiSearch.trim().toLowerCase();
    return store.kpis.filter((k) => {
      if (kpiPerspFilter !== "ALL" && k.perspective !== kpiPerspFilter) return false;
      if (!q) return true;
      return (
        k.name.toLowerCase().includes(q) ||
        k.owner.toLowerCase().includes(q) ||
        k.perspective.toLowerCase().includes(q)
      );
    });
  }, [store.kpis, kpiSearch, kpiPerspFilter]);

  const gapBars = useMemo(
    () =>
      store.gaps.slice(0, 6).map((g) => ({
        label: g.areaName.length > 12 ? `${g.areaName.slice(0, 10)}…` : g.areaName,
        value: Math.max(0, g.targetLevel - g.currentLevel),
        displayValue: `-${Math.max(0, g.targetLevel - g.currentLevel)}`,
      })),
    [store.gaps]
  );

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkKpiReviewTab)}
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
            title="Ekspor JSON KPI & Performance Review"
            aria-label="Ekspor JSON KPI & Performance Review"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Performance"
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

      {/* TAB 1: KPI DASHBOARD */}
      {activeTab === "kpi-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total KPI", value: `${kpiStats.total}`, sublabel: "Indikator aktif" },
              {
                label: "Rata-rata Capaian",
                value: `${kpiStats.avgPct}%`,
                sublabel: "Dari target",
                tone: kpiStats.avgPct >= 80 ? "positive" : "default",
              },
              {
                label: "Sesuai Target (≥80%)",
                value: `${kpiStats.onTrack}`,
                sublabel: "Indikator sehat",
                tone: kpiStats.onTrack > 0 ? "positive" : "default",
              },
              {
                label: "Perlu Perhatian (<50%)",
                value: `${kpiStats.behind}`,
                sublabel: "Di bawah ambang",
                tone: kpiStats.behind > 0 ? "danger" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Persentase Pencapaian per KPI"
                bars={kpiStats.bars}
                emptyLabel="Tambahkan KPI melalui tab KPI Register untuk melihat grafik capaian."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Indeks Capaian KPI"
                pct={kpiStats.avgPct}
                centerLabel="Capaian"
                legend={[
                  { label: "Sesuai Target", value: `${kpiStats.onTrack}` },
                  { label: "Di Bawah 50%", value: `${kpiStats.behind}` },
                  { label: "Total KPI", value: `${kpiStats.total}` },
                ]}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Pembaruan Cepat Nilai Aktual KPI ({store.kpis.length})
              </h2>
              <button
                type="button"
                onClick={() => onChangeTab("kpi-register")}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                + Kelola di KPI Register
              </button>
            </div>
            {store.kpis.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada KPI terdaftar. Tambahkan metrik pertama Anda di KPI Register.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.kpis.map((k) => (
                  <div
                    key={k.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{k.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {k.perspective} · Owner {k.owner} · Target {k.targetValue} {k.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <input
                        type="number"
                        value={k.actualValue}
                        onChange={(e) =>
                          store.updateKpiActual(k.id, Number(e.target.value) || 0)
                        }
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs tabular-nums"
                      />
                      <span className="text-xs font-bold tabular-nums w-12 text-right">
                        {calcKpiPct(k)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: KPI SCORECARD */}
      {activeTab === "kpi-scorecard" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PERSPECTIVES.map((p) => {
            const list = store.kpis.filter((k) => k.perspective === p);
            const avg =
              list.length > 0
                ? Math.round(list.reduce((s, k) => s + calcKpiPct(k), 0) / list.length)
                : 0;
            return (
              <section
                key={p}
                className="rounded-2xl border border-border bg-card p-5 space-y-3 min-h-[210px]"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h2 className="text-sm font-bold text-foreground">{p}</h2>
                  <span className="text-xs font-semibold text-primary tabular-nums">
                    {avg}% ({list.length})
                  </span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    Belum ada indikator pada perspektif ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {list.map((k) => {
                      const pct = calcKpiPct(k);
                      return (
                        <div
                          key={k.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-foreground truncate">{k.name}</span>
                            <span className="font-bold tabular-nums shrink-0">
                              {k.actualValue}/{k.targetValue} {k.unit} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 3: KPI REGISTER (T03) */}
      {activeTab === "kpi-register" && (
        <T03MasterDetailShell
          items={filteredKpis}
          selectedId={selKpiId}
          onSelect={(id) => {
            setCreatingKpi(false);
            setSelKpiId(id);
          }}
          searchQuery={kpiSearch}
          onSearchChange={setKpiSearch}
          searchPlaceholder="Cari nama KPI, perspektif, atau pemilik..."
          filterSlot={
            <select
              value={kpiPerspFilter}
              onChange={(e) => setKpiPerspFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Perspektif</option>
              {PERSPECTIVES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setCreatingKpi(true);
            setSelKpiId(null);
          }}
          newLabel="Tambah KPI"
          emptyTitle="Belum ada KPI terdaftar"
          emptyDesc="Daftarkan indikator kinerja utama beserta target, satuan, dan pemiliknya."
          renderRow={(k) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{k.name}</p>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {k.perspective} · Owner {k.owner} · {k.cadence}
                </p>
              </div>
              <span className="text-xs font-bold tabular-nums shrink-0">
                {k.actualValue}/{k.targetValue} {k.unit} ({calcKpiPct(k)}%)
              </span>
            </div>
          )}
          renderInspector={(k) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {k.perspective} · {k.cadence}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{k.name}</h3>
                <p className="text-xs text-muted-foreground">Owner: {k.owner}</p>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <p className="tabular-nums">
                  <span className="text-muted-foreground">Realisasi / Target: </span>
                  <strong className="text-foreground">
                    {k.actualValue} / {k.targetValue} {k.unit} ({calcKpiPct(k)}%)
                  </strong>
                </p>
                {k.formulaNote && (
                  <p className="text-foreground">
                    <span className="text-muted-foreground">Rumus / Sumber: </span>
                    {k.formulaNote}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteKpi(k.id);
                  setSelKpiId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus KPI
              </button>
            </div>
          )}
          isCreating={creatingKpi}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!kName.trim()) return;
                const item: KpiMetricRecord = {
                  id: uid("kpi"),
                  name: kName.trim(),
                  perspective: kPersp,
                  unit: kUnit.trim() || "%",
                  targetValue: Math.max(0.01, Number(kTarget) || 100),
                  actualValue: Math.max(0, Number(kActual) || 0),
                  owner: kOwner.trim() || "Tim",
                  cadence: kCad,
                  formulaNote: kFormula.trim(),
                };
                store.upsertKpi(item);
                setKName("");
                setKFormula("");
                setCreatingKpi(false);
                setSelKpiId(item.id);
                setNotice("KPI berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Indikator KPI</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama KPI</label>
                <input
                  type="text"
                  value={kName}
                  onChange={(e) => setKName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Perspektif</label>
                  <select
                    value={kPersp}
                    onChange={(e) => setKPersp(e.target.value as ScorecardPerspective)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    {PERSPECTIVES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Periode</label>
                  <select
                    value={kCad}
                    onChange={(e) => setKCad(e.target.value as KpiMetricRecord["cadence"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="Mingguan">Mingguan</option>
                    <option value="Bulanan">Bulanan</option>
                    <option value="Kuartalan">Kuartalan</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Target</label>
                  <input
                    type="number"
                    value={kTarget}
                    onChange={(e) => setKTarget(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Aktual</label>
                  <input
                    type="number"
                    value={kActual}
                    onChange={(e) => setKActual(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Satuan</label>
                  <input
                    type="text"
                    value={kUnit}
                    onChange={(e) => setKUnit(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemilik Indikator</label>
                <input
                  type="text"
                  value={kOwner}
                  onChange={(e) => setKOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rumus / Sumber Data</label>
                <input
                  type="text"
                  value={kFormula}
                  onChange={(e) => setKFormula(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan KPI
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingKpi(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: PERFORMANCE REVIEW TEMPLATE */}
      {activeTab === "performance-review-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Evaluasi Tersimpan ({store.reviews.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelRevId(null);
                    setRevTitle("");
                    setRevPerson("");
                    setRevBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.reviews.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada catatan evaluasi tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.reviews.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => {
                        setSelRevId(r.id);
                        setRevTitle(r.title);
                        setRevPerson(r.reviewee);
                        setRevPeriod(r.period);
                        setRevBody(r.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selRevId === r.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{r.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {r.reviewee} · {r.period} · {r.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteReview(r.id);
                          if (selRevId === r.id) setSelRevId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus evaluasi"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <h3 className="text-xs font-semibold text-foreground">Katalog Templat Evaluasi</h3>
              {REVIEW_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelRevId(null);
                    setRevTitle(tpl.title);
                    setRevBody(tpl.body);
                    setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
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
              if (!revTitle.trim() || !revBody.trim()) return;
              const id = selRevId ?? uid("rev");
              store.upsertReview({
                id,
                title: revTitle.trim(),
                reviewee: revPerson.trim() || "Tim / Individu",
                period: revPeriod.trim() || "Q1",
                body: revBody.trim(),
                updatedAt: todayIso(),
              });
              setSelRevId(id);
              setNotice("Catatan evaluasi kinerja berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-sm font-semibold text-foreground">Editor Evaluasi Kinerja</h2>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${revTitle}\n\n${revBody}`);
                    setCopiedRev(true);
                    setTimeout(() => setCopiedRev(false), 1800);
                  } catch {}
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                {copiedRev ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedRev ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Evaluasi</label>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Subjek Evaluasi</label>
                <input
                  type="text"
                  value={revPerson}
                  onChange={(e) => setRevPerson(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Periode</label>
                <input
                  type="text"
                  value={revPeriod}
                  onChange={(e) => setRevPeriod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Tinjauan</label>
              <textarea
                rows={11}
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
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
                Simpan Evaluasi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 5: PERFORMANCE GAP ANALYSIS */}
      {activeTab === "performance-gap-analysis" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <T01SvgBarChart
              title="Besaran Kesenjangan (Target − Aktual)"
              subtitle="Semakin tinggi batang, semakin prioritas rencana perbaikan yang diperlukan."
              bars={gapBars}
              emptyLabel="Tambahkan item analisis kesenjangan pada panel kanan."
            />
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Kesenjangan Performa ({store.gaps.length})
                </h2>
              </div>
              {store.gaps.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada analisis kesenjangan dicatat.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.gaps.map((g) => {
                    const delta = g.targetLevel - g.currentLevel;
                    return (
                      <div key={g.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{g.areaName}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                            Saat ini {g.currentLevel} vs Target {g.targetLevel} · Selisih{" "}
                            {delta > 0 ? `-${delta}` : "Tercapai"} · PIC {g.owner}
                          </p>
                          {g.actionPlan && (
                            <p className="text-[11px] text-foreground mt-1">
                              Rencana: {g.actionPlan}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteGap(g.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus analisis"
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

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gapArea.trim()) return;
                store.addGap({
                  id: uid("gap"),
                  areaName: gapArea.trim(),
                  targetLevel: Math.min(100, Math.max(1, Number(gapTarget) || 90)),
                  currentLevel: Math.min(100, Math.max(0, Number(gapCurr) || 50)),
                  actionPlan: gapPlan.trim(),
                  owner: gapOwner.trim() || "Tim",
                });
                setGapArea("");
                setGapPlan("");
                setNotice("Analisis kesenjangan ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Kesenjangan Performa</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Area / Kompetensi</label>
                <input
                  type="text"
                  value={gapArea}
                  onChange={(e) => setGapArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Skor Aktual (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gapCurr}
                    onChange={(e) => setGapCurr(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Skor Target (1–100)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={gapTarget}
                    onChange={(e) => setGapTarget(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Penanggung Jawab</label>
                <input
                  type="text"
                  value={gapOwner}
                  onChange={(e) => setGapOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Rencana Tutup Kesenjangan
                </label>
                <textarea
                  rows={2}
                  value={gapPlan}
                  onChange={(e) => setGapPlan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Gap Analysis
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 6: REVIEW CYCLE AUTOMATION (T29) */}
      {activeTab === "review-cycle-automation" && (
        <T29ConfigShell
          sections={[
            {
              id: "list",
              label: "Siklus Tinjauan Aktif",
              desc: `${store.cycleRules.filter((c) => c.enabled).length} aktif`,
            },
            { id: "new", label: "Tambah Siklus Baru", desc: "Jadwal evaluasi berkala" },
          ]}
          activeSectionId={cycSec}
          onSelectSection={setCycSec}
        >
          {cycSec === "list" ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Jadwal Siklus Evaluasi ({store.cycleRules.length})
              </h2>
              {store.cycleRules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada siklus tinjauan kinerja otomatis terdaftar.
                </div>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                  {store.cycleRules.map((c) => (
                    <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-foreground">{c.cycleName}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {c.frequency} · Peserta {c.participants} · Berikutnya {c.nextRunDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => store.toggleCycleRule(c.id)}
                          className={`px-3 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            c.enabled
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {c.enabled ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteCycleRule(c.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus siklus"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cyName.trim()) return;
                store.addCycleRule({
                  id: uid("cyc"),
                  cycleName: cyName.trim(),
                  frequency: cyFreq,
                  participants: cyPart.trim() || "Seluruh Tim",
                  nextRunDate: cyNext,
                  enabled: true,
                });
                setCyName("");
                setCyPart("");
                setCycSec("list");
                setNotice("Siklus tinjauan kinerja disimpan.");
              }}
              className="space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Buat Siklus Evaluasi</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Siklus</label>
                <input
                  type="text"
                  value={cyName}
                  onChange={(e) => setCyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Frekuensi</label>
                  <select
                    value={cyFreq}
                    onChange={(e) =>
                      setCyFreq(e.target.value as ReviewCycleRule["frequency"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Bulanan">Bulanan</option>
                    <option value="Kuartalan">Kuartalan</option>
                    <option value="Semesteran">Semesteran</option>
                    <option value="Tahunan">Tahunan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Peserta</label>
                  <input
                    type="text"
                    value={cyPart}
                    onChange={(e) => setCyPart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Jadwal Berikutnya</label>
                  <input
                    type="date"
                    value={cyNext}
                    onChange={(e) => setCyNext(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Siklus
              </button>
            </form>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}

export default WorkKpiReviewSuiteApp;
