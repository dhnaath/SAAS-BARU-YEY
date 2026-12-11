import {
  MusicCollection,
  MusicEnergy,
  MusicLicense,
  MusicSortBy,
  MusicStatus,
  MusicTrackRecord,
} from "./types";

export const MUSIC_COLLECTIONS: MusicCollection[] = [
  "Deep Work",
  "Lo-Fi Beats",
  "Klasik & Piano",
  "Synthwave Sprint",
  "Nature Ambient",
  "Skor & Sinematik",
  "Lisensi Produksi",
];

export const MUSIC_ENERGIES: MusicEnergy[] = ["Low", "Medium", "High"];

export const MUSIC_ENERGY_LABEL: Record<MusicEnergy, string> = {
  Low: "Tenang",
  Medium: "Sedang",
  High: "Tinggi",
};

export const MUSIC_STATUSES: MusicStatus[] = [
  "Rotasi Utama",
  "Aktif",
  "Referensi",
  "Arsip",
];

export const MUSIC_LICENSES: MusicLicense[] = [
  "Pribadi / Streaming",
  "Bebas Royalti",
  "Lisensi Komersial",
  "Karya Sendiri",
];

export const MUSIC_STATUS_TONE: Record<MusicStatus, string> = {
  "Rotasi Utama": "text-emerald-700 dark:text-emerald-400",
  Aktif: "text-foreground",
  Referensi: "text-amber-700 dark:text-amber-400",
  Arsip: "text-muted-foreground",
};

export function createMusicId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function parseDurationToSeconds(raw: string): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;
  if (cleaned.includes(":")) {
    const parts = cleaned.split(":").map((p) => Number(p));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }
  const num = Number(cleaned);
  if (Number.isNaN(num) || num <= 0) return 0;
  return Math.round(num);
}

export function formatTrackDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${mins}:${pad(secs)}`;
}

export function formatTotalMusicDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "—";
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 1) return `${Math.round(totalSeconds)} dtk`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins} mnt`;
  if (mins === 0) return `${hrs} jam`;
  return `${hrs}j ${mins}m`;
}

export function formatMusicDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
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

