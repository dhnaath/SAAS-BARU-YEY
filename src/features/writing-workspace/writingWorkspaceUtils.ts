import { getCurrentSession } from "@/core/session";
import {
  OutlineHeadingItem,
  WritingBlock,
  WritingBlockType,
  WritingCategory,
  WritingCoverPresetId,
  WritingManuscript,
  WritingStats,
  WritingStatus,
  WritingTemplate,
} from "./types";

export const WRITING_CATEGORIES: WritingCategory[] = [
  "Artikel & Esai",
  "Proposal",
  "Strategi",
  "Laporan",
  "Panduan & SOP",
];

export const WRITING_STATUSES: WritingStatus[] = ["Draft", "In Review", "Final"];

export const COVER_PRESETS: Array<{
  id: WritingCoverPresetId;
  label: string;
  className: string;
}> = [
  { id: "none", label: "Tanpa Cover", className: "" },
  {
    id: "slate-paper",
    label: "Kertas Batu",
    className:
      "bg-gradient-to-r from-slate-200 via-zinc-100 to-slate-200 dark:from-slate-800 dark:via-zinc-900 dark:to-slate-800",
  },
  {
    id: "warm-linen",
    label: "Linen Hangat",
    className:
      "bg-gradient-to-r from-stone-200 via-amber-50 to-stone-200 dark:from-stone-800 dark:via-stone-900 dark:to-zinc-800",
  },
  {
    id: "cobalt-mist",
    label: "Kabut Kobalt",
    className:
      "bg-gradient-to-r from-blue-100 via-slate-100 to-indigo-100 dark:from-blue-950 dark:via-slate-900 dark:to-indigo-950",
  },
  {
    id: "forest-ink",
    label: "Tinta Rimba",
    className:
      "bg-gradient-to-r from-emerald-100 via-teal-50 to-slate-100 dark:from-emerald-950 dark:via-teal-950 dark:to-slate-900",
  },
  {
    id: "amber-dusk",
    label: "Senja Amber",
    className:
      "bg-gradient-to-r from-amber-100 via-orange-50 to-stone-100 dark:from-amber-950 dark:via-stone-900 dark:to-zinc-900",
  },
];

export function createWritingId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlock(
  type: WritingBlockType = "paragraph",
  text = "",
  checked = false
): WritingBlock {
  return {
    id: createWritingId("blk"),
    type,
    text,
    ...(type === "checklist" ? { checked } : {}),
  };
}

export function createBlankManuscript(): WritingManuscript {
  const now = new Date().toISOString();
  const actor = getCurrentSession()?.name || "Penulis";
  return {
    id: createWritingId("ms"),
    title: "",
    subtitle: "",
    authorOrClient: actor,
    category: "Artikel & Esai",
    status: "Draft",
    coverPreset: "none",
    tags: [],
    blocks: [createBlock("paragraph", "")],
    comments: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function isManuscriptMeaningful(ms: WritingManuscript): boolean {
  if (ms.title.trim().length > 0) return true;
  if (ms.subtitle.trim().length > 0) return true;
  return ms.blocks.some((b) => b.type !== "divider" && b.text.trim().length > 0);
}

export function extractOutlineHeadings(blocks: WritingBlock[]): OutlineHeadingItem[] {
  const headings: OutlineHeadingItem[] = [];
  for (const b of blocks) {
    if (b.type === "h1" || b.type === "h2" || b.type === "h3") {
      const level = b.type === "h1" ? 1 : b.type === "h2" ? 2 : 3;
      headings.push({
        blockId: b.id,
        level,
        text: b.text.trim() || `Subjudul H${level} tanpa teks`,
      });
    }
  }
  return headings;
}

export function computeWritingStats(ms: WritingManuscript): WritingStats {
  const fullText = [
    ms.title,
    ms.subtitle,
    ...ms.blocks.map((b) => (b.type === "divider" ? "" : b.text)),
  ]
    .join(" ")
    .trim();

  const words = fullText ? fullText.split(/\s+/).filter(Boolean).length : 0;
  const characters = fullText.length;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));
  const headingCount = ms.blocks.filter(
    (b) => b.type === "h1" || b.type === "h2" || b.type === "h3"
  ).length;

  return {
    words,
    characters,
    readingMinutes,
    headingCount,
    blockCount: ms.blocks.length,
  };
}

