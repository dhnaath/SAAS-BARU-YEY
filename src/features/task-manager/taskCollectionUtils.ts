import {
  Activity,
  Comment,
  Project,
  Tag,
  Task,
  TaskPriority,
  TaskStatus,
} from "./types";

export type TaskDataMode = "local" | "simulation";
export type TaskCollectionView = "list" | "table";
export type TaskSortBy = "due_asc" | "priority_desc" | "updated_desc" | "title_asc";
export type TaskStatusFilter =
  | "active"
  | "all"
  | "overdue"
  | TaskStatus;

export interface TaskSimulationBundle {
  tasks: Task[];
  projects: Project[];
  tags: Tag[];
  comments: Comment[];
  activities: Activity[];
}

export interface StatusMeta {
  value: TaskStatus;
  label: string;
  shortLabel: string;
  dotClass: string;
  textClass: string;
}

export const TASK_STATUS_LIST: StatusMeta[] = [
  {
    value: "inbox",
    label: "Inbox",
    shortLabel: "Inbox",
    dotClass: "bg-zinc-400 dark:bg-zinc-500",
    textClass: "text-zinc-700 dark:text-zinc-300",
  },
  {
    value: "planned",
    label: "Terencana",
    shortLabel: "Terencana",
    dotClass: "bg-sky-500",
    textClass: "text-sky-700 dark:text-sky-400",
  },
  {
    value: "in_progress",
    label: "Berjalan",
    shortLabel: "Berjalan",
    dotClass: "bg-indigo-500",
    textClass: "text-indigo-700 dark:text-indigo-400",
  },
  {
    value: "waiting",
    label: "Menunggu",
    shortLabel: "Menunggu",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-400",
  },
  {
    value: "completed",
    label: "Selesai",
    shortLabel: "Selesai",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-400",
  },
  {
    value: "cancelled",
    label: "Dibatalkan",
    shortLabel: "Batal",
    dotClass: "bg-rose-400",
    textClass: "text-rose-700 dark:text-rose-400",
  },
  {
    value: "archived",
    label: "Arsip",
    shortLabel: "Arsip",
    dotClass: "bg-zinc-300 dark:bg-zinc-600",
    textClass: "text-muted-foreground",
  },
];

export const TASK_STATUS_MAP: Record<TaskStatus, StatusMeta> =
  TASK_STATUS_LIST.reduce((acc, item) => {
    acc[item.value] = item;
    return acc;
  }, {} as Record<TaskStatus, StatusMeta>);

export interface PriorityMeta {
  value: TaskPriority;
  label: string;
  rank: number;
  dotClass: string;
  textClass: string;
}

export const TASK_PRIORITY_LIST: PriorityMeta[] = [
  {
    value: "urgent",
    label: "Mendesak",
    rank: 4,
    dotClass: "bg-rose-500",
    textClass: "text-rose-600 dark:text-rose-400",
  },
  {
    value: "high",
    label: "Tinggi",
    rank: 3,
    dotClass: "bg-amber-500",
    textClass: "text-amber-600 dark:text-amber-400",
  },
  {
    value: "medium",
    label: "Sedang",
    rank: 2,
    dotClass: "bg-sky-500",
    textClass: "text-sky-600 dark:text-sky-400",
  },
  {
    value: "low",
    label: "Rendah",
    rank: 1,
    dotClass: "bg-zinc-400",
    textClass: "text-muted-foreground",
  },
  {
    value: "none",
    label: "Tanpa Prioritas",
    rank: 0,
    dotClass: "bg-zinc-300 dark:bg-zinc-600",
    textClass: "text-muted-foreground",
  },
];

export const TASK_PRIORITY_MAP: Record<TaskPriority, PriorityMeta> =
  TASK_PRIORITY_LIST.reduce((acc, item) => {
    acc[item.value] = item;
    return acc;
  }, {} as Record<TaskPriority, PriorityMeta>);

export function isTaskOverdue(task: Task, referenceNow = Date.now()): boolean {
  if (!task.dueAt) return false;
  if (
    task.status === "completed" ||
    task.status === "cancelled" ||
    task.status === "archived"
  ) {
    return false;
  }
  const dueMs = new Date(task.dueAt).getTime();
  return !Number.isNaN(dueMs) && dueMs < referenceNow;
}

