import React, { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T05CalendarGrid,
  T26CoursePlayer,
  TemplateHeader,
  parseStartHour,
} from "./TemplatePrimitives";

export type LifePlanningTab =
  | "daily-focus-planner"
  | "personal-growth-matrix"
  | "annual-life-blueprint"
  | "milestone-alignment-analytics"
  | "personal-output-dashboard"
  | "personal-habits-guide";

interface FocusTask {
  id: string;
  date: string;
  title: string;
  timeBlock: string;
  durationMin: number;
  energy: "High" | "Medium" | "Low";
  isMit: boolean;
  done: boolean;
  completedMinutes: number;
}

interface GrowthDimension {
  id: string;
  area: string;
  currentScore: number;
  targetScore: number;
  actionStep: string;
  updatedAt: string;
}

interface AnnualBlueprint {
  id: string;
  year: string;
  theme: string;
  vision: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  pillar: string;
  milestone: string;
  progress: number;
  status: "Planned" | "Active" | "Completed";
}

interface LifePlanningState {
  focusTasks: FocusTask[];
  growthDimensions: GrowthDimension[];
  blueprints: AnnualBlueprint[];
  completedHabitGuideIds: string[];
  addFocusTask: (item: FocusTask) => void;
  toggleFocusTask: (id: string) => void;
  logFocusMinutes: (id: string, minutes: number) => void;
  deleteFocusTask: (id: string) => void;
  upsertGrowthDimension: (item: GrowthDimension) => void;
  deleteGrowthDimension: (id: string) => void;
  upsertBlueprint: (item: AnnualBlueprint) => void;
  deleteBlueprint: (id: string) => void;
  toggleHabitGuideId: (id: string) => void;
}

const useLifePlanningStore = create<LifePlanningState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      focusTasks: [],
      growthDimensions: [],
      blueprints: [],
      completedHabitGuideIds: [],
      addFocusTask: (item) => set((s) => ({ focusTasks: [item, ...s.focusTasks] })),
      toggleFocusTask: (id) =>
        set((s) => ({
          focusTasks: s.focusTasks.map((t) =>
            t.id === id ? { ...t, done: !t.done } : t
          ),
        })),
      logFocusMinutes: (id, minutes) =>
        set((s) => ({
          focusTasks: s.focusTasks.map((t) =>
            t.id === id
              ? { ...t, completedMinutes: t.completedMinutes + minutes }
              : t
          ),
        })),
      deleteFocusTask: (id) =>
        set((s) => ({ focusTasks: s.focusTasks.filter((t) => t.id !== id) })),
      upsertGrowthDimension: (item) =>
        set((s) => ({
          growthDimensions: s.growthDimensions.some((g) => g.id === item.id)
            ? s.growthDimensions.map((g) => (g.id === item.id ? item : g))
            : [item, ...s.growthDimensions],
        })),
      deleteGrowthDimension: (id) =>
        set((s) => ({
          growthDimensions: s.growthDimensions.filter((g) => g.id !== id),
        })),
      upsertBlueprint: (item) =>
        set((s) => ({
          blueprints: s.blueprints.some((b) => b.id === item.id)
            ? s.blueprints.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.blueprints],
        })),
      deleteBlueprint: (id) =>
        set((s) => ({ blueprints: s.blueprints.filter((b) => b.id !== id) })),
      toggleHabitGuideId: (id) =>
        set((s) => ({
          completedHabitGuideIds: s.completedHabitGuideIds.includes(id)
            ? s.completedHabitGuideIds.filter((x) => x !== id)
            : [...s.completedHabitGuideIds, id],
        })),
    }),
    {
      name: "personal_life_planning_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const BLUEPRINT_TEMPLATES = [
  {
    id: "tpl-career",
    title: "Deep Skill & Career Leap",
    pillar: "Karier & Keahlian",
    theme: "Tahun Penguasaan Fundamental",
    vision: "Membangun portofolio karya terukur dan kemandirian kompetensi inti.",
    milestone: "Selesaikan 2 proyek unggulan terdokumentasi dan tinjauan mentor",
    quarter: "Q1" as const,
  },
  {
    id: "tpl-health",
    title: "Baseline Energi & Vitalitas",
    pillar: "Kesehatan Fisik",
    theme: "Energi Stabil Sepanjang Hari",
    vision: "Menjaga pola tidur, kebugaran kardio, dan ritme pemulihan berkelanjutan.",
    milestone: "Konsisten 3x sesi olahraga per minggu selama 12 minggu penuh",
    quarter: "Q2" as const,
  },
  {
    id: "tpl-finance",
    title: "Stabilitas Dana Darurat & Aset",
    pillar: "Keuangan Pribadi",
    theme: "Disiplin Arus Kas Pribadi",
    vision: "Membangun cadangan likuiditas dan struktur pengeluaran yang tenang.",
    milestone: "Tercapai target dana darurat 6 bulan pengeluaran pokok",
    quarter: "Q3" as const,
  },
  {
    id: "tpl-learning",
    title: "Ritme Belajar & Refleksi",
    pillar: "Pembelajaran",
    theme: "Belajar Terstruktur Setiap Pekan",
    vision: "Mengubah bacaan dan catatan menjadi sistem pengetahuan jangka panjang.",
    milestone: "Tuntaskan 12 buku pilihan dengan ringkasan aksi nyata",
    quarter: "Q4" as const,
  },
];

