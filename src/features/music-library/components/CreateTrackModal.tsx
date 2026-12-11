import React, { useState } from "react";
import { X } from "lucide-react";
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
  createMusicId,
  isValidHttpUrl,
  parseDurationToSeconds,
} from "../musicLibraryUtils";

interface CreateTrackModalProps {
  onClose: () => void;
  onCreate: (track: MusicTrackRecord) => void;
}

export const CreateTrackModal: React.FC<CreateTrackModalProps> = ({
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [collection, setCollection] = useState<MusicCollection>("Deep Work");
  const [status, setStatus] = useState<MusicStatus>("Aktif");
  const [energy, setEnergy] = useState<MusicEnergy>("Low");
  const [license, setLicense] = useState<MusicLicense>("Pribadi / Streaming");
  const [durationText, setDurationText] = useState("3:30");
  const [bpmText, setBpmText] = useState("");
  const [musicalKey, setMusicalKey] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [productionNotes, setProductionNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    if (cleanTitle.length < 2) {
      setError("Judul trek minimal 2 karakter.");
      return;
    }
    if (cleanArtist.length < 2) {
      setError("Nama artis atau komposer minimal 2 karakter.");
      return;
    }

    const parsedDuration = parseDurationToSeconds(durationText);
    if (durationText.trim() !== "" && parsedDuration <= 0) {
      setError("Format durasi gunakan mm:ss (misal 3:45) atau jumlah detik.");
      return;
    }

    let parsedBpm: number | null = null;
    if (bpmText.trim() !== "") {
      const b = Number(bpmText);
      if (Number.isNaN(b) || b < 20 || b > 300) {
        setError("BPM harus antara 20 hingga 300, atau kosongkan.");
        return;
      }
      parsedBpm = Math.round(b);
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

    const now = new Date().toISOString();
    onCreate({
      id: createMusicId("trk"),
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
      isLiked: false,
      tags,
      productionNotes: productionNotes.trim(),
      cueNotes: [],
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
        aria-labelledby="create-track-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div>
            <h2
              id="create-track-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Trek ke Music Library
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat trek fokus, skor referensi, BPM, lisensi, dan catatan produksi.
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
              Judul Trek *
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Morning Desk Resonance"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Artis / Komposer *
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="cth. Kala Instrumental"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Album / Single
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="cth. Quiet Hours Vol. 2"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Koleksi
              </label>
              <select
                value={collection}
                onChange={(e) =>
                  setCollection(e.target.value as MusicCollection)
                }
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {MUSIC_COLLECTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Lisensi Penggunaan
              </label>
              <select
                value={license}
                onChange={(e) => setLicense(e.target.value as MusicLicense)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {MUSIC_LICENSES.map((l) => (
                  <option key={l} value={l}>
                    {l}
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
                onChange={(e) => setStatus(e.target.value as MusicStatus)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {MUSIC_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tingkat Energi
              </label>
              <select
                value={energy}
                onChange={(e) => setEnergy(e.target.value as MusicEnergy)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {MUSIC_ENERGIES.map((en) => (
                  <option key={en} value={en}>
                    {MUSIC_ENERGY_LABEL[en]} ({en})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Durasi (mm:ss)
              </label>
              <input
                type="text"
                value={durationText}
                onChange={(e) => setDurationText(e.target.value)}
                placeholder="3:45"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                BPM (opsional)
              </label>
              <input
                type="number"
                min={20}
                max={300}
                value={bpmText}
                onChange={(e) => setBpmText(e.target.value)}
                placeholder="78"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Kunci Nada
              </label>
              <input
                type="text"
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                placeholder="A Minor"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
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
              Tag Karakter (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="piano-felt, fokus, showreel"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Catatan Produksi & Suasana
            </label>
            <textarea
              rows={2}
              value={productionNotes}
              onChange={(e) => setProductionNotes(e.target.value)}
              placeholder="Konteks penggunaan, instrumen dominan, atau suasana trek..."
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
              Simpan Trek
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
