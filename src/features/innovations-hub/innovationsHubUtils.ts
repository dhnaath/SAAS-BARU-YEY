import {
  EffortLevel,
  ExperimentVerdict,
  ImpactLevel,
  InnovationCategory,
  InnovationHorizon,
  InnovationRecord,
  InnovationSortBy,
  InnovationStage,
  InnovationTemplate,
} from "./types";

export const INNOVATION_STAGES: InnovationStage[] = [
  "Eksplorasi",
  "Prototipe",
  "Uji Coba",
  "Diterapkan",
  "Arsip",
];

export const ACTIVE_INNOVATION_STAGES: InnovationStage[] = [
  "Eksplorasi",
  "Prototipe",
  "Uji Coba",
  "Diterapkan",
];

export const INNOVATION_CATEGORIES: InnovationCategory[] = [
  "Media Interaktif",
  "Produk & UX",
  "Otomasi Alur",
  "Riset Teknologi",
  "Model Layanan",
];

export const INNOVATION_HORIZONS: InnovationHorizon[] = [
  "H1 · Inti",
  "H2 · Ekspansi",
  "H3 · Eksperimen",
];

export const IMPACT_LEVELS: ImpactLevel[] = ["Tinggi", "Sedang", "Rendah"];
export const EFFORT_LEVELS: EffortLevel[] = ["Kecil", "Sedang", "Besar"];

export const EXPERIMENT_VERDICTS: ExperimentVerdict[] = [
  "Berjalan",
  "Tervalidasi",
  "Perlu Iterasi",
  "Dihentikan",
];

export const STAGE_TEXT_TONE: Record<InnovationStage, string> = {
  Eksplorasi: "text-neutral-600 dark:text-neutral-300",
  Prototipe: "text-sky-700 dark:text-sky-400",
  "Uji Coba": "text-amber-700 dark:text-amber-400",
  Diterapkan: "text-emerald-700 dark:text-emerald-400",
  Arsip: "text-neutral-400 dark:text-neutral-500",
};

export const VERDICT_TEXT_TONE: Record<ExperimentVerdict, string> = {
  Berjalan: "text-sky-700 dark:text-sky-400",
  Tervalidasi: "text-emerald-700 dark:text-emerald-400",
  "Perlu Iterasi": "text-amber-700 dark:text-amber-400",
  Dihentikan: "text-rose-700 dark:text-rose-400",
};

export const IMPACT_RANK: Record<ImpactLevel, number> = {
  Tinggi: 3,
  Sedang: 2,
  Rendah: 1,
};

export const NEXT_STAGE_MAP: Record<InnovationStage, InnovationStage> = {
  Eksplorasi: "Prototipe",
  Prototipe: "Uji Coba",
  "Uji Coba": "Diterapkan",
  Diterapkan: "Diterapkan",
  Arsip: "Eksplorasi",
};

export const RELATED_WORKSPACE_MODULES = [
  {
    id: "time-audit",
    title: "Audit Waktu & Deep Work",
    desc: "Pemantauan blok fokus dan korelasi output eksperimen terhadap jam kerja.",
    to: "/records/time-audit",
  },
  {
    id: "ip-licenses",
    title: "Hak Cipta & Lisensi IP",
    desc: "Registri merek dagang, lisensi aset prototipe, paten, dan masa aktif domain.",
    to: "/records/ip-licenses",
  },
  {
    id: "cap-table",
    title: "Struktur Saham & Cap Table",
    desc: "Pemodelan dilusi, vesting, dan alokasi kepemilikan untuk inisiatif spin-off.",
    to: "/records/cap-table",
  },
  {
    id: "vault",
    title: "Brankas Kredensial Lokal",
    desc: "Penyimpanan rahasia lokal tanpa sinkronisasi pihak ketiga untuk akses uji coba.",
    to: "/records/vault",
  },
] as const;

/**
 * Built-in catalog templates (AGENTS.md §3).
 * Never injected as user records automatically; only applied when user explicitly selects one.
 */
