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

export type WealthBuildCapitalPortfolioTab =
  | "capital-assessment"
  | "advisor-records"
  | "advisor-assessment"
  | "portfolio-dashboard"
  | "portfolio-analysis"
  | "asset-valuation";

interface AdvisorRecord {
  id: string;
  name: string;
  firm: string;
  specialty: "Perencana Keuangan" | "Konsultan Pajak" | "Akuntan" | "Notaris / Legal" | "Bankir / RM";
  feeModel: "Fee-Only" | "Komisi" | "Retainer" | "Per Proyek";
  contact: string;
  engagementDate: string;
  notes: string;
}

interface AdvisorReview {
  id: string;
  advisorName: string;
  period: string;
  objectivity: number; // 1-5
  responsiveness: number; // 1-5
  feeTransparency: number; // 1-5
  quality: number; // 1-5
  summary: string;
}

interface PortfolioHolding {
  id: string;
  name: string;
  assetClass: "Saham / Ekuitas" | "Obligasi / SBN" | "Properti" | "Emas / Komoditas" | "Pasar Uang" | "Aset Digital";
  costBasis: number;
  marketValue: number;
  annualYieldPct: number;
  riskLevel: "Rendah" | "Sedang" | "Tinggi";
}

interface ValuationCase {
  id: string;
  assetName: string;
  method: "Cap Rate / Yield" | "Kelipatan Laba (P/E)" | "Nilai Pasar Wajar";
  annualNetCashflow: number;
  rateOrMultiple: number; // Cap rate % or P/E multiple or market price
  estimatedValue: number;
  date: string;
}

interface WealthBuildCapitalPortfolioState {
  // Human capital calculator inputs
  annualEarning: number;
  yearsToRetirement: number;
  expectedGrowthPct: number;
  discountRatePct: number;
  skillLeverageScore: number; // 1-100

  advisors: AdvisorRecord[];
  advisorReviews: AdvisorReview[];
  holdings: PortfolioHolding[];
  valuations: ValuationCase[];

  setCapitalInputs: (patch: {
    annualEarning?: number;
    yearsToRetirement?: number;
    expectedGrowthPct?: number;
    discountRatePct?: number;
    skillLeverageScore?: number;
  }) => void;
  upsertAdvisor: (item: AdvisorRecord) => void;
  deleteAdvisor: (id: string) => void;
  addAdvisorReview: (item: AdvisorReview) => void;
  deleteAdvisorReview: (id: string) => void;
  addHolding: (item: PortfolioHolding) => void;
  deleteHolding: (id: string) => void;
  addValuation: (item: ValuationCase) => void;
  deleteValuation: (id: string) => void;
}