const HABIT_GUIDES = [
  {
    id: "hg-1",
    category: "Inisiasi",
    title: "Aturan 2 Menit (Two-Minute Rule)",
    summary:
      "Saat membangun kebiasaan baru, perkecil versi awalnya hingga bisa diselesaikan di bawah dua menit agar hambatan mulai nyaris nol.",
    takeaway: "Target besar → versi 2 menit ('baca 30 halaman' → 'baca 1 halaman')",
    steps: [
      "Pilih satu kebiasaan yang ingin ditanamkan.",
      "Tulis versi paling ringkasnya yang dapat tuntas kurang dari 2 menit.",
      "Jalankan setiap hari pada jam yang sama selama 14 hari sebelum menambah durasi.",
    ],
    actionIdea: "Mulai sesi fokus 2 menit pertama tanpa membuka tab lain",
  },
  {
    id: "hg-2",
    category: "Pemicu",
    title: "Habit Stacking (Tautan Kebiasaan)",
    summary:
      "Ikatkan kebiasaan baru tepat sesudah rutinitas lama yang sudah otomatis berjalan setiap hari.",
    takeaway: "Setelah [KEBIASAAN LAMA], saya akan segera [KEBIASAAN BARU]",
    steps: [
      "Daftar 3 kebiasaan pagi yang sudah otomatis Anda lakukan.",
      "Tempelkan satu kebiasaan target persis setelah pemicu yang paling konsisten.",
    ],
    actionIdea: "Setelah menyeduh minuman pagi, tulis 3 MIT harian",
  },
  {
    id: "hg-3",
    category: "Friksi",
    title: "Desain Lingkungan (Environment Design)",
    summary:
      "Buat pemicu kebiasaan baik terlihat jelas dan dekat, sementara kebiasaan pengganggu memerlukan langkah ekstra.",
    takeaway: "Kurangi langkah untuk kebiasaan baik · Tambah hambatan untuk distraksi",
    steps: [
      "Letakkan alat kerja/buku di meja sejak malam sebelumnya.",
      "Pindahkan ponsel keluar dari jangkauan selama blok Deep Work.",
    ],
    actionIdea: "Letakkan ponsel di luar jangkauan selama blok kerja 45 menit",
  },
  {
    id: "hg-4",
    category: "Pemulihan",
    title: "Jangan Putus Dua Hari Berturut-turut",
    summary:
      "Satu hari terlewat adalah kejadian wajar; dua hari berturut-turut adalah awal kebiasaan baru untuk berhenti.",
    takeaway: "Terlewat sekali = insiden · Kembali esoknya dengan versi minimum",
    steps: [
      "Saat jadwal padat, aktifkan versi darurat 5–10 menit.",
      "Catat pemulihan tanpa menghakimi diri agar rantai konsistensi tetap terjaga.",
    ],
    actionIdea: "Lakukan versi 10 menit saat jadwal harian sangat padat",
  },
  {
    id: "hg-5",
    category: "Fokus",
    title: "Blok Fokus Berbasis Energi",
    summary:
      "Tempatkan tugas kognitif tersulit (MIT #1) pada jam puncak energi biologis Anda, bukan di sela rapat.",
    takeaway: "Energi puncak → Deep Work 60–90 menit · Energi rendah → administrasi",
    steps: [
      "Amati jam berapa kejernihan pikiran Anda paling tinggi.",
      "Kunci slot 60–90 menit pertama di Daily Focus Planner khusus untuk MIT #1.",
    ],
    actionIdea: "Jadwalkan 1 blok deep work 60 menit sebelum tengah hari",
  },
];

