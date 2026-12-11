import React from "react";
import {
  CheckSquare,
  Columns3,
  Database,
  Eye,
  FilterX,
  Plus,
  Square,
} from "lucide-react";
import {
  DatabaseData,
  DatabaseField,
  DatabaseRecord,
  DatabaseTable,
} from "../types";
import {
  DatabaseCollectionView,
  DatabaseDataMode,
  formatFieldPlainText,
  getOptionColorClasses,
  getRecordDisplayTitle,
  resolveRelationLabels,
} from "../databaseCollectionUtils";

interface DatabaseCollectionPaneProps {
  table: DatabaseTable;
  fields: DatabaseField[];
  records: DatabaseRecord[];
  totalUnfilteredCount: number;
  allData: DatabaseData;
  viewMode: DatabaseCollectionView;
  dataMode: DatabaseDataMode;
  activeRecordId: string | null;
  selectedIds: string[];
  hasActiveFilters: boolean;
  onSelectRecord: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onResetFilters: () => void;
  onOpenCreateRecord: () => void;
  onOpenCreateField: () => void;
  onSwitchToSimulation: () => void;
}

export function DatabaseCollectionPane({
  table,
  fields,
  records,
  totalUnfilteredCount,
  allData,
  viewMode,
  dataMode,
  activeRecordId,
  selectedIds,
  hasActiveFilters,
  onSelectRecord,
  onToggleSelect,
  onToggleSelectAll,
  onResetFilters,
  onOpenCreateRecord,
  onOpenCreateField,
  onSwitchToSimulation,
}: DatabaseCollectionPaneProps) {
  const allSelected =
    records.length > 0 && records.every((r) => selectedIds.includes(r.id));

  // Show up to 5 most important columns in the master table (full fields editable in Inspector)
  const visibleTableFields = React.useMemo(() => {
    const primary = fields.find((f) => f.id === table.primaryFieldId);
    const others = fields.filter(
      (f) => f.id !== table.primaryFieldId && f.type !== "long_text"
    );
    const ordered = primary ? [primary, ...others] : others;
    return ordered.slice(0, 5);
  }, [fields, table.primaryFieldId]);

  const handleRowKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    recordId: string
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectRecord(recordId);
      return;
    }
    if (e.key === "ArrowDown" && index < records.length - 1) {
      e.preventDefault();
      const nextId = records[index + 1].id;
      onSelectRecord(nextId);
      document
        .querySelector<HTMLElement>(`[data-db-row-id="${nextId}"]`)
        ?.focus();
    } else if (e.key === "ArrowUp" && index > 0) {
      e.preventDefault();
      const prevId = records[index - 1].id;
      onSelectRecord(prevId);
      document
        .querySelector<HTMLElement>(`[data-db-row-id="${prevId}"]`)
        ?.focus();
    }
  };

  const renderCellDisplay = (rec: DatabaseRecord, field: DatabaseField) => {
    const raw = rec.values[field.id];

    if (field.type === "select") {
      if (!raw) return <span className="text-muted-foreground">—</span>;
      const opt = field.config?.options?.find((o) => o.id === raw || o.label === raw);
      const colors = getOptionColorClasses(opt?.color);
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className={`size-1.5 rounded-full shrink-0 ${colors.dot}`} />
          <span className={`font-medium ${colors.text}`}>
            {opt ? opt.label : String(raw)}
          </span>
        </span>
      );
    }

    if (field.type === "relation") {
      const labels = resolveRelationLabels(
        raw,
        field.config?.relatedTableId,
        allData
      );
      if (labels.length === 0) {
        return <span className="text-muted-foreground">—</span>;
      }
      return (
        <span className="truncate block max-w-[220px] text-foreground/90">
          {labels.join(" · ")}
        </span>
      );
    }

    const formatted = formatFieldPlainText(rec, field, allData);
    const isNumeric =
      field.type === "number" ||
      field.type === "currency" ||
      field.type === "date";

    return (
      <span
        className={`truncate block max-w-[260px] ${
          isNumeric ? "tabular-nums" : ""
        } ${formatted === "—" ? "text-muted-foreground" : "text-foreground/90"}`}
      >
        {formatted}
      </span>
    );
  };

  // 1. Empty collection state (table has 0 records)
  if (totalUnfilteredCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground">
          <Database className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Tabel &ldquo;{table.name}&rdquo; belum memiliki record
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          {dataMode === "local"
            ? "Skema kolom tabel sudah siap digunakan. Setiap record yang Anda tambahkan tersimpan secara lokal di browser ini dan belum tersinkron ke server."
            : "Seluruh record pada tabel simulasi ini telah dihapus. Tambahkan record baru atau reset pratinjau simulasi."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCreateRecord}
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-medium text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Tambah Record</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreateField}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Columns3 className="size-3.5" />
            <span>Tambah Kolom</span>
          </button>
          {dataMode === "local" && (
            <button
              type="button"
              onClick={onSwitchToSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Eye className="size-3.5" />
              <span>Lihat Pratinjau Simulasi</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. Empty search/filter state (T03 rule: provide clear filter button)
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center">
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
          <FilterX className="size-5" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          Tidak ada record yang cocok dengan pencarian atau filter aktif
        </h3>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Ubah kata kunci atau hapus filter untuk menampilkan seluruh{" "}
          <span className="font-medium text-foreground tabular-nums">
            {totalUnfilteredCount}
          </span>{" "}
          record pada tabel {table.name}.
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <FilterX className="size-3.5" />
            <span>Hapus Filter</span>
          </button>
        )}
      </div>
    );
  }

  // 3. Compact List View (T03 List)
  if (viewMode === "list") {
    const secondaryFields = visibleTableFields.filter(
      (f) => f.id !== table.primaryFieldId
    );
    return (
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2 text-[11px] text-muted-foreground">
          <button
            type="button"
            onClick={onToggleSelectAll}
            aria-label={allSelected ? "Batalkan pilih semua" : "Pilih semua record"}
            className="inline-flex items-center gap-2 hover:text-foreground cursor-pointer"
          >
            {allSelected ? (
              <CheckSquare className="size-4 text-foreground" />
            ) : (
              <Square className="size-4" />
            )}
            <span className="font-medium">
              Menampilkan{" "}
              <span className="text-foreground tabular-nums">{records.length}</span>{" "}
              dari{" "}
              <span className="text-foreground tabular-nums">
                {totalUnfilteredCount}
              </span>{" "}
              record
            </span>
          </button>
          <span className="hidden sm:inline">
            Klik baris atau gunakan ↑ ↓ untuk membuka rincian
          </span>
        </div>

        <div role="listbox" aria-label={`Daftar ${table.name}`} className="divide-y divide-border/70">
          {records.map((rec, idx) => {
            const isSelected = selectedIds.includes(rec.id);
            const isActive = activeRecordId === rec.id;
            const title = getRecordDisplayTitle(rec, table);
            const metaLine = secondaryFields
              .map((f) => {
                const txt = formatFieldPlainText(rec, f, allData);
                return txt !== "—" ? `${f.name}: ${txt}` : null;
              })
              .filter(Boolean) as string[];

            return (
              <div
                key={rec.id}
                role="option"
                aria-selected={isActive}
                data-db-row-id={rec.id}
                tabIndex={0}
                onClick={() => onSelectRecord(rec.id)}
                onKeyDown={(e) => handleRowKeyDown(e, idx, rec.id)}
                className={`flex items-start gap-3 px-3.5 py-3 text-xs transition-colors cursor-pointer focus:outline-none focus-visible:bg-muted/70 ${
                  isActive ? "bg-muted/75" : "hover:bg-muted/35"
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSelect(rec.id);
                  }}
                  aria-label={`Pilih ${title}`}
                  className="mt-0.5 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {isSelected ? (
                    <CheckSquare className="size-4 text-foreground" />
                  ) : (
                    <Square className="size-4" />
                  )}
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[13px] font-medium text-foreground truncate">
                    {title}
                  </div>
                  {metaLine.length > 0 && (
                    <div className="text-[11px] text-muted-foreground truncate tabular-nums">
                      {metaLine.join(" · ")}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. Structured Collection Table View (T03 Tabel — default for Database Manager)
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2 text-[11px] text-muted-foreground">
        <span>
          Menampilkan{" "}
          <strong className="font-medium text-foreground tabular-nums">
            {records.length}
          </strong>{" "}
          dari{" "}
          <strong className="font-medium text-foreground tabular-nums">
            {totalUnfilteredCount}
          </strong>{" "}
          record ·{" "}
          <span className="tabular-nums">{fields.length} kolom skema</span>
        </span>
        <span className="hidden sm:inline">
          Pilih baris untuk membaca &amp; menyunting seluruh field
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/20 text-[11px] font-medium text-muted-foreground">
              <th className="w-10 py-2.5 pl-3.5 pr-2">
                <button
                  type="button"
                  onClick={onToggleSelectAll}
                  aria-label={allSelected ? "Batalkan pilih semua" : "Pilih semua record"}
                  className="inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {allSelected ? (
                    <CheckSquare className="size-4 text-foreground" />
                  ) : (
                    <Square className="size-4" />
                  )}
                </button>
              </th>
              {visibleTableFields.map((field) => (
                <th
                  key={field.id}
                  className="py-2.5 px-3 whitespace-nowrap font-medium"
                >
                  {field.name}
                  {field.isRequired && (
                    <span className="ml-0.5 text-rose-500">*</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70 text-xs">
            {records.map((rec, idx) => {
              const isSelected = selectedIds.includes(rec.id);
              const isActive = activeRecordId === rec.id;
              const title = getRecordDisplayTitle(rec, table);

              return (
                <tr
                  key={rec.id}
                  data-db-row-id={rec.id}
                  tabIndex={0}
                  aria-selected={isActive}
                  onClick={() => onSelectRecord(rec.id)}
                  onKeyDown={(e) => handleRowKeyDown(e, idx, rec.id)}
                  className={`cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/70 ${
                    isActive ? "bg-muted/75" : "hover:bg-muted/35"
                  }`}
                >
                  <td
                    className="py-2.5 pl-3.5 pr-2 align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSelect(rec.id)}
                      aria-label={`Pilih ${title}`}
                      className="inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="size-4 text-foreground" />
                      ) : (
                        <Square className="size-4" />
                      )}
                    </button>
                  </td>

                  {visibleTableFields.map((field) => {
                    const isPrimary = field.id === table.primaryFieldId;
                    return (
                      <td
                        key={field.id}
                        className={`py-2.5 px-3 align-middle ${
                          isPrimary ? "font-medium text-foreground min-w-[200px]" : ""
                        }`}
                      >
                        {isPrimary ? (
                          <span className="block max-w-[280px] truncate">
                            {title}
                          </span>
                        ) : (
                          renderCellDisplay(rec, field)
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
