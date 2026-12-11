import {
  ConfidentialityLevel,
  DocumentItem,
  DocumentSortBy,
  DocumentStatus,
  DocumentVersion,
  DocumentsBundle,
} from "./types";

export const DOCUMENT_STATUS_OPTIONS: DocumentStatus[] = [
  "Draft",
  "In Review",
  "Approved",
  "Rejected",
  "Published",
  "Superseded",
  "Archived",
];

export const CONFIDENTIALITY_OPTIONS: ConfidentialityLevel[] = [
  "Public",
  "Internal",
  "Confidential",
  "Restricted",
];

export const STATUS_LABEL_ID: Record<DocumentStatus, string> = {
  Draft: "Draft",
  "In Review": "In Review",
  Approved: "Disetujui",
  Rejected: "Perlu Revisi",
  Published: "Dipublikasikan",
  Superseded: "Digantikan",
  Archived: "Arsip",
};

export const STATUS_TONE_CLASS: Record<DocumentStatus, string> = {
  Draft: "text-muted-foreground",
  "In Review": "text-amber-700 dark:text-amber-400",
  Approved: "text-blue-700 dark:text-blue-400",
  Rejected: "text-rose-700 dark:text-rose-400",
  Published: "text-emerald-700 dark:text-emerald-400",
  Superseded: "text-muted-foreground",
  Archived: "text-muted-foreground",
};

export function formatDocDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDocDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function isExpiringWithin30Days(doc: DocumentItem): boolean {
  if (doc.status !== "Published" || !doc.expiryDate) return false;
  const t = new Date(doc.expiryDate).getTime();
  if (Number.isNaN(t)) return false;
  const now = Date.now();
  return t >= now && t <= now + 30 * 86400000;
}