export const INNOVATION_TEMPLATES: InnovationTemplate[] = [
  {
    id: "tpl-interactive-proto",
    name: "Prototipe Media Interaktif",
    summary: "Eksperimen format narasi, visual interaktif, atau audio-visual responsif.",
    category: "Media Interaktif",
    horizon: "H2 · Ekspansi",
    impact: "Tinggi",
    effort: "Sedang",
    problemStatement:
      "Audiens mengalami kejenuhan pada format presentasi statis sehingga tingkat keterlibatan turun sebelum pesan inti tersampaikan.",
    hypothesis:
      "Jika materi kunci diubah menjadi modul eksplorasi interaktif berdurasi 3 menit, tingkat penyelesaian baca akan meningkat signifikan.",
    successMetric: "Minimal 65% penguji menyelesaikan seluruh alur tanpa panduan verbal.",
    keyRisk: "Beban produksi aset awal terlalu berat untuk skala konten mingguan.",
    tags: ["interaktif", "prototipe", "audiens"],
  },
  {
    id: "tpl-workflow-auto",
    name: "Otomasi Alur Produksi",
    summary: "Pemangkasan langkah repetitif dalam review, transkode, atau distribusi aset.",
    category: "Otomasi Alur",
    horizon: "H1 · Inti",
    impact: "Tinggi",
    effort: "Kecil",
    problemStatement:
      "Penamaan berkas, konversi format, dan sinkronisasi catatan revisi masih dilakukan manual di beberapa tempat.",
    hypothesis:
      "Menyatukan skrip validasi dan daftar periksa terstruktur akan memangkas waktu serah terima minimal 40%.",
    successMetric: "Waktu persiapan rilis turun dari 45 menit menjadi di bawah 20 menit per paket.",
    keyRisk: "Ketergantungan pada format penamaan ketat dapat ditolak bila tidak fleksibel.",
    tags: ["otomasi", "efisiensi", "pipeline"],
  },
  {
    id: "tpl-ux-validation",
    name: "Uji Validasi Produk & UX",
    summary: "Pengujian konsep antarmuka baru dengan skenario tugas terukur sebelum bangun penuh.",
    category: "Produk & UX",
    horizon: "H2 · Ekspansi",
    impact: "Sedang",
    effort: "Kecil",
    problemStatement:
      "Pengguna baru membutuhkan terlalu banyak langkah untuk menemukan aksi utama pada alur kerja yang kompleks.",
    hypothesis:
      "Menyederhanakan navigasi menjadi tata letak daftar-dan-inspector akan mempercepat penyelesaian tugas pertama.",
    successMetric: "5 dari 6 responden menyelesaikan tugas utama pada percobaan pertama di bawah 90 detik.",
    keyRisk: "Pengguna lama perlu masa penyesuaian singkat terhadap posisi kontrol yang berubah.",
    tags: ["ux", "validasi", "usability"],
  },
];

