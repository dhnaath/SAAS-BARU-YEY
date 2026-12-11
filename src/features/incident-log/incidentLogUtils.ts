import {
  IncidentArea,
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from "./types";

export type IncidentDataMode = "local" | "simulation";
export type IncidentStatusFilter = "all" | "active_only" | IncidentStatus;
export type IncidentSeverityFilter = "all" | IncidentSeverity;
export type IncidentAreaFilter = "all" | IncidentArea;
export type IncidentSortBy =
  | "occurred_desc"
  | "severity_desc"
  | "duration_desc"
  | "code_desc";
export type IncidentViewMode = "table" | "list";

export const INCIDENT_SEVERITY_META: Record<
  IncidentSeverity,
  {
    label: string;
    shortCode: string;
    dotClass: string;
    textClass: string;
    rank: number;
  }
> = {
  p1_critical: {
    label: "P1 — Kritis",
    shortCode: "P1",
    dotClass: "bg-rose-500",
    textClass: "text-rose-700 dark:text-rose-300",
    rank: 1,
  },
  p2_major: {
    label: "P2 — Mayor",
    shortCode: "P2",
    dotClass: "bg-orange-500",
    textClass: "text-orange-700 dark:text-orange-300",
    rank: 2,
  },
  p3_minor: {
    label: "P3 — Minor",
    shortCode: "P3",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    rank: 3,
  },
  p4_low: {
    label: "P4 — Rendah",
    shortCode: "P4",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-slate-600 dark:text-slate-300",
    rank: 4,
  },
};

export const INCIDENT_STATUS_META: Record<
  IncidentStatus,
  { label: string; dotClass: string; textClass: string; isResolved: boolean }
> = {
  investigating: {
    label: "Investigasi",
    dotClass: "bg-rose-500",
    textClass: "text-rose-700 dark:text-rose-300",
    isResolved: false,
  },
  mitigating: {
    label: "Mitigasi Aktif",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    isResolved: false,
  },
  monitoring: {
    label: "Pemantauan",
    dotClass: "bg-blue-500",
    textClass: "text-blue-700 dark:text-blue-300",
    isResolved: false,
  },
  resolved: {
    label: "Terselesaikan",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
    isResolved: true,
  },
  postmortem_done: {
    label: "Postmortem Selesai",
    dotClass: "bg-teal-500",
    textClass: "text-teal-700 dark:text-teal-300",
    isResolved: true,
  },
};

export const INCIDENT_AREA_LABEL: Record<IncidentArea, string> = {
  teknis: "Teknis & Infrastruktur",
  operasional: "Operasional",
  keamanan: "Keamanan & Akses",
  fasilitas: "Fasilitas & Perangkat",
  vendor: "Pihak Ketiga / Vendor",
};

export function getNowLocalInput(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function formatIncidentTimestamp(iso: string): string {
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

export function getIncidentDurationMinutes(
  incident: IncidentRecord,
  nowMs = Date.now()
): number {
  const start = new Date(incident.occurredAt).getTime();
  if (Number.isNaN(start)) return 0;
  const end =
    incident.resolvedAt && INCIDENT_STATUS_META[incident.status].isResolved
      ? new Date(incident.resolvedAt).getTime()
      : nowMs;
  return Math.max(1, Math.round((end - start) / 60_000));
}

export function formatDurationShort(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return m > 0 ? `${h}j ${m}m` : `${h}j`;
  const days = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${days}h ${remH}j` : `${days} hari`;
}

export interface IncidentSummaryStats {
  total: number;
  active: number;
  severeActive: number; // P1 or P2 still active
  resolved: number;
  avgMttrMinutes: number | null;
}

export function computeIncidentSummary(
  records: IncidentRecord[]
): IncidentSummaryStats {
  let active = 0;
  let severeActive = 0;
  let resolved = 0;
  let resolvedTotalMinutes = 0;

  for (const r of records) {
    const isDone = INCIDENT_STATUS_META[r.status].isResolved;
    if (isDone) {
      resolved++;
      resolvedTotalMinutes += getIncidentDurationMinutes(r);
    } else {
      active++;
      if (r.severity === "p1_critical" || r.severity === "p2_major") {
        severeActive++;
      }
    }
  }

  return {
    total: records.length,
    active,
    severeActive,
    resolved,
    avgMttrMinutes:
      resolved > 0 ? Math.round(resolvedTotalMinutes / resolved) : null,
  };
}

export function filterAndSortIncidents(
  records: IncidentRecord[],
  statusFilter: IncidentStatusFilter,
  severityFilter: IncidentSeverityFilter,
  areaFilter: IncidentAreaFilter,
  searchQuery: string,
  sortBy: IncidentSortBy
): IncidentRecord[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (statusFilter === "active_only") {
      if (INCIDENT_STATUS_META[r.status].isResolved) return false;
    } else if (statusFilter !== "all" && r.status !== statusFilter) {
      return false;
    }

    if (severityFilter !== "all" && r.severity !== severityFilter) return false;
    if (areaFilter !== "all" && r.area !== areaFilter) return false;

    if (q) {
      const hay = [
        r.code,
        r.title,
        r.affectedSystem,
        r.pic,
        r.reportedBy,
        r.impactSummary,
        r.rca,
        r.correctiveAction,
        r.preventiveItems.map((p) => `${p.title} ${p.owner}`).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "severity_desc": {
        const diff =
          INCIDENT_SEVERITY_META[a.severity].rank -
          INCIDENT_SEVERITY_META[b.severity].rank;
        return diff !== 0 ? diff : b.occurredAt.localeCompare(a.occurredAt);
      }
      case "duration_desc":
        return getIncidentDurationMinutes(b) - getIncidentDurationMinutes(a);
      case "code_desc":
        return b.code.localeCompare(a.code);
      case "occurred_desc":
      default:
        return b.occurredAt.localeCompare(a.occurredAt);
    }
  });
}

export function formatIncidentPostmortemText(record: IncidentRecord): string {
  const duration = formatDurationShort(getIncidentDurationMinutes(record));
  const lines: string[] = [
    `${record.code} — ${record.title}`,
    `Keparahan: ${INCIDENT_SEVERITY_META[record.severity].label} | Status: ${INCIDENT_STATUS_META[record.status].label}`,
    `Area: ${INCIDENT_AREA_LABEL[record.area]} | Sistem Terdampak: ${record.affectedSystem}`,
    `PIC Penanganan: ${record.pic} | Pelapor: ${record.reportedBy}`,
    `Waktu Kejadian: ${formatIncidentTimestamp(record.occurredAt)}${
      record.resolvedAt
        ? ` | Selesai: ${formatIncidentTimestamp(record.resolvedAt)}`
        : ""
    } (Durasi: ${duration})`,
    "",
    "Dampak Operasional:",
    record.impactSummary || "-",
    "",
    "Akar Masalah (RCA):",
    record.rca || "-",
    "",
    "Tindakan Korektif & Mitigasi:",
    record.correctiveAction || "-",
    "",
    "Tindakan Pencegahan (Preventive Actions):",
    ...(record.preventiveItems.length > 0
      ? record.preventiveItems.map(
          (p) => `[${p.done ? "x" : " "}] ${p.title} — PIC: ${p.owner}`
        )
      : ["-"]),
  ];

  return lines.join("\n");
}

/**
 * Ephemeral in-memory simulation incidents for T03 visual preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createIncidentSimulationBundle(): IncidentRecord[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();
  const hrsAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  return [
    {
      id: "sim-inc-1",
      code: "INC-2026-084",
      title: "Gangguan Autentikasi SSO Portal Klien Pasca-Rotasi Sertifikat",
      severity: "p1_critical",
      status: "mitigating",
      area: "keamanan",
      affectedSystem: "Portal Klien Enterprise (SSO / SAML)",
      pic: "Hendra Wijaya",
      reportedBy: "Monitoring Gateway",
      occurredAt: minsAgo(95),
      impactSummary:
        "Seluruh pengguna SSO di 6 cabang tidak dapat masuk ke portal utama; login cadangan non-SSO tetap beroperasi normal.",
      rca: "Metadata sertifikat publik baru pada penyedia identitas belum tersinkron ke node gateway sekunder setelah rotasi terjadwal.",
      correctiveAction:
        "Menyebarkan berkas metadata SAML terbaru ke seluruh node gateway dan memaksa penyegaran cache sesi autentikasi.",
      preventiveItems: [
        {
          id: "sim-prev-1a",
          title: "Tambahkan uji otomatis validasi sertifikat SAML di staging sebelum cutover",
          owner: "Hendra Wijaya",
          done: false,
        },
        {
          id: "sim-prev-1b",
          title: "Daftarkan jadwal rotasi sertifikat 90 hari ke Schedule Manager",
          owner: "Nadia Kartika",
          done: false,
        },
      ],
      timeline: [
        {
          id: "sim-tl-1c",
          timestamp: minsAgo(22),
          actor: "Hendra Wijaya",
          note: "Metadata baru telah diunggah ke 2 dari 3 node; tingkat keberhasilan login naik ke 78%.",
        },
        {
          id: "sim-tl-1b",
          timestamp: minsAgo(60),
          actor: "Hendra Wijaya",
          note: "Akar masalah terkonfirmasi: mismatch thumbprint sertifikat SAML pada node sekunder.",
        },
        {
          id: "sim-tl-1a",
          timestamp: minsAgo(95),
          actor: "Monitoring Gateway",
          note: "Lonjakan error SAML_SIGNATURE_INVALID terdeteksi dan status dinaikkan ke P1 Kritis.",
        },
      ],
      createdAt: minsAgo(95),
      updatedAt: minsAgo(22),
    },
    {
      id: "sim-inc-2",
      code: "INC-2026-083",
      title: "Kegagalan HTTP 502 pada Webhook Sinkronisasi Invoice",
      severity: "p2_major",
      status: "monitoring",
      area: "vendor",
      affectedSystem: "Gateway Integrasi Keuangan v2",
      pic: "Raka Pratama",
      reportedBy: "Alerting Keuangan",
      occurredAt: hrsAgo(3.2),
      impactSummary:
        "42 payload sinkronisasi invoice tertahan sementara di antrean retry otomatis tanpa kehilangan data transaksi.",
      rca: "Lonjakan latensi pada endpoint gateway mitra menyebabkan koneksi pool penuh dan memicu timeout upstream.",
      correctiveAction:
        "Menaikkan batas backoff retry otomatis, mengaktifkan circuit breaker, dan menjalankan ulang antrean payload yang tertahan.",
      preventiveItems: [
        {
          id: "sim-prev-2a",
          title: "Pisahkan worker antrean webhook invoice dari antrean notifikasi umum",
          owner: "Raka Pratama",
          done: false,
        },
      ],
      timeline: [
        {
          id: "sim-tl-2b",
          timestamp: minsAgo(35),
          actor: "Raka Pratama",
          note: "Seluruh 42 payload tertahan berhasil terkirim; status dipindahkan ke Pemantauan selama 2 jam.",
        },
        {
          id: "sim-tl-2a",
          timestamp: hrsAgo(3.2),
          actor: "Alerting Keuangan",
          note: "Deteksi 18 respons 502 berturut-turut pada endpoint /api/v2/billing/sync.",
        },
      ],
      createdAt: hrsAgo(3.2),
      updatedAt: minsAgo(35),
    },
    {
      id: "sim-inc-3",
      code: "INC-2026-082",
      title: "Keterlambatan Ekspor Laporan PDF Audit Bulanan",
      severity: "p3_minor",
      status: "resolved",
      area: "teknis",
      affectedSystem: "Modul Pelaporan & Ekspor",
      pic: "Fajar Nugroho",
      reportedBy: "Dewi Anggraini",
      occurredAt: hrsAgo(18),
      resolvedAt: hrsAgo(16.5),
      impactSummary:
        "Waktu pembuatan berkas PDF audit meningkat dari 4 detik menjadi 38 detik dan memotong kolom tabel lebar pada mode portrait.",
      rca: "Query agregasi laporan bulanan belum memakai indeks komposit tanggal + unit kerja, sementara template PDF belum mengunci lebar kolom.",
      correctiveAction:
        "Menambahkan indeks komposit pada tabel ringkasan dan memperbaiki konfigurasi auto-fit orientasi tabel PDF.",
      preventiveItems: [
        {
          id: "sim-prev-3a",
          title: "Tambahkan regression test layout PDF pada skenario 12 kolom",
          owner: "Fajar Nugroho",
          done: true,
        },
      ],
      timeline: [
        {
          id: "sim-tl-3b",
          timestamp: hrsAgo(16.5),
          actor: "Fajar Nugroho",
          note: "Perbaikan diterapkan dan diverifikasi tim kepatuhan; durasi ekspor kembali 3 detik.",
        },
        {
          id: "sim-tl-3a",
          timestamp: hrsAgo(18),
          actor: "Dewi Anggraini",
          note: "Laporan kendala masuk melalui kanal Live Chat tim kepatuhan.",
        },
      ],
      createdAt: hrsAgo(18),
      updatedAt: hrsAgo(16.5),
    },
    {
      id: "sim-inc-4",
      code: "INC-2026-080",
      title: "Printer Label Pengiriman Gudang Timur Terputus dari Jaringan",
      severity: "p3_minor",
      status: "postmortem_done",
      area: "fasilitas",
      affectedSystem: "Perangkat Gudang & Logistik",
      pic: "Budi Santoso",
      reportedBy: "Pos Pengiriman B",
      occurredAt: hrsAgo(40),
      resolvedAt: hrsAgo(38.8),
      impactSummary:
        "Pencetakan label resi di jalur B terhenti selama 72 menit dan dialihkan sementara ke jalur A.",
      rca: "Pergantian router lantai gudang mengubah alokasi DHCP sehingga alamat IP printer tidak lagi cocok dengan konfigurasi server cetak.",
      correctiveAction:
        "Menetapkan reservasi DHCP statis berdasarkan MAC address printer dan menguji cetak 5 label pengiriman.",
      preventiveItems: [
        {
          id: "sim-prev-4a",
          title: "Dokumentasikan seluruh MAC address perangkat gudang pada daftar aset fasilitas",
          owner: "Budi Santoso",
          done: true,
        },
        {
          id: "sim-prev-4b",
          title: "Tambahkan langkah cek printer dalam checklist pergantian perangkat jaringan",
          owner: "Raka Pratama",
          done: true,
        },
      ],
      timeline: [
        {
          id: "sim-tl-4c",
          timestamp: hrsAgo(30),
          actor: "Budi Santoso",
          note: "Postmortem selesai dan seluruh tindakan pencegahan telah dituntaskan.",
        },
        {
          id: "sim-tl-4b",
          timestamp: hrsAgo(38.8),
          actor: "Budi Santoso",
          note: "IP statis aktif dan uji cetak jalur B berjalan normal.",
        },
        {
          id: "sim-tl-4a",
          timestamp: hrsAgo(40),
          actor: "Pos Pengiriman B",
          note: "Printer thermal tidak merespons antrean cetak setelah pemeliharaan router.",
        },
      ],
      createdAt: hrsAgo(40),
      updatedAt: hrsAgo(30),
    },
  ];
}
