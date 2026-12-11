import React, { useCallback, useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ArrowLeft,
  Database,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";

export type LifeReflectionTab =
  | "periodic-review"
  | "values-compass"
  | "life-lessons";

export type ReviewCadence = "mingguan" | "bulanan" | "tahunan";

export interface PeriodicReviewEntry {
  id: string;
  cadence: ReviewCadence;
  periodLabel: string;
  date: string;
  satisfactionScore: number; // 1-5
  wins: string;
  challenges: string;
  energyDrains: string;
  nextPeriodFocus: string;
}

export interface CoreValueItem {
  id: string;
  valueName: string;
  definition: string;
  alignmentScore: number; // 1-5
  weeklyAction: string;
}

export type LessonDomain =
  | "karier"
  | "relasi"
  | "kesehatan"
  | "finansial"
  | "karakter";

export interface LifeLessonEntry {
  id: string;
  date: string;
  domain: LessonDomain;
  title: string;
  context: string;
  takeaway: string;
}

// Public template presets & value prompts (AGENTS.md §3)
const REVIEW_TEMPLATES: {
  id: string;
  cadence: ReviewCadence;
  label: string;
  promptHint: string;
}[] = [
  {
    id: "tpl-weekly",
    cadence: "mingguan",
    label: "Template Evaluasi Mingguan (15 Menit)",
    promptHint: "Fokus pada 3 pencapaian kecil, 1 hambatan utama, dan 1 prioritas pekan depan.",
  },
  {
    id: "tpl-monthly",
    cadence: "bulanan",
    label: "Template Evaluasi Bulanan (30 Menit)",
    promptHint: "Tinjau keseimbangan energi, proyek pribadi, kebiasaan, serta relasi terdekat.",
  },
  {
    id: "tpl-annual",
    cadence: "tahunan",
    label: "Template Refleksi Tahunan (Kompas Hidup)",
    promptHint: "Dokumentasikan momen penentu tahun ini, hal yang perlu dilepaskan, dan tema tahun berikutnya.",
  },
];

const CORE_VALUE_SUGGESTIONS = [
  { name: "Integritas", def: "Menjaga kesesuaian antara ucapan, janji, dan tindakan nyata." },
  { name: "Ketekunan", def: "Bertumbuh lewat konsistensi langkah kecil setiap hari." },
  { name: "Kehadiran Penuh", def: "Memberi perhatian utuh pada keluarga dan momen saat ini." },
  { name: "Kemandirian", def: "Mengambil tanggung jawab penuh atas keputusan dan arah hidup." },
  { name: "Kebermanfaatan", def: "Memastikan karya dan waktu memberi dampak baik bagi sesama." },
];

const LESSON_DOMAIN_LABELS: Record<LessonDomain, string> = {
  karier: "Karier & Karya",
  relasi: "Relasi & Keluarga",
  kesehatan: "Kesehatan & Energi",
  finansial: "Finansial",
  karakter: "Karakter & Prinsip",
};

interface LifeReflectionState {
  reviews: PeriodicReviewEntry[];
  values: CoreValueItem[];
  lessons: LifeLessonEntry[];
  upsertReview: (item: PeriodicReviewEntry) => void;
  deleteReview: (id: string) => void;
  upsertValue: (item: CoreValueItem) => void;
  deleteValue: (id: string) => void;
  upsertLesson: (item: LifeLessonEntry) => void;
  deleteLesson: (id: string) => void;
}

const useLifeReflectionStore = create<LifeReflectionState>()(
  persist(
    (set) => ({
      reviews: [],
      values: [],
      lessons: [],
      upsertReview: (item) =>
        set((s) => ({
          reviews: s.reviews.some((x) => x.id === item.id)
            ? s.reviews.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.reviews],
        })),
      deleteReview: (id) =>
        set((s) => ({ reviews: s.reviews.filter((x) => x.id !== id) })),
      upsertValue: (item) =>
        set((s) => ({
          values: s.values.some((x) => x.id === item.id)
            ? s.values.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.values],
        })),
      deleteValue: (id) =>
        set((s) => ({ values: s.values.filter((x) => x.id !== id) })),
      upsertLesson: (item) =>
        set((s) => ({
          lessons: s.lessons.some((x) => x.id === item.id)
            ? s.lessons.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.lessons],
        })),
      deleteLesson: (id) =>
        set((s) => ({ lessons: s.lessons.filter((x) => x.id !== id) })),
    }),
    {
      name: "personal-life-reflection-storage",
      storage: createWorkspaceStorage(),
    }
  )
);

