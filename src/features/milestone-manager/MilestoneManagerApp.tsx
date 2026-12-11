import React, { useMemo, useState, useCallback } from "react";
import {
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  GitBranch,
  Layers,
  List,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { computeReadinessFromList, useMilestoneStore } from "./store";
import {
  MilestoneDataMode,
  MilestoneLayoutMode,
  MilestoneStatus,
  Prerequisite,
  PrerequisiteStatus,
  StrategicMilestone,
  TimelineScale,
} from "./types";
import {
  SimulationBundle,
  buildTimelineAxis,
  createSimulationBundle,
  getScheduleConflicts,
} from "./timelineUtils";
import { MilestoneTimelineCanvas } from "./components/MilestoneTimelineCanvas";
import { MilestoneInspectorPanel } from "./components/MilestoneInspectorPanel";
import { CreateMilestoneModal } from "./components/CreateMilestoneModal";

const STATUS_FILTERS: { id: "all" | MilestoneStatus; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "on_track", label: "On Track" },
  { id: "at_risk", label: "At Risk" },
  { id: "delayed", label: "Delayed" },
  { id: "achieved", label: "Achieved" },
];

const SCALE_OPTIONS: { id: TimelineScale; label: string }[] = [
  { id: "week", label: "Minggu" },
  { id: "month", label: "Bulan" },
  { id: "quarter", label: "Kuartal" },
];

