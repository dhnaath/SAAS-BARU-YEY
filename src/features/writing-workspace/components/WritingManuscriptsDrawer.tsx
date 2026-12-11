import React, { useMemo, useState } from "react";
import {
  Copy,
  FilePlus2,
  LayoutTemplate,
  Search,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WritingManuscript } from "../types";
import {
  WRITING_STATUSES,
  computeWritingStats,
  formatWritingDate,
} from "../writingWorkspaceUtils";

interface WritingManuscriptsDrawerProps {
  manuscripts: WritingManuscript[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onDuplicate: (ms: WritingManuscript) => void;
  onDelete: (id: string) => void;
  onOpenTemplates: () => void;
}

export function WritingManuscriptsDrawer({
  manuscripts,
  activeId,
  onSelect,
  onCreateNew,
  onDuplicate,
  onDelete,
  onOpenTemplates,
}: WritingManuscriptsDrawerProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return manuscripts.filter((ms) => {
      if (statusFilter !== "Semua" && ms.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ms.title.toLowerCase().includes(q) ||
        ms.subtitle.toLowerCase().includes(q) ||
        ms.authorOrClient.toLowerCase().includes(q) ||
        ms.blocks.some((b) => b.text.toLowerCase().includes(q))
      );
    });
  }, [manuscripts, search, statusFilter]);

  return (
    <aside
      aria-label="Daftar naskah tersimpan"
      className="w-full lg:w-[270px] shrink-0 border-r border-border bg-card flex flex-col h-full min-h-0"
    >
      <div className="shrink-0 p-3 border-b border-border space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground tabular-nums">
            Daftar Naskah ({manuscripts.length})
          </span>
          <button
            type="button"
            onClick={onCreateNew}
            title="Buat naskah kosong baru"
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border bg-background text-[11px] font-medium text-foreground hover:bg-muted whitespace-nowrap"
          >
            <FilePlus2 className="w-3 h-3" />
            Baru
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari naskah..."
            aria-label="Cari daftar naskah"
            className="w-full h-8 rounded-md border border-input bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {["Semua", ...WRITING_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "h-6 px-2 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0",
                statusFilter === st
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {manuscripts.length === 0 ? (
          <div className="p-3 text-center space-y-2.5">
            <p className="text-xs font-medium text-foreground">
              Belum ada naskah tersimpan
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Mulai mengetik pada bidang judul atau blok pertama di editor — naskah akan tersimpan otomatis di browser ini.
            </p>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-border bg-background text-[11px] font-medium text-foreground hover:bg-muted"
            >
              <LayoutTemplate className="w-3 h-3" />
              Pilih Template
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-3 text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              Tidak ada naskah yang cocok.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("Semua");
              }}
              className="text-xs font-medium text-foreground underline"
            >
              Reset filter
            </button>
          </div>
        ) : (
          filtered.map((ms) => {
            const isSelected = ms.id === activeId;
            const stats = computeWritingStats(ms);
            const confirming = pendingDeleteId === ms.id;

            return (
              <div
                key={ms.id}
                className={cn(
                  "rounded-lg border p-2.5 transition-colors",
                  isSelected
                    ? "border-foreground/50 bg-muted/60"
                    : "border-transparent hover:border-border hover:bg-muted/30"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(ms.id)}
                  className="w-full text-left space-y-1"
                >
                  <p className="text-xs font-semibold text-foreground line-clamp-1">
                    {ms.title.trim() || "Naskah Tanpa Judul"}
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {ms.status} · {stats.words} kata ·{" "}
                    {formatWritingDate(ms.updatedAt)}
                  </p>
                </button>

                {confirming ? (
                  <div className="mt-2 pt-2 border-t border-border/70 flex items-center justify-between gap-1 text-[11px]">
                    <span className="text-destructive font-medium">
                      Hapus naskah?
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(ms.id);
                          setPendingDeleteId(null);
                        }}
                        className="h-6 px-2 rounded bg-destructive text-destructive-foreground font-medium"
                      >
                        Ya
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="h-6 px-2 rounded border border-border bg-background text-foreground"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => onDuplicate(ms)}
                      title="Duplikat naskah"
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      <Copy className="w-3 h-3" />
                      Salin
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(ms.id)}
                      title="Hapus naskah"
                      className="inline-flex items-center gap-1 hover:text-destructive"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
