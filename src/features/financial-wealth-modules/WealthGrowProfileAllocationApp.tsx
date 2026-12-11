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
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WealthGrowProfileAllocTab =
  | "risk-capacity-calculator"
  | "investor-profile"
  | "suitability-report-template"
  | "allocation-planner"
  | "allocation-analysis"
  | "allocation-settings";

interface InvestorProfileRecord {
  id: string;
  investorName: string;
  primaryGoal: string;
  horizonYears: number;
  riskTier: "Konservatif" | "Moderat" | "Seimbang" | "Agresif";
  liquidityNeed: "Tinggi" | "Sedang" | "Rendah";
  constraints: string;
  updatedAt: string;
}

interface SuitabilityReportDoc {
  id: string;
  title: string;
  investorName: string;
  date: string;
  body: string;
}

interface AllocationBucket {
  id: string;
  assetClass: string;
  targetPct: number;
  actualAmount: number;
  expectedReturnPct: number;
}

interface WealthGrowProfileAllocState {
  // Risk capacity calculator inputs
  horizonYears: number;
  emergencyMonths: number;
  debtRatioPct: number;
  incomeStability: number; // 1-5
  maxDrawdownComfortPct: number;

  profiles: InvestorProfileRecord[];
  reports: SuitabilityReportDoc[];
  allocations: AllocationBucket[];
  plannedCapital: number;

  // Settings
  driftThresholdPct: number;
  maxSingleAssetPct: number;
  reviewCadence: "Bulanan" | "Kuartalan" | "Semesteran" | "Tahunan";
  shariaFilterOnly: boolean;

  setRiskInputs: (patch: {
    horizonYears?: number;
    emergencyMonths?: number;
    debtRatioPct?: number;
    incomeStability?: number;
    maxDrawdownComfortPct?: number;
  }) => void;
  upsertProfile: (p: InvestorProfileRecord) => void;
  deleteProfile: (id: string) => void;
  upsertReport: (r: SuitabilityReportDoc) => void;
  deleteReport: (id: string) => void;
  addAllocation: (a: AllocationBucket) => void;
  deleteAllocation: (id: string) => void;
  setPlannedCapital: (n: number) => void;
  setSettings: (patch: {
    driftThresholdPct?: number;
    maxSingleAssetPct?: number;
    reviewCadence?: "Bulanan" | "Kuartalan" | "Semesteran" | "Tahunan";
    shariaFilterOnly?: boolean;
  }) => void;
}

