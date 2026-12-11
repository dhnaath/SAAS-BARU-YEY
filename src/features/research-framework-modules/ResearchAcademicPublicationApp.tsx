import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T03MasterDetailShell,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchAcademicPublicationTab =
  | "academic-manuscript-template"
  | "academic-style-citation-guide"
  | "argument-outline-builder"
  | "target-journal-directory"
  | "peer-review-submission-workflow"
  | "publication-ethics-guide";

interface ManuscriptDoc {
  id: string;
  title: string;
  authors: string;
  targetJournal: string;
  body: string;
  updatedAt: string;
}

interface ArgumentBlock {
  id: string;
  section: string;
  claim: string;
  evidence: string;
  warrant: string;
  counterArgument: string;
}

interface TargetJournal {
  id: string;
  name: string;
  indexTier: "Scopus Q1" | "Scopus Q2" | "Scopus Q3/Q4" | "SINTA 1-2" | "SINTA 3-4" | "Lainnya";
  scope: string;
  reviewDays: string;
  apcNote: string;
  urlOrNote: string;
}

type SubmissionStatus =
  | "Drafting"
  | "Submitted"
  | "Under Review"
  | "Major Revision"
  | "Minor Revision"
  | "Accepted"
  | "Rejected";

interface SubmissionTrack {
  id: string;
  manuscriptTitle: string;
  journalName: string;
  submittedDate: string;
  status: SubmissionStatus;
  reviewerNotes: string;
}

interface ResearchAcademicPublicationState {
  manuscripts: ManuscriptDoc[];
  argumentsList: ArgumentBlock[];
  journals: TargetJournal[];
  submissions: SubmissionTrack[];
  completedCitationGuideIds: string[];
  completedEthicsGuideIds: string[];

  upsertManuscript: (m: ManuscriptDoc) => void;
  deleteManuscript: (id: string) => void;
  addArgument: (a: ArgumentBlock) => void;
  deleteArgument: (id: string) => void;
  upsertJournal: (j: TargetJournal) => void;
  deleteJournal: (id: string) => void;
  addSubmission: (s: SubmissionTrack) => void;
  updateSubmissionStatus: (id: string, status: SubmissionStatus) => void;
  deleteSubmission: (id: string) => void;
  toggleCitationGuide: (id: string) => void;
  toggleEthicsGuide: (id: string) => void;
}

