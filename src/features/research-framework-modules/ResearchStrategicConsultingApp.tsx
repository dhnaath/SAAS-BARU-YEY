import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, CheckSquare, Copy, Download, Plus, Square, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchStrategicConsultingTab =
  | "client-background-dossier"
  | "client-discovery-workflow"
  | "engagement-brief-template"
  | "strategic-options-evaluator"
  | "strategic-evidence-dashboard"
  | "advisory-recommendation-workflow";

interface ClientDossier {
  id: string;
  companyName: string;
  industry: string;
  keySponsor: string;
  businessModel: string;
  coreChallenges: string;
  recentNews: string;
  updatedAt: string;
}

interface DiscoveryStep {
  id: string;
  clientName: string;
  phase: "Desk Research" | "Stakeholder Interview" | "Data Request" | "Hypothesis Alignment";
  task: string;
  owner: string;
  done: boolean;
}

interface EngagementBriefDoc {
  id: string;
  title: string;
  clientName: string;
  body: string;
  updatedAt: string;
}

interface StrategicOption {
  id: string;
  name: string;
  strategicFit: number; // 1-5
  financialImpact: number; // 1-5
  executionEase: number; // 1-5
  riskControl: number; // 1-5
  rationale: string;
}

interface EvidenceItem {
  id: string;
  hypothesis: string;
  source: string;
  status: "Terdukung" | "Sebagian" | "Terbantah" | "Investigasi";
  summary: string;
}

type AdvisoryStage = "Draft" | "Peer Challenge" | "Sponsor Review" | "Approved";

interface AdvisoryRecommendation {
  id: string;
  title: string;
  linkedOption: string;
  expectedImpact: string;
  stage: AdvisoryStage;
  owner: string;
  updatedAt: string;
}

interface ResearchStrategicConsultingState {
  dossiers: ClientDossier[];
  discoverySteps: DiscoveryStep[];
  briefs: EngagementBriefDoc[];
  options: StrategicOption[];
  evidences: EvidenceItem[];
  recommendations: AdvisoryRecommendation[];

  upsertDossier: (d: ClientDossier) => void;
  deleteDossier: (id: string) => void;
  addDiscoveryStep: (s: DiscoveryStep) => void;
  toggleDiscoveryStep: (id: string) => void;
  deleteDiscoveryStep: (id: string) => void;
  upsertBrief: (b: EngagementBriefDoc) => void;
  deleteBrief: (id: string) => void;
  addOption: (o: StrategicOption) => void;
  deleteOption: (id: string) => void;
  addEvidence: (e: EvidenceItem) => void;
  deleteEvidence: (id: string) => void;
  addRecommendation: (r: AdvisoryRecommendation) => void;
  updateRecommendationStage: (id: string, stage: AdvisoryStage) => void;
  deleteRecommendation: (id: string) => void;
}

