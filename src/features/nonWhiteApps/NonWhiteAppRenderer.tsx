import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/app/app-shell";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { ShellSections } from "@/app/shell-sections";

// Syariah imports
import {
  StandaloneAkadApp,
  AKAD_DATA,
  resolveAkadId,
} from "@/features/syariah/components/AkadStandaloneViews";
import {
  StandaloneProhibitedApp,
  PROHIBITED_DATA,
  resolveProhibitedId,
} from "@/features/syariah/components/ProhibitedStandaloneViews";
import { StandaloneZakatApp } from "@/features/zakat/components/ZakatStandaloneViews";

// Value Treated & Finance imports
import { StandaloneTaxApp } from "@/features/tax/components/TaxStandaloneViews";
import { StandaloneInvestmentApp } from "@/features/investment/components/InvestmentStandaloneViews";
import ValuationApp from "@/features/valuation/App";
import { CommodityDashboard } from "@/routes/commodity-dashboard";
import IncotermsApp from "@/features/incoterms/App";
import WaterApp from "@/features/water/App";

// Matrices imports
import { AssetMatrix } from "@/features/matriks/asset-matrix";
import { EarningMatrix } from "@/features/matriks/earning-matrix";
import { LiabilityMatrix } from "@/features/matriks/liability-matrix";
import { ExpenseMatrix } from "@/features/matriks/expense-matrix";
import { FinancialHealthMatrix } from "@/features/matriks/financial-health-matrix";
import { SWOTMatrix } from "@/features/matriks/swot-matrix";
import { TOWSMatrix } from "@/features/matriks/tows-matrix";
import { FrameworkView } from "@/features/matriks/framework-view";

// Spectrum stages imports
import { GrowView } from "@/features/finance/views/GrowView";
import { FlowView } from "@/features/finance/views/FlowView";
import { BuildView } from "@/features/finance/views/BuildView";
import { LegacyView } from "@/features/finance/views/LegacyView";
import { SuretyView } from "@/features/finance/views/SuretyView";

// Society imports
import { DevelopmentView } from "@/features/society/stages/DevelopmentView";
import { ImprovementView } from "@/features/society/stages/ImprovementView";
import { RelianceView } from "@/features/society/stages/RelianceView";
import { SufficientView } from "@/features/society/stages/SufficientView";
import { InteractView } from "@/features/society/mutual/InteractView";
import { InterdependenceView } from "@/features/society/mutual/InterdependenceView";
import { InterestView } from "@/features/society/mutual/InterestView";
import { IntersectView } from "@/features/society/mutual/IntersectView";
import { InsiderView } from "@/features/society/overview/InsiderView";
import { OutwardView } from "@/features/society/overview/OutwardView";

// Domain feature views imports
import { CodeView } from "@/features/creative-workspace/views/CodeView";
import { ContactsView } from "@/features/social-networks/views/ContactsView";
import { CoursesView } from "@/features/knowledge-learning/views/CoursesView";
import { DesignWorkspaceApp } from "@/features/design-workspace/DesignWorkspaceApp";
import { ExamsView } from "@/features/knowledge-learning/views/ExamsView";
import { FlashcardsView } from "@/features/knowledge-learning/views/FlashcardsView";
import { InteractiveGamesApp } from "@/features/interactive-games/InteractiveGamesApp";
import { HealthView } from "@/features/personal-life/views/HealthView";
import { CreativeIdeasApp } from "@/features/creative-ideas/CreativeIdeasApp";
import { JournalView } from "@/features/personal-life/views/JournalView";
import { KalkulatorUmumView } from "@/features/personal-life/views/KalkulatorUmumView";
import { LanguagesView } from "@/features/knowledge-learning/views/LanguagesView";
import { FilmLibraryApp } from "@/features/film-library/FilmLibraryApp";
import { MusicLibraryApp } from "@/features/music-library/MusicLibraryApp";
import { PasswordsView } from "@/features/personal-life/views/PasswordsView";
import { PhotoGalleryApp } from "@/features/photo-gallery/PhotoGalleryApp";
import { PodcastLibraryApp } from "@/features/podcast-library/PodcastLibraryApp";
import { ReadingListView } from "@/features/knowledge-learning/views/ReadingListView";
import { RecipesView } from "@/features/home-leisure/views/RecipesView";
import { ShoppingListView } from "@/features/home-leisure/views/ShoppingListView";
import { TripsView } from "@/features/home-leisure/views/TripsView";
import { WorkoutsView } from "@/features/personal-life/views/WorkoutsView";
import { WritingWorkspaceApp } from "@/features/writing-workspace/WritingWorkspaceApp";

