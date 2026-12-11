import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchTrendsBenchmarksTab =
  | "trend-signal-tracker"
  | "time-series-forecast-analytics"
  | "trend-alert-automation"
  | "peer-benchmark-analytics"
  | "benchmarking-matrix-tool"
  | "benchmark-dataset-records";

interface TrendSignal {
  id: string;
  title: string;
  horizon: "Jangka Pendek" | "Menengah (1–3 Thn)" | "Jangka Panjang";
  scope: "Makro" | "Industri" | "Teknologi" | "Perilaku Konsumen";
  strength: number; // 1-5
  implication: string;
  date: string;
}

interface TimeSeriesPoint {
  id: string;
  periodLabel: string;
  value: number;
}

interface TrendAlertRule {
  id: string;
  indicator: string;
  condition: "Melebihi" | "Di bawah";
  threshold: number;
  unit: string;
  actionNote: string;
  enabled: boolean;
}

interface PeerBenchmarkEntry {
  id: string;
  metricName: string;
  unit: string;
  entityValue: number;
  peerMedian: number;
  topQuartile: number;
  category: string;
}

interface BenchmarkDataset {
  id: string;
  title: string;
  sector: string;
  year: string;
  source: string;
  sampleSize: string;
  notes: string;
}

interface ResearchTrendsBenchmarksState {
  signals: TrendSignal[];
  seriesName: string;
  seriesPoints: TimeSeriesPoint[];
  alerts: TrendAlertRule[];
  benchmarks: PeerBenchmarkEntry[];
  datasets: BenchmarkDataset[];

  addSignal: (s: TrendSignal) => void;
  deleteSignal: (id: string) => void;
  setSeriesName: (name: string) => void;
  addSeriesPoint: (pt: TimeSeriesPoint) => void;
  deleteSeriesPoint: (id: string) => void;
  addAlert: (a: TrendAlertRule) => void;
  toggleAlert: (id: string) => void;
  deleteAlert: (id: string) => void;
  addBenchmark: (b: PeerBenchmarkEntry) => void;
  deleteBenchmark: (id: string) => void;
  upsertDataset: (d: BenchmarkDataset) => void;
  deleteDataset: (id: string) => void;
}

