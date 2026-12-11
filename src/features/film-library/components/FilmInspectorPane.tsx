import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
  FILM_STATUS_TONE,
  buildFilmMarkdownNotes,
  createFilmId,
  formatFilmDate,
  formatRuntime,
} from "../filmLibraryUtils";

interface FilmInspectorPaneProps {
  film: FilmRecord;
  onClose: () => void;
  onUpdate: (updated: FilmRecord) => void;
  onDuplicate: (film: FilmRecord) => void;
  onDelete: (id: string) => void;
}

type InspectorTab = "details" | "scenes";

export const FilmInspectorPane: React.FC<FilmInspectorPaneProps> = ({
  film,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>("details");
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Edit form fields
  const [title, setTitle] = useState(film.title);
  const [year, setYear] = useState(String(film.year));
  const [director, setDirector] = useState(film.director);
  const [genre, setGenre] = useState<FilmGenre>(film.genre);
  const [format, setFormat] = useState<FilmFormat>(film.format);
  const [platform, setPlatform] = useState<FilmPlatform>(film.platform);
  const [status, setStatus] = useState<FilmStatus>(film.status);
  const [runtimeMinutes, setRuntimeMinutes] = useState(
    film.runtimeMinutes > 0 ? String(film.runtimeMinutes) : ""
  );
  const [ratingText, setRatingText] = useState(
    film.rating !== null ? String(film.rating) : ""
  );
  const [tagsText, setTagsText] = useState(film.tags.join(", "));
  const [synopsis, setSynopsis] = useState(film.synopsis);
  const [takeaway, setTakeaway] = useState(film.takeaway);
  const [editError, setEditError] = useState<string | null>(null);

  // Scene note input
  const [newTimecode, setNewTimecode] = useState("");
  const [newSceneNote, setNewSceneNote] = useState("");
  const [sceneError, setSceneError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setEditError(null);
    setSceneError(null);
    setTitle(film.title);
    setYear(String(film.year));
    setDirector(film.director);
    setGenre(film.genre);
    setFormat(film.format);
    setPlatform(film.platform);
    setStatus(film.status);
    setRuntimeMinutes(film.runtimeMinutes > 0 ? String(film.runtimeMinutes) : "");
    setRatingText(film.rating !== null ? String(film.rating) : "");
    setTagsText(film.tags.join(", "));
    setSynopsis(film.synopsis);
    setTakeaway(film.takeaway);
    setNewTimecode("");
    setNewSceneNote("");
  }, [film.id, film.updatedAt]);

  const handleQuickStatus = (nextStatus: FilmStatus) => {
    const now = new Date().toISOString();
    onUpdate({
      ...film,
      status: nextStatus,
      watchedAt:
        nextStatus === "Selesai"
          ? film.watchedAt || now.slice(0, 10)
          : film.watchedAt,
      updatedAt: now,
    });
  };

  const handleQuickRating = (raw: string) => {
    setRatingText(raw);
    const trimmed = raw.trim();
    if (trimmed === "") {
      onUpdate({ ...film, rating: null, updatedAt: new Date().toISOString() });
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 10) {
      onUpdate({
        ...film,
        rating: Math.round(parsed * 10) / 10,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setEditError("Judul minimal 2 karakter.");
      return;
    }
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1888 || parsedYear > 2100) {
      setEditError("Tahun rilis harus antara 1888 hingga 2100.");
      return;
    }
    const parsedRuntime = runtimeMinutes.trim() === "" ? 0 : Number(runtimeMinutes);
    if (Number.isNaN(parsedRuntime) || parsedRuntime < 0 || parsedRuntime > 10000) {
      setEditError("Durasi harus angka menit yang valid.");
      return;
    }
    let parsedRating: number | null = null;
    if (ratingText.trim() !== "") {
      const r = Number(ratingText);
      if (Number.isNaN(r) || r < 1 || r > 10) {
        setEditError("Rating harus antara 1.0 hingga 10.0, atau kosongkan.");
        return;
      }
      parsedRating = Math.round(r * 10) / 10;
    }

    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const now = new Date().toISOString();
    onUpdate({
      ...film,
      title: cleanTitle,
      year: parsedYear,
      director: director.trim(),
      genre,
      format,
      platform,
      status,
      runtimeMinutes: Math.round(parsedRuntime),
      rating: parsedRating,
      tags: parsedTags,
      synopsis: synopsis.trim(),
      takeaway: takeaway.trim(),
      watchedAt:
        status === "Selesai" ? film.watchedAt || now.slice(0, 10) : film.watchedAt,
      updatedAt: now,
    });
    setEditError(null);
    setIsEditing(false);
  };

  const handleAddSceneNote = (e: React.FormEvent) => {
    e.preventDefault();
    const note = newSceneNote.trim();
    if (note.length < 2) {
      setSceneError("Catatan adegan tidak boleh kosong.");
      return;
    }
    const timecode = newTimecode.trim() || "00:00:00";
    onUpdate({
      ...film,
      sceneNotes: [
        ...film.sceneNotes,
        { id: createFilmId("scene"), timecode, note },
      ],
      updatedAt: new Date().toISOString(),
    });
    setNewTimecode("");
    setNewSceneNote("");
    setSceneError(null);
  };

  const handleRemoveSceneNote = (noteId: string) => {
    onUpdate({
      ...film,
      sceneNotes: film.sceneNotes.filter((s) => s.id !== noteId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDownloadMarkdown = () => {
    const markdown = buildFilmMarkdownNotes(film);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = film.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "film-notes"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Inspektor Detail Film"
      className="w-full lg:w-[440px] shrink-0 border-l border-border bg-card flex flex-col min-h-0"
    >
      {/* Inspector Top Bar */}
      <div className="shrink-0 px-4 py-3 border-b border-border flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-1.5"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Daftar
          </button>
          <div className="flex items-baseline gap-1.5 min-w-0">
            <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
              {film.title}
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums shrink-0">
              ({film.year})
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span>{film.director || "Sutradara belum dicatat"}</span>
            <span className="mx-1.5">·</span>
            <span className={cn("font-medium", FILM_STATUS_TONE[film.status])}>
              {film.status}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...film,
                isFavorite: !film.isFavorite,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={film.isFavorite ? "Hapus dari favorit" : "Tandai favorit"}
            className={cn(
              "p-1.5 rounded-md border border-transparent hover:bg-muted transition-colors",
              film.isFavorite
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Star
              className={cn("w-4 h-4", film.isFavorite && "fill-current")}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup inspektor"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="shrink-0 px-4 border-b border-border flex items-center gap-4">
        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={cn(
            "py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors",
            activeTab === "details"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Rincian & Catatan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("scenes")}
          className={cn(
            "py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors tabular-nums",
            activeTab === "scenes"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Catatan Adegan ({film.sceneNotes.length})
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {activeTab === "details" ? (
          isEditing ? (
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              {editError && (
                <p className="text-xs text-destructive bg-destructive/10 px-2.5 py-1.5 rounded">
                  {editError}
                </p>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Judul *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Sutradara
                  </label>
                  <input
                    type="text"
                    value={director}
                    onChange={(e) => setDirector(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Tahun Rilis *
                  </label>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Format
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as FilmFormat)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {FILM_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Genre
                  </label>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value as FilmGenre)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {FILM_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as FilmPlatform)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {FILM_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FilmStatus)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {FILM_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Durasi (menit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={runtimeMinutes}
                    onChange={(e) => setRuntimeMinutes(e.target.value)}
                    placeholder="cth. 98"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Skor (1–10, opsional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={10}
                    value={ratingText}
                    onChange={(e) => setRatingText(e.target.value)}
                    placeholder="Kosongkan jika belum"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Tag (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="sinematografi, tipografi, editing"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Sinopsis Singkat
                </label>
                <textarea
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Catatan Produksi & Pembelajaran
                </label>
                <textarea
                  rows={3}
                  value={takeaway}
                  onChange={(e) => setTakeaway(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditError(null);
                  }}
                  className="px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Quick Status & Rating Controls */}
              <div className="space-y-3 pb-4 border-b border-border/70">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status Tontonan
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FILM_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleQuickStatus(s)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors",
                          film.status === s
                            ? "border-foreground bg-foreground text-background font-medium"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label
                    htmlFor="inspector-quick-rating"
                    className="text-xs text-muted-foreground"
                  >
                    Skor Pribadi (1.0 – 10.0)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="inspector-quick-rating"
                      type="number"
                      step="0.1"
                      min={1}
                      max={10}
                      value={ratingText}
                      onChange={(e) => handleQuickRating(e.target.value)}
                      placeholder="—"
                      className="w-20 px-2 py-1 text-xs text-right rounded border border-border bg-background text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-foreground"
                    />
                    <span className="text-xs text-muted-foreground">/10</span>
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-border/70">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Format</dt>
                  <dd className="text-foreground font-medium mt-0.5">{film.format}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Genre</dt>
                  <dd className="text-foreground font-medium mt-0.5">{film.genre}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Platform</dt>
                  <dd className="text-foreground font-medium mt-0.5">{film.platform}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Durasi</dt>
                  <dd className="text-foreground font-medium mt-0.5 tabular-nums">
                    {formatRuntime(film.runtimeMinutes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Tanggal Selesai</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatFilmDate(film.watchedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Diperbarui</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatFilmDate(film.updatedAt)}
                  </dd>
                </div>
                {film.tags.length > 0 && (
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">Tag Referensi</dt>
                    <dd className="text-foreground mt-0.5">
                      {film.tags.join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Synopsis & Takeaway */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Sinopsis Singkat
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {film.synopsis || "Belum ada sinopsis yang dicatat."}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Catatan Produksi & Pembelajaran
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {film.takeaway || "Belum ada catatan produksi atau pembelajaran."}
                  </p>
                </div>
              </div>
            </>
          )
        ) : (
          /* Scene Notes Tab */
          <div className="space-y-4">
            <form onSubmit={handleAddSceneNote} className="space-y-2.5 pb-4 border-b border-border/70">
              <div className="flex items-center gap-2">
                <div className="relative w-28 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={newTimecode}
                    onChange={(e) => setNewTimecode(e.target.value)}
                    placeholder="00:12:40"
                    aria-label="Timecode adegan"
                    className="w-full pl-8 pr-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Catatan
                </button>
              </div>
              <textarea
                rows={2}
                value={newSceneNote}
                onChange={(e) => setNewSceneNote(e.target.value)}
                placeholder="Catat komposisi kamera, pencahayaan, pacing editing, atau dialog kunci..."
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
              />
              {sceneError && (
                <p className="text-xs text-destructive">{sceneError}</p>
              )}
            </form>

            {film.sceneNotes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada catatan adegan ber-timecode untuk judul ini.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {film.sceneNotes.map((scene) => (
                  <li
                    key={scene.id}
                    className="py-2.5 flex items-start justify-between gap-3 group"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                        {scene.timecode || "00:00:00"}
                      </span>
                      <p className="text-xs text-foreground leading-relaxed break-words">
                        {scene.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSceneNote(scene.id)}
                      aria-label="Hapus catatan adegan"
                      className="p-1 rounded text-muted-foreground/50 hover:text-destructive transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="shrink-0 px-4 py-3 border-t border-border bg-background/60 space-y-2">
        {confirmDelete ? (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-destructive font-medium">
              Hapus judul ini secara permanen?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 rounded border border-border text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onDelete(film.id)}
                className="px-2.5 py-1 rounded bg-destructive text-destructive-foreground font-medium"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("details");
                  setIsEditing((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                {isEditing ? "Tutup Sunting" : "Sunting"}
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(film)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title="Duplikat judul"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplikat
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title="Unduh catatan (.md)"
              >
                <Download className="w-3.5 h-3.5" />
                .md
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  handleQuickStatus(
                    film.status === "Arsip" ? "Watchlist" : "Arsip"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title={film.status === "Arsip" ? "Pulihkan dari arsip" : "Arsipkan"}
              >
                {film.status === "Arsip" ? (
                  <ArchiveRestore className="w-3.5 h-3.5" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                aria-label="Hapus judul"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
