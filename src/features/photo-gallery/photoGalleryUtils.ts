import {
  PhotoAlbum,
  PhotoExif,
  PhotoRecord,
  PhotoSortBy,
  PhotoUsageStatus,
} from "./types";

export const PHOTO_ALBUMS: PhotoAlbum[] = [
  "Arsitektur",
  "Studio & Editorial",
  "Site Visit",
  "Retail",
  "Corporate",
  "Event",
];

export const PHOTO_STATUSES: PhotoUsageStatus[] = [
  "Siap Pakai",
  "Kurasi",
  "Arsip",
];

export const PHOTO_STATUS_TONE: Record<PhotoUsageStatus, string> = {
  "Siap Pakai": "text-emerald-700 dark:text-emerald-400",
  Kurasi: "text-amber-700 dark:text-amber-400",
  Arsip: "text-muted-foreground",
};

export function createPhotoId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatPhotoDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatExifSummary(exif: PhotoExif): string {
  const parts = [
    exif.focalLength,
    exif.aperture,
    exif.shutter,
    exif.iso ? `ISO ${exif.iso}` : undefined,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "EXIF belum dicatat";
}

export function isAllowedPhotoSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  if (trimmed.startsWith("data:image/")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function sortPhotos(
  photos: PhotoRecord[],
  sortBy: PhotoSortBy
): PhotoRecord[] {
  const copy = [...photos];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "album_asc") {
      return (
        a.album.localeCompare(b.album, "id") ||
        a.title.localeCompare(b.title, "id")
      );
    }
    if (sortBy === "captured_desc") {
      const da = new Date(a.capturedDate).getTime();
      const db = new Date(b.capturedDate).getTime();
      const safeA = Number.isNaN(da) ? 0 : da;
      const safeB = Number.isNaN(db) ? 0 : db;
      return safeB - safeA || a.title.localeCompare(b.title, "id");
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildPhotoMarkdownSheet(photo: PhotoRecord): string {
  const lines = [
    `# ${photo.title}`,
    "",
    `- Album: ${photo.album} · Status: ${photo.status}`,
    `- Klien / Proyek: ${photo.client || "-"}`,
    `- Fotografer: ${photo.photographer || "-"}`,
    `- Lokasi: ${photo.location || "-"} · Tanggal: ${formatPhotoDate(photo.capturedDate)}`,
    `- Kamera & Lensa: ${[photo.exif.camera, photo.exif.lens].filter(Boolean).join(" / ") || "-"}`,
    `- EXIF: ${formatExifSummary(photo.exif)}`,
    photo.exif.resolution ? `- Resolusi: ${photo.exif.resolution}` : null,
    photo.tags.length > 0 ? `- Tag: ${photo.tags.join(", ")}` : null,
    "",
    "## Catatan & Konteks Visual",
    photo.caption || "-",
  ].filter((l): l is string => l !== null);

  return lines.join("\n") + "\n";
}

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/workspaceStorage)
export function createPhotoGallerySimulationBundle(): PhotoRecord[] {
  return [
    {
      id: "sim-photo-1",
      title: "Halaman Dalam Beton & Kayu Jati — Cahaya Sore",
      client: "Studio Arsitektur Tropis",
      album: "Arsitektur",
      status: "Siap Pakai",
      imageUrl: "/src/assets/images/photo_sim_architecture_1796833137374.jpg",
      capturedDate: "2026-11-24",
      location: "Kemang, Jakarta Selatan",
      photographer: "Rendra Mahendra",
      exif: {
        camera: "Leica Q2",
        lens: "Summilux 28mm",
        focalLength: "28mm",
        aperture: "f/5.6",
        shutter: "1/250s",
        iso: "100",
        resolution: "4736 × 3552",
      },
      isStarred: true,
      tags: ["arsitektur", "bayangan", "beton", "tropis"],
      caption:
        "Komposisi garis bayangan kisi kayu di dinding travertine pada pukul 16.30 untuk sampul monograf tahunan.",
      createdAt: "2026-11-24T10:00:00.000Z",
      updatedAt: "2026-11-29T16:15:00.000Z",
    },
    {
      id: "sim-photo-2",
      title: "Meja Kurasi Prototipe Keramik & Monograf",
      client: "Kriya & Bentuk Studio",
      album: "Studio & Editorial",
      status: "Siap Pakai",
      imageUrl: "/src/assets/images/photo_sim_studio_editorial_1796833136696.jpg",
      capturedDate: "2026-11-28",
      location: "Ciumbuleuit, Bandung",
      photographer: "Nadia Permata",
      exif: {
        camera: "Fujifilm GFX 50S II",
        lens: "GF 50mm f/3.5",
        focalLength: "50mm",
        aperture: "f/4.0",
        shutter: "1/125s",
        iso: "200",
        resolution: "5184 × 3888",
      },
      isStarred: true,
      tags: ["editorial", "keramik", "cahaya-alami", "studio"],
      caption:
        "Dokumentasi proses pengembangan bentuk keramik dan cetak uji buku katalog dengan pencahayaan jendela samping.",
      createdAt: "2026-11-28T09:15:00.000Z",
      updatedAt: "2026-12-01T14:40:00.000Z",
    },
    {
      id: "sim-photo-3",
      title: "Inspeksi Gudang Distribusi & Struktur Baja",
      client: "PT Logistik Nusantara",
      album: "Site Visit",
      status: "Kurasi",
      imageUrl: "/src/assets/images/photo_sim_site_facility_1796833137780.jpg",
      capturedDate: "2026-11-19",
      location: "Cikarang, Jawa Barat",
      photographer: "Bagas Santoso",
      exif: {
        camera: "Sony A7R V",
        lens: "FE 24-70mm GM II",
        focalLength: "24mm",
        aperture: "f/8.0",
        shutter: "1/160s",
        iso: "400",
        resolution: "6000 × 4500",
      },
      isStarred: false,
      tags: ["site-visit", "fasilitas", "logistik", "audit"],
      caption:
        "Perspektif simetris koridor rak palet untuk laporan verifikasi kapasitas operasional kuartal keempat.",
      createdAt: "2026-11-19T11:30:00.000Z",
      updatedAt: "2026-11-22T12:10:00.000Z",
    },
    {
      id: "sim-photo-4",
      title: "Ruang Pamer Flagship — Meja Travertine & Rak Oak",
      client: "Atelier Objek",
      album: "Retail",
      status: "Siap Pakai",
      imageUrl: "/src/assets/images/photo_sim_retail_interior_1796833137950.jpg",
      capturedDate: "2026-12-02",
      location: "Senopati, Jakarta",
      photographer: "Nadia Permata",
      exif: {
        camera: "Fujifilm GFX 50S II",
        lens: "GF 32-64mm f/4",
        focalLength: "35mm",
        aperture: "f/5.6",
        shutter: "1/80s",
        iso: "250",
        resolution: "5184 × 3888",
      },
      isStarred: true,
      tags: ["interior", "retail", "travertine", "flagship"],
      caption:
        "Pemotretan ruang galeri ritel sebelum pembukaan resmi untuk kebutuhan siaran pers dan halaman katalog.",
      createdAt: "2026-12-02T08:00:00.000Z",
      updatedAt: "2026-12-03T19:00:00.000Z",
    },
    {
      id: "sim-photo-5",
      title: "Panggung Simposium Desain — Tata Cahaya Auditorium",
      client: "Forum Desain Tahunan",
      album: "Event",
      status: "Arsip",
      imageUrl: "/src/assets/images/photo_sim_event_stage_1796833139276.jpg",
      capturedDate: "2026-10-14",
      location: "SCBD, Jakarta",
      photographer: "Rendra Mahendra",
      exif: {
        camera: "Leica SL2-S",
        lens: "APO-Summicron 50mm",
        focalLength: "50mm",
        aperture: "f/2.8",
        shutter: "1/125s",
        iso: "800",
        resolution: "4000 × 3000",
      },
      isStarred: false,
      tags: ["simposium", "auditorium", "panggung", "arsip"],
      caption:
        "Pengujian pencahayaan podium sebelum sesi keynote pembuka berlangsung.",
      createdAt: "2026-10-14T15:00:00.000Z",
      updatedAt: "2026-10-28T10:00:00.000Z",
    },
  ];
}
