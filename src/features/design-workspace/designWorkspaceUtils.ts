import {
  DesignDocument,
  DesignObject,
  DesignObjectType,
  DesignPage,
  PagePresetId,
} from "./types";

export type DesignDataMode = "local" | "simulation";

export const PAGE_PRESETS: Record<
  PagePresetId,
  { label: string; width: number; height: number; desc: string }
> = {
  slide_16_9: {
    label: "Slide 16:9",
    width: 960,
    height: 540,
    desc: "960 × 540 px",
  },
  poster_a4: {
    label: "Poster A4",
    width: 680,
    height: 960,
    desc: "680 × 960 px",
  },
  social_square: {
    label: "Konten 1:1",
    width: 720,
    height: 720,
    desc: "720 × 720 px",
  },
  banner_wide: {
    label: "Banner 16:6",
    width: 960,
    height: 360,
    desc: "960 × 360 px",
  },
};

export const DESIGN_COLOR_SWATCHES = [
  "#ffffff",
  "#f8fafc",
  "#f1f5f9",
  "#0f172a",
  "#1e293b",
  "#2563eb",
  "#4f46e5",
  "#0d9488",
  "#10b981",
  "#f59e0b",
  "#e11d48",
  "#dbeafe",
  "#e0e7ff",
  "#d1fae5",
  "#fef3c7",
  "#ffe4e6",
];