const useResearchStrategicConsultingStore = create<ResearchStrategicConsultingState>()(
  persist(
    (set) => ({
      dossiers: [],
      discoverySteps: [],
      briefs: [],
      options: [],
      evidences: [],
      recommendations: [],

      upsertDossier: (d) =>
        set((s) => ({
          dossiers: s.dossiers.some((x) => x.id === d.id)
            ? s.dossiers.map((x) => (x.id === d.id ? d : x))
            : [d, ...s.dossiers],
        })),
      deleteDossier: (id) =>
        set((s) => ({ dossiers: s.dossiers.filter((x) => x.id !== id) })),
      addDiscoveryStep: (st) =>
        set((s) => ({ discoverySteps: [st, ...s.discoverySteps] })),
      toggleDiscoveryStep: (id) =>
        set((s) => ({
          discoverySteps: s.discoverySteps.map((x) =>
            x.id === id ? { ...x, done: !x.done } : x
          ),
        })),
      deleteDiscoveryStep: (id) =>
        set((s) => ({
          discoverySteps: s.discoverySteps.filter((x) => x.id !== id),
        })),
      upsertBrief: (b) =>
        set((s) => ({
          briefs: s.briefs.some((x) => x.id === b.id)
            ? s.briefs.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.briefs],
        })),
      deleteBrief: (id) =>
        set((s) => ({ briefs: s.briefs.filter((x) => x.id !== id) })),
      addOption: (o) => set((s) => ({ options: [o, ...s.options] })),
      deleteOption: (id) =>
        set((s) => ({ options: s.options.filter((x) => x.id !== id) })),
      addEvidence: (ev) => set((s) => ({ evidences: [ev, ...s.evidences] })),
      deleteEvidence: (id) =>
        set((s) => ({ evidences: s.evidences.filter((x) => x.id !== id) })),
      addRecommendation: (r) =>
        set((s) => ({ recommendations: [r, ...s.recommendations] })),
      updateRecommendationStage: (id, stage) =>
        set((s) => ({
          recommendations: s.recommendations.map((x) =>
            x.id === id ? { ...x, stage, updatedAt: todayIso() } : x
          ),
        })),
      deleteRecommendation: (id) =>
        set((s) => ({
          recommendations: s.recommendations.filter((x) => x.id !== id),
        })),
    }),
    {
      name: "research_strategic_consulting_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const ENGAGEMENT_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "scq-brief",
    label: "Engagement Brief (Struktur SCQ)",
    title: "Engagement Brief: Konteks & Lingkup Penugasan",
    body: [
      "1. Situation (Kondisi Klien Saat Ini)",
      "Uraikan posisi bisnis, struktur pendapatan, dan perubahan lingkungan terkini.",
      "",
      "2. Complication (Tantangan / Pemicu Penugasan)",
      "Jelaskan hambatan utama atau kesenjangan kinerja yang mendorong kebutuhan penugasan.",
      "",
      "3. Governing Question (Pertanyaan Keputusan Utama)",
      "Rumuskan satu pertanyaan inti yang harus dijawab oleh rekomendasi akhir.",
      "",
      "4. Ruang Lingkup, Deliverable & Tata Kelola",
      "- Daftar deliverable utama, pemangku kepentingan kunci, dan jadwal steering committee.",
    ].join("\n"),
  },
  {
    key: "turnaround",
    label: "Brief Transformasi & Efisiensi",
    title: "Engagement Brief: Evaluasi Kinerja & Transformasi",
    body: [
      "1. Sasaran Perbaikan Kinerja",
      "Target margin, arus kas, atau kecepatan siklus operasional.",
      "",
      "2. Area Fokus Diagnosis",
      "Komersial, rantai pasok, organisasi, dan struktur biaya.",
      "",
      "3. Permintaan Data Awal (Initial Data Request)",
      "Laporan keuangan 3 tahun, struktur organisasi, dan KPI bulanan.",
    ].join("\n"),
  },
];

const ADVISORY_STAGES: AdvisoryStage[] = [
  "Draft",
  "Peer Challenge",
  "Sponsor Review",
  "Approved",
];

