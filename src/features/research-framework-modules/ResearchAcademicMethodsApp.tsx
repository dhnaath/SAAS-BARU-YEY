import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, CheckSquare, Copy, Download, Plus, Square, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T03MasterDetailShell,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchAcademicMethodsTab =
  | "hypothesis-formulation-canvas"
  | "research-proposal-template"
  | "sampling-size-calculator"
  | "methodology-selection-guide"
  | "instrument-validation-checklist"
  | "literature-synthesis-matrix"
  | "systematic-review-workflow";

interface HypothesisRecord {
  id: string;
  title: string;
  researchQuestion: string;
  nullHypothesis: string;
  altHypothesis: string;
  independentVar: string;
  dependentVar: string;
  mediatorOrControl: string;
  updatedAt: string;
}

interface ProposalDoc {
  id: string;
  title: string;
  author: string;
  institution: string;
  body: string;
  updatedAt: string;
}

interface SamplingLog {
  id: string;
  studyName: string;
  formula: "Cochran" | "Slovin";
  population: number;
  confidencePct: number;
  marginPct: number;
  requiredSample: number;
  createdAt: string;
}

interface ValidationCheckItem {
  id: string;
  instrumentName: string;
  dimension: "Validitas Isi" | "Validitas Konstruk" | "Reliabilitas" | "Uji Keterbacaan" | "Etika";
  criterion: string;
  passed: boolean;
  notes: string;
}

type PrismaStage = "Identification" | "Screening" | "Eligibility" | "Included" | "Excluded";

interface LiteratureEntry {
  id: string;
  authorsYear: string;
  title: string;
  method: string;
  keyFinding: string;
  researchGap: string;
  stage: PrismaStage;
}

interface ResearchAcademicMethodsState {
  hypotheses: HypothesisRecord[];
  proposals: ProposalDoc[];
  samplings: SamplingLog[];
  validations: ValidationCheckItem[];
  literatures: LiteratureEntry[];
  completedGuideIds: string[];

  upsertHypothesis: (h: HypothesisRecord) => void;
  deleteHypothesis: (id: string) => void;
  upsertProposal: (p: ProposalDoc) => void;
  deleteProposal: (id: string) => void;
  addSampling: (s: SamplingLog) => void;
  deleteSampling: (id: string) => void;
  addValidation: (v: ValidationCheckItem) => void;
  toggleValidation: (id: string) => void;
  deleteValidation: (id: string) => void;
  upsertLiterature: (l: LiteratureEntry) => void;
  updateLiteratureStage: (id: string, stage: PrismaStage) => void;
  deleteLiterature: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
}