export function markdownToBlocks(markdown: string): WritingBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: WritingBlock[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    const joined = paragraphBuffer.join(" ").trim();
    if (joined) {
      blocks.push(createBlock("paragraph", joined));
    }
    paragraphBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      continue;
    }
    if (/^---+$/.test(line)) {
      flushParagraph();
      blocks.push(createBlock("divider", ""));
      continue;
    }
    if (line.startsWith("### ")) {
      flushParagraph();
      blocks.push(createBlock("h3", line.slice(4).trim()));
      continue;
    }
    if (line.startsWith("## ")) {
      flushParagraph();
      blocks.push(createBlock("h2", line.slice(3).trim()));
      continue;
    }
    if (line.startsWith("# ")) {
      flushParagraph();
      blocks.push(createBlock("h1", line.slice(2).trim()));
      continue;
    }
    if (/^- \[(x|X| )\] /.test(line)) {
      flushParagraph();
      const checked = line[3] === "x" || line[3] === "X";
      blocks.push(createBlock("checklist", line.slice(6).trim(), checked));
      continue;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      flushParagraph();
      blocks.push(createBlock("bullet", line.slice(2).trim()));
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      blocks.push(createBlock("numbered", line.replace(/^\d+\.\s+/, "").trim()));
      continue;
    }
    if (line.startsWith("> ")) {
      flushParagraph();
      blocks.push(createBlock("quote", line.slice(2).trim()));
      continue;
    }
    paragraphBuffer.push(line);
  }
  flushParagraph();

  return blocks.length > 0 ? blocks : [createBlock("paragraph", "")];
}

export function manuscriptToMarkdown(ms: WritingManuscript): string {
  const lines: string[] = [];
  if (ms.title.trim()) {
    lines.push(`# ${ms.title.trim()}`);
  }
  if (ms.subtitle.trim()) {
    lines.push(`_${ms.subtitle.trim()}_`);
  }
  lines.push("");
  lines.push(
    `> Kategori: ${ms.category} · Status: ${ms.status} · Penulis/Klien: ${ms.authorOrClient || "-"}`
  );
  if (ms.tags.length > 0) {
    lines.push(`> Tag: ${ms.tags.join(", ")}`);
  }
  lines.push("");

  let numberedIndex = 0;
  for (const b of ms.blocks) {
    if (b.type === "numbered") {
      numberedIndex += 1;
    } else {
      numberedIndex = 0;
    }

    switch (b.type) {
      case "h1":
        lines.push(`# ${b.text}`);
        lines.push("");
        break;
      case "h2":
        lines.push(`## ${b.text}`);
        lines.push("");
        break;
      case "h3":
        lines.push(`### ${b.text}`);
        lines.push("");
        break;
      case "bullet":
        lines.push(`- ${b.text}`);
        break;
      case "numbered":
        lines.push(`${numberedIndex}. ${b.text}`);
        break;
      case "checklist":
        lines.push(`- [${b.checked ? "x" : " "}] ${b.text}`);
        break;
      case "quote":
        lines.push(`> ${b.text}`);
        lines.push("");
        break;
      case "divider":
        lines.push("---");
        lines.push("");
        break;
      case "paragraph":
      default:
        if (b.text.trim()) {
          lines.push(b.text);
          lines.push("");
        }
        break;
    }
  }

  return lines.join("\n").trim() + "\n";
}

export function formatWritingDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatWritingTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

