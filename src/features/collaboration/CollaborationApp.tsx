import React, { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  Columns3,
  Eye,
  FilterX,
  List,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { getCurrentSession } from "@/core/session";
import { useCollaborationStore } from "./store";
import {
  CollaborationDataMode,
  CollaborationGrouping,
  CollaborationItem,
  CollaborationKind,
  CollaborationLayoutMode,
  CollaborationStage,
} from "./types";
import {
  CollaborationSimulationBundle,
  KIND_META,
  STAGE_MAP,
  createCollaborationSimulationBundle,
} from "./collaborationPipelineUtils";
import { CollaborationKanbanBoard } from "./components/CollaborationKanbanBoard";
import { CollaborationInspectorPanel } from "./components/CollaborationInspectorPanel";
import { CreateCollaborationModal } from "./components/CreateCollaborationModal";

export function CollaborationApp() {
  const localStore = useCollaborationStore();

  // Dual data mode: default "local" (empty initial state per AGENTS.md)
  // "simulation" stays strictly in memory and never touches localStorage
  const [dataMode, setDataMode] = useState<CollaborationDataMode>("local");
  const [simData, setSimData] = useState<CollaborationSimulationBundle>(() =>
    createCollaborationSimulationBundle()
  );

  // Page-level T04 controls
  const [layoutMode, setLayoutMode] = useState<CollaborationLayoutMode>("kanban");
  const [grouping, setGrouping] = useState<CollaborationGrouping>("none");
  const [kindFilter, setKindFilter] = useState<"all" | CollaborationKind>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Selected card & create modal
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialStage, setCreateInitialStage] =
    useState<CollaborationStage>("submitted");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Active collections
  const items = dataMode === "simulation" ? simData.items : localStore.items;
  const comments =
    dataMode === "simulation" ? simData.comments : localStore.comments;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== "all" && item.kind !== kindFilter) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.summary,
        item.teamName,
        item.requesterName,
        item.ownerName,
        item.collaborators.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, kindFilter, searchQuery]);

  const hasActiveFilters = kindFilter !== "all" || searchQuery.trim() !== "";

  // Real summary computed purely from active records (Anatomi T04: Ringkasan)
  const summary = useMemo(() => {
    const total = items.length;
    const submitted = items.filter((i) => i.stage === "submitted").length;
    const inReview = items.filter((i) => i.stage === "in_review").length;
    const inProgress = items.filter((i) => i.stage === "in_progress").length;
    const completed = items.filter((i) => i.stage === "completed").length;
    return { total, submitted, inReview, inProgress, completed };
  }, [items]);

  const activeItem = useMemo(() => {
    if (!selectedItemId) return null;
    return items.find((i) => i.id === selectedItemId) || null;
  }, [items, selectedItemId]);

  const activeItemComments = useMemo(() => {
    if (!activeItem) return [];
    return comments.filter(
      (c) => c.entityType === "collaboration" && c.entityId === activeItem.id
    );
  }, [comments, activeItem]);

  const handleResetFilters = () => {
    setKindFilter("all");
    setSearchQuery("");
  };

  const handleSwitchMode = (nextMode: CollaborationDataMode) => {
    setDataMode(nextMode);
    setSelectedItemId(null);
  };

  const handleResetSimulation = () => {
    const fresh = createCollaborationSimulationBundle();
    setSimData(fresh);
    setSelectedItemId(null);
    handleResetFilters();
    showFeedback("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  };

  const handleOpenCreate = (stage: CollaborationStage = "submitted") => {
    setCreateInitialStage(stage);
    setIsCreateOpen(true);
  };

  // Unified mutations
  const handleCreateItem = (
    payload: Omit<CollaborationItem, "id" | "createdAt" | "updatedAt">
  ) => {
    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      const created: CollaborationItem = {
        ...payload,
        id: `sim-col-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setSimData((prev) => ({
        ...prev,
        items: [created, ...prev.items],
      }));
      setSelectedItemId(created.id);
      showFeedback(`"${created.title}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    const created = localStore.createItem(payload);
    setSelectedItemId(created.id);
    showFeedback(`"${created.title}" tersimpan secara lokal.`);
  };

  const handleMoveStage = (id: string, nextStage: CollaborationStage) => {
    const target = items.find((i) => i.id === id);
    if (!target || target.stage === nextStage) return;

    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      setSimData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id ? { ...item, stage: nextStage, updatedAt: now } : item
        ),
      }));
    } else {
      localStore.moveItemStage(id, nextStage);
    }

    showFeedback(
      `"${target.title}" dipindahkan ke tahap ${STAGE_MAP[nextStage].label}.`
    );
  };

  const handleUpdateItem = (id: string, updates: Partial<CollaborationItem>) => {
    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      setSimData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id ? { ...item, ...updates, updatedAt: now } : item
        ),
      }));
      return;
    }
    localStore.updateItem(id, updates);
  };

  const handleDeleteItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== id),
        comments: prev.comments.filter(
          (c) => !(c.entityType === "collaboration" && c.entityId === id)
        ),
      }));
    } else {
      localStore.deleteItem(id);
    }
    if (selectedItemId === id) {
      setSelectedItemId(null);
    }
    if (target) {
      showFeedback(`"${target.title}" dihapus.`);
    }
  };

  const handleAddComment = (itemId: string, content: string) => {
    const target = items.find((i) => i.id === itemId);
    const session = getCurrentSession();
    const authorName =
      dataMode === "simulation"
        ? "Anda (Pratinjau)"
        : session?.name || "Pengguna Lokal";

    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        comments: [
          {
            id: `sim-cm-${Date.now()}`,
            entityType: "collaboration",
            entityId: itemId,
            entityTitle: target?.title || "Kolaborasi",
            authorId: "sim-user",
            authorName,
            content,
            mentions: [],
            createdAt: new Date().toISOString(),
          },
          ...prev.comments,
        ],
      }));
      return;
    }

    localStore.addComment({
      entityType: "collaboration",
      entityId: itemId,
      entityTitle: target?.title || "Kolaborasi",
      authorId: session?.userId || "local-user",
      authorName,
      content,
      mentions: [],
    });
  };

  const handleDeleteComment = (commentId: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
      return;
    }
    localStore.deleteComment(commentId);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Minimal ShellHeader controls — view mode + quick add */}
      <ShellHeader>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-full border border-border/70 bg-muted/60 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLayoutMode("kanban")}
              aria-label="Tampilan Papan Pipeline"
              title="Tampilan Papan Pipeline"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                layoutMode === "kanban"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Columns3 className="size-3.5" />
              <span className="hidden sm:inline">Papan</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("list")}
              aria-label="Tampilan Daftar Tahap"
              title="Tampilan Daftar Tahap"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                layoutMode === "list"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">Daftar</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleOpenCreate("submitted")}
            aria-label="Tambah Item Kolaborasi"
            title="Tambah Item Kolaborasi"
            className="inline-flex size-7 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </ShellHeader>

      {/* Main Feature Page Body */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 pt-3 pb-14 sm:px-6">
        {/* 1. Ringkasan Header (Anatomi T04: Ringkasan) */}
        <header className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Collaboration Hub
              </h1>
              <span className="text-xs text-muted-foreground">
                Alur koordinasi lintas tim &amp; komunitas menurut tahap
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>
                {dataMode === "local"
                  ? "Data lokal browser (belum tersinkron ke server)"
                  : "Mode pratinjau simulasi (data sementara di memori)"}
              </span>
              <span className="text-border">·</span>
              <span>
                Total <strong className="font-semibold text-foreground">{summary.total}</strong>
              </span>
              <span>
                Diajukan{" "}
                <strong className="font-semibold text-foreground">
                  {summary.submitted}
                </strong>
              </span>
              <span>
                Ditinjau{" "}
                <strong className="font-semibold text-amber-600 dark:text-amber-400">
                  {summary.inReview}
                </strong>
              </span>
              <span>
                Berjalan{" "}
                <strong className="font-semibold text-sky-600 dark:text-sky-400">
                  {summary.inProgress}
                </strong>
              </span>
              <span>
                Selesai{" "}
                <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {summary.completed}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Sumber data"
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleSwitchMode("local")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("simulation")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  dataMode === "simulation"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Pratinjau Simulasi
              </button>
            </div>

            {dataMode === "simulation" && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset Simulasi</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenCreate("submitted")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Tambah Kolaborasi</span>
            </button>
          </div>
        </header>

        {/* Inline Feedback */}
        {feedbackMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              aria-label="Tutup notifikasi"
              className="text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* 2. Page-Level Grouping & Filter Toolbar (Anatomi T04: grouping) */}
        <section
          aria-label="Pencarian, filter, dan pengelompokan papan"
          className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul kolaborasi, tim, pengusul, atau PIC..."
              aria-label="Cari item kolaborasi"
              className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Kelompokkan papan"
              value={grouping}
              onChange={(e) =>
                setGrouping(e.target.value as CollaborationGrouping)
              }
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="none">Kelompok: Tanpa Jalur</option>
              <option value="team">Kelompok: Menurut Tim / Kanal</option>
              <option value="priority">Kelompok: Menurut Prioritas</option>
            </select>

            <select
              aria-label="Filter jenis kolaborasi"
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as "all" | CollaborationKind)
              }
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="all">Semua Jenis</option>
              {(Object.keys(KIND_META) as CollaborationKind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_META[k].label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <FilterX className="size-3.5" />
                <span>Hapus Filter</span>
              </button>
            )}
          </div>
        </section>

        {/* Honest Empty Collection Guidance Strip (while keeping all 4 columns visible per T04) */}
        {items.length === 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h2 className="text-xs font-semibold text-foreground">
                Papan kolaborasi masih kosong
              </h2>
              <p className="text-xs text-muted-foreground">
                {dataMode === "local"
                  ? "Mulai catat permintaan atau koordinasi lintas tim. Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                  : "Seluruh kartu simulasi telah dihapus. Tambahkan kartu baru atau reset pratinjau simulasi."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenCreate("submitted")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah Kolaborasi</span>
              </button>
              {dataMode === "local" && (
                <button
                  type="button"
                  onClick={() => handleSwitchMode("simulation")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  <Eye className="size-3.5" />
                  <span>Lihat Pratinjau Simulasi</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Empty Filter Notice (while preserving columns) */}
        {items.length > 0 && filteredItems.length === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs">
            <span className="text-muted-foreground">
              Tidak ada kartu kolaborasi yang cocok dengan pencarian atau filter aktif.
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1 font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              <FilterX className="size-3.5" />
              <span>Hapus Filter</span>
            </button>
          </div>
        )}

        {/* 3. Kanban Pipeline Board / List (Anatomi T04: kolom status • kartu • kontrol transisi) */}
        <CollaborationKanbanBoard
          items={filteredItems}
          comments={comments}
          layoutMode={layoutMode}
          grouping={grouping}
          selectedItemId={selectedItemId}
          onSelectItem={(id) => setSelectedItemId(id)}
          onMoveStage={handleMoveStage}
          onCreateInStage={handleOpenCreate}
        />
      </div>

      {/* Card Detail & Stage Transition Inspector */}
      {activeItem && (
        <CollaborationInspectorPanel
          item={activeItem}
          comments={activeItemComments}
          onClose={() => setSelectedItemId(null)}
          onMoveStage={handleMoveStage}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
          onAddComment={handleAddComment}
          onDeleteComment={handleDeleteComment}
        />
      )}

      {/* Create Collaboration Item Modal */}
      <CreateCollaborationModal
        isOpen={isCreateOpen}
        initialStage={createInitialStage}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateItem}
      />
    </div>
  );
}
