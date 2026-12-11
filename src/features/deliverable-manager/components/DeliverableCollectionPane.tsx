import React, { useRef } from "react";
import {
  PackageCheck,
  Plus,
  Eye,
  RotateCcw,
  ChevronRight,
  AlertCircle,
  FileCheck2,
  GitBranch,
} from "lucide-react";
import { Deliverable } from "../types";
import {
  DELIVERABLE_STATUS_META,
  DeliverableDataMode,
  DeliverableViewMode,
  formatShortDate,
  getDodProgress,
  isDeliverableOverdue,
} from "../deliverableCollectionUtils";

interface DeliverableCollectionPaneProps {
  items: Deliverable[];
  totalCount: number;
  viewMode: DeliverableViewMode;
  dataMode: DeliverableDataMode;
  activeId: string | null;
  selectedIds: Set<string>;
  hasActiveFilters: boolean;
  onSelectActive: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onClearFilters: () => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}

export function DeliverableCollectionPane({
  items,
  totalCount,
  viewMode,
  dataMode,
  activeId,
  selectedIds,
  hasActiveFilters,
  onSelectActive,
  onToggleSelect,
  onToggleSelectAll,
  onClearFilters,
  onOpenCreate,
  onSwitchToSimulation,
}: DeliverableCollectionPaneProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const allVisibleSelected =
    items.length > 0 && items.every((item) => selectedIds.has(item.id));
  const someVisibleSelected =
    items.some((item) => selectedIds.has(item.id)) && !allVisibleSelected;

  const handleRowKeyDown = (e: React.KeyboardEvent, index: number, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      // Avoid hijacking spacebar when focus is inside a checkbox
      if (e.key === " " && (e.target as HTMLElement).tagName === "INPUT") return;
      e.preventDefault();
      onSelectActive(id);
      return;
    }

    if (e.key === "ArrowDown" && index < items.length - 1) {
      e.preventDefault();
      const next = items[index + 1];
      onSelectActive(next.id);
      const nextEl = scrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-deliverable-row="${next.id}"]`
      );
      nextEl?.focus();
    } else if (e.key === "ArrowUp" && index > 0) {
      e.preventDefault();
      const prev = items[index - 1];
      onSelectActive(prev.id);
      const prevEl = scrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-deliverable-row="${prev.id}"]`
      );
      prevEl?.focus();
    }
  };

  // Empty Collection State (no records at all)
  if (totalCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-xl border border-dashed border-border bg-card/50 p-7 text-center space-y-4">
          <div className="mx-auto size-11 rounded-lg border border-border bg-muted/60 flex items-center justify-center text-muted-foreground">
            <PackageCheck className="size-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-foreground">
              {dataMode === "local"
                ? "Belum ada deliverable di penyimpanan lokal"
                : "Daftar simulasi sedang kosong"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {dataMode === "local"
                ? "Tambahkan deliverable pertama untuk mendefinisikan kriteria Definition of Done (DoD), melacak versi pengajuan, dan mencatat persetujuan serah terima."
                : "Seluruh item simulasi telah dihapus. Tambahkan item baru atau gunakan tombol Reset Simulasi di atas."}
            </p>
            {dataMode === "local" && (
              <p className="text-[11px] text-muted-foreground/90 pt-1">
                Data disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Tambah Deliverable
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Eye className="size-3.5" />
                Lihat Pratinjau Simulasi
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Empty Search / Filter Result State
  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-xl border border-border bg-card/50 p-7 text-center space-y-3.5">
          <div className="mx-auto size-10 rounded-lg border border-border bg-muted/60 flex items-center justify-center text-muted-foreground">
            <FileCheck2 className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak ada deliverable yang cocok
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ubah kata kunci pencarian atau hapus filter yang sedang aktif untuk menampilkan seluruh{" "}
              <span className="tabular-nums font-medium text-foreground">{totalCount}</span>{" "}
              deliverable.
            </p>
          </div>
          {hasActiveFilters && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                Hapus Filter
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // View Mode 1: TABLE
  if (viewMode === "table") {
    return (
      <div ref={scrollContainerRef} className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-xs border-b border-border">
            <tr className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <th className="w-10 py-2.5 pl-4 pr-2">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someVisibleSelected;
                  }}
                  onChange={onToggleSelectAll}
                  aria-label="Pilih semua deliverable yang tampil"
                  className="rounded border-border cursor-pointer"
                />
              </th>
              <th className="py-2.5 px-3">Deliverable &amp; Proyek</th>
              <th className="py-2.5 px-3 w-36">Status</th>
              <th className="py-2.5 px-3 w-36">Kriteria DoD</th>
              <th className="py-2.5 px-3 w-28">Versi</th>
              <th className="py-2.5 px-3 w-36">Tenggat</th>
              <th className="py-2.5 px-3 w-36">PIC</th>
              <th className="w-8 py-2.5 pr-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {items.map((item, idx) => {
              const statusMeta = DELIVERABLE_STATUS_META[item.status];
              const dod = getDodProgress(item);
              const overdue = isDeliverableOverdue(item);
              const latestSub = item.submissions[item.submissions.length - 1];
              const isActive = item.id === activeId;
              const isChecked = selectedIds.has(item.id);

              return (
                <tr
                  key={item.id}
                  data-deliverable-row={item.id}
                  tabIndex={0}
                  onClick={() => onSelectActive(item.id)}
                  onKeyDown={(e) => handleRowKeyDown(e, idx, item.id)}
                  className={`group cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/80 ${
                    isActive
                      ? "bg-muted/75 shadow-[inset_2px_0_0_0_var(--color-primary)]"
                      : "hover:bg-muted/40"
                  }`}
                >
                  <td
                    className="py-3 pl-4 pr-2 align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleSelect(item.id)}
                      aria-label={`Pilih ${item.title}`}
                      className="rounded border-border cursor-pointer"
                    />
                  </td>

                  <td className="py-3 px-3 align-middle max-w-[300px]">
                    <div className="font-medium text-foreground truncate">{item.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {item.projectName?.trim() || "Tanpa Proyek"}
                    </div>
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <span className={`size-2 rounded-full shrink-0 ${statusMeta.dotClass}`} />
                      <span className={statusMeta.textClass}>{statusMeta.label}</span>
                    </span>
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap">
                    {dod.total > 0 ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                          <span className="text-foreground font-medium">
                            {dod.mandatoryTotal > 0
                              ? `${dod.mandatoryMet}/${dod.mandatoryTotal} wajib`
                              : `${dod.met}/${dod.total}`}
                          </span>
                          <span className="text-muted-foreground">{dod.percent}%</span>
                        </div>
                        <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              dod.isComplete ? "bg-emerald-500" : "bg-primary"
                            }`}
                            style={{ width: `${dod.percent}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-[11px]">Belum ada DoD</span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap tabular-nums">
                    {latestSub ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-foreground">
                        <GitBranch className="size-3 text-muted-foreground" />
                        {latestSub.version}
                        <span className="text-muted-foreground font-sans">
                          ({item.submissions.length})
                        </span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">Belum diajukan</span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-middle whitespace-nowrap tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 text-xs ${
                        overdue
                          ? "text-rose-600 dark:text-rose-400 font-medium"
                          : "text-foreground"
                      }`}
                    >
                      {overdue && <AlertCircle className="size-3.5 shrink-0" />}
                      {formatShortDate(item.dueAt)}
                    </span>
                  </td>

                  <td className="py-3 px-3 align-middle max-w-[140px]">
                    <span className="block truncate text-muted-foreground">{item.ownerName}</span>
                  </td>

                  <td className="py-3 pr-3 align-middle text-right">
                    <ChevronRight
                      className={`size-4 transition-transform ${
                        isActive
                          ? "text-foreground translate-x-0.5"
                          : "text-muted-foreground/60 group-hover:text-foreground"
                      }`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  // View Mode 2: LIST (Default T03 Master List)
  return (
    <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
      {/* Compact List Header Bar for Select All */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-2 border-b border-border bg-muted/70 backdrop-blur-xs text-[11px] text-muted-foreground">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            ref={(el) => {
              if (el) el.indeterminate = someVisibleSelected;
            }}
            onChange={onToggleSelectAll}
            className="rounded border-border cursor-pointer"
          />
          <span>
            Menampilkan <strong className="text-foreground tabular-nums">{items.length}</strong>{" "}
            dari <strong className="text-foreground tabular-nums">{totalCount}</strong> deliverable
          </span>
        </label>
        <span className="hidden sm:inline">Gunakan panah ↑/↓ lalu Enter untuk membuka detail</span>
      </div>

      <ul className="divide-y divide-border" role="listbox" aria-label="Daftar deliverable">
        {items.map((item, idx) => {
          const statusMeta = DELIVERABLE_STATUS_META[item.status];
          const dod = getDodProgress(item);
          const overdue = isDeliverableOverdue(item);
          const latestSub = item.submissions[item.submissions.length - 1];
          const isActive = item.id === activeId;
          const isChecked = selectedIds.has(item.id);

          return (
            <li
              key={item.id}
              data-deliverable-row={item.id}
              role="option"
              aria-selected={isActive}
              tabIndex={0}
              onClick={() => onSelectActive(item.id)}
              onKeyDown={(e) => handleRowKeyDown(e, idx, item.id)}
              className={`group flex items-start gap-3 px-4 py-3.5 cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/80 ${
                isActive
                  ? "bg-muted/75 shadow-[inset_3px_0_0_0_var(--color-primary)]"
                  : "hover:bg-muted/40"
              }`}
            >
              <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleSelect(item.id)}
                  aria-label={`Pilih ${item.title}`}
                  className="rounded border-border cursor-pointer"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className={`size-2 rounded-full shrink-0 ${statusMeta.dotClass}`}
                      title={statusMeta.label}
                    />
                    <h3 className="text-sm font-medium text-foreground truncate">{item.title}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                    <span className={`font-medium ${statusMeta.textClass}`}>
                      {statusMeta.label}
                    </span>
                    <ChevronRight
                      className={`size-4 transition-transform ${
                        isActive
                          ? "text-foreground translate-x-0.5"
                          : "text-muted-foreground/50 group-hover:text-foreground"
                      }`}
                    />
                  </div>
                </div>

                {item.description && (
                  <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="truncate max-w-[220px] text-foreground/80">
                    {item.projectName?.trim() || "Tanpa Proyek"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>PIC: {item.ownerName}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`inline-flex items-center gap-1 tabular-nums ${
                      overdue ? "text-rose-600 dark:text-rose-400 font-medium" : ""
                    }`}
                  >
                    {overdue && <AlertCircle className="size-3 shrink-0" />}
                    {overdue ? `Terlambat (${formatShortDate(item.dueAt)})` : formatShortDate(item.dueAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span>
                      DoD:{" "}
                      {dod.total > 0
                        ? dod.mandatoryTotal > 0
                          ? `${dod.mandatoryMet}/${dod.mandatoryTotal} wajib`
                          : `${dod.met}/${dod.total}`
                        : "—"}
                    </span>
                    {dod.total > 0 && (
                      <span className="inline-block h-1.5 w-12 rounded-full bg-muted overflow-hidden align-middle">
                        <span
                          className={`block h-full rounded-full ${
                            dod.isComplete ? "bg-emerald-500" : "bg-primary"
                          }`}
                          style={{ width: `${dod.percent}%` }}
                        />
                      </span>
                    )}
                  </span>
                  {latestSub && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-foreground/80">
                        <GitBranch className="size-3 text-muted-foreground" />
                        {latestSub.version}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
