import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  FilePlus2,
  GraduationCap,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  T26CoursePlayer,
  TemplateHeader,
} from "./TemplatePrimitives";

export type LearningSkillsTab =
  | "study-plan"
  | "study-dashboard"
  | "learning-guide"
  | "skill-inventory"
  | "skill-gap-matrix"
  | "skill-analytics"
  | "reading-log"
  | "book-summary"
  | "reading-guide";

interface StudyPlanItem {
  id: string;
  topic: string;
  resource: string;
  stage: "Planned" | "Studying" | "Practicing" | "Mastered";
  targetHours: number;
  loggedMinutes: number;
  updatedAt: string;
}

interface SkillItem {
  id: string;
  name: string;
  domain: string;
  currentLevel: number;
  targetLevel: number;
  evidence: string;
  lastPracticed: string;
}

interface ReadingItem {
  id: string;
  title: string;
  author: string;
  format: "Buku" | "Artikel" | "Paper" | "Kursus";
  status: "To Read" | "Reading" | "Finished";
  pagesRead: number;
  totalPages: number;
  rating: number;
}

interface BookSummary {
  id: string;
  bookTitle: string;
  bigIdea: string;
  takeaways: string;
  application: string;
  createdAt: string;
}

interface LearningSkillsState {
  studyPlans: StudyPlanItem[];
  skills: SkillItem[];
  readings: ReadingItem[];
  summaries: BookSummary[];
  completedLearningGuideIds: string[];
  completedReadingGuideIds: string[];
  upsertStudyPlan: (item: StudyPlanItem) => void;
  deleteStudyPlan: (id: string) => void;
  upsertSkill: (item: SkillItem) => void;
  deleteSkill: (id: string) => void;
  upsertReading: (item: ReadingItem) => void;
  deleteReading: (id: string) => void;
  addSummary: (item: BookSummary) => void;
  upsertSummary: (item: BookSummary) => void;
  deleteSummary: (id: string) => void;
  toggleLearningGuideId: (id: string) => void;
  toggleReadingGuideId: (id: string) => void;
}

const useLearningSkillsStore = create<LearningSkillsState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      studyPlans: [],
      skills: [],
      readings: [],
      summaries: [],
      completedLearningGuideIds: [],
      completedReadingGuideIds: [],
      upsertStudyPlan: (item) =>
        set((s) => ({
          studyPlans: s.studyPlans.some((p) => p.id === item.id)
            ? s.studyPlans.map((p) => (p.id === item.id ? item : p))
            : [item, ...s.studyPlans],
        })),
      deleteStudyPlan: (id) =>
        set((s) => ({ studyPlans: s.studyPlans.filter((p) => p.id !== id) })),
      upsertSkill: (item) =>
        set((s) => ({
          skills: s.skills.some((k) => k.id === item.id)
            ? s.skills.map((k) => (k.id === item.id ? item : k))
            : [item, ...s.skills],
        })),
      deleteSkill: (id) =>
        set((s) => ({ skills: s.skills.filter((k) => k.id !== id) })),
      upsertReading: (item) =>
        set((s) => ({
          readings: s.readings.some((r) => r.id === item.id)
            ? s.readings.map((r) => (r.id === item.id ? item : r))
            : [item, ...s.readings],
        })),
      deleteReading: (id) =>
        set((s) => ({ readings: s.readings.filter((r) => r.id !== id) })),
      addSummary: (item) => set((s) => ({ summaries: [item, ...s.summaries] })),
      upsertSummary: (item) =>
        set((s) => ({
          summaries: s.summaries.some((x) => x.id === item.id)
            ? s.summaries.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.summaries],
        })),
      deleteSummary: (id) =>
        set((s) => ({ summaries: s.summaries.filter((x) => x.id !== id) })),
      toggleLearningGuideId: (id) =>
        set((s) => {
          const cur = s.completedLearningGuideIds ?? [];
          return {
            completedLearningGuideIds: cur.includes(id)
              ? cur.filter((x) => x !== id)
              : [...cur, id],
          };
        }),
      toggleReadingGuideId: (id) =>
        set((s) => {
          const cur = s.completedReadingGuideIds ?? [];
          return {
            completedReadingGuideIds: cur.includes(id)
              ? cur.filter((x) => x !== id)
              : [...cur, id],
          };
        }),
    }),
    {
      name: "personal_learning_skills_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const SKILL_DOMAINS = [
  "Teknis & Digital",
  "Komunikasi & Bahasa",
  "Bisnis & Analitik",
  "Kreatif & Desain",
  "Kepemimpinan",
];

