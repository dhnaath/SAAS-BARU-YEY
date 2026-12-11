import {
  MeetingMinuteRecord,
  MinutesScope,
  MinutesStatus,
} from "./types";

export type MinutesDataMode = "local" | "simulation";
export type MinutesStatusFilter = "all" | MinutesStatus;
export type MinutesScopeFilter = "all" | MinutesScope;
export type MinutesSortBy =
  | "date_desc"
  | "date_asc"
  | "doc_number"
  | "open_actions_desc";
export type MinutesViewMode = "table" | "list";

export const MINUTES_SCOPE_META: Record<
  MinutesScope,
  { label: string; shortLabel: string }
> = {
  manajemen: { label: "Rapat Manajemen", shortLabel: "Manajemen" },
  operasional: { label: "Operasional", shortLabel: "Operasional" },
  klien: { label: "Klien & Mitra", shortLabel: "Klien" },
  produk: { label: "Produk & Teknis", shortLabel: "Produk" },
  tata_kelola: { label: "Tata Kelola & Audit", shortLabel: "Tata Kelola" },
};

export const MINUTES_STATUS_META: Record<
  MinutesStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  draft: {
    label: "Draf",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-muted-foreground",
  },
  follow_up: {
    label: "Butuh Tindak Lanjut",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
  },
  pending_approval: {
    label: "Menunggu Persetujuan",
    dotClass: "bg-blue-500",
    textClass: "text-blue-700 dark:text-blue-300",
  },
  approved: {
    label: "Tuntas Disetujui",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
  },
};

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatMeetingDate(dateStr: string): string {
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

export interface MinutesSummaryStats {
  total: number;
  draft: number;
  followUp: number;
  pendingApproval: number;
  approved: number;
  openActionItems: number;
  totalActionItems: number;
}

export function computeMinutesSummary(
  records: MeetingMinuteRecord[]
): MinutesSummaryStats {
  let draft = 0;
  let followUp = 0;
  let pendingApproval = 0;
  let approved = 0;
  let openActionItems = 0;
  let totalActionItems = 0;

  for (const r of records) {
    if (r.status === "draft") draft++;
    else if (r.status === "follow_up") followUp++;
    else if (r.status === "pending_approval") pendingApproval++;
    else if (r.status === "approved") approved++;

    totalActionItems += r.actionItems.length;
    openActionItems += r.actionItems.filter((a) => !a.done).length;
  }

  return {
    total: records.length,
    draft,
    followUp,
    pendingApproval,
    approved,
    openActionItems,
    totalActionItems,
  };
}

export function getOpenActionCount(record: MeetingMinuteRecord): number {
  return record.actionItems.filter((a) => !a.done).length;
}

export function filterAndSortMinutes(
  records: MeetingMinuteRecord[],
  statusFilter: MinutesStatusFilter,
  scopeFilter: MinutesScopeFilter,
  searchQuery: string,
  sortBy: MinutesSortBy
): MeetingMinuteRecord[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (scopeFilter !== "all" && r.scope !== scopeFilter) return false;

    if (q) {
      const hay = [
        r.docNumber,
        r.title,
        r.chairperson,
        r.notetaker,
        r.location ?? "",
        r.summary,
        r.attendees.join(" "),
        r.decisions.join(" "),
        r.actionItems.map((a) => `${a.title} ${a.owner}`).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "date_asc":
        return a.meetingDate.localeCompare(b.meetingDate);
      case "doc_number":
        return b.docNumber.localeCompare(a.docNumber);
      case "open_actions_desc": {
        const diff = getOpenActionCount(b) - getOpenActionCount(a);
        return diff !== 0 ? diff : b.meetingDate.localeCompare(a.meetingDate);
      }
      case "date_desc":
      default:
        return b.meetingDate.localeCompare(a.meetingDate);
    }
  });
}

