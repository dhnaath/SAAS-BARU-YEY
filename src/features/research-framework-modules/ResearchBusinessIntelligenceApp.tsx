import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, Copy, Download, Play, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchBusinessIntelligenceTab =
  | "data-source-catalog"
  | "intelligence-pipeline-automation"
  | "data-governance-settings"
  | "executive-insights-dashboard"
  | "cross-metric-insight-analytics"
  | "insight-brief-template";

interface DataSourceItem {
  id: string;
  name: string;
  provider: string;
  category: "Publik / Regulator" | "Internal ERP" | "Survei Primer" | "Pasar / Sindikasi";
  refreshCycle: "Harian" | "Mingguan" | "Bulanan" | "Kuartalan";
  reliability: "Terverifikasi" | "Perlu Audit" | "Arsip";
  notes: string;
  updatedAt: string;
}

interface PipelineRule {
  id: string;
  name: string;
  sourceName: string;
  schedule: "Harian" | "Mingguan" | "Bulanan";
  destination: string;
  enabled: boolean;
  lastRunAt: string | null;
}

interface GovernanceConfig {
  accessPolicy: "Internal Terbatas" | "Tim Analis" | "Eksekutif & Analis";
  retentionMonths: number;
  requireLineage: boolean;
  maskPii: boolean;
  defaultRefreshSlaDays: number;
  stewardName: string;
}

interface ExecutiveInsight {
  id: string;
  headline: string;
  domain: string;
  confidence: "Tinggi" | "Sedang" | "Awal";
  impactSummary: string;
  recommendedAction: string;
  date: string;
}

interface CrossMetricPair {
  id: string;
  metricA: string;
  metricB: string;
  correlationScore: number; // -1 to 1
  direction: "Positif" | "Negatif" | "Netral";
  observation: string;
  period: string;
}

interface InsightBriefDoc {
  id: string;
  title: string;
  audience: string;
  body: string;
  updatedAt: string;
}

interface ResearchBusinessIntelligenceState {
  sources: DataSourceItem[];
  pipelines: PipelineRule[];
  governance: GovernanceConfig;
  insights: ExecutiveInsight[];
  crossMetrics: CrossMetricPair[];
  briefs: InsightBriefDoc[];

  upsertSource: (s: DataSourceItem) => void;
  deleteSource: (id: string) => void;
  addPipeline: (p: PipelineRule) => void;
  togglePipeline: (id: string) => void;
  runPipelineNow: (id: string) => void;
  deletePipeline: (id: string) => void;
  updateGovernance: (patch: Partial<GovernanceConfig>) => void;
  addInsight: (i: ExecutiveInsight) => void;
  deleteInsight: (id: string) => void;
  addCrossMetric: (c: CrossMetricPair) => void;
  deleteCrossMetric: (id: string) => void;
  upsertBrief: (b: InsightBriefDoc) => void;
  deleteBrief: (id: string) => void;
}

const DEFAULT_GOVERNANCE: GovernanceConfig = {
  accessPolicy: "Tim Analis",
  retentionMonths: 24,
  requireLineage: true,
  maskPii: true,
  defaultRefreshSlaDays: 7,
  stewardName: "",
};

