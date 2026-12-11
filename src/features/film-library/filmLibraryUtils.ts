import {
  FilmFormat,
  FilmGenre,
  FilmPlatform,
  FilmRecord,
  FilmSortBy,
  FilmStatus,
} from "./types";

export const FILM_GENRES: FilmGenre[] = [
  "Dokumenter",
  "Sinema & Drama",
  "Bisnis & Keuangan",
  "Teknologi",
  "Biografi",
  "Animasi & Visual",
  "Serial",
];

export const FILM_FORMATS: FilmFormat[] = [
  "Film Panjang",
  "Film Pendek",
  "Dokumenter",
  "Serial",
];

export const FILM_STATUSES: FilmStatus[] = [
  "Watchlist",
  "Sedang Ditonton",
  "Selesai",
  "Arsip",
];

export const FILM_PLATFORMS: FilmPlatform[] = [
  "Bioskop",
  "Netflix",
  "Apple TV+",
  "Prime Video",
  "MUBI",
  "HBO Max",
  "Arsip Lokal",
];

export const FILM_STATUS_TONE: Record<FilmStatus, string> = {
  Watchlist: "text-muted-foreground",
  "Sedang Ditonton": "text-amber-700 dark:text-amber-400",
  Selesai: "text-emerald-700 dark:text-emerald-400",
  Arsip: "text-muted-foreground",
};

export function createFilmId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatRuntime(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "—";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} mnt`;
  if (mins === 0) return `${hrs} jam`;
  return `${hrs}j ${mins}m`;
}

export function formatFilmDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function sortFilms(films: FilmRecord[], sortBy: FilmSortBy): FilmRecord[] {
  const copy = [...films];
  copy.sort((a, b) => {
    if (sortBy === "title_asc") {
      return a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "year_desc") {
      return b.year - a.year || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "rating_desc") {
      const ra = a.rating ?? -1;
      const rb = b.rating ?? -1;
      return rb - ra || a.title.localeCompare(b.title, "id");
    }
    if (sortBy === "runtime_asc") {
      const ta = a.runtimeMinutes || Number.MAX_SAFE_INTEGER;
      const tb = b.runtimeMinutes || Number.MAX_SAFE_INTEGER;
      return ta - tb;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  return copy;
}

export function buildFilmMarkdownNotes(film: FilmRecord): string {
  const lines = [
    `# ${film.title} (${film.year})`,
    "",
    `- Sutradara: ${film.director || "-"}`,
    `- Genre: ${film.genre} · Format: ${film.format}`,
    `- Status: ${film.status} · Platform: ${film.platform}`,
    `- Durasi: ${formatRuntime(film.runtimeMinutes)}`,
    `- Rating: ${film.rating !== null ? `${film.rating.toFixed(1)} / 10` : "Belum dinilai"}`,
    film.tags.length > 0 ? `- Tag: ${film.tags.join(", ")}` : null,
    "",
    "## Sinopsis Singkat",
    film.synopsis || "-",
    "",
    "## Catatan Produksi & Pembelajaran",
    film.takeaway || "-",
    "",
    "## Catatan Adegan (Timecode)",
    ...(film.sceneNotes.length > 0
      ? film.sceneNotes.map((s) => `- [${s.timecode || "00:00"}] ${s.note}`)
      : ["- Belum ada catatan adegan."]),
  ].filter((l): l is string => l !== null);

  return lines.join("\n") + "\n";
}

