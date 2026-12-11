import React, { useState } from "react";
import { X } from "lucide-react";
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
  createGameId,
} from "../gamesLibraryUtils";

interface CreateGameModalProps {
  onClose: () => void;
  onCreate: (game: GameRecord) => void;
}

export const CreateGameModal: React.FC<CreateGameModalProps> = ({
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState("");
  const [studio, setStudio] = useState("");
  const [releaseYear, setReleaseYear] = useState(
    String(new Date().getFullYear())
  );
  const [category, setCategory] = useState<GameCategory>("Simulasi Bisnis");
  const [platform, setPlatform] = useState<GamePlatform>("PC / Steam");
  const [status, setStatus] = useState<GameStatus>("Backlog");
  const [hoursText, setHoursText] = useState("");
  const [ratingText, setRatingText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [mechanicsFocus, setMechanicsFocus] = useState("");
  const [strategicTakeaway, setStrategicTakeaway] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError("Judul game minimal 2 karakter.");
      return;
    }

    const parsedYear = Number(releaseYear);
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      setError("Tahun rilis harus antara 1950 hingga 2100.");
      return;
    }

    const parsedHours = hoursText.trim() === "" ? 0 : Number(hoursText);
    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 50000) {
      setError("Jam bermain harus angka valid.");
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
      id: createGameId("game"),
      title: cleanTitle,
      studio: studio.trim(),
      releaseYear: parsedYear,
      category,
      platform,
      status,
      rating: parsedRating,
      hoursPlayed: Math.round(parsedHours * 10) / 10,
      isFavorite: false,
      tags,
      mechanicsFocus: mechanicsFocus.trim(),
      strategicTakeaway: strategicTakeaway.trim(),
      sessionNotes: [],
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
        aria-labelledby="create-game-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div>
            <h2
              id="create-game-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Game ke Interactive Games
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat game strategi, simulasi, atau referensi mekanika interaktif.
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
              Judul Game *
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Factorio, Mini Metro, Terraforming Mars"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Studio / Desainer
              </label>
              <input
                type="text"
                value={studio}
                onChange={(e) => setStudio(e.target.value)}
                placeholder="cth. Wube Software"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tahun Rilis *
              </label>
              <input
                type="number"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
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
                onChange={(e) => setCategory(e.target.value as GameCategory)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {GAME_CATEGORIES.map((c) => (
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
                onChange={(e) => setPlatform(e.target.value as GamePlatform)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {GAME_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GameStatus)}
                className="w-full px-2.5 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {GAME_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Jam Main
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={hoursText}
                onChange={(e) => setHoursText(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Skor (1–10)
              </label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={10}
                value={ratingText}
                onChange={(e) => setRatingText(e.target.value)}
                placeholder="Opsional"
                className="w-full px-2.5 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Tag Mekanika (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="logistik, engine-building, turn-based"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Fokus Mekanika & Sistem
            </label>
            <textarea
              rows={2}
              value={mechanicsFocus}
              onChange={(e) => setMechanicsFocus(e.target.value)}
              placeholder="Loop inti, keseimbangan ekonomi, atau kejelasan umpan balik sistem..."
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Pelajaran Strategis & Referensi
            </label>
            <textarea
              rows={2}
              value={strategicTakeaway}
              onChange={(e) => setStrategicTakeaway(e.target.value)}
              placeholder="Prinsip yang dapat diterapkan pada produk atau keputusan strategis..."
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
              Simpan Game
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
