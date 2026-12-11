import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Bookmark,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PodcastCategory,
  PodcastEpisodeRecord,
  PodcastPlatform,
  PodcastStatus,
} from "../types";
import {
  PODCAST_CATEGORIES,
  PODCAST_PLATFORMS,
  PODCAST_STATUSES,
  PODCAST_STATUS_TONE,
  buildEpisodeMarkdownNotes,
  computePodcastProgress,
  createPodcastId,
  formatPodcastDate,
  formatPodcastDuration,
  isValidHttpUrl,
} from "../podcastLibraryUtils";

interface PodcastInspectorPaneProps {
  episode: PodcastEpisodeRecord;
  onClose: () => void;
  onUpdate: (updated: PodcastEpisodeRecord) => void;
  onDuplicate: (episode: PodcastEpisodeRecord) => void;
  onDelete: (id: string) => void;
}

type InspectorTab = "details" | "chapters";

export const PodcastInspectorPane: React.FC<PodcastInspectorPaneProps> = ({
  episode,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>("details");
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Edit form fields
  const [title, setTitle] = useState(episode.title);
  const [showName, setShowName] = useState(episode.showName);
  const [host, setHost] = useState(episode.host);
  const [episodeNumber, setEpisodeNumber] = useState(episode.episodeNumber || "");
  const [category, setCategory] = useState<PodcastCategory>(episode.category);
  const [platform, setPlatform] = useState<PodcastPlatform>(episode.platform);
  const [status, setStatus] = useState<PodcastStatus>(episode.status);
  const [durationMinutes, setDurationMinutes] = useState(
    episode.durationMinutes > 0 ? String(episode.durationMinutes) : ""
  );
  const [publishedDate, setPublishedDate] = useState(episode.publishedDate);
  const [audioUrl, setAudioUrl] = useState(episode.audioUrl || "");
  const [tagsText, setTagsText] = useState(episode.tags.join(", "));
  const [summary, setSummary] = useState(episode.summary);
  const [keyTakeaways, setKeyTakeaways] = useState(episode.keyTakeaways);
  const [editError, setEditError] = useState<string | null>(null);

  // Chapter note form
  const [newTimestamp, setNewTimestamp] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newNote, setNewNote] = useState("");
  const [chapterError, setChapterError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setEditError(null);
    setChapterError(null);
    setTitle(episode.title);
    setShowName(episode.showName);
    setHost(episode.host);
    setEpisodeNumber(episode.episodeNumber || "");
    setCategory(episode.category);
    setPlatform(episode.platform);
    setStatus(episode.status);
    setDurationMinutes(
      episode.durationMinutes > 0 ? String(episode.durationMinutes) : ""
    );
    setPublishedDate(episode.publishedDate);
    setAudioUrl(episode.audioUrl || "");
    setTagsText(episode.tags.join(", "));
    setSummary(episode.summary);
    setKeyTakeaways(episode.keyTakeaways);
    setNewTimestamp("");
    setNewTopic("");
    setNewNote("");
  }, [episode.id, episode.updatedAt]);

  const progressPercent = computePodcastProgress(
    episode.listenedMinutes,
    episode.durationMinutes,
    episode.status
  );

  const handleQuickStatus = (nextStatus: PodcastStatus) => {
    const now = new Date().toISOString();
    let nextListened = episode.listenedMinutes;
    if (nextStatus === "Selesai" && episode.durationMinutes > 0) {
      nextListened = episode.durationMinutes;
    } else if (nextStatus === "Antrean") {
      nextListened = 0;
    }
    onUpdate({
      ...episode,
      status: nextStatus,
      listenedMinutes: nextListened,
      updatedAt: now,
    });
  };

  const handleProgressChange = (minutes: number) => {
    const safeMinutes = Math.max(
      0,
      Math.min(episode.durationMinutes || minutes, minutes)
    );
    let nextStatus = episode.status;
    if (episode.durationMinutes > 0) {
      if (safeMinutes >= episode.durationMinutes) {
        nextStatus = "Selesai";
      } else if (safeMinutes > 0 && episode.status !== "Arsip") {
        nextStatus = "Sedang Didengar";
      } else if (safeMinutes === 0 && episode.status !== "Arsip") {
        nextStatus = "Antrean";
      }
    }
    onUpdate({
      ...episode,
      listenedMinutes: safeMinutes,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanShow = showName.trim();
    if (cleanTitle.length < 2) {
      setEditError("Judul episode minimal 2 karakter.");
      return;
    }
    if (cleanShow.length < 2) {
      setEditError("Nama acara podcast minimal 2 karakter.");
      return;
    }
    const parsedDuration =
      durationMinutes.trim() === "" ? 0 : Number(durationMinutes);
    if (
      Number.isNaN(parsedDuration) ||
      parsedDuration < 0 ||
      parsedDuration > 2000
    ) {
      setEditError("Durasi harus angka menit yang valid.");
      return;
    }
    const cleanAudioUrl = audioUrl.trim();
    if (cleanAudioUrl && !isValidHttpUrl(cleanAudioUrl)) {
      setEditError("Tautan audio harus URL http:// atau https:// yang valid.");
      return;
    }

    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const roundedDuration = Math.round(parsedDuration);
    const clampedListened =
      status === "Selesai"
        ? roundedDuration
        : Math.min(episode.listenedMinutes, roundedDuration);

    onUpdate({
      ...episode,
      title: cleanTitle,
      showName: cleanShow,
      host: host.trim(),
      episodeNumber: episodeNumber.trim() || undefined,
      category,
      platform,
      status,
      durationMinutes: roundedDuration,
      listenedMinutes: clampedListened,
      publishedDate: publishedDate.trim() || episode.publishedDate,
      audioUrl: cleanAudioUrl || undefined,
      tags: parsedTags,
      summary: summary.trim(),
      keyTakeaways: keyTakeaways.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditError(null);
    setIsEditing(false);
  };

  const handleAddChapterNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNote = newNote.trim();
    if (cleanNote.length < 2) {
      setChapterError("Isi catatan bab tidak boleh kosong.");
      return;
    }
    onUpdate({
      ...episode,
      chapterNotes: [
        ...episode.chapterNotes,
        {
          id: createPodcastId("ch"),
          timestamp: newTimestamp.trim() || "00:00:00",
          topic: newTopic.trim(),
          note: cleanNote,
        },
      ],
      updatedAt: new Date().toISOString(),
    });
    setNewTimestamp("");
    setNewTopic("");
    setNewNote("");
    setChapterError(null);
  };

  const handleRemoveChapterNote = (chapterId: string) => {
    onUpdate({
      ...episode,
      chapterNotes: episode.chapterNotes.filter((c) => c.id !== chapterId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDownloadMarkdown = () => {
    const markdown = buildEpisodeMarkdownNotes(episode);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = episode.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "podcast-notes"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Inspektor Detail Episode Podcast"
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
          <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
            {episode.title}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span>{episode.showName}</span>
            {episode.episodeNumber && (
              <>
                <span className="mx-1.5">·</span>
                <span className="tabular-nums">{episode.episodeNumber}</span>
              </>
            )}
            <span className="mx-1.5">·</span>
            <span className={cn("font-medium", PODCAST_STATUS_TONE[episode.status])}>
              {episode.status}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...episode,
                isBookmarked: !episode.isBookmarked,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={episode.isBookmarked ? "Hapus dari tersimpan" : "Simpan episode"}
            className={cn(
              "p-1.5 rounded-md border border-transparent hover:bg-muted transition-colors",
              episode.isBookmarked
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark
              className={cn("w-4 h-4", episode.isBookmarked && "fill-current")}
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
          onClick={() => setActiveTab("chapters")}
          className={cn(
            "py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors tabular-nums",
            activeTab === "chapters"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Catatan Bab ({episode.chapterNotes.length})
        </button>
      </div>

      {/* Scrollable Body */}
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
                  Judul Episode *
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
                    Nama Acara *
                  </label>
                  <input
                    type="text"
                    value={showName}
                    onChange={(e) => setShowName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    No. Episode
                  </label>
                  <input
                    type="text"
                    value={episodeNumber}
                    onChange={(e) => setEpisodeNumber(e.target.value)}
                    placeholder="cth. Ep. 42"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Host / Pembicara
                  </label>
                  <input
                    type="text"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Tanggal Rilis
                  </label>
                  <input
                    type="date"
                    value={/^\d{4}-\d{2}-\d{2}$/.test(publishedDate) ? publishedDate : ""}
                    onChange={(e) => setPublishedDate(e.target.value)}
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
                    onChange={(e) => setCategory(e.target.value as PodcastCategory)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {PODCAST_CATEGORIES.map((c) => (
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
                    onChange={(e) => setPlatform(e.target.value as PodcastPlatform)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {PODCAST_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PodcastStatus)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {PODCAST_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Durasi (menit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="cth. 48"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Tautan Audio Langsung (opsional, http/https)
                </label>
                <input
                  type="url"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="https://example.com/episode.mp3"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Tag (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="strategi, audio, wawancara"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Ringkasan Episode
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Poin Kunci & Aksi
                </label>
                <textarea
                  rows={3}
                  value={keyTakeaways}
                  onChange={(e) => setKeyTakeaways(e.target.value)}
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
              {/* Status & Progress */}
              <div className="space-y-3.5 pb-4 border-b border-border/70">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status Dengar
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PODCAST_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleQuickStatus(s)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors",
                          episode.status === s
                            ? "border-foreground bg-foreground text-background font-medium"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {episode.durationMinutes > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="podcast-progress-slider"
                        className="text-muted-foreground"
                      >
                        Progres Dengar
                      </label>
                      <span className="font-medium text-foreground tabular-nums">
                        {formatPodcastDuration(episode.listenedMinutes)} /{" "}
                        {formatPodcastDuration(episode.durationMinutes)} (
                        {progressPercent}%)
                      </span>
                    </div>
                    <input
                      id="podcast-progress-slider"
                      type="range"
                      min={0}
                      max={episode.durationMinutes}
                      value={Math.min(
                        episode.durationMinutes,
                        episode.listenedMinutes
                      )}
                      onChange={(e) =>
                        handleProgressChange(Number(e.target.value))
                      }
                      className="w-full accent-foreground cursor-pointer"
                    />
                  </div>
                )}

                {episode.audioUrl && isValidHttpUrl(episode.audioUrl) && (
                  <div className="pt-1 space-y-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Pemutar Audio Langsung
                    </span>
                    <audio
                      controls
                      preload="metadata"
                      src={episode.audioUrl}
                      className="w-full h-9"
                    />
                  </div>
                )}
              </div>

              {/* Metadata Grid */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-border/70">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Host / Pembicara</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {episode.host || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Kategori</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {episode.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Platform</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {episode.platform}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Durasi</dt>
                  <dd className="text-foreground font-medium mt-0.5 tabular-nums">
                    {formatPodcastDuration(episode.durationMinutes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Tanggal Rilis</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatPodcastDate(episode.publishedDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Diperbarui</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatPodcastDate(episode.updatedAt)}
                  </dd>
                </div>
                {episode.tags.length > 0 && (
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">Tag Topik</dt>
                    <dd className="text-foreground mt-0.5">
                      {episode.tags.join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Summary & Key Takeaways */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Ringkasan Episode
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {episode.summary || "Belum ada ringkasan episode."}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Poin Kunci & Aksi
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {episode.keyTakeaways || "Belum ada poin kunci atau tindak lanjut."}
                  </p>
                </div>
              </div>
            </>
          )
        ) : (
          /* Chapters / Timestamped Notes Tab */
          <div className="space-y-4">
            <form
              onSubmit={handleAddChapterNote}
              className="space-y-2.5 pb-4 border-b border-border/70"
            >
              <div className="flex items-center gap-2">
                <div className="relative w-28 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={newTimestamp}
                    onChange={(e) => setNewTimestamp(e.target.value)}
                    placeholder="00:15:30"
                    aria-label="Timestamp bab"
                    className="w-full pl-8 pr-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Topik bab (opsional)"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>
              <textarea
                rows={2}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Catat kutipan penting, kerangka berpikir, atau referensi dari segmen ini..."
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
              />
              {chapterError && (
                <p className="text-xs text-destructive">{chapterError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Catatan Bab
                </button>
              </div>
            </form>

            {episode.chapterNotes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada catatan bab ber-timestamp untuk episode ini.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {episode.chapterNotes.map((ch) => (
                  <li
                    key={ch.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                          {ch.timestamp || "00:00:00"}
                        </span>
                        {ch.topic && (
                          <span className="text-xs font-medium text-foreground">
                            {ch.topic}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed break-words">
                        {ch.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveChapterNote(ch.id)}
                      aria-label="Hapus catatan bab"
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
              Hapus episode ini secara permanen?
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
                onClick={() => onDelete(episode.id)}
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
                onClick={() => onDuplicate(episode)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title="Duplikat episode"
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
                    episode.status === "Arsip" ? "Antrean" : "Arsip"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title={
                  episode.status === "Arsip"
                    ? "Pulihkan dari arsip"
                    : "Arsipkan episode"
                }
              >
                {episode.status === "Arsip" ? (
                  <ArchiveRestore className="w-3.5 h-3.5" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                aria-label="Hapus episode"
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