const useResearchAcademicPublicationStore = create<ResearchAcademicPublicationState>()(
  persist(
    (set) => ({
      manuscripts: [],
      argumentsList: [],
      journals: [],
      submissions: [],
      completedCitationGuideIds: [],
      completedEthicsGuideIds: [],

      upsertManuscript: (m) =>
        set((s) => ({
          manuscripts: s.manuscripts.some((x) => x.id === m.id)
            ? s.manuscripts.map((x) => (x.id === m.id ? m : x))
            : [m, ...s.manuscripts],
        })),
      deleteManuscript: (id) =>
        set((s) => ({ manuscripts: s.manuscripts.filter((x) => x.id !== id) })),
      addArgument: (a) => set((s) => ({ argumentsList: [a, ...s.argumentsList] })),
      deleteArgument: (id) =>
        set((s) => ({ argumentsList: s.argumentsList.filter((x) => x.id !== id) })),
      upsertJournal: (j) =>
        set((s) => ({
          journals: s.journals.some((x) => x.id === j.id)
            ? s.journals.map((x) => (x.id === j.id ? j : x))
            : [j, ...s.journals],
        })),
      deleteJournal: (id) =>
        set((s) => ({ journals: s.journals.filter((x) => x.id !== id) })),
      addSubmission: (sb) => set((s) => ({ submissions: [sb, ...s.submissions] })),
      updateSubmissionStatus: (id, status) =>
        set((s) => ({
          submissions: s.submissions.map((x) =>
            x.id === id ? { ...x, status } : x
          ),
        })),
      deleteSubmission: (id) =>
        set((s) => ({ submissions: s.submissions.filter((x) => x.id !== id) })),
      toggleCitationGuide: (id) =>
        set((s) => ({
          completedCitationGuideIds: s.completedCitationGuideIds.includes(id)
            ? s.completedCitationGuideIds.filter((x) => x !== id)
            : [...s.completedCitationGuideIds, id],
        })),
      toggleEthicsGuide: (id) =>
        set((s) => ({
          completedEthicsGuideIds: s.completedEthicsGuideIds.includes(id)
            ? s.completedEthicsGuideIds.filter((x) => x !== id)
            : [...s.completedEthicsGuideIds, id],
        })),
    }),
    {
      name: "research_academic_publication_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const MANUSCRIPT_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "imrad",
    label: "Struktur Artikel IMRaD Standar",
    title: "Naskah Ilmiah (IMRaD)",
    body: [
      "ABSTRACT",
      "Tujuan, metode, temuan utama, dan implikasi penelitian (150–250 kata).",
      "",
      "1. INTRODUCTION",
      "Konteks masalah, sintesis literatur kunci, celah riset, dan kontribusi naskah.",
      "",
      "2. METHODS",
      "Desain penelitian, sampel, instrumen, prosedur pengumpulan data, dan teknik analisis.",
      "",
      "3. RESULTS",
      "Penyajian temuan objektif, tabel statistik deskriptif, dan hasil uji hipotesis.",
      "",
      "4. DISCUSSION & CONCLUSION",
      "Interpretasi hasil terhadap literatur terdahulu, keterbatasan, dan saran riset lanjutan.",
    ].join("\n"),
  },
  {
    key: "review-paper",
    label: "Systematic Literature Review (SLR)",
    title: "Naskah Tinjauan Literatur Sistematis",
    body: [
      "1. INTRODUCTION & REVIEW QUESTIONS",
      "Latar belakang topik dan rumusan pertanyaan tinjauan.",
      "",
      "2. SEARCH STRATEGY & PRISMA PROTOCOL",
      "Basis data yang ditelusuri, kata kunci boolean, serta kriteria inklusi/eksklusi.",
      "",
      "3. THEMATIC SYNTHESIS & RESEARCH AGENDA",
      "Pengelompokan tema utama, kontradiksi temuan, dan agenda riset masa depan.",
    ].join("\n"),
  },
];

const CITATION_LESSONS: T26LessonItem[] = [
  {
    id: "cit-1",
    category: "APA 7th Edition",
    title: "Format Sitasi In-Text & Daftar Pustaka APA 7",
    summary:
      "APA 7 umum dipakai pada ilmu sosial, bisnis, manajemen, dan psikologi. Gunakan format (Penulis, Tahun) di dalam teks dan cantumkan DOI berbentuk tautan lengkap di daftar pustaka.",
    takeaway:
      "Untuk 3 penulis atau lebih, APA 7 langsung memakai 'et al.' sejak sitasi pertama: (Rahmawati et al., 2025).",
    steps: [
      "Format jurnal: Penulis, A. A., & Penulis, B. B. (Tahun). Judul artikel. Nama Jurnal, Vol(Issue), hlm–hlm. https://doi.org/...",
      "Gunakan sentence case untuk judul artikel dan title case miring untuk nama jurnal.",
      "Pastikan setiap sitasi in-text muncul di daftar pustaka dan sebaliknya.",
    ],
  },
  {
    id: "cit-2",
    category: "IEEE & Chicago",
    title: "Gaya Numerik IEEE dan Catatan Kaki Chicago",
    summary:
      "IEEE menggunakan nomor urut siku [1] sesuai kemunculan pertama pada naskah teknik/komputer, sedangkan Chicago Notes-Bibliography banyak digunakan di humaniora dan kebijakan.",
    takeaway:
      "Selalu cek Author Guidelines jurnal sasaran sebelum memformat akhir naskah agar tidak terkena desk rejection administratif.",
    steps: [
      "IEEE: Tulis sitasi dengan angka kurung siku [1], [2] sebelum tanda titik kalimat.",
      "Chicago Author-Date: Mirip APA namun tanpa koma antara penulis dan tahun (Setiawan 2024).",
      "Gunakan manajer referensi konsisten agar nomor atau urutan alfabet otomatis akurat.",
    ],
  },
];

const ETHICS_LESSONS: T26LessonItem[] = [
  {
    id: "eth-1",
    category: "Integritas Naskah",
    title: "Pencegahan Plagiarisme, Self-Plagiarism, dan Fabrikasi Data",
    summary:
      "Integritas ilmiah menuntut orisinalitas ide, parafrasa yang akurat disertai atribusi sumber, serta keterbukaan data mentah bila diminta editor.",
    takeaway:
      "Daur ulang teks karya sendiri yang sudah terbit tanpa sitasi (text recycling) termasuk pelanggaran etika publikasi.",
    steps: [
      "Selalu parafrasa dengan struktur kalimat sendiri dan cantumkan sumber primer.",
      "Simpan raw dataset, skrip analisis, dan log perubahan naskah untuk audit.",
      "Jangan melakukan salami slicing (memecah satu dataset kecil menjadi beberapa artikel dangkal).",
    ],
  },
  {
    id: "eth-2",
    category: "Authorship & Submisi",
    title: "Kriteria Kepenulisan (CRediT), Konflik Kepentingan, & Larangan Double Submission",
    summary:
      "Setiap penulis harus berkontribusi substantif pada perancangan, analisis, atau penulisan naskah. Naskah tidak boleh dikirim ke lebih dari satu jurnal secara bersamaan.",
    takeaway:
      "Deklarasikan sumber pendanaan, konflik kepentingan, dan persetujuan komite etik (IRB) secara eksplisit pada bagian akhir naskah.",
    steps: [
      "Sepakati urutan penulis dan peran kontribusi (CRediT) sejak awal riset.",
      "Tunggu keputusan resmi (reject/withdraw) sebelum mengirim naskah ke jurnal lain.",
      "Tanggapi setiap komentar reviewer secara objektif, sopan, dan berbasis bukti poin per poin.",
    ],
  },
];

const SUBMISSION_STATUSES: SubmissionStatus[] = [
  "Drafting",
  "Submitted",
  "Under Review",
  "Major Revision",
  "Minor Revision",
  "Accepted",
  "Rejected",
];

const TAB_META: Record<
  ResearchAcademicPublicationTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "academic-manuscript-template": {
    title: "Academic Manuscript Template",
    subtitle:
      "Susun draf artikel ilmiah berstruktur IMRaD atau tinjauan sistematis dengan pilihan templat publik.",
    templateCode: "T02 Document Editor",
  },
  "academic-style-citation-guide": {
    title: "Citation Style Guide",
    subtitle:
      "Panduan ringkas gaya penulisan ilmiah dan sitasi APA 7, IEEE, serta Chicago.",
    templateCode: "T26 Learning & Guide Player",
  },
  "argument-outline-builder": {
    title: "Argument Outline Builder",
    subtitle:
      "Bangun alur argumen akademik menggunakan struktur Toulmin (Claim, Evidence, Warrant, Counter-argument).",
    templateCode: "T02 Structured Argument Builder",
  },
  "target-journal-directory": {
    title: "Target Journal Directory",
    subtitle:
      "Kelola daftar jurnal sasaran beserta indeksasi (Scopus/SINTA), ruang lingkup, estimasi waktu review, dan biaya APC.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "peer-review-submission-workflow": {
    title: "Peer-Review Submission Workflow",
    subtitle:
      "Lacak status submisi naskah dari drafting, under review, revisi mayor/minor, hingga keputusan akhir.",
    templateCode: "T03 Submission Pipeline",
  },
  "publication-ethics-guide": {
    title: "Publication Ethics Guide",
    subtitle:
      "Panduan etika publikasi ilmiah mencakup anti-plagiarisme, kepenulisan CRediT, konflik kepentingan, dan tata krama peer-review.",
    templateCode: "T26 Learning & Guide Player",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface ResearchAcademicPublicationAppProps {
  activeTab: ResearchAcademicPublicationTab;
  onChangeTab: (tab: ResearchAcademicPublicationTab) => void;
  onBackToHub: () => void;
}

export function ResearchAcademicPublicationApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchAcademicPublicationAppProps) {
  const store = useResearchAcademicPublicationStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Manuscript state
  const [selectedMsId, setSelectedMsId] = useState<string | null>(null);
  const [msTitle, setMsTitle] = useState("");
  const [msAuthors, setMsAuthors] = useState("");
  const [msTarget, setMsTarget] = useState("");
  const [msBody, setMsBody] = useState("");
  const [copiedMs, setCopiedMs] = useState(false);

  // Argument outline state
  const [aSec, setASec] = useState("Pendahuluan");
  const [aClaim, setAClaim] = useState("");
  const [aEvid, setAEvid] = useState("");
  const [aWarr, setAWarr] = useState("");
  const [aCounter, setACounter] = useState("");

  // Target journal state
  const [jSearch, setJSearch] = useState("");
  const [jTierFilter, setJTierFilter] = useState("ALL");
  const [selectedJId, setSelectedJId] = useState<string | null>(null);
  const [isCreatingJ, setIsCreatingJ] = useState(false);
  const [jName, setJName] = useState("");
  const [jTier, setJTier] = useState<TargetJournal["indexTier"]>("Scopus Q2");
  const [jScope, setJScope] = useState("");
  const [jDays, setJDays] = useState("");
  const [jApc, setJApc] = useState("");
  const [jUrl, setJUrl] = useState("");

  // Submission workflow state
  const [sbTitle, setSbTitle] = useState("");
  const [sbJournal, setSbJournal] = useState("");
  const [sbDate, setSbDate] = useState(todayIso());
  const [sbStatus, setSbStatus] = useState<SubmissionStatus>("Drafting");
  const [sbNotes, setSbNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "academic-manuscript-template",
        label: `Manuscripts (${store.manuscripts.length})`,
        active: activeTab === "academic-manuscript-template",
        onSelect: () => onChangeTab("academic-manuscript-template"),
      },
      {
        id: "academic-style-citation-guide",
        label: "Citation Guide",
        active: activeTab === "academic-style-citation-guide",
        onSelect: () => onChangeTab("academic-style-citation-guide"),
      },
      {
        id: "argument-outline-builder",
        label: `Arguments (${store.argumentsList.length})`,
        active: activeTab === "argument-outline-builder",
        onSelect: () => onChangeTab("argument-outline-builder"),
      },
      {
        id: "target-journal-directory",
        label: `Journals (${store.journals.length})`,
        active: activeTab === "target-journal-directory",
        onSelect: () => onChangeTab("target-journal-directory"),
      },
      {
        id: "peer-review-submission-workflow",
        label: `Submissions (${store.submissions.length})`,
        active: activeTab === "peer-review-submission-workflow",
        onSelect: () => onChangeTab("peer-review-submission-workflow"),
      },
      {
        id: "publication-ethics-guide",
        label: "Ethics Guide",
        active: activeTab === "publication-ethics-guide",
        onSelect: () => onChangeTab("publication-ethics-guide"),
      },
    ],
    [
      activeTab,
      store.manuscripts.length,
      store.argumentsList.length,
      store.journals.length,
      store.submissions.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "academic-manuscript-template", label: "Manuscript", count: store.manuscripts.length },
      { id: "academic-style-citation-guide", label: "Citation Guide" },
      { id: "argument-outline-builder", label: "Outline", count: store.argumentsList.length },
      { id: "target-journal-directory", label: "Journals", count: store.journals.length },
      { id: "peer-review-submission-workflow", label: "Submissions", count: store.submissions.length },
      { id: "publication-ethics-guide", label: "Ethics" },
    ],
    [
      store.manuscripts.length,
      store.argumentsList.length,
      store.journals.length,
      store.submissions.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      manuscripts: store.manuscripts,
      argumentsList: store.argumentsList,
      journals: store.journals,
      submissions: store.submissions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-academic-publication-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredJournals = useMemo(() => {
    const q = jSearch.trim().toLowerCase();
    return store.journals.filter((j) => {
      if (jTierFilter !== "ALL" && j.indexTier !== jTierFilter) return false;
      if (!q) return true;
      return (
        j.name.toLowerCase().includes(q) ||
        j.scope.toLowerCase().includes(q)
      );
    });
  }, [store.journals, jSearch, jTierFilter]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchAcademicPublicationTab)}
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
            title="Ekspor JSON Academic Publication"
            aria-label="Ekspor JSON Academic Publication"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Academic Publication"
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

      {/* TAB 1: ACADEMIC MANUSCRIPT TEMPLATE */}
      {activeTab === "academic-manuscript-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-foreground">Templat Naskah Publik</p>
              {MANUSCRIPT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelectedMsId(null);
                    setMsTitle(tpl.title);
                    setMsBody(tpl.body);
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
                  Draf Naskah ({store.manuscripts.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMsId(null);
                    setMsTitle("");
                    setMsAuthors("");
                    setMsTarget("");
                    setMsBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.manuscripts.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada naskah ilmiah tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.manuscripts.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSelectedMsId(m.id);
                        setMsTitle(m.title);
                        setMsAuthors(m.authors);
                        setMsTarget(m.targetJournal);
                        setMsBody(m.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedMsId === m.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{m.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {m.targetJournal || "Target belum diisi"} · {m.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteManuscript(m.id);
                          if (selectedMsId === m.id) setSelectedMsId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus naskah"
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
              if (!msTitle.trim()) return;
              const id = selectedMsId ?? uid("ms");
              store.upsertManuscript({
                id,
                title: msTitle.trim(),
                authors: msAuthors.trim(),
                targetJournal: msTarget.trim(),
                body: msBody,
                updatedAt: todayIso(),
              });
              setSelectedMsId(id);
              setNotice("Naskah ilmiah berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Naskah</label>
              <input
                type="text"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Daftar Penulis</label>
                <input
                  type="text"
                  value={msAuthors}
                  onChange={(e) => setMsAuthors(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Jurnal Sasaran</label>
                <input
                  type="text"
                  value={msTarget}
                  onChange={(e) => setMsTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Naskah</label>
              <textarea
                rows={15}
                value={msBody}
                onChange={(e) => setMsBody(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-border bg-background text-xs leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Naskah
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${msTitle}\n\n${msBody}`);
                  setCopiedMs(true);
                  setTimeout(() => setCopiedMs(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {copiedMs ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedMs ? "Tersalin" : "Salin Naskah"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: CITATION STYLE GUIDE */}
      {activeTab === "academic-style-citation-guide" && (
        <T26CoursePlayer
          lessons={CITATION_LESSONS}
          completedIds={store.completedCitationGuideIds}
          onToggleComplete={store.toggleCitationGuide}
        />
      )}

      {/* TAB 3: ARGUMENT OUTLINE BUILDER */}
      {activeTab === "argument-outline-builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!aClaim.trim()) return;
              store.addArgument({
                id: uid("arg"),
                section: aSec.trim() || "Pembahasan",
                claim: aClaim.trim(),
                evidence: aEvid.trim(),
                warrant: aWarr.trim(),
                counterArgument: aCounter.trim(),
              });
              setAClaim("");
              setAEvid("");
              setAWarr("");
              setACounter("");
              setNotice("Blok argumen berhasil ditambahkan ke kerangka naskah.");
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-foreground">Susun Blok Argumen (Toulmin)</h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Bagian Naskah</label>
              <input
                type="text"
                value={aSec}
                onChange={(e) => setASec(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Klaim Utama (Claim)</label>
              <textarea
                rows={2}
                value={aClaim}
                onChange={(e) => setAClaim(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Bukti Empiris / Sitasi (Evidence)</label>
              <textarea
                rows={2}
                value={aEvid}
                onChange={(e) => setAEvid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Penghubung Logis / Teori (Warrant)</label>
              <textarea
                rows={2}
                value={aWarr}
                onChange={(e) => setAWarr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Antisipasi Sanggahan (Counter-argument)</label>
              <textarea
                rows={2}
                value={aCounter}
                onChange={(e) => setACounter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Tambahkan Blok Argumen
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Kerangka Argumen Tersusun ({store.argumentsList.length})
              </h3>
            </div>
            {store.argumentsList.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada blok argumen. Bangun rangkaian klaim, bukti, dan sanggahan untuk memperkuat struktur tulisan ilmiah.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.argumentsList.map((a, idx) => (
                  <div key={a.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-muted-foreground tabular-nums">
                        #{idx + 1} · {a.section}
                      </p>
                      <p className="text-sm font-semibold text-foreground">{a.claim}</p>
                      {a.evidence && (
                        <p className="text-xs text-muted-foreground">Bukti: {a.evidence}</p>
                      )}
                      {a.warrant && (
                        <p className="text-xs text-muted-foreground">Penghubung: {a.warrant}</p>
                      )}
                      {a.counterArgument && (
                        <p className="text-xs text-muted-foreground">Sanggahan: {a.counterArgument}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteArgument(a.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus argumen"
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

      {/* TAB 4: TARGET JOURNAL DIRECTORY */}
      {activeTab === "target-journal-directory" && (
        <T03MasterDetailShell
          items={filteredJournals}
          selectedId={selectedJId}
          onSelect={(id) => {
            setIsCreatingJ(false);
            setSelectedJId(id);
          }}
          searchQuery={jSearch}
          onSearchChange={setJSearch}
          searchPlaceholder="Cari nama jurnal atau ruang lingkup..."
          filterSlot={
            <select
              value={jTierFilter}
              onChange={(e) => setJTierFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Indeksasi</option>
              <option value="Scopus Q1">Scopus Q1</option>
              <option value="Scopus Q2">Scopus Q2</option>
              <option value="Scopus Q3/Q4">Scopus Q3/Q4</option>
              <option value="SINTA 1-2">SINTA 1-2</option>
              <option value="SINTA 3-4">SINTA 3-4</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingJ(true);
            setSelectedJId(null);
          }}
          newLabel="Tambah Jurnal Target"
          emptyTitle="Belum ada jurnal sasaran tersimpan"
          emptyDesc="Simpan jurnal tujuan lengkap dengan kuartil indeksasi, estimasi waktu review, dan ketentuan APC."
          renderRow={(j) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{j.name}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {j.scope || "Cakupan belum dicatat"}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {j.indexTier}
              </span>
            </div>
          )}
          renderInspector={(j) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">{j.indexTier}</p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{j.name}</h3>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <p>
                  <span className="text-muted-foreground">Ruang Lingkup: </span>
                  {j.scope || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Estimasi Review: </span>
                  {j.reviewDays || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Biaya APC: </span>
                  {j.apcNote || "-"}
                </p>
                <p>
                  <span className="text-muted-foreground">Catatan / Tautan: </span>
                  {j.urlOrNote || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteJournal(j.id);
                  setSelectedJId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Jurnal
              </button>
            </div>
          )}
          isCreating={isCreatingJ}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!jName.trim()) return;
                const item: TargetJournal = {
                  id: uid("jrn"),
                  name: jName.trim(),
                  indexTier: jTier,
                  scope: jScope.trim(),
                  reviewDays: jDays.trim(),
                  apcNote: jApc.trim(),
                  urlOrNote: jUrl.trim(),
                };
                store.upsertJournal(item);
                setJName("");
                setJScope("");
                setJDays("");
                setJApc("");
                setJUrl("");
                setIsCreatingJ(false);
                setSelectedJId(item.id);
                setNotice("Jurnal sasaran berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Jurnal Sasaran</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Jurnal</label>
                <input
                  type="text"
                  value={jName}
                  onChange={(e) => setJName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Indeksasi</label>
                  <select
                    value={jTier}
                    onChange={(e) => setJTier(e.target.value as TargetJournal["indexTier"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Scopus Q1">Scopus Q1</option>
                    <option value="Scopus Q2">Scopus Q2</option>
                    <option value="Scopus Q3/Q4">Scopus Q3/Q4</option>
                    <option value="SINTA 1-2">SINTA 1-2</option>
                    <option value="SINTA 3-4">SINTA 3-4</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Estimasi Review</label>
                  <input
                    type="text"
                    value={jDays}
                    onChange={(e) => setJDays(e.target.value)}
                    placeholder="8–12 minggu"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ruang Lingkup (Aims & Scope)</label>
                <input
                  type="text"
                  value={jScope}
                  onChange={(e) => setJScope(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Catatan APC / Open Access</label>
                  <input
                    type="text"
                    value={jApc}
                    onChange={(e) => setJApc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tautan / Catatan</label>
                  <input
                    type="text"
                    value={jUrl}
                    onChange={(e) => setJUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jurnal
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingJ(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: PEER-REVIEW SUBMISSION WORKFLOW */}
      {activeTab === "peer-review-submission-workflow" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Submisi", value: `${store.submissions.length}` },
              {
                label: "Under Review",
                value: `${store.submissions.filter((s) => s.status === "Under Review").length}`,
              },
              {
                label: "Perlu Revisi",
                value: `${store.submissions.filter((s) => s.status === "Major Revision" || s.status === "Minor Revision").length}`,
                tone: "warning",
              },
              {
                label: "Accepted",
                value: `${store.submissions.filter((s) => s.status === "Accepted").length}`,
                tone: "positive",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sbTitle.trim() || !sbJournal.trim()) return;
                store.addSubmission({
                  id: uid("sub"),
                  manuscriptTitle: sbTitle.trim(),
                  journalName: sbJournal.trim(),
                  submittedDate: sbDate,
                  status: sbStatus,
                  reviewerNotes: sbNotes.trim(),
                });
                setSbTitle("");
                setSbJournal("");
                setSbNotes("");
                setNotice("Pelacakan submisi peer-review berhasil ditambahkan.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Submisi Naskah</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Naskah</label>
                <input
                  type="text"
                  value={sbTitle}
                  onChange={(e) => setSbTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Jurnal Tujuan</label>
                <input
                  type="text"
                  value={sbJournal}
                  onChange={(e) => setSbJournal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tanggal Submisi</label>
                  <input
                    type="date"
                    value={sbDate}
                    onChange={(e) => setSbDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Status Awal</label>
                  <select
                    value={sbStatus}
                    onChange={(e) => setSbStatus(e.target.value as SubmissionStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {SUBMISSION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan Editor / Reviewer</label>
                <textarea
                  rows={2}
                  value={sbNotes}
                  onChange={(e) => setSbNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Submisi
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h3 className="text-sm font-semibold text-foreground">
                  Status Submisi Aktif ({store.submissions.length})
                </h3>
              </div>
              {store.submissions.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada catatan submisi jurnal.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.submissions.map((sb) => (
                    <div
                      key={sb.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{sb.manuscriptTitle}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {sb.journalName} · {sb.submittedDate}
                        </p>
                        {sb.reviewerNotes && (
                          <p className="text-[11px] text-muted-foreground mt-1">{sb.reviewerNotes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={sb.status}
                          onChange={(e) =>
                            store.updateSubmissionStatus(sb.id, e.target.value as SubmissionStatus)
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                        >
                          {SUBMISSION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => store.deleteSubmission(sb.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus submisi"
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
        </div>
      )}

      {/* TAB 6: PUBLICATION ETHICS GUIDE */}
      {activeTab === "publication-ethics-guide" && (
        <T26CoursePlayer
          lessons={ETHICS_LESSONS}
          completedIds={store.completedEthicsGuideIds}
          onToggleComplete={store.toggleEthicsGuide}
        />
      )}
    </div>
  );
}