// Lainnya workspace
import { LainnyaWorkspace } from "@/features/standalone/LainnyaWorkspace";
import { HalamanKlien } from "@/features/klien/HalamanKlien";
import { HalamanCatatan } from "@/features/klien/HalamanCatatan";

function getSearchParam(searchStr: string | undefined, key: string): string | undefined {
  if (!searchStr) return undefined;
  try {
    const raw = searchStr.startsWith("?") ? searchStr.slice(1) : searchStr;
    const val = new URLSearchParams(raw).get(key);
    return val ?? undefined;
  } catch {
    return undefined;
  }
}

function SafeRedirect({ to }: { to: string }) {
  const navigate = useNavigate();
  const redirectedRef = useRef<string | null>(null);

  useEffect(() => {
    if (redirectedRef.current === to) return;
    redirectedRef.current = to;
    navigate({ to: to as any, replace: true });
  }, [navigate, to]);

  return null;
}

// 1. Sharia Views
export function ShariaIndicesView() {
  return <SafeRedirect to="/100-komoditas" />;
}

export function ShariaDashboardView() {
  return <SafeRedirect to="/100-komoditas" />;
}

export function ShariaAkadView({ appOverride }: { appOverride?: string } = {}) {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const rawApp = appOverride ?? getSearchParam(searchStr, "app");
  const akadId = resolveAkadId(rawApp);
  const navigate = useNavigate();

  if (!akadId) {
    return <SafeRedirect to="/islamic-principles-and-sharia-values" />;
  }

  const info = AKAD_DATA[akadId];

  return (
    <AppShell title={info.title} subtitle={info.tagline}>
      <div className="w-full">
        <StandaloneAkadApp
          akadId={akadId}
          onSelectAkad={(newAkad) => {
            navigate({
              to: "/syariah/akad",
              search: { app: newAkad },
            } as any);
          }}
        />
      </div>
    </AppShell>
  );
}

export function ShariaTerlarangView({ appOverride }: { appOverride?: string } = {}) {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const rawApp = appOverride ?? getSearchParam(searchStr, "app");
  const prohibitedId = resolveProhibitedId(rawApp);
  const navigate = useNavigate();

  if (!prohibitedId) {
    return <SafeRedirect to="/islamic-principles-and-sharia-values" />;
  }

  const info = PROHIBITED_DATA[prohibitedId];

  return (
    <AppShell title={info.title} subtitle={info.tagline}>
      <div className="w-full">
        <StandaloneProhibitedApp
          prohibitedId={prohibitedId}
          onSelectProhibited={(newItem) => {
            navigate({
              to: "/syariah/terlarang",
              search: { app: newItem },
            } as any);
          }}
        />
      </div>
    </AppShell>
  );
}

export function ZakatAppView() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const zakatParam = (getSearchParam(searchStr, "app") || "penghasilan") as any;
  const navigate = useNavigate();

  return (
    <AppShell title="Zakat, Infaq & Sedekah" subtitle="Kalkulator zakat penghasilan, zakat maal, dan zakat fitrah sesuai nishab">
      <div className="w-full">
        <StandaloneZakatApp
          zakatId={zakatParam}
          onNavigateZakat={(newId) => {
            navigate({
              to: "/zakat",
              search: { app: newId },
            } as any);
          }}
        />
      </div>
    </AppShell>
  );
}

// 2. Tax & Investment Views
export function TaxAppView() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const taxParam = (getSearchParam(searchStr, "app") || "pph21") as any;
  const navigate = useNavigate();

  return (
    <AppShell title="Kalkulator & Manajemen Pajak" subtitle="PPh 21 TER, Saham-Dividen, Properti BPHTB, dan PPN">
      <div className="w-full">
        <StandaloneTaxApp
          appId={taxParam}
          onNavigateApp={(newId) => {
            navigate({
              to: "/pajak",
              search: { app: newId },
            } as any);
          }}
        />
      </div>
    </AppShell>
  );
}

