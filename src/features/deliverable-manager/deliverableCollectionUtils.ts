import {
  ApprovalDecision,
  Deliverable,
  DeliverableStatus,
  StakeholderRole,
  SubmissionStatus,
} from "./types";

export type DeliverableViewMode = "list" | "table";
export type DeliverableDataMode = "local" | "simulation";
export type DeliverableStatusFilter = DeliverableStatus | "all" | "pending_approval" | "overdue";
export type DeliverableDodFilter = "all" | "complete" | "incomplete";
export type DeliverableSortKey = "due_asc" | "updated_desc" | "title_asc" | "dod_desc" | "status_order";

export interface DeliverableStatusMeta {
  key: DeliverableStatus;
  label: string;
  shortLabel: string;
  order: number;
  dotClass: string;
  textClass: string;
  bgTintClass: string;
}

export const DELIVERABLE_STATUS_META: Record<DeliverableStatus, DeliverableStatusMeta> = {
  not_started: {
    key: "not_started",
    label: "Belum Mulai",
    shortLabel: "Belum Mulai",
    order: 0,
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-slate-700 dark:text-slate-300",
    bgTintClass: "bg-slate-100 dark:bg-slate-800/70",
  },
  in_progress: {
    key: "in_progress",
    label: "Dalam Proses",
    shortLabel: "Proses",
    order: 1,
    dotClass: "bg-blue-500",
    textClass: "text-blue-700 dark:text-blue-300",
    bgTintClass: "bg-blue-50 dark:bg-blue-950/40",
  },
  submitted: {
    key: "submitted",
    label: "Diajukan",
    shortLabel: "Diajukan",
    order: 2,
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    bgTintClass: "bg-amber-50 dark:bg-amber-950/40",
  },
  in_review: {
    key: "in_review",
    label: "Sedang Direview",
    shortLabel: "Review",
    order: 3,
    dotClass: "bg-violet-500",
    textClass: "text-violet-700 dark:text-violet-300",
    bgTintClass: "bg-violet-50 dark:bg-violet-950/40",
  },
  needs_revision: {
    key: "needs_revision",
    label: "Perlu Revisi",
    shortLabel: "Revisi",
    order: 4,
    dotClass: "bg-orange-500",
    textClass: "text-orange-700 dark:text-orange-300",
    bgTintClass: "bg-orange-50 dark:bg-orange-950/40",
  },
  approved: {
    key: "approved",
    label: "Disetujui",
    shortLabel: "Disetujui",
    order: 5,
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
    bgTintClass: "bg-emerald-50 dark:bg-emerald-950/40",
  },
  delivered: {
    key: "delivered",
    label: "Terkirim",
    shortLabel: "Terkirim",
    order: 6,
    dotClass: "bg-teal-600 dark:bg-teal-400",
    textClass: "text-teal-700 dark:text-teal-300",
    bgTintClass: "bg-teal-50 dark:bg-teal-950/40",
  },
  rejected: {
    key: "rejected",
    label: "Ditolak",
    shortLabel: "Ditolak",
    order: 7,
    dotClass: "bg-rose-500",
    textClass: "text-rose-700 dark:text-rose-300",
    bgTintClass: "bg-rose-50 dark:bg-rose-950/40",
  },
};

export const DELIVERABLE_STATUS_LIST: DeliverableStatusMeta[] = Object.values(
  DELIVERABLE_STATUS_META
).sort((a, b) => a.order - b.order);

export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  pending_review: "Menunggu Review",
  in_review: "Sedang Direview",
  approved: "Disetujui",
  rejected: "Ditolak",
  superseded: "Digantikan Versi Baru",
};

export const APPROVAL_DECISION_LABEL: Record<ApprovalDecision, string> = {
  approved: "Disetujui",
  needs_revision: "Perlu Revisi",
  rejected: "Ditolak",
};

export const STAKEHOLDER_ROLE_LABEL: Record<StakeholderRole, string> = {
  owner: "Penanggung Jawab",
  reviewer: "Reviewer",
  approver: "Approver",
  recipient: "Penerima",
};

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isDeliverableOverdue(d: Deliverable, todayIso = getTodayIsoDate()): boolean {
  if (!d.dueAt) return false;
  if (d.status === "delivered" || d.status === "approved") return false;
  return d.dueAt < todayIso;
}