const useResearchAcademicMethodsStore = create<ResearchAcademicMethodsState>()(
  persist(
    (set) => ({
      hypotheses: [],
      proposals: [],
      samplings: [],
      validations: [],
      literatures: [],
      completedGuideIds: [],

      upsertHypothesis: (h) =>
        set((s) => ({
          hypotheses: s.hypotheses.some((x) => x.id === h.id)
            ? s.hypotheses.map((x) => (x.id === h.id ? h : x))
            : [h, ...s.hypotheses],
        })),
      deleteHypothesis: (id) =>
        set((s) => ({ hypotheses: s.hypotheses.filter((x) => x.id !== id) })),
      upsertProposal: (p) =>
        set((s) => ({
          proposals: s.proposals.some((x) => x.id === p.id)
            ? s.proposals.map((x) => (x.id === p.id ? p : x))
            : [p, ...s.proposals],
        })),
      deleteProposal: (id) =>
        set((s) => ({ proposals: s.proposals.filter((x) => x.id !== id) })),
      addSampling: (sm) => set((s) => ({ samplings: [sm, ...s.samplings] })),
      deleteSampling: (id) =>
        set((s) => ({ samplings: s.samplings.filter((x) => x.id !== id) })),
      addValidation: (v) => set((s) => ({ validations: [v, ...s.validations] })),
      toggleValidation: (id) =>
        set((s) => ({
          validations: s.validations.map((x) =>
            x.id === id ? { ...x, passed: !x.passed } : x
          ),
        })),
      deleteValidation: (id) =>
        set((s) => ({ validations: s.validations.filter((x) => x.id !== id) })),
      upsertLiterature: (l) =>
        set((s) => ({
          literatures: s.literatures.some((x) => x.id === l.id)
            ? s.literatures.map((x) => (x.id === l.id ? l : x))
            : [l, ...s.literatures],
        })),
      updateLiteratureStage: (id, stage) =>
        set((s) => ({
          literatures: s.literatures.map((x) =>
            x.id === id ? { ...x, stage } : x
          ),
        })),
      deleteLiterature: (id) =>
        set((s) => ({ literatures: s.literatures.filter((x) => x.id !== id) })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
    }),
    {
      name: "research_academic_methods_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const PROPOSAL_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "thesis-proposal",
    label: "Proposal Skripsi / Tesis / Disertasi",
    title: "Proposal Penelitian Akademik",
    body: [
      "BAB 1. PENDAHULUAN",
      "1.1 Latar Belakang Masalah",
      "1.2 Rumusan Masalah & Pertanyaan Penelitian",
      "1.3 Tujuan & Kontribusi Teoretis / Praktis",
      "",
      "BAB 2. TINJAUAN PUSTAKA & KERANGKA KONSEPTUAL",
      "2.1 Landasan Teori Utama",
      "2.2 Penelitian Terdahulu & Research Gap",
      "2.3 Pengembangan Hipotesis",
      "",
      "BAB 3. METODOLOGI PENELITIAN",
      "3.1 Desain Penelitian & Pendekatan",
      "3.2 Populasi, Sampel, dan Teknik Sampling",
      "3.3 Operasionalisasi Variabel & Instrumen",
      "3.4 Rencana Analisis Data & Uji Validitas",
    ].join("\n"),
  },
  {
    key: "grant-proposal",
    label: "Proposal Hibah Riset Kompetitif",
    title: "Proposal Hibah Penelitian Terapan",
    body: [
      "1. Ringkasan Eksekutif & Kebaruan (Novelty)",
      "Uraikan kontribusi ilmiah utama dan target luaran (publikasi / prototipe).",
      "",
      "2. Peta Jalan Penelitian (Research Roadmap)",
      "Hubungkan temuan pendahuluan dengan target tahun berjalan.",
      "",
      "3. Metode, Linimasa, & Rencana Anggaran Biaya (RAB)",
      "Rinci tahap pengumpulan data, jadwal kuartalan, serta kebutuhan sumber daya.",
    ].join("\n"),
  },
];

const METHODOLOGY_LESSONS: T26LessonItem[] = [
  {
    id: "meth-1",
    category: "Pendekatan Kuantitatif",
    title: "Kapan Memilih Desain Survei, Eksperimen, atau Panel Data",
    summary:
      "Pendekatan kuantitatif cocok untuk menguji hipotesis kausal/korelasional pada sampel yang cukup besar agar dapat digeneralisasi ke populasi.",
    takeaway:
      "Gunakan eksperimen/kuasi-eksperimen jika tujuan utama adalah membuktikan sebab-akibat, bukan sekadar korelasi.",
    steps: [
      "Pastikan variabel dapat dioperasionalkan menjadi indikator terukur.",
      "Tentukan ukuran sampel minimal di tab Sampling Size Calculator.",
      "Tetapkan teknik analisis (regresi, SEM-PLS, ANOVA, atau data panel) sebelum mengumpulkan data.",
    ],
  },
  {
    id: "meth-2",
    category: "Pendekatan Kualitatif",
    title: "Studi Kasus, Fenomenologi, dan Grounded Theory",
    summary:
      "Pendekatan kualitatif menjawab pertanyaan 'mengapa' dan 'bagaimana' pada fenomena kompleks yang belum banyak dipetakan secara kuantitatif.",
    takeaway:
      "Terapkan triangulasi sumber dan member checking untuk menjaga kredibilitas (trustworthiness) temuan.",
    steps: [
      "Pilih informan kunci secara purposive sesuai kriteria kedalaman pengalaman.",
      "Lakukan pengumpulan data hingga mencapai titik saturasi tematik.",
      "Dokumentasikan audit trail pengkodean tema secara transparan.",
    ],
  },
  {
    id: "meth-3",
    category: "Mixed-Methods",
    title: "Desain Sekuensial Eksplanatori vs Eksploratori",
    summary:
      "Mixed-methods menggabungkan kekuatan generalisasi statistik dan kedalaman makna kontekstual dalam satu rancangan terpadu.",
    takeaway:
      "Tentukan titik integrasi (integration point) secara eksplisit agar data kuantitatif dan kualitatif saling menjelaskan.",
    steps: [
      "Eksplanatori: Survei kuantitatif lebih dulu, lalu wawancara kualitatif untuk menjelaskan anomali angka.",
      "Eksploratori: Wawancara kualitatif lebih dulu untuk membangun instrumen, lalu uji skala besar secara kuantitatif.",
      "Konvergen: Kumpulkan keduanya paralel lalu bandingkan konvergensi temuannya.",
    ],
  },
];

const TAB_META: Record<
  ResearchAcademicMethodsTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "hypothesis-formulation-canvas": {
    title: "Hypothesis Formulation Canvas",
    subtitle:
      "Rumuskan pertanyaan penelitian, hipotesis nol (H0) & alternatif (H1), serta variabel independen, dependen, dan kontrol.",
    templateCode: "T02 Structured Canvas",
  },
  "research-proposal-template": {
    title: "Research Proposal Template",
    subtitle:
      "Susun proposal penelitian akademik atau hibah riset menggunakan kerangka templat publik.",
    templateCode: "T02 Document Editor",
  },
  "sampling-size-calculator": {
    title: "Sampling Size Calculator",
    subtitle:
      "Hitung ukuran sampel minimal secara presisi menggunakan rumus Cochran (koreksi populasi hingga) dan Slovin.",
    templateCode: "T08 Statistical Calculator",
  },
  "methodology-selection-guide": {
    title: "Methodology Selection Guide",
    subtitle:
      "Panduan memilih desain penelitian kuantitatif, kualitatif, dan mixed-methods sesuai pertanyaan riset.",
    templateCode: "T26 Learning & Guide Player",
  },
  "instrument-validation-checklist": {
    title: "Instrument Validation Checklist",
    subtitle:
      "Verifikasi validitas isi, konstruk, reliabilitas (Cronbach's Alpha), uji keterbacaan, dan kepatuhan etika instrumen.",
    templateCode: "T03 Verification Checklist",
  },
  "literature-synthesis-matrix": {
    title: "Literature Synthesis Matrix",
    subtitle:
      "Kelola matriks sintesis studi terdahulu meliputi penulis, metode, temuan inti, dan celah riset (research gap).",
    templateCode: "T03 Collection & Master-Detail",
  },
  "systematic-review-workflow": {
    title: "Systematic Review Workflow",
    subtitle:
      "Lacak penyaringan artikel sistematis berbasis alur PRISMA (Identification → Screening → Eligibility → Included).",
    templateCode: "T03 PRISMA Stage Pipeline",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function zFromConfidence(conf: number): number {
  if (conf >= 99) return 2.576;
  if (conf >= 95) return 1.96;
  return 1.645;
}

const PRISMA_STAGES: PrismaStage[] = [
  "Identification",
  "Screening",
  "Eligibility",
  "Included",
  "Excluded",
];

export interface ResearchAcademicMethodsAppProps {
  activeTab: ResearchAcademicMethodsTab;
  onChangeTab: (tab: ResearchAcademicMethodsTab) => void;
  onBackToHub: () => void;
}

export function ResearchAcademicMethodsApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchAcademicMethodsAppProps) {
  const store = useResearchAcademicMethodsStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Hypothesis state
  const [hTitle, setHTitle] = useState("");
  const [hRq, setHRq] = useState("");
  const [h0, setH0] = useState("");
  const [h1, setH1] = useState("");
  const [hIv, setHIv] = useState("");
  const [hDv, setHDv] = useState("");
  const [hCtrl, setHCtrl] = useState("");

  // Proposal state
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [prTitle, setPrTitle] = useState("");
  const [prAuthor, setPrAuthor] = useState("");
  const [prInst, setPrInst] = useState("");
  const [prBody, setPrBody] = useState("");
  const [copiedProp, setCopiedProp] = useState(false);

  // Sampling state
  const [smStudy, setSmStudy] = useState("");
  const [smFormula, setSmFormula] = useState<"Cochran" | "Slovin">("Cochran");
  const [smPop, setSmPop] = useState("10000");
  const [smConf, setSmConf] = useState("95");
  const [smMargin, setSmMargin] = useState("5");

  // Validation checklist state
  const [vcInst, setVcInst] = useState("");
  const [vcDim, setVcDim] = useState<ValidationCheckItem["dimension"]>("Validitas Isi");
  const [vcCrit, setVcCrit] = useState("");
  const [vcNotes, setVcNotes] = useState("");

  // Literature matrix state
  const [litSearch, setLitSearch] = useState("");
  const [litStageFilter, setLitStageFilter] = useState("ALL");
  const [selectedLitId, setSelectedLitId] = useState<string | null>(null);
  const [isCreatingLit, setIsCreatingLit] = useState(false);
  const [lAuth, setLAuth] = useState("");
  const [lTitle, setLTitle] = useState("");
  const [lMethod, setLMethod] = useState("");
  const [lFinding, setLFinding] = useState("");
  const [lGap, setLGap] = useState("");
  const [lStage, setLStage] = useState<PrismaStage>("Identification");

  const liveSample = useMemo(() => {
    const N = Math.max(1, Number(smPop) || 1);
    const e = Math.max(0.005, (Number(smMargin) || 5) / 100);
    if (smFormula === "Slovin") {
      return Math.ceil(N / (1 + N * e * e));
    }
    const Z = zFromConfidence(Number(smConf) || 95);
    const n0 = (Z * Z * 0.25) / (e * e);
    const adjusted = n0 / (1 + (n0 - 1) / N);
    return Math.ceil(adjusted);
  }, [smFormula, smPop, smConf, smMargin]);

  const shellSections = useMemo(
    () => [
      {
        id: "hypothesis-formulation-canvas",
        label: `Hypothesis (${store.hypotheses.length})`,
        active: activeTab === "hypothesis-formulation-canvas",
        onSelect: () => onChangeTab("hypothesis-formulation-canvas"),
      },
      {
        id: "research-proposal-template",
        label: `Proposals (${store.proposals.length})`,
        active: activeTab === "research-proposal-template",
        onSelect: () => onChangeTab("research-proposal-template"),
      },
      {
        id: "sampling-size-calculator",
        label: `Sampling (${store.samplings.length})`,
        active: activeTab === "sampling-size-calculator",
        onSelect: () => onChangeTab("sampling-size-calculator"),
      },
      {
        id: "methodology-selection-guide",
        label: "Methods Guide",
        active: activeTab === "methodology-selection-guide",
        onSelect: () => onChangeTab("methodology-selection-guide"),
      },
      {
        id: "instrument-validation-checklist",
        label: `Validation (${store.validations.length})`,
        active: activeTab === "instrument-validation-checklist",
        onSelect: () => onChangeTab("instrument-validation-checklist"),
      },
      {
        id: "literature-synthesis-matrix",
        label: `Literature (${store.literatures.length})`,
        active: activeTab === "literature-synthesis-matrix",
        onSelect: () => onChangeTab("literature-synthesis-matrix"),
      },
      {
        id: "systematic-review-workflow",
        label: "PRISMA Review",
        active: activeTab === "systematic-review-workflow",
        onSelect: () => onChangeTab("systematic-review-workflow"),
      },
    ],
    [
      activeTab,
      store.hypotheses.length,
      store.proposals.length,
      store.samplings.length,
      store.validations.length,
      store.literatures.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "hypothesis-formulation-canvas", label: "Hypothesis", count: store.hypotheses.length },
      { id: "research-proposal-template", label: "Proposal", count: store.proposals.length },
      { id: "sampling-size-calculator", label: "Sampling", count: store.samplings.length },
      { id: "methodology-selection-guide", label: "Methods Guide" },
      { id: "instrument-validation-checklist", label: "Validation", count: store.validations.length },
      { id: "literature-synthesis-matrix", label: "Synthesis", count: store.literatures.length },
      { id: "systematic-review-workflow", label: "PRISMA" },
    ],
    [
      store.hypotheses.length,
      store.proposals.length,
      store.samplings.length,
      store.validations.length,
      store.literatures.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      hypotheses: store.hypotheses,
      proposals: store.proposals,
      samplings: store.samplings,
      validations: store.validations,
      literatures: store.literatures,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-academic-methods-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLiteratures = useMemo(() => {
    const q = litSearch.trim().toLowerCase();
    return store.literatures.filter((l) => {
      if (litStageFilter !== "ALL" && l.stage !== litStageFilter) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.authorsYear.toLowerCase().includes(q) ||
        l.researchGap.toLowerCase().includes(q)
      );
    });
  }, [store.literatures, litSearch, litStageFilter]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchAcademicMethodsTab)}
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
            title="Ekspor JSON Academic Methods"
            aria-label="Ekspor JSON Academic Methods"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Academia"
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

      {/* TAB 1: HYPOTHESIS FORMULATION CANVAS */}
      {activeTab === "hypothesis-formulation-canvas" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!hTitle.trim()) return;
              store.upsertHypothesis({
                id: uid("hyp"),
                title: hTitle.trim(),
                researchQuestion: hRq.trim(),
                nullHypothesis: h0.trim(),
                altHypothesis: h1.trim(),
                independentVar: hIv.trim(),
                dependentVar: hDv.trim(),
                mediatorOrControl: hCtrl.trim(),
                updatedAt: todayIso(),
              });
              setHTitle("");
              setHRq("");
              setH0("");
              setH1("");
              setHIv("");
              setHDv("");
              setHCtrl("");
              setNotice("Kanvas hipotesis penelitian berhasil disimpan.");
            }}
            className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-3.5"
          >
            <h2 className="text-sm font-semibold text-foreground">Perumusan Hipotesis & Variabel</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul / Kode Hipotesis</label>
              <input
                type="text"
                value={hTitle}
                onChange={(e) => setHTitle(e.target.value)}
                placeholder="Contoh: H1 — Pengaruh Transparansi Harga terhadap Retensi"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Pertanyaan Penelitian (RQ)</label>
              <textarea
                rows={2}
                value={hRq}
                onChange={(e) => setHRq(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Hipotesis Nol (H0)</label>
                <textarea
                  rows={2}
                  value={h0}
                  onChange={(e) => setH0(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Hipotesis Alternatif (H1)</label>
                <textarea
                  rows={2}
                  value={h1}
                  onChange={(e) => setH1(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Variabel Independen (X)</label>
                <input
                  type="text"
                  value={hIv}
                  onChange={(e) => setHIv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Variabel Dependen (Y)</label>
                <input
                  type="text"
                  value={hDv}
                  onChange={(e) => setHDv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Mediator / Kontrol</label>
                <input
                  type="text"
                  value={hCtrl}
                  onChange={(e) => setHCtrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Hipotesis
            </button>
          </form>

          <aside className="lg:col-span-6 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Daftar Hipotesis ({store.hypotheses.length})
              </h3>
            </div>
            {store.hypotheses.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada hipotesis tersimpan. Gunakan kanvas di sisi kiri untuk menyusun H0, H1, dan variabel riset.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.hypotheses.map((h) => (
                  <div key={h.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-foreground">{h.title}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        X: {h.independentVar || "-"} → Y: {h.dependentVar || "-"} {h.mediatorOrControl ? `· Kontrol: ${h.mediatorOrControl}` : ""}
                      </p>
                      {h.nullHypothesis && (
                        <p className="text-xs text-muted-foreground">H0: {h.nullHypothesis}</p>
                      )}
                      {h.altHypothesis && (
                        <p className="text-xs text-foreground">H1: {h.altHypothesis}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteHypothesis(h.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus hipotesis"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: RESEARCH PROPOSAL TEMPLATE */}
      {activeTab === "research-proposal-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Proposal Publik</p>
              {PROPOSAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelectedPropId(null);
                    setPrTitle(tpl.title);
                    setPrBody(tpl.body);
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
                  Proposal Tersimpan ({store.proposals.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPropId(null);
                    setPrTitle("");
                    setPrAuthor("");
                    setPrInst("");
                    setPrBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.proposals.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada proposal tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.proposals.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedPropId(p.id);
                        setPrTitle(p.title);
                        setPrAuthor(p.author);
                        setPrInst(p.institution);
                        setPrBody(p.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedPropId === p.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{p.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {p.author} · {p.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteProposal(p.id);
                          if (selectedPropId === p.id) setSelectedPropId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus proposal"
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
              if (!prTitle.trim()) return;
              const id = selectedPropId ?? uid("prop");
              store.upsertProposal({
                id,
                title: prTitle.trim(),
                author: prAuthor.trim() || "Peneliti",
                institution: prInst.trim(),
                body: prBody,
                updatedAt: todayIso(),
              });
              setSelectedPropId(id);
              setNotice("Draft proposal penelitian berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Proposal</label>
              <input
                type="text"
                value={prTitle}
                onChange={(e) => setPrTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Peneliti Utama</label>
                <input
                  type="text"
                  value={prAuthor}
                  onChange={(e) => setPrAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Institusi / Fakultas</label>
                <input
                  type="text"
                  value={prInst}
                  onChange={(e) => setPrInst(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Proposal</label>
              <textarea
                rows={15}
                value={prBody}
                onChange={(e) => setPrBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Proposal
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${prTitle}\n\n${prBody}`);
                  setCopiedProp(true);
                  setTimeout(() => setCopiedProp(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedProp ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedProp ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: SAMPLING SIZE CALCULATOR */}
      {activeTab === "sampling-size-calculator" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Sampel Minimal Dibutuhkan",
                value: `${liveSample.toLocaleString("id-ID")}`,
                sublabel: `Rumus ${smFormula}`,
                tone: "positive",
              },
              {
                label: "Populasi (N)",
                value: `${(Number(smPop) || 0).toLocaleString("id-ID")}`,
                sublabel: "Unit observasi",
              },
              {
                label: "Margin of Error (e)",
                value: `${smMargin}%`,
                sublabel: `Confidence ${smConf}%`,
              },
              {
                label: "Riwayat Perhitungan",
                value: `${store.samplings.length}`,
                sublabel: "Tersimpan lokal",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!smStudy.trim()) return;
                store.addSampling({
                  id: uid("smp"),
                  studyName: smStudy.trim(),
                  formula: smFormula,
                  population: Math.max(1, Number(smPop) || 1),
                  confidencePct: Number(smConf) || 95,
                  marginPct: Number(smMargin) || 5,
                  requiredSample: liveSample,
                  createdAt: todayIso(),
                });
                setSmStudy("");
                setNotice("Perhitungan ukuran sampel berhasil disimpan.");
              }}
              className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Parameter Kalkulator Sampel</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Studi / Survei</label>
                <input
                  type="text"
                  value={smStudy}
                  onChange={(e) => setSmStudy(e.target.value)}
                  placeholder="Contoh: Survei Kepuasan Mahasiswa S2"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Formula Statistik</label>
                  <select
                    value={smFormula}
                    onChange={(e) => setSmFormula(e.target.value as "Cochran" | "Slovin")}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Cochran">Cochran (Proporsi p=0.5)</option>
                    <option value="Slovin">Slovin (N / (1 + Ne²))</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Ukuran Populasi (N)</label>
                  <input
                    type="number"
                    min={1}
                    value={smPop}
                    onChange={(e) => setSmPop(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tingkat Kepercayaan</label>
                  <select
                    value={smConf}
                    onChange={(e) => setSmConf(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  >
                    <option value="90">90% (Z = 1.645)</option>
                    <option value="95">95% (Z = 1.96)</option>
                    <option value="99">99% (Z = 2.576)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Margin of Error (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={20}
                    value={smMargin}
                    onChange={(e) => setSmMargin(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Perhitungan Sampel
              </button>
            </form>

            <aside className="lg:col-span-6 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Arsip Ukuran Sampel ({store.samplings.length})
                </h3>
              </div>
              {store.samplings.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada perhitungan ukuran sampel yang disimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.samplings.map((sm) => (
                    <div key={sm.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{sm.studyName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          {sm.formula} · N={sm.population.toLocaleString("id-ID")} · e={sm.marginPct}% · Conf {sm.confidencePct}%
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          n = {sm.requiredSample}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteSampling(sm.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus perhitungan"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 4: METHODOLOGY SELECTION GUIDE */}
      {activeTab === "methodology-selection-guide" && (
        <T26CoursePlayer
          lessons={METHODOLOGY_LESSONS}
          completedIds={store.completedGuideIds}
          onToggleComplete={store.toggleGuideComplete}
        />
      )}

      {/* TAB 5: INSTRUMENT VALIDATION CHECKLIST */}
      {activeTab === "instrument-validation-checklist" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!vcInst.trim() || !vcCrit.trim()) return;
              store.addValidation({
                id: uid("val"),
                instrumentName: vcInst.trim(),
                dimension: vcDim,
                criterion: vcCrit.trim(),
                passed: false,
                notes: vcNotes.trim(),
              });
              setVcCrit("");
              setVcNotes("");
              setNotice("Item validasi instrumen berhasil ditambahkan.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Tambah Kriteria Uji Instrumen</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nama Instrumen / Kuesioner</label>
              <input
                type="text"
                value={vcInst}
                onChange={(e) => setVcInst(e.target.value)}
                placeholder="Kuesioner Skala Likert 5-Poin"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Dimensi Pengujian</label>
              <select
                value={vcDim}
                onChange={(e) => setVcDim(e.target.value as ValidationCheckItem["dimension"])}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              >
                <option value="Validitas Isi">Validitas Isi (Expert Judgment)</option>
                <option value="Validitas Konstruk">Validitas Konstruk (AVE / Loading)</option>
                <option value="Reliabilitas">Reliabilitas (Cronbach&apos;s Alpha &ge; 0.7)</option>
                <option value="Uji Keterbacaan">Uji Keterbacaan (Pilot Test)</option>
                <option value="Etika">Etika & Informed Consent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Kriteria Lulus</label>
              <input
                type="text"
                value={vcCrit}
                onChange={(e) => setVcCrit(e.target.value)}
                placeholder="Contoh: Cronbach's Alpha semua konstruk >= 0.70"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Catatan Hasil Uji</label>
              <textarea
                rows={2}
                value={vcNotes}
                onChange={(e) => setVcNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Tambah ke Checklist
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Checklist Validasi Instrumen ({store.validations.filter((v) => v.passed).length}/{store.validations.length})
              </h3>
            </div>
            {store.validations.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada item validasi instrumen.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.validations.map((v) => (
                  <div key={v.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => store.toggleValidation(v.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {v.passed ? (
                        <CheckSquare className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${v.passed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                          {v.criterion}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {v.instrumentName} · {v.dimension}
                        </p>
                        {v.notes && (
                          <p className="text-[11px] text-muted-foreground mt-1">{v.notes}</p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteValidation(v.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus item"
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

      {/* TAB 6: LITERATURE SYNTHESIS MATRIX */}
      {activeTab === "literature-synthesis-matrix" && (
        <T03MasterDetailShell
          items={filteredLiteratures}
          selectedId={selectedLitId}
          onSelect={(id) => {
            setIsCreatingLit(false);
            setSelectedLitId(id);
          }}
          searchQuery={litSearch}
          onSearchChange={setLitSearch}
          searchPlaceholder="Cari judul artikel, penulis, atau celah riset..."
          filterSlot={
            <select
              value={litStageFilter}
              onChange={(e) => setLitStageFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Tahap PRISMA</option>
              {PRISMA_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingLit(true);
            setSelectedLitId(null);
          }}
          newLabel="Tambah Artikel Studi"
          emptyTitle="Belum ada studi dalam matriks sintesis"
          emptyDesc="Masukkan ringkasan artikel ilmiah terdahulu, metode, temuan utama, dan research gap yang ditemukan."
          renderRow={(l) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{l.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {l.authorsYear} · {l.method || "Metode belum dicatat"}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {l.stage}
              </span>
            </div>
          )}
          renderInspector={(l) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {l.authorsYear} · Tahap {l.stage}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{l.title}</h3>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <p>
                  <span className="text-muted-foreground">Metode: </span>
                  {l.method || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Temuan Inti: </span>
                  {l.keyFinding || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Celah Riset (Gap): </span>
                  {l.researchGap || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteLiterature(l.id);
                  setSelectedLitId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Artikel
              </button>
            </div>
          )}
          isCreating={isCreatingLit}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!lTitle.trim()) return;
                const item: LiteratureEntry = {
                  id: uid("lit"),
                  authorsYear: lAuth.trim() || "Penulis (Tahun)",
                  title: lTitle.trim(),
                  method: lMethod.trim(),
                  keyFinding: lFinding.trim(),
                  researchGap: lGap.trim(),
                  stage: lStage,
                };
                store.upsertLiterature(item);
                setLAuth("");
                setLTitle("");
                setLMethod("");
                setLFinding("");
                setLGap("");
                setIsCreatingLit(false);
                setSelectedLitId(item.id);
                setNotice("Artikel studi berhasil ditambahkan ke Matriks Sintesis.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Entri Literatur</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Penulis & Tahun</label>
                <input
                  type="text"
                  value={lAuth}
                  onChange={(e) => setLAuth(e.target.value)}
                  placeholder="Contoh: Pratama et al. (2025)"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Studi</label>
                <input
                  type="text"
                  value={lTitle}
                  onChange={(e) => setLTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Metode</label>
                  <input
                    type="text"
                    value={lMethod}
                    onChange={(e) => setLMethod(e.target.value)}
                    placeholder="SEM-PLS / Studi Kasus"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tahap PRISMA</label>
                  <select
                    value={lStage}
                    onChange={(e) => setLStage(e.target.value as PrismaStage)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {PRISMA_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Temuan Inti</label>
                <textarea
                  rows={2}
                  value={lFinding}
                  onChange={(e) => setLFinding(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Research Gap</label>
                <textarea
                  rows={2}
                  value={lGap}
                  onChange={(e) => setLGap(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Studi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingLit(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 7: SYSTEMATIC REVIEW WORKFLOW (PRISMA) */}
      {activeTab === "systematic-review-workflow" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Identification",
                value: `${store.literatures.filter((l) => l.stage === "Identification").length}`,
                sublabel: "Rekam awal ditemukan",
              },
              {
                label: "Screening",
                value: `${store.literatures.filter((l) => l.stage === "Screening").length}`,
                sublabel: "Saring judul & abstrak",
              },
              {
                label: "Eligibility",
                value: `${store.literatures.filter((l) => l.stage === "Eligibility").length}`,
                sublabel: "Penilaian naskah penuh",
              },
              {
                label: "Included",
                value: `${store.literatures.filter((l) => l.stage === "Included").length}`,
                sublabel: "Masuk sintesis akhir",
                tone: "positive",
              },
            ]}
          />
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Alur Penyaringan PRISMA ({store.literatures.length})
              </h2>
            </div>
            {store.literatures.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada artikel yang masuk alur PRISMA. Tambahkan studi pada tab Synthesis.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.literatures.map((l) => (
                  <div
                    key={l.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{l.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {l.authorsYear} · {l.method || "-"}
                      </p>
                    </div>
                    <select
                      value={l.stage}
                      onChange={(e) =>
                        store.updateLiteratureStage(l.id, e.target.value as PrismaStage)
                      }
                      className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium shrink-0"
                    >
                      {PRISMA_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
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
