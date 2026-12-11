import React from "react";
import {
  Archive,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FilterX,
  LayoutTemplate,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Category, DocumentItem, DocumentVersion } from "../types";
import {
  STATUS_LABEL_ID,
  STATUS_TONE_CLASS,
  formatDocDate,
  isExpiringWithin30Days,
} from "../documentManagerUtils";

interface DocumentTablePaneProps {
  documents: DocumentItem[];
  totalCollectionCount: number;
  versions: DocumentVersion[];
  categories: Category[];
  selectedDocId: string | null;
  checkedIds: string[];
  isSimulation: boolean;
  hasActiveFilters: boolean;
  onSelectDoc: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleCheckAll: () => void;
  onClearChecked: () => void;
  onBulkArchive: () => void;
  onBulkExportJson: () => void;
  onResetFilters: () => void;
  onOpenCreate: () => void;
  onOpenTemplates: () => void;
  onSwitchToSimulation: () => void;
}

export function DocumentTablePane({
  documents,
  totalCollectionCount,
  versions,
  categories,
  selectedDocId,
  checkedIds,
  isSimulation,
  hasActiveFilters,
  onSelectDoc,
  onToggleCheck,
  onToggleCheckAll,
  onClearChecked,
  onBulkArchive,
  onBulkExportJson,
  onResetFilters,
  onOpenCreate,
  onOpenTemplates,
  onSwitchToSimulation,
}: DocumentTablePaneProps) {
  const categoryNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const versionById = React.useMemo(() => {
    const map = new Map<string, DocumentVersion>();
    versions.forEach((v) => map.set(v.id, v));
    return map;
  }, [versions]);

  const allVisibleChecked =
    documents.length > 0 && documents.every((d) => checkedIds.includes(d.id));

  if (totalCollectionCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="max-w-md w-full rounded-xl border border-border bg-card p-6 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
            <FileText className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-foreground">
              Belum ada dokumen di koleksi ini
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mulai dengan menambahkan dokumen baru atau gunakan katalog template dokumen baku. Seluruh data tersimpan secara lokal di browser ini dan belum tersinkron ke server.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Tambah Dokumen
            </button>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Katalog Template
            </button>
            {!isSimulation && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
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

  if (documents.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="max-w-sm w-full rounded-xl border border-border bg-card p-6 text-center space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
            <FilterX className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              Tidak ada dokumen yang cocok
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ubah kata kunci pencarian atau hapus filter aktif untuk menampilkan kembali daftar dokumen.
            </p>
          </div>
          {hasActiveFilters && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Hapus Filter
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-background">
      {/* Bulk Selection Bar */}
      {checkedIds.length > 0 && (
        <div className="shrink-0 px-4 py-2 border-b border-border bg-muted/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground tabular-nums">
            {checkedIds.length} dokumen terpilih
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBulkArchive}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <Archive className="w-3.5 h-3.5" />
              Arsipkan
            </button>
            <button
              type="button"
              onClick={onBulkExportJson}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor JSON
            </button>
            <button
              type="button"
              onClick={onClearChecked}
              className="h-7 px-2 text-muted-foreground hover:text-foreground whitespace-nowrap"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Master Collection Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-card border-b border-border">
            <tr className="text-[11px] font-medium text-muted-foreground">
              <th className="w-10 px-3 py-2.5 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleChecked}
                  onChange={onToggleCheckAll}
                  aria-label="Pilih semua dokumen yang tampil"
                  className="h-3.5 w-3.5 rounded border-input accent-primary cursor-pointer align-middle"
                />
              </th>
              <th className="px-3 py-2.5">Dokumen</th>
              <th className="hidden md:table-cell px-3 py-2.5 whitespace-nowrap">
                Kategori & Divisi
              </th>
              <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
              <th className="hidden sm:table-cell px-3 py-2.5 text-right whitespace-nowrap">
                Versi
              </th>
              <th className="hidden xl:table-cell px-3 py-2.5 text-right whitespace-nowrap">
                Diperbarui
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {documents.map((doc) => {
              const isSelected = selectedDocId === doc.id;
              const isChecked = checkedIds.includes(doc.id);
              const ver = doc.currentVersionId
                ? versionById.get(doc.currentVersionId)
                : undefined;
              const catName =
                (doc.documentType && categoryNameById.get(doc.documentType)) ||
                "Umum";
              const expiringSoon = isExpiringWithin30Days(doc);

              return (
                <tr
                  key={doc.id}
                  onClick={() => onSelectDoc(doc.id)}
                  className={cn(
                    "cursor-pointer transition-colors group",
                    isSelected
                      ? "bg-muted/70"
                      : "hover:bg-muted/35"
                  )}
                >
                  <td
                    className="w-10 px-3 py-3 text-center align-top"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleCheck(doc.id)}
                      aria-label={`Pilih ${doc.title}`}
                      className="h-3.5 w-3.5 mt-0.5 rounded border-input accent-primary cursor-pointer"
                    />
                  </td>

                  <td className="px-3 py-3 align-top min-w-[200px]">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                      <span className="font-mono">
                        {doc.metadata.documentNumber || "Tanpa nomor"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.confidentiality}</span>
                      {expiringSoon && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Segera kedaluwarsa
                          </span>
                        </>
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-0.5 text-sm font-medium text-foreground leading-snug line-clamp-1",
                        isSelected && "font-semibold"
                      )}
                    >
                      {doc.title}
                    </p>
                    {doc.description && (
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                        {doc.description}
                      </p>
                    )}
                  </td>

                  <td className="hidden md:table-cell px-3 py-3 align-top whitespace-nowrap">
                    <div className="text-xs font-medium text-foreground">
                      {catName}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {doc.metadata.department || "—"} · {doc.ownerName}
                    </div>
                  </td>

                  <td className="px-3 py-3 align-top whitespace-nowrap">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        STATUS_TONE_CLASS[doc.status]
                      )}
                    >
                      {STATUS_LABEL_ID[doc.status]}
                    </span>
                    <div className="sm:hidden text-[11px] text-muted-foreground tabular-nums mt-0.5">
                      v{ver?.versionNumber || "0.1"}
                    </div>
                  </td>

                  <td className="hidden sm:table-cell px-3 py-3 align-top text-right whitespace-nowrap">
                    <span className="text-xs font-mono text-foreground tabular-nums">
                      v{ver?.versionNumber || "0.1"}
                    </span>
                  </td>

                  <td className="hidden xl:table-cell px-3 py-3 align-top text-right whitespace-nowrap">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatDocDate(doc.updatedAt)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
