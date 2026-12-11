import {
  CollaborationItem,
  CollaborationKind,
  CollaborationPriority,
  CollaborationStage,
  GenericComment,
} from "./types";

export interface StageDefinition {
  stage: CollaborationStage;
  label: string;
  description: string;
  dotClass: string;
  textClass: string;
}

export const COLLABORATION_STAGES: StageDefinition[] = [
  {
    stage: "submitted",
    label: "Diajukan",
    description: "Permintaan atau usulan kolaborasi baru",
    dotClass: "bg-zinc-400 dark:bg-zinc-500",
    textClass: "text-zinc-700 dark:text-zinc-300",
  },
  {
    stage: "in_review",
    label: "Ditinjau",
    description: "Diskusi ruang lingkup & klarifikasi pihak terkait",
    dotClass: "bg-amber-500",
    textClass: "text-amber-700 dark:text-amber-400",
  },
  {
    stage: "in_progress",
    label: "Berjalan",
    description: "Koordinasi & eksekusi aktif lintas tim",
    dotClass: "bg-sky-500",
    textClass: "text-sky-700 dark:text-sky-400",
  },
  {
    stage: "completed",
    label: "Selesai",
    description: "Kolaborasi tuntas & diserahterimakan",
    dotClass: "bg-emerald-500",
    textClass: "text-emerald-700 dark:text-emerald-400",
  },
];

export const STAGE_MAP: Record<CollaborationStage, StageDefinition> =
  COLLABORATION_STAGES.reduce((acc, s) => {
    acc[s.stage] = s;
    return acc;
  }, {} as Record<CollaborationStage, StageDefinition>);

export const STAGE_ORDER: CollaborationStage[] = COLLABORATION_STAGES.map(
  (s) => s.stage
);

export const PRIORITY_META: Record<
  CollaborationPriority,
  { label: string; rank: number; textClass: string }
> = {
  urgent: {
    label: "Mendesak",
    rank: 4,
    textClass: "text-rose-600 dark:text-rose-400",
  },
  high: {
    label: "Tinggi",
    rank: 3,
    textClass: "text-amber-600 dark:text-amber-400",
  },
  medium: {
    label: "Sedang",
    rank: 2,
    textClass: "text-sky-600 dark:text-sky-400",
  },
  low: {
    label: "Rendah",
    rank: 1,
    textClass: "text-muted-foreground",
  },
};

export const KIND_META: Record<CollaborationKind, { label: string }> = {
  cross_team: { label: "Koordinasi Lintas Tim" },
  review_approval: { label: "Review & Persetujuan" },
  handover: { label: "Serah Terima" },
  community: { label: "Inisiatif Komunitas" },
};

export const DEFAULT_TEAMS_CATALOG = [
  "Tim Produk & Desain",
  "Tim Operasional",
  "Legal & Kepatuhan",
  "Komunitas & Kemitraan",
];

export interface CollaborationSimulationBundle {
  items: CollaborationItem[];
  comments: GenericComment[];
}

