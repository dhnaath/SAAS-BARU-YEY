import {
  CheckIn,
  Contributor,
  ContributorSourceType,
  Goal,
  GoalMilestone,
  GoalStatus,
  ProgressMetricType,
} from "./types";

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export interface GoalStageColumn {
  status: GoalStatus;
  label: string;
  shortLabel: string;
  description: string;
  accentText: string;
  barFill: string;
  markerClass: string;
}

export const GOAL_STAGE_COLUMNS: GoalStageColumn[] = [
  {
    status: "active",
    label: "Aktif Berjalan",
    shortLabel: "Aktif",
    description: "Sasaran yang sedang dieksekusi dalam periode berjalan",
    accentText: "text-emerald-700 dark:text-emerald-400",
    barFill: "bg-emerald-600 dark:bg-emerald-500",
    markerClass: "bg-emerald-600 dark:bg-emerald-500",
  },
  {
    status: "paused",
    label: "Ditunda / Tinjau",
    shortLabel: "Ditunda",
    description: "Sasaran menunggu keputusan, kapasitas, atau tinjauan ulang",
    accentText: "text-amber-700 dark:text-amber-400",
    barFill: "bg-amber-500 dark:bg-amber-400",
    markerClass: "bg-amber-500 dark:bg-amber-400",
  },
  {
    status: "achieved",
    label: "Tercapai",
    shortLabel: "Tercapai",
    description: "Sasaran yang telah memenuhi target dan ditutup",
    accentText: "text-sky-700 dark:text-sky-400",
    barFill: "bg-sky-600 dark:bg-sky-500",
    markerClass: "bg-sky-600 dark:bg-sky-500",
  },
  {
    status: "abandoned",
    label: "Dihentikan",
    shortLabel: "Dihentikan",
    description: "Sasaran yang tidak dilanjutkan dari prioritas saat ini",
    accentText: "text-muted-foreground",
    barFill: "bg-muted-foreground",
    markerClass: "bg-muted-foreground/70",
  },
];

export const STAGE_BY_STATUS: Record<GoalStatus, GoalStageColumn> =
  GOAL_STAGE_COLUMNS.reduce((acc, col) => {
    acc[col.status] = col;
    return acc;
  }, {} as Record<GoalStatus, GoalStageColumn>);

export const CONTRIBUTOR_SOURCE_LABELS: Record<ContributorSourceType, string> = {
  task: "Task",
  project: "Project",
  habit: "Habit",
  manual_metric: "Metrik Manual",
};

export const METRIC_TYPE_LABELS: Record<ProgressMetricType, string> = {
  task_completion: "Penyelesaian Kontributor",
  habit_consistency: "Konsistensi Rutinitas",
  numeric_target: "Target Numerik",
  milestone_based: "Berbasis Checkpoint",
};

export const DEFAULT_GOAL_CATEGORIES = [
  "Bisnis",
  "Produk",
  "Operasional",
  "Karier & Tim",
  "Keuangan",
];

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatIso(d);
}

export function formatShortDateId(iso?: string): string {
  if (!iso) return "Tanpa tenggat";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  return `${parts[2]} ${MONTHS_SHORT_ID[parts[1] - 1]} ${parts[0]}`;
}

export interface GoalSimulationBundle {
  goals: Goal[];
  contributors: Contributor[];
  milestones: GoalMilestone[];
  checkIns: CheckIn[];
}

/**
 * Ephemeral in-memory simulation dataset for visual UI preview of Template T04.
 * Never persisted to localStorage / workspaceStorage (compliant with AGENTS.md).
 */