// Public template catalog (AGENTS.md §3 — explicit user choice only)
export const WRITING_TEMPLATES: WritingTemplate[] = [
  {
    id: "tpl-editorial-essay",
    name: "Artikel Editorial & Esai Mendalam",
    category: "Artikel & Esai",
    description:
      "Struktur pembuka, konteks argumen, tiga sub-bahasan utama, kutipan kunci, dan penutup.",
    coverPreset: "warm-linen",
    subtitle: "Subjudul ringkas yang merangkum sudut pandang tulisan",
    tags: ["editorial", "esai"],
    blocks: [
      { type: "h2", text: "1. Mengapa Topik Ini Relevan Sekarang" },
      {
        type: "paragraph",
        text: "Mulai dengan observasi konkret atau fenomena yang sedang dihadapi pembaca.",
      },
      { type: "h2", text: "2. Temuan & Sudut Pandang Utama" },
      {
        type: "paragraph",
        text: "Uraikan argumen inti beserta contoh nyata yang mendukung tesis naskah.",
      },
      {
        type: "quote",
        text: "Tulisan yang jernih lahir dari struktur pemikiran yang teruji, bukan dari hiasan kata.",
      },
      { type: "h2", text: "3. Langkah Praktis & Penutup" },
      { type: "bullet", text: "Poin tindak lanjut pertama bagi pembaca." },
      { type: "bullet", text: "Poin tindak lanjut kedua yang langsung bisa diterapkan." },
    ],
  },
  {
    id: "tpl-project-proposal",
    name: "Proposal Proyek & Lingkup Kerja",
    category: "Proposal",
    description:
      "Ringkasan eksekutif, tantangan klien, ruang lingkup bertahap, dan daftar milestone.",
    coverPreset: "cobalt-mist",
    subtitle: "Usulan lingkup kerja, jadwal pelaksanaan, dan keluaran utama",
    tags: ["proposal", "klien"],
    blocks: [
      { type: "h2", text: "1. Ringkasan Eksekutif" },
      {
        type: "paragraph",
        text: "Jelaskan tujuan proyek, nilai manfaat yang ditargetkan, serta pendekatan kolaborasi.",
      },
      { type: "h2", text: "2. Tantangan Saat Ini" },
      { type: "bullet", text: "Hambatan operasional atau kendala alur kerja utama." },
      { type: "bullet", text: "Kesenjangan hasil terhadap target kuartal berjalan." },
      { type: "h2", text: "3. Ruang Lingkup & Milestone" },
      { type: "checklist", text: "Fase 1 — Diagnosis awal & penyelarasan pemangku kepentingan", checked: false },
      { type: "checklist", text: "Fase 2 — Perancangan solusi & uji coba terbatas", checked: false },
      { type: "checklist", text: "Fase 3 — Implementasi akhir & serah terima dokumentasi", checked: false },
    ],
  },
  {
    id: "tpl-weekly-report",
    name: "Laporan Kemajuan Mingguan",
    category: "Laporan",
    description:
      "Format pembaruan berkala berisi capaian pekan ini, risiko aktif, dan rencana pekan depan.",
    coverPreset: "forest-ink",
    subtitle: "Ringkasan capaian, kendala, dan prioritas sprint berikutnya",
    tags: ["laporan", "mingguan"],
    blocks: [
      { type: "h2", text: "1. Capaian Utama Pekan Ini" },
      { type: "bullet", text: "Sebutkan deliverable atau keputusan yang berhasil diselesaikan." },
      { type: "h2", text: "2. Hambatan & Mitigasi" },
      {
        type: "quote",
        text: "Risiko aktif beserta langkah mitigasi dan penanggung jawabnya.",
      },
      { type: "h2", text: "3. Rencana Pekan Berikutnya" },
      { type: "numbered", text: "Prioritas pertama yang harus tuntas pekan depan." },
      { type: "numbered", text: "Prioritas kedua beserta jadwal peninjauan." },
    ],
  },
  {
    id: "tpl-sop-guide",
    name: "Panduan Kerja & Prosedur Baku",
    category: "Panduan & SOP",
    description:
      "Tujuan prosedur, peran terlibat, langkah berurutan, dan daftar periksa verifikasi.",
    coverPreset: "slate-paper",
    subtitle: "Acuan langkah operasional agar hasil kerja konsisten",
    tags: ["panduan", "sop"],
    blocks: [
      { type: "h2", text: "1. Tujuan & Ruang Lingkup" },
      {
        type: "paragraph",
        text: "Jelaskan kapan prosedur ini digunakan dan siapa pihak yang menjalankannya.",
      },
      { type: "h2", text: "2. Langkah Pelaksanaan" },
      { type: "numbered", text: "Siapkan bahan dan periksa kelengkapan masukan." },
      { type: "numbered", text: "Eksekusi tahapan utama sesuai standar kualitas." },
      { type: "numbered", text: "Dokumentasikan hasil akhir dan arsipkan berkas." },
      { type: "h2", text: "3. Daftar Periksa Akhir" },
      { type: "checklist", text: "Seluruh kelengkapan telah diverifikasi", checked: false },
    ],
  },
];

