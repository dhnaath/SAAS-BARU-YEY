import React, { useRef } from "react";
import { AlertTriangle, Clock, Eye, Plus, RotateCcw } from "lucide-react";
import { IncidentRecord } from "../types";
import {
  INCIDENT_AREA_LABEL,
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  IncidentDataMode,
  IncidentViewMode,
  formatDurationShort,
  formatIncidentTimestamp,
  getIncidentDurationMinutes,
} from "../incidentLogUtils";

interface IncidentLogCollectionProps {
  items: IncidentRecord[];
  totalCount: number;
  dataMode: IncidentDataMode;
  viewMode: IncidentViewMode;
  selectedId: string | null;
  hasActiveFilters: boolean;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}

export function IncidentLogCollection({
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
}: IncidentLogCollectionProps) {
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
        ?.querySelector<HTMLElement>(`[data-incident-row="${next.id}"]`)
        ?.focus();
    } else if (e.key === "ArrowUp" && idx > 0) {
      e.preventDefault();
      const prev = items[idx - 1];
      onSelect(prev.id);
      containerRef.current
        ?.querySelector<HTMLElement>(`[data-incident-row="${prev.id}"]`)
        ?.focus();
    }
  };

  if (totalCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-3.5">
          <div className="mx-auto size-11 rounded-xl border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
            <AlertTriangle className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              {dataMode === "local"
                ? "Belum ada log insiden di penyimpanan lokal"
                : "Daftar insiden simulasi kosong"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {dataMode === "local"
                ? "Catat insiden operasional, tingkat keparahan (P1–P4), akar masalah (RCA), tindakan mitigasi, dan durasi pemulihan. Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Seluruh insiden simulasi telah dihapus. Gunakan tombol Reset Simulasi atau catat insiden baru."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Catat Insiden Pertama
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
            <AlertTriangle className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak ada insiden yang cocok
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tidak ditemukan log insiden yang sesuai dengan filter status, keparahan, area, atau kata kunci pencarian saat ini.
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
          const sevMeta = INCIDENT_SEVERITY_META[item.severity];
          const statusMeta = INCIDENT_STATUS_META[item.status];
          const duration = formatDurationShort(getIncidentDurationMinutes(item));

          return (
            <div
              key={item.id}
              data-incident-row={item.id}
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
                  <span
                    className={`size-2 rounded-full shrink-0 ${sevMeta.dotClass}`}
                    title={sevMeta.label}
                  />
                  <span className={`font-semibold ${sevMeta.textClass}`}>
                    {sevMeta.shortCode}
                  </span>
                  <span className="font-mono font-semibold text-foreground/90">
                    {item.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{INCIDENT_AREA_LABEL[item.area]}</span>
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
                {item.affectedSystem} — {item.impactSummary || item.rca || "Belum ada catatan dampak."}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                <span>
                  PIC:{" "}
                  <span className="text-foreground/90 font-medium">{item.pic}</span>
                </span>
                <div className="flex items-center gap-3 tabular-nums">
                  <span>{formatIncidentTimestamp(item.occurredAt)}</span>
                  <span className="inline-flex items-center gap-1 text-foreground/80 font-medium">
                    <Clock className="size-3 text-muted-foreground" />
                    {duration}
                  </span>
                </div>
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
            <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Kode &amp; Keparahan</th>
            <th className="py-2.5 px-3">Insiden &amp; Sistem Terdampak</th>
            <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">Area</th>
            <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">PIC Penanganan</th>
            <th className="py-2.5 px-3 whitespace-nowrap">Durasi</th>
            <th className="py-2.5 pl-3 pr-4 whitespace-nowrap text-right">Status</th>
          </tr>
        </thead>
        <tbody
          className="divide-y divide-border"
          role="listbox"
          aria-label="Daftar log insiden"
        >
          {items.map((item, idx) => {
            const isSelected = item.id === selectedId;
            const sevMeta = INCIDENT_SEVERITY_META[item.severity];
            const statusMeta = INCIDENT_STATUS_META[item.status];
            const duration = formatDurationShort(getIncidentDurationMinutes(item));

            return (
              <tr
                key={item.id}
                data-incident-row={item.id}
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
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2 rounded-full shrink-0 ${sevMeta.dotClass}`} />
                    <span className={`font-semibold ${sevMeta.textClass}`}>
                      {sevMeta.shortCode}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {item.code}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                    {formatIncidentTimestamp(item.occurredAt)}
                  </div>
                </td>

                <td className="py-3 px-3 align-top max-w-[340px]">
                  <div className="font-semibold text-foreground leading-snug line-clamp-1">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                    {item.affectedSystem}
                  </div>
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap text-muted-foreground hidden sm:table-cell">
                  {INCIDENT_AREA_LABEL[item.area]}
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap hidden md:table-cell">
                  <div className="text-foreground/90 font-medium">{item.pic}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Pelapor: {item.reportedBy}
                  </div>
                </td>

                <td className="py-3 px-3 align-top whitespace-nowrap tabular-nums">
                  <span
                    className={`font-medium ${
                      statusMeta.isResolved
                        ? "text-foreground/85"
                        : item.severity === "p1_critical"
                        ? "text-rose-600 dark:text-rose-400 font-semibold"
                        : "text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {duration}
                  </span>
                  <div className="text-[11px] text-muted-foreground">
                    {statusMeta.isResolved ? "MTTR" : "Berjalan"}
                  </div>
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