const LEARNING_GUIDES = [
  {
    id: "lg-1",
    category: "Retensi",
    title: "Active Recall (Pengujian Aktif)",
    summary:
      "Tutup catatan lalu tuliskan kembali inti konsep dari ingatan sebelum membuka sumber. Jauh lebih efektif dibanding sekadar membaca ulang.",
    takeaway: "Uji diri tanpa membuka buku → cek celah → ulangi bagian yang lupa",
    steps: [
      "Setelah membaca 1 sub-bab, tutup buku selama 3 menit.",
      "Tulis 3–5 poin kunci dari ingatan di kertas kosong.",
      "Bandingkan dengan materi asli untuk menemukan celah pemahaman.",
    ],
  },
  {
    id: "lg-2",
    category: "Memori Jangka Panjang",
    title: "Spaced Repetition (Pengulangan Berjeda)",
    summary:
      "Ulas kembali materi pada jeda hari ke-1, hari ke-3, hari ke-7, dan hari ke-30 untuk memutus kurva lupa.",
    takeaway: "Interval melebar (1 → 3 → 7 → 30 hari) mengunci memori jangka panjang",
    steps: [
      "Catat tanggal sesi belajar pertama di Study Plan.",
      "Jadwalkan ulasan singkat 10 menit di hari ke-3 dan hari ke-7.",
      "Fokuskan ulasan hanya pada konsep yang masih terasa samar.",
    ],
  },
  {
    id: "lg-3",
    category: "Pemahaman Mendalam",
    title: "Teknik Feynman",
    summary:
      "Jelaskan topik rumit dengan bahasa sederhana seolah mengajari pemula; bagian yang macet menandakan celah pemahaman Anda.",
    takeaway: "Bila belum bisa dijelaskan sederhana, berarti konsepnya belum tuntas",
    steps: [
      "Pilih satu konsep inti dari topik yang sedang dipelajari.",
      "Tuliskan penjelasan tanpa istilah jargon seolah untuk pelajar SMP.",
      "Perbaiki bagian yang berputar-putar dengan merujuk ulang ke sumber.",
    ],
  },
  {
    id: "lg-4",
    category: "Penguasaan Skill",
    title: "Deliberate Practice",
    summary:
      "Latih sub-keterampilan paling sulit sedikit di atas zona nyaman dengan umpan balik terukur, bukan mengulang yang sudah dikuasai.",
    takeaway: "Pecah keahlian besar menjadi sub-skill spesifik dengan target jelas",
    steps: [
      "Identifikasi keahlian dengan selisih terbesar di Skill Gap Matrix.",
      "Rancang sesi latihan 30–45 menit dengan satu tolok ukur keberhasilan.",
      "Catat bukti hasil latihan pada Skill Inventory.",
    ],
  },
];

const READING_GUIDES = [
  {
    id: "rg-1",
    category: "Kurasi",
    title: "Inspectional Reading (Pratinjau 15 Menit)",
    summary:
      "Pindai daftar isi, pengantar, dan ringkasan bab sebelum berkomitmen membaca penuh untuk memastikan relevansi buku.",
    takeaway: "15 menit pratinjau menghemat belasan jam membaca buku yang kurang tepat",
    steps: [
      "Baca daftar isi dan pilih 2 bab yang paling menjawab pertanyaan Anda.",
      "Baca paragraf awal dan akhir bab inti untuk menangkap struktur argumen.",
    ],
  },
  {
    id: "rg-2",
    category: "Sintesis",
    title: "Progressive Summarization",
    summary:
      "Saring bacaan dalam 3 lapis: kutipan mentah -> poin tebal inti -> 3 kalimat penerapan pribadi di Book Summary Template.",
    takeaway: "Ringkasan pribadi jauh lebih mudah dipakai ulang daripada ratusan sorotan",
    steps: [
      "Tandai kutipan penting saat membaca.",
      "Pindahkan 3 poin terkuat ke Book Summary Template segera setelah selesai.",
      "Tuliskan minimal 1 aksi nyata yang akan diuji minggu ini.",
    ],
  },
  {
    id: "rg-3",
    category: "Berpikir Kritis",
    title: "Syntopical Reading",
    summary:
      "Bandingkan 2–3 sumber berbeda pada topik yang sama agar terbentuk kerangka berpikir yang seimbang dan kritis.",
    takeaway: "Satu topik dari 3 sudut pandang menghasilkan pemahaman yang matang",
    steps: [
      "Kelompokkan bacaan bertema sama di Reading Log.",
      "Bandingkan titik temu dan perbedaan argumen tiap penulis.",
    ],
  },
  {
    id: "rg-4",
    category: "Efisiensi",
    title: "Aturan 50 Halaman",
    summary:
      "Boleh berhenti membaca buku yang tidak memberi nilai relevan setelah 50 halaman dan alihkan waktu ke sumber yang lebih tepat.",
    takeaway: "Waktu baca terbatas; utamakan buku yang memperkaya keputusan nyata",
    steps: [
      "Evaluasi relevansi bacaan setelah 50 halaman pertama.",
      "Jika tidak relevan, pindahkan fokus ke daftar bacaan prioritas berikutnya.",
    ],
  },
];

