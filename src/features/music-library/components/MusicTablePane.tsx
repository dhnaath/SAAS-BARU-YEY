import React from "react";
import {
  Archive,
  CheckSquare,
  Download,
  Eye,
  FilterX,
  Heart,
  Music,
  Plus,
  Sparkles,
  Square,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MusicDataMode, MusicTrackRecord } from "../types";
import {
  MUSIC_ENERGY_LABEL,
  MUSIC_STATUS_TONE,
  formatTrackDuration,
} from "../musicLibraryUtils";

interface MusicTablePaneProps {
  tracks: MusicTrackRecord[];
  totalCollectionCount: number;
  selectedId: string | null;
  checkedIds: string[];
  hasActiveFilters: boolean;
  dataMode: MusicDataMode;
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleAllVisible: () => void;
  onClearChecks: () => void;
  onBulkPromote: () => void;
  onBulkArchive: () => void;
  onBulkExport: () => void;
  onToggleLike: (id: string) => void;
  onCreateNew: () => void;
  onOpenSimulation: () => void;
  onClearFilters: () => void;
}

export const MusicTablePane: React.FC<MusicTablePaneProps> = ({
  tracks,
  totalCollectionCount,
  selectedId,
  checkedIds,
  hasActiveFilters,
  dataMode,
  onSelect,
  onToggleCheck,
  onToggleAllVisible,
  onClearChecks,
  onBulkPromote,
  onBulkArchive,
  onBulkExport,
  onToggleLike,
  onCreateNew,
  onOpenSimulation,
  onClearFilters,
}) => {
  const allVisibleChecked =
    tracks.length > 0 && tracks.every((t) => checkedIds.includes(t.id));

  if (totalCollectionCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-md w-full text-center space-y-5">
          <div className="w-11 h-11 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <Music className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Katalog Musik Masih Kosong
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Kelola trek fokus, referensi skor sinematik, BPM, lisensi penggunaan, dan penanda cue produksi. Data tersimpan lokal di browser ini dan belum tersinkron ke server.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Trek
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onOpenSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Pratinjau Simulasi
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-10 h-10 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <FilterX className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak Ada Trek yang Cocok
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Coba ubah kata kunci pencarian atau reset filter koleksi, energi, dan status yang aktif.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
            >
              <FilterX className="w-3.5 h-3.5" />
              Hapus Filter
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {checkedIds.length > 0 && (
        <div className="shrink-0 px-4 py-2 border-b border-border bg-muted/40 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground tabular-nums">
            {checkedIds.length} trek dipilih
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBulkPromote}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Rotasi Utama
            </button>
            <button
              type="button"
              onClick={onBulkArchive}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              Arsipkan
            </button>
            <button
              type="button"
              onClick={onBulkExport}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor JSON
            </button>
            <button
              type="button"
              onClick={onClearChecks}
              className="px-2 py-1 rounded text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
            <tr className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <th className="w-10 pl-4 pr-2 py-2.5">
                <button
                  type="button"
                  onClick={onToggleAllVisible}
                  aria-label="Pilih semua trek terlihat"
                  className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {allVisibleChecked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-foreground" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                </button>
              </th>
              <th className="px-2 py-2.5">Trek & Artis</th>
              <th className="hidden md:table-cell px-2 py-2.5">Koleksi & Lisensi</th>
              <th className="px-2 py-2.5">Status</th>
              <th className="hidden sm:table-cell px-2 py-2.5 text-right">BPM</th>
              <th className="px-2 py-2.5 text-right">Durasi</th>
              <th className="w-10 pl-2 pr-4 py-2.5 text-right">
                <span className="sr-only">Favorit</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {tracks.map((track) => {
              const isSelected = selectedId === track.id;
              const isChecked = checkedIds.includes(track.id);

              return (
                <tr
                  key={track.id}
                  onClick={() => onSelect(track.id)}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    isSelected ? "bg-muted/70" : "hover:bg-muted/35"
                  )}
                >
                  <td
                    className="pl-4 pr-2 py-3 align-middle"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCheck(track.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Pilih ${track.title}`}
                      className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-foreground" />
                      ) : (
                        <Square className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                      )}
                    </button>
                  </td>

                  <td className="px-2 py-3 align-middle min-w-[210px]">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {track.title}
                      </span>
                      {track.musicalKey && (
                        <span className="text-xs text-muted-foreground shrink-0">
                          {track.musicalKey}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground truncate">
                      <span>{track.artist}</span>
                      {track.album && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span>{track.album}</span>
                        </>
                      )}
                      <span className="mx-1.5">·</span>
                      <span>Energi {MUSIC_ENERGY_LABEL[track.energy]}</span>
                      {track.cueNotes.length > 0 && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            {track.cueNotes.length} cue
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="hidden md:table-cell px-2 py-3 align-middle text-xs text-muted-foreground whitespace-nowrap">
                    <span className="text-foreground/90">{track.collection}</span>
                    <span className="mx-1.5 text-muted-foreground/60">·</span>
                    <span>{track.license}</span>
                  </td>

                  <td className="px-2 py-3 align-middle whitespace-nowrap">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        MUSIC_STATUS_TONE[track.status]
                      )}
                    >
                      {track.status}
                    </span>
                  </td>

                  <td className="hidden sm:table-cell px-2 py-3 align-middle text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {track.bpm !== null ? `${track.bpm}` : "—"}
                  </td>

                  <td className="px-2 py-3 align-middle text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatTrackDuration(track.durationSeconds)}
                  </td>

                  <td
                    className="pl-2 pr-4 py-3 align-middle text-right"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLike(track.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={
                        track.isLiked
                          ? `Hapus ${track.title} dari disukai`
                          : `Tandai ${track.title} disukai`
                      }
                      className={cn(
                        "p-1 rounded transition-colors",
                        track.isLiked
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground/40 hover:text-foreground"
                      )}
                    >
                      <Heart
                        className={cn(
                          "w-3.5 h-3.5",
                          track.isLiked && "fill-current"
                        )}
                      />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