export function InvestmentAppView() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });
  const invParam = (getSearchParam(searchStr, "app") || "bunga-majemuk") as any;
  const navigate = useNavigate();

  return (
    <AppShell title="Analisis & Kalkulator Investasi" subtitle="Simulasi bunga majemuk, CAGR, ROI, dan proyeksi kekayaan">
      <div className="w-full">
        <StandaloneInvestmentApp
          appId={invParam}
          onNavigateApp={(newId) => {
            navigate({
              to: "/investasi",
              search: { app: newId },
            } as any);
          }}
        />
      </div>
    </AppShell>
  );
}

// 3. Valuation & Commodity Views
export function ValuationView() {
  return (
    <AppShell title="Valuasi MAPPI" subtitle="Penilaian & Analisis Standar Properti dan Bisnis">
      <div className="w-full">
        <ValuationApp />
      </div>
    </AppShell>
  );
}

export function CommodityView() {
  return <CommodityDashboard />;
}

export function IncotermsView() {
  return (
    <AppShell title="Panduan Incoterms 2020" subtitle="Standar aturan perdagangan internasional ICC">
      <div className="w-full">
        <IncotermsApp />
      </div>
    </AppShell>
  );
}

export function WaterView() {
  return (
    <AppShell title="Water Tracker" subtitle="Pencatatan hidrasi harian dan kesehatan tubuh">
      <div className="w-full">
        <WaterApp />
      </div>
    </AppShell>
  );
}

