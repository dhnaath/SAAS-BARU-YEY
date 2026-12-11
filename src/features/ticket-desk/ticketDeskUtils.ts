import {
  TicketCategory,
  TicketChannel,
  TicketItem,
  TicketPriority,
  TicketStatus,
} from "./types";

export type TicketDataMode = "local" | "simulation";
export type TicketQueueFilter =
  | "all"
  | "unassigned"
  | "active"
  | "sla_breached"
  | "resolved";
export type TicketChannelFilter = "all" | TicketChannel;

export const TICKET_CHANNEL_META: Record<
  TicketChannel,
  { label: string; shortLabel: string }
> = {
  email: { label: "Email", shortLabel: "Email" },
  portal: { label: "Portal Layanan", shortLabel: "Portal" },
  chat: { label: "Live Chat", shortLabel: "Chat" },
  phone: { label: "Telepon / Hotline", shortLabel: "Telepon" },
  system: { label: "Monitoring / API", shortLabel: "Sistem" },
};

export const TICKET_PRIORITY_META: Record<
  TicketPriority,
  { label: string; dotClass: string; textClass: string; defaultSlaHours: number }
> = {
  critical: {
    label: "Kritis",
    dotClass: "bg-rose-500",
    textClass: "text-rose-700 dark:text-rose-300",
    defaultSlaHours: 2,
  },
  high: {
    label: "Tinggi",
    dotClass: "bg-orange-500",
    textClass: "text-orange-700 dark:text-orange-300",
    defaultSlaHours: 4,
  },
  medium: {
    label: "Sedang",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    defaultSlaHours: 8,
  },
  low: {
    label: "Rendah",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-slate-600 dark:text-slate-300",
    defaultSlaHours: 24,
  },
};

export const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; dotClass: string; textClass: string; isDone: boolean }
> = {
  open: {
    label: "Baru",
    dotClass: "bg-blue-500",
    textClass: "text-blue-700 dark:text-blue-300",
    isDone: false,
  },
  in_progress: {
    label: "Dalam Penanganan",
    dotClass: "bg-violet-500",
    textClass: "text-violet-700 dark:text-violet-300",
    isDone: false,
  },
  waiting_requester: {
    label: "Menunggu Pelapor",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-300",
    isDone: false,
  },
  resolved: {
    label: "Selesai",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-300",
    isDone: true,
  },
  closed: {
    label: "Ditutup",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    textClass: "text-muted-foreground",
    isDone: true,
  },
};

export const TICKET_CATEGORY_LABEL: Record<TicketCategory, string> = {
  bug: "Bug Aplikasi",
  access: "Akses & Peran",
  integration: "Integrasi / API",
  facility: "Fasilitas & Perangkat",
  security: "Keamanan",
  other: "Lainnya",
};

export const CANNED_REPLY_MACROS: { id: string; label: string; body: string }[] = [
  {
    id: "macro-ack",
    label: "Konfirmasi Diterima",
    body: "Terima kasih atas laporannya. Tiket ini sudah kami terima dan sedang dalam proses investigasi oleh tim kami. Kami akan memperbarui status segera setelah akar masalah ditemukan.",
  },
  {
    id: "macro-logs",
    label: "Minta Bukti / Log",
    body: "Mohon bantuannya untuk melampirkan tangkapan layar pesan error atau waktu kejadian spesifik agar tim teknis dapat mempercepat penelusuran.",
  },
  {
    id: "macro-resolved",
    label: "Perbaikan Diterapkan",
    body: "Perbaikan telah kami terapkan dan hasil verifikasi internal berjalan normal. Mohon konfirmasi dari sisi Anda apakah kendala sudah teratasi sepenuhnya.",
  },
];

export const SUGGESTED_AGENTS = [
  "Nadia Kartika",
  "Raka Pratama",
  "Fajar Nugroho",
  "Aulia Rahma",
  "Bima Mahendra",
];