const useWealthBuildCapitalPortfolioStore = create<WealthBuildCapitalPortfolioState>()(
  persist(
    (set) => ({
      annualEarning: 0,
      yearsToRetirement: 20,
      expectedGrowthPct: 5,
      discountRatePct: 7,
      skillLeverageScore: 0,
      advisors: [],
      advisorReviews: [],
      holdings: [],
      valuations: [],

      setCapitalInputs: (patch) => set((s) => ({ ...s, ...patch })),
      upsertAdvisor: (item) =>
        set((s) => ({
          advisors: s.advisors.some((x) => x.id === item.id)
            ? s.advisors.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.advisors],
        })),
      deleteAdvisor: (id) =>
        set((s) => ({ advisors: s.advisors.filter((x) => x.id !== id) })),
      addAdvisorReview: (item) =>
        set((s) => ({ advisorReviews: [item, ...s.advisorReviews] })),
      deleteAdvisorReview: (id) =>
        set((s) => ({
          advisorReviews: s.advisorReviews.filter((x) => x.id !== id),
        })),
      addHolding: (item) => set((s) => ({ holdings: [item, ...s.holdings] })),
      deleteHolding: (id) =>
        set((s) => ({ holdings: s.holdings.filter((x) => x.id !== id) })),
      addValuation: (item) =>
        set((s) => ({ valuations: [item, ...s.valuations] })),
      deleteValuation: (id) =>
        set((s) => ({ valuations: s.valuations.filter((x) => x.id !== id) })),
    }),
    {
      name: "wealth_build_capital_portfolio_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_HEADINGS: Record<
  WealthBuildCapitalPortfolioTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "capital-assessment": {
    title: "Capital Assessment",
    subtitle:
      "Hitung nilai kini modal manusia (present value of future earning capacity) berdasarkan karier, pertumbuhan, dan horizon pensiun.",
    templateCode: "T01 Human Capital Valuation",
  },
  "advisor-records": {
    title: "Advisor Records",
    subtitle:
      "Arsip direktori penasihat keuangan, akuntan, konsultan pajak, notaris, serta struktur kompensasi mereka.",
    templateCode: "T03 Advisor Master-Detail",
  },
  "advisor-assessment": {
    title: "Advisor Assessment",
    subtitle:
      "Evaluasi kinerja penasihat secara berkala pada aspek objektivitas, responsivitas, transparansi biaya, dan kualitas saran.",
    templateCode: "T01 Scorecard Analytics",
  },
  "portfolio-dashboard": {
    title: "Portfolio Dashboard",
    subtitle:
      "Ringkasan posisi kepemilikan multi-aset, nilai pasar, biaya perolehan, dan keuntungan/kerugian belum terealisasi.",
    templateCode: "T01 Multi-Asset Dashboard",
  },
  "portfolio-analysis": {
    title: "Portfolio Analysis",
    subtitle:
      "Analisis konsentrasi kelas aset, bobot risiko, dan estimasi arus kas imbal hasil tahunan portofolio Anda.",
    templateCode: "T01 Concentration & Risk Analytics",
  },
  "asset-valuation": {
    title: "Asset Valuation",
    subtitle:
      "Kalkulator valuasi aset properti, saham, atau bisnis menggunakan metode Cap Rate, kelipatan laba, dan nilai pasar wajar.",
    templateCode: "T01 Asset Valuation Tool",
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

export interface WealthBuildCapitalPortfolioAppProps {
  activeTab: WealthBuildCapitalPortfolioTab;
  onChangeTab: (tab: WealthBuildCapitalPortfolioTab) => void;
  onBackToHub: () => void;
}

export function WealthBuildCapitalPortfolioApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthBuildCapitalPortfolioAppProps) {
  const store = useWealthBuildCapitalPortfolioStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Advisor records state
  const [advSearch, setAdvSearch] = useState("");
  const [selectedAdvId, setSelectedAdvId] = useState<string | null>(null);
  const [isCreatingAdv, setIsCreatingAdv] = useState(false);
  const [aName, setAName] = useState("");
  const [aFirm, setAFirm] = useState("");
  const [aSpec, setASpec] = useState<AdvisorRecord["specialty"]>("Perencana Keuangan");
  const [aFee, setAFee] = useState<AdvisorRecord["feeModel"]>("Fee-Only");
  const [aContact, setAContact] = useState("");
  const [aDate, setADate] = useState(todayIso());
  const [aNotes, setANotes] = useState("");

  // Advisor review form
  const [rvAdv, setRvAdv] = useState("");
  const [rvPeriod, setRvPeriod] = useState(todayIso().slice(0, 7));
  const [rvObj, setRvObj] = useState(4);
  const [rvResp, setRvResp] = useState(4);
  const [rvFee, setRvFee] = useState(4);
  const [rvQual, setRvQual] = useState(4);
  const [rvSum, setRvSum] = useState("");

  // Holding form
  const [hName, setHName] = useState("");
  const [hClass, setHClass] = useState<PortfolioHolding["assetClass"]>("Saham / Ekuitas");
  const [hCost, setHCost] = useState("");
  const [hVal, setHVal] = useState("");
  const [hYield, setHYield] = useState("");
  const [hRisk, setHRisk] = useState<PortfolioHolding["riskLevel"]>("Sedang");

  // Valuation form
  const [vName, setVName] = useState("");
  const [vMethod, setVMethod] = useState<ValuationCase["method"]>("Cap Rate / Yield");
  const [vCash, setVCash] = useState("");
  const [vFactor, setVFactor] = useState("6");

  const shellSections = useMemo(
    () => [
      {
        id: "capital-assessment",
        label: "Human Capital",
        active: activeTab === "capital-assessment",
        onSelect: () => onChangeTab("capital-assessment"),
      },
      {
        id: "advisor-records",
        label: `Advisors (${store.advisors.length})`,
        active: activeTab === "advisor-records",
        onSelect: () => onChangeTab("advisor-records"),
      },
      {
        id: "advisor-assessment",
        label: `Reviews (${store.advisorReviews.length})`,
        active: activeTab === "advisor-assessment",
        onSelect: () => onChangeTab("advisor-assessment"),
      },
      {
        id: "portfolio-dashboard",
        label: `Portfolio (${store.holdings.length})`,
        active: activeTab === "portfolio-dashboard",
        onSelect: () => onChangeTab("portfolio-dashboard"),
      },
      {
        id: "portfolio-analysis",
        label: "Analysis",
        active: activeTab === "portfolio-analysis",
        onSelect: () => onChangeTab("portfolio-analysis"),
      },
      {
        id: "asset-valuation",
        label: `Valuation (${store.valuations.length})`,
        active: activeTab === "asset-valuation",
        onSelect: () => onChangeTab("asset-valuation"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.advisors.length,
      store.advisorReviews.length,
      store.holdings.length,
      store.valuations.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "capital-assessment", label: "Human Capital" },
      { id: "advisor-records", label: "Advisors", count: store.advisors.length },
      { id: "advisor-assessment", label: "Advisor Score", count: store.advisorReviews.length },
      { id: "portfolio-dashboard", label: "Portfolio", count: store.holdings.length },
      { id: "portfolio-analysis", label: "Analysis" },
      { id: "asset-valuation", label: "Valuation", count: store.valuations.length },
    ],
    [
      store.advisors.length,
      store.advisorReviews.length,
      store.holdings.length,
      store.valuations.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      humanCapital: {
        annualEarning: store.annualEarning,
        yearsToRetirement: store.yearsToRetirement,
        expectedGrowthPct: store.expectedGrowthPct,
        discountRatePct: store.discountRatePct,
        skillLeverageScore: store.skillLeverageScore,
      },
      advisors: store.advisors,
      advisorReviews: store.advisorReviews,
      holdings: store.holdings,
      valuations: store.valuations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-build-capital-portfolio-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Human Capital PV calculation
  const capitalCalc = useMemo(() => {
    const g = store.expectedGrowthPct / 100;
    const r = store.discountRatePct / 100;
    const yrs = Math.max(1, Math.min(50, store.yearsToRetirement));
    let pv = 0;
    let nominalSum = 0;
    for (let t = 1; t <= yrs; t++) {
      const cf = store.annualEarning * Math.pow(1 + g, t - 1);
      nominalSum += cf;
      pv += cf / Math.pow(1 + r, t);
    }
    return {
      pv: Math.round(pv),
      nominalSum: Math.round(nominalSum),
    };
  }, [
    store.annualEarning,
    store.yearsToRetirement,
    store.expectedGrowthPct,
    store.discountRatePct,
  ]);

  const filteredAdvisors = useMemo(() => {
    const q = advSearch.trim().toLowerCase();
    return store.advisors.filter((a) => {
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.firm.toLowerCase().includes(q) ||
        a.specialty.toLowerCase().includes(q)
      );
    });
  }, [store.advisors, advSearch]);

  const portfolioStats = useMemo(() => {
    const totalMarket = store.holdings.reduce((s, h) => s + h.marketValue, 0);
    const totalCost = store.holdings.reduce((s, h) => s + h.costBasis, 0);
    const unrealized = totalMarket - totalCost;
    const gainPct =
      totalCost > 0 ? Math.round((unrealized / totalCost) * 1000) / 10 : 0;
    const estAnnualYield = Math.round(
      store.holdings.reduce((s, h) => s + (h.marketValue * h.annualYieldPct) / 100, 0)
    );
    const classes: PortfolioHolding["assetClass"][] = [
      "Saham / Ekuitas",
      "Obligasi / SBN",
      "Properti",
      "Emas / Komoditas",
      "Pasar Uang",
      "Aset Digital",
    ];
    const classBars = classes
      .map((cls) => {
        const val = store.holdings
          .filter((h) => h.assetClass === cls)
          .reduce((s, h) => s + h.marketValue, 0);
        return {
          label: cls.split(" ")[0],
          fullLabel: cls,
          value: val,
          pct: totalMarket > 0 ? Math.round((val / totalMarket) * 100) : 0,
          displayValue: fmtIdr(val),
        };
      })
      .filter((b) => b.value > 0);
    const maxWeightPct = classBars.reduce((m, b) => Math.max(m, b.pct), 0);
    const highRiskPct =
      totalMarket > 0
        ? Math.round(
            (store.holdings
              .filter((h) => h.riskLevel === "Tinggi")
              .reduce((s, h) => s + h.marketValue, 0) /
              totalMarket) *
              100
          )
        : 0;
    return {
      totalMarket,
      totalCost,
      unrealized,
      gainPct,
      estAnnualYield,
      classBars,
      maxWeightPct,
      highRiskPct,
    };
  }, [store.holdings]);

  const previewValuation = useMemo(() => {
    const cf = Math.max(0, Number(vCash) || 0);
    const f = Math.max(0, Number(vFactor) || 0);
    if (vMethod === "Cap Rate / Yield") {
      return f > 0 ? Math.round(cf / (f / 100)) : 0;
    }
    if (vMethod === "Kelipatan Laba (P/E)") {
      return Math.round(cf * f);
    }
    return Math.round(f);
  }, [vMethod, vCash, vFactor]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthBuildCapitalPortfolioTab)}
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
            title="Ekspor JSON Build Capital & Portfolio"
            aria-label="Ekspor JSON Build Capital & Portfolio"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Build Capital & Portfolio"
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

      {/* TAB 1: CAPITAL ASSESSMENT */}
      {activeTab === "capital-assessment" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Nilai Kini Modal Manusia (PV)",
                value: fmtIdr(capitalCalc.pv),
                tone: "positive",
              },
              {
                label: "Akumulasi Nominal Karier",
                value: fmtIdr(capitalCalc.nominalSum),
                sublabel: `Selama ${store.yearsToRetirement} tahun produktif`,
              },
              {
                label: "Pendapatan Tahunan Dasar",
                value: fmtIdr(store.annualEarning),
              },
              {
                label: "Skor Daya Ungkit Keahlian",
                value: `${store.skillLeverageScore}/100`,
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 rounded-2xl border border-border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Valuasi Modal Manusia
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-muted-foreground">
                    Penghasilan Bersih Tahunan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={store.annualEarning || ""}
                    onChange={(e) =>
                      store.setCapitalInputs({
                        annualEarning: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground">
                    Sisa Tahun Produktif
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={store.yearsToRetirement}
                    onChange={(e) =>
                      store.setCapitalInputs({
                        yearsToRetirement: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground">
                    Pertumbuhan Karier / Tahun (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={store.expectedGrowthPct}
                    onChange={(e) =>
                      store.setCapitalInputs({
                        expectedGrowthPct: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground">
                    Tingkat Diskonto / Risiko (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={store.discountRatePct}
                    onChange={(e) =>
                      store.setCapitalInputs({
                        discountRatePct: Math.max(0.1, Number(e.target.value) || 7),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground flex justify-between">
                  <span>Skor Kesiapan &amp; Portabilitas Keahlian</span>
                  <span className="tabular-nums font-medium">{store.skillLeverageScore}/100</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={store.skillLeverageScore}
                  onChange={(e) =>
                    store.setCapitalInputs({ skillLeverageScore: Number(e.target.value) })
                  }
                  className="w-full mt-1"
                />
              </div>
            </div>
            <div className="lg:col-span-6 rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Interpretasi Modal Manusia vs Modal Finansial
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pada fase awal akumulasi kekayaan, modal manusia sering kali merupakan aset terbesar Anda. Semakin besar nilai kini (PV) modal manusia dibandingkan portofolio finansial saat ini, semakin penting proteksi jiwa/kesehatan (Surety) dan investasi peningkatan keahlian.
              </p>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Modal Manusia (PV)</span>
                  <span className="font-semibold tabular-nums">{fmtIdr(capitalCalc.pv)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Portofolio Finansial Tercatat</span>
                  <span className="font-semibold tabular-nums">
                    {fmtIdr(portfolioStats.totalMarket)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border/60 pt-1.5">
                  <span className="font-medium text-foreground">Total Kekayaan Ekonomi</span>
                  <span className="font-bold tabular-nums">
                    {fmtIdr(capitalCalc.pv + portfolioStats.totalMarket)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ADVISOR RECORDS */}
      {activeTab === "advisor-records" && (
        <T03MasterDetailShell
          items={filteredAdvisors}
          selectedId={selectedAdvId}
          onSelect={(id) => {
            setIsCreatingAdv(false);
            setSelectedAdvId(id);
          }}
          searchQuery={advSearch}
          onSearchChange={setAdvSearch}
          searchPlaceholder="Cari nama penasihat, firma, atau spesialisasi..."
          onNewClick={() => {
            setIsCreatingAdv(true);
            setSelectedAdvId(null);
          }}
          newLabel="Tambah Penasihat"
          emptyTitle="Belum ada penasihat tercatat"
          emptyDesc="Simpan arsip konsultan pajak, akuntan, perencana keuangan, atau notaris keluarga beserta model biayanya."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{a.name}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {a.specialty} · {a.firm} · {a.feeModel}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                Sejak {a.engagementDate}
              </span>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{a.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {a.specialty} · {a.firm} · Model biaya {a.feeModel}
                </p>
              </div>
              <p className="text-xs text-foreground">Kontak: {a.contact || "-"}</p>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                {a.notes || "Tidak ada catatan lingkup kerja."}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteAdvisor(a.id);
                    setSelectedAdvId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Penasihat
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingAdv}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!aName.trim()) return;
                const rec: AdvisorRecord = {
                  id: uid("adv"),
                  name: aName.trim(),
                  firm: aFirm.trim() || "Independen",
                  specialty: aSpec,
                  feeModel: aFee,
                  contact: aContact.trim(),
                  engagementDate: aDate,
                  notes: aNotes.trim(),
                };
                store.upsertAdvisor(rec);
                setSelectedAdvId(rec.id);
                setIsCreatingAdv(false);
                setAName("");
                setAFirm("");
                setAContact("");
                setANotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Penasihat Profesional Baru</h3>
              <input
                value={aName}
                onChange={(e) => setAName(e.target.value)}
                placeholder="Nama lengkap penasihat"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={aFirm}
                  onChange={(e) => setAFirm(e.target.value)}
                  placeholder="Firma / Kantor"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={aSpec}
                  onChange={(e) => setASpec(e.target.value as AdvisorRecord["specialty"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Perencana Keuangan">Perencana Keuangan</option>
                  <option value="Konsultan Pajak">Konsultan Pajak</option>
                  <option value="Akuntan">Akuntan</option>
                  <option value="Notaris / Legal">Notaris / Legal</option>
                  <option value="Bankir / RM">Bankir / RM</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={aFee}
                  onChange={(e) => setAFee(e.target.value as AdvisorRecord["feeModel"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Fee-Only">Fee-Only</option>
                  <option value="Komisi">Komisi</option>
                  <option value="Retainer">Retainer</option>
                  <option value="Per Proyek">Per Proyek</option>
                </select>
                <input
                  type="date"
                  value={aDate}
                  onChange={(e) => setADate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                value={aContact}
                onChange={(e) => setAContact(e.target.value)}
                placeholder="Email / nomor telepon"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <textarea
                rows={2}
                value={aNotes}
                onChange={(e) => setANotes(e.target.value)}
                placeholder="Lingkup mandat dan catatan lisensi"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingAdv(false)}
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

      {/* TAB 3: ADVISOR ASSESSMENT */}
      {activeTab === "advisor-assessment" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rvAdv.trim()) return;
              store.addAdvisorReview({
                id: uid("rv"),
                advisorName: rvAdv.trim(),
                period: rvPeriod,
                objectivity: rvObj,
                responsiveness: rvResp,
                feeTransparency: rvFee,
                quality: rvQual,
                summary: rvSum.trim(),
              });
              setRvAdv("");
              setRvSum("");
              setNotice("Evaluasi kinerja penasihat tersimpan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Formulir Evaluasi Penasihat
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={rvAdv}
                onChange={(e) => setRvAdv(e.target.value)}
                placeholder="Nama penasihat"
                required
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                type="month"
                value={rvPeriod}
                onChange={(e) => setRvPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            </div>
            {(
              [
                ["Objektivitas (Bebas Konflik)", rvObj, setRvObj],
                ["Responsivitas & Komunikasi", rvResp, setRvResp],
                ["Transparansi Biaya", rvFee, setRvFee],
                ["Kualitas Rekomendasi", rvQual, setRvQual],
              ] as const
            ).map(([label, val, setter]) => (
              <div key={label} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{label}</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={val}
                  onChange={(e) =>
                    setter(Math.min(5, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className="w-16 px-2 py-1 rounded-lg border border-border bg-background text-xs text-center tabular-nums"
                />
              </div>
            ))}
            <textarea
              rows={2}
              value={rvSum}
              onChange={(e) => setRvSum(e.target.value)}
              placeholder="Ringkasan tindak lanjut atau catatan review"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Simpan Evaluasi
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <T01SvgBarChart
              title="Skor Rata-Rata Evaluasi Penasihat (Skala 1–5)"
              bars={store.advisorReviews.map((r) => {
                const avg =
                  Math.round(
                    ((r.objectivity + r.responsiveness + r.feeTransparency + r.quality) / 4) *
                      10
                  ) / 10;
                return {
                  label: r.advisorName.slice(0, 12),
                  value: avg,
                  displayValue: `${avg}/5`,
                };
              })}
              emptyLabel="Belum ada evaluasi penasihat. Tambahkan penilaian di panel kiri."
            />
            {store.advisorReviews.length > 0 && (
              <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                {store.advisorReviews.map((r) => {
                  const avg = (
                    (r.objectivity + r.responsiveness + r.feeTransparency + r.quality) /
                    4
                  ).toFixed(1);
                  return (
                    <div key={r.id} className="px-4 py-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{r.advisorName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {r.period} · Skor {avg}/5 (Obj {r.objectivity} · Resp {r.responsiveness} · Fee {r.feeTransparency} · Qual {r.quality})
                        </p>
                        {r.summary && (
                          <p className="text-xs text-muted-foreground mt-1">{r.summary}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteAdvisorReview(r.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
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

      {/* TAB 4: PORTFOLIO DASHBOARD */}
      {activeTab === "portfolio-dashboard" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Nilai Pasar", value: fmtIdr(portfolioStats.totalMarket) },
              { label: "Total Modal / Cost Basis", value: fmtIdr(portfolioStats.totalCost) },
              {
                label: "Unrealized P&L",
                value: fmtIdr(portfolioStats.unrealized),
                sublabel: `${portfolioStats.gainPct >= 0 ? "+" : ""}${portfolioStats.gainPct}%`,
                tone: portfolioStats.unrealized >= 0 ? "positive" : "danger",
              },
              {
                label: "Estimasi Yield Tahunan",
                value: fmtIdr(portfolioStats.estAnnualYield),
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!hName.trim()) return;
                store.addHolding({
                  id: uid("hold"),
                  name: hName.trim(),
                  assetClass: hClass,
                  costBasis: Math.max(0, Number(hCost) || 0),
                  marketValue: Math.max(0, Number(hVal) || 0),
                  annualYieldPct: Math.max(0, Number(hYield) || 0),
                  riskLevel: hRisk,
                });
                setHName("");
                setHCost("");
                setHVal("");
                setHYield("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Kepemilikan Aset</h2>
              <input
                value={hName}
                onChange={(e) => setHName(e.target.value)}
                placeholder="Nama aset / instrumen"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={hClass}
                  onChange={(e) =>
                    setHClass(e.target.value as PortfolioHolding["assetClass"])
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Saham / Ekuitas">Saham / Ekuitas</option>
                  <option value="Obligasi / SBN">Obligasi / SBN</option>
                  <option value="Properti">Properti</option>
                  <option value="Emas / Komoditas">Emas / Komoditas</option>
                  <option value="Pasar Uang">Pasar Uang</option>
                  <option value="Aset Digital">Aset Digital</option>
                </select>
                <select
                  value={hRisk}
                  onChange={(e) =>
                    setHRisk(e.target.value as PortfolioHolding["riskLevel"])
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Rendah">Risiko Rendah</option>
                  <option value="Sedang">Risiko Sedang</option>
                  <option value="Tinggi">Risiko Tinggi</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={hCost}
                  onChange={(e) => setHCost(e.target.value)}
                  placeholder="Modal beli (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={hVal}
                  onChange={(e) => setHVal(e.target.value)}
                  placeholder="Nilai saat ini (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                type="number"
                min={0}
                step="0.1"
                value={hYield}
                onChange={(e) => setHYield(e.target.value)}
                placeholder="Estimasi dividen/kupon/sewa (%/thn)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Tambah Posisi
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              <T01SvgBarChart
                title="Distribusi Nilai Pasar per Kelas Aset"
                bars={portfolioStats.classBars}
                emptyLabel="Belum ada posisi aset dicatat. Tambahkan kepemilikan aset di panel kiri."
              />
              {store.holdings.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.holdings.map((h) => {
                    const pl = h.marketValue - h.costBasis;
                    return (
                      <div key={h.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{h.name}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {h.assetClass} · Risiko {h.riskLevel} · Yield {h.annualYieldPct}%/thn
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right tabular-nums">
                            <p className="text-sm font-semibold text-foreground">
                              {fmtIdr(h.marketValue)}
                            </p>
                            <p
                              className={`text-[11px] ${
                                pl >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-destructive"
                              }`}
                            >
                              {pl >= 0 ? "+" : ""}
                              {fmtIdr(pl)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => store.deleteHolding(h.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus aset"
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
          </div>
        </div>
      )}

      {/* TAB 5: PORTFOLIO ANALYSIS */}
      {activeTab === "portfolio-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Jumlah Posisi", value: String(store.holdings.length) },
              {
                label: "Konsentrasi Kelas Terbesar",
                value: `${portfolioStats.maxWeightPct}%`,
                tone: portfolioStats.maxWeightPct > 60 ? "warning" : "default",
              },
              {
                label: "Eksposur Risiko Tinggi",
                value: `${portfolioStats.highRiskPct}%`,
              },
              {
                label: "Imbal Hasil Yield Portofolio",
                value:
                  portfolioStats.totalMarket > 0
                    ? `${(
                        (portfolioStats.estAnnualYield / portfolioStats.totalMarket) *
                        100
                      ).toFixed(2)}%`
                    : "0%",
              },
            ]}
          />
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Rincian Bobot per Kelas Aset
            </h2>
            {portfolioStats.classBars.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                Belum ada data portofolio untuk dianalisis. Tambahkan kepemilikan di tab Portfolio.
              </p>
            ) : (
              <div className="divide-y divide-border/70">
                {portfolioStats.classBars.map((b) => (
                  <div key={b.fullLabel} className="py-3 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-foreground">{b.fullLabel}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {fmtIdr(b.value)} ({b.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${b.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: ASSET VALUATION */}
      {activeTab === "asset-valuation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!vName.trim()) return;
              store.addValuation({
                id: uid("val"),
                assetName: vName.trim(),
                method: vMethod,
                annualNetCashflow: Math.max(0, Number(vCash) || 0),
                rateOrMultiple: Math.max(0, Number(vFactor) || 0),
                estimatedValue: previewValuation,
                date: todayIso(),
              });
              setVName("");
              setVCash("");
              setNotice("Hasil valuasi aset disimpan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">Kalkulator Valuasi Aset</h2>
            <input
              value={vName}
              onChange={(e) => setVName(e.target.value)}
              placeholder="Nama properti / saham / bisnis"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <select
              value={vMethod}
              onChange={(e) => setVMethod(e.target.value as ValuationCase["method"])}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            >
              <option value="Cap Rate / Yield">Cap Rate / Yield (Properti Sewa)</option>
              <option value="Kelipatan Laba (P/E)">Kelipatan Laba (Saham / Bisnis)</option>
              <option value="Nilai Pasar Wajar">Nilai Pasar Wajar Langsung</option>
            </select>
            {vMethod !== "Nilai Pasar Wajar" && (
              <input
                type="number"
                min={0}
                value={vCash}
                onChange={(e) => setVCash(e.target.value)}
                placeholder="Arus kas / laba bersih tahunan (Rp)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            )}
            <input
              type="number"
              min={0}
              step="0.1"
              value={vFactor}
              onChange={(e) => setVFactor(e.target.value)}
              placeholder={
                vMethod === "Cap Rate / Yield"
                  ? "Target Cap Rate (%)"
                  : vMethod === "Kelipatan Laba (P/E)"
                    ? "Kelipatan P/E (×)"
                    : "Estimasi harga pasar wajar (Rp)"
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
            />
            <div className="rounded-xl border border-border/80 bg-muted/25 p-3 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Estimasi Nilai Wajar</span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {fmtIdr(previewValuation)}
              </span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Simpan Valuasi
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Riwayat Valuasi Aset ({store.valuations.length})
              </h2>
            </div>
            {store.valuations.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada hasil valuasi disimpan. Gunakan kalkulator di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.valuations.map((v) => (
                  <div key={v.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{v.assetName}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {v.method} · {v.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-foreground tabular-nums">
                        {fmtIdr(v.estimatedValue)}
                      </span>
                      <button
                        type="button"
                        onClick={() => store.deleteValuation(v.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus valuasi"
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
    </div>
  );
}