export function createBlankPage(index: number): DesignPage {
  return {
    id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Halaman ${index}`,
    background: "#ffffff",
    objects: [],
  };
}

export function createInitialBlankDocument(): DesignDocument {
  const now = new Date().toISOString();
  return {
    id: "doc-local-main",
    name: "Dokumen Desain Baru",
    presetId: "slide_16_9",
    width: PAGE_PRESETS.slide_16_9.width,
    height: PAGE_PRESETS.slide_16_9.height,
    pages: [
      {
        id: "page-local-1",
        title: "Halaman 1",
        background: "#ffffff",
        objects: [],
      },
    ],
    updatedAt: now,
  };
}

export function createDesignObject(
  type: DesignObjectType,
  pageWidth: number,
  pageHeight: number,
  existingCount: number
): DesignObject {
  const id = `obj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const offset = (existingCount % 6) * 20;

  switch (type) {
    case "text":
      return {
        id,
        type: "text",
        name: `Teks ${existingCount + 1}`,
        x: Math.round(pageWidth * 0.12) + offset,
        y: Math.round(pageHeight * 0.18) + offset,
        width: 360,
        height: 84,
        rotation: 0,
        opacity: 100,
        fill: "transparent",
        stroke: "transparent",
        strokeWidth: 0,
        borderRadius: 0,
        text: "Judul atau paragraf baru",
        textColor: "#0f172a",
        fontSize: 28,
        fontWeight: "bold",
        textAlign: "left",
      };

    case "rect":
      return {
        id,
        type: "rect",
        name: `Kotak ${existingCount + 1}`,
        x: Math.round(pageWidth * 0.2) + offset,
        y: Math.round(pageHeight * 0.24) + offset,
        width: 220,
        height: 140,
        rotation: 0,
        opacity: 100,
        fill: "#dbeafe",
        stroke: "#2563eb",
        strokeWidth: 2,
        borderRadius: 12,
      };

    case "circle":
      return {
        id,
        type: "circle",
        name: `Lingkaran ${existingCount + 1}`,
        x: Math.round(pageWidth * 0.35) + offset,
        y: Math.round(pageHeight * 0.28) + offset,
        width: 140,
        height: 140,
        rotation: 0,
        opacity: 100,
        fill: "#e0e7ff",
        stroke: "#4f46e5",
        strokeWidth: 2,
        borderRadius: 999,
      };

    case "badge":
      return {
        id,
        type: "badge",
        name: `Label ${existingCount + 1}`,
        x: Math.round(pageWidth * 0.12) + offset,
        y: Math.round(pageHeight * 0.14) + offset,
        width: 170,
        height: 36,
        rotation: 0,
        opacity: 100,
        fill: "#0f172a",
        stroke: "transparent",
        strokeWidth: 0,
        borderRadius: 8,
        text: "LABEL KATEGORI",
        textColor: "#ffffff",
        fontSize: 12,
        fontWeight: "semibold",
        textAlign: "center",
      };

    case "card":
      return {
        id,
        type: "card",
        name: `Kartu ${existingCount + 1}`,
        x: Math.round(pageWidth * 0.16) + offset,
        y: Math.round(pageHeight * 0.22) + offset,
        width: 280,
        height: 160,
        rotation: 0,
        opacity: 100,
        fill: "#f8fafc",
        stroke: "#cbd5e1",
        strokeWidth: 1,
        borderRadius: 14,
        text: "Ringkasan blok visual atau poin informasi utama.",
        textColor: "#1e293b",
        fontSize: 15,
        fontWeight: "normal",
        textAlign: "left",
      };
  }
}

export function buildPageSvgExport(
  page: DesignPage,
  width: number,
  height: number
): string {
  const escapeXml = (str: string) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const elements = page.objects
    .filter((o) => !o.hidden)
    .map((o) => {
      const opacity = (o.opacity ?? 100) / 100;
      const cx = o.x + o.width / 2;
      const cy = o.y + o.height / 2;
      const transform = o.rotation
        ? ` transform="rotate(${o.rotation} ${cx} ${cy})"`
        : "";
      const fill = o.fill === "transparent" ? "none" : o.fill;
      const stroke =
        o.strokeWidth > 0 && o.stroke !== "transparent" ? o.stroke : "none";

      let shapeSvg = "";
      if (o.type === "circle") {
        shapeSvg = `<ellipse cx="${cx}" cy="${cy}" rx="${o.width / 2}" ry="${
          o.height / 2
        }" fill="${fill}" stroke="${stroke}" stroke-width="${o.strokeWidth}" />`;
      } else if (fill !== "none" || stroke !== "none") {
        shapeSvg = `<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" rx="${o.borderRadius}" fill="${fill}" stroke="${stroke}" stroke-width="${o.strokeWidth}" />`;
      }

      let textSvg = "";
      if (o.text) {
        const fontSize = o.fontSize ?? 16;
        const fontWeight =
          o.fontWeight === "bold"
            ? "700"
            : o.fontWeight === "semibold"
            ? "600"
            : "400";
        const anchor =
          o.textAlign === "center"
            ? "middle"
            : o.textAlign === "right"
            ? "end"
            : "start";
        const padX = o.type === "text" ? 4 : 16;
        const textX =
          o.textAlign === "center"
            ? o.x + o.width / 2
            : o.textAlign === "right"
            ? o.x + o.width - padX
            : o.x + padX;
        const lines = o.text.split("\n");
        const startY =
          o.type === "badge"
            ? o.y + o.height / 2 + fontSize * 0.35
            : o.y + (o.type === "text" ? fontSize + 4 : fontSize + 18);

        const tspans = lines
          .map(
            (line, i) =>
              `<tspan x="${textX}" dy="${i === 0 ? 0 : Math.round(fontSize * 1.35)}">${escapeXml(
                line
              )}</tspan>`
          )
          .join("");

        textSvg = `<text x="${textX}" y="${startY}" text-anchor="${anchor}" fill="${
          o.textColor || "#0f172a"
        }" font-family="Inter, system-ui, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}">${tspans}</text>`;
      }

      return `<g opacity="${opacity}"${transform}>${shapeSvg}${textSvg}</g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${page.background}" />
  ${elements}
</svg>`;
}

/**
 * Ephemeral in-memory 3-page deck for T15 visual preview only.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createDesignSimulationDocument(): DesignDocument {
  const now = new Date().toISOString();
  return {
    id: "doc-sim-deck",
    name: "Presentasi Sistem Desain Q4 (Simulasi)",
    presetId: "slide_16_9",
    width: 960,
    height: 540,
    updatedAt: now,
    pages: [
      {
        id: "sim-page-1",
        title: "Sampul Presentasi",
        background: "#0f172a",
        objects: [
          {
            id: "sim-p1-accent",
            type: "rect",
            name: "Panel Aksen Kanan",
            x: 616,
            y: 48,
            width: 296,
            height: 444,
            rotation: 0,
            opacity: 100,
            fill: "#1e293b",
            stroke: "#334155",
            strokeWidth: 1,
            borderRadius: 16,
          },
          {
            id: "sim-p1-badge",
            type: "badge",
            name: "Label Edisi",
            x: 56,
            y: 72,
            width: 192,
            height: 34,
            rotation: 0,
            opacity: 100,
            fill: "#2563eb",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 8,
            text: "SISTEM DESAIN · Q4",
            textColor: "#ffffff",
            fontSize: 12,
            fontWeight: "semibold",
            textAlign: "center",
          },
          {
            id: "sim-p1-title",
            type: "text",
            name: "Judul Utama Sampul",
            x: 56,
            y: 136,
            width: 520,
            height: 150,
            rotation: 0,
            opacity: 100,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Panduan Visual\nRuang Kerja Terpadu",
            textColor: "#ffffff",
            fontSize: 44,
            fontWeight: "bold",
            textAlign: "left",
          },
          {
            id: "sim-p1-sub",
            type: "text",
            name: "Subjudul Sampul",
            x: 56,
            y: 312,
            width: 480,
            height: 80,
            rotation: 0,
            opacity: 85,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Standar tipografi, struktur halaman, dan tata letak komponen lintas modul.",
            textColor: "#cbd5e1",
            fontSize: 18,
            fontWeight: "normal",
            textAlign: "left",
          },
          {
            id: "sim-p1-circle",
            type: "circle",
            name: "Lingkaran Dekoratif",
            x: 696,
            y: 160,
            width: 136,
            height: 136,
            rotation: 0,
            opacity: 90,
            fill: "#2563eb",
            stroke: "#60a5fa",
            strokeWidth: 2,
            borderRadius: 999,
          },
          {
            id: "sim-p1-note",
            type: "card",
            name: "Kartu Catatan Sampul",
            x: 648,
            y: 344,
            width: 232,
            height: 112,
            rotation: 0,
            opacity: 100,
            fill: "#0f172a",
            stroke: "#334155",
            strokeWidth: 1,
            borderRadius: 12,
            text: "3 halaman contoh siap uji seleksi objek, posisi, dan perataan teks.",
            textColor: "#e2e8f0",
            fontSize: 13,
            fontWeight: "normal",
            textAlign: "left",
          },
        ],
      },
      {
        id: "sim-page-2",
        title: "Ringkasan Arsitektur",
        background: "#ffffff",
        objects: [
          {
            id: "sim-p2-badge",
            type: "badge",
            name: "Tag Bagian 02",
            x: 56,
            y: 44,
            width: 156,
            height: 32,
            rotation: 0,
            opacity: 100,
            fill: "#dbeafe",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 8,
            text: "HALAMAN 02 · INTI",
            textColor: "#1d4ed8",
            fontSize: 11,
            fontWeight: "bold",
            textAlign: "center",
          },
          {
            id: "sim-p2-heading",
            type: "text",
            name: "Judul Halaman Kedua",
            x: 56,
            y: 96,
            width: 848,
            height: 68,
            rotation: 0,
            opacity: 100,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Prinsip Konsistensi & Hirarki Visual",
            textColor: "#0f172a",
            fontSize: 34,
            fontWeight: "bold",
            textAlign: "left",
          },
          {
            id: "sim-p2-body",
            type: "text",
            name: "Paragraf Penjelasan",
            x: 56,
            y: 172,
            width: 848,
            height: 68,
            rotation: 0,
            opacity: 100,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Pilih objek teks ini di panggung lalu ubah perataan (Kiri / Tengah / Kanan), ukuran huruf, atau warna melalui Panel Properti di kanan.",
            textColor: "#475569",
            fontSize: 17,
            fontWeight: "normal",
            textAlign: "left",
          },
          {
            id: "sim-p2-card-1",
            type: "card",
            name: "Kartu Pilar 1",
            x: 56,
            y: 268,
            width: 264,
            height: 204,
            rotation: 0,
            opacity: 100,
            fill: "#f8fafc",
            stroke: "#cbd5e1",
            strokeWidth: 1,
            borderRadius: 14,
            text: "01. Skala Tetap\n\nSetiap halaman menjaga ukuran bidang kerja tetap agar komposisi siap cetak atau presentasi.",
            textColor: "#0f172a",
            fontSize: 14,
            fontWeight: "normal",
            textAlign: "left",
          },
          {
            id: "sim-p2-card-2",
            type: "card",
            name: "Kartu Pilar 2",
            x: 348,
            y: 268,
            width: 264,
            height: 204,
            rotation: 0,
            opacity: 100,
            fill: "#f8fafc",
            stroke: "#cbd5e1",
            strokeWidth: 1,
            borderRadius: 14,
            text: "02. Urutan Lapisan\n\nObjek dapat dinaikkan, diturunkan, atau dikunci posisinya lewat panel lapisan.",
            textColor: "#0f172a",
            fontSize: 14,
            fontWeight: "normal",
            textAlign: "left",
          },
          {
            id: "sim-p2-card-3",
            type: "card",
            name: "Kartu Pilar 3",
            x: 640,
            y: 268,
            width: 264,
            height: 204,
            rotation: 0,
            opacity: 100,
            fill: "#eff6ff",
            stroke: "#93c5fd",
            strokeWidth: 1,
            borderRadius: 14,
            text: "03. Ekspor Langsung\n\nUnduh halaman aktif menjadi berkas SVG bersih kapan saja.",
            textColor: "#1e3a8a",
            fontSize: 14,
            fontWeight: "normal",
            textAlign: "left",
          },
        ],
      },
      {
        id: "sim-page-3",
        title: "Penutup & Rencana",
        background: "#f8fafc",
        objects: [
          {
            id: "sim-p3-title",
            type: "text",
            name: "Judul Penutup",
            x: 120,
            y: 168,
            width: 720,
            height: 84,
            rotation: 0,
            opacity: 100,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Siap Melanjutkan Produksi Visual",
            textColor: "#0f172a",
            fontSize: 38,
            fontWeight: "bold",
            textAlign: "center",
          },
          {
            id: "sim-p3-desc",
            type: "text",
            name: "Keterangan Penutup",
            x: 180,
            y: 260,
            width: 600,
            height: 64,
            rotation: 0,
            opacity: 100,
            fill: "transparent",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 0,
            text: "Gunakan tombol panah pada panel thumbnail di kiri untuk menukar urutan halaman.",
            textColor: "#475569",
            fontSize: 18,
            fontWeight: "normal",
            textAlign: "center",
          },
          {
            id: "sim-p3-cta",
            type: "badge",
            name: "Tombol Visual CTA",
            x: 370,
            y: 348,
            width: 220,
            height: 44,
            rotation: 0,
            opacity: 100,
            fill: "#0f172a",
            stroke: "transparent",
            strokeWidth: 0,
            borderRadius: 10,
            text: "Mulai di Data Lokal",
            textColor: "#ffffff",
            fontSize: 14,
            fontWeight: "semibold",
            textAlign: "center",
          },
        ],
      },
    ],
  };
}