export function formatTargetDate(dateStr?: string): string {
  if (!dateStr) return "Tanpa target";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return "-";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getAdjacentStages(stage: CollaborationStage): {
  prev: CollaborationStage | null;
  next: CollaborationStage | null;
} {
  const idx = STAGE_ORDER.indexOf(stage);
  return {
    prev: idx > 0 ? STAGE_ORDER[idx - 1] : null,
    next: idx < STAGE_ORDER.length - 1 ? STAGE_ORDER[idx + 1] : null,
  };
}

/**
 * Ephemeral in-memory simulation data for RuangModul Studio visual review.
 * Strictly NEVER persisted to localStorage (compliant with AGENTS.md).
 */
export function createCollaborationSimulationBundle(): CollaborationSimulationBundle {
  const dayIso = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString();
  };

  const dayYmd = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const items: CollaborationItem[] = [
    {
      id: "sim-col-1",
      title: "Penyelarasan alur onboarding mitra daerah",
      summary:
        "Menyatukan dokumen verifikasi mitra antara Tim Operasional dan Legal agar durasi aktivasi turun dari 5 hari menjadi 2 hari.",
      stage: "submitted",
      priority: "high",
      kind: "cross_team",
      teamName: "Tim Operasional",
      requesterName: "Budi Santoso",
      ownerName: "Dina Larasati",
      collaborators: ["Budi Santoso", "Dina Larasati", "Raka Pratama"],
      targetDate: dayYmd(6),
      checklist: [
        { id: "cc-1", label: "Kumpulkan daftar formulir verifikasi saat ini", done: true },
        { id: "cc-2", label: "Sepakati dokumen minimal yang wajib diunggah", done: false },
      ],
      createdAt: dayIso(-2),
      updatedAt: dayIso(-1),
    },
    {
      id: "sim-col-2",
      title: "Usulan agenda forum komunitas pengguna Q2",
      summary:
        "Menyusun topik sesi berbagi praktik terbaik dan mengundang 3 perwakilan komunitas sebagai narasumber.",
      stage: "submitted",
      priority: "medium",
      kind: "community",
      teamName: "Komunitas & Kemitraan",
      requesterName: "Nadia Kusuma",
      ownerName: "Nadia Kusuma",
      collaborators: ["Nadia Kusuma", "Siti Rahma"],
      targetDate: dayYmd(10),
      checklist: [
        { id: "cc-3", label: "Daftar 5 kandidat narasumber komunitas", done: false },
      ],
      createdAt: dayIso(-1),
      updatedAt: dayIso(-1),
    },
    {
      id: "sim-col-3",
      title: "Review klausul berbagi data klien pada kontrak baru",
      summary:
        "Menunggu persetujuan pasal kerahasiaan dan retensi data sebelum template kontrak dipakai oleh tim akun.",
      stage: "in_review",
      priority: "urgent",
      kind: "review_approval",
      teamName: "Legal & Kepatuhan",
      requesterName: "Raka Pratama",
      ownerName: "Hendra Wijaya",
      collaborators: ["Raka Pratama", "Hendra Wijaya", "Nadia Kusuma"],
      targetDate: dayYmd(2),
      checklist: [
        { id: "cc-4", label: "Kirim draf revisi pasal 4 & 9", done: true },
        { id: "cc-5", label: "Validasi penasihat hukum eksternal", done: false },
      ],
      createdAt: dayIso(-4),
      updatedAt: dayIso(0),
    },
    {
      id: "sim-col-4",
      title: "Peninjauan standar serah terima desain ke engineering",
      summary:
        "Menyamakan format spesifikasi komponen, kondisi kosong, dan validasi error agar tidak ada revisi berulang saat implementasi.",
      stage: "in_review",
      priority: "high",
      kind: "handover",
      teamName: "Tim Produk & Desain",
      requesterName: "Dina Larasati",
      ownerName: "Fajar Nugroho",
      collaborators: ["Dina Larasati", "Fajar Nugroho"],
      targetDate: dayYmd(4),
      checklist: [
        { id: "cc-6", label: "Tinjau daftar periksa komponen responsif", done: true },
        { id: "cc-7", label: "Uji coba pada 1 modul pilot", done: false },
      ],
      createdAt: dayIso(-5),
      updatedAt: dayIso(-1),
    },
    {
      id: "sim-col-5",
      title: "Koordinasi rilis pusat bantuan terpadu lintas divisi",
      summary:
        "Menggabungkan panduan operasional, FAQ tagihan, dan kontak eskalasi ke dalam satu alur rujukan bersama.",
      stage: "in_progress",
      priority: "high",
      kind: "cross_team",
      teamName: "Tim Produk & Desain",
      requesterName: "Fajar Nugroho",
      ownerName: "Dina Larasati",
      collaborators: ["Fajar Nugroho", "Dina Larasati", "Budi Santoso"],
      targetDate: dayYmd(3),
      checklist: [
        { id: "cc-8", label: "Finalisasi 12 artikel panduan inti", done: true },
        { id: "cc-9", label: "Verifikasi tautan eskalasi dukungan", done: true },
        { id: "cc-10", label: "Publikasi pengumuman internal", done: false },
      ],
      createdAt: dayIso(-7),
      updatedAt: dayIso(0),
    },
    {
      id: "sim-col-6",
      title: "Serah terima daftar kontak mitra strategis ke tim akun",
      summary:
        "Memindahkan catatan histori komunikasi dan jadwal tindak lanjut 18 mitra aktif pasca transisi PIC.",
      stage: "in_progress",
      priority: "medium",
      kind: "handover",
      teamName: "Komunitas & Kemitraan",
      requesterName: "Siti Rahma",
      ownerName: "Nadia Kusuma",
      collaborators: ["Siti Rahma", "Nadia Kusuma"],
      targetDate: dayYmd(5),
      checklist: [
        { id: "cc-11", label: "Rekap status 18 mitra aktif", done: true },
        { id: "cc-12", label: "Sesi perkenalan PIC baru dengan 5 mitra utama", done: false },
      ],
      createdAt: dayIso(-6),
      updatedAt: dayIso(-1),
    },
    {
      id: "sim-col-7",
      title: "Persetujuan SOP eskalasi insiden operasional 24 jam",
      summary:
        "Matriks penanggung jawab piket dan alur komunikasi darurat telah disepakati seluruh kepala unit.",
      stage: "completed",
      priority: "urgent",
      kind: "review_approval",
      teamName: "Tim Operasional",
      requesterName: "Budi Santoso",
      ownerName: "Budi Santoso",
      collaborators: ["Budi Santoso", "Raka Pratama", "Hendra Wijaya"],
      targetDate: dayYmd(-2),
      checklist: [
        { id: "cc-13", label: "Simulasi eskalasi singkat 15 menit", done: true },
        { id: "cc-14", label: "Distribusi dokumen SOP final", done: true },
      ],
      createdAt: dayIso(-12),
      updatedAt: dayIso(-2),
    },
    {
      id: "sim-col-8",
      title: "Sinkronisasi kalender kegiatan komunitas bulanan",
      summary:
        "Jadwal rutin diskusi bulanan dan PIC fasilitator telah ditetapkan dan dibagikan ke seluruh kanal.",
      stage: "completed",
      priority: "low",
      kind: "community",
      teamName: "Komunitas & Kemitraan",
      requesterName: "Nadia Kusuma",
      ownerName: "Siti Rahma",
      collaborators: ["Nadia Kusuma", "Siti Rahma"],
      targetDate: dayYmd(-4),
      checklist: [
        { id: "cc-15", label: "Konfirmasi jadwal 3 bulan ke depan", done: true },
      ],
      createdAt: dayIso(-14),
      updatedAt: dayIso(-4),
    },
  ];

  const comments: GenericComment[] = [
    {
      id: "sim-cm-1",
      entityType: "collaboration",
      entityId: "sim-col-3",
      entityTitle: "Review klausul berbagi data klien pada kontrak baru",
      authorId: "u-hendra",
      authorName: "Hendra Wijaya",
      content:
        "Pasal 4 sudah aman. Mohon konfirmasi batas retensi 24 bulan di pasal 9.3 sebelum saya berikan persetujuan akhir.",
      mentions: ["Raka Pratama"],
      createdAt: dayIso(0),
    },
    {
      id: "sim-cm-2",
      entityType: "collaboration",
      entityId: "sim-col-5",
      entityTitle: "Koordinasi rilis pusat bantuan terpadu lintas divisi",
      authorId: "u-dina",
      authorName: "Dina Larasati",
      content:
        "Seluruh panduan inti sudah direview. Tinggal penjadwalan pengumuman bersama tim Operasional besok pagi.",
      mentions: [],
      createdAt: dayIso(-1),
    },
  ];

  return { items, comments };
}
