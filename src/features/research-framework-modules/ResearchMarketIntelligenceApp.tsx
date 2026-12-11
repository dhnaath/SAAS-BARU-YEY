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
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchMarketIntelligenceTab =
  | "competitor-registry"
  | "competitive-positioning-matrix"
  | "competitor-watch-dashboard"
  | "customer-persona-builder"
  | "voice-of-customer-analytics"
  | "customer-interview-guide"
  | "market-whitespace-mapper"
  | "opportunity-scoring-matrix"
  | "opportunity-pipeline";

type ThreatLevel = "Tinggi" | "Sedang" | "Rendah";

interface CompetitorRecord {
  id: string;
  name: string;
  segment: string;
  priceScore: number; // 1-5 (1 ekonomis, 5 premium)
  valueScore: number; // 1-5 (1 dasar, 5 sangat kuat)
  threat: ThreatLevel;
  strength: string;
  weakness: string;
  latestMove: string;
  updatedAt: string;
}

interface CompetitorMoveLog {
  id: string;
  competitorName: string;
  moveType: "Harga" | "Produk" | "Distribusi" | "Kemitraan" | "Kampanye";
  summary: string;
  impact: ThreatLevel;
  date: string;
}

interface CustomerPersona {
  id: string;
  name: string;
  roleOrSegment: string;
  goals: string;
  painPoints: string;
  buyingTrigger: string;
  channels: string;
  budgetRange: string;
}

type VocSentiment = "Positif" | "Netral" | "Keluhan";

interface VocRecord {
  id: string;
  theme: string;
  channel: string;
  sentiment: VocSentiment;
  quote: string;
  date: string;
}

type OppStage = "Identifikasi" | "Riset Awal" | "Validasi Pasar" | "Siap Eksekusi" | "Ditunda";

interface MarketOpportunity {
  id: string;
  title: string;
  unmetNeed: string;
  targetSegment: string;
  attractiveness: number; // 1-5
  feasibility: number; // 1-5
  stage: OppStage;
  owner: string;
  updatedAt: string;
}

interface ResearchMarketIntelligenceState {
  competitors: CompetitorRecord[];
  moves: CompetitorMoveLog[];
  personas: CustomerPersona[];
  vocs: VocRecord[];
  opportunities: MarketOpportunity[];
  completedGuideIds: string[];

  upsertCompetitor: (c: CompetitorRecord) => void;
  deleteCompetitor: (id: string) => void;
  addMove: (m: CompetitorMoveLog) => void;
  deleteMove: (id: string) => void;
  upsertPersona: (p: CustomerPersona) => void;
  deletePersona: (id: string) => void;
  addVoc: (v: VocRecord) => void;
  deleteVoc: (id: string) => void;
  upsertOpportunity: (o: MarketOpportunity) => void;
  updateOpportunityStage: (id: string, stage: OppStage) => void;
  deleteOpportunity: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
}