function createReflectionSim() {
  return {
    reviews: [
      {
        id: "sim-rev-1",
        cadence: "mingguan" as ReviewCadence,
        periodLabel: "Minggu ke-10 · Maret 2026",
        date: "2026-03-08",
        satisfactionScore: 4,
        wins: "Menyelesaikan bacaan 1 buku non-fiksi dan menjaga olahraga 3x seminggu.",
        challenges: "Jadwal malam masih beberapa kali mundur karena membalas pesan kerja.",
        energyDrains: "Terlalu banyak berpindah konteks di siang hari.",
        nextPeriodFocus: "Menetapkan batas berhenti layar kerja pukul 19.00 dan blok fokus pagi.",
      },
    ],
    values: [
      {
        id: "sim-val-1",
        valueName: "Kehadiran Penuh",
        definition: "Memberikan perhatian utuh tanpa gawai saat makan bersama keluarga.",
        alignmentScore: 4,
        weeklyAction: "Simpan ponsel di ruangan lain setiap makan malam.",
      },
      {
        id: "sim-val-2",
        valueName: "Ketekunan",
        definition: "Membangun keahlian jangka panjang lewat latihan terukur.",
        alignmentScore: 3,
        weeklyAction: "Jadwalkan 45 menit belajar mendalam setiap Selasa dan Kamis pagi.",
      },
    ],
    lessons: [
      {
        id: "sim-les-1",
        date: "2026-02-20",
        domain: "karakter" as LessonDomain,
        title: "Menunda respons saat emosi tinggi menyelamatkan kualitas relasi",
        context: "Menghadapi perbedaan pendapat tajam dalam diskusi proyek.",
        takeaway: "Ambil jeda 15 menit untuk merumuskan inti masalah secara objektif sebelum membalas.",
      },
    ],
  };
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface LifeReflectionAppProps {
  activeTab: LifeReflectionTab;
  onChangeTab: (tab: LifeReflectionTab) => void;
  onBackToHub: () => void;
}

const TAB_HEADINGS: Record<LifeReflectionTab, { title: string; subtitle: string }> = {
  "periodic-review": {
    title: "Periodic Review Template",
    subtitle:
      "Evaluasi mingguan, bulanan, dan tahunan untuk mencatat capaian, hambatan, penguras energi, dan fokus periode berikutnya.",
  },
  "values-compass": {
    title: "Values Compass",
    subtitle:
      "Kompas nilai inti pribadi untuk menilai keselarasan hidup sehari-hari dan menentukan aksi mingguan yang konkret.",
  },
  "life-lessons": {
    title: "Life Lessons Archive",
    subtitle:
      "Arsip pelajaran bermakna lintas domain hidup agar kebijaksanaan dari pengalaman nyata mudah ditinjau kembali.",
  },
};

export const LifeReflectionApp: React.FC<LifeReflectionAppProps> = ({
  activeTab,
  onChangeTab,
  onBackToHub,
}) => {
  const local = useLifeReflectionStore();
  const [dataMode, setDataMode] = useState<"local" | "simulation">("local");
  const [sim, setSim] = useState(() => createReflectionSim());

  const reviews = dataMode === "local" ? local.reviews : sim.reviews;
  const values = dataMode === "local" ? local.values : sim.values;
  const lessons = dataMode === "local" ? local.lessons : sim.lessons;

  // Periodic review form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [cadence, setCadence] = useState<ReviewCadence>("mingguan");
  const [periodLabel, setPeriodLabel] = useState("");
  const [satisfactionScore, setSatisfactionScore] = useState(4);
  const [wins, setWins] = useState("");
  const [challenges, setChallenges] = useState("");
  const [energyDrains, setEnergyDrains] = useState("");
  const [nextPeriodFocus, setNextPeriodFocus] = useState("");

  // Value form
  const [showValueForm, setShowValueForm] = useState(false);
  const [valueName, setValueName] = useState("");
  const [valueDef, setValueDef] = useState("");
  const [alignmentScore, setAlignmentScore] = useState(4);
  const [weeklyAction, setWeeklyAction] = useState("");

  // Lesson form + search
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [lessonSearch, setLessonSearch] = useState("");
  const [lessonDomainFilter, setLessonDomainFilter] = useState<LessonDomain | "all">("all");
  const [lessonDomain, setLessonDomain] = useState<LessonDomain>("karakter");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContext, setLessonContext] = useState("");
  const [lessonTakeaway, setLessonTakeaway] = useState("");

  const upsertReview = useCallback(
    (item: PeriodicReviewEntry) => {
      if (dataMode === "local") local.upsertReview(item);
      else setSim((p) => ({ ...p, reviews: [item, ...p.reviews.filter((x) => x.id !== item.id)] }));
    },
    [dataMode, local]
  );
  const deleteReview = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteReview(id);
      else setSim((p) => ({ ...p, reviews: p.reviews.filter((x) => x.id !== id) }));
    },
    [dataMode, local]
  );

  const upsertValue = useCallback(
    (item: CoreValueItem) => {
      if (dataMode === "local") local.upsertValue(item);
      else setSim((p) => ({ ...p, values: [item, ...p.values.filter((x) => x.id !== item.id)] }));
    },
    [dataMode, local]
  );
  const deleteValue = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteValue(id);
      else setSim((p) => ({ ...p, values: p.values.filter((x) => x.id !== id) }));
    },
    [dataMode, local]
  );

  const upsertLesson = useCallback(
    (item: LifeLessonEntry) => {
      if (dataMode === "local") local.upsertLesson(item);
      else setSim((p) => ({ ...p, lessons: [item, ...p.lessons.filter((x) => x.id !== item.id)] }));
    },
    [dataMode, local]
  );
  const deleteLesson = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteLesson(id);
      else setSim((p) => ({ ...p, lessons: p.lessons.filter((x) => x.id !== id) }));
    },
    [dataMode, local]
  );

  const filteredLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return lessons.filter((l) => {
      const mDom = lessonDomainFilter === "all" || l.domain === lessonDomainFilter;
      const mQ =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.takeaway.toLowerCase().includes(q) ||
        l.context.toLowerCase().includes(q);
      return mDom && mQ;
    });
  }, [lessons, lessonSearch, lessonDomainFilter]);

  const hasExportable = reviews.length > 0 || values.length > 0 || lessons.length > 0;
  const handleExportJson = useCallback(() => {
    const blob = new Blob(
      [
        JSON.stringify(
          { exportedAt: new Date().toISOString(), mode: dataMode, reviews, values, lessons },
          null,
          2
        ),
      ],
      { type: "application/json;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-reflection-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [dataMode, reviews, values, lessons]);

  const shellSections = useMemo(
    () => [
      {
        id: "periodic-review",
        label: `Periodic Review (${reviews.length})`,
        active: activeTab === "periodic-review",
        onSelect: () => onChangeTab("periodic-review"),
      },
      {
        id: "values-compass",
        label: `Values Compass (${values.length})`,
        active: activeTab === "values-compass",
        onSelect: () => onChangeTab("values-compass"),
      },
      {
        id: "life-lessons",
        label: `Life Lessons (${lessons.length})`,
        active: activeTab === "life-lessons",
        onSelect: () => onChangeTab("life-lessons"),
      },
    ],
    [activeTab, reviews.length, values.length, lessons.length, onChangeTab]
  );

  useShellSections(shellSections);
  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={[
            { id: "periodic-review" as LifeReflectionTab, label: "Periodic Review", count: reviews.length },
            { id: "values-compass" as LifeReflectionTab, label: "Values Compass", count: values.length },
            { id: "life-lessons" as LifeReflectionTab, label: "Life Lessons", count: lessons.length },
          ]}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onBackToHub}
              title="Kembali ke Personal Life Hub"
              aria-label="Kembali ke Personal Life Hub"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer aspect-square shrink-0"
            >
              <ArrowLeft size={18} className="shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportable}
              title="Ekspor JSON"
              aria-label="Ekspor JSON"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
            >
              <Download size={18} className="shrink-0" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Header + Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Life Reflection
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi sementara di memori; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {heading.title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {heading.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "local"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Lokal</span>
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "simulation"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>
          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={() => setSim(createReflectionSim())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: PERIODIC REVIEW */}
      {activeTab === "periodic-review" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {REVIEW_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    {tpl.label}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {tpl.promptHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCadence(tpl.cadence);
                    setPeriodLabel(
                      tpl.cadence === "mingguan"
                        ? `Evaluasi Mingguan · ${new Date().toLocaleDateString("id-ID", { month: "short", year: "numeric" })}`
                        : tpl.cadence === "bulanan"
                          ? `Evaluasi Bulanan · ${new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`
                          : `Refleksi Tahunan ${new Date().getFullYear()}`
                    );
                    setShowReviewForm(true);
                  }}
                  className="self-start text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Gunakan Template →
                </button>
              </div>
            ))}
          </div>

          {showReviewForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!periodLabel.trim() || !wins.trim()) return;
                upsertReview({
                  id: makeId("rev"),
                  cadence,
                  periodLabel: periodLabel.trim(),
                  date: new Date().toISOString().slice(0, 10),
                  satisfactionScore,
                  wins: wins.trim(),
                  challenges: challenges.trim(),
                  energyDrains: energyDrains.trim(),
                  nextPeriodFocus: nextPeriodFocus.trim(),
                });
                setPeriodLabel("");
                setWins("");
                setChallenges("");
                setEnergyDrains("");
                setNextPeriodFocus("");
                setShowReviewForm(false);
              }}
              className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Tulis Evaluasi Berkala
                </div>
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Periode</span>
                  <select
                    value={cadence}
                    onChange={(e) => setCadence(e.target.value as ReviewCadence)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  >
                    <option value="mingguan">Mingguan</option>
                    <option value="bulanan">Bulanan</option>
                    <option value="tahunan">Tahunan</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Label Periode</span>
                  <input
                    type="text"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    placeholder="Contoh: Minggu ke-11 · Maret 2026"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Kepuasan Periode ({satisfactionScore} / 5)
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={satisfactionScore}
                    onChange={(e) => setSatisfactionScore(Number(e.target.value))}
                    className="w-full accent-emerald-600 mt-2"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Pencapaian &amp; Hal yang Berjalan Baik</span>
                  <textarea
                    rows={2}
                    value={wins}
                    onChange={(e) => setWins(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Tantangan / Hambatan</span>
                  <textarea
                    rows={2}
                    value={challenges}
                    onChange={(e) => setChallenges(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Hal yang Menguras Energi</span>
                  <input
                    type="text"
                    value={energyDrains}
                    onChange={(e) => setEnergyDrains(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Fokus Utama Periode Berikutnya</span>
                  <input
                    type="text"
                    value={nextPeriodFocus}
                    onChange={(e) => setNextPeriodFocus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Simpan Evaluasi
                </button>
              </div>
            </form>
          )}

          {reviews.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Belum ada catatan evaluasi berkala tersimpan
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Pilih salah satu template di atas untuk memulai evaluasi mingguan, bulanan, atau tahunan Anda.
              </p>
              {dataMode === "local" && (
                <button
                  type="button"
                  onClick={() => setDataMode("simulation")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Pratinjau Simulasi</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                        <span className="capitalize">{r.cadence}</span> · {r.date} · Kepuasan{" "}
                        {r.satisfactionScore}/5
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {r.periodLabel}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteReview(r.id)}
                      aria-label="Hapus evaluasi"
                      className="p-1.5 text-neutral-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-neutral-100 dark:border-neutral-900">
                    <div>
                      <div className="text-neutral-500 dark:text-neutral-400">Capaian Baik</div>
                      <p className="mt-0.5 text-neutral-800 dark:text-neutral-200">{r.wins}</p>
                    </div>
                    {r.challenges && (
                      <div>
                        <div className="text-neutral-500 dark:text-neutral-400">Tantangan</div>
                        <p className="mt-0.5 text-neutral-800 dark:text-neutral-200">{r.challenges}</p>
                      </div>
                    )}
                    {r.energyDrains && (
                      <div>
                        <div className="text-neutral-500 dark:text-neutral-400">Penguras Energi</div>
                        <p className="mt-0.5 text-neutral-800 dark:text-neutral-200">{r.energyDrains}</p>
                      </div>
                    )}
                    {r.nextPeriodFocus && (
                      <div>
                        <div className="text-neutral-500 dark:text-neutral-400">Fokus Berikutnya</div>
                        <p className="mt-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                          {r.nextPeriodFocus}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VALUES COMPASS */}
      {activeTab === "values-compass" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Tetapkan 3–5 nilai inti pribadi dan evaluasi seberapa selaras kebiasaan mingguan Anda dengannya.
            </div>
            <button
              type="button"
              onClick={() => setShowValueForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showValueForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showValueForm ? "Tutup Form" : "Tambah Nilai Inti"}</span>
            </button>
          </div>

          {showValueForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!valueName.trim()) return;
                upsertValue({
                  id: makeId("val"),
                  valueName: valueName.trim(),
                  definition: valueDef.trim(),
                  alignmentScore,
                  weeklyAction: weeklyAction.trim(),
                });
                setValueName("");
                setValueDef("");
                setWeeklyAction("");
                setShowValueForm(false);
              }}
              className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-neutral-500 dark:text-neutral-400">Inspirasi nilai:</span>
                {CORE_VALUE_SUGGESTIONS.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      setValueName(s.name);
                      setValueDef(s.def);
                    }}
                    className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Nama Nilai Inti</span>
                  <input
                    type="text"
                    value={valueName}
                    onChange={(e) => setValueName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">
                    Keselarasan Saat Ini ({alignmentScore} / 5)
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={alignmentScore}
                    onChange={(e) => setAlignmentScore(Number(e.target.value))}
                    className="w-full accent-emerald-600 mt-2"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Aksi Nyata Mingguan</span>
                  <input
                    type="text"
                    value={weeklyAction}
                    onChange={(e) => setWeeklyAction(e.target.value)}
                    placeholder="Kebiasaan konkret yang mencerminkan nilai ini"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Arti Pribadi Nilai Ini</span>
                <input
                  type="text"
                  value={valueDef}
                  onChange={(e) => setValueDef(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowValueForm(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Simpan Nilai
                </button>
              </div>
            </form>
          )}

          {values.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Kompas nilai inti pribadi belum diisi
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Tambahkan nilai-nilai utama yang menjadi pegangan keputusan hidup Anda.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowValueForm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Nilai Pertama</span>
                </button>
                {dataMode === "local" && (
                  <button
                    type="button"
                    onClick={() => setDataMode("simulation")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Pratinjau Simulasi</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {values.map((v) => (
                <div
                  key={v.id}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {v.valueName}
                      </h3>
                      {v.definition && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {v.definition}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteValue(v.id)}
                      aria-label={`Hapus ${v.valueName}`}
                      className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="text-neutral-500 dark:text-neutral-400">
                        Tingkat Keselarasan
                      </span>
                      <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                        {v.alignmentScore} / 5
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${(v.alignmentScore / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                  {v.weeklyAction && (
                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 text-xs text-neutral-700 dark:text-neutral-300">
                      Aksi mingguan: {v.weeklyAction}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIFE LESSONS ARCHIVE */}
      {activeTab === "life-lessons" && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lessonSearch}
                  onChange={(e) => setLessonSearch(e.target.value)}
                  placeholder="Cari pelajaran hidup..."
                  className="pl-8 pr-3 py-1.5 w-56 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <select
                value={lessonDomainFilter}
                onChange={(e) =>
                  setLessonDomainFilter(e.target.value as LessonDomain | "all")
                }
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-neutral-700 dark:text-neutral-300"
              >
                <option value="all">Semua Domain</option>
                {(Object.keys(LESSON_DOMAIN_LABELS) as LessonDomain[]).map((d) => (
                  <option key={d} value={d}>
                    {LESSON_DOMAIN_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowLessonForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showLessonForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showLessonForm ? "Tutup Form" : "Catat Pelajaran Hidup"}</span>
            </button>
          </div>

          {showLessonForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!lessonTitle.trim() || !lessonTakeaway.trim()) return;
                upsertLesson({
                  id: makeId("les"),
                  date: new Date().toISOString().slice(0, 10),
                  domain: lessonDomain,
                  title: lessonTitle.trim(),
                  context: lessonContext.trim(),
                  takeaway: lessonTakeaway.trim(),
                });
                setLessonTitle("");
                setLessonContext("");
                setLessonTakeaway("");
                setShowLessonForm(false);
              }}
              className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="md:col-span-2 space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Judul Pelajaran</span>
                  <input
                    type="text"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">Domain</span>
                  <select
                    value={lessonDomain}
                    onChange={(e) => setLessonDomain(e.target.value as LessonDomain)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  >
                    {(Object.keys(LESSON_DOMAIN_LABELS) as LessonDomain[]).map((d) => (
                      <option key={d} value={d}>
                        {LESSON_DOMAIN_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Konteks Kejadian</span>
                <input
                  type="text"
                  value={lessonContext}
                  onChange={(e) => setLessonContext(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Intisari / Prinsip untuk Masa Depan</span>
                <textarea
                  rows={2}
                  value={lessonTakeaway}
                  onChange={(e) => setLessonTakeaway(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLessonForm(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Simpan Arsip
                </button>
              </div>
            </form>
          )}

          {lessons.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Arsip pelajaran hidup masih kosong
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Dokumentasikan prinsip penting yang Anda pelajari dari pengalaman nyata agar mudah dirujuk ulang.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLessonForm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Catat Pelajaran Pertama</span>
                </button>
                {dataMode === "local" && (
                  <button
                    type="button"
                    onClick={() => setDataMode("simulation")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Pratinjau Simulasi</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLessons.map((l) => (
                <div
                  key={l.id}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                      <span>{LESSON_DOMAIN_LABELS[l.domain]}</span> · <span>{l.date}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {l.title}
                    </h3>
                    {l.context && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Konteks: {l.context}
                      </p>
                    )}
                    <p className="text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed">
                      {l.takeaway}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLesson(l.id)}
                    aria-label="Hapus pelajaran"
                    className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LifeReflectionApp;
