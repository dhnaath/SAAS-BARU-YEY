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
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchMarketIndustryTab =
  | "market-sizing-calculator"
  | "market-demand-analytics"
  | "market-study-brief-template"
  | "industry-profile-repository"
  | "industry-structure-analysis"
  | "industry-landscape-guide";

interface MarketSizingRecord {
  id: string;
  marketName: string;
  region: string;
  targetCustomers: number;
  annualArpu: number;
  samPct: number;
  somPct: number;
  tamValue: number;
  samValue: number;
  somValue: number;
  methodology: "Top-Down" | "Bottom-Up" | "Value-Theory";
  notes: string;
  createdAt: string;
}

type DemandTrend = "Tumbuh Cepat" | "Stabil" | "Musiman" | "Menurun";

interface DemandSignalRecord {
  id: string;
  segment: string;
  period: string;
  demandIndex: number; // 0-100
  growthPct: number;
  trend: DemandTrend;
  driver: string;
}

interface MarketBriefDoc {
  id: string;
  title: string;
  sponsor: string;
  targetDate: string;
  body: string;
  updatedAt: string;
}

interface IndustryProfile {
  id: string;
  sectorName: string;
  code: string; // KBLI / NAICS
  stage: "Emerging" | "Growth" | "Mature" | "Consolidating";
  regulator: string;
  valueChainSummary: string;
  keyRisk: string;
  updatedAt: string;
}

interface StructureAssessment {
  id: string;
  industryName: string;
  rivalry: number; // 1-5
  newEntrants: number;
  substitutes: number;
  buyerPower: number;
  supplierPower: number;
  notes: string;
  date: string;
}

interface ResearchMarketIndustryState {
  sizings: MarketSizingRecord[];
  demands: DemandSignalRecord[];
  briefs: MarketBriefDoc[];
  profiles: IndustryProfile[];
  structures: StructureAssessment[];
  completedGuideIds: string[];

  addSizing: (r: MarketSizingRecord) => void;
  deleteSizing: (id: string) => void;
  addDemand: (d: DemandSignalRecord) => void;
  deleteDemand: (id: string) => void;
  upsertBrief: (b: MarketBriefDoc) => void;
  deleteBrief: (id: string) => void;
  upsertProfile: (p: IndustryProfile) => void;
  deleteProfile: (id: string) => void;
  addStructure: (s: StructureAssessment) => void;
  deleteStructure: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
}