export interface TicketSlaState {
  elapsedHours: number;
  remainingHours: number;
  percentUsed: number;
  state: "met" | "ok" | "warning" | "breached";
  label: string;
}

export function evaluateTicketSla(
  ticket: TicketItem,
  nowMs = Date.now()
): TicketSlaState {
  const startMs = new Date(ticket.createdAt).getTime();
  const endMs =
    ticket.resolvedAt && (ticket.status === "resolved" || ticket.status === "closed")
      ? new Date(ticket.resolvedAt).getTime()
      : nowMs;

  const elapsedHours = Math.max(0, (endMs - startMs) / (1000 * 60 * 60));
  const slaHours = Math.max(1, ticket.slaHours);
  const remainingHours = slaHours - elapsedHours;
  const percentUsed = Math.min(100, Math.round((elapsedHours / slaHours) * 100));

  if (ticket.status === "resolved" || ticket.status === "closed") {
    return {
      elapsedHours,
      remainingHours,
      percentUsed,
      state: elapsedHours <= slaHours ? "met" : "breached",
      label:
        elapsedHours <= slaHours
          ? `SLA Terpenuhi (${formatHoursShort(elapsedHours)})`
          : `Selesai lewat SLA (+${formatHoursShort(elapsedHours - slaHours)})`,
    };
  }

  if (remainingHours < 0) {
    return {
      elapsedHours,
      remainingHours,
      percentUsed: 100,
      state: "breached",
      label: `Lewat SLA +${formatHoursShort(Math.abs(remainingHours))}`,
    };
  }

  if (percentUsed >= 75) {
    return {
      elapsedHours,
      remainingHours,
      percentUsed,
      state: "warning",
      label: `Sisa ${formatHoursShort(remainingHours)}`,
    };
  }

  return {
    elapsedHours,
    remainingHours,
    percentUsed,
    state: "ok",
    label: `Sisa ${formatHoursShort(remainingHours)}`,
  };
}

