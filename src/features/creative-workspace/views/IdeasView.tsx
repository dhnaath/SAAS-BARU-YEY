import React, { useState, useEffect, useMemo, useRef } from "react";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "../legacySeedFingerprints";
import {
  Lightbulb,
  Plus,
  Search,
  Star,
  Trash2,
  Edit3,
  Download,
  Upload,
  X,
  Kanban,
  LayoutGrid,
  Grid2X2,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { ExpandPopoverModal } from "@/components/ui/ExpandPopoverModal";

export type IdeaStage =
  | "Brainstorming"
  | "Riset & Validasi"
  | "Prototipe / Eksperimen"
  | "Siap Eksekusi"
  | "Selesai / Terwujud"
  | "Arsip";

export type IdeaCategory =
  | "Produk & Layanan"
  | "Strategi Bisnis"
  | "Efisiensi Operasional"
  | "Pemasaran & Konten"
  | "R&D & Teknologi"
  | "Finansial & Investasi";

export type IdeaImpact = "Tinggi" | "Sedang" | "Rendah";
export type IdeaEffort = "Mudah" | "Sedang" | "Kompleks";

export type ChecklistItem = {
  id: string;
  text: string;
  done: boolean;
};

export type IdeaItem = {
  id: string;
  title: string;
  description: string;
  category: IdeaCategory;
  stage: IdeaStage;
  impact: IdeaImpact;
  effort: IdeaEffort;
  votes: number;
  isStarred: boolean;
  tags: string[];
  checklist: ChecklistItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

const STAGES: IdeaStage[] = [
  "Brainstorming",
  "Riset & Validasi",
  "Prototipe / Eksperimen",
  "Siap Eksekusi",
  "Selesai / Terwujud",
  "Arsip",
];

const CATEGORIES: IdeaCategory[] = [
  "Produk & Layanan",
  "Strategi Bisnis",
  "Efisiensi Operasional",
  "Pemasaran & Konten",
  "R&D & Teknologi",
  "Finansial & Investasi",
];

const INITIAL_IDEAS: IdeaItem[] = [];

const STORAGE_KEY = "wira_ideas_lab_v2";

export function IdeasView() {
  const [ideas, setIdeas] = useState<IdeaItem[]>(() => loadSanitizedLocalCollection<IdeaItem>(STORAGE_KEY, LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.ideas));

  const [viewMode, setViewMode] = useState<"grid" | "kanban" | "matrix">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("Semua");
  const [filterStage, setFilterStage] = useState<string>("Semua");
  const [onlyStarred, setOnlyStarred] = useState(false);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<IdeaItem | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
    } catch {
      // ignore
    }
  }, [ideas]);

  const handleVote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setIdeas((prev) =>
      prev.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item))
    );
  };

  const handleToggleStar = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setIdeas((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isStarred: !item.isStarred } : item))
    );
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm("Hapus ide ini dari bank inovasi?")) {
      setIdeas((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleSaveIdea = (ideaData: Omit<IdeaItem, "id" | "createdAt" | "updatedAt">) => {
    const today = new Date().toISOString().slice(0, 10);
    if (editingIdea) {
      setIdeas((prev) =>
        prev.map((item) =>
          item.id === editingIdea.id
            ? { ...item, ...ideaData, updatedAt: today }
            : item
        )
      );
    } else {
      const newIdea: IdeaItem = {
        ...ideaData,
        id: `idea-${Date.now()}`,
        createdAt: today,
        updatedAt: today,
      };
      setIdeas((prev) => [newIdea, ...prev]);
    }
    setIsModalOpen(false);
    setEditingIdea(null);
  };

  const filteredIdeas = useMemo(() => {
    return ideas.filter((item) => {
      if (onlyStarred && !item.isStarred) return false;
      if (filterCategory !== "Semua" && item.category !== filterCategory) return false;
      if (filterStage !== "Semua" && item.stage !== filterStage) return false;
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q)) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ideas, onlyStarred, filterCategory, filterStage, searchQuery]);

  const exportJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(ideas, null, 2));
    const a = document.createElement("a");
    a.href = dataStr;
    a.download = `bank_ide_inovasi_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (Array.isArray(parsed)) {
          setIdeas(parsed);
        }
      } catch {
        alert("File JSON tidak valid.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="max-w-6xl mx-auto w-full space-y-4 py-1">
      {/* Hidden JSON import input triggered from ShellHeader */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={importJSON}
        className="hidden"
      />

      {/* Top-Right Floating Pill Header Actions */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Tampilan Grid"
              aria-label="Grid"
              aria-pressed={viewMode === "grid"}
              className={`group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <LayoutGrid size={20} className="shrink-0 transition-transform duration-200" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              title="Tampilan Kanban"
              aria-label="Kanban"
              aria-pressed={viewMode === "kanban"}
              className={`group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                viewMode === "kanban"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Kanban size={20} className="shrink-0 transition-transform duration-200" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode("matrix")}
              title="Tampilan Matriks"
              aria-label="Matriks"
              aria-pressed={viewMode === "matrix"}
              className={`group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                viewMode === "matrix"
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Grid2X2 size={20} className="shrink-0 transition-transform duration-200" />
            </button>

            <span
              aria-hidden="true"
              className="mx-0.5 h-5 w-px rounded-full bg-border/70 shrink-0"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Impor JSON"
              aria-label="Impor"
              className="group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Upload size={20} className="shrink-0 transition-transform duration-200" />
            </button>

            <button
              type="button"
              onClick={exportJSON}
              title="Ekspor JSON"
              aria-label="Ekspor"
              className="group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Download size={20} className="shrink-0 transition-transform duration-200" />
            </button>

            <span
              aria-hidden="true"
              className="mx-0.5 h-5 w-px rounded-full bg-border/70 shrink-0"
            />

            <button
              type="button"
              onClick={() => {
                setEditingIdea(null);
                setIsModalOpen(true);
              }}
              title="Ide Baru"
              aria-label="Ide Baru"
              aria-pressed={isModalOpen}
              className={`group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                isModalOpen
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Plus size={20} className="shrink-0 transition-transform duration-200 group-hover:rotate-90" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Clean Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pb-2 border-b border-border/80">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground size-4 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ide, topik inovasi, atau #tagar..."
            className="w-full h-9 pl-9 pr-8 text-xs bg-card border border-border rounded-lg outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary placeholder:text-muted-foreground/60"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Filter Row: Category & Stage */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
          {["Semua", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors border",
                filterCategory === cat
                  ? "border-primary/40 bg-primary/10 text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              {cat}
              {cat === "Semua" && ` (${ideas.length})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setOnlyStarred((prev) => !prev)}
            className={cn(
              "h-7 px-2.5 rounded border flex items-center gap-1 transition-colors",
              onlyStarred
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <Star size={12} className={onlyStarred ? "fill-current" : ""} />
            <span>Favorit</span>
          </button>

          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="h-7 px-2 bg-card border border-border rounded text-foreground text-xs outline-none"
          >
            <option value="Semua">Semua Tahapan</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* VIEW: GRID */}
      {viewMode === "grid" && (
        <>
          {filteredIdeas.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-border rounded-xl bg-card/40">
              <Lightbulb className="mx-auto size-8 text-muted-foreground/60 mb-2" />
              <h3 className="text-sm font-semibold text-foreground">Tidak Ada Ide Ditemukan</h3>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
                Coba sesuaikan filter kategori atau kata kunci pencarian Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredIdeas.map((idea) => {
                const doneChecklist = idea.checklist.filter((c) => c.done).length;
                return (
                  <div
                    key={idea.id}
                    onClick={() => {
                      setEditingIdea(idea);
                      setIsModalOpen(true);
                    }}
                    className="group relative flex flex-col justify-between p-4 rounded-xl border border-border bg-card hover:border-foreground/20 hover:shadow-xs transition-all cursor-pointer"
                  >
                    <div>
                      {/* Top Bar: Stage, Star, Vote */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded">
                          {idea.stage}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => handleToggleStar(idea.id, e)}
                            className="p-1 text-muted-foreground hover:text-amber-500 transition-colors"
                            title="Tandai favorit"
                          >
                            <Star
                              size={13}
                              className={
                                idea.isStarred
                                  ? "fill-amber-400 text-amber-400"
                                  : ""
                              }
                            />
                          </button>
                          <button
                            onClick={(e) => handleVote(idea.id, e)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-border bg-muted/40 hover:bg-muted text-[11px] font-semibold text-foreground transition-colors"
                            title="Beri dukungan ide"
                          >
                            <ChevronUp size={12} className="text-primary" />
                            <span>{idea.votes}</span>
                          </button>
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="font-semibold text-sm text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {idea.title}
                      </h3>

                      {/* Description */}
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mt-1.5">
                        {idea.description}
                      </p>
                    </div>

                    {/* Footer Info */}
                    <div className="mt-3.5 pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-muted px-1.5 py-0.5 rounded text-[10px]">
                          Dampak: {idea.impact}
                        </span>
                        {idea.checklist.length > 0 && (
                          <span className="text-[10px] text-muted-foreground">
                            ✓ {doneChecklist}/{idea.checklist.length}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingIdea(idea);
                            setIsModalOpen(true);
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-primary"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          onClick={(e) => handleDelete(idea.id, e)}
                          className="p-1 rounded text-muted-foreground hover:text-rose-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW: KANBAN */}
      {viewMode === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 overflow-x-auto pb-4">
          {STAGES.filter((s) => s !== "Arsip").map((stage) => {
            const stageIdeas = filteredIdeas.filter((i) => i.stage === stage);
            return (
              <div
                key={stage}
                className="bg-card border border-border rounded-xl p-3 flex flex-col min-w-[240px]"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/60">
                  <span className="text-xs font-semibold text-foreground">{stage}</span>
                  <span className="text-[10px] font-medium bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                    {stageIdeas.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1 min-h-[160px]">
                  {stageIdeas.map((idea) => (
                    <div
                      key={idea.id}
                      onClick={() => {
                        setEditingIdea(idea);
                        setIsModalOpen(true);
                      }}
                      className="p-3 rounded-lg border border-border bg-background hover:border-foreground/20 hover:shadow-xs transition-all cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>{idea.category}</span>
                        <span className="font-semibold text-foreground">▲ {idea.votes}</span>
                      </div>
                      <h4 className="text-xs font-semibold text-foreground line-clamp-2">
                        {idea.title}
                      </h4>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                        <span>{idea.impact} Impact</span>
                        <span>{idea.effort} Effort</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW: MATRIX 2x2 */}
      {viewMode === "matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
          {/* Quadrant 1: Quick Wins (Tinggi / Mudah) */}
          <div className="border border-border rounded-xl bg-card p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <h4 className="text-xs font-bold text-foreground">1. Quick Wins (Prioritas Cepat)</h4>
                <p className="text-[10px] text-muted-foreground">Dampak Tinggi · Upaya Mudah</p>
              </div>
              <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded">
                Segera Eksekusi
              </span>
            </div>
            <div className="space-y-2">
              {filteredIdeas
                .filter((i) => i.impact === "Tinggi" && i.effort === "Mudah")
                .map((i) => (
                  <div
                    key={i.id}
                    onClick={() => {
                      setEditingIdea(i);
                      setIsModalOpen(true);
                    }}
                    className="p-2.5 rounded-lg border border-border bg-background hover:border-foreground/20 cursor-pointer flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground truncate pr-2">{i.title}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">▲ {i.votes}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Quadrant 2: Strategic Initiatives (Tinggi / Sedang-Kompleks) */}
          <div className="border border-border rounded-xl bg-card p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <h4 className="text-xs font-bold text-foreground">2. Inisiatif Strategis Utama</h4>
                <p className="text-[10px] text-muted-foreground">Dampak Tinggi · Upaya Sedang/Kompleks</p>
              </div>
              <span className="text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded">
                Rencanakan Matang
              </span>
            </div>
            <div className="space-y-2">
              {filteredIdeas
                .filter((i) => i.impact === "Tinggi" && i.effort !== "Mudah")
                .map((i) => (
                  <div
                    key={i.id}
                    onClick={() => {
                      setEditingIdea(i);
                      setIsModalOpen(true);
                    }}
                    className="p-2.5 rounded-lg border border-border bg-background hover:border-foreground/20 cursor-pointer flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground truncate pr-2">{i.title}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">▲ {i.votes}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Quadrant 3: Fill-ins (Sedang-Rendah / Mudah) */}
          <div className="border border-border rounded-xl bg-card p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <h4 className="text-xs font-bold text-foreground">3. Tugas Pengisi Waktu</h4>
                <p className="text-[10px] text-muted-foreground">Dampak Sedang/Rendah · Upaya Mudah</p>
              </div>
              <span className="text-xs font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded">
                Dikerjakan Fleksibel
              </span>
            </div>
            <div className="space-y-2">
              {filteredIdeas
                .filter((i) => i.impact !== "Tinggi" && i.effort === "Mudah")
                .map((i) => (
                  <div
                    key={i.id}
                    onClick={() => {
                      setEditingIdea(i);
                      setIsModalOpen(true);
                    }}
                    className="p-2.5 rounded-lg border border-border bg-background hover:border-foreground/20 cursor-pointer flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground truncate pr-2">{i.title}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">▲ {i.votes}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Quadrant 4: Re-evaluate (Rendah / Kompleks) */}
          <div className="border border-border rounded-xl bg-card p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div>
                <h4 className="text-xs font-bold text-foreground">4. Evaluasi Kembali / Deprioritas</h4>
                <p className="text-[10px] text-muted-foreground">Dampak Sedang/Rendah · Upaya Kompleks</p>
              </div>
              <span className="text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded">
                Tunda / Tinjau
              </span>
            </div>
            <div className="space-y-2">
              {filteredIdeas
                .filter((i) => i.impact !== "Tinggi" && i.effort !== "Mudah")
                .map((i) => (
                  <div
                    key={i.id}
                    onClick={() => {
                      setEditingIdea(i);
                      setIsModalOpen(true);
                    }}
                    className="p-2.5 rounded-lg border border-border bg-background hover:border-foreground/20 cursor-pointer flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground truncate pr-2">{i.title}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">▲ {i.votes}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Form */}
      {isModalOpen && (
        <IdeaFormModal
          initialData={editingIdea}
          onClose={() => {
            setIsModalOpen(false);
            setEditingIdea(null);
          }}
          onSave={handleSaveIdea}
        />
      )}
    </div>
  );
}

// Modal Component
function IdeaFormModal({
  initialData,
  onClose,
  onSave,
}: {
  initialData: IdeaItem | null;
  onClose: () => void;
  onSave: (idea: Omit<IdeaItem, "id" | "createdAt" | "updatedAt">) => void;
}) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [category, setCategory] = useState<IdeaCategory>(
    initialData?.category || "Produk & Layanan"
  );
  const [stage, setStage] = useState<IdeaStage>(initialData?.stage || "Brainstorming");
  const [impact, setImpact] = useState<IdeaImpact>(initialData?.impact || "Tinggi");
  const [effort, setEffort] = useState<IdeaEffort>(initialData?.effort || "Sedang");
  const [tagsInput, setTagsInput] = useState(initialData?.tags.join(", ") || "");
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [isStarred, setIsStarred] = useState(initialData?.isStarred || false);
  const [votes, setVotes] = useState(initialData?.votes || 1);

  // Checklist
  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    initialData?.checklist || []
  );
  const [newChecklistText, setNewChecklistText] = useState("");

  const handleAddChecklist = () => {
    if (!newChecklistText.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: `check-${Date.now()}`, text: newChecklistText.trim(), done: false },
    ]);
    setNewChecklistText("");
  };

  const toggleCheck = (id: string) => {
    setChecklist((prev) =>
      prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c))
    );
  };

  const removeCheck = (id: string) => {
    setChecklist((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Judul ide wajib diisi.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter((t) => t.length > 0);

    onSave({
      title: title.trim(),
      description: description.trim(),
      category,
      stage,
      impact,
      effort,
      votes,
      isStarred,
      tags,
      checklist,
      notes: notes.trim(),
    });
  };

  return (
    <ExpandPopoverModal
      isOpen={true}
      onClose={onClose}
      title={initialData ? "Edit Gagasan Inovasi" : "Daftarkan Ide Baru"}
      subtitle="Definisikan gagasan bisnis, dampak & validasinya."
      icon={<Lightbulb size={15} strokeWidth={2.2} />}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="ideas-form-modal"
            className="px-4 py-1.5 rounded-full text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-colors shadow-xs cursor-pointer"
          >
            Simpan Ide
          </button>
        </div>
      }
    >
      <form id="ideas-form-modal" onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Judul Gagasan *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Modul Audit Diagnostik Mandiri..."
            className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IdeaCategory)}
              className="w-full px-2.5 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Tahapan Pipeline</label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as IdeaStage)}
              className="w-full px-2.5 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Estimasi Dampak</label>
            <select
              value={impact}
              onChange={(e) => setImpact(e.target.value as IdeaImpact)}
              className="w-full px-2.5 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            >
              <option value="Tinggi">Tinggi (High Impact)</option>
              <option value="Sedang">Sedang (Moderate)</option>
              <option value="Rendah">Rendah (Low Impact)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Tingkat Upaya</label>
            <select
              value={effort}
              onChange={(e) => setEffort(e.target.value as IdeaEffort)}
              className="w-full px-2.5 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            >
              <option value="Mudah">Mudah (Low Effort)</option>
              <option value="Sedang">Sedang (Moderate)</option>
              <option value="Kompleks">Kompleks (High Effort)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Deskripsi Singkat</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan masalah yang diselesaikan dan solusi..."
            className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary/50 outline-none resize-none leading-relaxed"
          />
        </div>

        {/* Checklist Milestones */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Milestone & Validasi</label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newChecklistText}
              onChange={(e) => setNewChecklistText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddChecklist();
                }
              }}
              placeholder="Tambahkan butir aksi validasi..."
              className="flex-1 px-3 py-1.5 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            />
            <button
              type="button"
              onClick={handleAddChecklist}
              className="px-3 py-1.5 text-xs font-semibold bg-neutral-100 dark:bg-zinc-800 hover:bg-neutral-200/70 dark:hover:bg-zinc-700 rounded-full text-foreground transition-colors cursor-pointer"
            >
              Tambah
            </button>
          </div>

          {checklist.length > 0 && (
            <div className="space-y-1 max-h-28 overflow-y-auto pt-0.5">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-neutral-50 dark:bg-zinc-800/70 border border-neutral-200/60 dark:border-zinc-700/50 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => toggleCheck(item.id)}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span className={`truncate ${item.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {item.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCheck(item.id)}
                    className="text-muted-foreground hover:text-rose-500 shrink-0 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 pt-0.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">Tagar (pisahkan koma)</label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Digital, Produk, Revenue"
              className="w-full px-3 py-1.5 text-xs bg-neutral-50 dark:bg-zinc-800/80 border border-neutral-200/80 dark:border-zinc-700/70 rounded-2xl outline-none"
            />
          </div>

          <label
            htmlFor="starCheck"
            className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-neutral-50 dark:bg-zinc-800/70 border border-neutral-200/70 dark:border-zinc-700/60 text-xs font-medium text-foreground cursor-pointer"
          >
            <input
              type="checkbox"
              id="starCheck"
              checked={isStarred}
              onChange={(e) => setIsStarred(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            <span>Tandai sebagai Inisiatif Favorit</span>
          </label>
        </div>
      </form>
    </ExpandPopoverModal>
  );
}