const TAB_META: Record<
  ResearchStrategicConsultingTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "client-background-dossier": {
    title: "Client Background Dossier",
    subtitle:
      "Profil komprehensif perusahaan klien mencakup model bisnis, sponsor utama, tantangan inti, dan perkembangan mutakhir.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "client-discovery-workflow": {
    title: "Client Discovery Workflow",
    subtitle:
      "Kelola alur discovery pra-penugasan dari desk research, wawancara pemangku, permintaan data, hingga penyelarasan hipotesis.",
    templateCode: "T03 Discovery Checklist",
  },
  "engagement-brief-template": {
    title: "Engagement Brief Template",
    subtitle:
      "Susun dokumen ringkasan konteks awal penugasan klien berstruktur SCQ (Situation, Complication, Question).",
    templateCode: "T02 Document Editor",
  },
  "strategic-options-evaluator": {
    title: "Strategic Options Evaluator",
    subtitle:
      "Bandingkan opsi strategis berdasarkan kesesuaian strategi, dampak finansial, kemudahan eksekusi, dan kendali risiko.",
    templateCode: "T01 Weighted Options Matrix",
  },
  "strategic-evidence-dashboard": {
    title: "Strategic Evidence Dashboard",
    subtitle:
      "Pantau keterkaitan bukti riset terhadap hipotesis konsultasi agar setiap rekomendasi berdiri di atas data terverifikasi.",
    templateCode: "T01 Evidence Dashboard",
  },
  "advisory-recommendation-workflow": {
    title: "Advisory Recommendation Workflow",
    subtitle:
      "Kelola proses validasi rekomendasi konsultasi mulai dari draf, peer challenge, tinjauan sponsor, hingga disetujui.",
    templateCode: "T03 Approval Workflow",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface ResearchStrategicConsultingAppProps {
  activeTab: ResearchStrategicConsultingTab;
  onChangeTab: (tab: ResearchStrategicConsultingTab) => void;
  onBackToHub: () => void;
}

export function ResearchStrategicConsultingApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchStrategicConsultingAppProps) {
  const store = useResearchStrategicConsultingStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Client Dossier state
  const [dSearch, setDSearch] = useState("");
  const [selectedDId, setSelectedDId] = useState<string | null>(null);
  const [isCreatingD, setIsCreatingD] = useState(false);
  const [dCompany, setDCompany] = useState("");
  const [dInd, setDInd] = useState("");
  const [dSponsor, setDSponsor] = useState("");
  const [dModel, setDModel] = useState("");
  const [dChal, setDChal] = useState("");
  const [dNews, setDNews] = useState("");

  // Discovery Workflow state
  const [dsClient, setDsClient] = useState("");
  const [dsPhase, setDsPhase] = useState<DiscoveryStep["phase"]>("Desk Research");
  const [dsTask, setDsTask] = useState("");
  const [dsOwner, setDsOwner] = useState("");

  // Brief state
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(null);
  const [ebTitle, setEbTitle] = useState("");
  const [ebClient, setEbClient] = useState("");
  const [ebBody, setEbBody] = useState("");
  const [copiedEb, setCopiedEb] = useState(false);

  // Strategic Options state
  const [opName, setOpName] = useState("");
  const [opFit, setOpFit] = useState(4);
  const [opFin, setOpFin] = useState(4);
  const [opEase, setOpEase] = useState(3);
  const [opRisk, setOpRisk] = useState(3);
  const [opRat, setOpRat] = useState("");

  // Evidence state
  const [evHyp, setEvHyp] = useState("");
  const [evSrc, setEvSrc] = useState("");
  const [evStat, setEvStat] = useState<EvidenceItem["status"]>("Terdukung");
  const [evSum, setEvSum] = useState("");

  // Advisory Recommendation state
  const [recTitle, setRecTitle] = useState("");
  const [recOpt, setRecOpt] = useState("");
  const [recImp, setRecImp] = useState("");
  const [recOwner, setRecOwner] = useState("");
  const [recStage, setRecStage] = useState<AdvisoryStage>("Draft");

  const shellSections = useMemo(
    () => [
      {
        id: "client-background-dossier",
        label: `Client Dossier (${store.dossiers.length})`,
        active: activeTab === "client-background-dossier",
        onSelect: () => onChangeTab("client-background-dossier"),
      },
      {
        id: "client-discovery-workflow",
        label: `Discovery (${store.discoverySteps.length})`,
        active: activeTab === "client-discovery-workflow",
        onSelect: () => onChangeTab("client-discovery-workflow"),
      },
      {
        id: "engagement-brief-template",
        label: `Engagement Brief (${store.briefs.length})`,
        active: activeTab === "engagement-brief-template",
        onSelect: () => onChangeTab("engagement-brief-template"),
      },
      {
        id: "strategic-options-evaluator",
        label: `Options (${store.options.length})`,
        active: activeTab === "strategic-options-evaluator",
        onSelect: () => onChangeTab("strategic-options-evaluator"),
      },
      {
        id: "strategic-evidence-dashboard",
        label: `Evidence (${store.evidences.length})`,
        active: activeTab === "strategic-evidence-dashboard",
        onSelect: () => onChangeTab("strategic-evidence-dashboard"),
      },
      {
        id: "advisory-recommendation-workflow",
        label: `Recommendations (${store.recommendations.length})`,
        active: activeTab === "advisory-recommendation-workflow",
        onSelect: () => onChangeTab("advisory-recommendation-workflow"),
      },
    ],
    [
      activeTab,
      store.dossiers.length,
      store.discoverySteps.length,
      store.briefs.length,
      store.options.length,
      store.evidences.length,
      store.recommendations.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "client-background-dossier", label: "Dossier", count: store.dossiers.length },
      { id: "client-discovery-workflow", label: "Discovery", count: store.discoverySteps.length },
      { id: "engagement-brief-template", label: "Brief", count: store.briefs.length },
      { id: "strategic-options-evaluator", label: "Options", count: store.options.length },
      { id: "strategic-evidence-dashboard", label: "Evidence", count: store.evidences.length },
      { id: "advisory-recommendation-workflow", label: "Advisory", count: store.recommendations.length },
    ],
    [
      store.dossiers.length,
      store.discoverySteps.length,
      store.briefs.length,
      store.options.length,
      store.evidences.length,
      store.recommendations.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      dossiers: store.dossiers,
      discoverySteps: store.discoverySteps,
      briefs: store.briefs,
      options: store.options,
      evidences: store.evidences,
      recommendations: store.recommendations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-strategic-consulting-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredDossiers = useMemo(() => {
    const q = dSearch.trim().toLowerCase();
    return store.dossiers.filter((d) => {
      if (!q) return true;
      return (
        d.companyName.toLowerCase().includes(q) ||
        d.industry.toLowerCase().includes(q) ||
        d.keySponsor.toLowerCase().includes(q)
      );
    });
  }, [store.dossiers, dSearch]);

  const rankedOptions = useMemo(() => {
    return [...store.options]
      .map((o) => ({
        ...o,
        weightedScore: Number(
          (o.strategicFit * 0.3 + o.financialImpact * 0.3 + o.executionEase * 0.2 + o.riskControl * 0.2).toFixed(2)
        ),
      }))
      .sort((a, b) => b.weightedScore - a.weightedScore);
  }, [store.options]);

  const evidenceStats = useMemo(() => {
    const total = store.evidences.length;
    const supported = store.evidences.filter((e) => e.status === "Terdukung").length;
    const partial = store.evidences.filter((e) => e.status === "Sebagian").length;
    const refuted = store.evidences.filter((e) => e.status === "Terbantah").length;
    const pending = store.evidences.filter((e) => e.status === "Investigasi").length;
    const pct = total > 0 ? Math.round((supported / total) * 100) : 0;
    const bars = [
      { label: "Terdukung", value: supported },
      { label: "Sebagian", value: partial },
      { label: "Investigasi", value: pending },
      { label: "Terbantah", value: refuted },
    ];
    return { total, supported, partial, refuted, pending, pct, bars };
  }, [store.evidences]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchStrategicConsultingTab)}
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
            title="Ekspor JSON Strategic Consulting"
            aria-label="Ekspor JSON Strategic Consulting"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Strategic Consulting"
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

      {/* TAB 1: CLIENT BACKGROUND DOSSIER */}
      {activeTab === "client-background-dossier" && (
        <T03MasterDetailShell
          items={filteredDossiers}
          selectedId={selectedDId}
          onSelect={(id) => {
            setIsCreatingD(false);
            setSelectedDId(id);
          }}
          searchQuery={dSearch}
          onSearchChange={setDSearch}
          searchPlaceholder="Cari perusahaan klien, sektor industri, atau sponsor..."
          onNewClick={() => {
            setIsCreatingD(true);
            setSelectedDId(null);
          }}
          newLabel="Tambah Dossier Klien"
          emptyTitle="Belum ada dossier klien tersimpan"
          emptyDesc="Dokumentasikan latar belakang perusahaan klien, model bisnis, sponsor, serta isu utamanya sebelum kick-off."
          renderRow={(d) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{d.companyName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {d.industry} · Sponsor {d.keySponsor || "-"}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {d.updatedAt}
              </span>
            </div>
          )}
          renderInspector={(d) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {d.industry} · Diperbarui {d.updatedAt}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{d.companyName}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sponsor Utama: {d.keySponsor || "-"}
                </p>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <p>
                  <span className="text-muted-foreground">Model Bisnis: </span>
                  {d.businessModel || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Tantangan Inti: </span>
                  {d.coreChallenges || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Perkembangan Terbaru: </span>
                  {d.recentNews || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteDossier(d.id);
                  setSelectedDId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Dossier
              </button>
            </div>
          )}
          isCreating={isCreatingD}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dCompany.trim()) return;
                const item: ClientDossier = {
                  id: uid("dos"),
                  companyName: dCompany.trim(),
                  industry: dInd.trim() || "Umum",
                  keySponsor: dSponsor.trim(),
                  businessModel: dModel.trim(),
                  coreChallenges: dChal.trim(),
                  recentNews: dNews.trim(),
                  updatedAt: todayIso(),
                };
                store.upsertDossier(item);
                setDCompany("");
                setDInd("");
                setDSponsor("");
                setDModel("");
                setDChal("");
                setDNews("");
                setIsCreatingD(false);
                setSelectedDId(item.id);
                setNotice("Dossier latar belakang klien berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Dossier Klien</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Perusahaan / Klien</label>
                <input
                  type="text"
                  value={dCompany}
                  onChange={(e) => setDCompany(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Industri</label>
                  <input
                    type="text"
                    value={dInd}
                    onChange={(e) => setDInd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Sponsor Utama</label>
                  <input
                    type="text"
                    value={dSponsor}
                    onChange={(e) => setDSponsor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Model Bisnis</label>
                <textarea
                  rows={2}
                  value={dModel}
                  onChange={(e) => setDModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tantangan Inti</label>
                <textarea
                  rows={2}
                  value={dChal}
                  onChange={(e) => setDChal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Berita / Perubahan Terakhir</label>
                <input
                  type="text"
                  value={dNews}
                  onChange={(e) => setDNews(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Dossier
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingD(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: CLIENT DISCOVERY WORKFLOW */}
      {activeTab === "client-discovery-workflow" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dsTask.trim()) return;
              store.addDiscoveryStep({
                id: uid("disc"),
                clientName: dsClient.trim() || "Klien Aktif",
                phase: dsPhase,
                task: dsTask.trim(),
                owner: dsOwner.trim() || "Konsultan",
                done: false,
              });
              setDsTask("");
              setNotice("Langkah discovery berhasil ditambahkan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Tambah Langkah Discovery</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Klien</label>
                <input
                  type="text"
                  value={dsClient}
                  onChange={(e) => setDsClient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Fase Discovery</label>
                <select
                  value={dsPhase}
                  onChange={(e) => setDsPhase(e.target.value as DiscoveryStep["phase"])}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Desk Research">Desk Research</option>
                  <option value="Stakeholder Interview">Stakeholder Interview</option>
                  <option value="Data Request">Data Request</option>
                  <option value="Hypothesis Alignment">Hypothesis Alignment</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Aktivitas / Permintaan Data</label>
              <input
                type="text"
                value={dsTask}
                onChange={(e) => setDsTask(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">PIC</label>
              <input
                type="text"
                value={dsOwner}
                onChange={(e) => setDsOwner(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Tambahkan Langkah
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Checklist Alur Discovery ({store.discoverySteps.filter((s) => s.done).length}/{store.discoverySteps.length})
              </h3>
            </div>
            {store.discoverySteps.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada langkah discovery klien.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.discoverySteps.map((st) => (
                  <div key={st.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => store.toggleDiscoveryStep(st.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {st.done ? (
                        <CheckSquare className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${st.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                          {st.task}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {st.clientName} · {st.phase} · PIC {st.owner}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteDiscoveryStep(st.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus langkah"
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

      {/* TAB 3: ENGAGEMENT BRIEF TEMPLATE */}
      {activeTab === "engagement-brief-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Engagement Brief</p>
              {ENGAGEMENT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setEbTitle(tpl.title);
                    setEbBody(tpl.body);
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
                  Brief Tersimpan ({store.briefs.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setEbTitle("");
                    setEbClient("");
                    setEbBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.briefs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada Engagement Brief tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.briefs.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        setSelectedBriefId(b.id);
                        setEbTitle(b.title);
                        setEbClient(b.clientName);
                        setEbBody(b.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedBriefId === b.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{b.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {b.clientName} · {b.updatedAt}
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
              if (!ebTitle.trim()) return;
              const id = selectedBriefId ?? uid("eb");
              store.upsertBrief({
                id,
                title: ebTitle.trim(),
                clientName: ebClient.trim() || "Klien",
                body: ebBody,
                updatedAt: todayIso(),
              });
              setSelectedBriefId(id);
              setNotice("Engagement Brief berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Engagement Brief</label>
                <input
                  type="text"
                  value={ebTitle}
                  onChange={(e) => setEbTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Klien</label>
                <input
                  type="text"
                  value={ebClient}
                  onChange={(e) => setEbClient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Ringkasan Konteks</label>
              <textarea
                rows={14}
                value={ebBody}
                onChange={(e) => setEbBody(e.target.value)}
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
                  navigator.clipboard?.writeText(`${ebTitle}\n\n${ebBody}`);
                  setCopiedEb(true);
                  setTimeout(() => setCopiedEb(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedEb ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedEb ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: STRATEGIC OPTIONS EVALUATOR */}
      {activeTab === "strategic-options-evaluator" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!opName.trim()) return;
              store.addOption({
                id: uid("opt"),
                name: opName.trim(),
                strategicFit: opFit,
                financialImpact: opFin,
                executionEase: opEase,
                riskControl: opRisk,
                rationale: opRat.trim(),
              });
              setOpName("");
              setOpRat("");
              setNotice("Opsi strategis berhasil dievaluasi dan diperingkat.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">
              Evaluasi Opsi Strategis (Bobot 30/30/20/20)
            </h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nama Opsi Strategis</label>
              <input
                type="text"
                value={opName}
                onChange={(e) => setOpName(e.target.value)}
                placeholder="Contoh: Ekspansi Kanal B2B / Akuisisi Pemasok"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            {[
              { label: "Kesesuaian Strategi (30%)", val: opFit, set: setOpFit },
              { label: "Dampak Finansial (30%)", val: opFin, set: setOpFin },
              { label: "Kemudahan Eksekusi (20%)", val: opEase, set: setOpEase },
              { label: "Kendali Risiko (20%)", val: opRisk, set: setOpRisk },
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
              <label className="block text-xs text-muted-foreground mb-1">Alasan & Asumsi Kunci</label>
              <textarea
                rows={2}
                value={opRat}
                onChange={(e) => setOpRat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Tambahkan Opsi
            </button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            <T01SvgBarChart
              title="Peringkat Skor Tertimbang Opsi Strategis (Skala 5)"
              bars={rankedOptions.slice(0, 8).map((o) => ({
                label: o.name.slice(0, 12),
                value: o.weightedScore,
                displayValue: o.weightedScore.toFixed(2),
              }))}
              emptyLabel="Tambahkan opsi strategis di panel kiri untuk membandingkan skor tertimbangnya."
            />
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Peringkat Opsi ({rankedOptions.length})
                </h3>
              </div>
              {rankedOptions.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada opsi strategis dievaluasi.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {rankedOptions.map((o, idx) => (
                    <div key={o.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          #{idx + 1} · {o.name}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          Skor {o.weightedScore.toFixed(2)}/5 · Fit {o.strategicFit} · Fin {o.financialImpact} · Ease {o.executionEase} · Risk {o.riskControl}
                        </p>
                        {o.rationale && (
                          <p className="text-xs text-foreground/85 mt-1">{o.rationale}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteOption(o.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus opsi"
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

      {/* TAB 5: STRATEGIC EVIDENCE DASHBOARD */}
      {activeTab === "strategic-evidence-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Bukti Riset", value: `${evidenceStats.total}` },
              {
                label: "Hipotesis Terdukung",
                value: `${evidenceStats.supported}`,
                tone: evidenceStats.supported > 0 ? "positive" : "default",
              },
              { label: "Masih Investigasi", value: `${evidenceStats.pending}` },
              {
                label: "Terbantah",
                value: `${evidenceStats.refuted}`,
                tone: evidenceStats.refuted > 0 ? "danger" : "default",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Status Validasi Bukti"
                  bars={evidenceStats.bars}
                  emptyLabel="Belum ada bukti riset dicatat."
                />
                <T01SvgDonutChart
                  title="Tingkat Dukungan Bukti"
                  pct={evidenceStats.pct}
                  centerLabel="Terdukung"
                  legend={[
                    { label: "Terdukung Penuh", value: `${evidenceStats.supported}` },
                    { label: "Sebagian", value: `${evidenceStats.partial}` },
                    { label: "Terbantah", value: `${evidenceStats.refuted}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/70">
                  <h3 className="text-sm font-semibold text-foreground">
                    Log Bukti Strategis ({store.evidences.length})
                  </h3>
                </div>
                {store.evidences.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada catatan bukti strategis.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.evidences.map((ev) => (
                      <div key={ev.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">{ev.hypothesis}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Status {ev.status} · Sumber {ev.source}
                          </p>
                          {ev.summary && (
                            <p className="text-xs text-foreground/85 mt-1">{ev.summary}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteEvidence(ev.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus bukti"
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
                if (!evHyp.trim()) return;
                store.addEvidence({
                  id: uid("ev"),
                  hypothesis: evHyp.trim(),
                  source: evSrc.trim() || "Riset Lapangan",
                  status: evStat,
                  summary: evSum.trim(),
                });
                setEvHyp("");
                setEvSrc("");
                setEvSum("");
                setNotice("Bukti pendukung hipotesis berhasil dicatat.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Bukti Riset Strategis</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Hipotesis yang Diuji</label>
                <input
                  type="text"
                  value={evHyp}
                  onChange={(e) => setEvHyp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Sumber Bukti</label>
                  <input
                    type="text"
                    value={evSrc}
                    onChange={(e) => setEvSrc(e.target.value)}
                    placeholder="Wawancara / Data ERP"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Status Bukti</label>
                  <select
                    value={evStat}
                    onChange={(e) => setEvStat(e.target.value as EvidenceItem["status"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Terdukung">Terdukung</option>
                    <option value="Sebagian">Sebagian</option>
                    <option value="Investigasi">Investigasi</option>
                    <option value="Terbantah">Terbantah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Temuan</label>
                <textarea
                  rows={3}
                  value={evSum}
                  onChange={(e) => setEvSum(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Bukti
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: ADVISORY RECOMMENDATION WORKFLOW */}
      {activeTab === "advisory-recommendation-workflow" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!recTitle.trim()) return;
              store.addRecommendation({
                id: uid("rec"),
                title: recTitle.trim(),
                linkedOption: recOpt.trim(),
                expectedImpact: recImp.trim(),
                stage: recStage,
                owner: recOwner.trim() || "Tim Konsultan",
                updatedAt: todayIso(),
              });
              setRecTitle("");
              setRecOpt("");
              setRecImp("");
              setNotice("Rekomendasi konsultasi berhasil ditambahkan ke alur persetujuan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Usulkan Rekomendasi Konsultasi</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Rekomendasi</label>
              <input
                type="text"
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tautan Opsi Strategis</label>
                <input
                  type="text"
                  value={recOpt}
                  onChange={(e) => setRecOpt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tahap Validasi</label>
                <select
                  value={recStage}
                  onChange={(e) => setRecStage(e.target.value as AdvisoryStage)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  {ADVISORY_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Estimasi Dampak Bisnis</label>
              <input
                type="text"
                value={recImp}
                onChange={(e) => setRecImp(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Penanggung Jawab</label>
              <input
                type="text"
                value={recOwner}
                onChange={(e) => setRecOwner(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Rekomendasi
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Alur Validasi Rekomendasi ({store.recommendations.length})
              </h3>
            </div>
            {store.recommendations.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada rekomendasi konsultasi dalam alur persetujuan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.recommendations.map((r) => (
                  <div
                    key={r.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{r.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {r.linkedOption || "Umum"} · PIC {r.owner} · {r.updatedAt}
                      </p>
                      {r.expectedImpact && (
                        <p className="text-xs text-foreground/85 mt-1">
                          Dampak: {r.expectedImpact}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={r.stage}
                        onChange={(e) =>
                          store.updateRecommendationStage(r.id, e.target.value as AdvisoryStage)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                      >
                        {ADVISORY_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => store.deleteRecommendation(r.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus rekomendasi"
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