export function formatMinuteAsPlainText(record: MeetingMinuteRecord): string {
  const lines: string[] = [
    `${record.docNumber} — ${record.title}`,
    `Tanggal: ${formatMeetingDate(record.meetingDate)}${record.meetingTime ? ` (${record.meetingTime})` : ""}`,
    `Lingkup: ${MINUTES_SCOPE_META[record.scope].label} | Status: ${MINUTES_STATUS_META[record.status].label}`,
    `Pemimpin Rapat: ${record.chairperson} | Notulis: ${record.notetaker}`,
    record.location ? `Lokasi / Tautan: ${record.location}` : "",
    record.attendees.length > 0 ? `Peserta (${record.attendees.length}): ${record.attendees.join(", ")}` : "",
    "",
    "Ringkasan Pembahasan:",
    record.summary || "-",
    "",
    "Keputusan Rapat:",
    ...(record.decisions.length > 0
      ? record.decisions.map((d, i) => `${i + 1}. ${d}`)
      : ["-"]),
    "",
    "Action Items:",
    ...(record.actionItems.length > 0
      ? record.actionItems.map(
          (a) =>
            `[${a.done ? "x" : " "}] ${a.title} — PIC: ${a.owner}${
              a.dueDate ? ` (Tenggat: ${formatMeetingDate(a.dueDate)})` : ""
            }`
        )
      : ["-"]),
  ];

  return lines.filter((l) => l !== "").join("\n");
}

