import React, { useState, useMemo, useCallback } from "react";
import {
  Kanban,
  GitBranch,
  Plus,
  Search,
  X,
  RotateCcw,
  HardDrive,
  Eye,
  Clock,
  ArrowRight,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useWorkflowStore } from "./store";
import { WorkflowInstance } from "./types";
import {
  WorkflowDataMode,
  WorkflowGroupingMode,
  WorkflowPageView,
  WorkflowStatusFilter,
  computePipelineSummary,
  createWorkflowSimulationInstances,
  filterWorkflowInstances,
  getSortedStages,
  getStageAccentDot,
} from "./workflowPipelineUtils";
import { WorkflowPipelineBoard } from "./components/WorkflowPipelineBoard";
import { WorkflowDetailInspector } from "./components/WorkflowDetailInspector";
import {
  CreateBlueprintModal,
  CreateBlueprintPayload,
  CreateInstancePayload,
  CreateWorkflowInstanceModal,
} from "./components/WorkflowModals";
import { useShellSections } from "@/app/shell-sections";
import { ShellHeader } from "@/app/shell-header";
import { getCurrentSession } from "@/core/session";

export function WorkflowManagerApp() {
  const store = useWorkflowStore();
  const currentUserName = getCurrentSession()?.name || "Pengguna";

  // Dual Data Mode: "local" (default, empty instances []) vs "simulation" (in-memory only)
  const [dataMode, setDataMode] = useState<WorkflowDataMode>("local");
  const [simInstances, setSimInstances] = useState<WorkflowInstance[]>(() =>
    createWorkflowSimulationInstances(store.definitions)
  );

  // T04 View & Controls
  const [pageView, setPageView] = useState<WorkflowPageView>("pipeline");
  const [grouping, setGrouping] = useState<WorkflowGroupingMode>("none");
  const [statusFilter, setStatusFilter] = useState<WorkflowStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIdLocal, setSelectedIdLocal] = useState<string | null>(
    () => store.selectedInstanceId
  );
  const [selectedIdSim, setSelectedIdSim] = useState<string | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);

  // Modals
  const [isCreateInstanceOpen, setIsCreateInstanceOpen] = useState(false);
  const [createDefaultStageId, setCreateDefaultStageId] = useState<string | undefined>(
    undefined
  );
  const [isCreateBlueprintOpen, setIsCreateBlueprintOpen] = useState(false);

  // Inline Blueprint Stage / Transition editor state (for Blueprint view)
  const [newStageName, setNewStageName] = useState("");
  const [newStageSla, setNewStageSla] = useState("24");
  const [newTransFrom, setNewTransFrom] = useState("");
  const [newTransTo, setNewTransTo] = useState("");
  const [newTransLabel, setNewTransLabel] = useState("");

  const currentDef = useMemo(
    () =>
      store.definitions.find((d) => d.id === store.selectedDefinitionId) ??
      store.definitions[0] ??
      null,
    [store.definitions, store.selectedDefinitionId]
  );

  const activeInstances = dataMode === "local" ? store.instances : simInstances;
  const selectedInstanceId =
    dataMode === "local" ? selectedIdLocal : selectedIdSim;

  const setSelectedInstanceId = useCallback(
    (id: string | null) => {
      setTransitionError(null);
      if (dataMode === "local") {
        setSelectedIdLocal(id);
        store.setSelectedInstanceId(id);
      } else {
        setSelectedIdSim(id);
      }
    },
    [dataMode, store]
  );

  const summary = useMemo(
    () => computePipelineSummary(activeInstances, currentDef),
    [activeInstances, currentDef]
  );

  const filteredInstances = useMemo(() => {
    if (!currentDef) return [];
    return filterWorkflowInstances(
      activeInstances,
      currentDef,
      statusFilter,
      searchQuery
    );
  }, [activeInstances, currentDef, statusFilter, searchQuery]);

  const selectedInstance = useMemo(
    () => activeInstances.find((i) => i.id === selectedInstanceId) ?? null,
    [activeInstances, selectedInstanceId]
  );

  const selectedInstanceDef = useMemo(() => {
    if (!selectedInstance) return currentDef;
    return (
      store.definitions.find((d) => d.id === selectedInstance.workflowDefinitionId) ??
      currentDef
    );
  }, [selectedInstance, store.definitions, currentDef]);

  const hasActiveFilters =
    statusFilter !== "all" || searchQuery.trim().length > 0;

  const handleOpenCreateInstance = (stageId?: string) => {
    setCreateDefaultStageId(stageId);
    setIsCreateInstanceOpen(true);
  };

  const handleResetSimulation = () => {
    setSimInstances(createWorkflowSimulationInstances(store.definitions));
    setSelectedIdSim(null);
    setTransitionError(null);
  };

  // Unified Instance Operations (Local vs Ephemeral Simulation)
  const handleCreateInstance = (payload: CreateInstancePayload) => {
    if (dataMode === "local") {
      const id = store.createInstance(payload);
      setSelectedIdLocal(id);
    } else {
      const id = `sim-wf-${Date.now()}`;
      const newInst: WorkflowInstance = {
        ...payload,
        id,
        startedAt: new Date().toISOString(),
        status: "active",
        history: [],
      };
      setSimInstances((prev) => [newInst, ...prev]);
      setSelectedIdSim(id);
    }
  };

  const handleUpdateInstance = (id: string, updates: Partial<WorkflowInstance>) => {
    if (dataMode === "local") {
      store.updateInstance(id, updates);
    } else {
      setSimInstances((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...updates } : i))
      );
    }
  };

  const handleAdvanceTransition = (
    instanceId: string,
    transitionId: string,
    note?: string
  ) => {
    setTransitionError(null);
    if (dataMode === "local") {
      const res = store.advanceTransition(
        instanceId,
        transitionId,
        currentUserName,
        note
      );
      if (!res.success) {
        setTransitionError(res.error || "Transisi tidak dapat dijalankan.");
      }
      return;
    }

    // Simulation mode deterministic transition
    const inst = simInstances.find((i) => i.id === instanceId);
    if (!inst) return;
    const def = store.definitions.find((d) => d.id === inst.workflowDefinitionId);
    const trans = def?.transitions.find((t) => t.id === transitionId);
    if (!def || !trans || trans.fromStageId !== inst.currentStageId) {
      setTransitionError("Transisi tidak valid untuk tahap saat ini.");
      return;
    }
    const target = def.stages.find((s) => s.id === trans.toStageId);
    const isTerminal = target?.isTerminal ?? false;
    const now = new Date().toISOString();

    setSimInstances((prev) =>
      prev.map((item) =>
        item.id === instanceId
          ? {
              ...item,
              currentStageId: trans.toStageId,
              status: isTerminal ? "completed" : "active",
              completedAt: isTerminal ? now : undefined,
              history: [
                ...item.history,
                {
                  id: `sim-h-${Date.now()}`,
                  workflowInstanceId: instanceId,
                  fromStageId: trans.fromStageId,
                  toStageId: trans.toStageId,
                  transitionId: trans.id,
                  transitionLabel: trans.label,
                  performedBy: currentUserName,
                  performedAt: now,
                  note,
                },
              ],
            }
          : item
      )
    );
  };

  const handleMoveToStage = (
    instanceId: string,
    toStageId: string,
    note?: string
  ) => {
    setTransitionError(null);
    if (dataMode === "local") {
      const res = store.moveInstanceToStage(
        instanceId,
        toStageId,
        currentUserName,
        note
      );
      if (!res.success) {
        setTransitionError(res.error || "Gagal memindahkan tahap.");
      }
      return;
    }

    const inst = simInstances.find((i) => i.id === instanceId);
    if (!inst || inst.currentStageId === toStageId) return;
    const def = store.definitions.find((d) => d.id === inst.workflowDefinitionId);
    const target = def?.stages.find((s) => s.id === toStageId);
    if (!def || !target) return;
    const definedTrans = def.transitions.find(
      (t) => t.fromStageId === inst.currentStageId && t.toStageId === toStageId
    );
    const now = new Date().toISOString();

    setSimInstances((prev) =>
      prev.map((item) =>
        item.id === instanceId
          ? {
              ...item,
              currentStageId: toStageId,
              status: target.isTerminal ? "completed" : "active",
              completedAt: target.isTerminal ? now : undefined,
              history: [
                ...item.history,
                {
                  id: `sim-h-${Date.now()}`,
                  workflowInstanceId: instanceId,
                  fromStageId: item.currentStageId,
                  toStageId,
                  transitionId: definedTrans?.id ?? `manual-${Date.now()}`,
                  transitionLabel:
                    definedTrans?.label ?? `Pindah ke ${target.name}`,
                  performedBy: currentUserName,
                  performedAt: now,
                  note,
                },
              ],
            }
          : item
      )
    );
  };

  const handleCancelInstance = (instanceId: string) => {
    if (dataMode === "local") {
      store.cancelInstance(instanceId);
    } else {
      setSimInstances((prev) =>
        prev.map((i) =>
          i.id === instanceId
            ? { ...i, status: "cancelled", completedAt: new Date().toISOString() }
            : i
        )
      );
    }
  };

  const handleReactivateInstance = (instanceId: string) => {
    handleUpdateInstance(instanceId, { status: "active", completedAt: undefined });
  };

  const handleDeleteInstance = (instanceId: string) => {
    if (dataMode === "local") {
      store.deleteInstance(instanceId);
      if (selectedIdLocal === instanceId) setSelectedIdLocal(null);
    } else {
      setSimInstances((prev) => prev.filter((i) => i.id !== instanceId));
      if (selectedIdSim === instanceId) setSelectedIdSim(null);
    }
  };

  const handleCreateBlueprint = (payload: CreateBlueprintPayload) => {
    const baseTs = Date.now();
    const stages = payload.stages.map((s, idx) => ({
      id: `stg-${baseTs}-${idx + 1}`,
      workflowDefinitionId: "",
      name: s.name,
      order: idx + 1,
      isTerminal: s.isTerminal,
      slaHours: s.slaHours,
    }));

    const transitions = stages.slice(0, -1).map((st, idx) => ({
      id: `tr-${baseTs}-${idx + 1}`,
      workflowDefinitionId: "",
      fromStageId: st.id,
      toStageId: stages[idx + 1].id,
      label: `Lanjut ke ${stages[idx + 1].name}`,
      rules: [],
    }));

    store.createDefinition({
      name: payload.name,
      description: payload.description || undefined,
      initialStageId: stages[0].id,
      applicableEntityTypes: ["deliverable", "document", "task"],
      stages,
      transitions,
    });
  };

  useShellSections([
    {
      id: "pipeline",
      label: "Papan Pipeline",
      icon: Kanban,
      active: pageView === "pipeline",
      onSelect: () => setPageView("pipeline"),
    },
    {
      id: "blueprint",
      label: "Blueprint & Aturan",
      icon: GitBranch,
      active: pageView === "blueprint",
      onSelect: () => setPageView("blueprint"),
    },
  ]);

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Minimal ShellHeader Floating Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPageView("pipeline")}
              title="Papan Pipeline"
              aria-label="Papan Pipeline"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                pageView === "pipeline"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <Kanban size={17} />
            </button>
            <button
              type="button"
              onClick={() => setPageView("blueprint")}
              title="Blueprint & Aturan"
              aria-label="Blueprint & Aturan"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                pageView === "blueprint"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <GitBranch size={17} />
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreateInstance()}
              title="Tambah Item ke Pipeline"
              aria-label="Tambah Item ke Pipeline"
              className="group size-9 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-bold shadow-2xs transition-colors cursor-pointer aspect-square shrink-0 hover:opacity-90"
            >
              <Plus
                size={19}
                className="shrink-0 transition-transform duration-200 group-hover:rotate-90"
              />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* T04 Header & Ringkasan */}
      <header className="border-b border-border bg-card/40 px-4 sm:px-6 py-3.5 space-y-3 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-lg font-semibold tracking-tight text-foreground leading-tight">
              Workflow Manager
            </h1>
            <p className="text-xs text-muted-foreground">
              Pantau pekerjaan per tahap pipeline, jalankan transisi status dengan keyboard atau seret-lepas, dan lacak kepatuhan SLA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Local vs Simulation Switch */}
            <div
              role="group"
              aria-label="Sumber data pipeline"
              className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => {
                  setDataMode("local");
                  setTransitionError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <HardDrive className="size-3.5" />
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => {
                  setDataMode("simulation");
                  setTransitionError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "simulation"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Eye className="size-3.5" />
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
                Reset Simulasi
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCreateBlueprintOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <GitBranch className="size-3.5" />
              Blueprint Baru
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreateInstance()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Tambah Item
            </button>
          </div>
        </div>

        {/* Computed Real Summary Strip + Honest Storage Notice */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Item di Pipeline</span>
              <span className="font-semibold text-foreground">
                {summary.totalInBlueprint}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Aktif</span>
              <span className="font-semibold text-foreground">{summary.activeCount}</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Selesai</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                {summary.completedCount}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Kepatuhan SLA</span>
              <span className="font-semibold text-foreground">
                {summary.compliancePercent === null ? "—" : `${summary.compliancePercent}%`}
              </span>
            </div>
            {summary.breachedCount > 0 && (
              <div className="flex items-baseline gap-1.5">
                <span className="text-rose-600 dark:text-rose-400">Melewati SLA</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {summary.breachedCount}
                </span>
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            {dataMode === "local"
              ? "Tersimpan lokal di browser ini dan belum tersinkron ke server."
              : "Mode pratinjau simulasi (sementara di memori, tidak disimpan ke browser)."}
          </p>
        </div>
      </header>

      {/* Feature Toolbar: Blueprint Switcher, Grouping, Filters & View Toggle */}
      <div className="border-b border-border bg-background px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Active Blueprint Selector */}
          {currentDef && (
            <select
              value={currentDef.id}
              onChange={(e) => {
                store.setSelectedDefinitionId(e.target.value);
                setSelectedInstanceId(null);
              }}
              aria-label="Pilih blueprint pipeline"
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground max-w-[260px] focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {store.definitions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.stages.length} tahap)
                </option>
              ))}
            </select>
          )}

          {pageView === "pipeline" && (
            <>
              {/* Search */}
              <div className="relative flex-1 min-w-[170px] max-w-xs">
                <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari item, kode, atau riwayat..."
                  aria-label="Cari item alur kerja"
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-7 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Grouping Selector (T04 Anatomy) */}
              <select
                value={grouping}
                onChange={(e) => setGrouping(e.target.value as WorkflowGroupingMode)}
                aria-label="Pengelompokan papan"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="none">Grup: Tanpa Swimlane</option>
                <option value="entityType">Grup: Tipe Entitas</option>
                <option value="slaHealth">Grup: Status SLA</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as WorkflowStatusFilter)
                }
                aria-label="Filter status item"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="breached">Melewati SLA</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setSearchQuery("");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  <RotateCcw className="size-3" />
                  Hapus Filter
                </button>
              )}
            </>
          )}
        </div>

        {/* Local View Switch: Pipeline Board vs Blueprint Rules */}
        <div
          role="group"
          aria-label="Tampilan Workflow Manager"
          className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5 text-xs shrink-0"
        >
          <button
            type="button"
            onClick={() => setPageView("pipeline")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              pageView === "pipeline"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Kanban className="size-3.5" />
            Pipeline
          </button>
          <button
            type="button"
            onClick={() => setPageView("blueprint")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              pageView === "blueprint"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <GitBranch className="size-3.5" />
            Blueprint &amp; Aturan
          </button>
        </div>
      </div>

      {/* Non-blocking Helper Strip when Local Mode has 0 items in active blueprint (keeps columns visible per T04!) */}
      {pageView === "pipeline" &&
        dataMode === "local" &&
        summary.totalInBlueprint === 0 && (
          <div className="border-b border-border bg-muted/40 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <span className="text-muted-foreground">
              Belum ada item di pipeline ini pada penyimpanan lokal. Kolom tahap tetap ditampilkan agar siap diisi.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCreateInstance()}
                className="text-xs font-semibold text-foreground underline cursor-pointer"
              >
                Tambah Item Pertama
              </button>
              <span className="text-muted-foreground" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => setDataMode("simulation")}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Eye className="size-3" />
                Lihat Pratinjau Simulasi
              </button>
            </div>
          </div>
        )}

      {/* Main Content Area */}
      {pageView === "pipeline" && currentDef && (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <WorkflowPipelineBoard
              definition={currentDef}
              instances={filteredInstances}
              grouping={grouping}
              selectedInstanceId={selectedInstance?.id ?? null}
              onSelectInstance={(id) => setSelectedInstanceId(id)}
              onAdvanceTransition={(instId, transId) =>
                handleAdvanceTransition(instId, transId)
              }
              onMoveToStage={(instId, toStageId) =>
                handleMoveToStage(instId, toStageId)
              }
              onQuickAddAtStage={(stageId) => handleOpenCreateInstance(stageId)}
            />
          </div>

          {selectedInstance && selectedInstanceDef && (
            <WorkflowDetailInspector
              instance={selectedInstance}
              definition={selectedInstanceDef}
              transitionError={transitionError}
              onClose={() => setSelectedInstanceId(null)}
              onUpdate={(updates) =>
                handleUpdateInstance(selectedInstance.id, updates)
              }
              onAdvanceTransition={(transId, note) =>
                handleAdvanceTransition(selectedInstance.id, transId, note)
              }
              onMoveToStage={(toStageId, note) =>
                handleMoveToStage(selectedInstance.id, toStageId, note)
              }
              onCancelInstance={() => handleCancelInstance(selectedInstance.id)}
              onReactivateInstance={() =>
                handleReactivateInstance(selectedInstance.id)
              }
              onDeleteInstance={() => handleDeleteInstance(selectedInstance.id)}
            />
          )}
        </div>
      )}

      {/* Secondary View: Blueprint & Transition Rules */}
      {pageView === "blueprint" && currentDef && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    {currentDef.name}
                  </h2>
                  {currentDef.description && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {currentDef.description}
                    </p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {currentDef.stages.length} tahap · {currentDef.transitions.length} transisi
                </span>
              </div>

              {/* Horizontal Stage Sequence */}
              <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
                {getSortedStages(currentDef).map((st, idx, arr) => (
                  <div key={st.id} className="flex items-center gap-3 shrink-0">
                    <div className="w-52 rounded-lg border border-border bg-background p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <span
                            className={`size-2 rounded-full ${getStageAccentDot(
                              st,
                              currentDef.initialStageId
                            )}`}
                          />
                          Tahap #{st.order}
                        </span>
                        <span>{st.isTerminal ? "Akhir" : "Aktif"}</span>
                      </div>
                      <div className="text-xs font-semibold text-foreground">
                        {st.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1 tabular-nums">
                        <Clock className="size-3" />
                        {st.slaHours ? `SLA ${st.slaHours} jam` : "Tanpa batas SLA"}
                      </div>
                    </div>
                    {idx < arr.length - 1 && (
                      <ArrowRight className="size-4 text-muted-foreground shrink-0" />
                    )}
                  </div>
                ))}
              </div>

              {/* Quick Add Stage */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = newStageName.trim();
                  if (!clean) return;
                  store.addStage(currentDef.id, {
                    name: clean,
                    order: currentDef.stages.length + 1,
                    isTerminal: false,
                    slaHours: newStageSla ? Number(newStageSla) : undefined,
                  });
                  setNewStageName("");
                }}
                className="flex flex-wrap items-center gap-2 pt-3 border-t border-border text-xs"
              >
                <input
                  type="text"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  placeholder="Tambah tahap baru ke blueprint..."
                  className="flex-1 min-w-[200px] rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="number"
                  min={0}
                  value={newStageSla}
                  onChange={(e) => setNewStageSla(e.target.value)}
                  placeholder="SLA (jam)"
                  className="w-24 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Tambah Tahap
                </button>
              </form>
            </div>

            {/* Defined Transitions & Guard Rules */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
              <h3 className="text-sm font-semibold text-foreground">
                Aturan Transisi Antar Tahap
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentDef.transitions.map((t) => {
                  const fromName =
                    currentDef.stages.find((s) => s.id === t.fromStageId)?.name ??
                    t.fromStageId;
                  const toName =
                    currentDef.stages.find((s) => s.id === t.toStageId)?.name ??
                    t.toStageId;
                  return (
                    <div
                      key={t.id}
                      className="rounded-lg border border-border bg-background p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-foreground">{t.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {fromName} → {toName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteTransition(currentDef.id, t.id)}
                          aria-label={`Hapus transisi ${t.label}`}
                          className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      {t.rules.length > 0 ? (
                        <div className="space-y-1 pt-1 border-t border-border">
                          {t.rules.map((r) => (
                            <div
                              key={r.id}
                              className="flex items-start gap-1.5 text-[11px] text-muted-foreground"
                            >
                              <ShieldCheck className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <span>{r.errorMessage}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[11px] text-muted-foreground">
                          Tanpa syarat validasi tambahan.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Add Transition */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const stages = getSortedStages(currentDef);
                  const fromId = newTransFrom || stages[0]?.id;
                  const toId = newTransTo || stages[1]?.id;
                  const label = newTransLabel.trim();
                  if (!fromId || !toId || fromId === toId || !label) return;
                  store.addTransition(currentDef.id, {
                    fromStageId: fromId,
                    toStageId: toId,
                    label,
                    rules: [],
                  });
                  setNewTransLabel("");
                }}
                className="flex flex-wrap items-center gap-2 pt-3 border-t border-border"
              >
                <select
                  value={newTransFrom}
                  onChange={(e) => setNewTransFrom(e.target.value)}
                  aria-label="Tahap asal"
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                >
                  <option value="">Tahap asal...</option>
                  {getSortedStages(currentDef).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ArrowRight className="size-3.5 text-muted-foreground" />
                <select
                  value={newTransTo}
                  onChange={(e) => setNewTransTo(e.target.value)}
                  aria-label="Tahap tujuan"
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                >
                  <option value="">Tahap tujuan...</option>
                  {getSortedStages(currentDef).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newTransLabel}
                  onChange={(e) => setNewTransLabel(e.target.value)}
                  placeholder="Label aksi (mis. Setujui & Lanjut)"
                  className="flex-1 min-w-[180px] rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Tambah Transisi
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateWorkflowInstanceModal
        isOpen={isCreateInstanceOpen}
        definition={currentDef}
        defaultStageId={createDefaultStageId}
        onClose={() => setIsCreateInstanceOpen(false)}
        onCreate={handleCreateInstance}
      />

      <CreateBlueprintModal
        isOpen={isCreateBlueprintOpen}
        onClose={() => setIsCreateBlueprintOpen(false)}
        onCreate={handleCreateBlueprint}
      />
    </div>
  );
}
