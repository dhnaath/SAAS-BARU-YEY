import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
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
  GameCategory,
  GamePlatform,
  GameRecord,
  GameStatus,
} from "../types";
import {
  GAME_CATEGORIES,
  GAME_PLATFORMS,
  GAME_STATUSES,
  GAME_STATUS_TONE,
  buildGameMarkdownNotes,
  createGameId,
  formatGameDate,
  formatGameHours,
} from "../gamesLibraryUtils";

interface GameInspectorPaneProps {
  game: GameRecord;
  onClose: () => void;
  onUpdate: (updated: GameRecord) => void;
  onDuplicate: (game: GameRecord) => void;
  onDelete: (id: string) => void;
}

type InspectorTab = "details" | "sessions";

export const GameInspectorPane: React.FC<GameInspectorPaneProps> = ({
  game,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>("details");
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Edit form
  const [title, setTitle] = useState(game.title);
  const [studio, setStudio] = useState(game.studio);
  const [releaseYear, setReleaseYear] = useState(String(game.releaseYear));
  const [category, setCategory] = useState<GameCategory>(game.category);
  const [platform, setPlatform] = useState<GamePlatform>(game.platform);
  const [status, setStatus] = useState<GameStatus>(game.status);
  const [hoursText, setHoursText] = useState(
    game.hoursPlayed > 0 ? String(game.hoursPlayed) : ""
  );
  const [ratingText, setRatingText] = useState(
    game.rating !== null ? String(game.rating) : ""
  );
  const [tagsText, setTagsText] = useState(game.tags.join(", "));
  const [mechanicsFocus, setMechanicsFocus] = useState(game.mechanicsFocus);
  const [strategicTakeaway, setStrategicTakeaway] = useState(
    game.strategicTakeaway
  );
  const [editError, setEditError] = useState<string | null>(null);

  // Session log input
  const [sessionDate, setSessionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [sessionHours, setSessionHours] = useState("1");
  const [sessionMilestone, setSessionMilestone] = useState("");
  const [sessionNote, setSessionNote] = useState("");
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setEditError(null);
    setSessionError(null);
    setTitle(game.title);
    setStudio(game.studio);
    setReleaseYear(String(game.releaseYear));
    setCategory(game.category);
    setPlatform(game.platform);
    setStatus(game.status);
    setHoursText(game.hoursPlayed > 0 ? String(game.hoursPlayed) : "");
    setRatingText(game.rating !== null ? String(game.rating) : "");
    setTagsText(game.tags.join(", "));
    setMechanicsFocus(game.mechanicsFocus);
    setStrategicTakeaway(game.strategicTakeaway);
    setSessionMilestone("");
    setSessionNote("");
  }, [game.id, game.updatedAt]);

  const handleQuickStatus = (nextStatus: GameStatus) => {
    onUpdate({
      ...game,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleQuickRating = (raw: string) => {
    setRatingText(raw);
    const trimmed = raw.trim();
    if (trimmed === "") {
      onUpdate({ ...game, rating: null, updatedAt: new Date().toISOString() });
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 10) {
      onUpdate({
        ...game,
        rating: Math.round(parsed * 10) / 10,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setEditError("Judul game minimal 2 karakter.");
      return;
    }
    const parsedYear = Number(releaseYear);
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      setEditError("Tahun rilis harus antara 1950 hingga 2100.");
      return;
    }
    const parsedHours = hoursText.trim() === "" ? 0 : Number(hoursText);
    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 50000) {
      setEditError("Jam bermain harus angka valid.");
      return;
    }
    let parsedRating: number | null = null;
    if (ratingText.trim() !== "") {
      const r = Number(ratingText);
      if (Number.isNaN(r) || r < 1 || r > 10) {
        setEditError("Skor harus antara 1.0 hingga 10.0, atau kosongkan.");
        return;
      }
      parsedRating = Math.round(r * 10) / 10;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdate({
      ...game,
      title: cleanTitle,
      studio: studio.trim(),
      releaseYear: parsedYear,
      category,
      platform,
      status,
      hoursPlayed: Math.round(parsedHours * 10) / 10,
      rating: parsedRating,
      tags,
      mechanicsFocus: mechanicsFocus.trim(),
      strategicTakeaway: strategicTakeaway.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditError(null);
    setIsEditing(false);
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNote = sessionNote.trim();
    if (cleanNote.length < 2) {
      setSessionError("Catatan sesi tidak boleh kosong.");
      return;
    }
    const dur = Number(sessionHours);
    if (Number.isNaN(dur) || dur <= 0 || dur > 24) {
      setSessionError("Durasi sesi harus antara 0.1 hingga 24 jam.");
      return;
    }
    const roundedDur = Math.round(dur * 10) / 10;
    const now = new Date().toISOString();

    onUpdate({
      ...game,
      hoursPlayed: Math.round((game.hoursPlayed + roundedDur) * 10) / 10,
      sessionNotes: [
        {
          id: createGameId("gs"),
          date: sessionDate || now.slice(0, 10),
          durationHours: roundedDur,
          milestone: sessionMilestone.trim(),
          note: cleanNote,
        },
        ...game.sessionNotes,
      ],
      updatedAt: now,
    });
    setSessionMilestone("");
    setSessionNote("");
    setSessionError(null);
  };

  const handleRemoveSession = (sessionId: string) => {
    onUpdate({
      ...game,
      sessionNotes: game.sessionNotes.filter((s) => s.id !== sessionId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDownloadMarkdown = () => {
    const markdown = buildGameMarkdownNotes(game);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = game.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "game-notes"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Inspektor Detail Game"
      className="w-full lg:w-[440px] shrink-0 border-l border-border bg-card flex flex-col min-h-0"
    >
      {/* Inspector Header */}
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
              {game.title}
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums shrink-0">
              ({game.releaseYear})
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span>{game.studio || "Studio belum dicatat"}</span>
            <span className="mx-1.5">·</span>
            <span className={cn("font-medium", GAME_STATUS_TONE[game.status])}>
              {game.status}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...game,
                isFavorite: !game.isFavorite,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={game.isFavorite ? "Hapus dari favorit" : "Tandai favorit"}
            className={cn(
              "p-1.5 rounded-md border border-transparent hover:bg-muted transition-colors",
              game.isFavorite
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Star
              className={cn("w-4 h-4", game.isFavorite && "fill-current")}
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
          onClick={() => setActiveTab("sessions")}
          className={cn(
            "py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors tabular-nums",
            activeTab === "sessions"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Log Sesi ({game.sessionNotes.length})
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
                  Judul Game *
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
                    Studio / Desainer
                  </label>
                  <input
                    type="text"
                    value={studio}
                    onChange={(e) => setStudio(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Tahun Rilis *
                  </label>
                  <input
                    type="number"
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GameCategory)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {GAME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as GamePlatform)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {GAME_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GameStatus)}
                    className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {GAME_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Jam Main
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={hoursText}
                    onChange={(e) => setHoursText(e.target.value)}
                    placeholder="0"
                    className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Skor (1–10)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={10}
                    value={ratingText}
                    onChange={(e) => setRatingText(e.target.value)}
                    placeholder="—"
                    className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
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
                  placeholder="otomasi, turn-based, sistem"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Fokus Mekanika & Sistem
                </label>
                <textarea
                  rows={3}
                  value={mechanicsFocus}
                  onChange={(e) => setMechanicsFocus(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Pelajaran Strategis & Referensi
                </label>
                <textarea
                  rows={3}
                  value={strategicTakeaway}
                  onChange={(e) => setStrategicTakeaway(e.target.value)}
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
              {/* Quick Status & Rating */}
              <div className="space-y-3 pb-4 border-b border-border/70">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status Bermain
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GAME_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleQuickStatus(s)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors",
                          game.status === s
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
                    htmlFor="game-inspector-rating"
                    className="text-xs text-muted-foreground"
                  >
                    Skor Pribadi (1.0 – 10.0)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="game-inspector-rating"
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
                  <dt className="text-[11px] text-muted-foreground">Kategori</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {game.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Platform</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {game.platform}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Total Jam Main</dt>
                  <dd className="text-foreground font-medium mt-0.5 tabular-nums">
                    {formatGameHours(game.hoursPlayed)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Diperbarui</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatGameDate(game.updatedAt)}
                  </dd>
                </div>
                {game.tags.length > 0 && (
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">Tag Mekanika</dt>
                    <dd className="text-foreground mt-0.5">
                      {game.tags.join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Mechanics & Takeaway */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Fokus Mekanika & Sistem
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {game.mechanicsFocus ||
                      "Belum ada catatan mekanika sistem untuk game ini."}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Pelajaran Strategis & Referensi Interaktif
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {game.strategicTakeaway ||
                      "Belum ada pelajaran strategis yang dicatat."}
                  </p>
                </div>
              </div>
            </>
          )
        ) : (
          /* Session Logs Tab */
          <div className="space-y-4">
            <form
              onSubmit={handleAddSession}
              className="space-y-2.5 pb-4 border-b border-border/70"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  aria-label="Tanggal sesi"
                  className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                />
                <input
                  type="number"
                  step="0.5"
                  min={0.1}
                  max={24}
                  value={sessionHours}
                  onChange={(e) => setSessionHours(e.target.value)}
                  placeholder="Durasi (jam)"
                  aria-label="Durasi sesi dalam jam"
                  className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                />
              </div>
              <input
                type="text"
                value={sessionMilestone}
                onChange={(e) => setSessionMilestone(e.target.value)}
                placeholder="Pencapaian / fokus sesi (opsional)"
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              />
              <textarea
                rows={2}
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="Catat observasi strategi, eksperimen desain, atau keputusan kunci sesi ini..."
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
              />
              {sessionError && (
                <p className="text-xs text-destructive">{sessionError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Catat Sesi (+Jam)
                </button>
              </div>
            </form>

            {game.sessionNotes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada log sesi bermain untuk judul ini.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {game.sessionNotes.map((s) => (
                  <li
                    key={s.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 text-[11px] text-muted-foreground tabular-nums">
                        <span>{formatGameDate(s.date)}</span>
                        <span>·</span>
                        <span>{formatGameHours(s.durationHours)}</span>
                        {s.milestone && (
                          <>
                            <span>·</span>
                            <span className="text-xs font-medium text-foreground">
                              {s.milestone}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed break-words">
                        {s.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSession(s.id)}
                      aria-label="Hapus log sesi"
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
              Hapus game ini secara permanen?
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
                onClick={() => onDelete(game.id)}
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
                onClick={() => onDuplicate(game)}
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
                    game.status === "Arsip" ? "Backlog" : "Arsip"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title={
                  game.status === "Arsip"
                    ? "Pulihkan dari arsip"
                    : "Arsipkan game"
                }
              >
                {game.status === "Arsip" ? (
                  <ArchiveRestore className="w-3.5 h-3.5" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                aria-label="Hapus game"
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