/**
 * Ephemeral in-memory simulation records for T03 visual preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createMinutesSimulationBundle(): MeetingMinuteRecord[] {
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
      id: "sim-mom-1",
      docNumber: "MOM-2026-041",
      title: "Evaluasi Anggaran Q4 & Prioritas Pengadaan Infrastruktur",
      scope: "manajemen",
      status: "follow_up",
      meetingDate: dateOffset(-1),
      meetingTime: "09:30 - 11:00 WIB",
      location: "Ruang Rapat Merapi / Hybrid Meet",
      chairperson: "Arif Setiawan",
      notetaker: "Nadia Kartika",
      attendees: [
        "Arif Setiawan",
        "Nadia Kartika",
        "Budi Santoso",
        "Sinta Lestari",
        "Raka Pratama",
      ],
      summary:
        "Rapat membahas serapan anggaran Q3 sebesar 84% dan menyepakati realokasi dana operasional untuk penguatan kapasitas server cadangan serta otomasi pelaporan cabang sebelum penutupan tahun buku.",
      decisions: [
        "Realokasi pos perangkat lunak sebesar 12% dialihkan ke pengadaan cluster cadangan.",
        "Batas akhir pengajuan permintaan pengadaan Q4 ditetapkan pada tanggal 20 bulan berjalan.",
        "Seluruh kepala divisi wajib menyertakan matriks dampak biaya pada memo persetujuan.",
      ],
      actionItems: [
        {
          id: "sim-act-1a",
          title: "Finalisasi revisi dokumen anggaran Q4 dan distribusi ke komite",
          owner: "Sinta Lestari",
          dueDate: dateOffset(2),
          done: false,
        },
        {
          id: "sim-act-1b",
          title: "Kirim perbandingan 3 penawaran vendor infrastruktur cadangan",
          owner: "Raka Pratama",
          dueDate: dateOffset(4),
          done: false,
        },
        {
          id: "sim-act-1c",
          title: "Arsipkan berita acara penutupan serapan Q3",
          owner: "Nadia Kartika",
          dueDate: dateOffset(0),
          done: true,
        },
      ],
      createdAt: daysAgoIso(1),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "sim-mom-2",
      docNumber: "MOM-2026-040",
      title: "Penyelarasan SLA Layanan Klien & Eskalasi Tiket Kritis",
      scope: "klien",
      status: "pending_approval",
      meetingDate: dateOffset(-3),
      meetingTime: "13:30 - 14:45 WIB",
      location: "Online Conference Room B",
      chairperson: "Dewi Anggraini",
      notetaker: "Fajar Nugroho",
      attendees: [
        "Dewi Anggraini",
        "Fajar Nugroho",
        "Hendra Wijaya",
        "Aulia Rahma",
      ],
      summary:
        "Meninjau target waktu respons untuk tiket prioritas Kritis dari 4 jam menjadi 2 jam serta menyepakati alur eskalasi otomatis lintas tim layanan dan rekayasa.",
      decisions: [
        "SLA respons awal tiket prioritas Kritis diperketat menjadi maksimal 2 jam kerja.",
        "Notifikasi eskalasi otomatis dikirim ke lead teknis bila tiket belum ditugaskan dalam 30 menit.",
      ],
      actionItems: [
        {
          id: "sim-act-2a",
          title: "Perbarui lampiran perjanjian SLA untuk akun enterprise",
          owner: "Dewi Anggraini",
          dueDate: dateOffset(3),
          done: false,
        },
        {
          id: "sim-act-2b",
          title: "Uji alur eskalasi di Ticket Desk bersama tim shift pagi",
          owner: "Fajar Nugroho",
          dueDate: dateOffset(-1),
          done: true,
        },
      ],
      createdAt: daysAgoIso(3),
      updatedAt: daysAgoIso(2),
    },
    {
      id: "sim-mom-3",
      docNumber: "MOM-2026-039",
      title: "Tinjauan Kesiapan Rilis Modul Pelaporan v2.4",
      scope: "produk",
      status: "approved",
      meetingDate: dateOffset(-6),
      meetingTime: "10:00 - 11:30 WIB",
      location: "Studio Produk Lt. 3",
      chairperson: "Raka Pratama",
      notetaker: "Aulia Rahma",
      attendees: [
        "Raka Pratama",
        "Aulia Rahma",
        "Bima Mahendra",
        "Nadia Kartika",
      ],
      summary:
        "Verifikasi daftar periksa QA, hasil uji beban ekspor PDF, serta kesepakatan jadwal deployment bertahap pada jendela pemeliharaan akhir pekan.",
      decisions: [
        "Rilis v2.4 disetujui naik ke produksi dengan strategi rollout bertahap 25% -> 100%.",
        "Catatan rilis dan panduan migrasi dipublikasikan 24 jam sebelum jendela pemeliharaan.",
      ],
      actionItems: [
        {
          id: "sim-act-3a",
          title: "Terbitkan catatan rilis v2.4 di portal dokumentasi",
          owner: "Aulia Rahma",
          dueDate: dateOffset(-4),
          done: true,
        },
        {
          id: "sim-act-3b",
          title: "Siapkan skrip rollback cepat di lingkungan produksi",
          owner: "Bima Mahendra",
          dueDate: dateOffset(-5),
          done: true,
        },
      ],
      createdAt: daysAgoIso(6),
      updatedAt: daysAgoIso(4),
      approvedAt: daysAgoIso(4),
    },
    {
      id: "sim-mom-4",
      docNumber: "MOM-2026-038",
      title: "Audit Internal Kepatuhan Akses & Rotasi Kredensial",
      scope: "tata_kelola",
      status: "follow_up",
      meetingDate: dateOffset(-9),
      meetingTime: "15:00 - 16:30 WIB",
      location: "Ruang Tata Kelola",
      chairperson: "Budi Santoso",
      notetaker: "Nadia Kartika",
      attendees: [
        "Budi Santoso",
        "Nadia Kartika",
        "Dewi Anggraini",
        "Hendra Wijaya",
      ],
      summary:
        "Meninjau temuan audit berkala terkait hak akses akun tidak aktif dan penjadwalan rotasi sertifikat SSO setiap 90 hari.",
      decisions: [
        "Akun yang tidak aktif selama 60 hari wajib dinonaktifkan secara berkala setiap awal bulan.",
        "Kalender rotasi sertifikat IdP dicatat pada Schedule Manager dengan pengingat H-14.",
      ],
      actionItems: [
        {
          id: "sim-act-4a",
          title: "Pencabutan 4 akun layanan lama hasil temuan audit",
          owner: "Hendra Wijaya",
          dueDate: dateOffset(1),
          done: false,
        },
        {
          id: "sim-act-4b",
          title: "Tambahkan pengingat rotasi sertifikat 90 hari ke kalender operasional",
          owner: "Budi Santoso",
          dueDate: dateOffset(-2),
          done: true,
        },
      ],
      createdAt: daysAgoIso(9),
      updatedAt: daysAgoIso(5),
    },
    {
      id: "sim-mom-5",
      docNumber: "MOM-2026-037",
      title: "Koordinasi Operasional Shift & Pemeliharaan Gudang Timur",
      scope: "operasional",
      status: "draft",
      meetingDate: dateOffset(0),
      meetingTime: "08:00 - 09:00 WIB",
      location: "Pos Koordinasi Gudang Timur",
      chairperson: "Budi Santoso",
      notetaker: "Raka Pratama",
      attendees: ["Budi Santoso", "Raka Pratama", "Sinta Lestari"],
      summary:
        "Draf awal risalah briefing operasional mengenai jadwal kalibrasi perangkat cetak label dan pembagian piket akhir bulan.",
      decisions: [
        "Kalibrasi perangkat dilakukan setiap Jumat pukul 17.00 setelah pengiriman sesi sore selesai.",
      ],
      actionItems: [
        {
          id: "sim-act-5a",
          title: "Lengkapi daftar hadir personel shift malam sebelum pengesahan risalah",
          owner: "Raka Pratama",
          dueDate: dateOffset(1),
          done: false,
        },
      ],
      createdAt: daysAgoIso(0),
      updatedAt: daysAgoIso(0),
    },
  ];
}