export function formatTaskDueDate(iso?: string): string {
  if (!iso) return "Tanpa tenggat";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Tanpa tenggat";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDateTime(iso?: string): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toDateInputValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateInputValue(dateStr: string): string | undefined {
  if (!dateStr.trim()) return undefined;
  const parsed = new Date(`${dateStr}T17:00:00`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export function computeTaskSummary(tasks: Task[]) {
  const nonArchived = tasks.filter((t) => t.status !== "archived");
  const total = nonArchived.length;
  const completed = nonArchived.filter((t) => t.status === "completed").length;
  const active = nonArchived.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled"
  ).length;
  const overdue = nonArchived.filter((t) => isTaskOverdue(t)).length;
  const archived = tasks.filter((t) => t.status === "archived").length;
  return { total, active, overdue, completed, archived };
}

export interface TaskFilterCriteria {
  statusFilter: TaskStatusFilter;
  priorityFilter: "all" | TaskPriority;
  projectFilter: string;
  searchQuery: string;
  tags: Tag[];
  projects: Project[];
}

export function filterAndSortTasks(
  tasks: Task[],
  criteria: TaskFilterCriteria,
  sortBy: TaskSortBy
): Task[] {
  const q = criteria.searchQuery.trim().toLowerCase();
  const nowMs = Date.now();

  const filtered = tasks.filter((task) => {
    if (criteria.statusFilter === "archived") {
      if (task.status !== "archived") return false;
    } else if (criteria.statusFilter === "active") {
      if (
        task.status === "completed" ||
        task.status === "cancelled" ||
        task.status === "archived"
      ) {
        return false;
      }
    } else if (criteria.statusFilter === "overdue") {
      if (!isTaskOverdue(task, nowMs)) return false;
    } else if (criteria.statusFilter === "all") {
      if (task.status === "archived") return false;
    } else {
      if (task.status !== criteria.statusFilter) return false;
    }

    if (
      criteria.priorityFilter !== "all" &&
      task.priority !== criteria.priorityFilter
    ) {
      return false;
    }

    if (criteria.projectFilter !== "all") {
      if (criteria.projectFilter === "unassigned") {
        if (task.projectId) return false;
      } else if (task.projectId !== criteria.projectFilter) {
        return false;
      }
    }

    if (q) {
      const projectName =
        criteria.projects.find((p) => p.id === task.projectId)?.name || "";
      const tagNames = task.tags
        .map((tagId) => criteria.tags.find((t) => t.id === tagId)?.name || "")
        .join(" ");
      const haystack = [
        task.title,
        task.description || "",
        task.notes || "",
        task.assigneeName || "",
        projectName,
        tagNames,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "due_asc": {
        const aTime = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return TASK_PRIORITY_MAP[b.priority].rank - TASK_PRIORITY_MAP[a.priority].rank;
      }
      case "priority_desc": {
        const diff =
          TASK_PRIORITY_MAP[b.priority].rank - TASK_PRIORITY_MAP[a.priority].rank;
        if (diff !== 0) return diff;
        const aTime = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      }
      case "title_asc":
        return a.title.localeCompare(b.title, "id");
      case "updated_desc":
      default:
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
    }
  });

  return sorted;
}

/**
 * Ephemeral in-memory simulation data for RuangModul Studio visual review.
 * Strictly NEVER persisted to localStorage (compliant with AGENTS.md).
 */
export function createTaskSimulationBundle(): TaskSimulationBundle {
  const dayOffsetIso = (days: number, hour = 17) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const projects: Project[] = [
    {
      id: "sim-p-ops",
      name: "Transformasi Operasional Q2",
      description: "Konsolidasi SOP operasional dan percepatan siklus approval.",
      status: "active",
      color: "#3b82f6",
      createdAt: dayOffsetIso(-25, 9),
    },
    {
      id: "sim-p-audit",
      name: "Audit Kepatuhan & Keuangan",
      description: "Verifikasi dokumen legal, faktur, dan kesiapan audit eksternal.",
      status: "active",
      color: "#10b981",
      createdAt: dayOffsetIso(-18, 10),
    },
    {
      id: "sim-p-portal",
      name: "Peluncuran Portal Klien",
      description: "Penyiapan onboarding klien dan dokumentasi serah terima.",
      status: "active",
      color: "#8b5cf6",
      createdAt: dayOffsetIso(-12, 11),
    },
  ];

  const tags: Tag[] = [
    { id: "tag-urgent", name: "Urgent", color: "#ef4444" },
    { id: "tag-finance", name: "Finance", color: "#10b981" },
    { id: "tag-legal", name: "Legal", color: "#6366f1" },
    { id: "tag-strategy", name: "Strategy", color: "#8b5cf6" },
    { id: "tag-ops", name: "Operations", color: "#f59e0b" },
  ];

  const tasks: Task[] = [
    {
      id: "sim-t-1",
      title: "Finalisasi kontrak SLA vendor logistik utama",
      description:
        "Review klausul penalti keterlambatan dan verifikasi lampiran tarif kuartal berjalan sebelum ditandatangani direktur operasional.",
      notes:
        "Tim legal sudah memberi catatan revisi di pasal 7.2 terkait batas waktu klaim kerusakan barang.",
      priority: "urgent",
      status: "in_progress",
      projectId: "sim-p-audit",
      startAt: dayOffsetIso(-4, 9),
      dueAt: dayOffsetIso(-1, 17),
      assigneeName: "Raka Pratama",
      tags: ["tag-urgent", "tag-legal"],
      checklist: [
        { id: "sc-1", label: "Verifikasi lampiran tarif pengiriman regional", checked: true },
        { id: "sc-2", label: "Integrasikan catatan revisi pasal 7.2 dari Legal", checked: true },
        { id: "sc-3", label: "Konfirmasi jadwal tanda tangan vendor", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-5, 10),
      updatedAt: dayOffsetIso(0, 8),
    },
    {
      id: "sim-t-2",
      title: "Rekonsiliasi faktur retainer & kas kecil bulan berjalan",
      description:
        "Cocokkan mutasi rekening koran dengan daftar tagihan klien aktif serta tandai selisih pembulatan pajak.",
      notes: "Fokus pada 3 faktur korporasi yang jatuh tempo minggu ini.",
      priority: "high",
      status: "in_progress",
      projectId: "sim-p-audit",
      startAt: dayOffsetIso(-2, 9),
      dueAt: dayOffsetIso(0, 17),
      assigneeName: "Nadia Kusuma",
      tags: ["tag-finance"],
      checklist: [
        { id: "sc-4", label: "Tarik mutasi rekening koran terakhir", checked: true },
        { id: "sc-5", label: "Cocokkan nomor faktur pajak keluaran", checked: true },
        { id: "sc-6", label: "Kirim ringkasan selisih ke Finance Lead", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-4, 14),
      updatedAt: dayOffsetIso(0, 9),
    },
    {
      id: "sim-t-3",
      title: "Susun panduan onboarding klien di portal baru",
      description:
        "Buat ringkasan langkah aktivasi akun, unggah dokumen awal, dan daftar kontak bantuan untuk klien enterprise.",
      notes: "Sertakan tangkapan layar alur persetujuan dokumen terbaru.",
      priority: "high",
      status: "planned",
      projectId: "sim-p-portal",
      startAt: dayOffsetIso(0, 9),
      dueAt: dayOffsetIso(3, 17),
      assigneeName: "Dina Larasati",
      tags: ["tag-ops", "tag-strategy"],
      checklist: [
        { id: "sc-7", label: "Susun struktur 5 langkah aktivasi akun", checked: true },
        { id: "sc-8", label: "Tulis FAQ kendala login & izin akses", checked: false },
        { id: "sc-9", label: "Review bahasa bersama tim Customer Success", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-3, 11),
      updatedAt: dayOffsetIso(-1, 16),
    },
    {
      id: "sim-t-4",
      title: "Evaluasi bottleneck persetujuan pembelian lintas divisi",
      description:
        "Analisis waktu tunggu persetujuan PO di atas Rp25 juta selama 60 hari terakhir dan usulkan ambang otomatis.",
      notes: "Data mentah persetujuan PO sudah tersedia di rekap pengadaan.",
      priority: "medium",
      status: "waiting",
      projectId: "sim-p-ops",
      startAt: dayOffsetIso(-6, 9),
      dueAt: dayOffsetIso(-2, 17),
      assigneeName: "Budi Santoso",
      tags: ["tag-ops"],
      checklist: [
        { id: "sc-10", label: "Kumpulkan log durasi approval 60 hari", checked: true },
        { id: "sc-11", label: "Tunggu umpan balik Kepala Pengadaan", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-7, 9),
      updatedAt: dayOffsetIso(-1, 11),
    },
    {
      id: "sim-t-5",
      title: "Inventarisasi daftar risiko rilis portal klien tahap 1",
      description:
        "Catat potensi kendala migrasi akun lama, rencana rollback, dan PIC piket selama 72 jam pertama setelah rilis.",
      notes: "",
      priority: "high",
      status: "inbox",
      projectId: "sim-p-portal",
      dueAt: dayOffsetIso(5, 17),
      assigneeName: "Raka Pratama",
      tags: ["tag-strategy"],
      checklist: [
        { id: "sc-12", label: "Identifikasi 5 risiko teknis & operasional utama", checked: false },
        { id: "sc-13", label: "Tetapkan jadwal piket dukungan pascarilis", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-1, 15),
      updatedAt: dayOffsetIso(-1, 15),
    },
    {
      id: "sim-t-6",
      title: "Rapikan template laporan mingguan pimpinan unit",
      description:
        "Standarkan bagian capaian, hambatan utama, dan keputusan yang dibutuhkan agar rapat Senin cukup 30 menit.",
      notes: "Gunakan format satu halaman ringkas tanpa tabel berlebihan.",
      priority: "low",
      status: "planned",
      projectId: "sim-p-ops",
      startAt: dayOffsetIso(1, 9),
      dueAt: dayOffsetIso(7, 17),
      assigneeName: "Dina Larasati",
      tags: ["tag-ops"],
      checklist: [],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-2, 13),
      updatedAt: dayOffsetIso(-2, 13),
    },
    {
      id: "sim-t-7",
      title: "Kumpulkan masukan singkat dari 5 pengguna pilot",
      description:
        "Catat kendala pencarian dan navigasi yang dialami pengguna pilot selama pekan pertama uji coba.",
      notes: "Jadwalkan panggilan 15 menit per responden.",
      priority: "medium",
      status: "inbox",
      projectId: "sim-p-portal",
      dueAt: dayOffsetIso(4, 17),
      assigneeName: "Nadia Kusuma",
      tags: ["tag-strategy"],
      checklist: [
        { id: "sc-14", label: "Kirim undangan sesi singkat ke 5 responden", checked: true },
        { id: "sc-15", label: "Rangkum 3 temuan yang paling sering muncul", checked: false },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-1, 10),
      updatedAt: dayOffsetIso(0, 7),
    },
    {
      id: "sim-t-8",
      title: "Audit hak akses folder dokumen keuangan kuartal lalu",
      description:
        "Pastikan mantan kontraktor sudah dicabut aksesnya dan izin baca-tulis sesuai matriks peran terbaru.",
      notes: "Seluruh akun nonaktif telah dicabut dan log dicatat.",
      priority: "high",
      status: "completed",
      projectId: "sim-p-audit",
      startAt: dayOffsetIso(-9, 9),
      dueAt: dayOffsetIso(-3, 17),
      completedAt: dayOffsetIso(-3, 15),
      assigneeName: "Budi Santoso",
      tags: ["tag-legal", "tag-finance"],
      checklist: [
        { id: "sc-16", label: "Periksa daftar anggota folder aktif", checked: true },
        { id: "sc-17", label: "Cabut akses 4 akun kontraktor selesai", checked: true },
      ],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-10, 9),
      updatedAt: dayOffsetIso(-3, 15),
    },
    {
      id: "sim-t-9",
      title: "Arsipkan SOP pemesanan ruang rapat versi lama",
      description:
        "Dokumen lama sudah digantikan oleh alur pemesanan terpusat kuartal ini.",
      notes: "Disimpan sebagai referensi historis saja.",
      priority: "none",
      status: "archived",
      projectId: "sim-p-ops",
      dueAt: dayOffsetIso(-14, 17),
      archivedAt: dayOffsetIso(-10, 12),
      assigneeName: "Dina Larasati",
      tags: ["tag-ops"],
      checklist: [],
      attachments: [],
      links: [],
      dependencies: [],
      reminders: [],
      createdAt: dayOffsetIso(-20, 9),
      updatedAt: dayOffsetIso(-10, 12),
    },
  ];

  const comments: Comment[] = [
    {
      id: "sim-c-1",
      taskId: "sim-t-1",
      userId: "sim-u-1",
      userName: "Raka Pratama",
      content:
        "Revisi pasal 7.2 sudah masuk ke draf v3. Menunggu konfirmasi jadwal penandatanganan dari pihak vendor.",
      createdAt: dayOffsetIso(0, 8),
    },
    {
      id: "sim-c-2",
      taskId: "sim-t-2",
      userId: "sim-u-2",
      userName: "Nadia Kusuma",
      content:
        "Selisih Rp12.400 berasal dari biaya transfer kliring pada faktur INV-0412, sudah ditandai untuk penyesuaian.",
      createdAt: dayOffsetIso(0, 9),
    },
  ];

  const activities: Activity[] = [
    {
      id: "sim-a-1",
      taskId: "sim-t-1",
      type: "Status Changed",
      fieldChanged: "status",
      oldValue: "planned",
      newValue: "in_progress",
      createdAt: dayOffsetIso(-2, 10),
    },
    {
      id: "sim-a-2",
      taskId: "sim-t-1",
      type: "Priority Changed",
      fieldChanged: "priority",
      oldValue: "high",
      newValue: "urgent",
      createdAt: dayOffsetIso(-1, 14),
    },
    {
      id: "sim-a-3",
      taskId: "sim-t-8",
      type: "Completed",
      fieldChanged: "status",
      oldValue: "in_progress",
      newValue: "completed",
      createdAt: dayOffsetIso(-3, 15),
    },
  ];

  return { tasks, projects, tags, comments, activities };
}
