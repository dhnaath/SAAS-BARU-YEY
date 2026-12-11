import React, { useState } from "react";
import { X } from "lucide-react";
import {
  FilmFormat,
  FilmGenre,
  FilmPlatform,
  FilmRecord,
  FilmStatus,
} from "../types";
import {
  FILM_FORMATS,
  FILM_GENRES,
  FILM_PLATFORMS,
  FILM_STATUSES,
  createFilmId,
} from "../filmLibraryUtils";

interface CreateFilmModalProps {
  onClose: () => void;
  onCreate: (film: FilmRecord) => void;
}

export const CreateFilmModal: React.FC<CreateFilmModalProps> = ({
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [director, setDirector] = useState("");
  const [genre, setGenre] = useState<FilmGenre>("Dokumenter");
  const [format, setFormat] = useState<FilmFormat>("Film Panjang");
  const [platform, setPlatform] = useState<FilmPlatform>("Netflix");
  const [status, setStatus] = useState<FilmStatus>("Watchlist");
  const [runtimeMinutes, setRuntimeMinutes] = useState("");
  const [ratingText, setRatingText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [takeaway, setTakeaway] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError("Judul film atau serial minimal 2 karakter.");
      return;
    }

    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1888 || parsedYear > 2100) {
      setError("Tahun rilis harus antara 1888 hingga 2100.");
      return;
    }

    const parsedRuntime =
      runtimeMinutes.trim() === "" ? 0 : Number(runtimeMinutes);
    if (Number.isNaN(parsedRuntime) || parsedRuntime < 0 || parsedRuntime > 10000) {
      setError("Durasi harus angka menit yang valid.");
      return;
    }

    let parsedRating: number | null = null;
    if (ratingText.trim() !== "") {
      const r = Number(ratingText);
      if (Number.isNaN(r) || r < 1 || r > 10) {
        setError("Skor harus antara 1.0 hingga 10.0, atau kosongkan.");
        return;
      }
      parsedRating = Math.round(r * 10) / 10;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const now = new Date().toISOString();
    onCreate({
      id: createFilmId("film"),
      title: cleanTitle,
      year: parsedYear,
      director: director.trim(),
      genre,
      format,
      status,
      platform,
      runtimeMinutes: Math.round(parsedRuntime),
      rating: parsedRating,
      isFavorite: false,
      tags,
      synopsis: synopsis.trim(),
      takeaway: takeaway.trim(),
      sceneNotes: [],
      watchedAt: status === "Selesai" ? now.slice(0, 10) : undefined,
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 bg-background/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-film-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div>
            <h2
              id="create-film-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Judul ke Film Library
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat film, dokumenter, atau serial beserta konteks produksinya.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
          {error && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Judul *
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Rams, Abstract: The Art of Design"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Sutradara / Kreator
              </label>
              <input
                type="text"
                value={director}
                onChange={(e) => setDirector(e.target.value)}
                placeholder="cth. Gary Hustwit"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tahun Rilis *
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as FilmFormat)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {FILM_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as FilmGenre)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {FILM_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as FilmPlatform)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {FILM_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FilmStatus)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {FILM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Durasi (menit)
              </label>
              <input
                type="number"
                min={0}
                value={runtimeMinutes}
                onChange={(e) => setRuntimeMinutes(e.target.value)}
                placeholder="cth. 84"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Skor (1–10, opsional)
              </label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={10}
                value={ratingText}
                onChange={(e) => setRatingText(e.target.value)}
                placeholder="Kosongkan jika Watchlist"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Tag Referensi (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="sinematografi, tipografi, tata-suara"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Sinopsis Singkat
            </label>
            <textarea
              rows={2}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Ringkasan tema atau premis utama..."
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Catatan Produksi & Pembelajaran
            </label>
            <textarea
              rows={2}
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="Aspek visual, ritme editing, atau pelajaran yang ingin dicatat..."
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
            >
              Simpan Judul
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
