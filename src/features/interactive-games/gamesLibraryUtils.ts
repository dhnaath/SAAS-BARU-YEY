import {
  DecisionScenario,
  GameCategory,
  GamePlatform,
  GameRecord,
  GameSortBy,
  GameStatus,
} from "./types";

export const GAME_CATEGORIES: GameCategory[] = [
  "Simulasi Bisnis",
  "Logistik & Optimasi",
  "Geopolitik & Diplomasi",
  "Taktik & Catur",
  "Ekonomi Pasar",
  "Desain Sistem & Puzzle",
  "Narasi Interaktif",
];

export const GAME_PLATFORMS: GamePlatform[] = [
  "PC / Steam",
  "Board Game",
  "Web / Browser",
  "Console",
  "Mobile",
];

export const GAME_STATUSES: GameStatus[] = [
  "Backlog",
  "Sedang Dimainkan",
  "Selesai",
  "Arsip",
];

export const GAME_STATUS_TONE: Record<GameStatus, string> = {
  Backlog: "text-muted-foreground",
  "Sedang Dimainkan": "text-amber-700 dark:text-amber-400",
  Selesai: "text-emerald-700 dark:text-emerald-400",
  Arsip: "text-muted-foreground",
};

export function createGameId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatGameHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "—";
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded} jam`;
}

export function formatGameDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function sortGames(games: GameRecord[], sortBy: GameSortBy): GameRecord[] {
  const copy = [...games];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "rating_desc") {
      const ra = a.rating ?? -1;
      const rb = b.rating ?? -1;
      return rb - ra || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "hours_desc") {
      return b.hoursPlayed - a.hoursPlayed || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "year_desc") {
      return b.releaseYear - a.releaseYear || a.title.localeCompare(b.title, "id");
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildGameMarkdownNotes(game: GameRecord): string {
  const lines = [
    `# ${game.title} (${game.releaseYear})`,
    "",
    `- Studio / Desainer: ${game.studio || "-"}`,
    `- Kategori: ${game.category} · Platform: ${game.platform}`,
    `- Status: ${game.status} · Total Main: ${formatGameHours(game.hoursPlayed)}`,
    `- Skor: ${game.rating !== null ? `${game.rating.toFixed(1)} / 10` : "Belum dinilai"}`,
    game.tags.length > 0 ? `- Tag: ${game.tags.join(", ")}` : null,
    "",
    "## Fokus Mekanika & Sistem",
    game.mechanicsFocus || "-",
    "",
    "## Pelajaran Strategis & Referensi Interaktif",
    game.strategicTakeaway || "-",
    "",
    "## Log Sesi Bermain",
    ...(game.sessionNotes.length > 0
      ? game.sessionNotes.map(
          (s) =>
            `- [${formatGameDate(s.date)} · ${s.durationHours}j] ${s.milestone ? `**${s.milestone}** — ` : ""}${s.note}`
        )
      : ["- Belum ada log sesi."]),
  ].filter((l): l is string => l !== null);

  return lines.join("\n") + "\n";
}