export function sortDocuments(
  docs: DocumentItem[],
  sortBy: DocumentSortBy
): DocumentItem[] {
  const copy = [...docs];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "number_asc") {
      const na = a.metadata.documentNumber || "";
      const nb = b.metadata.documentNumber || "";
      return na.localeCompare(nb, "id");
    }
    if (sortBy === "expiry_asc") {
      const ta = a.expiryDate ? new Date(a.expiryDate).getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.expiryDate ? new Date(b.expiryDate).getTime() : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    }
    // updated_desc
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildDocumentMarkdownExport(
  doc: DocumentItem,
  version: DocumentVersion | null,
  categoryName: string,
  folderName: string
): string {
  const lines = [
    `# ${doc.title}`,
    "",
    `- Nomor Dokumen: ${doc.metadata.documentNumber || "-"}`,
    `- Status: ${STATUS_LABEL_ID[doc.status]}`,
    `- Versi Aktif: v${version?.versionNumber || "0.1"}`,
    `- Kategori: ${categoryName}`,
    `- Folder: ${folderName}`,
    `- Departemen: ${doc.metadata.department || "-"}`,
    `- Kerahasiaan: ${doc.confidentiality}`,
    `- Pemilik: ${doc.ownerName}`,
    `- Berlaku: ${formatDocDate(doc.effectiveDate)} — Kedaluwarsa: ${formatDocDate(doc.expiryDate)}`,
    doc.tags.length > 0 ? `- Tag: ${doc.tags.join(", ")}` : null,
    "",
    doc.description ? `> ${doc.description}\n` : null,
    version?.content || "(Belum ada konten)",
  ].filter((l): l is string => l !== null);

  return lines.join("\n");
}

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/rawStorage)
export function createDocumentsSimulationBundle(): DocumentsBundle {
  const documents: DocumentItem[] = [
    {
      id: "sim-doc-1",
      title: "Pedoman Produksi Editorial & Standar Gaya Bahasa",
      description:
        "Acuan penulisan naskah, struktur tajuk, kutipan sumber, dan daftar periksa prapublikasi untuk seluruh kanal konten.",
      documentType: "cat-guideline",
      status: "Published",
      currentVersionId: "sim-ver-1-10",
      ownerId: "sim-u1",
      ownerName: "Nadia Kartika",
      folderId: "fld-ops",
      tags: ["Editorial", "Publikasi", "Gaya Bahasa"],
      metadata: {
        author: "Nadia Kartika",
        department: "Editorial & Konten",
        documentNumber: "DOC/2026/ED-014",
        confidentiality: "Internal",
        effectiveDate: "2026-10-01",
        expiryDate: "2027-10-01",
      },
      effectiveDate: "2026-10-01",
      expiryDate: "2027-10-01",
      confidentiality: "Internal",
      createdAt: "2026-09-18T08:00:00.000Z",
      updatedAt: "2026-11-28T10:15:00.000Z",
      publishedAt: "2026-10-01T09:00:00.000Z",
    },
    {
      id: "sim-doc-2",
      title: "SOP Serah Terima Aset Desain & Lisensi Tipografi",
      description:
        "Prosedur pemeriksaan format berkas, atribusi font komersial, dan arsip master sebelum aset diserahkan ke tim produksi.",
      documentType: "cat-sop",
      status: "In Review",
      currentVersionId: "sim-ver-2-02",
      ownerId: "sim-u2",
      ownerName: "Raka Pradipta",
      folderId: "fld-ops",
      tags: ["SOP", "Desain", "Lisensi"],
      metadata: {
        author: "Raka Pradipta",
        department: "Studio Desain",
        documentNumber: "DOC/2026/DS-021",
        confidentiality: "Internal",
        effectiveDate: "2026-12-15",
        expiryDate: "2027-12-15",
      },
      effectiveDate: "2026-12-15",
      expiryDate: "2027-12-15",
      confidentiality: "Internal",
      createdAt: "2026-11-12T11:30:00.000Z",
      updatedAt: "2026-12-03T14:20:00.000Z",
    },
    {
      id: "sim-doc-3",
      title: "Perjanjian Lisensi Kontributor & Hak Cipta Media",
      description:
        "Templat kontrak penggunaan karya fotografi, ilustrasi, dan audio bersama kreator eksternal.",
      documentType: "cat-contract",
      status: "Approved",
      currentVersionId: "sim-ver-3-09",
      ownerId: "sim-u3",
      ownerName: "Dina Larasati",
      folderId: "fld-legal",
      tags: ["Hukum", "Hak Cipta", "Kontributor"],
      metadata: {
        author: "Dina Larasati",
        department: "Legal & Kepatuhan",
        documentNumber: "DOC/2026/LG-008",
        confidentiality: "Confidential",
        effectiveDate: "2026-12-10",
        expiryDate: "2028-12-10",
      },
      effectiveDate: "2026-12-10",
      expiryDate: "2028-12-10",
      confidentiality: "Confidential",
      createdAt: "2026-11-02T09:00:00.000Z",
      updatedAt: "2026-12-04T09:45:00.000Z",
    },
    {
      id: "sim-doc-4",
      title: "Draf Panduan Aksesibilitas Warna & Kontras Antarmuka",
      description:
        "Rancangan standar kontras WCAG AA untuk mode terang dan gelap pada seluruh modul publikasi digital.",
      documentType: "cat-policy",
      status: "Draft",
      currentVersionId: "sim-ver-4-01",
      ownerId: "sim-u2",
      ownerName: "Raka Pradipta",
      folderId: "fld-it",
      tags: ["Aksesibilitas", "UI", "Mode Gelap"],
      metadata: {
        author: "Raka Pradipta",
        department: "Produk Digital",
        documentNumber: "DOC/2026/UI-032",
        confidentiality: "Internal",
      },
      confidentiality: "Internal",
      createdAt: "2026-12-01T15:10:00.000Z",
      updatedAt: "2026-12-05T16:40:00.000Z",
    },
    {
      id: "sim-doc-5",
      title: "Laporan Evaluasi Kualitas Arsip Media Kuartal II",
      description:
        "Ringkasan audit kelengkapan metadata, penamaan berkas, dan retensi cadangan produksi semester pertama.",
      documentType: "cat-report",
      status: "Archived",
      currentVersionId: "sim-ver-5-10",
      ownerId: "sim-u1",
      ownerName: "Nadia Kartika",
      folderId: "fld-ops",
      tags: ["Audit", "Arsip"],
      metadata: {
        author: "Nadia Kartika",
        department: "Operasional & Mutu",
        documentNumber: "DOC/2026/AU-004",
        confidentiality: "Restricted",
        effectiveDate: "2026-07-01",
        expiryDate: "2026-11-01",
      },
      effectiveDate: "2026-07-01",
      expiryDate: "2026-11-01",
      confidentiality: "Restricted",
      createdAt: "2026-06-25T10:00:00.000Z",
      updatedAt: "2026-11-05T11:00:00.000Z",
      publishedAt: "2026-07-01T08:00:00.000Z",
      archivedAt: "2026-11-05T11:00:00.000Z",
    },
  ];

  const versions: DocumentVersion[] = [
    {
      id: "sim-ver-1-10",
      documentId: "sim-doc-1",
      versionNumber: "1.0",
      content:
        "## 1. Prinsip Penulisan\nGunakan kalimat aktif, istilah Indonesia baku, dan hindari jargon yang tidak perlu.\n\n## 2. Struktur Naskah\nSetiap dokumen wajib mencantumkan tujuan, ruang lingkup, serta penanggung jawab pembaruan.\n\n## 3. Pemeriksaan Prapublikasi\nPastikan seluruh tautan, angka tabular, dan atribusi sumber sudah diverifikasi sebelum diterbitkan.",
      status: "published",
      changeSummary: "Pengesahan edisi perdana panduan editorial",
      createdBy: "Nadia Kartika",
      approvedBy: "Dewi Santoso",
      createdAt: "2026-09-28T14:00:00.000Z",
      publishedAt: "2026-10-01T09:00:00.000Z",
    },
    {
      id: "sim-ver-1-01",
      documentId: "sim-doc-1",
      versionNumber: "0.1",
      content:
        "## 1. Draf Awal Prinsip Penulisan\nKerangka awal standar penulisan kanal internal dan publik.",
      status: "superseded",
      changeSummary: "Draf awal untuk masukan tim",
      createdBy: "Nadia Kartika",
      createdAt: "2026-09-18T08:00:00.000Z",
    },
    {
      id: "sim-ver-2-02",
      documentId: "sim-doc-2",
      versionNumber: "0.2",
      content:
        "## 1. Tujuan\nMenjamin seluruh aset visual memiliki berkas sumber lengkap dan lisensi tipografi terdokumentasi.\n\n## 2. Daftar Periksa Serah Terima\n- Berkas master SVG/PNG resolusi tinggi.\n- Bukti lisensi font komersial aktif.\n- Catatan pemakaian warna mode terang dan gelap.\n\n## 3. Penanggung Jawab\nLead Designer memverifikasi kelengkapan sebelum status diubah menjadi Approved.",
      status: "in_review",
      changeSummary: "Penambahan daftar periksa lisensi font dan varian mode gelap",
      createdBy: "Raka Pradipta",
      createdAt: "2026-12-03T14:20:00.000Z",
    },
    {
      id: "sim-ver-3-09",
      documentId: "sim-doc-3",
      versionNumber: "0.9",
      content:
        "## 1. Ruang Lingkup Lisensi\nMengatur hak pakai komersial dan non-eksklusif atas karya media yang diserahkan kontributor.\n\n## 2. Atribusi & Jangka Waktu\nKredit pencipta dicantumkan pada halaman publikasi sesuai kesepakatan tertulis.",
      status: "approved",
      changeSummary: "Finalisasi klausul atribusi sesuai masukan tim legal",
      createdBy: "Dina Larasati",
      approvedBy: "Budi Hartono",
      createdAt: "2026-12-04T09:45:00.000Z",
    },
    {
      id: "sim-ver-4-01",
      documentId: "sim-doc-4",
      versionNumber: "0.1",
      content:
        "## 1. Target Kontras\nTeks utama minimal rasio 4.5:1 dan teks besar minimal 3:1 pada tema terang maupun gelap.\n\n## 2. Penanda Status Non-Warna\nSetiap status wajib didampingi label teks eksplisit atau ikon agar ramah buta warna.",
      status: "draft",
      changeSummary: "Draf awal panduan kontras antarmuka",
      createdBy: "Raka Pradipta",
      createdAt: "2026-12-05T16:40:00.000Z",
    },
    {
      id: "sim-ver-5-10",
      documentId: "sim-doc-5",
      versionNumber: "1.0",
      content:
        "## 1. Ringkasan Audit\nTingkat kelengkapan metadata arsip mencapai 94% pada akhir kuartal kedua.\n\n## 2. Rekomendasi\nStandarkan format penamaan nomor dokumen lintas divisi.",
      status: "published",
      changeSummary: "Laporan final audit kuartal II",
      createdBy: "Nadia Kartika",
      createdAt: "2026-07-01T08:00:00.000Z",
      publishedAt: "2026-07-01T08:00:00.000Z",
    },
  ];

  const assignments = [
    {
      id: "sim-asg-1",
      documentId: "sim-doc-2",
      versionId: "sim-ver-2-02",
      reviewerId: "sim-rev-1",
      reviewerName: "Dewi Santoso (Operasional & Mutu)",
      role: "approver" as const,
      status: "pending" as const,
    },
    {
      id: "sim-asg-2",
      documentId: "sim-doc-3",
      versionId: "sim-ver-3-09",
      reviewerId: "sim-rev-2",
      reviewerName: "Budi Hartono (Legal Lead)",
      role: "approver" as const,
      status: "approved" as const,
      comment: "Klausul hak cipta sudah sesuai, siap dipublikasikan.",
      respondedAt: "2026-12-04T09:45:00.000Z",
    },
  ];

  const comments = [
    {
      id: "sim-cmt-1",
      documentId: "sim-doc-2",
      versionId: "sim-ver-2-02",
      userId: "sim-u1",
      userName: "Nadia Kartika",
      content:
        "Mohon tambahkan batas ukuran berkas maksimum untuk lampiran PDF cetak.",
      createdAt: "2026-12-03T16:05:00.000Z",
    },
  ];

  const activities = [
    {
      id: "sim-act-1",
      documentId: "sim-doc-1",
      type: "published" as const,
      description:
        "Dokumen versi 1.0 disahkan dan berlaku resmi (Dipublikasikan).",
      createdAt: "2026-10-01T09:00:00.000Z",
    },
    {
      id: "sim-act-2",
      documentId: "sim-doc-2",
      type: "submitted_review" as const,
      description:
        "Diajukan untuk peninjauan kepada Dewi Santoso (Operasional & Mutu).",
      createdAt: "2026-12-03T14:25:00.000Z",
    },
    {
      id: "sim-act-3",
      documentId: "sim-doc-3",
      type: "approved" as const,
      description: "Dokumen disetujui oleh Budi Hartono (Legal Lead).",
      createdAt: "2026-12-04T09:45:00.000Z",
    },
    {
      id: "sim-act-4",
      documentId: "sim-doc-4",
      type: "created" as const,
      description:
        'Membuat dokumen baru: "Draf Panduan Aksesibilitas Warna & Kontras Antarmuka" (v0.1 Draft).',
      createdAt: "2026-12-01T15:10:00.000Z",
    },
    {
      id: "sim-act-5",
      documentId: "sim-doc-5",
      type: "archived" as const,
      description: "Memindahkan dokumen ke arsip setelah periode audit selesai.",
      createdAt: "2026-11-05T11:00:00.000Z",
    },
  ];

  return { documents, versions, assignments, comments, activities };
}