const useResearchBusinessIntelligenceStore = create<ResearchBusinessIntelligenceState>()(
  persist(
    (set) => ({
      sources: [],
      pipelines: [],
      governance: DEFAULT_GOVERNANCE,
      insights: [],
      crossMetrics: [],
      briefs: [],

      upsertSource: (src) =>
        set((s) => ({
          sources: s.sources.some((x) => x.id === src.id)
            ? s.sources.map((x) => (x.id === src.id ? src : x))
            : [src, ...s.sources],
        })),
      deleteSource: (id) =>
        set((s) => ({ sources: s.sources.filter((x) => x.id !== id) })),
      addPipeline: (p) => set((s) => ({ pipelines: [p, ...s.pipelines] })),
      togglePipeline: (id) =>
        set((s) => ({
          pipelines: s.pipelines.map((x) =>
            x.id === id ? { ...x, enabled: !x.enabled } : x
          ),
        })),
      runPipelineNow: (id) =>
        set((s) => ({
          pipelines: s.pipelines.map((x) =>
            x.id === id
              ? { ...x, lastRunAt: new Date().toISOString().slice(0, 16).replace("T", " ") }
              : x
          ),
        })),
      deletePipeline: (id) =>
        set((s) => ({ pipelines: s.pipelines.filter((x) => x.id !== id) })),
      updateGovernance: (patch) =>
        set((s) => ({ governance: { ...s.governance, ...patch } })),
      addInsight: (ins) => set((s) => ({ insights: [ins, ...s.insights] })),
      deleteInsight: (id) =>
        set((s) => ({ insights: s.insights.filter((x) => x.id !== id) })),
      addCrossMetric: (c) => set((s) => ({ crossMetrics: [c, ...s.crossMetrics] })),
      deleteCrossMetric: (id) =>
        set((s) => ({ crossMetrics: s.crossMetrics.filter((x) => x.id !== id) })),
      upsertBrief: (b) =>
        set((s) => ({
          briefs: s.briefs.some((x) => x.id === b.id)
            ? s.briefs.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.briefs],
        })),
      deleteBrief: (id) =>
        set((s) => ({ briefs: s.briefs.filter((x) => x.id !== id) })),
    }),
    {
      name: "research_business_intelligence_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const INSIGHT_BRIEF_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "exec-flash",
    label: "Executive Insight Flash (1 Halaman)",
    title: "Executive Insight Brief",
    body: [
      "1. Temuan Utama (Headline)",
      "Ringkas perubahan metrik paling signifikan dalam 1–2 kalimat tegas.",
      "",
      "2. Bukti & Konteks Data",
      "- Sumber data terverifikasi, periode observasi, dan perbandingan baseline.",
      "",
      "3. Implikasi Bisnis & Rekomendasi Keputusan",
      "- Opsi tindakan prioritas, estimasi dampak, serta penanggung jawab.",
    ].join("\n"),
  },
  {
    key: "quarterly-bi",
    label: "Ringkasan Intelijen Kuartalan",
    title: "Quarterly Business Intelligence Review",
    body: [
      "1. Ringkasan Kinerja Lintas Indikator",
      "Sorotan tren positif dan anomali yang memerlukan investigasi.",
      "",
      "2. Korelasi Lintas Metrik Utama",
      "Hubungan antara pendorong operasional dan hasil finansial/pelanggan.",
      "",
      "3. Prioritas Investigasi Kuartal Berikutnya",
      "Daftar pertanyaan analitik lanjutan yang perlu dijawab.",
    ].join("\n"),
  },
];

