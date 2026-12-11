import {
  PodcastCategory,
  PodcastEpisodeRecord,
  PodcastPlatform,
  PodcastSortBy,
  PodcastStatus,
} from "./types";

export const PODCAST_CATEGORIES: PodcastCategory[] = [
  "Strategi",
  "M&A & Finansial",
  "Teknologi",
  "Leadership",
  "Ekonomi",
  "Desain & Produk",
  "Produksi Audio",
];

export const PODCAST_STATUSES: PodcastStatus[] = [
  "Antrean",
  "Sedang Didengar",
  "Selesai",
  "Arsip",
];

export const PODCAST_PLATFORMS: PodcastPlatform[] = [
  "Spotify",
  "Apple Podcasts",
  "YouTube",
  "Pocket Casts",
  "RSS / Feed",
  "Arsip Lokal",
];

export const PODCAST_STATUS_TONE: Record<PodcastStatus, string> = {
  Antrean: "text-muted-foreground",
  "Sedang Didengar": "text-amber-700 dark:text-amber-400",
  Selesai: "text-emerald-700 dark:text-emerald-400",
  Arsip: "text-muted-foreground",
};

export function createPodcastId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatPodcastDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} mnt`;
  if (mins === 0) return `${hrs} jam`;
  return `${hrs}j ${mins}m`;
}

export function computePodcastProgress(
  listenedMinutes: number,
  durationMinutes: number,
  status: PodcastStatus
): number {
  if (status === "Selesai") return 100;
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return 0;
  const clamped = Math.max(0, Math.min(durationMinutes, listenedMinutes || 0));
  return Math.round((clamped / durationMinutes) * 100);
}

export function formatPodcastDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function sortPodcastEpisodes(
  episodes: PodcastEpisodeRecord[],
  sortBy: PodcastSortBy
): PodcastEpisodeRecord[] {
  const copy = [...episodes];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "published_desc") {
      const da = new Date(a.publishedDate).getTime();
      const db = new Date(b.publishedDate).getTime();
      const safeA = Number.isNaN(da) ? 0 : da;
      const safeB = Number.isNaN(db) ? 0 : db;
      return safeB - safeA || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "duration_asc") {
      const ta = a.durationMinutes || Number.MAX_SAFE_INTEGER;
      const tb = b.durationMinutes || Number.MAX_SAFE_INTEGER;
      return ta - tb;
    }
    if (sortBy === "progress_desc") {
      const pa = computePodcastProgress(
        a.listenedMinutes,
        a.durationMinutes,
        a.status
      );
      const pb = computePodcastProgress(
        b.listenedMinutes,
        b.durationMinutes,
        b.status
      );
      return pb - pa || a.title.localeCompare(b.title, "id");
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildEpisodeMarkdownNotes(ep: PodcastEpisodeRecord): string {
  const progress = computePodcastProgress(
    ep.listenedMinutes,
    ep.durationMinutes,
    ep.status
  );
  const lines = [
    `# ${ep.title}`,
    "",
    `- Acara: ${ep.showName}${ep.episodeNumber ? ` (${ep.episodeNumber})` : ""}`,
    `- Host / Pembicara: ${ep.host || "-"}`,
    `- Kategori: ${ep.category} · Platform: ${ep.platform}`,
    `- Status: ${ep.status} · Progres: ${progress}% (${formatPodcastDuration(ep.listenedMinutes)} / ${formatPodcastDuration(ep.durationMinutes)})`,
    `- Tanggal Rilis: ${formatPodcastDate(ep.publishedDate)}`,
    ep.tags.length > 0 ? `- Tag: ${ep.tags.join(", ")}` : null,
    ep.audioUrl ? `- Tautan Audio: ${ep.audioUrl}` : null,
    "",
    "## Ringkasan Episode",
    ep.summary || "-",
    "",
    "## Poin Kunci & Aksi",
    ep.keyTakeaways || "-",
    "",
    "## Catatan Bab (Timestamp)",
    ...(ep.chapterNotes.length > 0
      ? ep.chapterNotes.map(
          (c) =>
            `- [${c.timestamp || "00:00"}] ${c.topic ? `**${c.topic}** — ` : ""}${c.note}`
        )
      : ["- Belum ada catatan bab."]),
  ].filter((l): l is string => l !== null);

  return lines.join("\n") + "\n";
}

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/workspaceStorage)
export function createPodcastLibrarySimulationBundle(): PodcastEpisodeRecord[] {
  return [
    {
      id: "sim-pod-1",
      title: "Merancang Sistem Audio Editorial yang Konsisten untuk Seri Mingguan",
      showName: "Studio Suara Nusantara",
      host: "Dimas Pratama & Nadia Kusuma",
      episodeNumber: "Ep. 42",
      category: "Produksi Audio",
      status: "Selesai",
      platform: "Spotify",
      durationMinutes: 46,
      listenedMinutes: 46,
      publishedDate: "2026-11-18",
      isBookmarked: true,
      tags: ["mixing", "loudness", "workflow"],
      summary:
        "Bedah alur kerja produksi podcast mingguan dari persiapan skrip, kalibrasi mikrofon dinamis, hingga standar loudness -16 LUFS untuk distribusi lintas platform.",
      keyTakeaways:
        "Gunakan template EQ dan kompresor yang sama per pembicara agar waktu pascaproduksi turun hingga 40% tanpa mengorbankan dinamika vokal.",
      chapterNotes: [
        {
          id: "sim-ch-1",
          timestamp: "00:08:15",
          topic: "Penataan Ruang Rekam",
          note: "Perlakuan akustik minimal di balik posisi pembicara jauh lebih efektif daripada peredaman di belakang mikrofon.",
        },
        {
          id: "sim-ch-2",
          timestamp: "00:27:40",
          topic: "Standar Mastering",
          note: "Targetkan -16 LUFS stereo dengan true peak -1 dBTP agar konsisten di Spotify dan Apple Podcasts.",
        },
      ],
      createdAt: "2026-11-18T08:00:00.000Z",
      updatedAt: "2026-11-24T19:15:00.000Z",
    },
    {
      id: "sim-pod-2",
      title: "Disiplin Alokasi Modal di Tengah Siklus Suku Bunga Tinggi",
      showName: "Briefing Strategi Asia",
      host: "Raka Wijaya",
      episodeNumber: "Ep. 118",
      category: "M&A & Finansial",
      status: "Sedang Didengar",
      platform: "Apple Podcasts",
      durationMinutes: 58,
      listenedMinutes: 34,
      publishedDate: "2026-11-26",
      isBookmarked: true,
      tags: ["modal-kerja", "valuasi", "strategi"],
      summary:
        "Diskusi mendalam bersama analis transaksi mengenai prioritas arus kas bebas, struktur utang sehat, dan kesiapan akuisisi selektif.",
      keyTakeaways:
        "Fokus pada rasio konversi kas dan disiplin unit economics sebelum mengejar ekspansi lintas segmen.",
      chapterNotes: [
        {
          id: "sim-ch-3",
          timestamp: "00:19:10",
          topic: "Kerangka Uji Stres Kas",
          note: "Simulasikan penurunan pendapatan 20% selama dua kuartal berturut-turut untuk mengukur ketahanan likuiditas.",
        },
      ],
      createdAt: "2026-11-26T09:30:00.000Z",
      updatedAt: "2026-12-02T14:20:00.000Z",
    },
    {
      id: "sim-pod-3",
      title: "Dari Riset Lapangan ke Keputusan Produk Tanpa Bias Konfirmasi",
      showName: "Kriya Produk Digital",
      host: "Larasati Putri",
      episodeNumber: "Ep. 65",
      category: "Desain & Produk",
      status: "Antrean",
      platform: "Pocket Casts",
      durationMinutes: 41,
      listenedMinutes: 0,
      publishedDate: "2026-12-01",
      isBookmarked: false,
      tags: ["riset-pengguna", "wawancara", "produk"],
      summary:
        "Cara menyusun pertanyaan wawancara kontekstual yang menggali perilaku nyata pengguna, bukan sekadar opini hipotetis.",
      keyTakeaways:
        "Catat jeda dan workaround pengguna sebagai sinyal prioritas perbaikan alur kerja.",
      chapterNotes: [],
      createdAt: "2026-12-01T11:00:00.000Z",
      updatedAt: "2026-12-04T07:45:00.000Z",
    },
    {
      id: "sim-pod-4",
      title: "Arsitektur Tim Kecil Berdampak Tinggi di Era Otomasi",
      showName: "Teknologi & Operasi",
      host: "Hendra Gunawan",
      episodeNumber: "Ep. 91",
      category: "Teknologi",
      status: "Selesai",
      platform: "YouTube",
      durationMinutes: 52,
      listenedMinutes: 52,
      publishedDate: "2026-11-12",
      isBookmarked: false,
      tags: ["rekayasa", "tim-kecil", "otomasi"],
      summary:
        "Studi kasus bagaimana tim lintas disiplin beranggotakan 5–7 orang menjaga ritme rilis cepat dengan dokumentasi keputusan arsitektur yang ringkas.",
      keyTakeaways:
        "Pisahkan rapat sinkronisasi status dari sesi desain mendalam agar fokus kerja tetap terjaga.",
      chapterNotes: [
        {
          id: "sim-ch-4",
          timestamp: "00:31:05",
          topic: "Catatan Keputusan Arsitektur",
          note: "Satu halaman ADR cukup untuk mencegah perdebatan berulang tiga bulan kemudian.",
        },
      ],
      createdAt: "2026-11-12T10:00:00.000Z",
      updatedAt: "2026-11-15T20:10:00.000Z",
    },
    {
      id: "sim-pod-5",
      title: "Navigasi Transformasi Organisasi dan Komunikasi Perubahan",
      showName: "Kepemimpinan Praktis",
      host: "Siti Rahma",
      episodeNumber: "Ep. 29",
      category: "Leadership",
      status: "Arsip",
      platform: "Arsip Lokal",
      durationMinutes: 39,
      listenedMinutes: 39,
      publishedDate: "2026-09-08",
      isBookmarked: false,
      tags: ["perubahan", "komunikasi", "budaya"],
      summary:
        "Rekaman arsip sesi diskusi mengenai kejelasan peran, ritme umpan balik, dan transparansi target saat transisi struktur tim.",
      keyTakeaways:
        "Komunikasikan alasan perubahan secara konkret sebelum membagikan daftar tugas baru.",
      chapterNotes: [],
      createdAt: "2026-09-08T08:30:00.000Z",
      updatedAt: "2026-10-10T16:00:00.000Z",
    },
  ];
}