export function MilestoneManagerApp() {
  const localStore = useMilestoneStore();

  // Ephemeral simulation state — strictly in memory, never written to localStorage
  const [dataMode, setDataMode] = useState<MilestoneDataMode>("local");
  const [simData, setSimData] = useState<SimulationBundle>(() =>
    createSimulationBundle()
  );
  const [simSelectedId, setSimSelectedId] = useState<string | null>("sim-m2");

  // Timeline view & filter controls
  const [layoutMode, setLayoutMode] = useState<MilestoneLayoutMode>("timeline");
  const [scale, setScale] = useState<TimelineScale>("month");
  const [windowShiftDays, setWindowShiftDays] = useState(0);
  const [scrollSignal, setScrollSignal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MilestoneStatus>("all");
  const [showPrerequisites, setShowPrerequisites] = useState(true);
  const [showDependencies, setShowDependencies] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Unified data selectors based on active mode
  const milestones =
    dataMode === "simulation" ? simData.milestones : localStore.milestones;
  const prerequisites =
    dataMode === "simulation" ? simData.prerequisites : localStore.prerequisites;
  const updates =
    dataMode === "simulation" ? simData.updates : localStore.updates;
  const selectedMilestoneId =
    dataMode === "simulation" ? simSelectedId : localStore.selectedMilestoneId;

  const setSelectedMilestoneId = useCallback(
    (id: string | null) => {
      if (dataMode === "simulation") {
        setSimSelectedId(id);
      } else {
        localStore.setSelectedMilestoneId(id);
      }
    },
    [dataMode, localStore]
  );

  // Filtered & chronologically sorted milestones
  const filteredMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...milestones]
      .filter((m) => {
        if (statusFilter !== "all" && m.status !== statusFilter) return false;
        if (!q) return true;
        const mPrereqs = prerequisites.filter(
          (p) => p.strategicMilestoneId === m.id
        );
        return (
          m.title.toLowerCase().includes(q) ||
          (m.description || "").toLowerCase().includes(q) ||
          m.ownerName.toLowerCase().includes(q) ||
          mPrereqs.some((p) => p.title.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [milestones, prerequisites, searchQuery, statusFilter]);

  const axis = useMemo(
    () =>
      buildTimelineAxis(
        filteredMilestones.length > 0 ? filteredMilestones : milestones,
        prerequisites,
        scale,
        windowShiftDays
      ),
    [filteredMilestones, milestones, prerequisites, scale, windowShiftDays]
  );

  const activeMilestone = useMemo(() => {
    if (!selectedMilestoneId) return null;
    return milestones.find((m) => m.id === selectedMilestoneId) || null;
  }, [milestones, selectedMilestoneId]);

  const activePrerequisites = useMemo(() => {
    if (!activeMilestone) return [];
    return prerequisites.filter(
      (p) => p.strategicMilestoneId === activeMilestone.id
    );
  }, [prerequisites, activeMilestone]);

  const activeUpdates = useMemo(() => {
    if (!activeMilestone) return [];
    return updates.filter((u) => u.strategicMilestoneId === activeMilestone.id);
  }, [updates, activeMilestone]);

  const activeReadiness = useMemo(() => {
    if (!activeMilestone) return null;
    return computeReadinessFromList(activeMilestone.id, prerequisites);
  }, [activeMilestone, prerequisites]);

  // Derived summary metrics (strictly from real active collection, zero fabrication)
  const summary = useMemo(() => {
    const total = milestones.length;
    const achieved = milestones.filter((m) => m.status === "achieved").length;
    const conflictCount = milestones.reduce((acc, m) => {
      const mPrereqs = prerequisites.filter((p) => p.strategicMilestoneId === m.id);
      return acc + getScheduleConflicts(m, mPrereqs).length;
    }, 0);
    return {
      total,
      prereqCount: prerequisites.length,
      achieved,
      conflictCount,
    };
  }, [milestones, prerequisites]);

  // Unified mutation handlers (persist to localStore when in "local", ephemeral state in "simulation")
  const handleCreateMilestone = (payload: {
    title: string;
    description: string;
    targetDate: string;
    ownerName: string;
    status: MilestoneStatus;
  }) => {
    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      const id = `sim-m-${Date.now()}`;
      const created: StrategicMilestone = {
        ...payload,
        id,
        createdAt: now,
        updatedAt: now,
      };
      setSimData((prev) => ({
        ...prev,
        milestones: [...prev.milestones, created],
      }));
      setSimSelectedId(id);
      showFeedback(`Tonggak "${payload.title}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    localStore.createMilestone(payload);
    showFeedback(`Tonggak "${payload.title}" tersimpan secara lokal.`);
  };

  const handleUpdateMilestone = (
    id: string,
    patch: Partial<StrategicMilestone>
  ) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
        ),
      }));
      return;
    }
    localStore.updateMilestone(id, patch);
  };

  const handleSetMilestoneStatus = (id: string, status: MilestoneStatus) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id ? { ...m, status, updatedAt: new Date().toISOString() } : m
        ),
      }));
      return;
    }
    localStore.setMilestoneStatus(id, status);
  };

  const handleDeleteMilestone = (id: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        milestones: prev.milestones.filter((m) => m.id !== id),
        prerequisites: prev.prerequisites.filter(
          (p) => p.strategicMilestoneId !== id
        ),
        stakeholders: prev.stakeholders.filter(
          (s) => s.strategicMilestoneId !== id
        ),
        updates: prev.updates.filter((u) => u.strategicMilestoneId !== id),
      }));
      setSimSelectedId((prev) => (prev === id ? null : prev));
      showFeedback("Tonggak dihapus dari pratinjau simulasi.");
      return;
    }
    localStore.deleteMilestone(id);
    showFeedback("Tonggak dihapus dari penyimpanan lokal.");
  };

  const handleAddPrerequisite = (data: Omit<Prerequisite, "id">) => {
    if (dataMode === "simulation") {
      const next: Prerequisite = {
        ...data,
        id: `sim-pre-${Date.now()}`,
      };
      setSimData((prev) => ({
        ...prev,
        prerequisites: [...prev.prerequisites, next],
      }));
      showFeedback("Aktivitas pendahulu ditambahkan.");
      return;
    }
    localStore.addPrerequisite(data);
    showFeedback("Aktivitas pendahulu ditambahkan.");
  };

  const handleUpdatePrerequisiteStatus = (
    id: string,
    status: PrerequisiteStatus
  ) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        prerequisites: prev.prerequisites.map((p) =>
          p.id === id ? { ...p, currentStatus: status } : p
        ),
      }));
      return;
    }
    localStore.updatePrerequisiteStatus(id, status);
  };

  const handleTogglePrerequisiteCritical = (id: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        prerequisites: prev.prerequisites.map((p) =>
          p.id === id ? { ...p, isCritical: !p.isCritical } : p
        ),
      }));
      return;
    }
    localStore.togglePrerequisiteCritical(id);
  };

  const handleRemovePrerequisite = (id: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        prerequisites: prev.prerequisites.filter((p) => p.id !== id),
      }));
      return;
    }
    localStore.removePrerequisite(id);
  };

  const handleAddUpdate = (milestoneId: string, content: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        updates: [
          {
            id: `sim-upd-${Date.now()}`,
            strategicMilestoneId: milestoneId,
            content,
            authorName: "Koordinator",
            createdAt: new Date().toISOString(),
          },
          ...prev.updates,
        ],
      }));
      return;
    }
    localStore.addMilestoneUpdate(milestoneId, content);
  };

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const handleJumpToday = () => {
    setWindowShiftDays(0);
    setScrollSignal((n) => n + 1);
  };

  const handlePanPeriod = (direction: -1 | 1) => {
    const step = scale === "week" ? 7 : scale === "month" ? 14 : 30;
    setWindowShiftDays((prev) => prev + direction * step);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const handleSwitchMode = (mode: MilestoneDataMode) => {
    setDataMode(mode);
    setWindowShiftDays(0);
    setScrollSignal((n) => n + 1);
  };

  const handleResetSimulation = () => {
    const fresh = createSimulationBundle();
    setSimData(fresh);
    setSimSelectedId("sim-m2");
    setWindowShiftDays(0);
    setScrollSignal((n) => n + 1);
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

      {/* Minimal ShellHeader Actions (harmonious with RuangModul floating header) */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLayoutMode("timeline")}
              title="Tampilan Sumbu Waktu (T13)"
              aria-label="Tampilan Sumbu Waktu"
              aria-pressed={layoutMode === "timeline"}
              className={`size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                layoutMode === "timeline"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <CalendarRange size={18} />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("list")}
              title="Tampilan Daftar Kronologis"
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
              onClick={() => setIsCreateOpen(true)}
              title="Tambah Tonggak Baru"
              aria-label="Tambah Tonggak Baru"
              className="size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Plus size={19} />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Feature Page Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-start gap-3 min-w-0">
          <div className="size-9 rounded-lg bg-muted/70 border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
            <Flag className="size-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Milestone Manager
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground mt-1 tabular-nums">
              <span>{summary.total} tonggak</span>
              <span aria-hidden="true">·</span>
              <span>{summary.prereqCount} pendahulu</span>
              <span aria-hidden="true">·</span>
              <span>{summary.achieved} tercapai</span>
              {summary.conflictCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-700 dark:text-rose-400 font-medium">
                    {summary.conflictCount} konflik jadwal
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {dataMode === "simulation"
                  ? "Pratinjau simulasi (tidak tersimpan ke data lokal)"
                  : "Tersimpan lokal di browser (belum tersinkron ke server)"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header Controls: Data Source Mode + Primary Action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Sumber data tampilan"
            className="inline-flex items-center p-1 rounded-lg bg-muted/70 border border-border/70"
          >
            <button
              type="button"
              onClick={() => handleSwitchMode("local")}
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
              onClick={() => handleSwitchMode("simulation")}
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
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Tambah Tonggak</span>
          </button>
        </div>
      </header>

      {/* Page-Level Local Toolbar (distinct from launcher pill bar) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-card border border-border">
        {/* Left Group: Search + Status Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari tonggak, pendahulu, PJ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/60 overflow-x-auto">
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Group: Layer Toggles + Time Axis Scale & Pan + Layout Switch */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPrerequisites((v) => !v)}
            aria-pressed={showPrerequisites}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showPrerequisites
                ? "border-foreground/25 bg-muted/70 text-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="size-3.5" />
            <span>Pendahulu</span>
          </button>

          {layoutMode === "timeline" && (
            <>
              <button
                type="button"
                onClick={() => setShowDependencies((v) => !v)}
                disabled={!showPrerequisites}
                aria-pressed={showDependencies && showPrerequisites}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                  showDependencies && showPrerequisites
                    ? "border-foreground/25 bg-muted/70 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <GitBranch className="size-3.5" />
                <span>Ketergantungan</span>
              </button>

              {/* Time Scale Segmented Control */}
              <div
                role="group"
                aria-label="Skala sumbu waktu"
                className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/60"
              >
                {SCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScale(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      scale === opt.id
                        ? "bg-card text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Period Navigation */}
              <div className="inline-flex items-center rounded-lg border border-border bg-background overflow-hidden">
                <button
                  type="button"
                  onClick={() => handlePanPeriod(-1)}
                  aria-label="Geser periode sebelumnya"
                  className="px-2 py-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <ChevronLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted border-x border-border transition-colors whitespace-nowrap cursor-pointer"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => handlePanPeriod(1)}
                  aria-label="Geser periode berikutnya"
                  className="px-2 py-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </>
          )}

          {/* Layout Mode Switch (Timeline vs Compact List for narrow screens) */}
          <div
            role="group"
            aria-label="Mode tata letak"
            className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/60"
          >
            <button
              type="button"
              onClick={() => setLayoutMode("timeline")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                layoutMode === "timeline"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Linimasa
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

      {/* Main Split Workspace: T13 Timeline Canvas + Contextual Inspector */}
      <div className="flex flex-col xl:flex-row items-stretch gap-4 min-w-0">
        <MilestoneTimelineCanvas
          milestones={filteredMilestones}
          totalMilestonesCount={milestones.length}
          prerequisites={prerequisites}
          axis={axis}
          scale={scale}
          layoutMode={layoutMode}
          dataMode={dataMode}
          selectedMilestoneId={selectedMilestoneId}
          expandedIds={expandedIds}
          showPrerequisites={showPrerequisites}
          showDependencies={showDependencies}
          scrollSignal={scrollSignal}
          onSelectMilestone={(id) => setSelectedMilestoneId(id)}
          onToggleExpand={handleToggleExpand}
          onOpenCreate={() => setIsCreateOpen(true)}
          onSwitchToSimulation={() => handleSwitchMode("simulation")}
          onResetFilters={handleResetFilters}
        />

        {/* Desktop Side Inspector (>= 1280px) */}
        {activeMilestone && activeReadiness && (
          <div className="hidden xl:flex">
            <MilestoneInspectorPanel
              milestone={activeMilestone}
              prerequisites={activePrerequisites}
              updates={activeUpdates}
              readiness={activeReadiness}
              onClose={() => setSelectedMilestoneId(null)}
              onUpdateMilestone={handleUpdateMilestone}
              onSetStatus={handleSetMilestoneStatus}
              onDeleteMilestone={handleDeleteMilestone}
              onAddPrerequisite={handleAddPrerequisite}
              onUpdatePrerequisiteStatus={handleUpdatePrerequisiteStatus}
              onTogglePrerequisiteCritical={handleTogglePrerequisiteCritical}
              onRemovePrerequisite={handleRemovePrerequisite}
              onAddUpdate={handleAddUpdate}
            />
          </div>
        )}
      </div>

      {/* Responsive Slide-Over Inspector Drawer (< 1280px) */}
      {activeMilestone && activeReadiness && (
        <div
          data-expand-popover-modal="true"
          className="xl:hidden fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="w-full max-w-md flex">
            <MilestoneInspectorPanel
              milestone={activeMilestone}
              prerequisites={activePrerequisites}
              updates={activeUpdates}
              readiness={activeReadiness}
              onClose={() => setSelectedMilestoneId(null)}
              onUpdateMilestone={handleUpdateMilestone}
              onSetStatus={handleSetMilestoneStatus}
              onDeleteMilestone={handleDeleteMilestone}
              onAddPrerequisite={handleAddPrerequisite}
              onUpdatePrerequisiteStatus={handleUpdatePrerequisiteStatus}
              onTogglePrerequisiteCritical={handleTogglePrerequisiteCritical}
              onRemovePrerequisite={handleRemovePrerequisite}
              onAddUpdate={handleAddUpdate}
            />
          </div>
        </div>
      )}

      {/* Create Milestone Modal */}
      <CreateMilestoneModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateMilestone}
      />
    </div>
  );
}
