import {
  DecisionMechanism,
  MeetingResolutionRecord,
  ResolutionDomain,
  ResolutionStatus,
} from "./types";

export type ResolutionsDataMode = "local" | "simulation";
export type ResolutionStatusFilter = "all" | ResolutionStatus;
export type ResolutionDomainFilter = "all" | ResolutionDomain;
export type ResolutionSortBy =
  | "effective_desc"
  | "effective_asc"
  | "number_desc"
  | "status";
export type ResolutionViewMode = "table" | "list";

export const RESOLUTION_DOMAIN_META: Record<
  ResolutionDomain,
  { label: string; shortLabel: string }
> = {
  kebijakan: { label: "Kebijakan & Tata Kelola", shortLabel: "Kebijakan" },
  anggaran: { label: "Anggaran & Iuran", shortLabel: "Anggaran" },
  operasional: { label: "Operasional & Layanan", shortLabel: "Operasional" },
  keamanan: { label: "Keamanan & Ketertiban", shortLabel: "Keamanan" },
  organisasi: { label: "Organisasi & SDM", shortLabel: "Organisasi" },
};

export const RESOLUTION_STATUS_META: Record<
  ResolutionStatus,
  { label: string; dotClass: string; textClass: string; order: number }
> = {
  active: {
    label: "Aktif Berlaku",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
    order: 1,
  },
  proposed: {
    label: "Diusulkan",
    dotClass: "bg-blue-500",
    textClass: "text-blue-700 dark:text-blue-300",
    order: 2,
  },
  under_review: {
    label: "Dalam Evaluasi",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    order: 3,
  },
  completed: {
    label: "Selesai Dijalankan",
    dotClass: "bg-teal-500",
    textClass: "text-teal-700 dark:text-teal-300",
    order: 4,
  },
  superseded: {
    label: "Digantikan",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-muted-foreground",
    order: 5,
  },
};

export const DECISION_MECHANISM_LABEL: Record<DecisionMechanism, string> = {
  consensus: "Mufakat / Konsensus",
  majority_vote: "Voting Mayoritas",
  executive: "Ketetapan Pimpinan",
  committee: "Keputusan Komite",
};

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatResolutionDate(dateStr?: string): string {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTimestampId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface ResolutionsSummaryStats {
  total: number;
  active: number;
  proposed: number;
  underReview: number;
  completed: number;
  superseded: number;
}

export function computeResolutionsSummary(
  records: MeetingResolutionRecord[]
): ResolutionsSummaryStats {
  let active = 0;
  let proposed = 0;
  let underReview = 0;
  let completed = 0;
  let superseded = 0;

  for (const r of records) {
    if (r.status === "active") active++;
    else if (r.status === "proposed") proposed++;
    else if (r.status === "under_review") underReview++;
    else if (r.status === "completed") completed++;
    else if (r.status === "superseded") superseded++;
  }

  return {
    total: records.length,
    active,
    proposed,
    underReview,
    completed,
    superseded,
  };
}

export function filterAndSortResolutions(
  records: MeetingResolutionRecord[],
  statusFilter: ResolutionStatusFilter,
  domainFilter: ResolutionDomainFilter,
  searchQuery: string,
  sortBy: ResolutionSortBy
): MeetingResolutionRecord[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (domainFilter !== "all" && r.domain !== domainFilter) return false;

    if (q) {
      const hay = [
        r.resolutionNumber,
        r.title,
        r.meetingRef,
        r.proposedBy,
        r.owner,
        r.rationale,
        r.impactNotes,
        r.alternatives.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "effective_asc":
        return a.effectiveDate.localeCompare(b.effectiveDate);
      case "number_desc":
        return b.resolutionNumber.localeCompare(a.resolutionNumber);
      case "status": {
        const diff =
          RESOLUTION_STATUS_META[a.status].order -
          RESOLUTION_STATUS_META[b.status].order;
        return diff !== 0
          ? diff
          : b.effectiveDate.localeCompare(a.effectiveDate);
      }
      case "effective_desc":
      default:
        return b.effectiveDate.localeCompare(a.effectiveDate);
    }
  });
}

