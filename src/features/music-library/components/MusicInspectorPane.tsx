import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Heart,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MusicCollection,
  MusicEnergy,
  MusicLicense,
  MusicStatus,
  MusicTrackRecord,
} from "../types";
import {
  MUSIC_COLLECTIONS,
  MUSIC_ENERGIES,
  MUSIC_ENERGY_LABEL,
  MUSIC_LICENSES,
  MUSIC_STATUSES,
  MUSIC_STATUS_TONE,
  buildTrackMarkdownNotes,
  createMusicId,
  formatMusicDate,
  formatTrackDuration,
  isValidHttpUrl,
  parseDurationToSeconds,
} from "../musicLibraryUtils";

interface MusicInspectorPaneProps {
  track: MusicTrackRecord;
  onClose: () => void;
  onUpdate: (updated: MusicTrackRecord) => void;
  onDuplicate: (track: MusicTrackRecord) => void;
  onDelete: (id: string) => void;
}

type InspectorTab = "details" | "cues";

export const MusicInspectorPane: React.FC<MusicInspectorPaneProps> = ({
  track,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>("details");
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Edit fields
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist);
  const [album, setAlbum] = useState(track.album);
  const [collection, setCollection] = useState<MusicCollection>(track.collection);
  const [status, setStatus] = useState<MusicStatus>(track.status);
  const [energy, setEnergy] = useState<MusicEnergy>(track.energy);
  const [license, setLicense] = useState<MusicLicense>(track.license);
  const [durationText, setDurationText] = useState(
    track.durationSeconds > 0 ? formatTrackDuration(track.durationSeconds) : ""
  );
  const [bpmText, setBpmText] = useState(
    track.bpm !== null ? String(track.bpm) : ""
  );
  const [musicalKey, setMusicalKey] = useState(track.musicalKey || "");
  const [audioUrl, setAudioUrl] = useState(track.audioUrl || "");
  const [tagsText, setTagsText] = useState(track.tags.join(", "));
  const [productionNotes, setProductionNotes] = useState(track.productionNotes);
  const [editError, setEditError] = useState<string | null>(null);

  // Cue note inputs
  const [newTimestamp, setNewTimestamp] = useState("");
  const [newSection, setNewSection] = useState("");
  const [newCueNote, setNewCueNote] = useState("");
  const [cueError, setCueError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setEditError(null);
    setCueError(null);
    setTitle(track.title);
    setArtist(track.artist);
    setAlbum(track.album);
    setCollection(track.collection);
    setStatus(track.status);
    setEnergy(track.energy);
    setLicense(track.license);
    setDurationText(
      track.durationSeconds > 0 ? formatTrackDuration(track.durationSeconds) : ""
    );
    setBpmText(track.bpm !== null ? String(track.bpm) : "");
    setMusicalKey(track.musicalKey || "");
    setAudioUrl(track.audioUrl || "");
    setTagsText(track.tags.join(", "));
    setProductionNotes(track.productionNotes);
    setNewTimestamp("");
    setNewSection("");
    setNewCueNote("");
  }, [track.id, track.updatedAt]);

  const handleQuickStatus = (nextStatus: MusicStatus) => {
    onUpdate({
      ...track,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleQuickEnergy = (nextEnergy: MusicEnergy) => {
    onUpdate({
      ...track,
      energy: nextEnergy,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    if (cleanTitle.length < 2) {
      setEditError("Judul trek minimal 2 karakter.");
      return;
    }
    if (cleanArtist.length < 2) {
      setEditError("Nama artis atau komposer minimal 2 karakter.");
      return;
    }

    const parsedDuration = parseDurationToSeconds(durationText);
    if (durationText.trim() !== "" && parsedDuration <= 0) {
      setEditError("Format durasi gunakan mm:ss (misal 3:45) atau detik.");
      return;
    }

    let parsedBpm: number | null = null;
    if (bpmText.trim() !== "") {
      const b = Number(bpmText);
      if (Number.isNaN(b) || b < 20 || b > 300) {
        setEditError("BPM harus antara 20 hingga 300, atau kosongkan.");
        return;
      }
      parsedBpm = Math.round(b);
    }

    const cleanAudioUrl = audioUrl.trim();
    if (cleanAudioUrl && !isValidHttpUrl(cleanAudioUrl)) {
      setEditError("Tautan audio harus URL http:// atau https:// yang valid.");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdate({
      ...track,
      title: cleanTitle,
      artist: cleanArtist,
      album: album.trim(),
      collection,
      status,
      energy,
      license,
      durationSeconds: parsedDuration,
      bpm: parsedBpm,
      musicalKey: musicalKey.trim() || undefined,
      audioUrl: cleanAudioUrl || undefined,
      tags,
      productionNotes: productionNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditError(null);
    setIsEditing(false);
  };

  const handleAddCueNote = (e: React.FormEvent) => {
    e.preventDefault();
    const note = newCueNote.trim();
    if (note.length < 2) {
      setCueError("Catatan cue tidak boleh kosong.");
      return;
    }
    onUpdate({
      ...track,
      cueNotes: [
        ...track.cueNotes,
        {
          id: createMusicId("cue"),
          timestamp: newTimestamp.trim() || "00:00",
          section: newSection.trim(),
          note,
        },
      ],
      updatedAt: new Date().toISOString(),
    });
    setNewTimestamp("");
    setNewSection("");
    setNewCueNote("");
    setCueError(null);
  };

  const handleRemoveCueNote = (cueId: string) => {
    onUpdate({
      ...track,
      cueNotes: track.cueNotes.filter((c) => c.id !== cueId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDownloadMarkdown = () => {
    const markdown = buildTrackMarkdownNotes(track);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = track.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "track-notes"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Inspektor Detail Trek Musik"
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
            {track.title}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span>{track.artist}</span>
            {track.album && (
              <>
                <span className="mx-1.5">·</span>
                <span>{track.album}</span>
              </>
            )}
            <span className="mx-1.5">·</span>
            <span className={cn("font-medium", MUSIC_STATUS_TONE[track.status])}>
              {track.status}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...track,
                isLiked: !track.isLiked,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={track.isLiked ? "Hapus dari disukai" : "Tandai disukai"}
            className={cn(
              "p-1.5 rounded-md border border-transparent hover:bg-muted transition-colors",
              track.isLiked
                ? "text-rose-600 dark:text-rose-400"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Heart
              className={cn("w-4 h-4", track.isLiked && "fill-current")}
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
          onClick={() => setActiveTab("cues")}
          className={cn(
            "py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors tabular-nums",
            activeTab === "cues"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Penanda Cue ({track.cueNotes.length})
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
                  Judul Trek *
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
                    Artis / Komposer *
                  </label>
                  <input
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Album / Single
                  </label>
                  <input
                    type="text"
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Koleksi
                  </label>
                  <select
                    value={collection}
                    onChange={(e) =>
                      setCollection(e.target.value as MusicCollection)
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {MUSIC_COLLECTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Lisensi
                  </label>
                  <select
                    value={license}
                    onChange={(e) => setLicense(e.target.value as MusicLicense)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {MUSIC_LICENSES.map((l) => (
                      <option key={l} value={l}>
                        {l}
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
                    onChange={(e) => setStatus(e.target.value as MusicStatus)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {MUSIC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Energi
                  </label>
                  <select
                    value={energy}
                    onChange={(e) => setEnergy(e.target.value as MusicEnergy)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  >
                    {MUSIC_ENERGIES.map((en) => (
                      <option key={en} value={en}>
                        {MUSIC_ENERGY_LABEL[en]} ({en})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Durasi (mm:ss)
                  </label>
                  <input
                    type="text"
                    value={durationText}
                    onChange={(e) => setDurationText(e.target.value)}
                    placeholder="3:45"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    BPM
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={bpmText}
                    onChange={(e) => setBpmText(e.target.value)}
                    placeholder="84"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Kunci Nada
                  </label>
                  <input
                    type="text"
                    value={musicalKey}
                    onChange={(e) => setMusicalKey(e.target.value)}
                    placeholder="D Minor"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Tautan Audio Langsung (opsional)
                </label>
                <input
                  type="url"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="https://example.com/track.mp3"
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
                  placeholder="piano, ambient, showreel"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Catatan Produksi & Suasana
                </label>
                <textarea
                  rows={3}
                  value={productionNotes}
                  onChange={(e) => setProductionNotes(e.target.value)}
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
              {/* Quick Status & Energy */}
              <div className="space-y-3.5 pb-4 border-b border-border/70">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status Katalog
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {MUSIC_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleQuickStatus(s)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors",
                          track.status === s
                            ? "border-foreground bg-foreground text-background font-medium"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Tingkat Energi
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MUSIC_ENERGIES.map((en) => (
                      <button
                        key={en}
                        type="button"
                        onClick={() => handleQuickEnergy(en)}
                        className={cn(
                          "px-2 py-1.5 rounded-md text-xs text-center border transition-colors",
                          track.energy === en
                            ? "border-foreground bg-foreground text-background font-medium"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        {MUSIC_ENERGY_LABEL[en]}
                      </button>
                    ))}
                  </div>
                </div>

                {track.audioUrl && isValidHttpUrl(track.audioUrl) && (
                  <div className="pt-1 space-y-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Pemutar Audio Langsung
                    </span>
                    <audio
                      controls
                      preload="metadata"
                      src={track.audioUrl}
                      className="w-full h-9"
                    />
                  </div>
                )}
              </div>

              {/* Metadata Grid */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-border/70">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Koleksi</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {track.collection}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Lisensi</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {track.license}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Tempo (BPM)</dt>
                  <dd className="text-foreground font-medium mt-0.5 tabular-nums">
                    {track.bpm !== null ? `${track.bpm} BPM` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Kunci Nada</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {track.musicalKey || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Durasi</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatTrackDuration(track.durationSeconds)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Diperbarui</dt>
                  <dd className="text-foreground mt-0.5 tabular-nums">
                    {formatMusicDate(track.updatedAt)}
                  </dd>
                </div>
                {track.tags.length > 0 && (
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">Tag Karakter</dt>
                    <dd className="text-foreground mt-0.5">
                      {track.tags.join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Production Notes */}
              <div className="space-y-1">
                <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Catatan Produksi & Suasana
                </h3>
                <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {track.productionNotes ||
                    "Belum ada catatan produksi atau suasana penggunaan untuk trek ini."}
                </p>
              </div>
            </>
          )
        ) : (
          /* Cue Markers Tab */
          <div className="space-y-4">
            <form
              onSubmit={handleAddCueNote}
              className="space-y-2.5 pb-4 border-b border-border/70"
            >
              <div className="flex items-center gap-2">
                <div className="relative w-24 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={newTimestamp}
                    onChange={(e) => setNewTimestamp(e.target.value)}
                    placeholder="01:12"
                    aria-label="Timestamp cue"
                    className="w-full pl-8 pr-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  placeholder="Bagian (Intro, Build-up, Outro)"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                />
              </div>
              <textarea
                rows={2}
                value={newCueNote}
                onChange={(e) => setNewCueNote(e.target.value)}
                placeholder="Catat titik potong editing, perubahan dinamika, atau transisi instrumen..."
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
              />
              {cueError && (
                <p className="text-xs text-destructive">{cueError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Cue
                </button>
              </div>
            </form>

            {track.cueNotes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada penanda cue ber-timestamp untuk trek ini.
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {track.cueNotes.map((cue) => (
                  <li
                    key={cue.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                          {cue.timestamp || "00:00"}
                        </span>
                        {cue.section && (
                          <span className="text-xs font-medium text-foreground">
                            {cue.section}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed break-words">
                        {cue.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCueNote(cue.id)}
                      aria-label="Hapus penanda cue"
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
              Hapus trek ini secara permanen?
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
                onClick={() => onDelete(track.id)}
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
                onClick={() => onDuplicate(track)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title="Duplikat trek"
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
                    track.status === "Arsip" ? "Aktif" : "Arsip"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                title={
                  track.status === "Arsip"
                    ? "Pulihkan dari arsip"
                    : "Arsipkan trek"
                }
              >
                {track.status === "Arsip" ? (
                  <ArchiveRestore className="w-3.5 h-3.5" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                aria-label="Hapus trek"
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