export interface DodProgress {
  total: number;
  met: number;
  mandatoryTotal: number;
  mandatoryMet: number;
  percent: number;
  isComplete: boolean;
}

export function getDodProgress(d: Deliverable): DodProgress {
  const total = d.requirements.length;
  const met = d.requirements.filter((r) => r.status === "met").length;
  const mandatoryReqs = d.requirements.filter((r) => r.isMandatory);
  const mandatoryTotal = mandatoryReqs.length;
  const mandatoryMet = mandatoryReqs.filter((r) => r.status === "met").length;

  const denom = mandatoryTotal > 0 ? mandatoryTotal : total;
  const num = mandatoryTotal > 0 ? mandatoryMet : met;
  const percent = denom > 0 ? Math.round((num / denom) * 100) : 0;
  const isComplete = denom > 0 && num === denom;

  return {
    total,
    met,
    mandatoryTotal,
    mandatoryMet,
    percent,
    isComplete,
  };
}

export function formatShortDate(iso?: string): string {
  if (!iso) return "Tanpa tenggat";
  const parsed = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface DeliverableSummary {
  total: number;
  pendingApproval: number;
  needsAction: number;
  approvedOrDelivered: number;
  overdue: number;
  compliancePercent: number | null;
  totalSubmissions: number;
}

export function computeDeliverableSummary(
  deliverables: Deliverable[],
  todayIso = getTodayIsoDate()
): DeliverableSummary {
  const total = deliverables.length;
  const pendingApproval = deliverables.filter(
    (d) => d.status === "submitted" || d.status === "in_review"
  ).length;
  const needsAction = deliverables.filter(
    (d) => d.status === "needs_revision" || d.status === "rejected"
  ).length;
  const approvedOrDelivered = deliverables.filter(
    (d) => d.status === "approved" || d.status === "delivered"
  ).length;
  const overdue = deliverables.filter((d) => isDeliverableOverdue(d, todayIso)).length;

  const mandatoryReqs = deliverables.flatMap((d) => d.requirements).filter((r) => r.isMandatory);
  const compliancePercent =
    mandatoryReqs.length > 0
      ? Math.round(
          (mandatoryReqs.filter((r) => r.status === "met").length / mandatoryReqs.length) * 100
        )
      : null;

  const totalSubmissions = deliverables.reduce((acc, d) => acc + d.submissions.length, 0);

  return {
    total,
    pendingApproval,
    needsAction,
    approvedOrDelivered,
    overdue,
    compliancePercent,
    totalSubmissions,
  };
}

export interface DeliverableFilterOptions {
  searchQuery: string;
  statusFilter: DeliverableStatusFilter;
  projectFilter: string;
  dodFilter: DeliverableDodFilter;
  sortKey: DeliverableSortKey;
}

export function filterAndSortDeliverables(
  deliverables: Deliverable[],
  options: DeliverableFilterOptions,
  todayIso = getTodayIsoDate()
): Deliverable[] {
  const q = options.searchQuery.trim().toLowerCase();

  const filtered = deliverables.filter((d) => {
    if (options.statusFilter === "pending_approval") {
      if (d.status !== "submitted" && d.status !== "in_review") return false;
    } else if (options.statusFilter === "overdue") {
      if (!isDeliverableOverdue(d, todayIso)) return false;
    } else if (options.statusFilter !== "all" && d.status !== options.statusFilter) {
      return false;
    }

    if (options.projectFilter !== "all") {
      const proj = d.projectName?.trim() || "Tanpa Proyek";
      if (proj !== options.projectFilter) return false;
    }

    if (options.dodFilter !== "all") {
      const dod = getDodProgress(d);
      if (options.dodFilter === "complete" && !dod.isComplete) return false;
      if (options.dodFilter === "incomplete" && dod.isComplete) return false;
    }

    if (q) {
      const reqText = d.requirements.map((r) => r.description).join(" ");
      const subText = d.submissions
        .map((s) => `${s.version} ${s.fileRefs.map((f) => f.name).join(" ")} ${s.note ?? ""}`)
        .join(" ");
      const stkText = d.stakeholders.map((s) => s.name).join(" ");
      const haystack =
        `${d.title} ${d.description ?? ""} ${d.projectName ?? ""} ${d.ownerName} ${reqText} ${subText} ${stkText}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (options.sortKey) {
      case "due_asc": {
        const da = a.dueAt || "9999-12-31";
        const db = b.dueAt || "9999-12-31";
        if (da !== db) return da.localeCompare(db);
        return a.title.localeCompare(b.title, "id");
      }
      case "updated_desc":
        return b.updatedAt.localeCompare(a.updatedAt);
      case "title_asc":
        return a.title.localeCompare(b.title, "id");
      case "dod_desc": {
        const pa = getDodProgress(a).percent;
        const pb = getDodProgress(b).percent;
        if (pb !== pa) return pb - pa;
        return a.title.localeCompare(b.title, "id");
      }
      case "status_order": {
        const oa = DELIVERABLE_STATUS_META[a.status].order;
        const ob = DELIVERABLE_STATUS_META[b.status].order;
        if (oa !== ob) return oa - ob;
        return (a.dueAt || "9999-12-31").localeCompare(b.dueAt || "9999-12-31");
      }
      default:
        return 0;
    }
  });

  return sorted;
}

export function extractDistinctProjects(deliverables: Deliverable[]): string[] {
  const set = new Set<string>();
  for (const d of deliverables) {
    set.add(d.projectName?.trim() || "Tanpa Proyek");
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
}

function addDaysIso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Ephemeral in-memory simulation data for UI preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createDeliverableSimulationBundle(): Deliverable[] {
  const nowIso = new Date().toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400_000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 86400_000).toISOString();
  const oneWeekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();

  return [
    {
      id: "sim-deliv-1",
      title: "Laporan Audit Arsitektur Keamanan & IAM v2",
      description:
        "Dokumen audit menyeluruh mencakup pengujian kontrol akses berbasis peran, rotasi kredensial, dan matriks mitigasi risiko sebelum rilis produksi.",
      projectName: "Revamp Portal Klien Nusantara",
      dueAt: addDaysIso(3),
      status: "in_review",
      ownerId: "sim-u-1",
      ownerName: "Nadia Kartika",
      createdAt: oneWeekAgo,
      updatedAt: nowIso,
      requirements: [
        {
          id: "sim-req-1a",
          deliverableId: "sim-deliv-1",
          description: "Seluruh 14 temuan kritikal OWASP terverifikasi tertambal",
          isMandatory: true,
          status: "met",
          verifiedBy: "Raka Pratama",
          verifiedAt: addDaysIso(-2),
        },
        {
          id: "sim-req-1b",
          deliverableId: "sim-deliv-1",
          description: "Ringkasan eksekutif disetujui tim kepatuhan internal",
          isMandatory: true,
          status: "met",
          verifiedBy: "Dewi Anggraini",
          verifiedAt: addDaysIso(-1),
        },
        {
          id: "sim-req-1c",
          deliverableId: "sim-deliv-1",
          description: "Lampiran bukti log penetration test disertakan dalam paket PDF",
          isMandatory: true,
          status: "pending",
        },
        {
          id: "sim-req-1d",
          deliverableId: "sim-deliv-1",
          description: "Versi slide presentasi untuk rapat komite",
          isMandatory: false,
          status: "met",
          verifiedBy: "Nadia Kartika",
          verifiedAt: addDaysIso(-1),
        },
      ],
      submissions: [
        {
          id: "sim-sub-1a",
          deliverableId: "sim-deliv-1",
          version: "v1",
          submittedBy: "Nadia Kartika",
          submittedAt: fiveDaysAgo,
          fileRefs: [{ name: "Audit_Keamanan_IAM_v1.pdf", size: "4.2 MB" }],
          note: "Draft awal hasil asesmen kontrol akses dan konfigurasi token.",
          status: "superseded",
          reviews: [],
          approvals: [
            {
              id: "sim-app-1a",
              submissionId: "sim-sub-1a",
              approverId: "sim-u-2",
              approverName: "Raka Pratama",
              decision: "needs_revision",
              comments: "Mohon tambahkan hasil uji ulang endpoint webhook.",
              decidedAt: twoDaysAgo,
            },
          ],
        },
        {
          id: "sim-sub-1b",
          deliverableId: "sim-deliv-1",
          version: "v2",
          submittedBy: "Nadia Kartika",
          submittedAt: nowIso,
          fileRefs: [{ name: "Audit_Keamanan_IAM_v2_Final.pdf", size: "6.8 MB" }],
          note: "Menambahkan hasil uji ulang webhook serta matriks mitigasi prioritas.",
          status: "in_review",
          reviews: [],
          approvals: [],
        },
      ],
      stakeholders: [
        {
          id: "sim-stk-1a",
          deliverableId: "sim-deliv-1",
          personId: "sim-u-1",
          name: "Nadia Kartika",
          role: "owner",
          email: "nadia@ruangmodul.example",
        },
        {
          id: "sim-stk-1b",
          deliverableId: "sim-deliv-1",
          personId: "sim-u-2",
          name: "Raka Pratama",
          role: "approver",
          email: "raka@ruangmodul.example",
        },
        {
          id: "sim-stk-1c",
          deliverableId: "sim-deliv-1",
          personId: "sim-u-3",
          name: "Dewi Anggraini",
          role: "reviewer",
        },
      ],
    },
    {
      id: "sim-deliv-2",
      title: "Paket Design System & Token Komponen Multi-Tema",
      description:
        "Spesifikasi komponen inti, panduan kontras Light/Dark mode, serta pustaka Figma dan token CSS siap serah terima ke tim frontend.",
      projectName: "Revamp Portal Klien Nusantara",
      dueAt: addDaysIso(-2),
      status: "needs_revision",
      ownerId: "sim-u-4",
      ownerName: "Bima Mahendra",
      createdAt: oneWeekAgo,
      updatedAt: twoDaysAgo,
      requirements: [
        {
          id: "sim-req-2a",
          deliverableId: "sim-deliv-2",
          description: "Rasio kontras teks memenuhi standar WCAG AA di mode terang dan gelap",
          isMandatory: true,
          status: "met",
          verifiedBy: "Bima Mahendra",
          verifiedAt: addDaysIso(-3),
        },
        {
          id: "sim-req-2b",
          deliverableId: "sim-deliv-2",
          description: "Dokumentasi state kosong, error, dan loading untuk 12 komponen utama",
          isMandatory: true,
          status: "pending",
        },
        {
          id: "sim-req-2c",
          deliverableId: "sim-deliv-2",
          description: "Ekspor token JSON tervalidasi dengan pipeline build",
          isMandatory: true,
          status: "pending",
        },
      ],
      submissions: [
        {
          id: "sim-sub-2a",
          deliverableId: "sim-deliv-2",
          version: "v1",
          submittedBy: "Bima Mahendra",
          submittedAt: twoDaysAgo,
          fileRefs: [{ name: "Design_System_Tokens_v1.zip", size: "18.4 MB" }],
          note: "Paket awal token warna, tipografi, dan komponen form.",
          status: "pending_review",
          reviews: [],
          approvals: [
            {
              id: "sim-app-2a",
              submissionId: "sim-sub-2a",
              approverId: "sim-u-5",
              approverName: "Sinta Lestari",
              decision: "needs_revision",
              comments: "Lengkapi state kosong tabel dan ekspor token JSON sebelum sign-off.",
              decidedAt: twoDaysAgo,
            },
          ],
        },
      ],
      stakeholders: [
        {
          id: "sim-stk-2a",
          deliverableId: "sim-deliv-2",
          personId: "sim-u-4",
          name: "Bima Mahendra",
          role: "owner",
        },
        {
          id: "sim-stk-2b",
          deliverableId: "sim-deliv-2",
          personId: "sim-u-5",
          name: "Sinta Lestari",
          role: "approver",
        },
      ],
    },
    {
      id: "sim-deliv-3",
      title: "Skema Migrasi Basis Data & Runbook Rollback",
      description:
        "Skrip migrasi zero-downtime untuk tabel transaksi utama beserta prosedur verifikasi checksum dan langkah pemulihan darurat.",
      projectName: "Modernisasi ERP Operasional",
      dueAt: addDaysIso(7),
      status: "approved",
      ownerId: "sim-u-6",
      ownerName: "Fajar Nugroho",
      createdAt: oneWeekAgo,
      updatedAt: nowIso,
      requirements: [
        {
          id: "sim-req-3a",
          deliverableId: "sim-deliv-3",
          description: "Simulasi dry-run sukses pada snapshot staging 10 juta baris",
          isMandatory: true,
          status: "met",
          verifiedBy: "Fajar Nugroho",
          verifiedAt: addDaysIso(-2),
        },
        {
          id: "sim-req-3b",
          deliverableId: "sim-deliv-3",
          description: "Prosedur rollback diuji dengan waktu pemulihan di bawah 5 menit",
          isMandatory: true,
          status: "met",
          verifiedBy: "Raka Pratama",
          verifiedAt: addDaysIso(-1),
        },
      ],
      submissions: [
        {
          id: "sim-sub-3a",
          deliverableId: "sim-deliv-3",
          version: "v1",
          submittedBy: "Fajar Nugroho",
          submittedAt: twoDaysAgo,
          fileRefs: [{ name: "Runbook_Migrasi_DB_v1.pdf", size: "3.1 MB" }],
          note: "Termasuk hasil benchmark dry-run dan checklist pemulihan.",
          status: "approved",
          reviews: [],
          approvals: [
            {
              id: "sim-app-3a",
              submissionId: "sim-sub-3a",
              approverId: "sim-u-2",
              approverName: "Raka Pratama",
              decision: "approved",
              comments: "Siap diserahterimakan ke tim SRE untuk jendela rilis akhir pekan.",
              decidedAt: nowIso,
            },
          ],
        },
      ],
      stakeholders: [
        {
          id: "sim-stk-3a",
          deliverableId: "sim-deliv-3",
          personId: "sim-u-6",
          name: "Fajar Nugroho",
          role: "owner",
        },
        {
          id: "sim-stk-3b",
          deliverableId: "sim-deliv-3",
          personId: "sim-u-2",
          name: "Raka Pratama",
          role: "approver",
        },
        {
          id: "sim-stk-3c",
          deliverableId: "sim-deliv-3",
          personId: "sim-u-7",
          name: "Tim SRE Operasional",
          role: "recipient",
        },
      ],
    },
    {
      id: "sim-deliv-4",
      title: "Panduan Onboarding Pengguna & Modul Pelatihan Admin",
      description:
        "Dokumentasi operasional lengkap dalam Bahasa Indonesia meliputi panduan peran, SOP harian, dan daftar periksa aktivasi tenant baru.",
      projectName: "Modernisasi ERP Operasional",
      dueAt: addDaysIso(-4),
      status: "delivered",
      ownerId: "sim-u-8",
      ownerName: "Aulia Rahma",
      createdAt: oneWeekAgo,
      updatedAt: fiveDaysAgo,
      requirements: [
        {
          id: "sim-req-4a",
          deliverableId: "sim-deliv-4",
          description: "Seluruh tangkapan layar sesuai antarmuka rilis terbaru",
          isMandatory: true,
          status: "met",
          verifiedBy: "Aulia Rahma",
          verifiedAt: addDaysIso(-5),
        },
        {
          id: "sim-req-4b",
          deliverableId: "sim-deliv-4",
          description: "Berita acara serah terima ditandatangani PIC klien",
          isMandatory: true,
          status: "met",
          verifiedBy: "Hendra Wijaya",
          verifiedAt: addDaysIso(-4),
        },
      ],
      submissions: [
        {
          id: "sim-sub-4a",
          deliverableId: "sim-deliv-4",
          version: "v1",
          submittedBy: "Aulia Rahma",
          submittedAt: fiveDaysAgo,
          fileRefs: [{ name: "Panduan_Admin_ERP_Final.pdf", size: "9.5 MB" }],
          note: "Versi final siap distribusi ke seluruh kepala cabang.",
          status: "approved",
          reviews: [],
          approvals: [
            {
              id: "sim-app-4a",
              submissionId: "sim-sub-4a",
              approverId: "sim-u-9",
              approverName: "Hendra Wijaya",
              decision: "approved",
              comments: "Diterima dengan baik dan sudah dibagikan ke tim operasional.",
              decidedAt: fiveDaysAgo,
            },
          ],
        },
      ],
      stakeholders: [
        {
          id: "sim-stk-4a",
          deliverableId: "sim-deliv-4",
          personId: "sim-u-8",
          name: "Aulia Rahma",
          role: "owner",
        },
        {
          id: "sim-stk-4b",
          deliverableId: "sim-deliv-4",
          personId: "sim-u-9",
          name: "Hendra Wijaya",
          role: "recipient",
        },
      ],
    },
    {
      id: "sim-deliv-5",
      title: "Spesifikasi Integrasi API Pembayaran & Rekonsiliasi",
      description:
        "Kontrak OpenAPI 3.1 untuk kanal transfer virtual account, idempotency key, dan laporan rekonsiliasi H+1.",
      projectName: "Integrasi Keuangan Q4",
      dueAt: addDaysIso(11),
      status: "in_progress",
      ownerId: "sim-u-6",
      ownerName: "Fajar Nugroho",
      createdAt: fiveDaysAgo,
      updatedAt: nowIso,
      requirements: [
        {
          id: "sim-req-5a",
          deliverableId: "sim-deliv-5",
          description: "Skema payload webhook dan verifikasi tanda tangan HMAC terdokumentasi",
          isMandatory: true,
          status: "met",
          verifiedBy: "Fajar Nugroho",
          verifiedAt: addDaysIso(-1),
        },
        {
          id: "sim-req-5b",
          deliverableId: "sim-deliv-5",
          description: "Contoh skenario retry dan penanganan transaksi duplikat",
          isMandatory: true,
          status: "pending",
        },
        {
          id: "sim-req-5c",
          deliverableId: "sim-deliv-5",
          description: "Uji kontrak mock server bersama tim mitra bank",
          isMandatory: true,
          status: "pending",
        },
      ],
      submissions: [],
      stakeholders: [
        {
          id: "sim-stk-5a",
          deliverableId: "sim-deliv-5",
          personId: "sim-u-6",
          name: "Fajar Nugroho",
          role: "owner",
        },
        {
          id: "sim-stk-5b",
          deliverableId: "sim-deliv-5",
          personId: "sim-u-3",
          name: "Dewi Anggraini",
          role: "reviewer",
        },
      ],
    },
    {
      id: "sim-deliv-6",
      title: "Laporan Evaluasi Kinerja SLA Layanan Kuartalan",
      description:
        "Kompilasi capaian waktu tanggap, tingkat penyelesaian tiket tingkat pertama, serta rekomendasi kapasitas kuartal berikutnya.",
      projectName: "Integrasi Keuangan Q4",
      dueAt: addDaysIso(1),
      status: "submitted",
      ownerId: "sim-u-8",
      ownerName: "Aulia Rahma",
      createdAt: fiveDaysAgo,
      updatedAt: nowIso,
      requirements: [
        {
          id: "sim-req-6a",
          deliverableId: "sim-deliv-6",
          description: "Data metrik ditarik langsung dari log operasional tervalidasi",
          isMandatory: true,
          status: "met",
          verifiedBy: "Aulia Rahma",
          verifiedAt: addDaysIso(-1),
        },
        {
          id: "sim-req-6b",
          deliverableId: "sim-deliv-6",
          description: "Analisis akar masalah untuk 3 insiden prioritas tinggi",
          isMandatory: true,
          status: "met",
          verifiedBy: "Aulia Rahma",
          verifiedAt: addDaysIso(-1),
        },
      ],
      submissions: [
        {
          id: "sim-sub-6a",
          deliverableId: "sim-deliv-6",
          version: "v1",
          submittedBy: "Aulia Rahma",
          submittedAt: nowIso,
          fileRefs: [{ name: "Evaluasi_SLA_Q3_v1.pdf", size: "2.4 MB" }],
          note: "Menunggu peninjauan akhir dari kepala operasional.",
          status: "pending_review",
          reviews: [],
          approvals: [],
        },
      ],
      stakeholders: [
        {
          id: "sim-stk-6a",
          deliverableId: "sim-deliv-6",
          personId: "sim-u-8",
          name: "Aulia Rahma",
          role: "owner",
        },
        {
          id: "sim-stk-6b",
          deliverableId: "sim-deliv-6",
          personId: "sim-u-9",
          name: "Hendra Wijaya",
          role: "approver",
        },
      ],
    },
  ];
}