export function formatResolutionAsPlainText(
  record: MeetingResolutionRecord
): string {
  const voteLine =
    record.mechanism === "majority_vote" && record.votes
      ? `Hasil Voting: ${record.votes.approve} Setuju / ${record.votes.reject} Menolak / ${record.votes.abstain} Abstain`
      : "";

  const lines: string[] = [
    `${record.resolutionNumber} — ${record.title}`,
    `Status: ${RESOLUTION_STATUS_META[record.status].label} | Bidang: ${RESOLUTION_DOMAIN_META[record.domain].label}`,
    `Mekanisme: ${DECISION_MECHANISM_LABEL[record.mechanism]}`,
    voteLine,
    `Berlaku Efektif: ${formatResolutionDate(record.effectiveDate)}${
      record.reviewDate
        ? ` | Jadwal Evaluasi: ${formatResolutionDate(record.reviewDate)}`
        : ""
    }`,
    `Sumber Rapat: ${record.meetingRef}`,
    `Pengusul: ${record.proposedBy} | Penanggung Jawab: ${record.owner}`,
    "",
    "Latar Belakang & Alasan Keputusan:",
    record.rationale || "-",
    "",
    "Opsi Alternatif yang Dipertimbangkan:",
    ...(record.alternatives.length > 0
      ? record.alternatives.map((alt, i) => `${i + 1}. ${alt}`)
      : ["-"]),
    "",
    "Dampak & Catatan Pelaksanaan:",
    record.impactNotes || "-",
  ];

  return lines.filter((l) => l !== "").join("\n");
}

