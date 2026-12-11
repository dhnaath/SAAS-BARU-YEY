import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  LayoutList,
  Plus,
  RotateCcw,
  Search,
  Table2,
  X,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";
import {
  CreateIncidentInput,
  buildIncidentCode,
  useIncidentLogStore,
} from "./store";
import {
  IncidentArea,
  IncidentPreventiveItem,
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from "./types";
import {
  INCIDENT_AREA_LABEL,
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  IncidentAreaFilter,
  IncidentDataMode,
  IncidentSeverityFilter,
  IncidentSortBy,
  IncidentStatusFilter,
  IncidentViewMode,
  computeIncidentSummary,
  createIncidentSimulationBundle,
  filterAndSortIncidents,
  formatDurationShort,
} from "./incidentLogUtils";
import { IncidentLogCollection } from "./components/IncidentLogCollection";
import { IncidentLogInspector } from "./components/IncidentLogInspector";
import { CreateIncidentModal } from "./components/CreateIncidentModal";

export function IncidentLogApp() {
  const store = useIncidentLogStore();
  const currentUserName = getCurrentSession()?.name || "Petugas Insiden";

  // Dual Data Mode: "local" (default empty []) vs "simulation" (in-memory only, never persisted)
  const [dataMode, setDataMode] = useState<IncidentDataMode>("local");
  const [simIncidents, setSimIncidents] = useState<IncidentRecord[]>(() =>
    createIncidentSimulationBundle()
  );

  // Preserved T03 filter / search / sort / view state
  const [statusFilter, setStatusFilter] = useState<IncidentStatusFilter>("all");
  const [severityFilter, setSeverityFilter] =
    useState<IncidentSeverityFilter>("all");
  const [areaFilter, setAreaFilter] = useState<IncidentAreaFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<IncidentSortBy>("occurred_desc");
  const [viewMode, setViewMode] = useState<IncidentViewMode>("table");

  const [selectedIdLocal, setSelectedIdLocal] = useState<string | null>(
    () => store.selectedId
  );
  const [selectedIdSim, setSelectedIdSim] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  const activeRecords = dataMode === "local" ? store.incidents : simIncidents;
  const selectedId = dataMode === "local" ? selectedIdLocal : selectedIdSim;

  const setSelectedId = useCallback(
    (id: string | null) => {
      if (dataMode === "local") {
        setSelectedIdLocal(id);
        store.setSelectedId(id);
      } else {
        setSelectedIdSim(id);
      }
    },
    [dataMode, store]
  );

  const summary = useMemo(
    () => computeIncidentSummary(activeRecords),
    [activeRecords]
  );

  const visibleRecords = useMemo(
    () =>
      filterAndSortIncidents(
        activeRecords,
        statusFilter,
        severityFilter,
        areaFilter,
        searchQuery,
        sortBy
      ),
    [
      activeRecords,
      statusFilter,
      severityFilter,
      areaFilter,
      searchQuery,
      sortBy,
    ]
  );

  const selectedRecord = useMemo(
    () => activeRecords.find((r) => r.id === selectedId) ?? null,
    [activeRecords, selectedId]
  );

  const hasActiveFilters =
    statusFilter !== "all" ||
    severityFilter !== "all" ||
    areaFilter !== "all" ||
    searchQuery.trim().length > 0;

  useShellSections([
    {
      id: "all",
      label: `Semua Insiden (${summary.total})`,
      icon: AlertTriangle,
      active: statusFilter === "all",
      onSelect: () => setStatusFilter("all"),
    },
    {
      id: "active_only",
      label: `Sedang Ditangani (${summary.active})`,
      active: statusFilter === "active_only",
      onSelect: () => setStatusFilter("active_only"),
    },
    {
      id: "resolved",
      label: `Terselesaikan (${summary.resolved})`,
      icon: CheckCircle2,
      active: statusFilter === "resolved",
      onSelect: () => setStatusFilter("resolved"),
    },
  ]);

  const handleResetSimulation = () => {
    setSimIncidents(createIncidentSimulationBundle());
    setSelectedIdSim(null);
    setStatusFilter("all");
    setSeverityFilter("all");
    setAreaFilter("all");
    setSearchQuery("");
    setStatusNotice("Log insiden simulasi dikembalikan ke kondisi awal.");
  };

  const handleClearFilters = () => {
    setStatusFilter("all");
    setSeverityFilter("all");
    setAreaFilter("all");
    setSearchQuery("");
  };

  const handleCreate = (input: CreateIncidentInput) => {
    if (dataMode === "local") {
      const id = store.createIncident(input, currentUserName);
      setSelectedIdLocal(id);
      setStatusNotice("Log insiden tersimpan di penyimpanan lokal browser.");
      return;
    }

    const now = new Date().toISOString();
    const id = `sim-inc-${Date.now()}`;
    const code =
      input.code?.trim() ||
      buildIncidentCode(simIncidents.length, input.occurredAt);
    const isDone =
      input.status === "resolved" || input.status === "postmortem_done";

    const created: IncidentRecord = {
      id,
      code,
      title: input.title,
      severity: input.severity,
      status: input.status,
      area: input.area,
      affectedSystem: input.affectedSystem,
      pic: input.pic,
      reportedBy: input.reportedBy,
      occurredAt: input.occurredAt || now,
      resolvedAt: isDone ? now : undefined,
      impactSummary: input.impactSummary,
      rca: input.rca,
      correctiveAction: input.correctiveAction,
      preventiveItems: [],
      timeline: [
        {
          id: `sim-tl-${Date.now()}`,
          timestamp: now,
          actor: currentUserName,
          note: `Insiden ${code} dicatat dan ditugaskan ke ${input.pic}.`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setSimIncidents((prev) => [created, ...prev]);
    setSelectedIdSim(id);
    setStatusNotice(
      `Insiden simulasi ${code} ditambahkan (tidak disimpan permanen).`
    );
  };

  const handleUpdateSelected = (
    updates: Partial<IncidentRecord>,
    timelineNote?: string
  ) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.updateIncident(
        selectedRecord.id,
        updates,
        currentUserName,
        timelineNote
      );
      return;
    }

    const now = new Date().toISOString();
    setSimIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id !== selectedRecord.id) return inc;
        const nextStatus = updates.status ?? inc.status;
        const isDone =
          nextStatus === "resolved" || nextStatus === "postmortem_done";
        const resolvedAt = isDone ? inc.resolvedAt ?? now : undefined;
        const nextTimeline = timelineNote
          ? [
              {
                id: `sim-tl-${Date.now()}`,
                timestamp: now,
                actor: currentUserName,
                note: timelineNote,
              },
              ...inc.timeline,
            ]
          : inc.timeline;
        return {
          ...inc,
          ...updates,
          resolvedAt,
          updatedAt: now,
          timeline: nextTimeline,
        };
      })
    );
  };

  const handleTogglePreventive = (itemId: string) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.togglePreventiveItem(selectedRecord.id, itemId);
      return;
    }
    const now = new Date().toISOString();
    setSimIncidents((prev) =>
      prev.map((inc) =>
        inc.id === selectedRecord.id
          ? {
              ...inc,
              updatedAt: now,
              preventiveItems: inc.preventiveItems.map((p) =>
                p.id === itemId ? { ...p, done: !p.done } : p
              ),
            }
          : inc
      )
    );
  };

  const handleAddPreventive = (item: Omit<IncidentPreventiveItem, "id">) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.addPreventiveItem(selectedRecord.id, item);
      return;
    }
    const now = new Date().toISOString();
    setSimIncidents((prev) =>
      prev.map((inc) =>
        inc.id === selectedRecord.id
          ? {
              ...inc,
              updatedAt: now,
              preventiveItems: [
                ...inc.preventiveItems,
                { ...item, id: `sim-prev-${Date.now()}` },
              ],
            }
          : inc
      )
    );
  };

  const handleRemovePreventive = (itemId: string) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.removePreventiveItem(selectedRecord.id, itemId);
      return;
    }
    const now = new Date().toISOString();
    setSimIncidents((prev) =>
      prev.map((inc) =>
        inc.id === selectedRecord.id
          ? {
              ...inc,
              updatedAt: now,
              preventiveItems: inc.preventiveItems.filter(
                (p) => p.id !== itemId
              ),
            }
          : inc
      )
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedRecord) return;
    const code = selectedRecord.code;
    if (dataMode === "local") {
      store.deleteIncident(selectedRecord.id);
      setSelectedIdLocal(null);
    } else {
      setSimIncidents((prev) => prev.filter((r) => r.id !== selectedRecord.id));
      setSelectedIdSim(null);
    }
    setStatusNotice(`Log insiden ${code} telah dihapus.`);
  };

  return (
    <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
      {/* Minimal Floating Header Bar */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title="Tampilan Tabel"
              aria-label="Tampilan Tabel"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                viewMode === "table"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <Table2 size={17} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Tampilan Daftar"
              aria-label="Tampilan Daftar"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                viewMode === "list"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <LayoutList size={17} />
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              title="Catat Insiden Baru"
              aria-label="Catat Insiden Baru"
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

      {/* T03 Header + Dual Mode + Real Computed Metrics */}
      <header className="border-b border-border bg-card/50 px-4 sm:px-5 py-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Incident Log
            </h1>
            <p className="text-xs text-muted-foreground">
              Pencatatan insiden operasional, tingkat keparahan (P1–P4), akar masalah (RCA), tindakan mitigasi, dan durasi pemulihan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Sumber data log insiden"
              className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setDataMode("local")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Database className="size-3.5" />
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => setDataMode("simulation")}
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
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Catat Insiden
            </button>
          </div>
        </div>

        {/* Real Computed Summary Bar + Honest Local Storage Notice */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] pt-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Total:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {summary.total}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("active_only")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Aktif:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  summary.active > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-foreground"
                }`}
              >
                {summary.active}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("active_only");
                setSeverityFilter("p1_critical");
              }}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              P1/P2 Aktif:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  summary.severeActive > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-foreground"
                }`}
              >
                {summary.severeActive}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("resolved")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Selesai:{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {summary.resolved}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <span>
              Rata-rata MTTR:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {summary.avgMttrMinutes !== null
                  ? formatDurationShort(summary.avgMttrMinutes)
                  : "—"}
              </span>
            </span>
          </div>

          <div className="text-[11px] text-muted-foreground">
            {statusNotice ? (
              <span className="font-medium text-foreground">{statusNotice}</span>
            ) : dataMode === "local" ? (
              <span>
                Tersimpan lokal di browser ini dan belum tersinkron ke server.
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-300 font-medium">
                Mode pratinjau simulasi (data sementara di memori, tidak disimpan lokal).
              </span>
            )}
          </div>
        </div>
      </header>

      {/* T03 Search / Filter / Sort Bar */}
      <div className="border-b border-border bg-card px-4 sm:px-5 py-2.5 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode INC, judul insiden, sistem, PIC, atau RCA..."
            aria-label="Cari log insiden"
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

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as IncidentStatusFilter)
          }
          aria-label="Filter status insiden"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Status</option>
          <option value="active_only">Sedang Ditangani (Aktif)</option>
          {(Object.keys(INCIDENT_STATUS_META) as IncidentStatus[]).map((st) => (
            <option key={st} value={st}>
              {INCIDENT_STATUS_META[st].label}
            </option>
          ))}
        </select>

        <select
          value={severityFilter}
          onChange={(e) =>
            setSeverityFilter(e.target.value as IncidentSeverityFilter)
          }
          aria-label="Filter keparahan insiden"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Keparahan</option>
          {(Object.keys(INCIDENT_SEVERITY_META) as IncidentSeverity[]).map(
            (sev) => (
              <option key={sev} value={sev}>
                {INCIDENT_SEVERITY_META[sev].label}
              </option>
            )
          )}
        </select>

        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value as IncidentAreaFilter)}
          aria-label="Filter area insiden"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Area</option>
          {(Object.keys(INCIDENT_AREA_LABEL) as IncidentArea[]).map((ar) => (
            <option key={ar} value={ar}>
              {INCIDENT_AREA_LABEL[ar]}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as IncidentSortBy)}
          aria-label="Urutkan insiden"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="occurred_desc">Kejadian Terbaru</option>
          <option value="severity_desc">Keparahan Tertinggi</option>
          <option value="duration_desc">Durasi Terlama</option>
          <option value="code_desc">Kode Insiden</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <RotateCcw className="size-3" />
            Reset
          </button>
        )}
      </div>

      {/* T03 Master-Detail Split Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <IncidentLogCollection
            items={visibleRecords}
            totalCount={activeRecords.length}
            dataMode={dataMode}
            viewMode={viewMode}
            selectedId={selectedRecord?.id ?? null}
            hasActiveFilters={hasActiveFilters}
            onSelect={setSelectedId}
            onClearFilters={handleClearFilters}
            onOpenCreate={() => setIsCreateOpen(true)}
            onSwitchToSimulation={() => setDataMode("simulation")}
          />
        </div>

        {/* Optional Side Inspector */}
        {selectedRecord && (
          <IncidentLogInspector
            record={selectedRecord}
            defaultActorName={currentUserName}
            onClose={() => setSelectedId(null)}
            onUpdate={handleUpdateSelected}
            onTogglePreventive={handleTogglePreventive}
            onAddPreventive={handleAddPreventive}
            onRemovePreventive={handleRemovePreventive}
            onDelete={handleDeleteSelected}
          />
        )}
      </div>

      {/* Create Incident Modal */}
      <CreateIncidentModal
        isOpen={isCreateOpen}
        existingCount={activeRecords.length}
        defaultUserName={currentUserName}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}