const useWealthGrowProfileAllocStore = create<WealthGrowProfileAllocState>()(
  persist(
    (set) => ({
      horizonYears: 5,
      emergencyMonths: 6,
      debtRatioPct: 20,
      incomeStability: 3,
      maxDrawdownComfortPct: 15,
      profiles: [],
      reports: [],
      allocations: [],
      plannedCapital: 0,
      driftThresholdPct: 5,
      maxSingleAssetPct: 25,
      reviewCadence: "Kuartalan",
      shariaFilterOnly: false,

      setRiskInputs: (patch) => set((s) => ({ ...s, ...patch })),
      upsertProfile: (p) =>
        set((s) => ({
          profiles: s.profiles.some((x) => x.id === p.id)
            ? s.profiles.map((x) => (x.id === p.id ? p : x))
            : [p, ...s.profiles],
        })),
      deleteProfile: (id) =>
        set((s) => ({ profiles: s.profiles.filter((x) => x.id !== id) })),
      upsertReport: (r) =>
        set((s) => ({
          reports: s.reports.some((x) => x.id === r.id)
            ? s.reports.map((x) => (x.id === r.id ? r : x))
            : [r, ...s.reports],
        })),
      deleteReport: (id) =>
        set((s) => ({ reports: s.reports.filter((x) => x.id !== id) })),
      addAllocation: (a) =>
        set((s) => ({ allocations: [a, ...s.allocations] })),
      deleteAllocation: (id) =>
        set((s) => ({
          allocations: s.allocations.filter((x) => x.id !== id),
        })),
      setPlannedCapital: (n) => set({ plannedCapital: Math.max(0, n) }),
      setSettings: (patch) => set((s) => ({ ...s, ...patch })),
    }),
    {
      name: "wealth_grow_profile_alloc_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const SUITABILITY_TEMPLATES = [
  {
    id: "ips-personal",
    label: "Investment Policy Statement (IPS) Pribadi",
    body: `1. Tujuan Investasi Utama\n- Tujuan: [Dana Pensiun / Pendidikan / Kemandirian Finansial]\n- Horizon Waktu: [X] tahun\n\n2. Profil & Kapasitas Risiko\n- Toleransi penurunan maksimal: [X]%\n- Dana darurat tersedia: [X] bulan pengeluaran pokok\n\n3. Strategi Alokasi Target\n- Pasar Uang / Likuid: [X]%\n- Pendapatan Tetap / Sukuk: [X]%\n- Ekuitas / Saham: [X]%\n\n4. Batasan & Kepatuhan\n- Kriteria khusus (mis. instrumen syariah / bebas margin)\n- Jadwal tinjauan & rebalancing: [Kuartalan / Semesteran]`,
  },
  {
    id: "suitability-review",
    label: "Laporan Kesesuaian Produk Investasi",
    body: `Ringkasan Kesesuaian Instrumen\n- Nama Investor:\n- Profil Risiko Tercatat:\n- Produk yang Dievaluasi:\n\nChecklist Kesesuaian:\n[ ] Sesuai horizon waktu tujuan finansial\n[ ] Biaya pengelolaan & transaksi transparan\n[ ] Risiko likuiditas dapat diterima\n[ ] Tidak melampaui batas konsentrasi per aset tunggal\n\nKesimpulan & Keputusan:\n- [Layak / Ditunda / Tidak Sesuai]`,
  },
];

const TAB_HEADINGS: Record<
  WealthGrowProfileAllocTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "risk-capacity-calculator": {
    title: "Risk Capacity Calculator",
    subtitle:
      "Hitung kapasitas risiko objektif berdasarkan horizon waktu, kecukupan dana darurat, rasio utang, dan stabilitas pendapatan.",
    templateCode: "T01 Risk Capacity Model",
  },
  "investor-profile": {
    title: "Investor Profile",
    subtitle:
      "Arsip profil investor pribadi maupun anggota keluarga lengkap dengan tujuan finansial, horizon, dan batasan investasi.",
    templateCode: "T03 Investor Profile Registry",
  },
  "suitability-report-template": {
    title: "Suitability Report Template",
    subtitle:
      "Susun dokumen kesesuaian investasi (IPS / Suitability Report) secara terstruktur atau terapkan kerangka template resmi.",
    templateCode: "T02 Document & Template Studio",
  },
  "allocation-planner": {
    title: "Allocation Planner",
    subtitle:
      "Rancang target bobot alokasi modal lintas kelas aset dan hitung nominal target berdasarkan total modal investasi Anda.",
    templateCode: "T01 Strategic Allocation Planner",
  },
  "allocation-analysis": {
    title: "Allocation Analysis",
    subtitle:
      "Bandingkan bobot aktual terhadap bobot target untuk mengidentifikasi deviasi alokasi dan estimasi imbal hasil tertimbang.",
    templateCode: "T01 Drift & Return Analytics",
  },
  "allocation-settings": {
    title: "Allocation Settings",
    subtitle:
      "Atur batas toleransi deviasi rebalancing, batas maksimum per aset tunggal, frekuensi review, dan preferensi syariah.",
    templateCode: "T29 Allocation Policy Config",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function fmtIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export interface WealthGrowProfileAllocationAppProps {
  activeTab: WealthGrowProfileAllocTab;
  onChangeTab: (tab: WealthGrowProfileAllocTab) => void;
  onBackToHub: () => void;
}

export function WealthGrowProfileAllocationApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthGrowProfileAllocationAppProps) {
  const store = useWealthGrowProfileAllocStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Investor profile state
  const [pSearch, setPSearch] = useState("");
  const [selectedPId, setSelectedPId] = useState<string | null>(null);
  const [isCreatingP, setIsCreatingP] = useState(false);
  const [pName, setPName] = useState("");
  const [pGoal, setPGoal] = useState("");
  const [pHor, setPHor] = useState("5");
  const [pTier, setPTier] = useState<InvestorProfileRecord["riskTier"]>("Moderat");
  const [pLiq, setPLiq] = useState<InvestorProfileRecord["liquidityNeed"]>("Sedang");
  const [pConst, setPConst] = useState("");

  // Suitability report editor state
  const [docTitle, setDocTitle] = useState("");
  const [docInvestor, setDocInvestor] = useState("");
  const [docBody, setDocBody] = useState("");

  // Allocation bucket form
  const [alClass, setAlClass] = useState("");
  const [alTarget, setAlTarget] = useState("");
  const [alActual, setAlActual] = useState("");
  const [alReturn, setAlReturn] = useState("8");

  // Settings nav
  const [settingsSection, setSettingsSection] = useState("guardrails");

  const shellSections = useMemo(
    () => [
      {
        id: "risk-capacity-calculator",
        label: "Risk Capacity",
        active: activeTab === "risk-capacity-calculator",
        onSelect: () => onChangeTab("risk-capacity-calculator"),
      },
      {
        id: "investor-profile",
        label: `Profiles (${store.profiles.length})`,
        active: activeTab === "investor-profile",
        onSelect: () => onChangeTab("investor-profile"),
      },
      {
        id: "suitability-report-template",
        label: `Suitability (${store.reports.length})`,
        active: activeTab === "suitability-report-template",
        onSelect: () => onChangeTab("suitability-report-template"),
      },
      {
        id: "allocation-planner",
        label: `Planner (${store.allocations.length})`,
        active: activeTab === "allocation-planner",
        onSelect: () => onChangeTab("allocation-planner"),
      },
      {
        id: "allocation-analysis",
        label: "Analysis",
        active: activeTab === "allocation-analysis",
        onSelect: () => onChangeTab("allocation-analysis"),
      },
      {
        id: "allocation-settings",
        label: "Settings",
        active: activeTab === "allocation-settings",
        onSelect: () => onChangeTab("allocation-settings"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.profiles.length,
      store.reports.length,
      store.allocations.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "risk-capacity-calculator", label: "Risk Capacity" },
      { id: "investor-profile", label: "Investor Profile", count: store.profiles.length },
      { id: "suitability-report-template", label: "Suitability", count: store.reports.length },
      { id: "allocation-planner", label: "Planner", count: store.allocations.length },
      { id: "allocation-analysis", label: "Analysis" },
      { id: "allocation-settings", label: "Settings" },
    ],
    [store.profiles.length, store.reports.length, store.allocations.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      riskCapacityInputs: {
        horizonYears: store.horizonYears,
        emergencyMonths: store.emergencyMonths,
        debtRatioPct: store.debtRatioPct,
        incomeStability: store.incomeStability,
        maxDrawdownComfortPct: store.maxDrawdownComfortPct,
      },
      profiles: store.profiles,
      reports: store.reports,
      allocations: store.allocations,
      settings: {
        driftThresholdPct: store.driftThresholdPct,
        maxSingleAssetPct: store.maxSingleAssetPct,
        reviewCadence: store.reviewCadence,
        shariaFilterOnly: store.shariaFilterOnly,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-grow-profile-allocation-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const riskCapacity = useMemo(() => {
    const horScore = Math.min(25, store.horizonYears * 2.5);
    const emScore = Math.min(25, store.emergencyMonths * 3);
    const debtScore = Math.max(0, 20 - store.debtRatioPct * 0.4);
    const stabScore = store.incomeStability * 4;
    const ddScore = Math.min(10, store.maxDrawdownComfortPct * 0.35);
    const score = Math.round(Math.min(100, horScore + emScore + debtScore + stabScore + ddScore));
    const tier =
      score >= 78
        ? "Agresif"
        : score >= 58
          ? "Seimbang"
          : score >= 38
            ? "Moderat"
            : "Konservatif";
    const suggestedEquityMax =
      score >= 78 ? "70%–85%" : score >= 58 ? "45%–65%" : score >= 38 ? "20%–40%" : "0%–15%";
    return { score, tier, suggestedEquityMax };
  }, [
    store.horizonYears,
    store.emergencyMonths,
    store.debtRatioPct,
    store.incomeStability,
    store.maxDrawdownComfortPct,
  ]);

  const filteredProfiles = useMemo(() => {
    const q = pSearch.trim().toLowerCase();
    return store.profiles.filter((p) => {
      if (!q) return true;
      return (
        p.investorName.toLowerCase().includes(q) ||
        p.primaryGoal.toLowerCase().includes(q) ||
        p.riskTier.toLowerCase().includes(q)
      );
    });
  }, [store.profiles, pSearch]);

  const allocStats = useMemo(() => {
    const totalTargetPct = store.allocations.reduce((s, a) => s + a.targetPct, 0);
    const totalActual = store.allocations.reduce((s, a) => s + a.actualAmount, 0);
    const capitalBase = store.plannedCapital > 0 ? store.plannedCapital : totalActual;
    const weightedReturn =
      totalTargetPct > 0
        ? Math.round(
            (store.allocations.reduce(
              (s, a) => s + (a.targetPct / totalTargetPct) * a.expectedReturnPct,
              0
            ) *
              10)
          ) / 10
        : 0;
    const rows = store.allocations.map((a) => {
      const actualPct =
        totalActual > 0 ? Math.round((a.actualAmount / totalActual) * 1000) / 10 : 0;
      const driftPct = Math.round((actualPct - a.targetPct) * 10) / 10;
      const targetAmount = Math.round((capitalBase * a.targetPct) / 100);
      const breach = Math.abs(driftPct) > store.driftThresholdPct;
      return { ...a, actualPct, driftPct, targetAmount, breach };
    });
    return { totalTargetPct, totalActual, capitalBase, weightedReturn, rows };
  }, [store.allocations, store.plannedCapital, store.driftThresholdPct]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthGrowProfileAllocTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Spectrum: Finance and Wealth"
            aria-label="Kembali ke Spectrum: Finance and Wealth"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Grow Profile & Allocation"
            aria-label="Ekspor JSON Grow Profile & Allocation"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Grow Profile & Allocation"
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

      {/* TAB 1: RISK CAPACITY CALCULATOR */}
      {activeTab === "risk-capacity-calculator" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Skor Kapasitas Risiko", value: `${riskCapacity.score}/100` },
              { label: "Kategori Kapasitas", value: riskCapacity.tier, tone: "positive" },
              {
                label: "Rentang Ekuitas Wajar",
                value: riskCapacity.suggestedEquityMax,
              },
              {
                label: "Batas Penurunan Nyaman",
                value: `-${store.maxDrawdownComfortPct}%`,
              },
            ]}
          />
          <div className="rounded-2xl border border-border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground flex justify-between">
                  <span>Horizon Waktu Investasi</span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {store.horizonYears} tahun
                  </span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={store.horizonYears}
                  onChange={(e) =>
                    store.setRiskInputs({ horizonYears: Number(e.target.value) })
                  }
                  className="w-full mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground flex justify-between">
                  <span>Dana Darurat Tersedia</span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {store.emergencyMonths} bulan
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={store.emergencyMonths}
                  onChange={(e) =>
                    store.setRiskInputs({ emergencyMonths: Number(e.target.value) })
                  }
                  className="w-full mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground flex justify-between">
                  <span>Rasio Cicilan Utang terhadap Penghasilan</span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {store.debtRatioPct}%
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={70}
                  value={store.debtRatioPct}
                  onChange={(e) =>
                    store.setRiskInputs({ debtRatioPct: Number(e.target.value) })
                  }
                  className="w-full mt-1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground flex justify-between">
                  <span>Stabilitas Sumber Pendapatan (1 = Fluktuatif, 5 = Sangat Stabil)</span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {store.incomeStability}/5
                  </span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={store.incomeStability}
                  onChange={(e) =>
                    store.setRiskInputs({ incomeStability: Number(e.target.value) })
                  }
                  className="w-full mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground flex justify-between">
                  <span>Batas Penurunan Nilai Portofolio yang Dapat Ditoleransi</span>
                  <span className="tabular-nums font-semibold text-foreground">
                    {store.maxDrawdownComfortPct}%
                  </span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={store.maxDrawdownComfortPct}
                  onChange={(e) =>
                    store.setRiskInputs({
                      maxDrawdownComfortPct: Number(e.target.value),
                    })
                  }
                  className="w-full mt-1"
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                Kapasitas risiko mengukur kemampuan finansial objektif menanggung gejolak pasar—berbeda dengan toleransi risiko psikologis. Pilih alokasi sesuai batas yang lebih rendah antara kapasitas dan toleransi.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVESTOR PROFILE */}
      {activeTab === "investor-profile" && (
        <T03MasterDetailShell
          items={filteredProfiles}
          selectedId={selectedPId}
          onSelect={(id) => {
            setIsCreatingP(false);
            setSelectedPId(id);
          }}
          searchQuery={pSearch}
          onSearchChange={setPSearch}
          searchPlaceholder="Cari nama investor, tujuan, atau profil risiko..."
          onNewClick={() => {
            setIsCreatingP(true);
            setSelectedPId(null);
          }}
          newLabel="Tambah Profil Investor"
          emptyTitle="Belum ada profil investor tercatat"
          emptyDesc="Dokumentasikan profil investor untuk tiap tujuan keuangan atau anggota keluarga."
          renderRow={(p) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{p.investorName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {p.primaryGoal} · Horizon {p.horizonYears} thn · Likuiditas {p.liquidityNeed}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {p.riskTier}
              </span>
            </div>
          )}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{p.investorName}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {p.riskTier} · Horizon {p.horizonYears} tahun · Diperbarui {p.updatedAt}
                </p>
              </div>
              <div className="text-xs space-y-2">
                <p>
                  <span className="text-muted-foreground">Tujuan Utama: </span>
                  <span className="font-medium text-foreground">{p.primaryGoal}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">Kebutuhan Likuiditas: </span>
                  <span className="font-medium text-foreground">{p.liquidityNeed}</span>
                </p>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {p.constraints || "Tidak ada batasan khusus."}
                </p>
              </div>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteProfile(p.id);
                    setSelectedPId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Profil
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingP}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!pName.trim()) return;
                const rec: InvestorProfileRecord = {
                  id: uid("invp"),
                  investorName: pName.trim(),
                  primaryGoal: pGoal.trim() || "Pertumbuhan Kekayaan",
                  horizonYears: Math.max(1, Number(pHor) || 5),
                  riskTier: pTier,
                  liquidityNeed: pLiq,
                  constraints: pConst.trim(),
                  updatedAt: todayIso(),
                };
                store.upsertProfile(rec);
                setSelectedPId(rec.id);
                setIsCreatingP(false);
                setPName("");
                setPGoal("");
                setPConst("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Profil Investor Baru</h3>
              <input
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Nama investor / portofolio"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                value={pGoal}
                onChange={(e) => setPGoal(e.target.value)}
                placeholder="Tujuan investasi (mis. Dana Pensiun 2045)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  value={pHor}
                  onChange={(e) => setPHor(e.target.value)}
                  placeholder="Horizon (thn)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <select
                  value={pTier}
                  onChange={(e) =>
                    setPTier(e.target.value as InvestorProfileRecord["riskTier"])
                  }
                  className="px-2.5 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Konservatif">Konservatif</option>
                  <option value="Moderat">Moderat</option>
                  <option value="Seimbang">Seimbang</option>
                  <option value="Agresif">Agresif</option>
                </select>
                <select
                  value={pLiq}
                  onChange={(e) =>
                    setPLiq(e.target.value as InvestorProfileRecord["liquidityNeed"])
                  }
                  className="px-2.5 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Rendah">Likuid Rendah</option>
                  <option value="Sedang">Likuid Sedang</option>
                  <option value="Tinggi">Likuid Tinggi</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={pConst}
                onChange={(e) => setPConst(e.target.value)}
                placeholder="Batasan (mis. khusus efek syariah, pajak, regulasi)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingP(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 3: SUITABILITY REPORT TEMPLATE */}
      {activeTab === "suitability-report-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Katalog Template Siap Pakai
              </h2>
              <p className="text-xs text-muted-foreground">
                Pilih template untuk mengisi draf editor di kanan (tidak otomatis membuat catatan sebelum Anda menyimpannya).
              </p>
              <div className="space-y-2">
                {SUITABILITY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setDocTitle(tpl.label);
                      setDocBody(tpl.body);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-border hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                  >
                    Terapkan: {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h3 className="text-xs font-semibold text-foreground">
                  Dokumen Tersimpan ({store.reports.length})
                </h3>
              </div>
              {store.reports.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground">
                  Belum ada laporan kesesuaian tersimpan.
                </p>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.reports.map((r) => (
                    <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDocTitle(r.title);
                          setDocInvestor(r.investorName);
                          setDocBody(r.body);
                        }}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-foreground truncate">{r.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {r.investorName || "-"} · {r.date}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteReport(r.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus laporan"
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
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!docTitle.trim()) return;
              store.upsertReport({
                id: uid("suit"),
                title: docTitle.trim(),
                investorName: docInvestor.trim() || "Pribadi",
                date: todayIso(),
                body: docBody,
              });
              setNotice("Dokumen kesesuaian investasi tersimpan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Editor Laporan Kesesuaian / IPS
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Judul dokumen"
                required
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                value={docInvestor}
                onChange={(e) => setDocInvestor(e.target.value)}
                placeholder="Nama investor / keluarga"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
            </div>
            <textarea
              rows={14}
              value={docBody}
              onChange={(e) => setDocBody(e.target.value)}
              placeholder="Tulis pernyataan kebijakan investasi atau terapkan template dari panel kiri..."
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-xs leading-relaxed font-mono"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Simpan Dokumen
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: ALLOCATION PLANNER */}
      {activeTab === "allocation-planner" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Total Bobot Target",
                value: `${allocStats.totalTargetPct}%`,
                tone: allocStats.totalTargetPct === 100 ? "positive" : "warning",
              },
              { label: "Basis Modal Rencana", value: fmtIdr(allocStats.capitalBase) },
              { label: "Total Aktual Tercatat", value: fmtIdr(allocStats.totalActual) },
              {
                label: "Estimasi Return Tertimbang",
                value: `${allocStats.weightedReturn}%/thn`,
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <label className="text-xs font-semibold text-foreground block">
                  Total Modal yang Direncanakan (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.plannedCapital || ""}
                  onChange={(e) => store.setPlannedCapital(Number(e.target.value) || 0)}
                  placeholder="Kosongkan untuk pakai total aktual"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <form
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!alClass.trim()) return;
                  store.addAllocation({
                    id: uid("al"),
                    assetClass: alClass.trim(),
                    targetPct: Math.max(0, Number(alTarget) || 0),
                    actualAmount: Math.max(0, Number(alActual) || 0),
                    expectedReturnPct: Number(alReturn) || 0,
                  });
                  setAlClass("");
                  setAlTarget("");
                  setAlActual("");
                }}
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Kelas Aset Alokasi
                </h2>
                <input
                  value={alClass}
                  onChange={(e) => setAlClass(e.target.value)}
                  placeholder="Kelas aset (mis. Saham Indeks, SBN, Emas, RDPU)"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={alTarget}
                    onChange={(e) => setAlTarget(e.target.value)}
                    placeholder="Bobot target (%)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={alReturn}
                    onChange={(e) => setAlReturn(e.target.value)}
                    placeholder="Est. return (%/thn)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  value={alActual}
                  onChange={(e) => setAlActual(e.target.value)}
                  placeholder="Nilai aktual saat ini (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" /> Tambah Kelas Aset
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Rencana Alokasi Modal ({allocStats.rows.length})
                </h2>
              </div>
              {allocStats.rows.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada kelas aset direncanakan. Tambahkan target kelas aset di panel kiri.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {allocStats.rows.map((r) => (
                    <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{r.assetClass}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Target {r.targetPct}% ({fmtIdr(r.targetAmount)}) · Aktual{" "}
                          {fmtIdr(r.actualAmount)} · Est. {r.expectedReturnPct}%/thn
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteAllocation(r.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus alokasi"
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

      {/* TAB 5: ALLOCATION ANALYSIS */}
      {activeTab === "allocation-analysis" && (
        <div className="space-y-5">
          <T01SvgBarChart
            title="Perbandingan Bobot Target per Kelas Aset (%)"
            bars={allocStats.rows.map((r) => ({
              label: r.assetClass.slice(0, 12),
              value: r.targetPct,
              displayValue: `${r.targetPct}%`,
            }))}
            emptyLabel="Belum ada alokasi untuk dianalisis. Susun target di tab Planner."
          />
          {allocStats.rows.length > 0 && (
            <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
              {allocStats.rows.map((r) => (
                <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{r.assetClass}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Target {r.targetPct}% · Aktual {r.actualPct}% · Batas deviasi ±
                      {store.driftThresholdPct}%
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      r.breach
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    Deviasi {r.driftPct >= 0 ? "+" : ""}
                    {r.driftPct}% {r.breach ? "· Perlu Rebalance" : "· Dalam Batas"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: ALLOCATION SETTINGS */}
      {activeTab === "allocation-settings" && (
        <T29ConfigShell
          sections={[
            {
              id: "guardrails",
              label: "Batas Deviasi & Konsentrasi",
              desc: "Ambang rebalancing dan maksimum per aset",
            },
            {
              id: "policy",
              label: "Jadwal Review & Filter",
              desc: "Frekuensi tinjauan berkala & preferensi kepatuhan",
            },
          ]}
          activeSectionId={settingsSection}
          onSelectSection={setSettingsSection}
        >
          {settingsSection === "guardrails" ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Aturan Penjaga Alokasi (Guardrails)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Ambang Batas Deviasi Rebalancing (±%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={store.driftThresholdPct}
                    onChange={(e) =>
                      store.setSettings({
                        driftThresholdPct: Math.max(1, Number(e.target.value) || 5),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Batas Maksimum per Aset Tunggal (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={store.maxSingleAssetPct}
                    onChange={(e) =>
                      store.setSettings({
                        maxSingleAssetPct: Math.min(100, Math.max(5, Number(e.target.value) || 25)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Preferensi Review &amp; Filter Kepatuhan
              </h2>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Frekuensi Tinjauan Portofolio
                </label>
                <select
                  value={store.reviewCadence}
                  onChange={(e) =>
                    store.setSettings({
                      reviewCadence: e.target.value as WealthGrowProfileAllocState["reviewCadence"],
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Bulanan">Bulanan</option>
                  <option value="Kuartalan">Kuartalan</option>
                  <option value="Semesteran">Semesteran</option>
                  <option value="Tahunan">Tahunan</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={store.shariaFilterOnly}
                  onChange={(e) =>
                    store.setSettings({ shariaFilterOnly: e.target.checked })
                  }
                />
                Utamakan instrumen terverifikasi prinsip syariah (Daftar Efek Syariah / Sukuk)
              </label>
            </div>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}