const GROWTH_AREAS = [
  "Karier & Karya",
  "Kesehatan & Energi",
  "Keuangan Pribadi",
  "Pembelajaran & Skill",
  "Relasi & Keluarga",
  "Ketenangan & Mindset",
  "Kreativitas",
  "Kontribusi Sosial",
];

const TAB_META: Record<
  LifePlanningTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "daily-focus-planner": {
    title: "Daily Focus Planner",
    subtitle:
      "Jadwalkan Top-3 MIT pada grid slot waktu harian dan jalankan timer fokus langsung dari panel kontrol.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "personal-growth-matrix": {
    title: "Personal Growth Matrix",
    subtitle:
      "Ukur kondisi saat ini dibanding target tiap dimensi hidup dengan pratinjau visual kesenjangan real-time.",
    templateCode: "T07 Structured Form & Preview",
  },
  "annual-life-blueprint": {
    title: "Annual Life Blueprint",
    subtitle:
      "Editor dokumen blueprint tahunan (tema, visi, milestone Q1–Q4) lengkap dengan outline kuartalan dan katalog template.",
    templateCode: "T02 Document & Content Editor",
  },
  "milestone-alignment-analytics": {
    title: "Milestone Alignment Analytics",
    subtitle:
      "Dashboard keselarasan antara skor pertumbuhan, progres kuartalan blueprint, dan realisasi fokus.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "personal-output-dashboard": {
    title: "Personal Output Dashboard",
    subtitle:
      "Pantau ketuntasan blok fokus, rasio MIT, dan total menit terfokus dari catatan pribadi Anda.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "personal-habits-guide": {
    title: "Personal Habits Guide",
    subtitle:
      "Kurikulum terstruktur prinsip pembentukan kebiasaan lengkap dengan pelacakan progres bacaan dan aksi cepat.",
    templateCode: "T26 Learning & Course Player",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface LifePlanningHubAppProps {
  activeTab: LifePlanningTab;
  onChangeTab: (tab: LifePlanningTab) => void;
  onBackToHub: () => void;
}

export function LifePlanningHubApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: LifePlanningHubAppProps) {
  const store = useLifePlanningStore();
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // T05 Focus Planner state
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskBlock, setTaskBlock] = useState("09:00 - 10:00");
  const [taskDuration, setTaskDuration] = useState(45);
  const [taskEnergy, setTaskEnergy] = useState<"High" | "Medium" | "Low">("High");
  const [taskIsMit, setTaskIsMit] = useState(true);

  const [timerTaskId, setTimerTaskId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // T07 Growth Matrix form
  const [growthArea, setGrowthArea] = useState(GROWTH_AREAS[0]);
  const [currentScore, setCurrentScore] = useState(5);
  const [targetScore, setTargetScore] = useState(8);
  const [actionStep, setActionStep] = useState("");

  // T02 Annual Blueprint editor state
  const [editingBpId, setEditingBpId] = useState<string | null>(null);
  const [bpYear, setBpYear] = useState(String(new Date().getFullYear()));
  const [bpTheme, setBpTheme] = useState("");
  const [bpVision, setBpVision] = useState("");
  const [bpQuarter, setBpQuarter] = useState<"Q1" | "Q2" | "Q3" | "Q4">("Q1");
  const [bpPillar, setBpPillar] = useState("Karier & Keahlian");
  const [bpMilestone, setBpMilestone] = useState("");
  const [bpProgress, setBpProgress] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (timerTaskId) {
            store.logFocusMinutes(timerTaskId, 25);
          }
          setStatusNotice("Sesi fokus 25 menit selesai dan tercatat.");
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerTaskId, store]);

  const shellSections = useMemo(
    () => [
      {
        id: "daily-focus-planner",
        label: `Daily Focus (${store.focusTasks.length})`,
        active: activeTab === "daily-focus-planner",
        onSelect: () => onChangeTab("daily-focus-planner"),
      },
      {
        id: "personal-growth-matrix",
        label: `Growth Matrix (${store.growthDimensions.length})`,
        active: activeTab === "personal-growth-matrix",
        onSelect: () => onChangeTab("personal-growth-matrix"),
      },
      {
        id: "annual-life-blueprint",
        label: `Annual Blueprint (${store.blueprints.length})`,
        active: activeTab === "annual-life-blueprint",
        onSelect: () => onChangeTab("annual-life-blueprint"),
      },
      {
        id: "milestone-alignment-analytics",
        label: "Milestone Alignment",
        active: activeTab === "milestone-alignment-analytics",
        onSelect: () => onChangeTab("milestone-alignment-analytics"),
      },
      {
        id: "personal-output-dashboard",
        label: "Output Dashboard",
        active: activeTab === "personal-output-dashboard",
        onSelect: () => onChangeTab("personal-output-dashboard"),
      },
      {
        id: "personal-habits-guide",
        label: `Habits Guide (${HABIT_GUIDES.length})`,
        active: activeTab === "personal-habits-guide",
        onSelect: () => onChangeTab("personal-habits-guide"),
      },
    ],
    [
      activeTab,
      store.focusTasks.length,
      store.growthDimensions.length,
      store.blueprints.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "daily-focus-planner", label: "Daily Focus", count: store.focusTasks.length },
      { id: "personal-growth-matrix", label: "Growth Matrix", count: store.growthDimensions.length },
      { id: "annual-life-blueprint", label: "Annual Blueprint", count: store.blueprints.length },
      { id: "milestone-alignment-analytics", label: "Alignment" },
      { id: "personal-output-dashboard", label: "Output" },
      { id: "personal-habits-guide", label: "Habits Guide", count: HABIT_GUIDES.length },
    ],
    [store.focusTasks.length, store.growthDimensions.length, store.blueprints.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      focusTasks: store.focusTasks,
      growthDimensions: store.growthDimensions,
      blueprints: store.blueprints,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-planning-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metrics = useMemo(() => {
    const totalTasks = store.focusTasks.length;
    const doneTasks = store.focusTasks.filter((t) => t.done).length;
    const mitTasks = store.focusTasks.filter((t) => t.isMit);
    const mitDone = mitTasks.filter((t) => t.done).length;
    const totalPlannedMin = store.focusTasks.reduce((s, t) => s + t.durationMin, 0);
    const totalFocusedMin = store.focusTasks.reduce(
      (s, t) => s + (t.completedMinutes || (t.done ? t.durationMin : 0)),
      0
    );
    const avgGap =
      store.growthDimensions.length > 0
        ? store.growthDimensions.reduce(
            (s, g) => s + Math.max(0, g.targetScore - g.currentScore),
            0
          ) / store.growthDimensions.length
        : 0;
    const avgCurrent =
      store.growthDimensions.length > 0
        ? store.growthDimensions.reduce((s, g) => s + g.currentScore, 0) /
          store.growthDimensions.length
        : 0;
    const avgBpProgress =
      store.blueprints.length > 0
        ? Math.round(
            store.blueprints.reduce((s, b) => s + b.progress, 0) /
              store.blueprints.length
          )
        : 0;
    const completedBp = store.blueprints.filter((b) => b.progress >= 100).length;

    const quarterBars = (["Q1", "Q2", "Q3", "Q4"] as const).map((q) => {
      const list = store.blueprints.filter((b) => b.quarter === q);
      const avg =
        list.length > 0
          ? Math.round(list.reduce((s, b) => s + b.progress, 0) / list.length)
          : 0;
      return { label: q, value: avg, displayValue: `${avg}%` };
    });

    const energyBars = (["High", "Medium", "Low"] as const).map((level) => {
      const mins = store.focusTasks
        .filter((t) => t.energy === level)
        .reduce((s, t) => s + (t.completedMinutes || (t.done ? t.durationMin : 0)), 0);
      return { label: `Energi ${level}`, value: mins, displayValue: `${mins} mnt` };
    });

    return {
      totalTasks,
      doneTasks,
      completionRate: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
      mitTotal: mitTasks.length,
      mitDone,
      mitRate: mitTasks.length > 0 ? Math.round((mitDone / mitTasks.length) * 100) : 0,
      totalPlannedMin,
      totalFocusedMin,
      avgGap: Number(avgGap.toFixed(1)),
      avgCurrent: Number(avgCurrent.toFixed(1)),
      avgBpProgress,
      completedBp,
      quarterBars,
      energyBars,
    };
  }, [store.focusTasks, store.growthDimensions, store.blueprints]);

  const calendarEvents = useMemo(
    () =>
      store.focusTasks.map((t) => ({
        id: t.id,
        date: t.date,
        startHour: parseStartHour(t.timeBlock),
        timeLabel: t.timeBlock,
        title: t.title,
        meta: `${t.durationMin} mnt · Energi ${t.energy}${t.isMit ? " · MIT" : ""}`,
        done: t.done,
      })),
    [store.focusTasks]
  );

  const selectedTask = useMemo(
    () => store.focusTasks.find((t) => t.id === selectedTaskId) ?? null,
    [store.focusTasks, selectedTaskId]
  );

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 pb-16 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as LifePlanningTab)}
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
            title="Ekspor JSON Life Planning"
            aria-label="Ekspor JSON Life Planning"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Life Planning"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {statusNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-border bg-muted/40 text-xs text-foreground">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB 1: T05 CALENDAR & SCHEDULING — DAILY FOCUS PLANNER */}
      {activeTab === "daily-focus-planner" && (
        <T05CalendarGrid
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          events={calendarEvents}
          selectedEventId={selectedTaskId}
          onSelectEvent={setSelectedTaskId}
          onSlotClick={(hour) => {
            setSelectedTaskId(null);
            const h1 = String(hour).padStart(2, "0");
            const h2 = String(Math.min(22, hour + 1)).padStart(2, "0");
            setTaskBlock(`${h1}:00 - ${h2}:00`);
          }}
          rightPanel={
            <>
              {selectedTask && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Detail Blok · {selectedTask.date} · {selectedTask.timeBlock}
                      </p>
                      <h3 className="text-sm font-semibold text-foreground mt-0.5">
                        {selectedTask.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteFocusTask(selectedTask.id);
                        setSelectedTaskId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus blok"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Target {selectedTask.durationMin} mnt · Energi {selectedTask.energy}
                    {selectedTask.isMit ? " · Top-3 MIT" : ""} · Terfokus{" "}
                    {selectedTask.completedMinutes} mnt
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => store.toggleFocusTask(selectedTask.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      {selectedTask.done ? "Tandai Belum Selesai" : "Tandai Selesai"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerTaskId(selectedTask.id);
                        setSecondsLeft(25 * 60);
                        setTimerRunning(true);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                    >
                      Jalankan Timer 25 mnt
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!taskTitle.trim()) return;
                  const created: FocusTask = {
                    id: `focus-${Date.now()}`,
                    date: selectedDate || todayIso(),
                    title: taskTitle.trim(),
                    timeBlock: taskBlock.trim() || "09:00 - 10:00",
                    durationMin: Math.max(5, Number(taskDuration) || 45),
                    energy: taskEnergy,
                    isMit: taskIsMit,
                    done: false,
                    completedMinutes: 0,
                  };
                  store.addFocusTask(created);
                  setSelectedTaskId(created.id);
                  setTaskTitle("");
                  setStatusNotice(`Blok fokus ditambahkan pada ${created.timeBlock}.`);
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Blok Fokus ({selectedDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tugas / Fokus Utama
                  </label>
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Klik slot jam di kiri atau tulis tugas..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Slot Waktu
                    </label>
                    <input
                      type="text"
                      value={taskBlock}
                      onChange={(e) => setTaskBlock(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Durasi (menit)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={360}
                      value={taskDuration}
                      onChange={(e) => setTaskDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Energi
                    </label>
                    <select
                      value={taskEnergy}
                      onChange={(e) =>
                        setTaskEnergy(e.target.value as "High" | "Medium" | "Low")
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="High">Tinggi (Deep Work)</option>
                      <option value="Medium">Sedang</option>
                      <option value="Low">Ringan (Admin)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 pt-4 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taskIsMit}
                      onChange={(e) => setTaskIsMit(e.target.checked)}
                    />
                    Top-3 MIT
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Grid Waktu
                </button>
              </form>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" />
                    Timer Fokus 25 Menit
                  </span>
                  <span className="text-muted-foreground truncate max-w-[180px]">
                    {timerTaskId
                      ? store.focusTasks.find((t) => t.id === timerTaskId)?.title ||
                        "Sesi aktif"
                      : "Sesi bebas"}
                  </span>
                </div>
                <div className="text-4xl font-bold tracking-tight tabular-nums text-center py-1">
                  {mm}:{ss}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    {timerRunning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                    {timerRunning ? "Jeda" : "Mulai"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(25 * 60);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            </>
          }
        />
      )}

      {/* TAB 2: T07 STRUCTURED FORM & PREVIEW — PERSONAL GROWTH MATRIX */}
      {activeTab === "personal-growth-matrix" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const existing = store.growthDimensions.find((g) => g.area === growthArea);
              store.upsertGrowthDimension({
                id: existing?.id || `growth-${Date.now()}`,
                area: growthArea,
                currentScore: Math.min(10, Math.max(1, currentScore)),
                targetScore: Math.min(10, Math.max(1, targetScore)),
                actionStep: actionStep.trim() || "Tentukan langkah aksi mingguan",
                updatedAt: todayIso(),
              });
              setActionStep("");
              setStatusNotice(`Dimensi "${growthArea}" disimpan ke Growth Matrix.`);
            }}
            className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Input Penilaian Dimensi
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ubah skor untuk melihat pratinjau kesenjangan secara langsung di panel kanan.
              </p>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Dimensi Pertumbuhan
              </label>
              <select
                value={growthArea}
                onChange={(e) => setGrowthArea(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              >
                {GROWTH_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                  Saat Ini ({currentScore}/10)
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={currentScore}
                  onChange={(e) => setCurrentScore(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                  Target ({targetScore}/10)
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={targetScore}
                  onChange={(e) => setTargetScore(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Langkah Aksi Prioritas
              </label>
              <textarea
                rows={3}
                value={actionStep}
                onChange={(e) => setActionStep(e.target.value)}
                placeholder="Satu kebiasaan atau proyek konkret untuk menutup kesenjangan..."
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan ke Matriks
            </button>
          </form>

          {/* Right Live Preview & Saved Matrix */}
          <section className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Pratinjau Langsung: {growthArea}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  Kesenjangan {Math.max(0, targetScore - currentScore)} poin · Prioritas{" "}
                  {targetScore - currentScore >= 4
                    ? "Tinggi"
                    : targetScore - currentScore >= 2
                      ? "Menengah"
                      : "Pemeliharaan"}
                </span>
              </div>
              <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-primary/25 rounded-full"
                  style={{ width: `${targetScore * 10}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-primary rounded-full"
                  style={{ width: `${currentScore * 10}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {actionStep.trim() || "Tulis langkah aksi di kiri untuk melengkapi pratinjau kartu."}
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-foreground">
                Dimensi Tersimpan ({store.growthDimensions.length})
              </h2>
              {store.growthDimensions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada dimensi tersimpan. Gunakan formulir di kiri untuk memetakan area prioritas pertama Anda.
                </div>
              ) : (
                [...store.growthDimensions]
                  .sort(
                    (a, b) =>
                      b.targetScore - b.currentScore - (a.targetScore - a.currentScore)
                  )
                  .map((dim) => (
                    <div
                      key={dim.id}
                      className="rounded-2xl border border-border bg-card p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{dim.area}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            Saat ini {dim.currentScore}/10 · Target {dim.targetScore}/10 · Gap{" "}
                            {Math.max(0, dim.targetScore - dim.currentScore)} poin · {dim.updatedAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteGrowthDimension(dim.id)}
                          className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                      <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-primary/25 rounded-full"
                          style={{ width: `${dim.targetScore * 10}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 bg-primary rounded-full"
                          style={{ width: `${dim.currentScore * 10}%` }}
                        />
                      </div>
                      <p className="text-xs text-foreground/85">{dim.actionStep}</p>
                    </div>
                  ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: T02 DOCUMENT & CONTENT EDITOR — ANNUAL LIFE BLUEPRINT */}
      {activeTab === "annual-life-blueprint" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Document Canvas */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bpMilestone.trim()) return;
                store.upsertBlueprint({
                  id: editingBpId || `bp-${Date.now()}`,
                  year: bpYear.trim() || String(new Date().getFullYear()),
                  theme: bpTheme.trim() || "Rencana Tahunan Pribadi",
                  vision: bpVision.trim(),
                  quarter: bpQuarter,
                  pillar: bpPillar.trim() || "Prioritas Utama",
                  milestone: bpMilestone.trim(),
                  progress: Math.min(100, Math.max(0, bpProgress)),
                  status:
                    bpProgress >= 100
                      ? "Completed"
                      : bpProgress > 0
                        ? "Active"
                        : "Planned",
                });
                setEditingBpId(null);
                setBpMilestone("");
                setBpProgress(0);
                setStatusNotice("Dokumen milestone blueprint disimpan.");
              }}
              className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
            >
              {/* T02 Editor Toolbar */}
              <div className="px-5 py-3 border-b border-border/70 bg-muted/25 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={bpYear}
                    onChange={(e) => setBpYear(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg border border-border bg-background tabular-nums font-medium"
                  />
                  <select
                    value={bpQuarter}
                    onChange={(e) =>
                      setBpQuarter(e.target.value as "Q1" | "Q2" | "Q3" | "Q4")
                    }
                    className="px-2.5 py-1 rounded-lg border border-border bg-background"
                  >
                    <option value="Q1">Q1 (Jan–Mar)</option>
                    <option value="Q2">Q2 (Apr–Jun)</option>
                    <option value="Q3">Q3 (Jul–Sep)</option>
                    <option value="Q4">Q4 (Okt–Des)</option>
                  </select>
                  <input
                    type="text"
                    value={bpPillar}
                    onChange={(e) => setBpPillar(e.target.value)}
                    placeholder="Pilar hidup"
                    className="w-40 px-2.5 py-1 rounded-lg border border-border bg-background"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {editingBpId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBpId(null);
                        setBpMilestone("");
                        setBpVision("");
                        setBpProgress(0);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs cursor-pointer"
                    >
                      Draf Baru
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    {editingBpId ? "Perbarui Dokumen" : "Simpan Milestone"}
                  </button>
                </div>
              </div>

              {/* T02 Document Body */}
              <div className="p-6 space-y-4">
                <input
                  type="text"
                  value={bpTheme}
                  onChange={(e) => setBpTheme(e.target.value)}
                  placeholder="Tema Tahunan (mis. Tahun Penguasaan Fundamental)"
                  className="w-full text-xl font-bold bg-transparent outline-none border-b border-transparent focus:border-border pb-1 text-foreground placeholder:text-muted-foreground/60"
                />
                <input
                  type="text"
                  value={bpMilestone}
                  onChange={(e) => setBpMilestone(e.target.value)}
                  placeholder="Judul Milestone Terukur..."
                  className="w-full text-base font-semibold bg-transparent outline-none border-b border-border/60 pb-2 text-foreground placeholder:text-muted-foreground/60"
                  required
                />
                <textarea
                  rows={5}
                  value={bpVision}
                  onChange={(e) => setBpVision(e.target.value)}
                  placeholder="Tulis visi, alasan penting, definisi selesai, dan langkah utama untuk kuartal ini..."
                  className="w-full text-sm leading-relaxed bg-transparent outline-none resize-y text-foreground placeholder:text-muted-foreground/60"
                />
                <div className="pt-3 border-t border-border/60 flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">Progres Realisasi</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={bpProgress}
                    onChange={(e) => setBpProgress(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="text-xs font-semibold tabular-nums w-10 text-right">
                    {bpProgress}%
                  </span>
                </div>
              </div>
            </form>

            {/* T02 Right Outline / Saved Blueprints */}
            <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Outline Blueprint ({store.blueprints.length})
                </h2>
              </div>
              {store.blueprints.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  Belum ada milestone tersimpan. Tulis pada kanvas editor di kiri atau pilih templat di bawah.
                </p>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.blueprints.map((bp) => (
                    <div key={bp.id} className="py-3 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBpId(bp.id);
                          setBpYear(bp.year);
                          setBpTheme(bp.theme);
                          setBpVision(bp.vision);
                          setBpQuarter(bp.quarter);
                          setBpPillar(bp.pillar);
                          setBpMilestone(bp.milestone);
                          setBpProgress(bp.progress);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {bp.year} · {bp.quarter} · {bp.pillar} · {bp.progress}%
                        </p>
                        <p className="text-xs font-semibold text-foreground truncate">
                          {bp.milestone}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteBlueprint(bp.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>

          <section className="space-y-3 pt-2 border-t border-border/60">
            <h2 className="text-sm font-semibold text-foreground">
              Katalog Template Blueprint Tahunan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {BLUEPRINT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      {tpl.quarter} · {tpl.pillar}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">{tpl.title}</h3>
                    <p className="text-xs text-muted-foreground">{tpl.milestone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      store.upsertBlueprint({
                        id: `bp-${Date.now()}`,
                        year: String(new Date().getFullYear()),
                        theme: tpl.theme,
                        vision: tpl.vision,
                        quarter: tpl.quarter,
                        pillar: tpl.pillar,
                        milestone: tpl.milestone,
                        progress: 0,
                        status: "Planned",
                      });
                      setStatusNotice(`Template "${tpl.title}" diterapkan ke Outline Blueprint.`);
                    }}
                    className="w-full py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                  >
                    Terapkan Template
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: T01 DASHBOARD & ANALYTICS — MILESTONE ALIGNMENT */}
      {activeTab === "milestone-alignment-analytics" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Progres Blueprint",
                value: store.blueprints.length ? `${metrics.avgBpProgress}%` : "—",
                sublabel: `${store.blueprints.length} milestone terdaftar`,
              },
              {
                label: "Milestone Selesai",
                value: store.blueprints.length
                  ? `${metrics.completedBp}/${store.blueprints.length}`
                  : "—",
                tone: metrics.completedBp > 0 ? "positive" : "default",
              },
              {
                label: "Rata-rata Skor Pertumbuhan",
                value: store.growthDimensions.length ? `${metrics.avgCurrent}/10` : "—",
                sublabel: `${store.growthDimensions.length} dimensi dinilai`,
              },
              {
                label: "Rata-rata Kesenjangan",
                value: store.growthDimensions.length ? `${metrics.avgGap} poin` : "—",
                tone: metrics.avgGap >= 3 ? "warning" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8">
              <T01SvgBarChart
                title="Progres Milestone per Kuartal (Q1–Q4)"
                subtitle="Rata-rata persentase realisasi berdasarkan dokumen Annual Life Blueprint"
                bars={metrics.quarterBars}
                emptyLabel="Belum ada milestone kuartalan. Buat milestone pertama pada tab Annual Blueprint untuk melihat grafik."
              />
            </div>
            <div className="lg:col-span-4">
              <T01SvgDonutChart
                title="Indeks Keselarasan"
                pct={metrics.avgBpProgress}
                centerLabel="Blueprint"
                legend={[
                  { label: "Total Milestone", value: String(store.blueprints.length) },
                  { label: "Dimensi Growth", value: String(store.growthDimensions.length) },
                  { label: "Blok Fokus Selesai", value: `${metrics.doneTasks}/${metrics.totalTasks}` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: T01 DASHBOARD & ANALYTICS — PERSONAL OUTPUT DASHBOARD */}
      {activeTab === "personal-output-dashboard" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Penyelesaian Fokus",
                value: store.focusTasks.length ? `${metrics.completionRate}%` : "—",
                sublabel: `${metrics.doneTasks} dari ${metrics.totalTasks} tugas`,
              },
              {
                label: "Ketuntasan Top-3 MIT",
                value: metrics.mitTotal ? `${metrics.mitRate}%` : "—",
                sublabel: `${metrics.mitDone} dari ${metrics.mitTotal} MIT`,
                tone: metrics.mitRate >= 70 ? "positive" : "default",
              },
              {
                label: "Total Menit Terfokus",
                value: store.focusTasks.length ? `${metrics.totalFocusedMin} mnt` : "—",
                sublabel: `Rencana ${metrics.totalPlannedMin} mnt`,
              },
              {
                label: "Aset Perencanaan Aktif",
                value: String(store.growthDimensions.length + store.blueprints.length),
                sublabel: `${store.growthDimensions.length} dimensi · ${store.blueprints.length} milestone`,
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Distribusi Menit Terfokus Menurut Level Energi"
                bars={metrics.energyBars}
                emptyLabel="Belum ada menit fokus terekam. Selesaikan tugas atau jalankan timer pada Daily Focus Planner."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Rasio Penyelesaian Tugas"
                pct={metrics.completionRate}
                centerLabel="Tuntas"
                legend={[
                  { label: "Tugas Selesai", value: String(metrics.doneTasks) },
                  { label: "Tugas Berjalan", value: String(metrics.totalTasks - metrics.doneTasks) },
                  { label: "MIT Tuntas", value: `${metrics.mitDone}/${metrics.mitTotal}` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: T26 LEARNING & COURSE PLAYER — PERSONAL HABITS GUIDE */}
      {activeTab === "personal-habits-guide" && (
        <T26CoursePlayer
          lessons={HABIT_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Jadikan Blok Fokus Hari Ini",
            onAction: () => {
              store.addFocusTask({
                id: `focus-${Date.now()}`,
                date: todayIso(),
                title: g.actionIdea,
                timeBlock: "09:00 - 09:30",
                durationMin: 15,
                energy: "Medium",
                isMit: false,
                done: false,
                completedMinutes: 0,
              });
              setStatusNotice(`Aksi "${g.actionIdea}" ditambahkan ke Daily Focus Planner.`);
              onChangeTab("daily-focus-planner");
            },
          }))}
          completedIds={store.completedHabitGuideIds}
          onToggleComplete={store.toggleHabitGuideId}
        />
      )}
    </div>
  );
}

export default LifePlanningHubApp;