export function createInnovationId(): string {
  return `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createExperimentId(): string {
  return `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateNextCode(existing: InnovationRecord[]): string {
  let maxNum = 0;
  for (const item of existing) {
    const match = item.code.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `INV-${String(maxNum + 1).padStart(3, "0")}`;
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sortInnovations(
  list: InnovationRecord[],
  sortBy: InnovationSortBy
): InnovationRecord[] {
  const copy = [...list];
  switch (sortBy) {
    case "title_asc":
      return copy.sort((a, b) => a.title.localeCompare(b.title, "id"));
    case "target_asc":
      return copy.sort((a, b) => {
        if (!a.targetDate && !b.targetDate) return a.code.localeCompare(b.code);
        if (!a.targetDate) return 1;
        if (!b.targetDate) return -1;
        return a.targetDate.localeCompare(b.targetDate);
      });
    case "impact_desc":
      return copy.sort((a, b) => {
        const diff = IMPACT_RANK[b.impact] - IMPACT_RANK[a.impact];
        if (diff !== 0) return diff;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
    case "updated_desc":
    default:
      return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}

export function buildInnovationMarkdownBrief(item: InnovationRecord): string {
  const expLines =
    item.experiments.length > 0
      ? item.experiments
          .map(
            (e, idx) =>
              `${idx + 1}. [${e.verdict}] (${formatShortDate(e.date)}) **${e.title}** — ${e.finding}`
          )
          .join("\n")
      : "- Belum ada log eksperimen tercatat.";

  return [
    `# ${item.code} · ${item.title}`,
    "",
    `- **Kategori**: ${item.category}`,
    `- **Tahap**: ${item.stage}`,
    `- **Horizon**: ${item.horizon}`,
    `- **Dampak / Upaya**: ${item.impact} / ${item.effort}`,
    `- **Penanggung Jawab**: ${item.owner || "—"}`,
    `- **Target Validasi**: ${item.targetDate ? formatShortDate(item.targetDate) : "—"}`,
    item.tags.length > 0 ? `- **Tag**: ${item.tags.join(", ")}` : null,
    item.referenceUrl ? `- **Tautan Referensi**: ${item.referenceUrl}` : null,
    "",
    "## Pernyataan Masalah",
    item.problemStatement || "—",
    "",
    "## Hipotesis",
    item.hypothesis || "—",
    "",
    "## Metrik Keberhasilan",
    item.successMetric || "—",
    "",
    "## Risiko & Asumsi Utama",
    item.keyRisk || "—",
    "",
    "## Log Eksperimen & Validasi",
    expLines,
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * Ephemeral in-memory simulation bundle for T03 visual review.
 * NEVER persisted to localStorage / workspaceStorage (AGENTS.md §1).
 */
export function createInnovationsSimulationBundle(): InnovationRecord[] {
  return [
    {
      id: "sim_inv_001",
      code: "INV-001",
      title: "Storyboard Interaktif Berbasis Skenario Cabang",
      category: "Media Interaktif",
      stage: "Uji Coba",
      horizon: "H2 · Ekspansi",
      impact: "Tinggi",
      effort: "Sedang",
      owner: "Tim Media & Narasi",
      targetDate: "2026-12-22",
      problemStatement:
        "Klien sulit membayangkan alur video interaktif saat hanya melihat papan cerita statis dalam PDF berlapis.",
      hypothesis:
        "Menyediakan pratinjau alur bercabang yang bisa diklik langsung mempercepat persetujuan naskah hingga dua putaran revisi.",
      successMetric:
        "Waktu persetujuan storyboard turun dari 7 hari kerja menjadi maksimal 3 hari kerja pada 3 proyek percontohan.",
      keyRisk:
        "Perubahan skrip mendadak menuntut sinkronisasi ulang antar cabang bila struktur node terlalu dalam.",
      referenceUrl: "",
      tags: ["storyboard", "cabang", "review-klien"],
      isStarred: true,
      experiments: [
        {
          id: "sim_exp_101",
          date: "2026-11-28",
          title: "Uji prototipe klik pada 2 pitch deck",
          finding:
            "Klien langsung memahami 3 titik keputusan utama dalam 10 menit presentasi tanpa perlu penjelasan ulang.",
          verdict: "Tervalidasi",
        },
        {
          id: "sim_exp_102",
          date: "2026-12-05",
          title: "Uji ekspor catatan revisi ke format Markdown",
          finding:
            "Format ekspor rapi, tetapi perlu penanda kode adegan agar editor video tidak bingung saat mencocokkan.",
          verdict: "Perlu Iterasi",
        },
      ],
      createdAt: "2026-11-18T09:00:00.000Z",
      updatedAt: "2026-12-06T14:20:00.000Z",
    },
    {
      id: "sim_inv_002",
      code: "INV-002",
      title: "Standarisasi Cue Audio & Penanda Timecode Lintas Modul",
      category: "Otomasi Alur",
      stage: "Prototipe",
      horizon: "H1 · Inti",
      impact: "Tinggi",
      effort: "Kecil",
      owner: "Produksi Audio-Visual",
      targetDate: "2026-12-18",
      problemStatement:
        "Catatan timestamp dari pustaka film, podcast, dan musik memakai format berbeda sehingga sulit digabung saat pascaproduksi.",
      hypothesis:
        "Skema penanda seragam (MM:SS + kategori cue) memungkinkan ekspor lembar produksi langsung dipakai editor tanpa konversi manual.",
      successMetric:
        "Nol kesalahan pencocokan timecode pada 10 sesi penyuntingan beruntun.",
      keyRisk:
        "Rekaman berdurasi di atas 60 menit membutuhkan dukungan format HH:MM:SS agar tidak ambigu.",
      referenceUrl: "",
      tags: ["timecode", "pascaproduksi", "standar"],
      isStarred: true,
      experiments: [
        {
          id: "sim_exp_201",
          date: "2026-12-02",
          title: "Simulasi konversi 45 penanda cue dari 3 episode",
          finding:
            "Seluruh format berhasil dinormalisasi; ditemukan 2 kasus durasi >1 jam yang segera diakomodasi.",
          verdict: "Tervalidasi",
        },
      ],
      createdAt: "2026-11-25T10:30:00.000Z",
      updatedAt: "2026-12-04T16:45:00.000Z",
    },
    {
      id: "sim_inv_003",
      code: "INV-003",
      title: "Papan Perbandingan Varian Tata Letak Editorial",
      category: "Produk & UX",
      stage: "Diterapkan",
      horizon: "H1 · Inti",
      impact: "Sedang",
      effort: "Kecil",
      owner: "Studio Desain",
      targetDate: "2026-12-01",
      problemStatement:
        "Diskusi tinjauan desain sering melebar karena dua alternatif tata letak dilihat secara terpisah di tab berbeda.",
      hypothesis:
        "Menyandingkan ringkasan keputusan, kendala ukuran layar, dan kriteria evaluasi dalam satu lembar mempercepat keputusan final.",
      successMetric:
        "Durasi rapat tinjauan desain turun di bawah 25 menit dengan keputusan tertulis.",
      keyRisk:
        "Terlalu banyak varian sekaligus (>3 opsi) justru memperlambat konsensus.",
      referenceUrl: "",
      tags: ["desain", "review", "editorial"],
      isStarred: false,
      experiments: [
        {
          id: "sim_exp_301",
          date: "2026-11-20",
          title: "Penerapan pada tinjauan halaman katalog foto",
          finding:
            "Keputusan rasio 4:3 dan tata letak lightbox disepakati dalam 18 menit.",
          verdict: "Tervalidasi",
        },
      ],
      createdAt: "2026-11-05T08:15:00.000Z",
      updatedAt: "2026-12-01T11:10:00.000Z",
    },
    {
      id: "sim_inv_004",
      code: "INV-004",
      title: "Eksplorasi Audio Spasial untuk Pameran Virtual Web",
      category: "Riset Teknologi",
      stage: "Eksplorasi",
      horizon: "H3 · Eksperimen",
      impact: "Sedang",
      effort: "Besar",
      owner: "Lab Eksperimen",
      targetDate: "2027-01-20",
      problemStatement:
        "Pengalaman tur galeri berbasis browser terasa datar dibandingkan ruang pameran fisik.",
      hypothesis:
        "Menggunakan Web Audio API dengan panning halus berdasarkan posisi fokus kartu memberi rasa ruang tanpa menambah ukuran berkas berat.",
      successMetric:
        "Latensi pemutaran tetap di bawah 120ms pada perangkat laptop standar dan mendukung tombol bisu instan.",
      keyRisk:
        "Kebijakan autoplay browser memblokir audio hingga ada interaksi klik eksplisit dari pengunjung.",
      referenceUrl: "",
      tags: ["web-audio", "spasial", "eksperimen"],
      isStarred: false,
      experiments: [
        {
          id: "sim_exp_401",
          date: "2026-12-07",
          title: "Benchmark beban CPU pada 4 kanal audio paralel",
          finding:
            "Sedang menguji konsistensi performa di browser mobile dan desktop.",
          verdict: "Berjalan",
        },
      ],
      createdAt: "2026-12-03T13:00:00.000Z",
      updatedAt: "2026-12-07T09:40:00.000Z",
    },
    {
      id: "sim_inv_005",
      code: "INV-005",
      title: "Paket Lisensi Aset Modular untuk Mitra Produksi",
      category: "Model Layanan",
      stage: "Arsip",
      horizon: "H2 · Ekspansi",
      impact: "Rendah",
      effort: "Sedang",
      owner: "Operasional & Lisensi",
      targetDate: "2026-11-30",
      problemStatement:
        "Permintaan pemakaian ulang template dan foto oleh mitra eksternal masih dinegosiasikan satu per satu.",
      hypothesis:
        "Menyediakan 2 tingkatan lisensi baku mengurangi beban administrasi kontrak kecil.",
      successMetric:
        "Minimal 4 mitra mengadopsi paket lisensi dalam satu kuartal.",
      keyRisk:
        "Kebutuhan lisensi mitra saat ini masih terlalu bervariasi sehingga ditunda sampai katalog aset lebih matang.",
      referenceUrl: "",
      tags: ["lisensi", "mitra", "arsip"],
      isStarred: false,
      experiments: [
        {
          id: "sim_exp_501",
          date: "2026-11-15",
          title: "Wawancara singkat dengan 3 mitra produksi rutin",
          finding:
            "Mayoritas masih memilih perjanjian per proyek; inisiatif diparkir sementara.",
          verdict: "Dihentikan",
        },
      ],
      createdAt: "2026-10-28T07:45:00.000Z",
      updatedAt: "2026-11-29T17:00:00.000Z",
    },
  ];
}
