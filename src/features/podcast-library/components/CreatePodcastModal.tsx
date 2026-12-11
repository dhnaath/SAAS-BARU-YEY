import React, { useState } from "react";
import { X } from "lucide-react";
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
  createPodcastId,
  isValidHttpUrl,
} from "../podcastLibraryUtils";

interface CreatePodcastModalProps {
  onClose: () => void;
  onCreate: (episode: PodcastEpisodeRecord) => void;
}

export const CreatePodcastModal: React.FC<CreatePodcastModalProps> = ({
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState("");
  const [showName, setShowName] = useState("");
  const [host, setHost] = useState("");
  const [episodeNumber, setEpisodeNumber] = useState("");
  const [category, setCategory] = useState<PodcastCategory>("Strategi");
  const [platform, setPlatform] = useState<PodcastPlatform>("Spotify");
  const [status, setStatus] = useState<PodcastStatus>("Antrean");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [publishedDate, setPublishedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [audioUrl, setAudioUrl] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [summary, setSummary] = useState("");
  const [keyTakeaways, setKeyTakeaways] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanShow = showName.trim();
    if (cleanTitle.length < 2) {
      setError("Judul episode minimal 2 karakter.");
      return;
    }
    if (cleanShow.length < 2) {
      setError("Nama acara podcast minimal 2 karakter.");
      return;
    }

    const parsedDuration =
      durationMinutes.trim() === "" ? 0 : Number(durationMinutes);
    if (
      Number.isNaN(parsedDuration) ||
      parsedDuration < 0 ||
      parsedDuration > 2000
    ) {
      setError("Durasi harus angka menit yang valid.");
      return;
    }

    const cleanAudioUrl = audioUrl.trim();
    if (cleanAudioUrl && !isValidHttpUrl(cleanAudioUrl)) {
      setError("Tautan audio harus URL http:// atau https:// yang valid.");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const roundedDuration = Math.round(parsedDuration);
    const now = new Date().toISOString();

    onCreate({
      id: createPodcastId("pod"),
      title: cleanTitle,
      showName: cleanShow,
      host: host.trim(),
      episodeNumber: episodeNumber.trim() || undefined,
      category,
      status,
      platform,
      durationMinutes: roundedDuration,
      listenedMinutes: status === "Selesai" ? roundedDuration : 0,
      publishedDate: publishedDate || now.slice(0, 10),
      audioUrl: cleanAudioUrl || undefined,
      isBookmarked: false,
      tags,
      summary: summary.trim(),
      keyTakeaways: keyTakeaways.trim(),
      chapterNotes: [],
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
        aria-labelledby="create-podcast-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div>
            <h2
              id="create-podcast-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Episode ke Podcast Library
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat episode baru beserta durasi, platform, dan ringkasan poin kunci.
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

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5"
        >
          {error && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Judul Episode *
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Merancang Sistem Audio Editorial Mingguan"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Nama Acara Podcast *
              </label>
              <input
                type="text"
                value={showName}
                onChange={(e) => setShowName(e.target.value)}
                placeholder="cth. Studio Suara Nusantara"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                No. Episode (opsional)
              </label>
              <input
                type="text"
                value={episodeNumber}
                onChange={(e) => setEpisodeNumber(e.target.value)}
                placeholder="cth. Ep. 42"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Host / Pembicara
              </label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="cth. Dimas Pratama"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tanggal Rilis
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PodcastCategory)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {PODCAST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PodcastPlatform)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {PODCAST_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PodcastStatus)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {PODCAST_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Durasi (menit)
              </label>
              <input
                type="number"
                min={0}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="cth. 45"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Tautan Audio Langsung (opsional)
            </label>
            <input
              type="url"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder="https://example.com/audio.mp3"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Tag Topik (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="strategi, mixing, produk"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Ringkasan Episode
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Topik utama atau konteks pembahasan..."
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Poin Kunci & Aksi
            </label>
            <textarea
              rows={2}
              value={keyTakeaways}
              onChange={(e) => setKeyTakeaways(e.target.value)}
              placeholder="Pelajaran utama atau tindak lanjut setelah mendengar..."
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
              Simpan Episode
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