const TAB_META: Record<
  LearningSkillsTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "study-plan": {
    title: "Study Plan Workflow",
    subtitle:
      "Jalankan kurikulum belajar mandiri per topik aktif, catat sesi 30 menit, dan pantau progres di panel kurikulum.",
    templateCode: "T26 Learning & Course Player",
  },
  "study-dashboard": {
    title: "Study Session Dashboard",
    subtitle:
      "Ringkasan jam belajar, grafik durasi per topik, dan rasio penguasaan dari catatan belajar Anda.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "learning-guide": {
    title: "Effective Self-Learning Guide",
    subtitle:
      "Modul panduan metode belajar berbasis riset kognitif dengan pelacakan progres bacaan.",
    templateCode: "T26 Learning & Course Player",
  },
  "skill-inventory": {
    title: "Personal Skill Inventory",
    subtitle:
      "Koleksi keahlian pribadi dengan pencarian, filter domain, dan inspector detail untuk pembaruan level.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "skill-gap-matrix": {
    title: "Skill Gap Matrix",
    subtitle:
      "Evaluasi jarak antara level keahlian saat ini dan target dengan pratinjau prioritas latihan real-time.",
    templateCode: "T07 Structured Form & Preview",
  },
  "skill-analytics": {
    title: "Skill Mastery Analytics",
    subtitle:
      "Dashboard rata-rata penguasaan per domain dan persentase keahlian yang telah mencapai target.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "reading-log": {
    title: "Reading Log",
    subtitle:
      "Koleksi buku, artikel, dan materi bacaan dengan filter status dan inspector progres halaman.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "book-summary": {
    title: "Book Summary Template",
    subtitle:
      "Editor dokumen intisari bacaan (gagasan utama, poin penting, penerapan) lengkap dengan outline arsip.",
    templateCode: "T02 Document & Content Editor",
  },
  "reading-guide": {
    title: "Personal Reading Guide",
    subtitle:
      "Kurikulum teknik membaca strategis agar bacaan berubah menjadi pengetahuan terapan.",
    templateCode: "T26 Learning & Course Player",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface LearningSkillsAppProps {
  activeTab: LearningSkillsTab;
  onChangeTab: (tab: LearningSkillsTab) => void;
  onBackToHub: () => void;
}

export function LearningSkillsApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: LearningSkillsAppProps) {
  const store = useLearningSkillsStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T26 Study Plan state
  const [activeStudyId, setActiveStudyId] = useState<string | null>(null);
  const [showNewStudyForm, setShowNewStudyForm] = useState(false);
  const [stTopic, setStTopic] = useState("");
  const [stResource, setStResource] = useState("");
  const [stTargetHours, setStTargetHours] = useState(10);

  // T03 Skill Inventory state
  const [skSearch, setSkSearch] = useState("");
  const [skFilterDomain, setSkFilterDomain] = useState("ALL");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [isCreatingSkill, setIsCreatingSkill] = useState(false);
  const [skName, setSkName] = useState("");
  const [skDomain, setSkDomain] = useState(SKILL_DOMAINS[0]);
  const [skCurrent, setSkCurrent] = useState(2);
  const [skTarget, setSkTarget] = useState(4);
  const [skEvidence, setSkEvidence] = useState("");

  // T07 Skill Gap Matrix filter
  const [gapFilterDomain, setGapFilterDomain] = useState("ALL");
  const [gapOnlyOpen, setGapOnlyOpen] = useState(false);

  // T03 Reading Log state
  const [rdSearch, setRdSearch] = useState("");
  const [rdFilterStatus, setRdFilterStatus] = useState("ALL");
  const [selectedReadingId, setSelectedReadingId] = useState<string | null>(null);
  const [isCreatingReading, setIsCreatingReading] = useState(false);
  const [rdTitle, setRdTitle] = useState("");
  const [rdAuthor, setRdAuthor] = useState("");
  const [rdFormat, setRdFormat] = useState<ReadingItem["format"]>("Buku");
  const [rdTotal, setRdTotal] = useState(200);

  // T02 Book Summary Document Editor state
  const [editingSumId, setEditingSumId] = useState<string | null>(null);
  const [sumTitle, setSumTitle] = useState("");
  const [sumBigIdea, setSumBigIdea] = useState("");
  const [sumTakeaways, setSumTakeaways] = useState("");
  const [sumApply, setSumApply] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "study-plan",
        label: `Study Plan (${store.studyPlans.length})`,
        active: activeTab === "study-plan",
        onSelect: () => onChangeTab("study-plan"),
      },
      {
        id: "study-dashboard",
        label: "Study Dashboard",
        active: activeTab === "study-dashboard",
        onSelect: () => onChangeTab("study-dashboard"),
      },
      {
        id: "learning-guide",
        label: `Learning Guide (${LEARNING_GUIDES.length})`,
        active: activeTab === "learning-guide",
        onSelect: () => onChangeTab("learning-guide"),
      },
      {
        id: "skill-inventory",
        label: `Skill Inventory (${store.skills.length})`,
        active: activeTab === "skill-inventory",
        onSelect: () => onChangeTab("skill-inventory"),
      },
      {
        id: "skill-gap-matrix",
        label: "Skill Gap Matrix",
        active: activeTab === "skill-gap-matrix",
        onSelect: () => onChangeTab("skill-gap-matrix"),
      },
      {
        id: "skill-analytics",
        label: "Skill Mastery",
        active: activeTab === "skill-analytics",
        onSelect: () => onChangeTab("skill-analytics"),
      },
      {
        id: "reading-log",
        label: `Reading Log (${store.readings.length})`,
        active: activeTab === "reading-log",
        onSelect: () => onChangeTab("reading-log"),
      },
      {
        id: "book-summary",
        label: `Book Summary (${store.summaries.length})`,
        active: activeTab === "book-summary",
        onSelect: () => onChangeTab("book-summary"),
      },
      {
        id: "reading-guide",
        label: `Reading Guide (${READING_GUIDES.length})`,
        active: activeTab === "reading-guide",
        onSelect: () => onChangeTab("reading-guide"),
      },
    ],
    [
      activeTab,
      store.studyPlans.length,
      store.skills.length,
      store.readings.length,
      store.summaries.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "study-plan", label: "Study Plan", count: store.studyPlans.length },
      { id: "study-dashboard", label: "Study Stats" },
      { id: "learning-guide", label: "Learning Guide" },
      { id: "skill-inventory", label: "Skills", count: store.skills.length },
      { id: "skill-gap-matrix", label: "Skill Gap" },
      { id: "skill-analytics", label: "Mastery" },
      { id: "reading-log", label: "Reading Log", count: store.readings.length },
      { id: "book-summary", label: "Summaries", count: store.summaries.length },
      { id: "reading-guide", label: "Reading Guide" },
    ],
    [
      store.studyPlans.length,
      store.skills.length,
      store.readings.length,
      store.summaries.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      studyPlans: store.studyPlans,
      skills: store.skills,
      readings: store.readings,
      summaries: store.summaries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learning-skills-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const studyStats = useMemo(() => {
    const totalMinutes = store.studyPlans.reduce((s, p) => s + p.loggedMinutes, 0);
    const totalTargetHours = store.studyPlans.reduce(
      (s, p) => s + p.targetHours,
      0
    );
    const mastered = store.studyPlans.filter((p) => p.stage === "Mastered").length;
    const totalHours = Number((totalMinutes / 60).toFixed(1));
    const overallPct =
      totalTargetHours > 0
        ? Math.min(100, Math.round((totalHours / totalTargetHours) * 100))
        : 0;
    return {
      totalHours,
      totalTargetHours,
      mastered,
      overallPct,
      active: store.studyPlans.filter(
        (p) => p.stage === "Studying" || p.stage === "Practicing"
      ).length,
    };
  }, [store.studyPlans]);

  const skillAnalytics = useMemo(() => {
    const byDomain = new Map<
      string,
      { sum: number; targetSum: number; count: number }
    >();
    for (const sk of store.skills) {
      const cur = byDomain.get(sk.domain) || { sum: 0, targetSum: 0, count: 0 };
      cur.sum += sk.currentLevel;
      cur.targetSum += sk.targetLevel;
      cur.count += 1;
      byDomain.set(sk.domain, cur);
    }
    const domains = Array.from(byDomain.entries()).map(([domain, v]) => ({
      domain,
      count: v.count,
      avgCurrent: Number((v.sum / v.count).toFixed(1)),
      avgTarget: Number((v.targetSum / v.count).toFixed(1)),
      pct:
        v.targetSum > 0
          ? Math.min(100, Math.round((v.sum / v.targetSum) * 100))
          : 0,
    }));
    const onTarget = store.skills.filter(
      (s) => s.currentLevel >= s.targetLevel
    ).length;
    const onTargetPct =
      store.skills.length > 0
        ? Math.round((onTarget / store.skills.length) * 100)
        : 0;
    return { domains, onTarget, onTargetPct };
  }, [store.skills]);

  const filteredSkills = useMemo(() => {
    const q = skSearch.trim().toLowerCase();
    return store.skills.filter((sk) => {
      if (skFilterDomain !== "ALL" && sk.domain !== skFilterDomain) return false;
      if (!q) return true;
      return (
        sk.name.toLowerCase().includes(q) ||
        sk.domain.toLowerCase().includes(q) ||
        sk.evidence.toLowerCase().includes(q)
      );
    });
  }, [store.skills, skSearch, skFilterDomain]);

  const filteredReadings = useMemo(() => {
    const q = rdSearch.trim().toLowerCase();
    return store.readings.filter((r) => {
      if (rdFilterStatus !== "ALL" && r.status !== rdFilterStatus) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.format.toLowerCase().includes(q)
      );
    });
  }, [store.readings, rdSearch, rdFilterStatus]);

  const gapSkills = useMemo(() => {
    return [...store.skills]
      .filter((sk) => {
        if (gapFilterDomain !== "ALL" && sk.domain !== gapFilterDomain)
          return false;
        if (gapOnlyOpen && sk.currentLevel >= sk.targetLevel) return false;
        return true;
      })
      .sort(
        (a, b) =>
          b.targetLevel - b.currentLevel - (a.targetLevel - a.currentLevel)
      );
  }, [store.skills, gapFilterDomain, gapOnlyOpen]);

  const activeStudyIdx = useMemo(() => {
    if (store.studyPlans.length === 0) return -1;
    const idx = store.studyPlans.findIndex((p) => p.id === activeStudyId);
    return idx >= 0 ? idx : 0;
  }, [store.studyPlans, activeStudyId]);

  const activeStudy =
    activeStudyIdx >= 0 ? store.studyPlans[activeStudyIdx] : null;

  const summaryWordCount = useMemo(() => {
    const combined = `${sumBigIdea} ${sumTakeaways} ${sumApply}`.trim();
    if (!combined) return 0;
    return combined.split(/\s+/).length;
  }, [sumBigIdea, sumTakeaways, sumApply]);

  const heading = TAB_META[activeTab];

  const resetSummaryEditor = () => {
    setEditingSumId(null);
    setSumTitle("");
    setSumBigIdea("");
    setSumTakeaways("");
    setSumApply("");
  };

  const loadSummaryToEditor = (s: BookSummary) => {
    setEditingSumId(s.id);
    setSumTitle(s.bookTitle);
    setSumBigIdea(s.bigIdea);
    setSumTakeaways(s.takeaways);
    setSumApply(s.application);
  };

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as LearningSkillsTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Sync: Living and Lifestyle"
            aria-label="Kembali ke Sync: Living and Lifestyle"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Learning & Skills"
            aria-label="Ekspor JSON Learning & Skills"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Learning & Skills"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-border bg-muted/40 text-xs text-foreground">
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

      {/* TAB 1: STUDY PLAN (T26 Learning & Course Player) */}
      {activeTab === "study-plan" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Active Study Stage or Create Form */}
          <div className="lg:col-span-8 space-y-4">
            {showNewStudyForm || !activeStudy ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!stTopic.trim()) return;
                  const nextId = `st-${Date.now()}`;
                  store.upsertStudyPlan({
                    id: nextId,
                    topic: stTopic.trim(),
                    resource: stResource.trim(),
                    stage: "Planned",
                    targetHours: Math.max(1, Number(stTargetHours) || 10),
                    loggedMinutes: 0,
                    updatedAt: todayIso(),
                  });
                  setStTopic("");
                  setStResource("");
                  setShowNewStudyForm(false);
                  setActiveStudyId(nextId);
                  setNotice("Topik belajar ditambahkan ke Study Plan.");
                }}
                className="rounded-2xl border border-border bg-card p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Tambah Modul / Topik Studi Baru
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Susun kurikulum belajar mandiri Anda lalu catat sesi 30 menit langsung dari stage belajar.
                    </p>
                  </div>
                  {store.studyPlans.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNewStudyForm(false)}
                      className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Topik Belajar
                  </label>
                  <input
                    type="text"
                    value={stTopic}
                    onChange={(e) => setStTopic(e.target.value)}
                    placeholder="Contoh: Analisis Keuangan Dasar / Bahasa Arab"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">
                      Sumber Utama (buku / kursus / silabus)
                    </label>
                    <input
                      type="text"
                      value={stResource}
                      onChange={(e) => setStResource(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Target Jam Belajar
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={stTargetHours}
                      onChange={(e) => setStTargetHours(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Kurikulum Studi
                </button>
              </form>
            ) : (
              (() => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (activeStudy.loggedMinutes / (activeStudy.targetHours * 60)) *
                      100
                  )
                );
                return (
                  <article className="rounded-2xl border border-border bg-card p-6 space-y-5">
                    <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
                      <p className="text-xs font-medium text-muted-foreground tabular-nums">
                        Topik {activeStudyIdx + 1} dari {store.studyPlans.length} ·{" "}
                        {activeStudy.stage}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          store.deleteStudyPlan(activeStudy.id);
                          setActiveStudyId(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        Hapus Topik
                      </button>
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-xl font-bold tracking-tight text-foreground">
                        {activeStudy.topic}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Sumber: {activeStudy.resource || "Belum diisi"} · Terakhir diperbarui{" "}
                        <span className="tabular-nums">{activeStudy.updatedAt}</span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-medium text-foreground">
                          Progres Jam Belajar
                        </span>
                        <span className="font-semibold text-foreground">
                          {(activeStudy.loggedMinutes / 60).toFixed(1)} /{" "}
                          {activeStudy.targetHours} jam ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={activeStudyIdx <= 0}
                          onClick={() =>
                            setActiveStudyId(
                              store.studyPlans[activeStudyIdx - 1]?.id ?? null
                            )
                          }
                          className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 cursor-pointer"
                        >
                          Sebelumnya
                        </button>
                        <button
                          type="button"
                          disabled={activeStudyIdx >= store.studyPlans.length - 1}
                          onClick={() =>
                            setActiveStudyId(
                              store.studyPlans[activeStudyIdx + 1]?.id ?? null
                            )
                          }
                          className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 cursor-pointer"
                        >
                          Berikutnya
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={activeStudy.stage}
                          onChange={(e) =>
                            store.upsertStudyPlan({
                              ...activeStudy,
                              stage: e.target.value as StudyPlanItem["stage"],
                              updatedAt: todayIso(),
                            })
                          }
                          className="text-xs px-2.5 py-1.5 rounded-xl border border-border bg-background"
                        >
                          <option value="Planned">Planned</option>
                          <option value="Studying">Studying</option>
                          <option value="Practicing">Practicing</option>
                          <option value="Mastered">Mastered</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            store.upsertStudyPlan({
                              ...activeStudy,
                              loggedMinutes: activeStudy.loggedMinutes + 30,
                              stage:
                                activeStudy.stage === "Planned"
                                  ? "Studying"
                                  : activeStudy.stage,
                              updatedAt: todayIso(),
                            })
                          }
                          className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                        >
                          +30 Menit Sesi
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })()
            )}
          </div>

          {/* Right: Curriculum & Overall Progress */}
          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-foreground">
                Kurikulum Studi ({store.studyPlans.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowNewStudyForm(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="size-3" />
                Topik Baru
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-muted-foreground">Progres Jam Total</span>
                <span className="font-semibold text-foreground">
                  {studyStats.totalHours}/{studyStats.totalTargetHours} jam (
                  {studyStats.overallPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${studyStats.overallPct}%` }}
                />
              </div>
            </div>

            {store.studyPlans.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada topik studi. Tambahkan topik pertama di panel kiri.
              </p>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.studyPlans.map((p, idx) => {
                  const done = p.stage === "Mastered";
                  const current = !showNewStudyForm && activeStudy?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setShowNewStudyForm(false);
                        setActiveStudyId(p.id);
                      }}
                      className={`w-full text-left py-3 px-2 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        current ? "bg-primary/8 rounded-lg" : "hover:bg-muted/30"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {idx + 1}. {p.topic}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {p.stage} · {(p.loggedMinutes / 60).toFixed(1)}/{p.targetHours} jam
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: STUDY SESSION DASHBOARD (T01 Dashboard & Analytics) */}
      {activeTab === "study-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Jam Tercatat",
                value:
                  store.studyPlans.length > 0
                    ? `${studyStats.totalHours} jam`
                    : "—",
                sublabel: `${store.studyPlans.length} topik`,
              },
              {
                label: "Total Target Jam",
                value:
                  store.studyPlans.length > 0
                    ? `${studyStats.totalTargetHours} jam`
                    : "—",
              },
              {
                label: "Topik Aktif",
                value:
                  store.studyPlans.length > 0 ? String(studyStats.active) : "—",
                sublabel: "Studying & Practicing",
              },
              {
                label: "Topik Dikuasai",
                value:
                  store.studyPlans.length > 0
                    ? String(studyStats.mastered)
                    : "—",
                tone: studyStats.mastered > 0 ? "positive" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Jam Belajar Tercatat per Topik"
                bars={store.studyPlans.map((p) => ({
                  label: p.topic.slice(0, 12),
                  value: Number((p.loggedMinutes / 60).toFixed(1)),
                  displayValue: `${(p.loggedMinutes / 60).toFixed(1)}j`,
                }))}
                emptyLabel="Tambahkan topik belajar di Study Plan dan catat sesi 30 menit Anda untuk mengisi grafik ini."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Capaian Target Jam Studi"
                pct={studyStats.overallPct}
                centerLabel="Tercapai"
                legend={[
                  {
                    label: "Tercatat",
                    value: `${studyStats.totalHours} jam`,
                  },
                  {
                    label: "Target",
                    value: `${studyStats.totalTargetHours} jam`,
                  },
                  {
                    label: "Topik Mastered",
                    value: `${studyStats.mastered}/${store.studyPlans.length}`,
                  },
                ]}
              />
            </div>
          </div>

          {store.studyPlans.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2 bg-card/40">
              <GraduationCap className="size-7 text-muted-foreground/60 mx-auto" />
              <p className="text-sm font-medium text-foreground">
                Belum ada sesi studi tercatat
              </p>
              <button
                type="button"
                onClick={() => onChangeTab("study-plan")}
                className="mt-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                Buka Study Plan
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LEARNING GUIDE (T26 Learning & Course Player) */}
      {activeTab === "learning-guide" && (
        <T26CoursePlayer
          lessons={LEARNING_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Buat Topik di Study Plan",
            onAction: () => {
              setShowNewStudyForm(true);
              onChangeTab("study-plan");
            },
          }))}
          completedIds={store.completedLearningGuideIds ?? []}
          onToggleComplete={store.toggleLearningGuideId}
        />
      )}

      {/* TAB 4: SKILL INVENTORY (T03 Collection & Master-Detail) */}
      {activeTab === "skill-inventory" && (
        <T03MasterDetailShell
          items={filteredSkills}
          selectedId={selectedSkillId}
          onSelect={(id) => {
            setIsCreatingSkill(false);
            setSelectedSkillId(id);
          }}
          searchQuery={skSearch}
          onSearchChange={setSkSearch}
          searchPlaceholder="Cari keahlian atau bukti praktik..."
          filterSlot={
            <select
              value={skFilterDomain}
              onChange={(e) => setSkFilterDomain(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Domain</option>
              {SKILL_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingSkill(true);
            setSelectedSkillId(null);
          }}
          newLabel="Tambah Keahlian"
          emptyTitle="Belum ada keahlian tercatat"
          emptyDesc="Mulai inventarisasi keahlian pribadi beserta level penguasaan saat ini dan targetnya."
          isCreating={isCreatingSkill}
          renderRow={(sk) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {sk.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {sk.domain} · Level {sk.currentLevel}/5 → Target{" "}
                  {sk.targetLevel}/5
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground shrink-0">
                Gap {Math.max(0, sk.targetLevel - sk.currentLevel)}
              </span>
            </div>
          )}
          renderInspector={(sk) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{sk.name}</h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {sk.domain} · Terakhir dilatih {sk.lastPracticed}
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1 tabular-nums">
                    <span className="text-muted-foreground">Level Saat Ini</span>
                    <span className="font-semibold">{sk.currentLevel}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={sk.currentLevel}
                    onChange={(e) =>
                      store.upsertSkill({
                        ...sk,
                        currentLevel: Number(e.target.value),
                        lastPracticed: todayIso(),
                      })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1 tabular-nums">
                    <span className="text-muted-foreground">Level Target</span>
                    <span className="font-semibold">{sk.targetLevel}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={sk.targetLevel}
                    onChange={(e) =>
                      store.upsertSkill({
                        ...sk,
                        targetLevel: Number(e.target.value),
                      })
                    }
                    className="w-full"
                  />
                </div>
              </div>
              {sk.evidence && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3 text-xs text-foreground">
                  <p className="text-[11px] text-muted-foreground mb-1">
                    Bukti Praktik / Portofolio
                  </p>
                  {sk.evidence}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteSkill(sk.id);
                  setSelectedSkillId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Keahlian
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!skName.trim()) return;
                const nextId = `sk-${Date.now()}`;
                store.upsertSkill({
                  id: nextId,
                  name: skName.trim(),
                  domain: skDomain,
                  currentLevel: skCurrent,
                  targetLevel: skTarget,
                  evidence: skEvidence.trim(),
                  lastPracticed: todayIso(),
                });
                setSkName("");
                setSkEvidence("");
                setIsCreatingSkill(false);
                setSelectedSkillId(nextId);
                setNotice("Keahlian disimpan ke Personal Skill Inventory.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Keahlian Pribadi
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Keahlian
                </label>
                <input
                  type="text"
                  value={skName}
                  onChange={(e) => setSkName(e.target.value)}
                  placeholder="Contoh: Presentasi Eksekutif / SQL / Desain Sistem"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Domain
                </label>
                <select
                  value={skDomain}
                  onChange={(e) => setSkDomain(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  {SKILL_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                    Level Saat Ini ({skCurrent}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={skCurrent}
                    onChange={(e) => setSkCurrent(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                    Target ({skTarget}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={skTarget}
                    onChange={(e) => setSkTarget(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Bukti Praktik / Portofolio (opsional)
                </label>
                <input
                  type="text"
                  value={skEvidence}
                  onChange={(e) => setSkEvidence(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Keahlian
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingSkill(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: SKILL GAP MATRIX (T07 Structured Form & Preview) */}
      {activeTab === "skill-gap-matrix" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              Parameter Evaluasi Kesenjangan
            </h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Filter Domain
              </label>
              <select
                value={gapFilterDomain}
                onChange={(e) => setGapFilterDomain(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              >
                <option value="ALL">Semua Domain</option>
                {SKILL_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={gapOnlyOpen}
                onChange={(e) => setGapOnlyOpen(e.target.checked)}
              />
              Tampilkan hanya keahlian yang masih memiliki gap (&gt; 0)
            </label>
            <div className="pt-3 border-t border-border/60 space-y-2">
              <p className="text-xs text-muted-foreground">
                Keahlian diurutkan otomatis dari selisih terbesar ke terkecil untuk menentukan prioritas latihan mingguan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingSkill(true);
                  onChangeTab("skill-inventory");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                <Plus className="size-3.5" />
                Tambah Keahlian Baru
              </button>
            </div>
          </div>

          <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                Pratinjau Prioritas Gap ({gapSkills.length})
              </h3>
              <span className="text-xs text-muted-foreground">
                Skala 1–5 (Gelap = Saat Ini, Muda = Target)
              </span>
            </div>
            {gapSkills.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Award className="size-7 text-muted-foreground/60 mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Tidak ada kesenjangan keahlian untuk kriteria ini
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {gapSkills.map((sk) => {
                  const gap = Math.max(0, sk.targetLevel - sk.currentLevel);
                  return (
                    <div
                      key={sk.id}
                      className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {sk.name} · {sk.domain}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          Gap {gap} level ({sk.currentLevel} → {sk.targetLevel})
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-primary/25 rounded-full"
                          style={{ width: `${sk.targetLevel * 20}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 bg-primary rounded-full"
                          style={{ width: `${sk.currentLevel * 20}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 6: SKILL MASTERY ANALYTICS (T01 Dashboard & Analytics) */}
      {activeTab === "skill-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Keahlian Terdata",
                value:
                  store.skills.length > 0 ? String(store.skills.length) : "—",
              },
              {
                label: "Mencapai Target",
                value:
                  store.skills.length > 0
                    ? String(skillAnalytics.onTarget)
                    : "—",
                tone: skillAnalytics.onTarget > 0 ? "positive" : "default",
              },
              {
                label: "Jumlah Domain Aktif",
                value:
                  store.skills.length > 0
                    ? String(skillAnalytics.domains.length)
                    : "—",
              },
              {
                label: "Rasio Capaian Target",
                value:
                  store.skills.length > 0
                    ? `${skillAnalytics.onTargetPct}%`
                    : "—",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Persentase Penguasaan per Domain"
                bars={skillAnalytics.domains.map((d) => ({
                  label: d.domain.split(" ")[0],
                  value: d.pct,
                  displayValue: `${d.pct}%`,
                }))}
                emptyLabel="Catat keahlian di Personal Skill Inventory untuk melihat penguasaan per domain."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Keahlian Mencapai Target"
                pct={skillAnalytics.onTargetPct}
                centerLabel="On Target"
                legend={
                  skillAnalytics.domains.length > 0
                    ? skillAnalytics.domains.map((d) => ({
                        label: d.domain,
                        value: `${d.avgCurrent}/${d.avgTarget}`,
                      }))
                    : [{ label: "Belum ada domain", value: "—" }]
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: READING LOG (T03 Collection & Master-Detail) */}
      {activeTab === "reading-log" && (
        <T03MasterDetailShell
          items={filteredReadings}
          selectedId={selectedReadingId}
          onSelect={(id) => {
            setIsCreatingReading(false);
            setSelectedReadingId(id);
          }}
          searchQuery={rdSearch}
          onSearchChange={setRdSearch}
          searchPlaceholder="Cari judul buku, penulis, atau format..."
          filterSlot={
            <select
              value={rdFilterStatus}
              onChange={(e) => setRdFilterStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Status</option>
              <option value="To Read">To Read</option>
              <option value="Reading">Reading</option>
              <option value="Finished">Finished</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingReading(true);
            setSelectedReadingId(null);
          }}
          newLabel="Tambah Bacaan"
          emptyTitle="Belum ada bacaan tercatat"
          emptyDesc="Tambahkan buku, artikel, paper, atau kursus yang sedang atau ingin Anda baca."
          isCreating={isCreatingReading}
          renderRow={(r) => {
            const pct = Math.min(
              100,
              Math.round((r.pagesRead / r.totalPages) * 100)
            );
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {r.title}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {r.author || "Tanpa penulis"} · {r.format} · {r.status}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-foreground shrink-0">
                  {pct}%
                </span>
              </div>
            );
          }}
          renderInspector={(r) => {
            const pct = Math.min(
              100,
              Math.round((r.pagesRead / r.totalPages) * 100)
            );
            return (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {r.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {r.author || "Tanpa penulis"} · {r.format} · {r.status}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-muted-foreground">Progres Halaman</span>
                    <span className="font-semibold">
                      {r.pagesRead}/{r.totalPages} hal ({pct}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={r.totalPages}
                    value={r.pagesRead}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      store.upsertReading({
                        ...r,
                        pagesRead: val,
                        status:
                          val >= r.totalPages
                            ? "Finished"
                            : val > 0
                              ? "Reading"
                              : "To Read",
                      });
                    }}
                    className="w-full"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => {
                      resetSummaryEditor();
                      setSumTitle(r.title);
                      onChangeTab("book-summary");
                    }}
                    className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                  >
                    Tulis Ringkasan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteReading(r.id);
                      setSelectedReadingId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            );
          }}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rdTitle.trim()) return;
                const nextId = `rd-${Date.now()}`;
                store.upsertReading({
                  id: nextId,
                  title: rdTitle.trim(),
                  author: rdAuthor.trim(),
                  format: rdFormat,
                  status: "Reading",
                  pagesRead: 0,
                  totalPages: Math.max(1, Number(rdTotal) || 100),
                  rating: 0,
                });
                setRdTitle("");
                setRdAuthor("");
                setIsCreatingReading(false);
                setSelectedReadingId(nextId);
                setNotice("Bacaan ditambahkan ke Reading Log.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Daftar Bacaan
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Judul Buku / Artikel
                </label>
                <input
                  type="text"
                  value={rdTitle}
                  onChange={(e) => setRdTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Penulis
                  </label>
                  <input
                    type="text"
                    value={rdAuthor}
                    onChange={(e) => setRdAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Format
                  </label>
                  <select
                    value={rdFormat}
                    onChange={(e) =>
                      setRdFormat(e.target.value as ReadingItem["format"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Buku">Buku</option>
                    <option value="Artikel">Artikel</option>
                    <option value="Paper">Paper</option>
                    <option value="Kursus">Kursus</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Total Halaman / Bagian
                </label>
                <input
                  type="number"
                  min={1}
                  value={rdTotal}
                  onChange={(e) => setRdTotal(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Bacaan
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingReading(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 8: BOOK SUMMARY TEMPLATE (T02 Document & Content Editor) */}
      {activeTab === "book-summary" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: T02 Document Editor Canvas */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sumTitle.trim() || !sumBigIdea.trim()) return;
              const existing = store.summaries.find((x) => x.id === editingSumId);
              const nextId = existing?.id || `sum-${Date.now()}`;
              store.upsertSummary({
                id: nextId,
                bookTitle: sumTitle.trim(),
                bigIdea: sumBigIdea.trim(),
                takeaways: sumTakeaways.trim(),
                application: sumApply.trim(),
                createdAt: existing?.createdAt || todayIso(),
              });
              setEditingSumId(nextId);
              setNotice("Dokumen ringkasan bacaan disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            {/* T02 Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BookOpen className="size-3.5" />
                <span>
                  {editingSumId ? "Menyunting Dokumen" : "Dokumen Ringkasan Baru"} ·{" "}
                  <span className="tabular-nums">{summaryWordCount} kata</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetSummaryEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Dokumen Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Dokumen
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <input
                  type="text"
                  value={sumTitle}
                  onChange={(e) => setSumTitle(e.target.value)}
                  placeholder="Judul Buku / Artikel..."
                  className="w-full text-xl font-bold tracking-tight bg-transparent border-b border-border/60 pb-2 focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  1. Gagasan Utama (1–2 kalimat inti)
                </label>
                <textarea
                  rows={2}
                  value={sumBigIdea}
                  onChange={(e) => setSumBigIdea(e.target.value)}
                  placeholder="Apa argumen terpenting yang ingin disampaikan penulis?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  2. Tiga Poin Penting
                </label>
                <textarea
                  rows={5}
                  value={sumTakeaways}
                  onChange={(e) => setSumTakeaways(e.target.value)}
                  placeholder="- Poin 1&#10;- Poin 2&#10;- Poin 3"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  3. Rencana Penerapan Nyata
                </label>
                <textarea
                  rows={3}
                  value={sumApply}
                  onChange={(e) => setSumApply(e.target.value)}
                  placeholder="Langkah konkret apa yang akan diterapkan dalam 7 hari ke depan?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
            </div>
          </form>

          {/* Right: T02 Document Outline & Saved Archive */}
          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Daftar Dokumen Ringkasan ({store.summaries.length})
            </h2>
            {store.summaries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-1.5">
                <BookOpen className="size-6 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-medium text-foreground">
                  Belum ada arsip ringkasan
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Tulis intisari bacaan di kanvas editor lalu klik Simpan Dokumen.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.summaries.map((s) => {
                  const active = editingSumId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`py-3 px-2 flex items-start justify-between gap-2 transition-colors ${
                        active ? "bg-primary/8 rounded-lg" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadSummaryToEditor(s)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-foreground truncate">
                          {s.bookTitle}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          {s.createdAt}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          store.deleteSummary(s.id);
                          if (editingSumId === s.id) resetSummaryEditor();
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus ringkasan"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 9: PERSONAL READING GUIDE (T26 Learning & Course Player) */}
      {activeTab === "reading-guide" && (
        <T26CoursePlayer
          lessons={READING_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Buka Reading Log",
            onAction: () => onChangeTab("reading-log"),
          }))}
          completedIds={store.completedReadingGuideIds ?? []}
          onToggleComplete={store.toggleReadingGuideId}
        />
      )}
    </div>
  );
}

export default LearningSkillsApp;
