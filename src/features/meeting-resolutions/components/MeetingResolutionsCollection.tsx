import React, { useRef } from "react";
import { Eye, Plus, RotateCcw, Scale } from "lucide-react";
import { MeetingResolutionRecord } from "../types";
import {
  DECISION_MECHANISM_LABEL,
  RESOLUTION_DOMAIN_META,
  RESOLUTION_STATUS_META,
  ResolutionViewMode,
  ResolutionsDataMode,
  formatResolutionDate,
} from "../meetingResolutionsUtils";

interface MeetingResolutionsCollectionProps {
  items: MeetingResolutionRecord[];
  totalCount: number;
  dataMode: ResolutionsDataMode;
  viewMode: ResolutionViewMode;
  selectedId: string | null;
  hasActiveFilters: boolean;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}

export function MeetingResolutionsCollection({
  items,
  totalCount,
  dataMode,
  viewMode,
  selectedId,
  hasActiveFilters,
  onSelect,
  onClearFilters,
  onOpenCreate,
  onSwitchToSimulation,
}: MeetingResolutionsCollectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleRowKeyDown = (e: React.KeyboardEvent, idx: number, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
      return;
    }
    if (e.key === "ArrowDown" && idx < items.length - 1) {
      e.preventDefault();
      const next = items[idx + 1];
      onSelect(next.id);
      containerRef.current
        ?.querySelector<HTMLElement>(`[data-resolution-row="${next.id}"]`)
        ?.focus();
    } else if (e.key === "ArrowUp" && idx > 0) {
      e.preventDefault();
      const prev = items[idx - 1];
      onSelect(prev.id);
      containerRef.current
        ?.querySelector<HTMLElement>(`[data-resolution-row="${prev.id}"]`)
        ?.focus();
    }
  };

  if (totalCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-3.5">
          <div className="mx-auto size-11 rounded-xl border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
            <Scale className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              {dataMode === "local"
                ? "Belum ada ketetapan rapat di penyimpanan lokal"
                : "Registri ketetapan simulasi kosong"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {dataMode === "local"
                ? "Catat keputusan resmi musyawarah atau rapat lengkap dengan nomor ketetapan, alasan pengambilan keputusan, opsi alternatif, dan penanggung jawab. Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Seluruh ketetapan simulasi telah dihapus. Gunakan tombol Reset Simulasi atau catat ketetapan baru."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Catat Ketetapan Pertama
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Eye className="size-3.5" />
                Pratinjau Simulasi
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-sm space-y-3">
          <div className="mx-auto size-10 rounded-lg border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
            <Scale className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak ada ketetapan yang cocok
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tidak ditemukan ketetapan rapat yang sesuai dengan kombinasi status, bidang, atau kata kunci pencarian saat ini.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              Hapus Filter
            </button>
          )}
        </div>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto divide-y divide-border"
      >
        {items.map((item, idx) => {
          const isSelected = item.id === selectedId;
          const statusMeta = RESOLUTION_STATUS_META[item.status];
          const domainMeta = RESOLUTION_DOMAIN_META[item.domain];

          return (
            <div
              key={item.id}
              data-resolution-row={item.id}
              role="option"
              aria-selected={isSelected}
              tabIndex={0}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => handleRowKeyDown(e, idx, item.id)}
              className={`px-4 sm:px-5 py-3.5 space-y-1.5 cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/80 ${
                isSelected
                  ? "bg-muted/80 shadow-[inset_3px_0_0_0_var(--color-primary)]"
                  : "hover:bg-muted/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-semibold text-foreground/90">
                    {item.resolutionNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{domainMeta.shortLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Berlaku {formatResolutionDate(item.effectiveDate)}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${statusMeta.textClass}`}
                >
                  <span className={`size-1.5 rounded-full ${statusMeta.dotClass}`} />
                  {statusMeta.label}
                </span>
              </div>

              <h3 className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                {item.title}
              </h3>

              <p className="text-xs text-muted-foreground line-clamp-1">
                {item.rationale || item.impactNotes || "Belum ada ringkasan alasan."}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                <span>
                  Mekanisme:{" "}
                  <span className="text-foreground/90 font-medium">
                    {DECISION_MECHANISM_LABEL[item.mechanism]}
                  </span>
                  {item.mechanism === "majority_vote" && item.votes && (
                    <span className="tabular-nums ml-1">
                      ({item.votes.approve}-{item.votes.reject}-{item.votes.abstain})
                    </span>
                  )}
                </span>
                <span>
                  Penanggung jawab:{" "}
                  <span className="text-foreground/90 font-medium">{item.owner}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Default T03 Table View
  return (
    <div ref={containerRef} className="flex-1 overflow-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 bg-card border-b border-border text-[11px] font-semibold text-muted-foreground">
          <tr>
            <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Nomor &amp; Efektif</th>
            <th className="py-2.5 px-3">Ketetapan &amp; Sumber Rapat</th>
            <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">Bidang</th>
            <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">Mekanisme</th>
            <th className="py-2.5 px-3 whitespace-nowrap hidden lg:table-cell">Penanggung Jawab</th>
            <th className="py-2.5 pl-3 pr-4 whitespace-nowrap text-right">Status</th>
          </tr>
        </thead>
        <tbody
          className="divide-y divide-border"
          role="listbox"
          aria-label="Registri ketetapan rapat"
        >
          {items.map((item, idx) => {
            const isSelected = item.id === selectedId;
            const statusMeta = RESOLUTION_STATUS_META[item.status];
            const domainMeta = RESOLUTION_DOMAIN_META[item.domain];

            return (
              <tr
                key={item.id}
                data-resolution-row={item.id}
                role="option"
                aria-selected={isSelected}
                tabIndex={0}
                onClick={() => onSelect(item.id)}
                onKeyDown={(e) => handleRowKeyDown(e, idx, item.id)}
                className={`cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/80 ${
                  isSelected
                    ? "bg-muted/80 shadow-[inset_3px_0_0_0_var(--color-primary)]"
                    : "hover:bg-muted/40"
                }`}
              >
                <td className="py-3 pl-4 pr-3 align-top whitespace-nowrap">
                  <div className="font-mono font-semibold text-foreground">
                    {item.resolutionNumber}
                  </div>
                  <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                    {formatResolutionDate(item.effectiveDate)}
                  </div>
                </td>

                <td className="py-3 px-3 align-top max-w-[340px]">
                  <div className="font-semibold text-foreground leading-snug line-clamp-1">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                    {item.meetingRef}
                  </div>
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap text-muted-foreground hidden sm:table-cell">
                  {domainMeta.shortLabel}
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap hidden md:table-cell">
                  <div className="text-foreground/90">
                    {DECISION_MECHANISM_LABEL[item.mechanism]}
                  </div>
                  {item.mechanism === "majority_vote" && item.votes && (
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      {item.votes.approve} setuju · {item.votes.reject} tolak ·{" "}
                      {item.votes.abstain} abstain
                    </div>
                  )}
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap text-foreground/90 hidden lg:table-cell">
                  <div>{item.owner}</div>
                  {item.reviewDate && (
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      Evaluasi {formatResolutionDate(item.reviewDate)}
                    </div>
                  )}
                </td>

                <td className="py-3 pl-3 pr-4 align-top whitespace-nowrap text-right">
                  <span
                    className={`inline-flex items-center justify-end gap-1.5 font-medium ${statusMeta.textClass}`}
                  >
                    <span className={`size-1.5 rounded-full ${statusMeta.dotClass}`} />
                    {statusMeta.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