/**
 * Ephemeral in-memory simulation bundle for T03 visual preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createResolutionsSimulationBundle(): MeetingResolutionRecord[] {
  const now = Date.now();
  const daysAgoIso = (days: number) =>
    new Date(now - days * 86_400_000).toISOString();
  const dateOffset = (daysOffset: number) => {
    const d = new Date(now + daysOffset * 86_400_000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  return [
    {
      id: "sim-res-1",
      resolutionNumber: "RES-2026-019",
      title: "Ambang Persetujuan Pengadaan Operasional di Atas Rp 25 Juta",
      domain: "anggaran",
      status: "active",
      mechanism: "consensus",
      effectiveDate: dateOffset(-2),
      reviewDate: dateOffset(90),
      meetingRef: "MOM-2026-041 · Rapat Evaluasi Anggaran Q4",
      proposedBy: "Sinta Lestari",
      owner: "Arif Setiawan",
      rationale:
        "Mempercepat pengadaan rutin bernilai kecil sambil menjaga pengawasan komite untuk belanja modal atau operasional bernilai besar menjelang penutupan tahun buku.",
      alternatives: [
        "Menurunkan ambang menjadi Rp 10 juta (ditolak karena memperlambat operasional harian).",
        "Menghapus persetujuan berjenjang di bawah Rp 50 juta (ditolak karena risiko kendali anggaran).",
      ],
      impactNotes:
        "Seluruh pengajuan di atas Rp 25 juta wajib melampirkan minimal 3 perbandingan vendor dan ditandatangani kepala keuangan serta pimpinan unit.",
      history: [
        {
          id: "sim-h-1a",
          timestamp: daysAgoIso(2),
          actor: "Arif Setiawan",
          note: "Ketetapan RES-2026-019 disahkan secara mufakat dan mulai berlaku efektif.",
        },
      ],
      createdAt: daysAgoIso(2),
      updatedAt: daysAgoIso(2),
    },
    {
      id: "sim-res-2",
      resolutionNumber: "RES-2026-018",
      title: "Penetapan SLA Respons Awal 2 Jam untuk Insiden Prioritas Kritis",
      domain: "operasional",
      status: "active",
      mechanism: "majority_vote",
      votes: { approve: 9, reject: 1, abstain: 1 },
      effectiveDate: dateOffset(-5),
      reviewDate: dateOffset(60),
      meetingRef: "MOM-2026-040 · Penyelarasan SLA Layanan Klien",
      proposedBy: "Dewi Anggraini",
      owner: "Fajar Nugroho",
      rationale:
        "Meningkatkan keandalan layanan pelanggan enterprise serta memperjelas batas waktu eskalasi tiket belum ditugaskan di Ticket Desk.",
      alternatives: [
        "Mempertahankan SLA 4 jam untuk seluruh kategori prioritas.",
        "Menerapkan SLA 1 jam 24/7 (memerlukan tambahan 2 shift penuh).",
      ],
      impactNotes:
        "Tim Ticket Desk menerapkan rotasi piket pagi-sore dan pengingat otomatis jika tiket kritis belum ditugaskan melewati 30 menit.",
      history: [
        {
          id: "sim-h-2b",
          timestamp: daysAgoIso(4),
          actor: "Dewi Anggraini",
          note: "Lampiran SLA diperbarui dan diberlakukan untuk seluruh tim operasional.",
        },
        {
          id: "sim-h-2a",
          timestamp: daysAgoIso(5),
          actor: "Fajar Nugroho",
          note: "Disetujui melalui voting mayoritas (9 setuju, 1 menolak, 1 abstain).",
        },
      ],
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(4),
    },
    {
      id: "sim-res-3",
      resolutionNumber: "RES-2026-017",
      title: "Kebijakan Rotasi Sertifikat SSO & Audit Akses Berkala per 90 Hari",
      domain: "keamanan",
      status: "under_review",
      mechanism: "committee",
      effectiveDate: dateOffset(-10),
      reviewDate: dateOffset(14),
      meetingRef: "MOM-2026-038 · Audit Internal Kepatuhan Akses",
      proposedBy: "Budi Santoso",
      owner: "Hendra Wijaya",
      rationale:
        "Mencegah gangguan autentikasi mendadak akibat sertifikat kedaluwarsa sekaligus meminimalkan paparan akun nonaktif yang masih memiliki hak akses produksi.",
      alternatives: [
        "Rotasi manual hanya saat terjadi insiden keamanan.",
        "Rotasi setiap 30 hari (dinilai terlalu sering untuk integrasi mitra eksternal).",
      ],
      impactNotes:
        "Sedang dievaluasi kecocokannya dengan jadwal rilis integrasi mitra agar tidak menimbulkan downtime saat jam kerja.",
      history: [
        {
          id: "sim-h-3a",
          timestamp: daysAgoIso(10),
          actor: "Budi Santoso",
          note: "Ditetapkan oleh komite tata kelola untuk uji coba 1 siklus 90 hari.",
        },
      ],
      createdAt: daysAgoIso(10),
      updatedAt: daysAgoIso(6),
    },
    {
      id: "sim-res-4",
      resolutionNumber: "RES-2026-015",
      title: "Penerapan Pola Rilis Bertahap (25% -> 100%) pada Modul Inti",
      domain: "kebijakan",
      status: "completed",
      mechanism: "consensus",
      effectiveDate: dateOffset(-18),
      reviewDate: dateOffset(30),
      meetingRef: "MOM-2026-039 · Tinjauan Kesiapan Rilis v2.4",
      proposedBy: "Raka Pratama",
      owner: "Bima Mahendra",
      rationale:
        "Mengurangi risiko regresi massal saat peluncuran fitur baru dengan memberi ruang pemantauan metrik kesalahan pada 25% pengguna awal.",
      alternatives: [
        "Peluncuran langsung 100% di akhir pekan tanpa tahap canary.",
      ],
      impactNotes:
        "Telah diterapkan penuh pada rilis v2.4 tanpa insiden rollback dan kini menjadi prosedur baku tim rekayasa.",
      history: [
        {
          id: "sim-h-4b",
          timestamp: daysAgoIso(6),
          actor: "Bima Mahendra",
          note: "Status diubah menjadi Selesai Dijalankan setelah verifikasi rilis v2.4.",
        },
        {
          id: "sim-h-4a",
          timestamp: daysAgoIso(18),
          actor: "Raka Pratama",
          note: "Ketetapan disepakati lintas tim produk dan operasional.",
        },
      ],
      createdAt: daysAgoIso(18),
      updatedAt: daysAgoIso(6),
    },
    {
      id: "sim-res-5",
      resolutionNumber: "RES-2026-012",
      title: "Standar Jadwal Pemeliharaan Perangkat Gudang Setiap Hari Rabu",
      domain: "organisasi",
      status: "superseded",
      mechanism: "executive",
      effectiveDate: dateOffset(-45),
      meetingRef: "Briefing Operasional Kuartal III",
      proposedBy: "Budi Santoso",
      owner: "Raka Pratama",
      rationale:
        "Awalnya dipilih pertengahan pekan untuk menghindari kepadatan pengiriman Senin.",
      alternatives: [
        "Pemeliharaan setiap Jumat sore setelah sesi pengiriman selesai.",
      ],
      impactNotes:
        "Digantikan oleh jadwal baru Jumat pukul 17.00 WIB sesuai kesepakatan rapat koordinasi shift terbaru.",
      history: [
        {
          id: "sim-h-5b",
          timestamp: daysAgoIso(1),
          actor: "Raka Pratama",
          note: "Ditandai Digantikan karena jadwal berpindah ke Jumat pukul 17.00 WIB.",
        },
        {
          id: "sim-h-5a",
          timestamp: daysAgoIso(45),
          actor: "Budi Santoso",
          note: "Ketetapan awal mulai diberlakukan.",
        },
      ],
      createdAt: daysAgoIso(45),
      updatedAt: daysAgoIso(1),
    },
  ];
}