// Ephemeral in-memory simulation dataset (NEVER written to localStorage/workspaceStorage)
export function createFilmLibrarySimulationBundle(): FilmRecord[] {
  return [
    {
      id: "sim-film-1",
      title: "Abstract: The Art of Design — Paula Scher",
      year: 2017,
      director: "Richard Press",
      genre: "Dokumenter",
      format: "Dokumenter",
      status: "Selesai",
      platform: "Netflix",
      runtimeMinutes: 42,
      rating: 9.2,
      isFavorite: true,
      tags: ["tipografi", "identitas", "grafis"],
      synopsis:
        "Eksplorasi proses kreatif tipografi ekspresif, sistem identitas institusi budaya, dan keberanian mengambil keputusan visual besar.",
      takeaway:
        "Perhatikan transisi kamera makro ke sketsa tangan dan bagaimana ritme wawancara diselang-seling dengan grafis gerak yang bersih.",
      sceneNotes: [
        {
          id: "sim-sn-1",
          timecode: "00:06:15",
          note: "Komposisi tipografi ruang publik dengan kontras warna primer tinggi.",
        },
        {
          id: "sim-sn-2",
          timecode: "00:24:40",
          note: "Teknik bercerita visual saat membandingkan sketsa awal dan hasil akhir di gedung teater.",
        },
      ],
      watchedAt: "2026-11-20",
      createdAt: "2026-11-10T08:00:00.000Z",
      updatedAt: "2026-11-20T19:30:00.000Z",
    },
    {
      id: "sim-film-2",
      title: "Rams",
      year: 2018,
      director: "Gary Hustwit",
      genre: "Dokumenter",
      format: "Film Panjang",
      status: "Selesai",
      platform: "MUBI",
      runtimeMinutes: 74,
      rating: 9.0,
      isFavorite: true,
      tags: ["desain-industri", "minimalis", "prinsip"],
      synopsis:
        "Potret intim desainer industri Dieter Rams mengenai sepuluh prinsip desain yang baik, keberlanjutan produk, dan penolakan terhadap kebisingan visual.",
      takeaway:
        "Pengambilan gambar statis berbingkai tenang memperkuat pesan 'less, but better' tanpa perlu efek dramatis berlebihan.",
      sceneNotes: [
        {
          id: "sim-sn-3",
          timecode: "00:14:10",
          note: "Pencahayaan alami lembut pada ruang kerja studio arsip produk.",
        },
      ],
      watchedAt: "2026-11-27",
      createdAt: "2026-11-22T10:15:00.000Z",
      updatedAt: "2026-11-27T21:00:00.000Z",
    },
    {
      id: "sim-film-3",
      title: "The Social Network",
      year: 2010,
      director: "David Fincher",
      genre: "Teknologi",
      format: "Film Panjang",
      status: "Sedang Ditonton",
      platform: "Prime Video",
      runtimeMinutes: 120,
      rating: 8.8,
      isFavorite: false,
      tags: ["dialog", "editing", "pacing"],
      synopsis:
        "Kronik pertumbuhan cepat sebuah jejaring digital kampus dan konflik kepemilikan yang mengikuti skalabilitas produk.",
      takeaway:
        "Referensi kuat untuk ritme penyuntingan dialog padat dan gradasi warna malam hari yang konsisten sepanjang babak.",
      sceneNotes: [
        {
          id: "sim-sn-4",
          timecode: "00:02:05",
          note: "Pembukaan dialog cepat dua karakter dengan potongan shot-reverse-shot presisi.",
        },
      ],
      createdAt: "2026-11-29T14:00:00.000Z",
      updatedAt: "2026-12-03T16:40:00.000Z",
    },
    {
      id: "sim-film-4",
      title: "Jiro Dreams of Sushi",
      year: 2011,
      director: "David Gelb",
      genre: "Biografi",
      format: "Dokumenter",
      status: "Watchlist",
      platform: "Apple TV+",
      runtimeMinutes: 81,
      rating: null,
      isFavorite: false,
      tags: ["kriya", "disiplin", "sinematografi"],
      synopsis:
        "Studi dedikasi jangka panjang atas detail kerajinan, repetisi terukur, dan standar kualitas tanpa kompromi.",
      takeaway:
        "Ditandai untuk referensi urutan B-roll detail tangan, tata suara ruang, dan penuturan profil tokoh.",
      sceneNotes: [],
      createdAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-04T08:20:00.000Z",
    },
    {
      id: "sim-film-5",
      title: "Helvetica",
      year: 2007,
      director: "Gary Hustwit",
      genre: "Dokumenter",
      format: "Film Panjang",
      status: "Arsip",
      platform: "Arsip Lokal",
      runtimeMinutes: 80,
      rating: 8.4,
      isFavorite: false,
      tags: ["tipografi", "sejarah", "kota"],
      synopsis:
        "Dokumenter tentang perjalanan satu rupa huruf modernis dan pengaruhnya terhadap papan petunjuk kota serta identitas perusahaan global.",
      takeaway:
        "Arsip referensi sesi pelatihan tipografi dasar tahun sebelumnya.",
      sceneNotes: [],
      watchedAt: "2026-08-12",
      createdAt: "2026-08-05T11:00:00.000Z",
      updatedAt: "2026-10-15T12:00:00.000Z",
    },
  ];
}
