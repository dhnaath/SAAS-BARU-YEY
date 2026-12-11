import React from "react";
import {
  Archive,
  ArrowRight,
  CheckSquare,
  Download,
  Eye,
  FilterX,
  Plus,
  Square,
  Star,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { InnovationDataMode, InnovationRecord } from "../types";
import { formatShortDate, STAGE_TEXT_TONE } from "../innovationsHubUtils";

interface InnovationsTablePaneProps {
  records: InnovationRecord[];
  totalCountInMode: number;
  dataMode: InnovationDataMode;
  hasActiveFilters: boolean;
  selectedId: string | null;
  checkedIds: string[];
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleCheckAll: () => void;
  onClearChecks: () => void;
  onToggleStar: (id: string) => void;
  onBulkAdvanceStage: () => void;
  onBulkArchive: () => void;
  onBulkExport: () => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
  onClearFilters: () => void;
}

export const InnovationsTablePane: React.FC<InnovationsTablePaneProps> = ({
  records,
  totalCountInMode,
  dataMode,
  hasActiveFilters,
  selectedId,
  checkedIds,
  onSelect,
  onToggleCheck,
  onToggleCheckAll,
  onClearChecks,
  onToggleStar,
  onBulkAdvanceStage,
  onBulkArchive,
  onBulkExport,
  onOpenCreate,
  onSwitchToSimulation,
  onClearFilters,
}) => {
  const allVisibleChecked =
    records.length > 0 && records.every((r) => checkedIds.includes(r.id));

  // State 1: Truly empty collection in current mode
  if (totalCountInMode === 0) {
    return (
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 px-6 py-14 text-center">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Belum ada inisiatif inovasi tercatat
        </p>
        <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
          Catat hipotesis, prototipe media interaktif, atau eksperimen alur kerja baru
          di sini—atau gunakan katalog template saat membuat entri pertama.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Inovasi Pertama</span>
          </button>
          {dataMode === "local" && (
            <button
              type="button"
              onClick={onSwitchToSimulation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // State 2: Non-empty collection, but filters / active section returned 0 rows
  if (records.length === 0) {
    return (
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 px-6 py-12 text-center">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Tidak ada inisiatif yang cocok
        </p>
        <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
          {hasActiveFilters
            ? "Ubah kata kunci pencarian atau hapus filter untuk menampilkan seluruh daftar inisiatif."
            : "Belum ada inisiatif pada tahap ini. Tambahkan entri baru atau pilih tahap lain di bilah samping."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Hapus Filter</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Inovasi Baru</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
      {/* Bulk Selection Action Bar */}
      {checkedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70">
          <div className="text-xs font-medium text-neutral-800 dark:text-neutral-200 tabular-nums">
            {checkedIds.length} inisiatif dipilih
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBulkAdvanceStage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Majukan Tahap</span>
            </button>
            <button
              type="button"
              onClick={onBulkArchive}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Arsipkan</span>
            </button>
            <button
              type="button"
              onClick={onBulkExport}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor JSON</span>
            </button>
            <button
              type="button"
              onClick={onClearChecks}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>
          </div>
        </div>
      )}

      {/* T03 Master Collection Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              <th className="w-10 py-2.5 pl-4 pr-2">
                <button
                  type="button"
                  onClick={onToggleCheckAll}
                  aria-label="Pilih semua inisiatif terlihat"
                  className="text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                >
                  {allVisibleChecked ? (
                    <CheckSquare className="w-4 h-4 text-neutral-900 dark:text-white" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="py-2.5 px-2">Inisiatif</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Tahap</th>
              <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">
                Dampak / Upaya
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap hidden md:table-cell">
                Eksperimen
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap hidden lg:table-cell">
                Target
              </th>
              <th className="w-10 py-2.5 pl-2 pr-4 text-right">
                <span className="sr-only">Prioritas</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {records.map((item) => {
              const isSelected = item.id === selectedId;
              const isChecked = checkedIds.includes(item.id);
              const validatedCount = item.experiments.filter(
                (e) => e.verdict === "Tervalidasi"
              ).length;

              return (
                <tr
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    isSelected
                      ? "bg-neutral-100/90 dark:bg-neutral-900"
                      : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                  )}
                >
                  <td
                    className="py-3 pl-4 pr-2 align-middle"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCheck(item.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Pilih ${item.title}`}
                      className="text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-neutral-900 dark:text-white" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </td>

                  <td className="py-3 px-2 align-middle min-w-[220px]">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums shrink-0">
                        {item.code}
                      </span>
                      <span className="text-xs sm:text-[13px] font-medium text-neutral-900 dark:text-neutral-100 line-clamp-1">
                        {item.title}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.horizon}</span>
                      {item.owner && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[160px]">{item.owner}</span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        STAGE_TEXT_TONE[item.stage]
                      )}
                    >
                      {item.stage}
                    </span>
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap hidden sm:table-cell">
                    <div className="text-xs text-neutral-700 dark:text-neutral-300">
                      <span>{item.impact}</span>
                      <span className="text-neutral-400 mx-1" aria-hidden="true">
                        /
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400">
                        {item.effort}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3 align-middle text-right whitespace-nowrap hidden md:table-cell">
                    <span className="text-xs text-neutral-600 dark:text-neutral-300 tabular-nums">
                      {validatedCount}/{item.experiments.length}
                    </span>
                  </td>

                  <td className="py-3 px-3 align-middle text-right whitespace-nowrap hidden lg:table-cell">
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {formatShortDate(item.targetDate)}
                    </span>
                  </td>

                  <td
                    className="py-3 pl-2 pr-4 align-middle text-right"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStar(item.id);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={
                        item.isStarred
                          ? `Hapus prioritas ${item.title}`
                          : `Tandai prioritas ${item.title}`
                      }
                      className={cn(
                        "p-1 rounded-md transition-colors cursor-pointer",
                        item.isStarred
                          ? "text-amber-500 hover:text-amber-600"
                          : "text-neutral-300 dark:text-neutral-700 hover:text-neutral-500 dark:hover:text-neutral-400"
                      )}
                    >
                      <Star
                        className="w-3.5 h-3.5"
                        fill={item.isStarred ? "currentColor" : "none"}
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