export function formatHoursShort(hours: number): string {
  if (hours < 1) {
    return `${Math.max(1, Math.round(hours * 60))}m`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 && h < 12 ? `${h}j ${m}m` : `${h}j`;
}

export function formatTimeAgo(iso: string, nowMs = Date.now()): string {
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return iso;
  const diffMin = Math.max(0, Math.round((nowMs - ms) / 60_000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

export function formatFullTimestamp(iso: string): string {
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

export interface TicketQueueCounts {
  all: number;
  unassigned: number;
  active: number;
  sla_breached: number;
  resolved: number;
}

export function computeQueueCounts(tickets: TicketItem[]): TicketQueueCounts {
  let unassigned = 0;
  let active = 0;
  let slaBreached = 0;
  let resolved = 0;

  for (const t of tickets) {
    const isDone = TICKET_STATUS_META[t.status].isDone;
    if (isDone) {
      resolved++;
    } else {
      active++;
      if (!t.assigneeName) unassigned++;
      if (evaluateTicketSla(t).state === "breached") slaBreached++;
    }
  }

  return {
    all: tickets.length,
    unassigned,
    active,
    sla_breached: slaBreached,
    resolved,
  };
}

export function filterTicketQueue(
  tickets: TicketItem[],
  queueFilter: TicketQueueFilter,
  channelFilter: TicketChannelFilter,
  searchQuery: string
): TicketItem[] {
  const q = searchQuery.trim().toLowerCase();

  return tickets
    .filter((t) => {
      const isDone = TICKET_STATUS_META[t.status].isDone;
      if (queueFilter === "unassigned" && (isDone || t.assigneeName !== null)) {
        return false;
      }
      if (queueFilter === "active" && isDone) return false;
      if (queueFilter === "resolved" && !isDone) return false;
      if (queueFilter === "sla_breached") {
        if (isDone || evaluateTicketSla(t).state !== "breached") return false;
      }

      if (channelFilter !== "all" && t.channel !== channelFilter) return false;

      if (q) {
        const msgText = t.messages.map((m) => m.body).join(" ");
        const hay = `${t.code} ${t.subject} ${t.requesterName} ${t.requesterOrg ?? ""} ${
          t.assigneeName ?? "belum ditugaskan"
        } ${t.affectedSystem} ${msgText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Ephemeral in-memory multi-channel simulation tickets for UI preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createTicketSimulationBundle(): TicketItem[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();
  const hrsAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  return [
    {
      id: "sim-tkt-1",
      code: "TKT-2041",
      subject: "Gagal autentikasi SSO setelah rotasi sertifikat IdP",
      channel: "email",
      priority: "critical",
      status: "open",
      category: "access",
      affectedSystem: "Portal Klien Enterprise (SSO / SAML)",
      requesterName: "Hendra Wijaya",
      requesterOrg: "Divisi Operasional Regional",
      requesterContact: "hendra.wijaya@mitra.example",
      assigneeName: null, // Belum Ditugaskan (ideal for T19 user flow!)
      slaHours: 2,
      createdAt: minsAgo(145), // > 2h -> SLA Breached!
      updatedAt: minsAgo(25),
      messages: [
        {
          id: "sim-m-1a",
          kind: "inbound",
          authorName: "Hendra Wijaya",
          authorRole: "Divisi Operasional Regional",
          body: "Halo tim dukungan, sejak pukul 08.15 WIB seluruh operator cabang tidak dapat masuk ke Portal Klien menggunakan SSO perusahaan. Muncul pesan error SAML_SIGNATURE_INVALID setelah pembaruan sertifikat semalam.",
          createdAt: minsAgo(145),
        },
        {
          id: "sim-m-1b",
          kind: "inbound",
          authorName: "Hendra Wijaya",
          authorRole: "Divisi Operasional Regional",
          body: "Sebagai informasi tambahan, akun cadangan non-SSO masih bisa masuk normal. Mohon diprioritaskan karena shift pagi membutuhkan akses persetujuan.",
          createdAt: minsAgo(25),
        },
      ],
    },
    {
      id: "sim-tkt-2",
      code: "TKT-2042",
      subject: "Webhook sinkronisasi invoice mengembalikan status 502",
      channel: "system",
      priority: "high",
      status: "open",
      category: "integration",
      affectedSystem: "Gateway Integrasi Keuangan v2",
      requesterName: "Alerting Gateway",
      requesterOrg: "Monitoring Produksi",
      requesterContact: "alerts@ruangmodul.example",
      assigneeName: null, // Belum Ditugaskan
      slaHours: 4,
      createdAt: minsAgo(52),
      updatedAt: minsAgo(52),
      messages: [
        {
          id: "sim-m-2a",
          kind: "inbound",
          authorName: "Alerting Gateway",
          authorRole: "Monitoring Otomatis",
          body: "Terdeteksi 18 kegagalan pengiriman webhook berturut-turut ke endpoint /api/v2/billing/sync dengan kode HTTP 502 Bad Gateway dalam 15 menit terakhir. Antrean retry otomatis masih menahan 42 payload.",
          createdAt: minsAgo(52),
        },
      ],
    },
    {
      id: "sim-tkt-3",
      code: "TKT-2039",
      subject: "Permintaan tambah peran Approver untuk manajer cabang baru",
      channel: "portal",
      priority: "medium",
      status: "in_progress",
      category: "access",
      affectedSystem: "Manajemen Peran & Persetujuan",
      requesterName: "Sinta Lestari",
      requesterOrg: "Operasional Cabang Bandung",
      requesterContact: "sinta@ruangmodul.example",
      assigneeName: "Nadia Kartika",
      slaHours: 8,
      createdAt: hrsAgo(3.5),
      updatedAt: minsAgo(40),
      messages: [
        {
          id: "sim-m-3a",
          kind: "inbound",
          authorName: "Sinta Lestari",
          authorRole: "Operasional Cabang Bandung",
          body: "Mohon bantuannya untuk menambahkan hak akses Approver Deliverable pada akun Dimas Prasetyo (dimas.p@ruangmodul.example) mulai hari ini.",
          createdAt: hrsAgo(3.5),
        },
        {
          id: "sim-m-3b",
          kind: "system",
          authorName: "Nadia Kartika",
          body: "Tiket ditugaskan ke Nadia Kartika · status diubah ke Dalam Penanganan.",
          createdAt: hrsAgo(2.8),
        },
        {
          id: "sim-m-3c",
          kind: "internal_note",
          authorName: "Nadia Kartika",
          authorRole: "Catatan Internal",
          body: "Sudah diverifikasi terhadap daftar SK penempatan Q4. Menunggu sinkronisasi grup direktori selesai.",
          createdAt: hrsAgo(1.5),
        },
        {
          id: "sim-m-3d",
          kind: "reply",
          authorName: "Nadia Kartika",
          authorRole: "Petugas Layanan",
          body: "Halo Bu Sinta, permohonan sudah kami verifikasi dan sedang dalam proses aktivasi peran di sistem IAM. Estimasi aktif dalam 30 menit ke depan.",
          createdAt: minsAgo(40),
        },
      ],
    },
    {
      id: "sim-tkt-4",
      code: "TKT-2037",
      subject: "Ekspor laporan PDF terpotong pada tabel kolom lebar",
      channel: "chat",
      priority: "low",
      status: "waiting_requester",
      category: "bug",
      affectedSystem: "Modul Pelaporan & Ekspor",
      requesterName: "Dewi Anggraini",
      requesterOrg: "Tim Kepatuhan",
      requesterContact: "Live Chat #882",
      assigneeName: "Fajar Nugroho",
      slaHours: 24,
      createdAt: hrsAgo(9),
      updatedAt: hrsAgo(2),
      messages: [
        {
          id: "sim-m-4a",
          kind: "inbound",
          authorName: "Dewi Anggraini",
          authorRole: "Tim Kepatuhan",
          body: "Ketika mencetak laporan audit bulanan dalam orientasi portrait, kolom terakhir terpotong sebagian.",
          createdAt: hrsAgo(9),
        },
        {
          id: "sim-m-4b",
          kind: "reply",
          authorName: "Fajar Nugroho",
          authorRole: "Petugas Layanan",
          body: "Halo Bu Dewi, apakah kendala masih terjadi jika opsi orientasi diubah ke Landscape? Mohon info versi browser yang digunakan.",
          createdAt: hrsAgo(2),
        },
      ],
    },
    {
      id: "sim-tkt-5",
      code: "TKT-2034",
      subject: "Konfigurasi ulang printer label gudang area timur",
      channel: "phone",
      priority: "medium",
      status: "resolved",
      category: "facility",
      affectedSystem: "Perangkat Gudang & Logistik",
      requesterName: "Budi Santoso",
      requesterOrg: "Gudang Timur",
      requesterContact: "Ext. 412",
      assigneeName: "Raka Pratama",
      slaHours: 8,
      createdAt: hrsAgo(14),
      updatedAt: hrsAgo(10),
      resolvedAt: hrsAgo(10),
      messages: [
        {
          id: "sim-m-5a",
          kind: "inbound",
          authorName: "Budi Santoso",
          authorRole: "Gudang Timur",
          body: "Printer label thermal di jalur pengiriman B tidak merespons antrean cetak setelah pergantian router jaringan.",
          createdAt: hrsAgo(14),
        },
        {
          id: "sim-m-5b",
          kind: "reply",
          authorName: "Raka Pratama",
          authorRole: "Petugas Layanan",
          body: "IP statis printer sudah diperbarui dan uji cetak 5 label pengiriman berjalan lancar. Tiket kami tandai selesai.",
          createdAt: hrsAgo(10),
        },
      ],
    },
  ];
}