// Ephemeral in-memory simulation bundle (NEVER persisted to localStorage)
export function createWritingSimulationBundle(): WritingManuscript[] {
  return [
    {
      id: "sim-ms-1",
      title: "Merancang Sistem Publikasi Digital yang Tenang dan Terstruktur",
      subtitle:
        "Catatan arsitektur editorial untuk tim desain dan penulis konten jangka panjang",
      authorOrClient: "Tim Editorial Studio",
      category: "Artikel & Esai",
      status: "In Review",
      coverPreset: "warm-linen",
      tags: ["editorial", "tipografi", "publikasi"],
      blocks: [
        {
          id: "sim-b1",
          type: "h2",
          text: "1. Mengapa Ruang Tulis Membutuhkan Keheningan Visual",
        },
        {
          id: "sim-b2",
          type: "paragraph",
          text: "Banyak perangkat penulisan modern menumpuk tombol aksi, lencana status, dan panel tambahan di sekitar paragraf. Ketika perhatian penulis terpecah oleh antarmuka yang bising, alur argumen menjadi terputus-putus.",
        },
        {
          id: "sim-b3",
          type: "quote",
          text: "Antarmuka editor yang baik menyingkir saat penulis berpikir, dan hadir tepat saat struktur perlu ditata.",
        },
        {
          id: "sim-b4",
          type: "h2",
          text: "2. Hierarki Judul dan Outline yang Hidup",
        },
        {
          id: "sim-b5",
          type: "paragraph",
          text: "Judul dan subjudul bukan sekadar pemisah estetis. Keduanya membentuk peta baca yang membantu penulis memeriksa kesinambungan logika dari pembukaan hingga simpulan.",
        },
        {
          id: "sim-b6",
          type: "h3",
          text: "Prinsip Penyusunan Subjudul",
        },
        {
          id: "sim-b7",
          type: "bullet",
          text: "Gunakan kalimat singkat yang langsung menyatakan gagasan utama bagian tersebut.",
        },
        {
          id: "sim-b8",
          type: "bullet",
          text: "Batasi kedalaman hingga tiga tingkat (H1, H2, H3) agar peta outline tetap mudah dipindai.",
        },
        {
          id: "sim-b9",
          type: "h2",
          text: "3. Daftar Periksa Sebelum Terbit",
        },
        {
          id: "sim-b10",
          type: "checklist",
          text: "Verifikasi kejelasan judul dan subjudul pada panel outline",
          checked: true,
        },
        {
          id: "sim-b11",
          type: "checklist",
          text: "Baca ulang naskah penuh menggunakan Mode Baca",
          checked: true,
        },
        {
          id: "sim-b12",
          type: "checklist",
          text: "Selesaikan seluruh catatan komentar editor sebelum status Final",
          checked: false,
        },
      ],
      comments: [
        {
          id: "sim-c1",
          author: "Nadia Kartika",
          text: "Bagian Prinsip Penyusunan Subjudul sudah sangat padat. Boleh tambahkan satu contoh sebelum-sesudah jika masih ada ruang.",
          resolved: false,
          createdAt: "2026-12-03T10:20:00.000Z",
        },
        {
          id: "sim-c2",
          author: "Raka Pradipta",
          text: "Kutipan di bagian 1 sangat kuat untuk pembuka edisi buletin.",
          resolved: true,
          createdAt: "2026-12-02T15:40:00.000Z",
        },
      ],
      createdAt: "2026-11-28T09:00:00.000Z",
      updatedAt: "2026-12-04T11:15:00.000Z",
    },
    {
      id: "sim-ms-2",
      title: "Brief Kampanye Peluncuran Identitas Visual Q1",
      subtitle: "Narasi inti, nada komunikasi, dan daftar kanal publikasi",
      authorOrClient: "Divisi Brand & Kreatif",
      category: "Strategi",
      status: "Draft",
      coverPreset: "cobalt-mist",
      tags: ["kampanye", "brand", "q1"],
      blocks: [
        { id: "sim-b21", type: "h2", text: "1. Pesan Inti Kampanye" },
        {
          id: "sim-b22",
          type: "paragraph",
          text: "Menekankan kesederhanaan ruang kerja modular yang mudah diadaptasi oleh tim kecil hingga organisasi lintas divisi.",
        },
        { id: "sim-b23", type: "h2", text: "2. Urutan Publikasi" },
        {
          id: "sim-b24",
          type: "numbered",
          text: "Artikel pengumuman panjang di jurnal resmi produk.",
        },
        {
          id: "sim-b25",
          type: "numbered",
          text: "Seri studi kasus singkat 3 bagian untuk media sosial.",
        },
        {
          id: "sim-b26",
          type: "numbered",
          text: "Panduan pers dan aset logo siap unduh bagi mitra.",
        },
      ],
      comments: [],
      createdAt: "2026-12-01T13:10:00.000Z",
      updatedAt: "2026-12-05T08:45:00.000Z",
    },
    {
      id: "sim-ms-3",
      title: "Catatan Refleksi Produksi — Edisi Desember",
      subtitle: "Pembelajaran alur penyuntingan dan perbaikan ritme mingguan",
      authorOrClient: "Catatan Internal",
      category: "Laporan",
      status: "Final",
      coverPreset: "forest-ink",
      tags: ["refleksi", "desember"],
      blocks: [
        { id: "sim-b31", type: "h2", text: "1. Apa yang Berjalan Baik" },
        {
          id: "sim-b32",
          type: "bullet",
          text: "Penjadwalan sesi sunting bersama setiap Rabu mengurangi revisi mendadak.",
        },
        { id: "sim-b33", type: "h2", text: "2. Fokus Perbaikan Bulan Depan" },
        {
          id: "sim-b34",
          type: "paragraph",
          text: "Menyatukan arsip draf riset dan naskah akhir agar kutipan referensi dapat ditelusuri lebih cepat.",
        },
      ],
      comments: [],
      createdAt: "2026-11-20T07:30:00.000Z",
      updatedAt: "2026-12-01T17:00:00.000Z",
    },
  ];
}
