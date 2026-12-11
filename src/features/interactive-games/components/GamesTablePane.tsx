import React from "react";
import {
  Archive,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FilterX,
  Gamepad2,
  Plus,
  Square,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GameDataMode, GameRecord } from "../types";
import { GAME_STATUS_TONE, formatGameHours } from "../gamesLibraryUtils";

interface GamesTablePaneProps {
  games: GameRecord[];
  totalCollectionCount: number;
  selectedId: string | null;
  checkedIds: string[];
  hasActiveFilters: boolean;
  dataMode: GameDataMode;
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleAllVisible: () => void;
  onClearChecks: () => void;
  onBulkComplete: () => void;
  onBulkArchive: () => void;
  onBulkExport: () => void;
  onToggleFavorite: (id: string) => void;
  onCreateNew: () => void;
  onOpenSimulation: () => void;
  onOpenDecisionSimulator: () => void;
  onClearFilters: () => void;
}

export const GamesTablePane: React.FC<GamesTablePaneProps> = ({
  games,
  totalCollectionCount,
  selectedId,
  checkedIds,
  hasActiveFilters,
  dataMode,
  onSelect,
  onToggleCheck,
  onToggleAllVisible,
  onClearChecks,
  onBulkComplete,
  onBulkArchive,
  onBulkExport,
  onToggleFavorite,
  onCreateNew,
  onOpenSimulation,
  onOpenDecisionSimulator,
  onClearFilters,
}) => {
  const allVisibleChecked =
    games.length > 0 && games.every((g) => checkedIds.includes(g.id));

  if (totalCollectionCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-md w-full text-center space-y-5">
          <div className="w-11 h-11 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Katalog Game Interaktif Masih Kosong
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Catat game strategi, simulasi sistem, mekanika referensi, dan log sesi bermain. Data tersimpan lokal di browser ini dan belum tersinkron ke server.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Game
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
            <button
              type="button"
              onClick={onOpenDecisionSimulator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              Buka Simulator Keputusan
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-10 h-10 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <FilterX className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak Ada Game yang Cocok
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ubah kata kunci pencarian atau hapus filter kategori, platform, dan status yang sedang aktif.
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
            {checkedIds.length} game dipilih
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBulkComplete}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Tandai Selesai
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
                  aria-label="Pilih semua game terlihat"
                  className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {allVisibleChecked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-foreground" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                </button>
              </th>
              <th className="px-2 py-2.5">Judul & Studio</th>
              <th className="hidden md:table-cell px-2 py-2.5">Kategori & Platform</th>
              <th className="px-2 py-2.5">Status</th>
              <th className="hidden sm:table-cell px-2 py-2.5 text-right">Jam Main</th>
              <th className="px-2 py-2.5 text-right">Skor</th>
              <th className="w-10 pl-2 pr-4 py-2.5 text-right">
                <span className="sr-only">Favorit</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {games.map((game) => {
              const isSelected = selectedId === game.id;
              const isChecked = checkedIds.includes(game.id);

              return (
                <tr
                  key={game.id}
                  onClick={() => onSelect(game.id)}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    isSelected ? "bg-muted/70" : "hover:bg-muted/35"
                  )}
                >
                  <td
                    className="pl-4 pr-2 py-3 align-middle"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCheck(game.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Pilih ${game.title}`}
                      className="flex items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-foreground" />
                      ) : (
                        <Square className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                      )}
                    </button>
                  </td>

                  <td className="px-2 py-3 align-middle min-w-[200px]">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {game.title}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        {game.releaseYear}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground truncate">
                      <span>{game.studio || "Studio belum dicatat"}</span>
                      {game.sessionNotes.length > 0 && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            {game.sessionNotes.length} log sesi
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="hidden md:table-cell px-2 py-3 align-middle text-xs text-muted-foreground whitespace-nowrap">
                    <span className="text-foreground/90">{game.category}</span>
                    <span className="mx-1.5 text-muted-foreground/60">·</span>
                    <span>{game.platform}</span>
                  </td>

                  <td className="px-2 py-3 align-middle whitespace-nowrap">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        GAME_STATUS_TONE[game.status]
                      )}
                    >
                      {game.status}
                    </span>
                  </td>

                  <td className="hidden sm:table-cell px-2 py-3 align-middle text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatGameHours(game.hoursPlayed)}
                  </td>

                  <td className="px-2 py-3 align-middle text-right text-xs font-medium tabular-nums whitespace-nowrap">
                    {game.rating !== null ? (
                      <span className="text-foreground">
                        {game.rating.toFixed(1)}
                        <span className="text-muted-foreground font-normal">/10</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>

                  <td
                    className="pl-2 pr-4 py-3 align-middle text-right"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(game.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={
                        game.isFavorite
                          ? `Hapus ${game.title} dari favorit`
                          : `Tandai ${game.title} sebagai favorit`
                      }
                      className={cn(
                        "p-1 rounded transition-colors",
                        game.isFavorite
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground/40 hover:text-foreground"
                      )}
                    >
                      <Star
                        className={cn(
                          "w-3.5 h-3.5",
                          game.isFavorite && "fill-current"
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