// 4. Matrix Views
export function MatrixAssetView() {
  return (
    <AppShell title="Kuadran Aset" subtitle="Pemetaan aset likuid, investasi, properti, dan bisnis">
      <div className="w-full">
        <AssetMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixEarningView() {
  return (
    <AppShell title="Kuadran Pendapatan" subtitle="Analisis sumber pemasukan aktif, portofolio, dan pasif">
      <div className="w-full">
        <EarningMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixLiabilityView() {
  return (
    <AppShell title="Kuadran Liabilitas" subtitle="Struktur utang jangka pendek, jangka panjang, dan beban cicilan">
      <div className="w-full">
        <LiabilityMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixExpenseView() {
  return (
    <AppShell title="Kuadran Pengeluaran" subtitle="Manajemen biaya tetap, biaya variabel, dan alokasi konsumsi">
      <div className="w-full">
        <ExpenseMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixFinancialHealthView() {
  return (
    <AppShell title="Financial Health Matrix" subtitle="Skor kesehatan finansial, rasio likuiditas, dan solvabilitas">
      <div className="w-full">
        <FinancialHealthMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixSwotView() {
  return (
    <AppShell title="SWOT Matrix" subtitle="Analisis Strengths, Weaknesses, Opportunities, Threats">
      <div className="w-full">
        <SWOTMatrix />
      </div>
    </AppShell>
  );
}

export function MatrixTowsView() {
  return (
    <AppShell title="TOWS Matrix" subtitle="Strategi SO, WO, ST, WT">
      <div className="w-full">
        <TOWSMatrix />
      </div>
    </AppShell>
  );
}

type SpectrumStage = "grow" | "flow" | "build" | "legacy" | "surety";

const SPECTRUM_SUB_ROUTE_MAP: Record<
  SpectrumStage,
  Record<string, Record<string, string>>
> = {
  surety: {},
  flow: {
    cat_liabilitas: { rasio: "emi_calculator" },
  },
  build: {
    cat_pembukuan: { neraca: "reports" },
  },
  grow: {},
  legacy: {
    cat_pembelajaran: { literasi: "literacy_hub", filosofi: "literacy_hub" },
    cat_tatakelola: { struktur: "governance" },
  },
};

const SPECTRUM_CATEGORY_PILLS: Record<
  SpectrumStage,
  Record<string, { id: string; label: string }[]>
> = {
  surety: {
    cat_kepatuhan: [{ id: "doc_vault", label: "Document Vault" }],
    cat_publik: [{ id: "vehicle_property", label: "Kendaraan & Properti" }],
    cat_asuransi: [{ id: "insurance_gap", label: "Gap Analysis" }],
    cat_dana: [{ id: "sinking_fund", label: "Sinking Fund" }],
  },
  flow: {
    cat_liabilitas: [
      { id: "liability", label: "Manajemen Akun" },
      { id: "snowball", label: "Snowball vs Avalanche" },
      { id: "emi_calculator", label: "Kalkulator EMI" },
    ],
    cat_pengeluaran: [
      { id: "cashflow_forecast", label: "Forecast 6 Bln" },
      { id: "split_bill", label: "Split Bill" },
    ],
    cat_kredit: [{ id: "liquidity", label: "Likuiditas" }],
    cat_pajak: [{ id: "tax_harvesting", label: "Tax-Loss Harvesting" }],
  },
  build: {
    cat_jaringan: [{ id: "cap_table", label: "Cap Table Pribadi" }],
    cat_kekayaan: [
      { id: "demographic_benchmark", label: "Benchmark Demografi" },
    ],
    cat_pembukuan: [{ id: "reports", label: "Laporan Keuangan" }],
  },
  grow: {
    cat_alokasi: [{ id: "alloc_visual", label: "Alokasi Aset" }],
    cat_bunga: [{ id: "compounding_dca", label: "Bunga Majemuk & DCA" }],
  },
  legacy: {
    cat_pembelajaran: [
      { id: "literacy_hub", label: "Literacy Hub" },
      { id: "kids_allowance", label: "Saku Anak" },
    ],
    cat_tatakelola: [
      { id: "governance", label: "Tata Kelola" },
      { id: "family_charter", label: "Family Charter" },
      { id: "trust_fund", label: "Trust Fund" },
    ],
    cat_transfer: [
      { id: "heir_map", label: "Peta Ahli Waris" },
      { id: "digital_inheritance", label: "Aset Digital" },
      { id: "advisor_guide", label: "Panduan Advisor" },
    ],
  },
};

const SPECTRUM_CHILD_TO_PARENT: Record<
  SpectrumStage,
  Record<string, string>
> = {
  surety: {
    doc_vault: "cat_kepatuhan",
    vehicle_property: "cat_publik",
    insurance_gap: "cat_asuransi",
    sinking_fund: "cat_dana",
  },
  flow: {
    liability: "cat_liabilitas",
    snowball: "cat_liabilitas",
    monthly_burden: "cat_liabilitas",
    emi_calculator: "cat_liabilitas",
    cashflow_forecast: "cat_pengeluaran",
    split_bill: "cat_pengeluaran",
    liquidity: "cat_kredit",
    tax_harvesting: "cat_pajak",
  },
  build: {
    cap_table: "cat_jaringan",
    demographic_benchmark: "cat_kekayaan",
    reports: "cat_pembukuan",
  },
  grow: {
    alloc_visual: "cat_alokasi",
    compounding_dca: "cat_bunga",
  },
  legacy: {
    literacy_hub: "cat_pembelajaran",
    kids_allowance: "cat_pembelajaran",
    governance: "cat_tatakelola",
    family_charter: "cat_tatakelola",
    trust_fund: "cat_tatakelola",
    heir_map: "cat_transfer",
    digital_inheritance: "cat_transfer",
    advisor_guide: "cat_transfer",
  },
};

function resolveSpectrumLeafTab(
  stage: SpectrumStage,
  rawTab: unknown,
  rawSub: unknown,
  defaultLeafTab: string
): string {
  const baseTab =
    typeof rawTab === "string" && rawTab.trim() ? rawTab.trim() : defaultLeafTab;
  const subKey =
    typeof rawSub === "string" && rawSub.trim() ? rawSub.trim().toLowerCase() : "";

  if (stage === "flow" && baseTab === "monthly_burden") {
    return "emi_calculator";
  }

  if (subKey) {
    const mapped = SPECTRUM_SUB_ROUTE_MAP[stage]?.[baseTab]?.[subKey];
    if (mapped) return mapped;
  }

  const catPills = SPECTRUM_CATEGORY_PILLS[stage]?.[baseTab];
  if (catPills && catPills.length > 0) {
    return catPills[0].id;
  }

  if (SPECTRUM_CHILD_TO_PARENT[stage]?.[baseTab]) {
    return baseTab;
  }

  return defaultLeafTab;
}

// 5. Spectrum Stages Wrapper
export function SpectrumStageView({ stage }: { stage: SpectrumStage }) {
  const location = useRouterState({ select: (s) => s.location });
  const pathname = location.pathname;
  const searchStr = location.searchStr;
  const searchTab = getSearchParam(searchStr, "tab");
  const searchSub = getSearchParam(searchStr, "sub");
  const navigate = useNavigate();

  const defaultLeafByStage: Record<SpectrumStage, string> = {
    surety: "insurance_gap",
    flow: "liability",
    build: "reports",
    grow: "alloc_visual",
    legacy: "literacy_hub",
  };
  const defaultLeafTab = defaultLeafByStage[stage];

  const [tab, setTab] = useState(() =>
    resolveSpectrumLeafTab(stage, searchTab, searchSub, defaultLeafTab)
  );

  useEffect(() => {
    setTab(resolveSpectrumLeafTab(stage, searchTab, searchSub, defaultLeafTab));
  }, [stage, searchTab, searchSub, defaultLeafTab]);

  const handleBack = () => {
    navigate({ to: "/financial-planning-and-wealth-management" } as any);
  };

  const handleSelectTab = (newTab: string) => {
    const leaf = resolveSpectrumLeafTab(stage, newTab, undefined, defaultLeafTab);
    setTab(leaf);
    navigate({
      to: pathname as any,
      search: { tab: leaf } as any,
      replace: true,
    } as any);
  };

  const titles: Record<SpectrumStage, { title: string; subtitle: string }> = {
    grow: { title: "Tahap 4: Grow", subtitle: "Pertumbuhan & Multiplikasi Kekayaan" },
    flow: { title: "Tahap 2: Flow", subtitle: "Aliran Kas & Pengelolaan Likuiditas" },
    build: { title: "Tahap 3: Build", subtitle: "Pembentukan Portofolio & Aset Produktif" },
    legacy: { title: "Tahap 5: Legacy", subtitle: "Warisan, Tata Kelola & Kontribusi Amal" },
    surety: { title: "Tahap 1: Surety", subtitle: "Fondasi, Proteksi & Dana Darurat" },
  };

  const stageInfo = titles[stage] || { title: stage.toUpperCase(), subtitle: "Tahapan Wealth Spectrum" };

  const stageTabs: Record<SpectrumStage, { id: string; label: string }[]> = {
    surety: [
      { id: "cat_kepatuhan", label: "Kepatuhan Hukum" },
      { id: "cat_publik", label: "Perlindungan Publik" },
      { id: "cat_asuransi", label: "Asuransi Pribadi" },
      { id: "cat_dana", label: "Kecukupan Dana" },
    ],
    flow: [
      { id: "cat_liabilitas", label: "Beban Liabilitas" },
      { id: "cat_pengeluaran", label: "Pemasukan-Pengeluaran" },
      { id: "cat_kredit", label: "Kas-Kredit" },
      { id: "cat_pajak", label: "Retribusi-Kontribusi" },
    ],
    build: [
      { id: "cat_jaringan", label: "Jaringan" },
      { id: "cat_kekayaan", label: "Kekayaan Bersih" },
      { id: "cat_pembukuan", label: "Pembukuan" },
    ],
    grow: [
      { id: "cat_alokasi", label: "Alokasi" },
      { id: "cat_bunga", label: "Bunga Berbunga" },
    ],
    legacy: [
      { id: "cat_pembelajaran", label: "Pembelajaran Seumur Hidup" },
      { id: "cat_tatakelola", label: "Tata Kelola yang Baik" },
      { id: "cat_transfer", label: "Transfer Kekayaan" },
    ],
  };

  const activeParentCategory =
    SPECTRUM_CHILD_TO_PARENT[stage]?.[tab] || stageTabs[stage][0].id;
  const activeCategoryPills =
    SPECTRUM_CATEGORY_PILLS[stage]?.[activeParentCategory] || [];

  const stageSections = (stageTabs[stage] || []).map((t) => ({
    id: t.id,
    label: t.label,
    active: activeParentCategory === t.id,
    onSelect: () => handleSelectTab(t.id),
  }));

  return (
    <AppShell title={stageInfo.title} subtitle={stageInfo.subtitle}>
      <ShellSections sections={stageSections} />
      <ShellHeader>
        {activeCategoryPills.length > 0 && (
          <HeaderNavPills
            items={activeCategoryPills}
            activeId={tab}
            onSelect={(id) => handleSelectTab(String(id))}
          />
        )}
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={handleBack}
            title="Kembali ke Spectrum: Finance and Wealth"
            aria-label="Kembali ke Spectrum: Finance and Wealth"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
        </div>
      </ShellHeader>
      <div className="w-full -mt-4">
        {stage === "grow" && <GrowView currentTab={tab} onBack={handleBack} onSelectTab={handleSelectTab} />}
        {stage === "flow" && <FlowView currentTab={tab} onBack={handleBack} onSelectTab={handleSelectTab} onNavigate={() => {}} />}
        {stage === "build" && <BuildView currentTab={tab} onBack={handleBack} onSelectTab={handleSelectTab} />}
        {stage === "legacy" && <LegacyView currentTab={tab} onBack={handleBack} onSelectTab={handleSelectTab} />}
        {stage === "surety" && <SuretyView currentTab={tab} onBack={handleBack} onSelectTab={handleSelectTab} />}
      </div>
    </AppShell>
  );
}

// 6. Society Views
export function SocietyView({ type }: { type: string }) {
  const mapping: Record<string, { title: string; subtitle: string; component: React.ReactNode }> = {
    development: {
      title: "Tahap Pengembangan (Development)",
      subtitle: "Evolusi dan milestone perkembangan komunitas",
      component: <DevelopmentView />,
    },
    improvement: {
      title: "Tahap Perbaikan (Improvement)",
      subtitle: "Peningkatan berkelanjutan dan optimasi proses",
      component: <ImprovementView />,
    },
    reliance: {
      title: "Kemandirian (Reliance)",
      subtitle: "Kemandirian sumber daya dan sistem swadaya",
      component: <RelianceView />,
    },
    sufficient: {
      title: "Kecukupan (Sufficient)",
      subtitle: "Pemenuhan kebutuhan dasar dan ketahanan sosial",
      component: <SufficientView />,
    },
    interact: {
      title: "Interaksi Sosial",
      subtitle: "Koneksi, komunikasi, dan dinamika antar anggota",
      component: <InteractView />,
    },
    interdependence: {
      title: "Saling Ketergantungan (Interdependence)",
      subtitle: "Sinergi dan kolaborasi multipihak",
      component: <InterdependenceView />,
    },
    interest: {
      title: "Kepentingan Bersama (Interest)",
      subtitle: "Penyelarasan visi dan tujuan kolektif",
      component: <InterestView />,
    },
    intersect: {
      title: "Titik Temu (Intersect)",
      subtitle: "Pertemuan berbagai disiplin dan kelompok",
      component: <IntersectView />,
    },
    insider: {
      title: "Wawasan Internal (Insider)",
      subtitle: "Pandangan tata kelola, audit, dan kepatuhan dari dalam",
      component: <InsiderView />,
    },
    outward: {
      title: "Perspektif Eksternal (Outward)",
      subtitle: "Dampak sosial, reputasi publik, dan hubungan luar",
      component: <OutwardView />,
    },
  };

  const item = mapping[type] || {
    title: type,
    subtitle: "Modul Masyarakat & Komunitas",
    component: <div className="p-8 text-center text-muted-foreground">Modul sedang dimuat...</div>,
  };

  return (
    <AppShell title={item.title} subtitle={item.subtitle}>
      <div className="w-full">{item.component}</div>
    </AppShell>
  );
}

// 7. Personal, Creative & Productivity Module Views
export function WorkspaceModuleView({ type }: { type: string }) {
  const views: Record<string, { title: string; subtitle: string; comp: React.ReactNode }> = {
    code: { title: "Code & Dev", subtitle: "Snippet dan catatan teknis pengembangan", comp: <CodeView /> },
    contacts: { title: "Kontak & Relasi", subtitle: "Buku kontak keluarga, rekanan, dan mitra", comp: <ContactsView /> },
    courses: { title: "Kursus & Pembelajaran", subtitle: "Pelacakan kursus dan silabus belajar", comp: <CoursesView /> },
    design: { title: "Design Workspace", subtitle: "Editor visual multi-halaman untuk mengatur objek, lapisan, dan properti", comp: <DesignWorkspaceApp /> },
    exams: { title: "Jadwal Ujian", subtitle: "Persiapan ujian, sertifikasi, dan asesmen", comp: <ExamsView /> },
    flashcards: { title: "Flashcards", subtitle: "Metode kartu memori untuk belajar cepat", comp: <FlashcardsView /> },
    games: { title: "Interactive Games", subtitle: "Katalog game strategi, referensi mekanika sistem, log sesi, dan simulator keputusan", comp: <InteractiveGamesApp /> },
    health: { title: "Kesehatan", subtitle: "Catatan vitalitas, medis, dan gaya hidup sehat", comp: <HealthView /> },
    ideas: { title: "Creative Ideas", subtitle: "Formulir terstruktur, kalkulasi prioritas, dan pratinjau brief ide kreatif", comp: <CreativeIdeasApp /> },
    journal: { title: "Jurnal Harian", subtitle: "Refleksi harian, journaling, dan diary", comp: <JournalView /> },
    kalkulator: { title: "Kalkulator Umum", subtitle: "Alat hitung multifungsi", comp: <KalkulatorUmumView /> },
    languages: { title: "Belajar Bahasa", subtitle: "Kosakata dan latihan percakapan", comp: <LanguagesView /> },
    movies: { title: "Film Library", subtitle: "Katalog film, referensi produksi, dan catatan adegan ber-timecode", comp: <FilmLibraryApp /> },
    music: { title: "Music Library", subtitle: "Katalog trek fokus, skor referensi, BPM, lisensi, dan penanda cue", comp: <MusicLibraryApp /> },
    passwords: { title: "Pengelola Sandi", subtitle: "Penyimpanan kredensial aman", comp: <PasswordsView /> },
    photography: { title: "Photo Gallery", subtitle: "Katalog galeri foto, kurasi album, lightbox, dan metadata EXIF", comp: <PhotoGalleryApp /> },
    podcasts: { title: "Podcast Library", subtitle: "Katalog episode podcast, progres dengar, dan catatan bab ber-timestamp", comp: <PodcastLibraryApp /> },
    reading: { title: "Daftar Bacaan (Reading List)", subtitle: "Buku, artikel, dan bacaan esensial", comp: <ReadingListView /> },
    recipes: { title: "Resep Kuliner", subtitle: "Resep masakan, bahan, dan cara pembuatan", comp: <RecipesView /> },
    shopping: { title: "Daftar Belanja", subtitle: "Item kebutuhan dapur dan rumah tangga", comp: <ShoppingListView /> },
    trips: { title: "Rencana Perjalanan (Trips)", subtitle: "Itinerari liburan dan tiket perjalanan", comp: <TripsView /> },
    workouts: { title: "Latihan & Kebugaran", subtitle: "Program olahraga dan rutinitas workout", comp: <WorkoutsView /> },
    writing: { title: "Writing Workspace", subtitle: "Editor naskah berblok dengan cover, outline otomatis, dan komentar editorial", comp: <WritingWorkspaceApp /> },
  };

  const item = views[type] || {
    title: type,
    subtitle: "Aplikasi Terpadu",
    comp: <div className="p-8 text-center text-muted-foreground">Modul sedang dimuat...</div>,
  };

  return (
    <AppShell title={item.title} subtitle={item.subtitle}>
      <div className="w-full">{item.comp}</div>
    </AppShell>
  );
}

// 8. Framework Dispatcher
export function FrameworkByNameView({ name }: { name: string }) {
  return <FrameworkView frameworkName={name} />;
}

// 9. Lainnya Workspace View
export function LainnyaView() {
  return <LainnyaWorkspace />;
}

export function KlienWorkspaceView() {
  return <HalamanKlien />;
}

export function CatatanView() {
  return <HalamanCatatan />;
}