const useResearchMarketIntelligenceStore = create<ResearchMarketIntelligenceState>()(
  persist(
    (set) => ({
      competitors: [],
      moves: [],
      personas: [],
      vocs: [],
      opportunities: [],
      completedGuideIds: [],

      upsertCompetitor: (c) =>
        set((s) => ({
          competitors: s.competitors.some((x) => x.id === c.id)
            ? s.competitors.map((x) => (x.id === c.id ? c : x))
            : [c, ...s.competitors],
        })),
      deleteCompetitor: (id) =>
        set((s) => ({ competitors: s.competitors.filter((x) => x.id !== id) })),
      addMove: (m) => set((s) => ({ moves: [m, ...s.moves] })),
      deleteMove: (id) =>
        set((s) => ({ moves: s.moves.filter((x) => x.id !== id) })),
      upsertPersona: (p) =>
        set((s) => ({
          personas: s.personas.some((x) => x.id === p.id)
            ? s.personas.map((x) => (x.id === p.id ? p : x))
            : [p, ...s.personas],
        })),
      deletePersona: (id) =>
        set((s) => ({ personas: s.personas.filter((x) => x.id !== id) })),
      addVoc: (v) => set((s) => ({ vocs: [v, ...s.vocs] })),
      deleteVoc: (id) =>
        set((s) => ({ vocs: s.vocs.filter((x) => x.id !== id) })),
      upsertOpportunity: (o) =>
        set((s) => ({
          opportunities: s.opportunities.some((x) => x.id === o.id)
            ? s.opportunities.map((x) => (x.id === o.id ? o : x))
            : [o, ...s.opportunities],
        })),
      updateOpportunityStage: (id, stage) =>
        set((s) => ({
          opportunities: s.opportunities.map((x) =>
            x.id === id ? { ...x, stage, updatedAt: todayIso() } : x
          ),
        })),
      deleteOpportunity: (id) =>
        set((s) => ({ opportunities: s.opportunities.filter((x) => x.id !== id) })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
    }),
    {
      name: "research_market_intelligence_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const INTERVIEW_GUIDE_LESSONS: T26LessonItem[] = [
  {
    id: "cust-1",
    category: "Desain Protokol",
    title: "Menyusun Pertanyaan Berbasis Perilaku Masa Lalu (Anti-Bias)",
    summary:
      "Hindari pertanyaan hipotetis seperti 'Apakah Anda mau membeli ini?'. Fokus pada kejadian konkret terakhir kali responden mengalami masalah dan bagaimana mereka mengatasinya saat ini.",
    takeaway:
      "Tanyakan waktu, biaya, dan langkah nyata yang sudah mereka keluarkan untuk menyelesaikan masalah tersebut.",
    steps: [
      "Mulai dengan konteks pekerjaan atau keseharian responden dalam 3 menit pertama.",
      "Minta mereka menceritakan contoh kejadian terakhir secara kronologis.",
      "Gali alasan mengapa solusi saat ini masih menyisakan friksi.",
    ],
  },
  {
    id: "cust-2",
    category: "Teknik Wawancara",
    title: "Probing Mendalam & Aturan Mendengarkan 80/20",
    summary:
      "Pewawancara idealnya berbicara kurang dari 20% durasi sesi. Gunakan jeda hening sejenak dan pertanyaan lanjutan 'Mengapa hal itu penting?' untuk menyingkap akar kebutuhan.",
    takeaway:
      "Catat kutipan verbatim (kata asli responden) agar sintesis Voice of Customer tidak terdistorsi opini pewawancara.",
    steps: [
      "Hindari mengarahkan jawaban atau membela ide produk Anda.",
      "Gunakan pertanyaan terbuka: Bagaimana, Kapan, Siapa saja yang terlibat.",
      "Tutup sesi dengan menanyakan hal penting yang belum sempat ditanyakan.",
    ],
  },
  {
    id: "cust-3",
    category: "Sintesis Temuan",
    title: "Mengkodekan Verbatim Menjadi Tema & Peluang Produk",
    summary:
      "Setelah 5–10 wawancara dalam satu segmen, kelompokkan kutipan berdasarkan frekuensi masalah, intensitas dampak, dan kesediaan membayar.",
    takeaway:
      "Pisahkan antara keluhan permukaan (fitur) dan pekerjaan utama yang ingin dituntaskan pelanggan (Jobs-to-be-Done).",
    steps: [
      "Masukkan setiap kutipan kunci ke tab Customer Voice Analytics.",
      "Tandai sentimen dan tema berulang lintas responden.",
      "Ubah kebutuhan yang belum terlayani menjadi entri di Market Whitespace Mapper.",
    ],
  },
];

const TAB_META: Record<
  ResearchMarketIntelligenceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "competitor-registry": {
    title: "Competitor Registry",
    subtitle:
      "Basis data profil pesaing langsung dan tidak langsung, keunggulan inti, kelemahan, serta tingkat ancaman.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "competitive-positioning-matrix": {
    title: "Competitive Positioning Matrix",
    subtitle:
      "Peta posisi pesaing dalam 4 kuadran Harga vs Nilai Penawaran untuk menemukan ruang diferensiasi.",
    templateCode: "T01 2×2 Positioning Matrix",
  },
  "competitor-watch-dashboard": {
    title: "Competitor Watch Dashboard",
    subtitle:
      "Pantau pergerakan terbaru rival (harga, fitur, distribusi, kemitraan) beserta tingkat dampaknya.",
    templateCode: "T01 Dashboard & Watchlist",
  },
  "customer-persona-builder": {
    title: "Customer Persona Builder",
    subtitle:
      "Susun profil persona pelanggan berbasis riset nyata meliputi sasaran, hambatan, pemicu pembelian, dan kanal.",
    templateCode: "T02 Structured Profile Builder",
  },
  "voice-of-customer-analytics": {
    title: "Customer Voice Analytics",
    subtitle:
      "Kumpulkan dan sintesis kutipan suara pelanggan (VoC) lintas kanal berdasarkan tema dan sentimen.",
    templateCode: "T01 Sentiment & Theme Analytics",
  },
  "customer-interview-guide": {
    title: "Customer Interview Guide",
    subtitle:
      "Panduan protokol wawancara pelanggan anti-bias dari persiapan hingga sintesis Jobs-to-be-Done.",
    templateCode: "T26 Learning & Guide Player",
  },
  "market-whitespace-mapper": {
    title: "Market Whitespace Mapper",
    subtitle:
      "Petakan celah kebutuhan pasar yang belum terlayani oleh penawaran pesaing saat ini.",
    templateCode: "T02 Whitespace Canvas",
  },
  "opportunity-scoring-matrix": {
    title: "Opportunity Scoring Matrix",
    subtitle:
      "Bandingkan daya tarik pasar vs kelayakan eksekusi untuk memprioritaskan peluang paling bernilai.",
    templateCode: "T01 2×2 Opportunity Matrix",
  },
  "opportunity-pipeline": {
    title: "Opportunity Pipeline",
    subtitle:
      "Kelola alur validasi peluang dari identifikasi awal, riset, validasi pasar, hingga siap eksekusi.",
    templateCode: "T03 Stage Pipeline",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getPositionQuadrant(price: number, value: number): string {
  if (price >= 3 && value >= 3) return "Premium Leaders";
  if (price < 3 && value >= 3) return "High-Value Challengers";
  if (price >= 3 && value < 3) return "Overpriced / Vulnerable";
  return "Economy / Mass Market";
}

function getOppQuadrant(attr: number, feas: number): string {
  if (attr >= 3 && feas >= 3) return "Prioritas Utama";
  if (attr >= 3 && feas < 3) return "Taruhan Strategis";
  if (attr < 3 && feas >= 3) return "Quick Fill-In";
  return "Tunda / Evaluasi Ulang";
}

const OPP_STAGES: OppStage[] = [
  "Identifikasi",
  "Riset Awal",
  "Validasi Pasar",
  "Siap Eksekusi",
  "Ditunda",
];

export interface ResearchMarketIntelligenceAppProps {
  activeTab: ResearchMarketIntelligenceTab;
  onChangeTab: (tab: ResearchMarketIntelligenceTab) => void;
  onBackToHub: () => void;
}

export function ResearchMarketIntelligenceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchMarketIntelligenceAppProps) {
  const store = useResearchMarketIntelligenceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Competitor state
  const [cSearch, setCSearch] = useState("");
  const [cThreatFilter, setCThreatFilter] = useState("ALL");
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [isCreatingComp, setIsCreatingComp] = useState(false);
  const [cName, setCName] = useState("");
  const [cSeg, setCSeg] = useState("");
  const [cPrice, setCPrice] = useState(3);
  const [cValue, setCValue] = useState(3);
  const [cThreat, setCThreat] = useState<ThreatLevel>("Sedang");
  const [cStr, setCStr] = useState("");
  const [cWeak, setCWeak] = useState("");
  const [cMove, setCMove] = useState("");

  // Watch move state
  const [mvComp, setMvComp] = useState("");
  const [mvType, setMvType] = useState<CompetitorMoveLog["moveType"]>("Produk");
  const [mvSum, setMvSum] = useState("");
  const [mvImp, setMvImp] = useState<ThreatLevel>("Sedang");

  // Persona state
  const [pName, setPName] = useState("");
  const [pRole, setPRole] = useState("");
  const [pGoals, setPGoals] = useState("");
  const [pPains, setPPains] = useState("");
  const [pTrigger, setPTrigger] = useState("");
  const [pChannels, setPChannels] = useState("");
  const [pBudget, setPBudget] = useState("");

  // VoC state
  const [vTheme, setVTheme] = useState("");
  const [vChan, setVChan] = useState("");
  const [vSent, setVSent] = useState<VocSentiment>("Keluhan");
  const [vQuote, setVQuote] = useState("");

  // Opportunity / Whitespace state
  const [oTitle, setOTitle] = useState("");
  const [oNeed, setONeed] = useState("");
  const [oSeg, setOSeg] = useState("");
  const [oAttr, setOAttr] = useState(4);
  const [oFeas, setOFeas] = useState(3);
  const [oStage, setOStage] = useState<OppStage>("Identifikasi");
  const [oOwner, setOOwner] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "competitor-registry",
        label: `Competitors (${store.competitors.length})`,
        active: activeTab === "competitor-registry",
        onSelect: () => onChangeTab("competitor-registry"),
      },
      {
        id: "competitive-positioning-matrix",
        label: "Positioning Matrix",
        active: activeTab === "competitive-positioning-matrix",
        onSelect: () => onChangeTab("competitive-positioning-matrix"),
      },
      {
        id: "competitor-watch-dashboard",
        label: `Watchlist (${store.moves.length})`,
        active: activeTab === "competitor-watch-dashboard",
        onSelect: () => onChangeTab("competitor-watch-dashboard"),
      },
      {
        id: "customer-persona-builder",
        label: `Personas (${store.personas.length})`,
        active: activeTab === "customer-persona-builder",
        onSelect: () => onChangeTab("customer-persona-builder"),
      },
      {
        id: "voice-of-customer-analytics",
        label: `VoC (${store.vocs.length})`,
        active: activeTab === "voice-of-customer-analytics",
        onSelect: () => onChangeTab("voice-of-customer-analytics"),
      },
      {
        id: "customer-interview-guide",
        label: "Interview Guide",
        active: activeTab === "customer-interview-guide",
        onSelect: () => onChangeTab("customer-interview-guide"),
      },
      {
        id: "market-whitespace-mapper",
        label: `Whitespace (${store.opportunities.length})`,
        active: activeTab === "market-whitespace-mapper",
        onSelect: () => onChangeTab("market-whitespace-mapper"),
      },
      {
        id: "opportunity-scoring-matrix",
        label: "Opp Scoring",
        active: activeTab === "opportunity-scoring-matrix",
        onSelect: () => onChangeTab("opportunity-scoring-matrix"),
      },
      {
        id: "opportunity-pipeline",
        label: "Opp Pipeline",
        active: activeTab === "opportunity-pipeline",
        onSelect: () => onChangeTab("opportunity-pipeline"),
      },
    ],
    [
      activeTab,
      store.competitors.length,
      store.moves.length,
      store.personas.length,
      store.vocs.length,
      store.opportunities.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "competitor-registry", label: "Competitors", count: store.competitors.length },
      { id: "competitive-positioning-matrix", label: "Positioning" },
      { id: "competitor-watch-dashboard", label: "Watch", count: store.moves.length },
      { id: "customer-persona-builder", label: "Personas", count: store.personas.length },
      { id: "voice-of-customer-analytics", label: "VoC", count: store.vocs.length },
      { id: "customer-interview-guide", label: "Interview" },
      { id: "market-whitespace-mapper", label: "Whitespace", count: store.opportunities.length },
      { id: "opportunity-scoring-matrix", label: "Scoring" },
      { id: "opportunity-pipeline", label: "Pipeline" },
    ],
    [
      store.competitors.length,
      store.moves.length,
      store.personas.length,
      store.vocs.length,
      store.opportunities.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      competitors: store.competitors,
      moves: store.moves,
      personas: store.personas,
      vocs: store.vocs,
      opportunities: store.opportunities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-market-intelligence-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredComps = useMemo(() => {
    const q = cSearch.trim().toLowerCase();
    return store.competitors.filter((c) => {
      if (cThreatFilter !== "ALL" && c.threat !== cThreatFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.segment.toLowerCase().includes(q) ||
        c.strength.toLowerCase().includes(q)
      );
    });
  }, [store.competitors, cSearch, cThreatFilter]);

  const watchStats = useMemo(() => {
    const types: CompetitorMoveLog["moveType"][] = [
      "Harga",
      "Produk",
      "Distribusi",
      "Kemitraan",
      "Kampanye",
    ];
    const bars = types.map((t) => ({
      label: t,
      value: store.moves.filter((m) => m.moveType === t).length,
    }));
    const highImpact = store.moves.filter((m) => m.impact === "Tinggi").length;
    return { bars, highImpact };
  }, [store.moves]);

  const vocStats = useMemo(() => {
    const pos = store.vocs.filter((v) => v.sentiment === "Positif").length;
    const neu = store.vocs.filter((v) => v.sentiment === "Netral").length;
    const neg = store.vocs.filter((v) => v.sentiment === "Keluhan").length;
    const bars = [
      { label: "Positif", value: pos },
      { label: "Netral", value: neu },
      { label: "Keluhan", value: neg },
    ];
    return { total: store.vocs.length, pos, neu, neg, bars };
  }, [store.vocs]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchMarketIntelligenceTab)}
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
            title="Ekspor JSON Market Intelligence"
            aria-label="Ekspor JSON Market Intelligence"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Markets Intelligence"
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

      {/* TAB 1: COMPETITOR REGISTRY */}
      {activeTab === "competitor-registry" && (
        <T03MasterDetailShell
          items={filteredComps}
          selectedId={selectedCompId}
          onSelect={(id) => {
            setIsCreatingComp(false);
            setSelectedCompId(id);
          }}
          searchQuery={cSearch}
          onSearchChange={setCSearch}
          searchPlaceholder="Cari nama pesaing, segmen, atau keunggulan..."
          filterSlot={
            <select
              value={cThreatFilter}
              onChange={(e) => setCThreatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Ancaman</option>
              <option value="Tinggi">Tinggi</option>
              <option value="Sedang">Sedang</option>
              <option value="Rendah">Rendah</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingComp(true);
            setSelectedCompId(null);
          }}
          newLabel="Tambah Pesaing"
          emptyTitle="Belum ada pesaing terdaftar"
          emptyDesc="Catat pesaing langsung maupun tidak langsung beserta skor posisi harga, nilai penawaran, dan keunggulannya."
          renderRow={(c) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {c.segment} · Harga {c.priceScore}/5 · Nilai {c.valueScore}/5
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                Ancaman {c.threat}
              </span>
            </div>
          )}
          renderInspector={(c) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {c.segment} · Ancaman {c.threat} · {getPositionQuadrant(c.priceScore, c.valueScore)}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{c.name}</h3>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <p>
                  <span className="text-muted-foreground">Keunggulan Inti: </span>
                  {c.strength || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Kelemahan / Celah: </span>
                  {c.weakness || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Langkah Terbaru: </span>
                  {c.latestMove || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteCompetitor(c.id);
                  setSelectedCompId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Pesaing
              </button>
            </div>
          )}
          isCreating={isCreatingComp}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cName.trim()) return;
                const item: CompetitorRecord = {
                  id: uid("comp"),
                  name: cName.trim(),
                  segment: cSeg.trim() || "Utama",
                  priceScore: cPrice,
                  valueScore: cValue,
                  threat: cThreat,
                  strength: cStr.trim(),
                  weakness: cWeak.trim(),
                  latestMove: cMove.trim(),
                  updatedAt: todayIso(),
                };
                store.upsertCompetitor(item);
                setCName("");
                setCSeg("");
                setCStr("");
                setCWeak("");
                setCMove("");
                setIsCreatingComp(false);
                setSelectedCompId(item.id);
                setNotice("Profil pesaing berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Profil Pesaing</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Pesaing</label>
                <input
                  type="text"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Segmen</label>
                  <input
                    type="text"
                    value={cSeg}
                    onChange={(e) => setCSeg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tingkat Ancaman</label>
                  <select
                    value={cThreat}
                    onChange={(e) => setCThreat(e.target.value as ThreatLevel)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Posisi Harga ({cPrice}/5)</label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={cPrice}
                    onChange={(e) => setCPrice(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Nilai Penawaran ({cValue}/5)</label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={cValue}
                    onChange={(e) => setCValue(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Keunggulan Utama</label>
                <input
                  type="text"
                  value={cStr}
                  onChange={(e) => setCStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kelemahan / Celah</label>
                <input
                  type="text"
                  value={cWeak}
                  onChange={(e) => setCWeak(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Pesaing
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingComp(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: COMPETITIVE POSITIONING MATRIX */}
      {activeTab === "competitive-positioning-matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            "High-Value Challengers",
            "Premium Leaders",
            "Economy / Mass Market",
            "Overpriced / Vulnerable",
          ].map((quad) => {
            const list = store.competitors.filter(
              (c) => getPositionQuadrant(c.priceScore, c.valueScore) === quad
            );
            return (
              <div key={quad} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <h2 className="text-sm font-semibold text-foreground">{quad}</h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{list.length} pesaing</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">
                    Belum ada pesaing di kuadran ini. Tambahkan profil di tab Competitors.
                  </p>
                ) : (
                  <div className="divide-y divide-border/70">
                    {list.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">{c.name}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {c.segment} · Harga {c.priceScore}/5 · Nilai {c.valueScore}/5
                          </p>
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">{c.threat}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: COMPETITOR WATCH DASHBOARD */}
      {activeTab === "competitor-watch-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Pesaing Dipantau", value: `${store.competitors.length}`, sublabel: "Dari Competitor Registry" },
              { label: "Pergerakan Tercatat", value: `${store.moves.length}`, sublabel: "Log aktivitas rival" },
              {
                label: "Dampak Tinggi",
                value: `${watchStats.highImpact}`,
                sublabel: "Perlu respons strategis",
                tone: watchStats.highImpact > 0 ? "danger" : "default",
              },
              {
                label: "Pesaing Ancaman Tinggi",
                value: `${store.competitors.filter((c) => c.threat === "Tinggi").length}`,
                sublabel: "Prioritas pantauan",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Distribusi Jenis Pergerakan Rival"
                bars={watchStats.bars}
                emptyLabel="Belum ada pergerakan rival dicatat."
              />
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Log Sinyal Pergerakan ({store.moves.length})
                  </h3>
                </div>
                {store.moves.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada catatan pergerakan pesaing.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.moves.map((m) => (
                      <div key={m.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            {m.competitorName} · {m.moveType}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{m.summary}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums mt-1">
                            Dampak {m.impact} · {m.date}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteMove(m.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus log"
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
                if (!mvComp.trim() || !mvSum.trim()) return;
                store.addMove({
                  id: uid("mv"),
                  competitorName: mvComp.trim(),
                  moveType: mvType,
                  summary: mvSum.trim(),
                  impact: mvImp,
                  date: todayIso(),
                });
                setMvComp("");
                setMvSum("");
                setNotice("Sinyal pergerakan pesaing berhasil dicatat.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Pergerakan Rival</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Pesaing</label>
                <input
                  type="text"
                  value={mvComp}
                  onChange={(e) => setMvComp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <select
                    value={mvType}
                    onChange={(e) => setMvType(e.target.value as CompetitorMoveLog["moveType"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Produk">Produk</option>
                    <option value="Harga">Harga</option>
                    <option value="Distribusi">Distribusi</option>
                    <option value="Kemitraan">Kemitraan</option>
                    <option value="Kampanye">Kampanye</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Dampak</label>
                  <select
                    value={mvImp}
                    onChange={(e) => setMvImp(e.target.value as ThreatLevel)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Pergerakan</label>
                <textarea
                  rows={3}
                  value={mvSum}
                  onChange={(e) => setMvSum(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Sinyal
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMER PERSONA BUILDER */}
      {activeTab === "customer-persona-builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pName.trim()) return;
              store.upsertPersona({
                id: uid("per"),
                name: pName.trim(),
                roleOrSegment: pRole.trim() || "Segmen Inti",
                goals: pGoals.trim(),
                painPoints: pPains.trim(),
                buyingTrigger: pTrigger.trim(),
                channels: pChannels.trim(),
                budgetRange: pBudget.trim(),
              });
              setPName("");
              setPRole("");
              setPGoals("");
              setPPains("");
              setPTrigger("");
              setPChannels("");
              setPBudget("");
              setNotice("Persona pelanggan berhasil ditambahkan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Buat Persona Pelanggan</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Persona</label>
                <input
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Mis. Pemilik Usaha Kuliner"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Peran / Segmen</label>
                <input
                  type="text"
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Tujuan Utama (Jobs-to-be-Done)</label>
              <textarea
                rows={2}
                value={pGoals}
                onChange={(e) => setPGoals(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Hambatan & Keluhan Utama</label>
              <textarea
                rows={2}
                value={pPains}
                onChange={(e) => setPPains(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemicu Pembelian</label>
                <input
                  type="text"
                  value={pTrigger}
                  onChange={(e) => setPTrigger(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rentang Anggaran</label>
                <input
                  type="text"
                  value={pBudget}
                  onChange={(e) => setPBudget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Kanal Informasi & Pembelian</label>
              <input
                type="text"
                value={pChannels}
                onChange={(e) => setPChannels(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Persona
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {store.personas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
                Belum ada persona pelanggan tersimpan. Lengkapi formulir di sisi kiri untuk membuat persona pertama.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {store.personas.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                      <div>
                        <p className="text-sm font-bold text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.roleOrSegment} {p.budgetRange ? `· ${p.budgetRange}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deletePersona(p.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus persona"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {p.goals && (
                        <p>
                          <span className="text-muted-foreground">Tujuan: </span>
                          {p.goals}
                        </p>
                      )}
                      {p.painPoints && (
                        <p>
                          <span className="text-muted-foreground">Hambatan: </span>
                          {p.painPoints}
                        </p>
                      )}
                      {p.buyingTrigger && (
                        <p>
                          <span className="text-muted-foreground">Pemicu: </span>
                          {p.buyingTrigger}
                        </p>
                      )}
                      {p.channels && (
                        <p>
                          <span className="text-muted-foreground">Kanal: </span>
                          {p.channels}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: VOICE OF CUSTOMER ANALYTICS */}
      {activeTab === "voice-of-customer-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Kutipan VoC", value: `${vocStats.total}`, sublabel: "Seluruh kanal" },
              { label: "Sentimen Positif", value: `${vocStats.pos}`, tone: vocStats.pos > 0 ? "positive" : "default" },
              { label: "Sentimen Netral", value: `${vocStats.neu}` },
              { label: "Keluhan / Friksi", value: `${vocStats.neg}`, tone: vocStats.neg > 0 ? "danger" : "default" },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Distribusi Sentimen Suara Pelanggan"
                bars={vocStats.bars}
                emptyLabel="Belum ada kutipan VoC tercatat."
              />
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Arsip Kutipan Pelanggan ({store.vocs.length})
                  </h3>
                </div>
                {store.vocs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada catatan suara pelanggan.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.vocs.map((v) => (
                      <div key={v.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {v.theme} · {v.sentiment}
                          </p>
                          <p className="text-xs text-foreground/90 mt-1 italic">
                            &ldquo;{v.quote}&rdquo;
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums mt-1">
                            Kanal {v.channel} · {v.date}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteVoc(v.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus VoC"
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
                if (!vTheme.trim() || !vQuote.trim()) return;
                store.addVoc({
                  id: uid("voc"),
                  theme: vTheme.trim(),
                  channel: vChan.trim() || "Wawancara",
                  sentiment: vSent,
                  quote: vQuote.trim(),
                  date: todayIso(),
                });
                setVTheme("");
                setVQuote("");
                setNotice("Kutipan Voice of Customer berhasil disimpan.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Suara Pelanggan (VoC)</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tema / Topik</label>
                <input
                  type="text"
                  value={vTheme}
                  onChange={(e) => setVTheme(e.target.value)}
                  placeholder="Contoh: Kecepatan Onboarding"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kanal Sumber</label>
                  <input
                    type="text"
                    value={vChan}
                    onChange={(e) => setVChan(e.target.value)}
                    placeholder="Wawancara / Survei / CS"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Sentimen</label>
                  <select
                    value={vSent}
                    onChange={(e) => setVSent(e.target.value as VocSentiment)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Positif">Positif</option>
                    <option value="Netral">Netral</option>
                    <option value="Keluhan">Keluhan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kutipan Verbatim</label>
                <textarea
                  rows={3}
                  value={vQuote}
                  onChange={(e) => setVQuote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Kutipan VoC
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: CUSTOMER INTERVIEW GUIDE */}
      {activeTab === "customer-interview-guide" && (
        <T26CoursePlayer
          lessons={INTERVIEW_GUIDE_LESSONS}
          completedIds={store.completedGuideIds}
          onToggleComplete={store.toggleGuideComplete}
        />
      )}

      {/* TAB 7: MARKET WHITESPACE MAPPER */}
      {activeTab === "market-whitespace-mapper" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!oTitle.trim()) return;
              store.upsertOpportunity({
                id: uid("opp"),
                title: oTitle.trim(),
                unmetNeed: oNeed.trim(),
                targetSegment: oSeg.trim() || "Segmen Umum",
                attractiveness: oAttr,
                feasibility: oFeas,
                stage: oStage,
                owner: oOwner.trim() || "Tim Riset",
                updatedAt: todayIso(),
              });
              setOTitle("");
              setONeed("");
              setOSeg("");
              setNotice("Celah pasar (whitespace) berhasil ditambahkan dan tersambung ke Opportunity Scoring & Pipeline.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Petakan Celah Pasar (Whitespace)</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nama Peluang / Celah</label>
              <input
                type="text"
                value={oTitle}
                onChange={(e) => setOTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Segmen Belum Terlayani</label>
              <input
                type="text"
                value={oSeg}
                onChange={(e) => setOSeg(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Kebutuhan yang Belum Terpenuhi</label>
              <textarea
                rows={3}
                value={oNeed}
                onChange={(e) => setONeed(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Daya Tarik ({oAttr}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={oAttr}
                  onChange={(e) => setOAttr(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kelayakan ({oFeas}/5)</label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={oFeas}
                  onChange={(e) => setOFeas(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tahap Validasi</label>
                <select
                  value={oStage}
                  onChange={(e) => setOStage(e.target.value as OppStage)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  {OPP_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">PIC</label>
                <input
                  type="text"
                  value={oOwner}
                  onChange={(e) => setOOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Peluang Whitespace
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Daftar Celah Pasar ({store.opportunities.length})
              </h3>
            </div>
            {store.opportunities.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada celah pasar yang dipetakan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.opportunities.map((o) => (
                  <div key={o.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{o.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                        {o.targetSegment} · Daya Tarik {o.attractiveness}/5 · Kelayakan {o.feasibility}/5 · {o.stage}
                      </p>
                      {o.unmetNeed && (
                        <p className="text-xs text-foreground/85 mt-1">{o.unmetNeed}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteOpportunity(o.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus peluang"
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

      {/* TAB 8: OPPORTUNITY SCORING MATRIX */}
      {activeTab === "opportunity-scoring-matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            "Prioritas Utama",
            "Taruhan Strategis",
            "Quick Fill-In",
            "Tunda / Evaluasi Ulang",
          ].map((quad) => {
            const list = store.opportunities.filter(
              (o) => getOppQuadrant(o.attractiveness, o.feasibility) === quad
            );
            return (
              <div key={quad} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <h2 className="text-sm font-semibold text-foreground">{quad}</h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{list.length} peluang</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">
                    Belum ada peluang di kuadran ini.
                  </p>
                ) : (
                  <div className="divide-y divide-border/70">
                    {list.map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">{o.title}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Skor {o.attractiveness * o.feasibility}/25 · {o.targetSegment} · {o.stage}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 9: OPPORTUNITY PIPELINE */}
      {activeTab === "opportunity-pipeline" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border/70">
            <h2 className="text-sm font-semibold text-foreground">
              Alur Validasi Peluang ({store.opportunities.length})
            </h2>
          </div>
          {store.opportunities.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Belum ada peluang di pipeline. Tambahkan peluang baru pada tab Whitespace.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {store.opportunities.map((o) => (
                <div
                  key={o.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{o.title}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {o.targetSegment} · PIC {o.owner} · Skor {o.attractiveness * o.feasibility}/25
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={o.stage}
                      onChange={(e) =>
                        store.updateOpportunityStage(o.id, e.target.value as OppStage)
                      }
                      className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                    >
                      {OPP_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => store.deleteOpportunity(o.id)}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus peluang"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