// Playable scenario blueprint catalog (static template; never stored as user record)
export const DECISION_SCENARIOS: DecisionScenario[] = [
  {
    id: 1,
    title: "Dilema Disrupsi Automasi & Efisiensi Operasional",
    description:
      "Kompetitor meluncurkan platform analitik otomatis yang memangkas waktu delivery proyek sebesar 40%. Dewan direksi meminta rekomendasi langkah strategis dalam 30 hari.",
    options: [
      {
        label: "Bangun Platform Internal (Proprietary)",
        actionDescription:
          "Alokasikan belanja modal R&D besar dan bentuk tim rekayasa data inti.",
        impact: { cash: -2.5, marketShare: 8, morale: 5, risk: 10 },
      },
      {
        label: "Kemitraan Lisensi Vendor Global",
        actionDescription:
          "Integrasikan perangkat pihak ketiga dengan skema biaya berlangganan terukur.",
        impact: { cash: -1.0, marketShare: 4, morale: 0, risk: -5 },
      },
      {
        label: "Diferensiasi Layanan Advisory Premium",
        actionDescription:
          "Fokus pada pendampingan keputusan kompleks yang membutuhkan konteks manusia.",
        impact: { cash: -0.2, marketShare: -2, morale: 10, risk: 5 },
      },
    ],
  },
  {
    id: 2,
    title: "Peluang Akuisisi Butik Konsultan Regional",
    description:
      "Firma penasihat keuangan di Surabaya dengan 18 klien tier-1 menawarkan akuisisi aset dan portofolio senilai Rp 3,5 Miliar.",
    options: [
      {
        label: "Akuisisi Penuh (Full Buyout)",
        actionDescription:
          "Ambil alih 100% kepemilikan dan integrasikan seluruh portofolio klien.",
        impact: { cash: -3.5, marketShare: 12, morale: -5, risk: 15 },
      },
      {
        label: "Usaha Patungan (Joint Venture 50:50)",
        actionDescription:
          "Bagi beban modal serta hasil pendapatan secara proporsional.",
        impact: { cash: -1.5, marketShare: 6, morale: 2, risk: 0 },
      },
      {
        label: "Tolak & Pertahankan Pertumbuhan Organik",
        actionDescription:
          "Jaga cadangan kas likuid untuk menghadapi potensi volatilitas kuartal depan.",
        impact: { cash: 0, marketShare: 0, morale: 3, risk: -10 },
      },
    ],
  },
  {
    id: 3,
    title: "Retensi Talenta Kunci Senior Partner",
    description:
      "Dua partner senior menerima tawaran kompensasi ganda dari firma multinasional. Kehilangan keduanya berisiko mengganggu perpanjangan kontrak Rp 5 Miliar.",
    options: [
      {
        label: "Skema Equity Partnership & Remunerasi",
        actionDescription:
          "Tawarkan opsi kepemilikan kemitraan jangka panjang dengan vesting 3 tahun.",
        impact: { cash: -1.2, marketShare: 2, morale: 15, risk: -5 },
      },
      {
        label: "Promosikan Manajer Senior & Restrukturisasi",
        actionDescription:
          "Beri tanggung jawab baru kepada lapisan kepemimpinan internal berikutnya.",
        impact: { cash: 0.5, marketShare: -3, morale: 8, risk: 12 },
      },
    ],
  },
  {
    id: 4,
    title: "Standar Kepatuhan & Audit ESG Korporasi",
    description:
      "Regulator merilis mandat pelaporan keberlanjutan baru. Klien utama meminta audit tata kelola dan jejak operasional menyeluruh.",
    options: [
      {
        label: "Program Sertifikasi Tata Kelola Penuh",
        actionDescription:
          "Lakukan audit menyeluruh dan jadikan kepatuhan sebagai keunggulan penawaran.",
        impact: { cash: -1.5, marketShare: 10, morale: 10, risk: -15 },
      },
      {
        label: "Kepatuhan Minimum Sesuai Regulasi",
        actionDescription:
          "Penuhi persyaratan wajib tanpa investasi sistem tambahan tahun ini.",
        impact: { cash: -0.3, marketShare: 0, morale: -5, risk: 10 },
      },
    ],
  },
];

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/workspaceStorage)
export function createGamesSimulationBundle(): GameRecord[] {
  return [
    {
      id: "sim-game-1",
      title: "Factorio",
      studio: "Wube Software",
      releaseYear: 2020,
      category: "Logistik & Optimasi",
      platform: "PC / Steam",
      status: "Sedang Dimainkan",
      rating: 9.6,
      hoursPlayed: 64,
      isFavorite: true,
      tags: ["rantai-pasok", "throughput", "otomasi"],
      mechanicsFocus:
        "Manajemen bottleneck produksi, rasio bahan baku, jaringan logistik rel, dan modularitas blueprint.",
      strategicTakeaway:
        "Optimasi lokal yang tidak memperhatikan kapasitas hulu-hilir justru menciptakan penumpukan inventori baru.",
      sessionNotes: [
        {
          id: "sim-gs-1",
          date: "2026-11-28",
          durationHours: 2.5,
          milestone: "Refactor Bus Utama & Kereta",
          note: "Memisahkan blok peleburan dari jalur perakitan sirkuit membuat diagnosa bottleneck jauh lebih cepat.",
        },
        {
          id: "sim-gs-2",
          date: "2026-12-03",
          durationHours: 1.5,
          milestone: "Keseimbangan Energi Tenaga Surya",
          note: "Rasio panel dan akumulator 25:21 menjaga kestabilan beban malam hari.",
        },
      ],
      createdAt: "2026-11-10T09:00:00.000Z",
      updatedAt: "2026-12-03T21:00:00.000Z",
    },
    {
      id: "sim-game-2",
      title: "Mini Metro",
      studio: "Dinosaur Polo Club",
      releaseYear: 2015,
      category: "Desain Sistem & Puzzle",
      platform: "PC / Steam",
      status: "Selesai",
      rating: 9.1,
      hoursPlayed: 22,
      isFavorite: true,
      tags: ["minimalis", "jaringan", "ui-bersih"],
      mechanicsFocus:
        "Simulasi graf jaringan transportasi dengan umpan balik audio-visual super minimal tanpa teks tutorial panjang.",
      strategicTakeaway:
        "Referensi desain antarmuka terbaik untuk menampilkan kepadatan sistem dinamis hanya lewat bentuk geometris dan kontras warna.",
      sessionNotes: [
        {
          id: "sim-gs-3",
          date: "2026-11-19",
          durationHours: 1,
          milestone: "Peta Tokyo 1.600 Penumpang",
          note: "Jalur lingkar pendek plus satu jalur ekspres mengurangi penumpukan di stasiun persegi.",
        },
      ],
      createdAt: "2026-11-05T11:00:00.000Z",
      updatedAt: "2026-11-19T18:30:00.000Z",
    },
    {
      id: "sim-game-3",
      title: "Into the Breach",
      studio: "Subset Games",
      releaseYear: 2018,
      category: "Taktik & Catur",
      platform: "PC / Steam",
      status: "Selesai",
      rating: 9.3,
      hoursPlayed: 31,
      isFavorite: false,
      tags: ["informasi-sempurna", "turn-based", "taktik"],
      mechanicsFocus:
        "Taktik berbasis informasi terbuka (deterministic preview) di papan 8x8 yang mengutamakan posisi dan pengorbanan terukur.",
      strategicTakeaway:
        "Transparansi konsekuensi sebelum eksekusi mendorong pengambilan keputusan strategis jauh lebih dalam dibanding RNG acak.",
      sessionNotes: [],
      createdAt: "2026-11-14T13:00:00.000Z",
      updatedAt: "2026-11-26T20:15:00.000Z",
    },
    {
      id: "sim-game-4",
      title: "Terraforming Mars",
      studio: "FryxGames",
      releaseYear: 2016,
      category: "Ekonomi Pasar",
      platform: "Board Game",
      status: "Backlog",
      rating: null,
      hoursPlayed: 0,
      isFavorite: false,
      tags: ["engine-building", "alokasi-modal", "board-game"],
      mechanicsFocus:
        "Pembangunan mesin ekonomi jangka panjang, sinergi kartu proyek, dan trade-off antara pendapatan awal vs poin akhir.",
      strategicTakeaway:
        "Ditandai untuk sesi studi mekanika engine-building bersama tim desain produk.",
      sessionNotes: [],
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-04T09:10:00.000Z",
    },
    {
      id: "sim-game-5",
      title: "Offworld Trading Company",
      studio: "Mohawk Games",
      releaseYear: 2016,
      category: "Simulasi Bisnis",
      platform: "PC / Steam",
      status: "Arsip",
      rating: 8.5,
      hoursPlayed: 18,
      isFavorite: false,
      tags: ["harga-dinamis", "supply-demand", "kompetisi"],
      mechanicsFocus:
        "RTS murni berbasis pasar komoditas real-time, kelangkaan sumber daya, utang, dan akuisisi saham kompetitor.",
      strategicTakeaway:
        "Arsip studi simulasi mekanisme harga dinamis dan sinyal kelangkaan pasar.",
      sessionNotes: [],
      createdAt: "2026-09-12T08:00:00.000Z",
      updatedAt: "2026-10-20T15:00:00.000Z",
    },
  ];
}
