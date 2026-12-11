import {
  RefreshCw,
  ScrollText,
  Ticket,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";

export interface StandaloneRecord {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  status: "active" | "pending" | "completed" | "urgent" | "archived";
  date?: string;
  priority?: "low" | "medium" | "high";
  meta?: Record<string, string | number>;
  notes?: string;
}

export interface StandaloneAppConfig {
  id: string;
  title: string;
  subtitle: string;
  section: "productivity" | "personal" | "people";
  categoryGroup: string;
  subCategoryTitle: string;
  icon: LucideIcon;
  badge: string;
  colorScheme: string;
  tabs: { id: string; label: string }[];
  fieldLabels: {
    title: string;
    subtitle?: string;
    category?: string;
    date?: string;
    extraMeta?: {
      key: string;
      label: string;
      placeholder: string;
      type?: "text" | "number" | "select";
      options?: string[];
    }[];
  };
  initialRecords: StandaloneRecord[];
}

export const STANDALONE_APPS: Record<string, StandaloneAppConfig> = {
  retro: {
    id: "retro",
    title: "Review & Retrospective",
    subtitle: "Evaluasi mingguan/bulanan, kalibrasi sasaran kerja, dan pencatatan lessons learned.",
    section: "productivity",
    categoryGroup: "Personal Productivity",
    subCategoryTitle: "Goals and Habits",
    icon: RefreshCw,
    badge: "Retrospective",
    colorScheme: "from-emerald-600 to-teal-600",
    tabs: [
      { id: "all", label: "Semua Review" },
      { id: "active", label: "Bulan Ini" },
      { id: "completed", label: "Terarsip" },
    ],
    fieldLabels: {
      title: "Judul Sesi Review",
      subtitle: "Periode (contoh: Minggu ke-3 September 2026)",
      category: "Fokus Area (Karier / Kesehatan / Bisnis)",
      date: "Tanggal Sesi",
      extraMeta: [
        { key: "score", label: "Skor Kepuasan (1-10)", placeholder: "8", type: "number" },
        { key: "actionItem", label: "Tindakan Korektif Kunci", placeholder: "Kurangi rapat tanpa agenda" },
      ],
    },
    initialRecords: [],
  },
  "ticket-desk": {
    id: "ticket-desk",
    title: "Ticket Desk",
    subtitle: "Pusat pelaporan insiden teknis, tiket kendala operasional, dan pemantauan SLA solusi.",
    section: "productivity",
    categoryGroup: "Personal Productivity",
    subCategoryTitle: "Execution",
    icon: Ticket,
    badge: "Issue & Support",
    colorScheme: "from-rose-600 to-amber-600",
    tabs: [
      { id: "all", label: "Semua Tiket" },
      { id: "active", label: "Dalam Penanganan" },
      { id: "completed", label: "Selesai (Resolved)" },
    ],
    fieldLabels: {
      title: "Judul Kendala / Tiket Masalah",
      subtitle: "Sistem / Komponen Terdampak",
      category: "Kategori (Bug / Akses / Integrasi / Fasilitas)",
      date: "Tanggal Lapor",
      extraMeta: [
        { key: "sla", label: "Target SLA (Jam)", placeholder: "4", type: "number" },
        { key: "assignee", label: "PIC Penanganan", placeholder: "IT Support Lead" },
      ],
    },
    initialRecords: [],
  },
  "incident-log": {
    id: "incident-log",
    title: "Incident Log",
    subtitle: "Pencatatan insiden operasional, analisis akar masalah (RCA), eskalasi tim, dan mitigasi dampak.",
    section: "productivity",
    categoryGroup: "Personal Productivity",
    subCategoryTitle: "Workplace",
    icon: AlertTriangle,
    badge: "Insiden & Mitigasi",
    colorScheme: "from-amber-600 to-red-600",
    tabs: [
      { id: "all", label: "Semua Insiden" },
      { id: "active", label: "Sedang Ditangani" },
      { id: "completed", label: "Terselesaikan" },
    ],
    fieldLabels: {
      title: "Nama / Ringkasan Insiden",
      subtitle: "Area Terdampak (Operasional / Teknis / Fasilitas)",
      category: "Tingkat Keparahan (P1-Critical / P2-Major / P3-Minor)",
      date: "Waktu Kejadian",
      extraMeta: [
        { key: "rca", label: "Akar Masalah (RCA)", placeholder: "Kegagalan sinkronisasi modul database" },
        { key: "actionTaken", label: "Tindakan Korektif", placeholder: "Rollback ke versi stabil dan perbaikan hotfix" },
        { key: "pic", label: "Penanggung Jawab Penanganan", placeholder: "Lead Engineer / Ops Manager" },
      ],
    },
    initialRecords: [],
  },
  minutes: {
    id: "minutes",
    title: "Risalah Rapat (Minutes)",
    subtitle: "Format notula rapat formal manajemen dengan penomoran resmi, daftar hadir, dan action items.",
    section: "productivity",
    categoryGroup: "Business Operations",
    subCategoryTitle: "Administration and Governance",
    icon: ScrollText,
    badge: "Notula Rapat",
    colorScheme: "from-indigo-600 to-blue-700",
    tabs: [
      { id: "all", label: "Semua Notula" },
      { id: "active", label: "Butuh Tindak Lanjut" },
      { id: "completed", label: "Tuntas Disetujui" },
    ],
    fieldLabels: {
      title: "Topik Rapat & Penomoran",
      subtitle: "Pemimpin Rapat & Notulis",
      category: "Lingkup Rapat (Manajemen / Klien / Internal)",
      date: "Waktu Pelaksanaan",
      extraMeta: [
        { key: "actionItems", label: "Tugas Tindak Lanjut (Action Items)", placeholder: "Kirim revisi anggaran maks Kamis" },
        { key: "attendees", label: "Jumlah Peserta Hadir", placeholder: "7 Orang", type: "text" },
      ],
    },
    initialRecords: [],
  },
  "meeting-resolutions": {
    id: "meeting-resolutions",
    title: "Meeting Resolutions",
    subtitle: "Arsip notula musyawarah warga RT/RW, berita acara keputusan rapat tahunan, dan tindak lanjut penanggung jawab.",
    section: "people",
    categoryGroup: "Komunitas Warga",
    subCategoryTitle: "Notula & Hasil",
    icon: ScrollText,
    badge: "Notula Rapat",
    colorScheme: "from-slate-700 to-zinc-800",
    tabs: [
      { id: "all", label: "Semua Notula Rapat" },
      { id: "active", label: "Keputusan Berjalan" },
      { id: "completed", label: "Selesai Dijalankan" },
    ],
    fieldLabels: {
      title: "Judul Musyawarah / Rapat",
      subtitle: "Poin Kesepakatan Utama",
      category: "Sifat Keputusan (Keamanan / Iuran / Tata Tertib)",
      date: "Tanggal Rapat Diselenggarakan",
    },
    initialRecords: [],
  },
};

export function getStandaloneApp(id: string): StandaloneAppConfig | undefined {
  return STANDALONE_APPS[id];
}

export function getAllStandaloneAppKeys(): string[] {
  return Object.keys(STANDALONE_APPS);
}

export function getAllStandaloneApps(): StandaloneAppConfig[] {
  return Object.values(STANDALONE_APPS);
}