export function sortMusicTracks(
  tracks: MusicTrackRecord[],
  sortBy: MusicSortBy
): MusicTrackRecord[] {
  const copy = [...tracks];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "bpm_asc") {
      const ba = a.bpm ?? Number.MAX_SAFE_INTEGER;
      const bb = b.bpm ?? Number.MAX_SAFE_INTEGER;
      return ba - bb || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "bpm_desc") {
      const ba = a.bpm ?? -1;
      const bb = b.bpm ?? -1;
      return bb - ba || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "duration_asc") {
      const da = a.durationSeconds || Number.MAX_SAFE_INTEGER;
      const db = b.durationSeconds || Number.MAX_SAFE_INTEGER;
      return da - db;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildTrackMarkdownNotes(track: MusicTrackRecord): string {
  const lines = [
    `# ${track.title} — ${track.artist}`,
    "",
    `- Album / Koleksi: ${track.album || "-"} · ${track.collection}`,
    `- Status: ${track.status} · Energi: ${MUSIC_ENERGY_LABEL[track.energy]} (${track.energy})`,
    `- Tempo & Nada: ${track.bpm ? `${track.bpm} BPM` : "—"}${track.musicalKey ? ` · ${track.musicalKey}` : ""}`,
    `- Durasi: ${formatTrackDuration(track.durationSeconds)}`,
    `- Lisensi: ${track.license}`,
    track.tags.length > 0 ? `- Tag: ${track.tags.join(", ")}` : null,
    track.audioUrl ? `- Tautan Audio: ${track.audioUrl}` : null,
    "",
    "## Catatan Produksi & Suasana",
    track.productionNotes || "-",
    "",
    "## Penanda Cue & Struktur Trek",
    ...(track.cueNotes.length > 0
      ? track.cueNotes.map(
          (c) =>
            `- [${c.timestamp || "00:00"}] ${c.section ? `**${c.section}** — ` : ""}${c.note}`
        )
      : ["- Belum ada penanda cue."]),
  ].filter((l): l is string => l !== null);

  return lines.join("\n") + "\n";
}

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/workspaceStorage)
export function createMusicLibrarySimulationBundle(): MusicTrackRecord[] {
  return [
    {
      id: "sim-trk-1",
      title: "Morning Desk Resonance",
      artist: "Kala Instrumental",
      album: "Quiet Hours Vol. 2",
      collection: "Deep Work",
      status: "Rotasi Utama",
      energy: "Low",
      license: "Bebas Royalti",
      durationSeconds: 248,
      bpm: 72,
      musicalKey: "D Minor",
      isLiked: true,
      tags: ["piano-felt", "fokus", "ambient"],
      productionNotes:
        "Tekstur piano felt lembut tanpa perkusi tajam, ideal untuk sesi penulisan panjang atau latar belakang narasi video dokumenter.",
      cueNotes: [
        {
          id: "sim-cue-1",
          timestamp: "00:42",
          section: "Masuk Pad",
          note: "Lapisan pad hangat mulai masuk, cocok untuk transisi judul pembuka.",
        },
        {
          id: "sim-cue-2",
          timestamp: "02:55",
          section: "Resolve",
          note: "Penurunan dinamika alami untuk penutupan segmen wawancara.",
        },
      ],
      createdAt: "2026-11-16T08:00:00.000Z",
      updatedAt: "2026-11-28T17:10:00.000Z",
    },
    {
      id: "sim-trk-2",
      title: "Architecture in Motion",
      artist: "Nils & Studio Nord",
      album: "Minimalist Scores",
      collection: "Skor & Sinematik",
      status: "Rotasi Utama",
      energy: "Medium",
      license: "Lisensi Komersial",
      durationSeconds: 196,
      bpm: 98,
      musicalKey: "A Minor",
      isLiked: true,
      tags: ["string-ostinato", "showreel", "produk"],
      productionNotes:
        "Arpeggio cello dan synth analog presisi. Sangat efektif untuk video peluncuran produk dan pemotongan montage cepat.",
      cueNotes: [
        {
          id: "sim-cue-3",
          timestamp: "00:58",
          section: "Build-up",
          note: "Ketukan perkusi halus masuk — titik potong ideal untuk reveal fitur utama.",
        },
      ],
      createdAt: "2026-11-19T10:30:00.000Z",
      updatedAt: "2026-12-01T11:20:00.000Z",
    },
    {
      id: "sim-trk-3",
      title: "Late Rain over Kemang",
      artist: "Sore Tape Club",
      album: "Cassette Sketches",
      collection: "Lo-Fi Beats",
      status: "Aktif",
      energy: "Low",
      license: "Pribadi / Streaming",
      durationSeconds: 184,
      bpm: 82,
      musicalKey: "F Major",
      isLiked: false,
      tags: ["lofi", "rhodes", "vinyl"],
      productionNotes:
        "Groove Rhodes santai dengan tekstur hujan tipis di latar untuk sesi riset dan review desain sore hari.",
      cueNotes: [],
      createdAt: "2026-11-22T15:00:00.000Z",
      updatedAt: "2026-12-02T09:40:00.000Z",
    },
    {
      id: "sim-trk-4",
      title: "Vector Velocity",
      artist: "Kinetik Pulse",
      album: "Night Compile",
      collection: "Synthwave Sprint",
      status: "Referensi",
      energy: "High",
      license: "Lisensi Komersial",
      durationSeconds: 224,
      bpm: 122,
      musicalKey: "E Minor",
      isLiked: false,
      tags: ["synth", "sprint", "energi-tinggi"],
      productionNotes:
        "Referensi ritme bassline 122 BPM untuk teaser cepat berdurasi 30 detik dan sesi sprint pemrograman.",
      cueNotes: [
        {
          id: "sim-cue-4",
          timestamp: "01:14",
          section: "Puncak",
          note: "Bagian paling padat untuk potongan 15 detik media sosial.",
        },
      ],
      createdAt: "2026-11-25T13:15:00.000Z",
      updatedAt: "2026-12-03T18:05:00.000Z",
    },
    {
      id: "sim-trk-5",
      title: "Nocturne Study No. 4",
      artist: "Arif Budiman",
      album: "Solo Piano Sessions",
      collection: "Klasik & Piano",
      status: "Arsip",
      energy: "Low",
      license: "Karya Sendiri",
      durationSeconds: 275,
      bpm: 64,
      musicalKey: "C Minor",
      isLiked: false,
      tags: ["piano", "rekaman-langsung", "arsip"],
      productionNotes:
        "Arsip rekaman latihan piano akustik untuk proyek film pendek tahun lalu.",
      cueNotes: [],
      createdAt: "2026-09-10T09:00:00.000Z",
      updatedAt: "2026-10-18T14:00:00.000Z",
    },
  ];
}
