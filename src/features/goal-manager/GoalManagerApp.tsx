import React, { useMemo, useState, useCallback } from "react";
import {
  CheckCircle2,
  Columns3,
  Layers,
  List,
  Plus,
  RotateCcw,
  Search,
  Target,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { computeGoalProgressFromLists, useGoalStore } from "./store";
import {
  Contributor,
  Goal,
  GoalDataMode,
  GoalGroupingMode,
  GoalLayoutMode,
  GoalMilestone,
  GoalStatus,
} from "./types";
import {
  GoalSimulationBundle,
  STAGE_BY_STATUS,
  createGoalSimulationBundle,
} from "./goalPipelineUtils";
import { GoalKanbanBoard } from "./components/GoalKanbanBoard";
import { GoalInspectorPanel } from "./components/GoalInspectorPanel";
import { CreateGoalModal } from "./components/CreateGoalModal";

export function GoalManagerApp() {
  const localStore = useGoalStore();

  // Ephemeral simulation state — strictly in memory, never written to localStorage
  const [dataMode, setDataMode] = useState<GoalDataMode>("local");
  const [simData, setSimData] = useState<GoalSimulationBundle>(() =>
    createGoalSimulationBundle()
  );
  const [simSelectedId, setSimSelectedId] = useState<string | null>("sim-g1");

  // Page-level local controls
  const [layoutMode, setLayoutMode] = useState<GoalLayoutMode>("kanban");
  const [grouping, setGrouping] = useState<GoalGroupingMode>("none");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialStatus, setCreateInitialStatus] =
    useState<GoalStatus>("active");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Active data collections
  const goals = dataMode === "simulation" ? simData.goals : localStore.goals;
  const contributors =
    dataMode === "simulation" ? simData.contributors : localStore.contributors;
  const milestones =
    dataMode === "simulation" ? simData.milestones : localStore.milestones;
  const checkIns =
    dataMode === "simulation" ? simData.checkIns : localStore.checkIns;
  const selectedGoalId =
    dataMode === "simulation" ? simSelectedId : localStore.selectedGoalId;

  const setSelectedGoalId = useCallback(
    (id: string | null) => {
      if (dataMode === "simulation") {
        setSimSelectedId(id);
      } else {
        localStore.setSelectedGoalId(id);
      }
    },
    [dataMode, localStore]
  );

  const getProgress = useCallback(
    (goalId: string) =>
      computeGoalProgressFromLists(goalId, goals, contributors, milestones),
    [goals, contributors, milestones]
  );

  const categories = useMemo(
    () => Array.from(new Set(goals.map((g) => g.category))),
    [goals]
  );

  const filteredGoals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return goals.filter((g) => {
      if (categoryFilter !== "all" && g.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        (g.description || "").toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [goals, categoryFilter, searchQuery]);

  // Real summary computed purely from active records (Anatomi T04: Ringkasan)
  const summary = useMemo(() => {
    const total = goals.length;
    const active = goals.filter((g) => g.status === "active").length;
    const paused = goals.filter((g) => g.status === "paused").length;
    const achieved = goals.filter((g) => g.status === "achieved").length;
    const avgProgress =
      total > 0
        ? Math.round(
            goals.reduce((acc, g) => acc + getProgress(g.id), 0) / total
          )
        : 0;
    return { total, active, paused, achieved, avgProgress };
  }, [goals, getProgress]);

  const activeGoal = useMemo(() => {
    if (!selectedGoalId) return null;
    return goals.find((g) => g.id === selectedGoalId) || null;
  }, [goals, selectedGoalId]);

  const activeContributors = useMemo(
    () =>
      activeGoal ? contributors.filter((c) => c.goalId === activeGoal.id) : [],
    [contributors, activeGoal]
  );

  const activeMilestones = useMemo(
    () =>
      activeGoal ? milestones.filter((m) => m.goalId === activeGoal.id) : [],
    [milestones, activeGoal]
  );

  const activeCheckIns = useMemo(
    () => (activeGoal ? checkIns.filter((ci) => ci.goalId === activeGoal.id) : []),
    [checkIns, activeGoal]
  );

  const activeSubgoals = useMemo(
    () =>
      activeGoal ? goals.filter((g) => g.parentGoalId === activeGoal.id) : [],
    [goals, activeGoal]
  );

  // Unified mutations
  const handleOpenCreate = (initialStatus: GoalStatus = "active") => {
    setCreateInitialStatus(initialStatus);
    setIsCreateOpen(true);
  };

  const handleCreateGoal = (
    payload: Omit<Goal, "id" | "createdAt" | "updatedAt">
  ) => {
    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      const id = `sim-g-${Date.now()}`;
      const created: Goal = {
        ...payload,
        id,
        createdAt: now,
        updatedAt: now,
      };
      setSimData((prev) => ({
        ...prev,
        goals: [...prev.goals, created],
      }));
      setSimSelectedId(id);
      showFeedback(`Goal "${payload.title}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    localStore.createGoal(payload);
    showFeedback(`Goal "${payload.title}" tersimpan secara lokal.`);
  };

  const handleMoveStage = (goalId: string, nextStatus: GoalStatus) => {
    const targetGoal = goals.find((g) => g.id === goalId);
    if (!targetGoal || targetGoal.status === nextStatus) return;

    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? { ...g, status: nextStatus, updatedAt: new Date().toISOString() }
            : g
        ),
      }));
    } else {
      localStore.setGoalStatus(goalId, nextStatus);
    }

    showFeedback(
      `"${targetGoal.title}" dipindahkan ke ${STAGE_BY_STATUS[nextStatus].label}.`
    );
  };

  const handleUpdateGoal = (goalId: string, patch: Partial<Goal>) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? { ...g, ...patch, updatedAt: new Date().toISOString() }
            : g
        ),
      }));
      return;
    }
    localStore.updateGoal(goalId, patch);
  };

  const handleDeleteGoal = (goalId: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        goals: prev.goals.filter(
          (g) => g.id !== goalId && g.parentGoalId !== goalId
        ),
        contributors: prev.contributors.filter((c) => c.goalId !== goalId),
        milestones: prev.milestones.filter((m) => m.goalId !== goalId),
        checkIns: prev.checkIns.filter((ci) => ci.goalId !== goalId),
      }));
      setSimSelectedId((prev) => (prev === goalId ? null : prev));
      showFeedback("Goal dihapus dari pratinjau simulasi.");
      return;
    }
    localStore.deleteGoal(goalId);
    showFeedback("Goal dihapus dari penyimpanan lokal.");
  };

  const handleAddContributor = (data: Omit<Contributor, "id">) => {
    if (dataMode === "simulation") {
      const next: Contributor = {
        ...data,
        id: `sim-c-${Date.now()}`,
      };
      setSimData((prev) => ({
        ...prev,
        contributors: [...prev.contributors, next],
      }));
      return;
    }
    localStore.addContributor(data);
  };

  const handleUpdateContributorProgress = (id: string, progress: number) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        contributors: prev.contributors.map((c) =>
          c.id === id ? { ...c, currentProgress: progress } : c
        ),
      }));
      return;
    }
    localStore.updateContributorProgress(id, progress);
  };

  const handleRemoveContributor = (id: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        contributors: prev.contributors.filter((c) => c.id !== id),
      }));
      return;
    }
    localStore.removeContributor(id);
  };

  const handleAddMilestone = (data: Omit<GoalMilestone, "id">) => {
    if (dataMode === "simulation") {
      const next: GoalMilestone = {
        ...data,
        id: `sim-gm-${Date.now()}`,
      };
      setSimData((prev) => ({
        ...prev,
        milestones: [...prev.milestones, next],
      }));
      return;
    }
    localStore.addMilestone(data);
  };

  const handleToggleMilestone = (id: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id
            ? { ...m, status: m.status === "achieved" ? "upcoming" : "achieved" }
            : m
        ),
      }));
      return;
    }
    localStore.toggleMilestone(id);
  };

  const handleAddCheckIn = (
    goalId: string,
    note: string,
    numericValue?: number
  ) => {
    if (dataMode === "simulation") {
      const snapshot = getProgress(goalId);
      setSimData((prev) => ({
        ...prev,
        goals:
          numericValue !== undefined
            ? prev.goals.map((g) =>
                g.id === goalId && g.progressMetric?.type === "numeric_target"
                  ? {
                      ...g,
                      progressMetric: {
                        ...g.progressMetric,
                        config: {
                          ...g.progressMetric.config,
                          currentValue: numericValue,
                        },
                      },
                    }
                  : g
              )
            : prev.goals,
        checkIns: [
          {
            id: `sim-chk-${Date.now()}`,
            goalId,
            checkedAt: new Date().toISOString(),
            progressSnapshot: snapshot,
            note,
            numericValue,
          },
          ...prev.checkIns,
        ],
      }));
      showFeedback("Check-in tercatat pada pratinjau simulasi.");
      return;
    }
    localStore.addCheckIn(goalId, note, numericValue);
    showFeedback("Check-in berhasil dicatat.");
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
  };

  const handleResetSimulation = () => {
    setSimData(createGoalSimulationBundle());
    setSimSelectedId("sim-g1");
    showFeedback("Data simulasi dikembalikan ke kondisi awal.");
  };

  return (
    <div className="flex flex-col w-full bg-background text-foreground space-y-4">
      {/* Subtle Feedback Toast */}
      {feedbackMsg && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-xs font-medium shadow-lg"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Minimal ShellHeader Actions */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLayoutMode("kanban")}
              title="Papan Tahap (T04 Kanban & Pipeline)"
              aria-label="Tampilan Papan Tahap"
              aria-pressed={layoutMode === "kanban"}
              className={`size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                layoutMode === "kanban"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Columns3 size={18} />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("list")}
              title="Tampilan Daftar Ringkas"
              aria-label="Tampilan Daftar"
              aria-pressed={layoutMode === "list"}
              className={`size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                layoutMode === "list"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <List size={18} />
            </button>

            <span
              aria-hidden="true"
              className="mx-0.5 h-5 w-px rounded-full bg-border/70 shrink-0"
            />

            <button
              type="button"
              onClick={() => handleOpenCreate("active")}
              title="Tambah Sasaran Baru"
              aria-label="Tambah Sasaran Baru"
              className="size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Plus size={19} />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Feature Page Header + Summary Metadata (Anatomi T04: Ringkasan) */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-start gap-3 min-w-0">
          <div className="size-9 rounded-lg bg-muted/70 border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
            <Target className="size-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Goal Manager
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground mt-1 tabular-nums">
              <span>{summary.total} sasaran</span>
              <span aria-hidden="true">·</span>
              <span>{summary.active} aktif</span>
              <span aria-hidden="true">·</span>
              <span>{summary.paused} ditunda</span>
              <span aria-hidden="true">·</span>
              <span>{summary.achieved} tercapai</span>
              <span aria-hidden="true">·</span>
              <span>rata-rata {summary.avgProgress}%</span>
              <span aria-hidden="true">·</span>
              <span>
                {dataMode === "simulation"
                  ? "Pratinjau simulasi (tidak tersimpan ke data lokal)"
                  : "Tersimpan lokal di browser (belum tersinkron ke server)"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header Controls: Source Switcher + Primary Action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Sumber data tampilan"
            className="inline-flex items-center p-1 rounded-lg bg-muted/70 border border-border/70"
          >
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                dataMode === "local"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Data Lokal
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
              title="Kembalikan data simulasi ke kondisi awal"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleOpenCreate("active")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Tambah Goal</span>
          </button>
        </div>
      </header>

      {/* Page-Level Local Toolbar (Search, Category Filter, Grouping, Layout) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-card border border-border">
        {/* Left: Search + Category Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari sasaran, deskripsi, kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <select
            aria-label="Filter kategori sasaran"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {(searchQuery || categoryFilter !== "all") && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="size-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Right: Grouping Switch (Anatomi T04) + Layout Switch */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {layoutMode === "kanban" && (
            <div
              role="group"
              aria-label="Pengelompokan papan"
              className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/60"
            >
              <button
                type="button"
                onClick={() => setGrouping("none")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  grouping === "none"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>Semua Baris</span>
              </button>
              <button
                type="button"
                onClick={() => setGrouping("category")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  grouping === "category"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Layers className="size-3" />
                <span>Per Kategori</span>
              </button>
            </div>
          )}

          <div
            role="group"
            aria-label="Mode tata letak"
            className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/60"
          >
            <button
              type="button"
              onClick={() => setLayoutMode("kanban")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                layoutMode === "kanban"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Papan
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("list")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                layoutMode === "list"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Daftar
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: T04 Pipeline Board + Contextual Inspector */}
      <div className="flex flex-col xl:flex-row items-start gap-4 min-w-0">
        <GoalKanbanBoard
          goals={filteredGoals}
          totalGoalsCount={goals.length}
          contributors={contributors}
          milestones={milestones}
          checkIns={checkIns}
          grouping={grouping}
          layoutMode={layoutMode}
          dataMode={dataMode}
          selectedGoalId={selectedGoalId}
          getProgress={getProgress}
          onSelectGoal={(id) => setSelectedGoalId(id)}
          onMoveStage={handleMoveStage}
          onOpenCreate={handleOpenCreate}
          onSwitchToSimulation={() => setDataMode("simulation")}
          onResetFilters={handleResetFilters}
        />

        {/* Desktop Side Inspector (>= 1280px) */}
        {activeGoal && (
          <div className="hidden xl:flex">
            <GoalInspectorPanel
              goal={activeGoal}
              progress={getProgress(activeGoal.id)}
              contributors={activeContributors}
              milestones={activeMilestones}
              checkIns={activeCheckIns}
              subgoals={activeSubgoals}
              onClose={() => setSelectedGoalId(null)}
              onMoveStage={handleMoveStage}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onSelectGoal={(id) => setSelectedGoalId(id)}
              onAddContributor={handleAddContributor}
              onUpdateContributorProgress={handleUpdateContributorProgress}
              onRemoveContributor={handleRemoveContributor}
              onAddMilestone={handleAddMilestone}
              onToggleMilestone={handleToggleMilestone}
              onAddCheckIn={handleAddCheckIn}
            />
          </div>
        )}
      </div>

      {/* Responsive Slide-Over Drawer (< 1280px) */}
      {activeGoal && (
        <div
          data-expand-popover-modal="true"
          className="xl:hidden fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-md flex">
            <GoalInspectorPanel
              goal={activeGoal}
              progress={getProgress(activeGoal.id)}
              contributors={activeContributors}
              milestones={activeMilestones}
              checkIns={activeCheckIns}
              subgoals={activeSubgoals}
              onClose={() => setSelectedGoalId(null)}
              onMoveStage={handleMoveStage}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onSelectGoal={(id) => setSelectedGoalId(id)}
              onAddContributor={handleAddContributor}
              onUpdateContributorProgress={handleUpdateContributorProgress}
              onRemoveContributor={handleRemoveContributor}
              onAddMilestone={handleAddMilestone}
              onToggleMilestone={handleToggleMilestone}
              onAddCheckIn={handleAddCheckIn}
            />
          </div>
        </div>
      )}

      {/* Create Goal Modal */}
      <CreateGoalModal
        isOpen={isCreateOpen}
        initialStatus={createInitialStatus}
        existingGoals={goals}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateGoal}
      />
    </div>
  );
}