export function createGoalSimulationBundle(): GoalSimulationBundle {
  const nowIso = new Date().toISOString();

  const goals: Goal[] = [
    {
      id: "sim-g1",
      title: "Standardisasi Onboarding Workspace Tim Operasional",
      description:
        "Menurunkan waktu adaptasi anggota baru dari 14 hari menjadi 5 hari kerja melalui panduan terstruktur.",
      category: "Operasional",
      targetDate: addDaysFromToday(28),
      status: "active",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g1",
        type: "task_completion",
        config: {},
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-g2",
      title: "Peningkatan Adopsi Modul Perencanaan ke 40 Tim",
      description:
        "Memastikan minimal 40 unit kerja aktif menggunakan Goal & Milestone Manager secara mingguan.",
      category: "Produk",
      targetDate: addDaysFromToday(45),
      status: "active",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g2",
        type: "numeric_target",
        config: {
          startValue: 0,
          targetValue: 40,
          currentValue: 26,
          unit: "tim",
        },
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-g3",
      title: "Konsolidasi SLA Layanan Mitra B2B Kuartal Berjalan",
      description:
        "Menyelaraskan metrik waktu tanggap mitra kunci beserta eskalasi lintas divisi.",
      category: "Bisnis",
      targetDate: addDaysFromToday(18),
      status: "active",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g3",
        type: "milestone_based",
        config: {},
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-g4",
      title: "Migrasi Laporan Keuangan Multi-Entitas",
      description:
        "Tertunda sementara menunggu penyelesaian kontrak data kanonis dan audit izin peran.",
      category: "Keuangan",
      targetDate: addDaysFromToday(60),
      status: "paused",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g4",
        type: "task_completion",
        config: {},
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-g5",
      title: "Audit Kepatuhan Penyimpanan Lokal Tanpa Data Dummy",
      description:
        "Membersihkan seluruh seed bawaan dan memastikan empty state jujur pada 100% modul inti.",
      category: "Produk",
      targetDate: addDaysFromToday(-5),
      status: "achieved",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g5",
        type: "task_completion",
        config: {},
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-g6",
      title: "Ekspansi Paket Integrasi Legacy Versi 1",
      description:
        "Dihentikan karena seluruh kebutuhan telah digantikan oleh arsitektur workspace terpadu.",
      category: "Bisnis",
      targetDate: addDaysFromToday(-12),
      status: "abandoned",
      parentGoalId: null,
      progressMetric: {
        goalId: "sim-g6",
        type: "task_completion",
        config: {},
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const contributors: Contributor[] = [
    {
      id: "sim-c1",
      goalId: "sim-g1",
      sourceType: "project",
      sourceId: "sim-src-1",
      title: "Penyusunan buku panduan operasional 5 hari",
      weight: 0.6,
      currentProgress: 80,
    },
    {
      id: "sim-c2",
      goalId: "sim-g1",
      sourceType: "task",
      sourceId: "sim-src-2",
      title: "Pelatihan koordinator onboarding divisi",
      weight: 0.4,
      currentProgress: 50,
    },
    {
      id: "sim-c3",
      goalId: "sim-g4",
      sourceType: "project",
      sourceId: "sim-src-3",
      title: "Pemetaan akun konsolidasi antar unit",
      weight: 0.5,
      currentProgress: 40,
    },
    {
      id: "sim-c4",
      goalId: "sim-g4",
      sourceType: "task",
      sourceId: "sim-src-4",
      title: "Validasi format ekspor pelaporan bulanan",
      weight: 0.5,
      currentProgress: 20,
    },
    {
      id: "sim-c5",
      goalId: "sim-g5",
      sourceType: "task",
      sourceId: "sim-src-5",
      title: "Verifikasi fingerprint migrasi data lama",
      weight: 1,
      currentProgress: 100,
    },
  ];

  const milestones: GoalMilestone[] = [
    {
      id: "sim-gm1",
      goalId: "sim-g3",
      title: "Kesepakatan draf SLA dengan 5 mitra utama",
      targetDate: addDaysFromToday(-4),
      status: "achieved",
    },
    {
      id: "sim-gm2",
      goalId: "sim-g3",
      title: "Uji alur eskalasi insiden lintas tim",
      targetDate: addDaysFromToday(6),
      status: "upcoming",
    },
    {
      id: "sim-gm3",
      goalId: "sim-g3",
      title: "Penandatanganan adendum SLA kuartal berjalan",
      targetDate: addDaysFromToday(16),
      status: "upcoming",
    },
    {
      id: "sim-gm4",
      goalId: "sim-g1",
      title: "Uji coba modul onboarding gelombang 1",
      targetDate: addDaysFromToday(10),
      status: "achieved",
    },
  ];

  const checkIns: CheckIn[] = [
    {
      id: "sim-chk1",
      goalId: "sim-g1",
      checkedAt: nowIso,
      progressSnapshot: 68,
      note: "Panduan 5 hari sudah diuji pada 4 anggota baru; tinggal menyelesaikan sesi pelatihan koordinator.",
    },
    {
      id: "sim-chk2",
      goalId: "sim-g2",
      checkedAt: nowIso,
      progressSnapshot: 65,
      note: "26 tim aktif menggunakan papan sasaran setiap pekan; minggu depan fokus pada divisi layanan.",
      numericValue: 26,
    },
    {
      id: "sim-chk3",
      goalId: "sim-g4",
      checkedAt: nowIso,
      progressSnapshot: 30,
      note: "Ditunda sementara sampai skema izin peran selesai diverifikasi.",
    },
  ];

  return { goals, contributors, milestones, checkIns };
}