const TAB_META: Record<
  ResearchBusinessIntelligenceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "data-source-catalog": {
    title: "Data Source Catalog",
    subtitle:
      "Registri katalog sumber data intelijen terverifikasi beserta penyedia, frekuensi pembaruan, dan status audit.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "intelligence-pipeline-automation": {
    title: "Intelligence Pipeline Automation",
    subtitle:
      "Kelola aturan jadwal agregasi dan pemutakhiran data intelijen lengkap dengan status aktif dan catatan eksekusi.",
    templateCode: "T29 Automation Rules",
  },
  "data-governance-settings": {
    title: "Data Governance Settings",
    subtitle:
      "Atur kebijakan akses, retensi data, anonimisasi PII, kewajiban lineage, dan SLA pembaruan indikator.",
    templateCode: "T29 Administration & Configuration",
  },
  "executive-insights-dashboard": {
    title: "Executive Insights Dashboard",
    subtitle:
      "Dasbor ringkasan wawasan bisnis terpublikasi berdasarkan domain, tingkat keyakinan, dan aksi yang diusulkan.",
    templateCode: "T01 Executive Dashboard",
  },
  "cross-metric-insight-analytics": {
    title: "Cross-Metric Insight Analytics",
    subtitle:
      "Analisis hubungan dan korelasi antar pasangan metrik bisnis untuk menemukan pendorong kinerja utama.",
    templateCode: "T01 Cross-Metric Analytics",
  },
  "insight-brief-template": {
    title: "Insight Brief Template",
    subtitle:
      "Susun memo penyajian wawasan bisnis untuk pengambil keputusan menggunakan templat brief eksekutif.",
    templateCode: "T02 Document Editor",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface ResearchBusinessIntelligenceAppProps {
  activeTab: ResearchBusinessIntelligenceTab;
  onChangeTab: (tab: ResearchBusinessIntelligenceTab) => void;
  onBackToHub: () => void;
}

export function ResearchBusinessIntelligenceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchBusinessIntelligenceAppProps) {
  const store = useResearchBusinessIntelligenceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Data Source state
  const [srcSearch, setSrcSearch] = useState("");
  const [srcRelFilter, setSrcRelFilter] = useState("ALL");
  const [selectedSrcId, setSelectedSrcId] = useState<string | null>(null);
  const [isCreatingSrc, setIsCreatingSrc] = useState(false);
  const [srcName, setSrcName] = useState("");
  const [srcProv, setSrcProv] = useState("");
  const [srcCat, setSrcCat] = useState<DataSourceItem["category"]>("Publik / Regulator");
  const [srcCycle, setSrcCycle] = useState<DataSourceItem["refreshCycle"]>("Bulanan");
  const [srcRel, setSrcRel] = useState<DataSourceItem["reliability"]>("Terverifikasi");
  const [srcNotes, setSrcNotes] = useState("");

  // Pipeline state
  const [plName, setPlName] = useState("");
  const [plSource, setPlSource] = useState("");
  const [plSched, setPlSched] = useState<PipelineRule["schedule"]>("Mingguan");
  const [plDest, setPlDest] = useState("");

  // Governance section state
  const [govSec, setGovSec] = useState("access");

  // Executive Insights state
  const [inHead, setInHead] = useState("");
  const [inDom, setInDom] = useState("");
  const [inConf, setInConf] = useState<ExecutiveInsight["confidence"]>("Tinggi");
  const [inImpact, setInImpact] = useState("");
  const [inAction, setInAction] = useState("");

  // Cross-Metric state
  const [cmA, setCmA] = useState("");
  const [cmB, setCmB] = useState("");
  const [cmCorr, setCmCorr] = useState("0.65");
  const [cmObs, setCmObs] = useState("");
  const [cmPeriod, setCmPeriod] = useState("2026");

  // Brief state
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(null);
  const [ibTitle, setIbTitle] = useState("");
  const [ibAudience, setIbAudience] = useState("");
  const [ibBody, setIbBody] = useState("");
  const [copiedIb, setCopiedIb] = useState(false);

  const shellSections = useMemo(
    () => [
      {
        id: "data-source-catalog",
        label: `Data Catalog (${store.sources.length})`,
        active: activeTab === "data-source-catalog",
        onSelect: () => onChangeTab("data-source-catalog"),
      },
      {
        id: "intelligence-pipeline-automation",
        label: `Pipelines (${store.pipelines.length})`,
        active: activeTab === "intelligence-pipeline-automation",
        onSelect: () => onChangeTab("intelligence-pipeline-automation"),
      },
      {
        id: "data-governance-settings",
        label: "Governance",
        active: activeTab === "data-governance-settings",
        onSelect: () => onChangeTab("data-governance-settings"),
      },
      {
        id: "executive-insights-dashboard",
        label: `Insights (${store.insights.length})`,
        active: activeTab === "executive-insights-dashboard",
        onSelect: () => onChangeTab("executive-insights-dashboard"),
      },
      {
        id: "cross-metric-insight-analytics",
        label: `Cross-Metric (${store.crossMetrics.length})`,
        active: activeTab === "cross-metric-insight-analytics",
        onSelect: () => onChangeTab("cross-metric-insight-analytics"),
      },
      {
        id: "insight-brief-template",
        label: `Insight Briefs (${store.briefs.length})`,
        active: activeTab === "insight-brief-template",
        onSelect: () => onChangeTab("insight-brief-template"),
      },
    ],
    [
      activeTab,
      store.sources.length,
      store.pipelines.length,
      store.insights.length,
      store.crossMetrics.length,
      store.briefs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "data-source-catalog", label: "Data Catalog", count: store.sources.length },
      { id: "intelligence-pipeline-automation", label: "Pipelines", count: store.pipelines.length },
      { id: "data-governance-settings", label: "Governance" },
      { id: "executive-insights-dashboard", label: "Insights", count: store.insights.length },
      { id: "cross-metric-insight-analytics", label: "Cross-Metric", count: store.crossMetrics.length },
      { id: "insight-brief-template", label: "Briefs", count: store.briefs.length },
    ],
    [
      store.sources.length,
      store.pipelines.length,
      store.insights.length,
      store.crossMetrics.length,
      store.briefs.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sources: store.sources,
      pipelines: store.pipelines,
      governance: store.governance,
      insights: store.insights,
      crossMetrics: store.crossMetrics,
      briefs: store.briefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-business-intelligence-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredSources = useMemo(() => {
    const q = srcSearch.trim().toLowerCase();
    return store.sources.filter((s) => {
      if (srcRelFilter !== "ALL" && s.reliability !== srcRelFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [store.sources, srcSearch, srcRelFilter]);

  const insightStats = useMemo(() => {
    const total = store.insights.length;
    const high = store.insights.filter((i) => i.confidence === "Tinggi").length;
    const med = store.insights.filter((i) => i.confidence === "Sedang").length;
    const early = store.insights.filter((i) => i.confidence === "Awal").length;
    const highPct = total > 0 ? Math.round((high / total) * 100) : 0;
    const bars = [
      { label: "Tinggi", value: high },
      { label: "Sedang", value: med },
      { label: "Awal", value: early },
    ];
    return { total, high, med, early, highPct, bars };
  }, [store.insights]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchBusinessIntelligenceTab)}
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
            title="Ekspor JSON Business Intelligence"
            aria-label="Ekspor JSON Business Intelligence"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Business Intelligence"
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

      {/* TAB 1: DATA SOURCE CATALOG */}
      {activeTab === "data-source-catalog" && (
        <T03MasterDetailShell
          items={filteredSources}
          selectedId={selectedSrcId}
          onSelect={(id) => {
            setIsCreatingSrc(false);
            setSelectedSrcId(id);
          }}
          searchQuery={srcSearch}
          onSearchChange={setSrcSearch}
          searchPlaceholder="Cari sumber data, penyedia, atau kategori..."
          filterSlot={
            <select
              value={srcRelFilter}
              onChange={(e) => setSrcRelFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Terverifikasi">Terverifikasi</option>
              <option value="Perlu Audit">Perlu Audit</option>
              <option value="Arsip">Arsip</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingSrc(true);
            setSelectedSrcId(null);
          }}
          newLabel="Tambah Sumber Data"
          emptyTitle="Belum ada sumber data terdaftar"
          emptyDesc="Daftarkan katalog sumber data primer, publik, maupun sistem internal yang menjadi rujukan analitik."
          renderRow={(s) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{s.name}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {s.provider} · {s.category} · Pembaruan {s.refreshCycle}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {s.reliability}
              </span>
            </div>
          )}
          renderInspector={(s) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {s.category} · {s.reliability} · Diperbarui {s.updatedAt}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{s.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Penyedia: {s.provider} · Siklus {s.refreshCycle}
                </p>
              </div>
              <p className="text-xs text-foreground border-t border-border/60 pt-3 leading-relaxed">
                {s.notes || "Tidak ada catatan cakupan tambahan."}
              </p>
              <button
                type="button"
                onClick={() => {
                  store.deleteSource(s.id);
                  setSelectedSrcId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Sumber Data
              </button>
            </div>
          )}
          isCreating={isCreatingSrc}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!srcName.trim()) return;
                const item: DataSourceItem = {
                  id: uid("src"),
                  name: srcName.trim(),
                  provider: srcProv.trim() || "Internal",
                  category: srcCat,
                  refreshCycle: srcCycle,
                  reliability: srcRel,
                  notes: srcNotes.trim(),
                  updatedAt: todayIso(),
                };
                store.upsertSource(item);
                setSrcName("");
                setSrcProv("");
                setSrcNotes("");
                setIsCreatingSrc(false);
                setSelectedSrcId(item.id);
                setNotice("Sumber data baru berhasil masuk katalog.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Sumber Data</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Dataset / Sumber</label>
                <input
                  type="text"
                  value={srcName}
                  onChange={(e) => setSrcName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Penyedia / Instansi</label>
                  <input
                    type="text"
                    value={srcProv}
                    onChange={(e) => setSrcProv(e.target.value)}
                    placeholder="BPS / BI / Internal"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <select
                    value={srcCat}
                    onChange={(e) => setSrcCat(e.target.value as DataSourceItem["category"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Publik / Regulator">Publik / Regulator</option>
                    <option value="Internal ERP">Internal ERP</option>
                    <option value="Survei Primer">Survei Primer</option>
                    <option value="Pasar / Sindikasi">Pasar / Sindikasi</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Frekuensi Pembaruan</label>
                  <select
                    value={srcCycle}
                    onChange={(e) => setSrcCycle(e.target.value as DataSourceItem["refreshCycle"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Harian">Harian</option>
                    <option value="Mingguan">Mingguan</option>
                    <option value="Bulanan">Bulanan</option>
                    <option value="Kuartalan">Kuartalan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Status Verifikasi</label>
                  <select
                    value={srcRel}
                    onChange={(e) => setSrcRel(e.target.value as DataSourceItem["reliability"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Terverifikasi">Terverifikasi</option>
                    <option value="Perlu Audit">Perlu Audit</option>
                    <option value="Arsip">Arsip</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan Cakupan & Metadata</label>
                <textarea
                  rows={2}
                  value={srcNotes}
                  onChange={(e) => setSrcNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Sumber
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingSrc(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: INTELLIGENCE PIPELINE AUTOMATION */}
      {activeTab === "intelligence-pipeline-automation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!plName.trim()) return;
              store.addPipeline({
                id: uid("pl"),
                name: plName.trim(),
                sourceName: plSource.trim() || "Katalog Data",
                schedule: plSched,
                destination: plDest.trim() || "Executive Insights",
                enabled: true,
                lastRunAt: null,
              });
              setPlName("");
              setPlSource("");
              setPlDest("");
              setNotice("Aturan otomasi pipeline intelijen berhasil ditambahkan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Buat Aturan Pipeline Data</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nama Pipeline</label>
              <input
                type="text"
                value={plName}
                onChange={(e) => setPlName(e.target.value)}
                placeholder="Contoh: Agregasi Mingguan Penjualan Regional"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Sumber Data</label>
              <input
                type="text"
                value={plSource}
                onChange={(e) => setPlSource(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Jadwal</label>
                <select
                  value={plSched}
                  onChange={(e) => setPlSched(e.target.value as PipelineRule["schedule"])}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Harian">Harian</option>
                  <option value="Mingguan">Mingguan</option>
                  <option value="Bulanan">Bulanan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tujuan Laporan</label>
                <input
                  type="text"
                  value={plDest}
                  onChange={(e) => setPlDest(e.target.value)}
                  placeholder="Dashboard / Brief"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Aturan Pipeline
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Daftar Pipeline Terjadwal ({store.pipelines.length})
              </h3>
            </div>
            {store.pipelines.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada aturan pipeline data. Tambahkan aturan di sisi kiri untuk mengelola jadwal agregasi.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.pipelines.map((p) => (
                  <div
                    key={p.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                        {p.sourceName} → {p.destination} · {p.schedule} · {p.enabled ? "Aktif" : "Dijeda"}
                        {p.lastRunAt ? ` · Terakhir ${p.lastRunAt}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          store.runPipelineNow(p.id);
                          setNotice(`Log eksekusi manual "${p.name}" dicatat.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                      >
                        <Play className="size-3" />
                        Catat Run
                      </button>
                      <button
                        type="button"
                        onClick={() => store.togglePipeline(p.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                      >
                        {p.enabled ? "Jeda" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deletePipeline(p.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus pipeline"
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

      {/* TAB 3: DATA GOVERNANCE SETTINGS */}
      {activeTab === "data-governance-settings" && (
        <T29ConfigShell
          sections={[
            {
              id: "access",
              label: "Akses & Penanggung Jawab",
              desc: "Kebijakan akses dataset dan data steward utama.",
            },
            {
              id: "quality",
              label: "Kualitas, Lineage & Privasi",
              desc: "Anonimisasi PII, jejak sumber, dan SLA pembaruan.",
            },
          ]}
          activeSectionId={govSec}
          onSelectSection={setGovSec}
        >
          {govSec === "access" ? (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-foreground">Kebijakan Akses & Retensi</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tingkat Akses Default</label>
                  <select
                    value={store.governance.accessPolicy}
                    onChange={(e) =>
                      store.updateGovernance({
                        accessPolicy: e.target.value as GovernanceConfig["accessPolicy"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Internal Terbatas">Internal Terbatas</option>
                    <option value="Tim Analis">Tim Analis</option>
                    <option value="Eksekutif & Analis">Eksekutif & Analis</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Masa Retensi Arsip (Bulan)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={store.governance.retentionMonths}
                    onChange={(e) =>
                      store.updateGovernance({
                        retentionMonths: Math.max(1, Number(e.target.value) || 12),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Data Steward Utama</label>
                <input
                  type="text"
                  value={store.governance.stewardName}
                  onChange={(e) => store.updateGovernance({ stewardName: e.target.value })}
                  placeholder="Nama penanggung jawab tata kelola data"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-foreground">Kualitas, Lineage & Privasi Data</h2>
              <label className="flex items-center justify-between gap-3 py-2 border-b border-border/60 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-foreground">Wajibkan Jejak Sumber (Data Lineage)</p>
                  <p className="text-[11px] text-muted-foreground">
                    Setiap insight harus mencantumkan referensi sumber data asalnya.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={store.governance.requireLineage}
                  onChange={(e) => store.updateGovernance({ requireLineage: e.target.checked })}
                  className="size-4 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between gap-3 py-2 border-b border-border/60 cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-foreground">Samarkan Data Pribadi (PII Masking)</p>
                  <p className="text-[11px] text-muted-foreground">
                    Terapkan pedoman anonimisasi sebelum membagikan dataset analitik.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={store.governance.maskPii}
                  onChange={(e) => store.updateGovernance({ maskPii: e.target.checked })}
                  className="size-4 cursor-pointer"
                />
              </label>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">SLA Pembaruan Indikator (Hari)</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={store.governance.defaultRefreshSlaDays}
                  onChange={(e) =>
                    store.updateGovernance({
                      defaultRefreshSlaDays: Math.max(1, Number(e.target.value) || 7),
                    })
                  }
                  className="w-40 px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
            </div>
          )}
        </T29ConfigShell>
      )}

      {/* TAB 4: EXECUTIVE INSIGHTS DASHBOARD */}
      {activeTab === "executive-insights-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Insight", value: `${insightStats.total}`, sublabel: "Wawasan tersimpan" },
              {
                label: "Keyakinan Tinggi",
                value: `${insightStats.high}`,
                tone: insightStats.high > 0 ? "positive" : "default",
              },
              { label: "Sumber Data Aktif", value: `${store.sources.length}`, sublabel: "Dari Data Catalog" },
              { label: "Korelasi Lintas Metrik", value: `${store.crossMetrics.length}`, sublabel: "Pasangan diamati" },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Sebaran Tingkat Keyakinan Insight"
                  bars={insightStats.bars}
                  emptyLabel="Belum ada wawasan eksekutif dicatat."
                />
                <T01SvgDonutChart
                  title="Proporsi Keyakinan Tinggi"
                  pct={insightStats.highPct}
                  centerLabel="Tinggi"
                  legend={[
                    { label: "Keyakinan Tinggi", value: `${insightStats.high}` },
                    { label: "Sedang", value: `${insightStats.med}` },
                    { label: "Temuan Awal", value: `${insightStats.early}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Daftar Wawasan Eksekutif ({store.insights.length})
                  </h3>
                </div>
                {store.insights.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada wawasan bisnis dicatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.insights.map((ins) => (
                      <div key={ins.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-foreground">{ins.headline}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {ins.domain} · Keyakinan {ins.confidence} · {ins.date}
                          </p>
                          {ins.impactSummary && (
                            <p className="text-xs text-foreground/90">Dampak: {ins.impactSummary}</p>
                          )}
                          {ins.recommendedAction && (
                            <p className="text-xs text-muted-foreground">
                              Aksi: {ins.recommendedAction}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteInsight(ins.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus insight"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inHead.trim()) return;
                store.addInsight({
                  id: uid("ins"),
                  headline: inHead.trim(),
                  domain: inDom.trim() || "Strategi",
                  confidence: inConf,
                  impactSummary: inImpact.trim(),
                  recommendedAction: inAction.trim(),
                  date: todayIso(),
                });
                setInHead("");
                setInImpact("");
                setInAction("");
                setNotice("Wawasan eksekutif baru berhasil dicatat.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Publikasikan Wawasan Baru</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Headline Temuan</label>
                <input
                  type="text"
                  value={inHead}
                  onChange={(e) => setInHead(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Domain</label>
                  <input
                    type="text"
                    value={inDom}
                    onChange={(e) => setInDom(e.target.value)}
                    placeholder="Komersial / Operasi / Risiko"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tingkat Keyakinan</label>
                  <select
                    value={inConf}
                    onChange={(e) => setInConf(e.target.value as ExecutiveInsight["confidence"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Awal">Awal</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Dampak Bisnis</label>
                <textarea
                  rows={2}
                  value={inImpact}
                  onChange={(e) => setInImpact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rekomendasi Tindak Lanjut</label>
                <textarea
                  rows={2}
                  value={inAction}
                  onChange={(e) => setInAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Wawasan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: CROSS-METRIC INSIGHT ANALYTICS */}
      {activeTab === "cross-metric-insight-analytics" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cmA.trim() || !cmB.trim()) return;
              const r = Math.max(-1, Math.min(1, Number(cmCorr) || 0));
              const direction: CrossMetricPair["direction"] =
                r > 0.15 ? "Positif" : r < -0.15 ? "Negatif" : "Netral";
              store.addCrossMetric({
                id: uid("cm"),
                metricA: cmA.trim(),
                metricB: cmB.trim(),
                correlationScore: r,
                direction,
                observation: cmObs.trim(),
                period: cmPeriod.trim() || "2026",
              });
              setCmA("");
              setCmB("");
              setCmObs("");
              setNotice("Analisis korelasi lintas metrik berhasil disimpan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Catat Korelasi Lintas Metrik</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Metrik Pendorong (A)</label>
              <input
                type="text"
                value={cmA}
                onChange={(e) => setCmA(e.target.value)}
                placeholder="Contoh: Waktu Respons Dukungan"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Metrik Hasil (B)</label>
              <input
                type="text"
                value={cmB}
                onChange={(e) => setCmB(e.target.value)}
                placeholder="Contoh: Retensi Pelanggan 90 Hari"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Koefisien r (-1 s.d. 1)</label>
                <input
                  type="number"
                  step="0.05"
                  min={-1}
                  max={1}
                  value={cmCorr}
                  onChange={(e) => setCmCorr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Periode Data</label>
                <input
                  type="text"
                  value={cmPeriod}
                  onChange={(e) => setCmPeriod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Interpretasi & Catatan</label>
              <textarea
                rows={3}
                value={cmObs}
                onChange={(e) => setCmObs(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Korelasi
            </button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            <T01SvgBarChart
              title="Kekuatan Korelasi Absolut (|r| × 100)"
              bars={store.crossMetrics.slice(0, 8).map((c) => ({
                label: `${c.metricA.slice(0, 6)}×${c.metricB.slice(0, 6)}`,
                value: Math.round(Math.abs(c.correlationScore) * 100),
                displayValue: c.correlationScore.toFixed(2),
              }))}
              emptyLabel="Tambahkan pasangan metrik di kiri untuk melihat perbandingan kekuatan korelasi."
            />
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Pasangan Metrik Dianalisis ({store.crossMetrics.length})
                </h3>
              </div>
              {store.crossMetrics.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada analisis korelasi lintas metrik.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.crossMetrics.map((c) => (
                    <div key={c.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          {c.metricA} ↔ {c.metricB}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          r = {c.correlationScore.toFixed(2)} · Arah {c.direction} · Periode {c.period}
                        </p>
                        {c.observation && (
                          <p className="text-xs text-foreground/85 mt-1">{c.observation}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteCrossMetric(c.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus korelasi"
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

      {/* TAB 6: INSIGHT BRIEF TEMPLATE */}
      {activeTab === "insight-brief-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Insight Brief Publik</p>
              {INSIGHT_BRIEF_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setIbTitle(tpl.title);
                    setIbBody(tpl.body);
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
                  Arsip Brief ({store.briefs.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setIbTitle("");
                    setIbAudience("");
                    setIbBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.briefs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada Insight Brief tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.briefs.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        setSelectedBriefId(b.id);
                        setIbTitle(b.title);
                        setIbAudience(b.audience);
                        setIbBody(b.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedBriefId === b.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{b.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {b.audience} · {b.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteBrief(b.id);
                          if (selectedBriefId === b.id) setSelectedBriefId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus brief"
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
              if (!ibTitle.trim()) return;
              const id = selectedBriefId ?? uid("ib");
              store.upsertBrief({
                id,
                title: ibTitle.trim(),
                audience: ibAudience.trim() || "Manajemen",
                body: ibBody,
                updatedAt: todayIso(),
              });
              setSelectedBriefId(id);
              setNotice("Insight Brief berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Brief</label>
                <input
                  type="text"
                  value={ibTitle}
                  onChange={(e) => setIbTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Audiens / Pemangku</label>
                <input
                  type="text"
                  value={ibAudience}
                  onChange={(e) => setIbAudience(e.target.value)}
                  placeholder="Direksi / Tim Produk"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Memo Insight</label>
              <textarea
                rows={14}
                value={ibBody}
                onChange={(e) => setIbBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Brief
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${ibTitle}\n\n${ibBody}`);
                  setCopiedIb(true);
                  setTimeout(() => setCopiedIb(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedIb ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedIb ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