const useResearchMarketIndustryStore = create<ResearchMarketIndustryState>()(
  persist(
    (set) => ({
      sizings: [],
      demands: [],
      briefs: [],
      profiles: [],
      structures: [],
      completedGuideIds: [],

      addSizing: (r) => set((s) => ({ sizings: [r, ...s.sizings] })),
      deleteSizing: (id) =>
        set((s) => ({ sizings: s.sizings.filter((x) => x.id !== id) })),
      addDemand: (d) => set((s) => ({ demands: [d, ...s.demands] })),
      deleteDemand: (id) =>
        set((s) => ({ demands: s.demands.filter((x) => x.id !== id) })),
      upsertBrief: (b) =>
        set((s) => ({
          briefs: s.briefs.some((x) => x.id === b.id)
            ? s.briefs.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.briefs],
        })),
      deleteBrief: (id) =>
        set((s) => ({ briefs: s.briefs.filter((x) => x.id !== id) })),
      upsertProfile: (p) =>
        set((s) => ({
          profiles: s.profiles.some((x) => x.id === p.id)
            ? s.profiles.map((x) => (x.id === p.id ? p : x))
            : [p, ...s.profiles],
        })),
      deleteProfile: (id) =>
        set((s) => ({ profiles: s.profiles.filter((x) => x.id !== id) })),
      addStructure: (st) => set((s) => ({ structures: [st, ...s.structures] })),
      deleteStructure: (id) =>
        set((s) => ({ structures: s.structures.filter((x) => x.id !== id) })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
    }),
    {
      name: "research_market_industry_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

// Public starter templates (applied ONLY on explicit user click)
const BRIEF_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "market-entry",
    label: "Studi Ekspansi / Market Entry",
    title: "Market Study Brief: Penjajakan Pasar Baru",
    body: [
      "1. Tujuan Riset & Keputusan Bisnis",
      "Uraikan keputusan strategis yang ingin didukung (masuk pasar, penetapan harga, atau peluncuran segmen).",
      "",
      "2. Pertanyaan Kunci Riset",
      "- Berapa ukuran TAM, SAM, dan SOM yang realistis dalam 24 bulan?",
      "- Siapa pembeli utama dan faktor penentu keputusan pembelian mereka?",
      "",
      "3. Metodologi & Sumber Data",
      "- Riset sekunder: BPS, laporan asosiasi, publikasi regulator.",
      "- Riset primer: wawancara mendalam & survei kuantitatif segmen sasaran.",
      "",
      "4. Deliverable & Jadwal",
      "- Laporan ukuran pasar, peta kompetitor, dan rekomendasi go-to-market.",
    ].join("\n"),
  },
  {
    key: "pricing-demand",
    label: "Elastisitas Permintaan & Harga",
    title: "Market Study Brief: Analisis Permintaan & Kesediaan Membayar",
    body: [
      "1. Konteks Produk & Segmen",
      "Jelaskan produk/jasa yang diuji serta profil segmen target.",
      "",
      "2. Hipotesis Permintaan & Harga",
      "- Rentang harga acuan pasar dan nilai tambah utama yang dirasakan pelanggan.",
      "",
      "3. Rencana Uji (Van Westendorp / Conjoint)",
      "- Ukuran sampel minimal, instrumen kuesioner, dan kriteria validitas.",
    ].join("\n"),
  },
];

// Public curriculum reference for Industry Landscape Guide
const INDUSTRY_GUIDE_LESSONS: T26LessonItem[] = [
  {
    id: "ind-1",
    category: "Klasifikasi Sektor",
    title: "Memetakan Klasifikasi KBLI & NAICS Secara Tepat",
    summary:
      "Batas definisi industri menentukan akurasi perhitungan pangsa pasar. Gunakan klasifikasi resmi seperti KBLI (Indonesia) atau NAICS/ISIC agar data makro dapat dibandingkan lintas periode.",
    takeaway:
      "Hindari definisi pasar yang terlalu luas agar estimasi pangsa dan pesaing langsung tetap tajam.",
    steps: [
      "Identifikasi kode KBLI 5 digit untuk aktivitas inti usaha.",
      "Cocokkan padanan kode ISIC/NAICS untuk membandingkan benchmark global.",
      "Pisahkan segmen hulu, inti, dan hilir agar tidak terjadi penghitungan ganda.",
    ],
  },
  {
    id: "ind-2",
    category: "Rantai Nilai Sektor",
    title: "Membaca Struktur Margin di Sepanjang Rantai Nilai",
    summary:
      "Profitabilitas suatu industri tidak tersebar merata. Analisis rantai nilai membantu menemukan simpul yang memiliki daya tawar tertinggi dan hambatan masuk paling kuat.",
    takeaway:
      "Petakan pemasok bahan baku, manufaktur/penyedia inti, distribusi, hingga layanan purnajual beserta struktur biayanya.",
    steps: [
      "Daftar seluruh tahapan penciptaan nilai dari hulu ke hilir.",
      "Tandai titik hambatan pasokan, ketergantungan lisensi, dan konsentrasi pemain.",
      "Evaluasi potensi integrasi vertikal atau kemitraan strategis.",
    ],
  },
  {
    id: "ind-3",
    category: "Lanskap Regulasi",
    title: "Menilai Dampak Regulasi, Perizinan, dan Siklus Sektor",
    summary:
      "Perubahan regulasi, tarif, standar teknis, dan siklus makroekonomi dapat mengubah struktur persaingan lebih cepat daripada inovasi produk.",
    takeaway:
      "Catat regulator utama, standar kepatuhan wajib, dan jadwal peninjauan kebijakan yang memengaruhi sektor.",
    steps: [
      "Inventarisasi izin usaha, sertifikasi mutu, dan batas kepemilikan sektor.",
      "Identifikasi sensitivitas sektor terhadap suku bunga, kurs, dan daya beli.",
      "Tinjau tren konsolidasi atau disrupsi teknologi dalam 3–5 tahun terakhir.",
    ],
  },
];

const TAB_META: Record<
  ResearchMarketIndustryTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "market-sizing-calculator": {
    title: "Market Sizing Calculator",
    subtitle:
      "Hitung estimasi TAM, SAM, dan SOM secara bottom-up berdasarkan populasi target, ARPU tahunan, dan rasio keterjangkauan pasar.",
    templateCode: "T08 Metrics & Sizing Calculator",
  },
  "market-demand-analytics": {
    title: "Market Demand Analytics",
    subtitle:
      "Pantau indeks permintaan lintas segmen, laju pertumbuhan, dan pendorong utama perubahan permintaan pasar.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "market-study-brief-template": {
    title: "Market Study Brief",
    subtitle:
      "Susun dan arsipkan dokumen kerangka acuan studi riset pasar dengan pilihan templat publik.",
    templateCode: "T02 Document Editor",
  },
  "industry-profile-repository": {
    title: "Industry Profile Repository",
    subtitle:
      "Simpan profil sektor industri lengkap dengan kode KBLI/NAICS, tahapan siklus hidup, regulator, dan ringkasan rantai nilai.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "industry-structure-analysis": {
    title: "Industry Structure Analysis",
    subtitle:
      "Evaluasi intensitas 5 kekuatan struktur industri (rivalitas, pendatang baru, substitusi, daya tawar pembeli & pemasok).",
    templateCode: "T01 Structural Analytics",
  },
  "industry-landscape-guide": {
    title: "Industry Landscape Guide",
    subtitle:
      "Panduan terstruktur untuk memetakan klasifikasi sektor, rantai nilai industri, dan dinamika regulasi.",
    templateCode: "T26 Learning & Guide Player",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatIdrCompact(val: number): string {
  if (val >= 1_000_000_000_000) return `Rp ${(val / 1_000_000_000_000).toFixed(2)} T`;
  if (val >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(2)} M`;
  if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)} Jt`;
  return `Rp ${Math.round(val).toLocaleString("id-ID")}`;
}

export interface ResearchMarketIndustryAppProps {
  activeTab: ResearchMarketIndustryTab;
  onChangeTab: (tab: ResearchMarketIndustryTab) => void;
  onBackToHub: () => void;
}

export function ResearchMarketIndustryApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchMarketIndustryAppProps) {
  const store = useResearchMarketIndustryStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Market Sizing Calculator state
  const [mName, setMName] = useState("");
  const [mRegion, setMRegion] = useState("");
  const [mCustomers, setMCustomers] = useState("10000");
  const [mArpu, setMArpu] = useState("1200000");
  const [mSamPct, setMSamPct] = useState("30");
  const [mSomPct, setMSomPct] = useState("10");
  const [mMethod, setMMethod] = useState<MarketSizingRecord["methodology"]>("Bottom-Up");
  const [mNotes, setMNotes] = useState("");

  // Demand Analytics state
  const [dSeg, setDSeg] = useState("");
  const [dPeriod, setDPeriod] = useState("Q1 2026");
  const [dIndex, setDIndex] = useState("65");
  const [dGrowth, setDGrowth] = useState("8");
  const [dTrend, setDTrend] = useState<DemandTrend>("Tumbuh Cepat");
  const [dDriver, setDDriver] = useState("");

  // Brief state
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState("");
  const [bSponsor, setBSponsor] = useState("");
  const [bDate, setBDate] = useState(todayIso());
  const [bBody, setBBody] = useState("");
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Industry Profile state
  const [pSearch, setPSearch] = useState("");
  const [pStageFilter, setPStageFilter] = useState("ALL");
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [isCreatingProfile, setIsCreatingProfile] = useState(false);
  const [pSector, setPSector] = useState("");
  const [pCode, setPCode] = useState("");
  const [pStage, setPStage] = useState<IndustryProfile["stage"]>("Growth");
  const [pRegulator, setPRegulator] = useState("");
  const [pChain, setPChain] = useState("");
  const [pRisk, setPRisk] = useState("");

  // Structure Analysis state
  const [sIndustry, setSIndustry] = useState("");
  const [sRivalry, setSRivalry] = useState(3);
  const [sEntrants, setSEntrants] = useState(3);
  const [sSubs, setSSubs] = useState(3);
  const [sBuyer, setSBuyer] = useState(3);
  const [sSupplier, setSSupplier] = useState(3);
  const [sNotes, setSNotes] = useState("");

  const liveCalc = useMemo(() => {
    const cust = Math.max(0, Number(mCustomers) || 0);
    const arpu = Math.max(0, Number(mArpu) || 0);
    const samP = Math.min(100, Math.max(0, Number(mSamPct) || 0));
    const somP = Math.min(100, Math.max(0, Number(mSomPct) || 0));
    const tam = cust * arpu;
    const sam = tam * (samP / 100);
    const som = sam * (somP / 100);
    return { cust, arpu, samP, somP, tam, sam, som };
  }, [mCustomers, mArpu, mSamPct, mSomPct]);

  const shellSections = useMemo(
    () => [
      {
        id: "market-sizing-calculator",
        label: `Market Sizing (${store.sizings.length})`,
        active: activeTab === "market-sizing-calculator",
        onSelect: () => onChangeTab("market-sizing-calculator"),
      },
      {
        id: "market-demand-analytics",
        label: `Demand Analytics (${store.demands.length})`,
        active: activeTab === "market-demand-analytics",
        onSelect: () => onChangeTab("market-demand-analytics"),
      },
      {
        id: "market-study-brief-template",
        label: `Study Brief (${store.briefs.length})`,
        active: activeTab === "market-study-brief-template",
        onSelect: () => onChangeTab("market-study-brief-template"),
      },
      {
        id: "industry-profile-repository",
        label: `Industry Profiles (${store.profiles.length})`,
        active: activeTab === "industry-profile-repository",
        onSelect: () => onChangeTab("industry-profile-repository"),
      },
      {
        id: "industry-structure-analysis",
        label: `Structure (${store.structures.length})`,
        active: activeTab === "industry-structure-analysis",
        onSelect: () => onChangeTab("industry-structure-analysis"),
      },
      {
        id: "industry-landscape-guide",
        label: "Landscape Guide",
        active: activeTab === "industry-landscape-guide",
        onSelect: () => onChangeTab("industry-landscape-guide"),
      },
    ],
    [
      activeTab,
      store.sizings.length,
      store.demands.length,
      store.briefs.length,
      store.profiles.length,
      store.structures.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "market-sizing-calculator", label: "Sizing", count: store.sizings.length },
      { id: "market-demand-analytics", label: "Demand", count: store.demands.length },
      { id: "market-study-brief-template", label: "Study Brief", count: store.briefs.length },
      { id: "industry-profile-repository", label: "Profiles", count: store.profiles.length },
      { id: "industry-structure-analysis", label: "Structure", count: store.structures.length },
      { id: "industry-landscape-guide", label: "Guide" },
    ],
    [
      store.sizings.length,
      store.demands.length,
      store.briefs.length,
      store.profiles.length,
      store.structures.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sizings: store.sizings,
      demands: store.demands,
      briefs: store.briefs,
      profiles: store.profiles,
      structures: store.structures,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-market-industry-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const demandStats = useMemo(() => {
    const total = store.demands.length;
    const avgIdx =
      total > 0
        ? Math.round(store.demands.reduce((s, d) => s + d.demandIndex, 0) / total)
        : 0;
    const avgGrowth =
      total > 0
        ? (store.demands.reduce((s, d) => s + d.growthPct, 0) / total).toFixed(1)
        : "0.0";
    const fastGrow = store.demands.filter((d) => d.trend === "Tumbuh Cepat").length;
    const bars = store.demands.slice(0, 8).map((d) => ({
      label: d.segment.slice(0, 12),
      value: d.demandIndex,
      displayValue: `${d.demandIndex}`,
    }));
    return { total, avgIdx, avgGrowth, fastGrow, bars };
  }, [store.demands]);

  const filteredProfiles = useMemo(() => {
    const q = pSearch.trim().toLowerCase();
    return store.profiles.filter((p) => {
      if (pStageFilter !== "ALL" && p.stage !== pStageFilter) return false;
      if (!q) return true;
      return (
        p.sectorName.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.regulator.toLowerCase().includes(q)
      );
    });
  }, [store.profiles, pSearch, pStageFilter]);

  const structureSummary = useMemo(() => {
    const latest = store.structures[0];
    const bars = latest
      ? [
          { label: "Rivalitas", value: latest.rivalry },
          { label: "Pendatang", value: latest.newEntrants },
          { label: "Substitusi", value: latest.substitutes },
          { label: "Pembeli", value: latest.buyerPower },
          { label: "Pemasok", value: latest.supplierPower },
        ]
      : [
          { label: "Rivalitas", value: 0 },
          { label: "Pendatang", value: 0 },
          { label: "Substitusi", value: 0 },
          { label: "Pembeli", value: 0 },
          { label: "Pemasok", value: 0 },
        ];
    const avgForce = latest
      ? (
          (latest.rivalry +
            latest.newEntrants +
            latest.substitutes +
            latest.buyerPower +
            latest.supplierPower) /
          5
        ).toFixed(1)
      : "0.0";
    const attractivenessPct = latest
      ? Math.max(0, Math.min(100, Math.round(((5 - Number(avgForce)) / 4) * 100)))
      : 0;
    return { latest, bars, avgForce, attractivenessPct };
  }, [store.structures]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchMarketIndustryTab)}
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
            title="Ekspor JSON Market & Industry Research"
            aria-label="Ekspor JSON Market & Industry Research"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Markets"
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

      {/* TAB 1: MARKET SIZING CALCULATOR */}
      {activeTab === "market-sizing-calculator" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Estimasi TAM (Total)",
                value: formatIdrCompact(liveCalc.tam),
                sublabel: `${liveCalc.cust.toLocaleString("id-ID")} calon pembeli`,
              },
              {
                label: "Estimasi SAM (Terjangkau)",
                value: formatIdrCompact(liveCalc.sam),
                sublabel: `${liveCalc.samP}% dari TAM`,
              },
              {
                label: "Estimasi SOM (Target Awal)",
                value: formatIdrCompact(liveCalc.som),
                sublabel: `${liveCalc.somP}% dari SAM`,
                tone: liveCalc.som > 0 ? "positive" : "default",
              },
              {
                label: "Skenario Tersimpan",
                value: `${store.sizings.length}`,
                sublabel: "Arsip estimasi lokal",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!mName.trim()) return;
                store.addSizing({
                  id: uid("size"),
                  marketName: mName.trim(),
                  region: mRegion.trim() || "Indonesia",
                  targetCustomers: liveCalc.cust,
                  annualArpu: liveCalc.arpu,
                  samPct: liveCalc.samP,
                  somPct: liveCalc.somP,
                  tamValue: liveCalc.tam,
                  samValue: liveCalc.sam,
                  somValue: liveCalc.som,
                  methodology: mMethod,
                  notes: mNotes.trim(),
                  createdAt: todayIso(),
                });
                setMName("");
                setMNotes("");
                setNotice("Estimasi ukuran pasar TAM/SAM/SOM berhasil disimpan.");
              }}
              className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Kalkulator Ukuran Pasar (Bottom-Up / Top-Down)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Nama Pasar / Segmen</label>
                  <input
                    type="text"
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="Contoh: SaaS Akuntansi UMKM"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Wilayah / Geografi</label>
                  <input
                    type="text"
                    value={mRegion}
                    onChange={(e) => setMRegion(e.target.value)}
                    placeholder="Indonesia / Jabodetabek"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Populasi Calon Pembeli (Unit)</label>
                  <input
                    type="number"
                    min={0}
                    value={mCustomers}
                    onChange={(e) => setMCustomers(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pendapatan Tahunan / Pembeli (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={mArpu}
                    onChange={(e) => setMArpu(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Porsi SAM (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={mSamPct}
                    onChange={(e) => setMSamPct(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Porsi SOM (% SAM)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={mSomPct}
                    onChange={(e) => setMSomPct(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pendekatan</label>
                  <select
                    value={mMethod}
                    onChange={(e) => setMMethod(e.target.value as MarketSizingRecord["methodology"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Bottom-Up">Bottom-Up</option>
                    <option value="Top-Down">Top-Down</option>
                    <option value="Value-Theory">Value-Theory</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Asumsi & Sumber Angka</label>
                <textarea
                  rows={2}
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Skenario Ukuran Pasar
              </button>
            </form>

            <aside className="lg:col-span-6 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Arsip Perhitungan TAM / SAM / SOM ({store.sizings.length})
                </h3>
              </div>
              {store.sizings.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada skenario ukuran pasar tersimpan. Gunakan kalkulator di kiri untuk menghitung dan menyimpan estimasi pertama.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.sizings.map((sz) => (
                    <div key={sz.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-foreground">{sz.marketName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {sz.region} · {sz.methodology} · {sz.createdAt}
                        </p>
                        <p className="text-xs font-medium text-foreground tabular-nums">
                          TAM {formatIdrCompact(sz.tamValue)} · SAM {formatIdrCompact(sz.samValue)} · SOM {formatIdrCompact(sz.somValue)}
                        </p>
                        {sz.notes && (
                          <p className="text-[11px] text-muted-foreground">{sz.notes}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteSizing(sz.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus skenario"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: MARKET DEMAND ANALYTICS */}
      {activeTab === "market-demand-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Segmen Dipantau", value: `${demandStats.total}`, sublabel: "Observasi aktual" },
              {
                label: "Rata-rata Indeks Permintaan",
                value: `${demandStats.avgIdx}/100`,
                sublabel: "Skala 0–100",
                tone: demandStats.avgIdx >= 65 ? "positive" : "default",
              },
              {
                label: "Rata-rata Pertumbuhan",
                value: `${demandStats.avgGrowth}%`,
                sublabel: "Pertumbuhan periodik",
              },
              {
                label: "Segmen Tumbuh Cepat",
                value: `${demandStats.fastGrow}`,
                sublabel: "Prioritas ekspansi",
                tone: demandStats.fastGrow > 0 ? "positive" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Indeks Permintaan per Segmen"
                subtitle="Dihitung langsung dari catatan observasi permintaan yang Anda input."
                bars={demandStats.bars}
                emptyLabel="Belum ada observasi permintaan. Tambahkan segmen di formulir sebelah kanan."
              />
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Daftar Observasi Permintaan ({store.demands.length})
                  </h3>
                </div>
                {store.demands.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada data permintaan pasar tercatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.demands.map((d) => (
                      <div key={d.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">{d.segment}</p>
                          <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                            {d.period} · Indeks {d.demandIndex}/100 · Tumbuh {d.growthPct}% · {d.trend}
                          </p>
                          {d.driver && (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              Pendorong: {d.driver}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteDemand(d.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus observasi"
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
                if (!dSeg.trim()) return;
                store.addDemand({
                  id: uid("dem"),
                  segment: dSeg.trim(),
                  period: dPeriod.trim() || "2026",
                  demandIndex: Math.min(100, Math.max(0, Number(dIndex) || 0)),
                  growthPct: Number(dGrowth) || 0,
                  trend: dTrend,
                  driver: dDriver.trim(),
                });
                setDSeg("");
                setDDriver("");
                setNotice("Observasi permintaan segmen berhasil dicatat.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Dinamika Permintaan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Segmen Pasar</label>
                <input
                  type="text"
                  value={dSeg}
                  onChange={(e) => setDSeg(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Periode</label>
                  <input
                    type="text"
                    value={dPeriod}
                    onChange={(e) => setDPeriod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tren Permintaan</label>
                  <select
                    value={dTrend}
                    onChange={(e) => setDTrend(e.target.value as DemandTrend)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Tumbuh Cepat">Tumbuh Cepat</option>
                    <option value="Stabil">Stabil</option>
                    <option value="Musiman">Musiman</option>
                    <option value="Menurun">Menurun</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Indeks Permintaan (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={dIndex}
                    onChange={(e) => setDIndex(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pertumbuhan (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={dGrowth}
                    onChange={(e) => setDGrowth(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Faktor Pendorong Utama</label>
                <textarea
                  rows={2}
                  value={dDriver}
                  onChange={(e) => setDDriver(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Observasi
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: MARKET STUDY BRIEF TEMPLATE */}
      {activeTab === "market-study-brief-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
              <p className="text-xs font-semibold text-foreground">Katalog Templat Publik</p>
              <p className="text-[11px] text-muted-foreground">
                Pilih templat di bawah untuk memuat kerangka dokumen ke editor.
              </p>
              <div className="space-y-1.5">
                {BRIEF_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => {
                      setSelectedBriefId(null);
                      setBTitle(tpl.title);
                      setBBody(tpl.body);
                      setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl border border-border hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-foreground">
                  Dokumen Tersimpan ({store.briefs.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setBTitle("");
                    setBSponsor("");
                    setBBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.briefs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada Market Study Brief tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.briefs.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => {
                        setSelectedBriefId(doc.id);
                        setBTitle(doc.title);
                        setBSponsor(doc.sponsor);
                        setBDate(doc.targetDate);
                        setBBody(doc.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedBriefId === doc.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{doc.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {doc.sponsor} · {doc.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteBrief(doc.id);
                          if (selectedBriefId === doc.id) setSelectedBriefId(null);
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
              if (!bTitle.trim()) return;
              const id = selectedBriefId ?? uid("mbrief");
              store.upsertBrief({
                id,
                title: bTitle.trim(),
                sponsor: bSponsor.trim() || "Tim Riset",
                targetDate: bDate,
                body: bBody,
                updatedAt: todayIso(),
              });
              setSelectedBriefId(id);
              setNotice("Market Study Brief berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Brief Studi Pasar</label>
                <input
                  type="text"
                  value={bTitle}
                  onChange={(e) => setBTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Sponsor / PIC</label>
                <input
                  type="text"
                  value={bSponsor}
                  onChange={(e) => setBSponsor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Target Selesai Studi</label>
              <input
                type="date"
                value={bDate}
                onChange={(e) => setBDate(e.target.value)}
                className="w-full sm:w-56 px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Kerangka Studi</label>
              <textarea
                rows={14}
                value={bBody}
                onChange={(e) => setBBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed font-sans"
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
                  navigator.clipboard?.writeText(`${bTitle}\n\n${bBody}`);
                  setCopiedBrief(true);
                  setTimeout(() => setCopiedBrief(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedBrief ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedBrief ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: INDUSTRY PROFILE REPOSITORY */}
      {activeTab === "industry-profile-repository" && (
        <T03MasterDetailShell
          items={filteredProfiles}
          selectedId={selectedProfileId}
          onSelect={(id) => {
            setIsCreatingProfile(false);
            setSelectedProfileId(id);
          }}
          searchQuery={pSearch}
          onSearchChange={setPSearch}
          searchPlaceholder="Cari nama sektor, kode KBLI/NAICS, atau regulator..."
          filterSlot={
            <select
              value={pStageFilter}
              onChange={(e) => setPStageFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Tahap</option>
              <option value="Emerging">Emerging</option>
              <option value="Growth">Growth</option>
              <option value="Mature">Mature</option>
              <option value="Consolidating">Consolidating</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingProfile(true);
            setSelectedProfileId(null);
          }}
          newLabel="Tambah Profil Industri"
          emptyTitle="Belum ada profil industri tersimpan"
          emptyDesc="Dokumentasikan sektor industri sasaran lengkap dengan kode KBLI/NAICS, regulator, dan struktur rantai nilai."
          renderRow={(p) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{p.sectorName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  Kode {p.code || "-"} · Regulator {p.regulator || "-"}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {p.stage}
              </span>
            </div>
          )}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Kode {p.code || "-"} · {p.stage} · Diperbarui {p.updatedAt}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{p.sectorName}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Regulator utama: {p.regulator || "Belum dicatat"}
                </p>
              </div>
              <div className="space-y-2.5 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground font-medium">Ringkasan Rantai Nilai</p>
                  <p className="text-foreground mt-0.5 leading-relaxed">
                    {p.valueChainSummary || "Belum diisi"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Risiko & Hambatan Utama</p>
                  <p className="text-foreground mt-0.5 leading-relaxed">
                    {p.keyRisk || "Belum diisi"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteProfile(p.id);
                  setSelectedProfileId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Profil Industri
              </button>
            </div>
          )}
          isCreating={isCreatingProfile}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pSector.trim()) return;
                const item: IndustryProfile = {
                  id: uid("ind"),
                  sectorName: pSector.trim(),
                  code: pCode.trim(),
                  stage: pStage,
                  regulator: pRegulator.trim(),
                  valueChainSummary: pChain.trim(),
                  keyRisk: pRisk.trim(),
                  updatedAt: todayIso(),
                };
                store.upsertProfile(item);
                setPSector("");
                setPCode("");
                setPRegulator("");
                setPChain("");
                setPRisk("");
                setIsCreatingProfile(false);
                setSelectedProfileId(item.id);
                setNotice("Profil sektor industri berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Profil Sektor</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Sektor Industri</label>
                <input
                  type="text"
                  value={pSector}
                  onChange={(e) => setPSector(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kode KBLI / NAICS</label>
                  <input
                    type="text"
                    value={pCode}
                    onChange={(e) => setPCode(e.target.value)}
                    placeholder="KBLI 62019"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Siklus Sektor</label>
                  <select
                    value={pStage}
                    onChange={(e) => setPStage(e.target.value as IndustryProfile["stage"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Emerging">Emerging</option>
                    <option value="Growth">Growth</option>
                    <option value="Mature">Mature</option>
                    <option value="Consolidating">Consolidating</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Regulator / Otoritas Utama</label>
                <input
                  type="text"
                  value={pRegulator}
                  onChange={(e) => setPRegulator(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Rantai Nilai</label>
                <textarea
                  rows={2}
                  value={pChain}
                  onChange={(e) => setPChain(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Risiko & Hambatan Masuk</label>
                <textarea
                  rows={2}
                  value={pRisk}
                  onChange={(e) => setPRisk(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Profil
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingProfile(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: INDUSTRY STRUCTURE ANALYSIS */}
      {activeTab === "industry-structure-analysis" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Profil 5 Kekuatan Struktur (Terbaru)"
                  subtitle={
                    structureSummary.latest
                      ? `${structureSummary.latest.industryName} (Skala tekanan 1–5)`
                      : "Belum ada penilaian struktur"
                  }
                  bars={structureSummary.bars}
                  emptyLabel="Tambahkan analisis struktur industri di panel kanan."
                />
                <T01SvgDonutChart
                  title="Indeks Daya Tarik Sektor"
                  pct={structureSummary.attractivenessPct}
                  centerLabel="Daya Tarik"
                  legend={[
                    { label: "Rata-rata Tekanan", value: `${structureSummary.avgForce} / 5` },
                    { label: "Total Analisis", value: `${store.structures.length}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Riwayat Penilaian Struktur ({store.structures.length})
                  </h3>
                </div>
                {store.structures.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada analisis struktur industri tersimpan.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.structures.map((st) => {
                      const avg = (
                        (st.rivalry +
                          st.newEntrants +
                          st.substitutes +
                          st.buyerPower +
                          st.supplierPower) /
                        5
                      ).toFixed(1);
                      return (
                        <div key={st.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">{st.industryName}</p>
                            <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                              Tekanan rata-rata {avg}/5 · Rival {st.rivalry} · Pendatang {st.newEntrants} · Substitusi {st.substitutes} · Pembeli {st.buyerPower} · Pemasok {st.supplierPower}
                            </p>
                            {st.notes && (
                              <p className="text-[11px] text-muted-foreground mt-1">{st.notes}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => store.deleteStructure(st.id)}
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

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sIndustry.trim()) return;
                store.addStructure({
                  id: uid("str"),
                  industryName: sIndustry.trim(),
                  rivalry: sRivalry,
                  newEntrants: sEntrants,
                  substitutes: sSubs,
                  buyerPower: sBuyer,
                  supplierPower: sSupplier,
                  notes: sNotes.trim(),
                  date: todayIso(),
                });
                setSIndustry("");
                setSNotes("");
                setNotice("Analisis struktur industri berhasil disimpan.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Skor 5 Kekuatan Struktur (1 = Rendah, 5 = Sangat Tinggi)
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Sektor Industri</label>
                <input
                  type="text"
                  value={sIndustry}
                  onChange={(e) => setSIndustry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              {[
                { label: "Intensitas Rivalitas Pesaing", val: sRivalry, set: setSRivalry },
                { label: "Ancaman Pendatang Baru", val: sEntrants, set: setSEntrants },
                { label: "Ancaman Produk Substitusi", val: sSubs, set: setSSubs },
                { label: "Daya Tawar Pembeli", val: sBuyer, set: setSBuyer },
                { label: "Daya Tawar Pemasok", val: sSupplier, set: setSSupplier },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-semibold tabular-nums">{row.val} / 5</span>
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
                <label className="block text-xs text-muted-foreground mb-1">Catatan Implikasi Margin</label>
                <textarea
                  rows={2}
                  value={sNotes}
                  onChange={(e) => setSNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Analisis Struktur
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: INDUSTRY LANDSCAPE GUIDE */}
      {activeTab === "industry-landscape-guide" && (
        <T26CoursePlayer
          lessons={INDUSTRY_GUIDE_LESSONS}
          completedIds={store.completedGuideIds}
          onToggleComplete={store.toggleGuideComplete}
        />
      )}
    </div>
  );
}
