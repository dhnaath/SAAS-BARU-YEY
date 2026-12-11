import React, { useMemo, useState } from "react";
import {
  ChevronUp,
  Copy,
  FilePlus2,
  Lightbulb,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CreativeIdeaRecord } from "../types";
import {
  IDEA_CATEGORIES,
  IDEA_STAGES,
  calculateIdeaMetrics,
  formatIDR,
  formatShortDate,
  recordToDraft,
} from "../creativeIdeasUtils";

interface SavedIdeasPanelProps {
  ideas: CreativeIdeaRecord[];
  activeIdeaId: string | null;
  isSimulation: boolean;
  onSelectIdea: (record: CreativeIdeaRecord) => void;
  onDuplicateIdea: (record: CreativeIdeaRecord) => void;
  onDeleteIdea: (id: string) => void;
  onToggleStar: (id: string) => void;
  onUpvote: (id: string) => void;
  onCreateNew: () => void;
  onOpenTemplates: () => void;
  onSwitchToSimulation: () => void;
}

export function SavedIdeasPanel({
  ideas,
  activeIdeaId,
  isSimulation,
  onSelectIdea,
  onDuplicateIdea,
  onDeleteIdea,
  onToggleStar,
  onUpvote,
  onCreateNew,
  onOpenTemplates,
  onSwitchToSimulation,
}: SavedIdeasPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("Semua");
  const [filterStage, setFilterStage] = useState<string>("Semua");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((item) => {
      if (onlyStarred && !item.isStarred) return false;
      if (filterCategory !== "Semua" && item.category !== filterCategory) {
        return false;
      }
      if (filterStage !== "Semua" && item.stage !== filterStage) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.targetAudience.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ideas, onlyStarred, filterCategory, filterStage, searchQuery]);

  return (
    <div className="flex flex-col h-full min-h-0 bg-muted/20">
      {/* Search & Filter Toolbar */}
      <div className="shrink-0 p-4 border-b border-border bg-card space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, ringkasan, audiens, atau tag..."
            aria-label="Cari ide tersimpan"
            className="w-full h-9 rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter kategori"
            className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="Semua">Semua Kategori</option>
            {IDEA_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            aria-label="Filter tahap"
            className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="Semua">Semua Tahap</option>
            {IDEA_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyStarred((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 h-8 px-2.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0",
              onlyStarred
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            <Star className="w-3 h-3" />
            Favorit
          </button>
        </div>
      </div>

      {/* Saved Ideas List */}
      <div className="flex-1 overflow-y-auto p-4">
        {ideas.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center space-y-3">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <p className="text-sm font-medium text-foreground">
                Belum ada ide tersimpan
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Lengkapi formulir ide di sisi kiri lalu klik Simpan Ide, atau pilih salah satu template brief sebagai titik awal.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Tulis Ide Pertama
              </button>
              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
              >
                Katalog Template
              </button>
              {!isSimulation && (
                <button
                  type="button"
                  onClick={onSwitchToSimulation}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                >
                  Coba Simulasi
                </button>
              )}
            </div>
          </div>
        ) : filteredIdeas.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center space-y-2">
            <p className="text-sm font-medium text-foreground">
              Tidak ada ide yang cocok dengan filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterCategory("Semua");
                setFilterStage("Semua");
                setOnlyStarred(false);
              }}
              className="inline-flex items-center h-8 px-3 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredIdeas.map((item) => {
              const calc = calculateIdeaMetrics(recordToDraft(item));
              const isSelected = activeIdeaId === item.id;
              const confirmingDelete = pendingDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "rounded-xl border bg-card p-3.5 transition-colors",
                    isSelected
                      ? "border-foreground ring-1 ring-foreground/20"
                      : "border-border hover:border-foreground/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectIdea(item)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.stage}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatShortDate(item.updatedAt)}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-foreground group-hover:underline truncate">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleStar(item.id)}
                        title={
                          item.isStarred
                            ? "Hapus dari favorit"
                            : "Tandai favorit"
                        }
                        aria-label={
                          item.isStarred
                            ? "Hapus dari favorit"
                            : "Tandai favorit"
                        }
                        className={cn(
                          "h-7 w-7 inline-flex items-center justify-center rounded-md border border-transparent hover:bg-muted transition-colors",
                          item.isStarred
                            ? "text-amber-500"
                            : "text-muted-foreground"
                        )}
                      >
                        <Star
                          className={cn(
                            "w-3.5 h-3.5",
                            item.isStarred && "fill-current"
                          )}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpvote(item.id)}
                        title="Tambah dukungan suara"
                        aria-label={`Dukung ide ${item.title}`}
                        className="inline-flex items-center gap-0.5 h-7 px-2 rounded-md border border-border bg-background text-xs font-medium text-foreground hover:bg-muted tabular-nums transition-colors"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                        {item.votes}
                      </button>
                    </div>
                  </div>

                  {/* Metrics line & row actions */}
                  <div className="mt-3 pt-2.5 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground tabular-nums">
                      <span className="font-medium text-foreground">
                        Indeks{" "}
                        {calc.priorityIndex !== null
                          ? calc.priorityIndex.toFixed(1)
                          : "—"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{calc.totalHours} jam</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatIDR(calc.totalBudget)}</span>
                    </div>

                    {confirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-destructive font-medium">
                          Hapus ide?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteIdea(item.id);
                            setPendingDeleteId(null);
                          }}
                          className="h-6 px-2 rounded bg-destructive text-destructive-foreground font-medium hover:opacity-90"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="h-6 px-2 rounded border border-border bg-background text-foreground hover:bg-muted"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectIdea(item)}
                          className="text-foreground font-medium hover:underline"
                        >
                          {isSelected ? "Sedang dibuka" : "Sunting"}
                        </button>
                        <span aria-hidden="true" className="text-border">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onDuplicateIdea(item)}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="w-3 h-3" />
                          Duplikat
                        </button>
                        <span aria-hidden="true" className="text-border">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(item.id)}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3 h-3" />
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