const useResearchTrendsBenchmarksStore = create<ResearchTrendsBenchmarksState>()(
  persist(
    (set) => ({
      signals: [],
      seriesName: "",
      seriesPoints: [],
      alerts: [],
      benchmarks: [],
      datasets: [],

      addSignal: (sig) => set((s) => ({ signals: [sig, ...s.signals] })),
      deleteSignal: (id) =>
        set((s) => ({ signals: s.signals.filter((x) => x.id !== id) })),
      setSeriesName: (name) => set({ seriesName: name }),
      addSeriesPoint: (pt) =>
        set((s) => ({ seriesPoints: [...s.seriesPoints, pt] })),
      deleteSeriesPoint: (id) =>
        set((s) => ({ seriesPoints: s.seriesPoints.filter((x) => x.id !== id) })),
      addAlert: (a) => set((s) => ({ alerts: [a, ...s.alerts] })),
      toggleAlert: (id) =>
        set((s) => ({
          alerts: s.alerts.map((x) =>
            x.id === id ? { ...x, enabled: !x.enabled } : x
          ),
        })),
      deleteAlert: (id) =>
        set((s) => ({ alerts: s.alerts.filter((x) => x.id !== id) })),
      addBenchmark: (b) => set((s) => ({ benchmarks: [b, ...s.benchmarks] })),
      deleteBenchmark: (id) =>
        set((s) => ({ benchmarks: s.benchmarks.filter((x) => x.id !== id) })),
      upsertDataset: (d) =>
        set((s) => ({
          datasets: s.datasets.some((x) => x.id === d.id)
            ? s.datasets.map((x) => (x.id === d.id ? d : x))
            : [d, ...s.datasets],
        })),
      deleteDataset: (id) =>
        set((s) => ({ datasets: s.datasets.filter((x) => x.id !== id) })),
    }),
    {
      name: "research_trends_benchmarks_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  ResearchTrendsBenchmarksTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "trend-signal-tracker": {
    title: "Trend Signal Tracker",
    subtitle:
      "Pantau sinyal perubahan makro, industri, teknologi, dan perilaku konsumen beserta kekuatan dampaknya.",
    templateCode: "T01 Dashboard & Signal Feed",
  },
  "time-series-forecast-analytics": {
    title: "Time-Series Forecast Analytics",
    subtitle:
      "Masukkan data deret waktu aktual untuk menghitung tren linier dan proyeksi otomatis 3 periode ke depan.",
    templateCode: "T08 Forecast Analytics",
  },
  "trend-alert-automation": {
    title: "Trend Alert Automation",
    subtitle:
      "Tetapkan aturan ambang batas peringatan indikator makro atau pasar beserta rencana responsnya.",
    templateCode: "T29 Alert Rules",
  },
  "peer-benchmark-analytics": {
    title: "Peer Benchmark Analytics",
    subtitle:
      "Bandingkan kinerja entitas Anda terhadap median dan kuartil atas (top quartile) industri secara kuantitatif.",
    templateCode: "T01 Benchmark Analytics",
  },
  "benchmarking-matrix-tool": {
    title: "Benchmarking Matrix Tool",
    subtitle:
      "Tabel matriks pembandingan parameter operasional dengan perhitungan selisih (gap) otomatis terhadap acuan.",
    templateCode: "T03 Comparison Matrix",
  },
  "benchmark-dataset-records": {
    title: "Benchmark Dataset Records",
    subtitle:
      "Arsip dataset acuan industri beserta sumber, tahun referensi, dan ukuran sampel pembanding.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface ResearchTrendsBenchmarksAppProps {
  activeTab: ResearchTrendsBenchmarksTab;
  onChangeTab: (tab: ResearchTrendsBenchmarksTab) => void;
  onBackToHub: () => void;
}

export function ResearchTrendsBenchmarksApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchTrendsBenchmarksAppProps) {
  const store = useResearchTrendsBenchmarksStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Trend signal state
  const [sigTitle, setSigTitle] = useState("");
  const [sigScope, setSigScope] = useState<TrendSignal["scope"]>("Industri");
  const [sigHorizon, setSigHorizon] = useState<TrendSignal["horizon"]>("Menengah (1–3 Thn)");
  const [sigStrength, setSigStrength] = useState(4);
  const [sigImp, setSigImp] = useState("");

  // Time series state
  const [ptLabel, setPtLabel] = useState("");
  const [ptVal, setPtVal] = useState("");

  // Trend alert state
  const [alInd, setAlInd] = useState("");
  const [alCond, setAlCond] = useState<TrendAlertRule["condition"]>("Melebihi");
  const [alThresh, setAlThresh] = useState("10");
  const [alUnit, setAlUnit] = useState("%");
  const [alAction, setAlAction] = useState("");

  // Benchmark state
  const [bmMetric, setBmMetric] = useState("");
  const [bmCat, setBmCat] = useState("Operasional");
  const [bmUnit, setBmUnit] = useState("%");
  const [bmEntity, setBmEntity] = useState("");
  const [bmMedian, setBmMedian] = useState("");
  const [bmTop, setBmTop] = useState("");

  // Dataset records state
  const [dsSearch, setDsSearch] = useState("");
  const [selectedDsId, setSelectedDsId] = useState<string | null>(null);
  const [isCreatingDs, setIsCreatingDs] = useState(false);
  const [dsTitle, setDsTitle] = useState("");
  const [dsSector, setDsSector] = useState("");
  const [dsYear, setDsYear] = useState("2026");
  const [dsSource, setDsSource] = useState("");
  const [dsSample, setDsSample] = useState("");
  const [dsNotes, setDsNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "trend-signal-tracker",
        label: `Signals (${store.signals.length})`,
        active: activeTab === "trend-signal-tracker",
        onSelect: () => onChangeTab("trend-signal-tracker"),
      },
      {
        id: "time-series-forecast-analytics",
        label: `Forecast (${store.seriesPoints.length})`,
        active: activeTab === "time-series-forecast-analytics",
        onSelect: () => onChangeTab("time-series-forecast-analytics"),
      },
      {
        id: "trend-alert-automation",
        label: `Alerts (${store.alerts.length})`,
        active: activeTab === "trend-alert-automation",
        onSelect: () => onChangeTab("trend-alert-automation"),
      },
      {
        id: "peer-benchmark-analytics",
        label: `Peer Analytics (${store.benchmarks.length})`,
        active: activeTab === "peer-benchmark-analytics",
        onSelect: () => onChangeTab("peer-benchmark-analytics"),
      },
      {
        id: "benchmarking-matrix-tool",
        label: "Matrix Tool",
        active: activeTab === "benchmarking-matrix-tool",
        onSelect: () => onChangeTab("benchmarking-matrix-tool"),
      },
      {
        id: "benchmark-dataset-records",
        label: `Datasets (${store.datasets.length})`,
        active: activeTab === "benchmark-dataset-records",
        onSelect: () => onChangeTab("benchmark-dataset-records"),
      },
    ],
    [
      activeTab,
      store.signals.length,
      store.seriesPoints.length,
      store.alerts.length,
      store.benchmarks.length,
      store.datasets.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "trend-signal-tracker", label: "Signals", count: store.signals.length },
      { id: "time-series-forecast-analytics", label: "Forecast", count: store.seriesPoints.length },
      { id: "trend-alert-automation", label: "Alerts", count: store.alerts.length },
      { id: "peer-benchmark-analytics", label: "Benchmark", count: store.benchmarks.length },
      { id: "benchmarking-matrix-tool", label: "Matrix" },
      { id: "benchmark-dataset-records", label: "Datasets", count: store.datasets.length },
    ],
    [
      store.signals.length,
      store.seriesPoints.length,
      store.alerts.length,
      store.benchmarks.length,
      store.datasets.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      signals: store.signals,
      seriesName: store.seriesName,
      seriesPoints: store.seriesPoints,
      alerts: store.alerts,
      benchmarks: store.benchmarks,
      datasets: store.datasets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-trends-benchmarks-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Real linear regression forecast from user-entered time series
  const forecastData = useMemo(() => {
    const pts = store.seriesPoints;
    const n = pts.length;
    if (n === 0) {
      return { slope: 0, projected: [] as Array<{ label: string; value: number }>, bars: [] as Array<{ label: string; value: number; displayValue: string }> };
    }
    let slope = 0;
    let intercept = pts[0].value;
    if (n >= 2) {
      const meanX = (n - 1) / 2;
      const meanY = pts.reduce((s, p) => s + p.value, 0) / n;
      let num = 0;
      let den = 0;
      pts.forEach((p, idx) => {
        num += (idx - meanX) * (p.value - meanY);
        den += (idx - meanX) * (idx - meanX);
      });
      slope = den > 0 ? num / den : 0;
      intercept = meanY - slope * meanX;
    }
    const projected = [1, 2, 3].map((step) => {
      const val = Math.max(0, Number((intercept + slope * (n - 1 + step)).toFixed(2)));
      return { label: `F+${step}`, value: val };
    });
    const bars = [
      ...pts.map((p) => ({
        label: p.periodLabel.slice(0, 8),
        value: Math.max(0, p.value),
        displayValue: `${p.value}`,
      })),
      ...projected.map((p) => ({
        label: p.label,
        value: p.value,
        displayValue: `${p.value}*`,
      })),
    ];
    return { slope, projected, bars };
  }, [store.seriesPoints]);

  const filteredDatasets = useMemo(() => {
    const q = dsSearch.trim().toLowerCase();
    return store.datasets.filter((d) => {
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.sector.toLowerCase().includes(q) ||
        d.source.toLowerCase().includes(q)
      );
    });
  }, [store.datasets, dsSearch]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchTrendsBenchmarksTab)}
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
            title="Ekspor JSON Trends & Benchmarks"
            aria-label="Ekspor JSON Trends & Benchmarks"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Trends & Benchmarks"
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

      {/* TAB 1: TREND SIGNAL TRACKER */}
      {activeTab === "trend-signal-tracker" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Sinyal Tren", value: `${store.signals.length}` },
              {
                label: "Sinyal Kuat (≥4/5)",
                value: `${store.signals.filter((s) => s.strength >= 4).length}`,
                tone: "positive",
              },
              {
                label: "Aturan Peringatan Aktif",
                value: `${store.alerts.filter((a) => a.enabled).length}`,
              },
              { label: "Dataset Benchmark", value: `${store.datasets.length}` },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sigTitle.trim()) return;
                store.addSignal({
                  id: uid("sig"),
                  title: sigTitle.trim(),
                  scope: sigScope,
                  horizon: sigHorizon,
                  strength: sigStrength,
                  implication: sigImp.trim(),
                  date: todayIso(),
                });
                setSigTitle("");
                setSigImp("");
                setNotice("Sinyal tren baru berhasil dicatat.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Sinyal Tren</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Sinyal / Fenomena</label>
                <input
                  type="text"
                  value={sigTitle}
                  onChange={(e) => setSigTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Lingkup</label>
                  <select
                    value={sigScope}
                    onChange={(e) => setSigScope(e.target.value as TrendSignal["scope"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Makro">Makro</option>
                    <option value="Industri">Industri</option>
                    <option value="Teknologi">Teknologi</option>
                    <option value="Perilaku Konsumen">Perilaku Konsumen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Horizon Waktu</label>
                  <select
                    value={sigHorizon}
                    onChange={(e) => setSigHorizon(e.target.value as TrendSignal["horizon"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Jangka Pendek">Jangka Pendek</option>
                    <option value="Menengah (1–3 Thn)">Menengah (1–3 Thn)</option>
                    <option value="Jangka Panjang">Jangka Panjang</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Kekuatan Sinyal ({sigStrength}/5)
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={sigStrength}
                  onChange={(e) => setSigStrength(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Implikasi Strategis</label>
                <textarea
                  rows={2}
                  value={sigImp}
                  onChange={(e) => setSigImp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Sinyal Tren
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Daftar Sinyal Tren ({store.signals.length})
                </h3>
              </div>
              {store.signals.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada sinyal tren tercatat.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.signals.map((s) => (
                    <div key={s.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{s.title}</p>
                        <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          {s.scope} · {s.horizon} · Kekuatan {s.strength}/5 · {s.date}
                        </p>
                        {s.implication && (
                          <p className="text-xs text-foreground/85 mt-1">{s.implication}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteSignal(s.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus sinyal"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIME-SERIES FORECAST ANALYTICS */}
      {activeTab === "time-series-forecast-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Titik Data Aktual", value: `${store.seriesPoints.length}` },
              {
                label: "Kemiringan Tren (Slope)",
                value: `${forecastData.slope >= 0 ? "+" : ""}${forecastData.slope.toFixed(2)}`,
                sublabel: "Perubahan per periode",
                tone: forecastData.slope > 0 ? "positive" : forecastData.slope < 0 ? "danger" : "default",
              },
              {
                label: "Proyeksi F+1",
                value: forecastData.projected[0] ? `${forecastData.projected[0].value}` : "—",
                sublabel: "Regresi linier",
              },
              {
                label: "Proyeksi F+3",
                value: forecastData.projected[2] ? `${forecastData.projected[2].value}` : "—",
                sublabel: "3 periode mendatang",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title={
                  store.seriesName
                    ? `Deret Waktu & Proyeksi: ${store.seriesName}`
                    : "Grafik Deret Waktu & Proyeksi (*)"
                }
                subtitle="Tanda (*) menunjukkan nilai proyeksi linier dari data aktual yang Anda masukkan."
                bars={forecastData.bars}
                emptyLabel="Tambahkan minimal 2 periode data aktual di sisi kanan untuk menghitung proyeksi."
              />
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Data Historis ({store.seriesPoints.length})
                  </h3>
                </div>
                {store.seriesPoints.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada titik deret waktu.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.seriesPoints.map((pt) => (
                      <div key={pt.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-foreground">{pt.periodLabel}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold tabular-nums">{pt.value}</span>
                          <button
                            type="button"
                            onClick={() => store.deleteSeriesPoint(pt.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus titik"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ptLabel.trim() || ptVal.trim() === "") return;
                store.addSeriesPoint({
                  id: uid("ts"),
                  periodLabel: ptLabel.trim(),
                  value: Number(ptVal) || 0,
                });
                setPtLabel("");
                setPtVal("");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Input Data Deret Waktu</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Indikator / Seri</label>
                <input
                  type="text"
                  value={store.seriesName}
                  onChange={(e) => store.setSeriesName(e.target.value)}
                  placeholder="Contoh: Volume Transaksi Bulanan"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Label Periode</label>
                  <input
                    type="text"
                    value={ptLabel}
                    onChange={(e) => setPtLabel(e.target.value)}
                    placeholder="Jan 2026 / Q1"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Nilai Aktual</label>
                  <input
                    type="number"
                    step="0.01"
                    value={ptVal}
                    onChange={(e) => setPtVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambahkan Periode
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: TREND ALERT AUTOMATION */}
      {activeTab === "trend-alert-automation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!alInd.trim()) return;
              store.addAlert({
                id: uid("al"),
                indicator: alInd.trim(),
                condition: alCond,
                threshold: Number(alThresh) || 0,
                unit: alUnit.trim() || "%",
                actionNote: alAction.trim(),
                enabled: true,
              });
              setAlInd("");
              setAlAction("");
              setNotice("Aturan peringatan ambang batas tren berhasil disimpan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Buat Aturan Peringatan Tren</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Indikator yang Dipantau</label>
              <input
                type="text"
                value={alInd}
                onChange={(e) => setAlInd(e.target.value)}
                placeholder="Contoh: Inflasi Bahan Baku / Churn Bulanan"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kondisi</label>
                <select
                  value={alCond}
                  onChange={(e) => setAlCond(e.target.value as TrendAlertRule["condition"])}
                  className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                >
                  <option value="Melebihi">Melebihi</option>
                  <option value="Di bawah">Di bawah</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ambang</label>
                <input
                  type="number"
                  step="0.1"
                  value={alThresh}
                  onChange={(e) => setAlThresh(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Satuan</label>
                <input
                  type="text"
                  value={alUnit}
                  onChange={(e) => setAlUnit(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Rencana Respons Saat Terpicu</label>
              <textarea
                rows={2}
                value={alAction}
                onChange={(e) => setAlAction(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Aturan Peringatan
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Aturan Peringatan ({store.alerts.length})
              </h3>
            </div>
            {store.alerts.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada aturan peringatan tren.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.alerts.map((a) => (
                  <div key={a.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{a.indicator}</p>
                      <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                        Picu jika {a.condition.toLowerCase()} {a.threshold} {a.unit} · {a.enabled ? "Aktif" : "Nonaktif"}
                      </p>
                      {a.actionNote && (
                        <p className="text-xs text-foreground/85 mt-1">Respons: {a.actionNote}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => store.toggleAlert(a.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                      >
                        {a.enabled ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteAlert(a.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus aturan"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PEER BENCHMARK ANALYTICS */}
      {activeTab === "peer-benchmark-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Parameter Dibandingkan", value: `${store.benchmarks.length}` },
              {
                label: "Di Atas Median Peer",
                value: `${store.benchmarks.filter((b) => b.entityValue >= b.peerMedian).length}`,
                tone: "positive",
              },
              {
                label: "Mencapai Top Quartile",
                value: `${store.benchmarks.filter((b) => b.entityValue >= b.topQuartile).length}`,
                tone: "positive",
              },
              {
                label: "Di Bawah Median",
                value: `${store.benchmarks.filter((b) => b.entityValue < b.peerMedian).length}`,
                tone: "warning",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Rasio Pencapaian Entitas vs Median Peer (%)"
                subtitle="100% berarti sejajar dengan median industri."
                bars={store.benchmarks.slice(0, 8).map((b) => {
                  const pct = b.peerMedian > 0 ? Math.round((b.entityValue / b.peerMedian) * 100) : 0;
                  return {
                    label: b.metricName.slice(0, 10),
                    value: pct,
                    displayValue: `${pct}%`,
                  };
                })}
                emptyLabel="Masukkan parameter pembandingan di formulir sebelah kanan."
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bmMetric.trim()) return;
                store.addBenchmark({
                  id: uid("bm"),
                  metricName: bmMetric.trim(),
                  category: bmCat.trim() || "Operasional",
                  unit: bmUnit.trim() || "%",
                  entityValue: Number(bmEntity) || 0,
                  peerMedian: Number(bmMedian) || 0,
                  topQuartile: Number(bmTop) || 0,
                });
                setBmMetric("");
                setBmEntity("");
                setBmMedian("");
                setBmTop("");
                setNotice("Parameter benchmark berhasil ditambahkan.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Parameter Benchmark</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Rasio / Metrik</label>
                <input
                  type="text"
                  value={bmMetric}
                  onChange={(e) => setBmMetric(e.target.value)}
                  placeholder="Contoh: Gross Margin / On-Time Delivery"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <input
                    type="text"
                    value={bmCat}
                    onChange={(e) => setBmCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Satuan</label>
                  <input
                    type="text"
                    value={bmUnit}
                    onChange={(e) => setBmUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Entitas Anda</label>
                  <input
                    type="number"
                    step="0.01"
                    value={bmEntity}
                    onChange={(e) => setBmEntity(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Median Peer</label>
                  <input
                    type="number"
                    step="0.01"
                    value={bmMedian}
                    onChange={(e) => setBmMedian(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Top Quartile</label>
                  <input
                    type="number"
                    step="0.01"
                    value={bmTop}
                    onChange={(e) => setBmTop(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Benchmark
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: BENCHMARKING MATRIX TOOL */}
      {activeTab === "benchmarking-matrix-tool" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border/70">
            <h2 className="text-sm font-semibold text-foreground">
              Matriks Komparasi Operasional ({store.benchmarks.length})
            </h2>
          </div>
          {store.benchmarks.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Belum ada data benchmark. Tambahkan parameter di tab Benchmark untuk mengisi matriks.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border/70 bg-muted/25 text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Metrik</th>
                    <th className="text-left px-4 py-3 font-medium">Kategori</th>
                    <th className="text-right px-4 py-3 font-medium">Entitas</th>
                    <th className="text-right px-4 py-3 font-medium">Median Peer</th>
                    <th className="text-right px-4 py-3 font-medium">Top Quartile</th>
                    <th className="text-right px-4 py-3 font-medium">Gap vs Median</th>
                    <th className="px-3 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {store.benchmarks.map((b) => {
                    const gap = b.entityValue - b.peerMedian;
                    return (
                      <tr key={b.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-semibold text-foreground">{b.metricName}</td>
                        <td className="px-4 py-3 text-muted-foreground">{b.category}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">
                          {b.entityValue} {b.unit}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {b.peerMedian} {b.unit}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {b.topQuartile} {b.unit}
                        </td>
                        <td
                          className={`px-4 py-3 text-right tabular-nums font-semibold ${
                            gap >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-destructive"
                          }`}
                        >
                          {gap >= 0 ? "+" : ""}
                          {gap.toFixed(2)} {b.unit}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => store.deleteBenchmark(b.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus baris"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: BENCHMARK DATASET RECORDS */}
      {activeTab === "benchmark-dataset-records" && (
        <T03MasterDetailShell
          items={filteredDatasets}
          selectedId={selectedDsId}
          onSelect={(id) => {
            setIsCreatingDs(false);
            setSelectedDsId(id);
          }}
          searchQuery={dsSearch}
          onSearchChange={setDsSearch}
          searchPlaceholder="Cari judul dataset, sektor, atau sumber..."
          onNewClick={() => {
            setIsCreatingDs(true);
            setSelectedDsId(null);
          }}
          newLabel="Tambah Dataset Acuan"
          emptyTitle="Belum ada dataset acuan tersimpan"
          emptyDesc="Simpan arsip laporan benchmark industri, tahun acuan, serta ukuran sampel pembanding."
          renderRow={(d) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{d.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {d.sector} · Sumber {d.source} · Tahun {d.year}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {d.sampleSize || "-"}
              </span>
            </div>
          )}
          renderInspector={(d) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {d.sector} · Tahun {d.year}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{d.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sumber: {d.source} · Sampel: {d.sampleSize || "-"}
                </p>
              </div>
              <p className="text-xs text-foreground border-t border-border/60 pt-3 leading-relaxed">
                {d.notes || "Tidak ada catatan metodologi."}
              </p>
              <button
                type="button"
                onClick={() => {
                  store.deleteDataset(d.id);
                  setSelectedDsId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Dataset
              </button>
            </div>
          )}
          isCreating={isCreatingDs}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dsTitle.trim()) return;
                const item: BenchmarkDataset = {
                  id: uid("ds"),
                  title: dsTitle.trim(),
                  sector: dsSector.trim() || "Lintas Sektor",
                  year: dsYear.trim() || "2026",
                  source: dsSource.trim() || "Publikasi Industri",
                  sampleSize: dsSample.trim(),
                  notes: dsNotes.trim(),
                };
                store.upsertDataset(item);
                setDsTitle("");
                setDsSector("");
                setDsSource("");
                setDsSample("");
                setDsNotes("");
                setIsCreatingDs(false);
                setSelectedDsId(item.id);
                setNotice("Dataset benchmark berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Dataset Acuan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Dataset</label>
                <input
                  type="text"
                  value={dsTitle}
                  onChange={(e) => setDsTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Sektor</label>
                  <input
                    type="text"
                    value={dsSector}
                    onChange={(e) => setDsSector(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tahun Acuan</label>
                  <input
                    type="text"
                    value={dsYear}
                    onChange={(e) => setDsYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Sumber / Penerbit</label>
                  <input
                    type="text"
                    value={dsSource}
                    onChange={(e) => setDsSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Ukuran Sampel</label>
                  <input
                    type="text"
                    value={dsSample}
                    onChange={(e) => setDsSample(e.target.value)}
                    placeholder="Contoh: 120 perusahaan"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan Metodologi</label>
                <textarea
                  rows={2}
                  value={dsNotes}
                  onChange={(e) => setDsNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Dataset
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingDs(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}
    </div>
  );
}
