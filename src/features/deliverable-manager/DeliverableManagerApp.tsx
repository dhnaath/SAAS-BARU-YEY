import React, { useState, useMemo, useCallback } from "react";
import {
  List,
  Table2,
  Plus,
  Search,
  X,
  RotateCcw,
  HardDrive,
  Eye,
  Trash2,
  CheckSquare,
} from "lucide-react";
import { useDeliverableStore } from "./store";
import {
  ApprovalDecision,
  Deliverable,
  DeliverableStatus,
  StakeholderRole,
} from "./types";
import {
  DELIVERABLE_STATUS_LIST,
  DeliverableDataMode,
  DeliverableDodFilter,
  DeliverableSortKey,
  DeliverableStatusFilter,
  DeliverableViewMode,
  computeDeliverableSummary,
  createDeliverableSimulationBundle,
  extractDistinctProjects,
  filterAndSortDeliverables,
  getTodayIsoDate,
} from "./deliverableCollectionUtils";
import { DeliverableCollectionPane } from "./components/DeliverableCollectionPane";
import { DeliverableInspectorPane } from "./components/DeliverableInspectorPane";
import {
  CreateDeliverableModal,
  CreateDeliverablePayload,
} from "./components/CreateDeliverableModal";
import { useShellSections } from "@/app/shell-sections";
import { ShellHeader } from "@/app/shell-header";
import { getCurrentSession } from "@/core/session";

function readInitialViewMode(): DeliverableViewMode {
  if (typeof window === "undefined") return "list";
  const viewParam = new URLSearchParams(window.location.search).get("view");
  if (viewParam === "tracking" || viewParam === "table") return "table";
  return "list";
}

export function DeliverableManagerApp() {
  const store = useDeliverableStore();
  const currentUserName = getCurrentSession()?.name || "Pengguna";

  // Mode: "local" (persisted in workspaceStorage, starts empty []) vs "simulation" (in-memory only)
  const [dataMode, setDataMode] = useState<DeliverableDataMode>("local");
  const [simDeliverables, setSimDeliverables] = useState<Deliverable[]>(() =>
    createDeliverableSimulationBundle()
  );

  // T03 View & Optional Inspector state
  const [viewMode, setViewMode] = useState<DeliverableViewMode>(() =>
    readInitialViewMode()
  );
  const [activeIdLocal, setActiveIdLocal] = useState<string | null>(
    () => store.selectedDeliverableId
  );
  const [activeIdSim, setActiveIdSim] = useState<string | null>(null);

  // Search / Filter / Sort state (preserved when Inspector opens/closes)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DeliverableStatusFilter>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [dodFilter, setDodFilter] = useState<DeliverableDodFilter>("all");
  const [sortKey, setSortKey] = useState<DeliverableSortKey>("due_asc");

  // Multi-select & bulk confirmation state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const activeDeliverables =
    dataMode === "local" ? store.deliverables : simDeliverables;
  const activeId = dataMode === "local" ? activeIdLocal : activeIdSim;

  const setActiveId = useCallback(
    (id: string | null) => {
      if (dataMode === "local") {
        setActiveIdLocal(id);
        store.setSelectedDeliverableId(id);
      } else {
        setActiveIdSim(id);
      }
    },
    [dataMode, store]
  );

  const handleModeChange = (nextMode: DeliverableDataMode) => {
    setDataMode(nextMode);
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  const handleResetSimulation = () => {
    setSimDeliverables(createDeliverableSimulationBundle());
    setActiveIdSim(null);
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  const distinctProjects = useMemo(
    () => extractDistinctProjects(activeDeliverables),
    [activeDeliverables]
  );

  const summary = useMemo(
    () => computeDeliverableSummary(activeDeliverables),
    [activeDeliverables]
  );

  const filteredDeliverables = useMemo(
    () =>
      filterAndSortDeliverables(activeDeliverables, {
        searchQuery,
        statusFilter,
        projectFilter,
        dodFilter,
        sortKey,
      }),
    [activeDeliverables, searchQuery, statusFilter, projectFilter, dodFilter, sortKey]
  );

  const activeDeliverable = useMemo(
    () => activeDeliverables.find((d) => d.id === activeId) ?? null,
    [activeDeliverables, activeId]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== "all" ||
    projectFilter !== "all" ||
    dodFilter !== "all";

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setProjectFilter("all");
    setDodFilter("all");
  };

  // Multi-select handlers
  const handleToggleSelect = useCallback((id: string) => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) => {
      const visibleIds = filteredDeliverables.map((d) => d.id);
      const allSelected =
        visibleIds.length > 0 && visibleIds.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, [filteredDeliverables]);

  // Unified CRUD / Domain Handlers (Local Store vs Ephemeral Simulation)
  const handleCreateDeliverable = (payload: CreateDeliverablePayload) => {
    const now = new Date().toISOString();
    const baseReqs = payload.initialRequirements.map((r, idx) => ({
      id: `req-${Date.now()}-${idx}`,
      deliverableId: "",
      description: r.description,
      isMandatory: r.isMandatory,
      status: "pending" as const,
    }));
    const baseStakeholders = [
      {
        id: `stk-${Date.now()}`,
        deliverableId: "",
        personId: "u-self",
        name: payload.ownerName,
        role: "owner" as const,
      },
    ];

    if (dataMode === "local") {
      const createdId = store.createDeliverable({
        title: payload.title,
        description: payload.description || undefined,
        projectName: payload.projectName || undefined,
        dueAt: payload.dueAt || undefined,
        status: payload.status,
        ownerId: "u-self",
        ownerName: payload.ownerName,
        requirements: baseReqs,
        submissions: [],
        stakeholders: baseStakeholders,
      });
      setActiveIdLocal(createdId);
    } else {
      const createdId = `sim-deliv-${Date.now()}`;
      const newRecord: Deliverable = {
        id: createdId,
        title: payload.title,
        description: payload.description || undefined,
        projectName: payload.projectName || undefined,
        dueAt: payload.dueAt || undefined,
        status: payload.status,
        ownerId: "sim-u-self",
        ownerName: payload.ownerName,
        requirements: baseReqs.map((r) => ({ ...r, deliverableId: createdId })),
        submissions: [],
        stakeholders: baseStakeholders.map((s) => ({
          ...s,
          deliverableId: createdId,
        })),
        createdAt: now,
        updatedAt: now,
      };
      setSimDeliverables((prev) => [newRecord, ...prev]);
      setActiveIdSim(createdId);
    }
  };

  const handleUpdateDeliverable = (id: string, updates: Partial<Deliverable>) => {
    if (dataMode === "local") {
      store.updateDeliverable(id, updates);
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...updates, updatedAt: now } : d))
      );
    }
  };

  const handleDuplicateDeliverable = (source: Deliverable) => {
    const now = new Date().toISOString();
    const copyTitle = `${source.title} (Salinan)`;

    if (dataMode === "local") {
      const createdId = store.createDeliverable({
        title: copyTitle,
        description: source.description,
        projectId: source.projectId,
        projectName: source.projectName,
        dueAt: source.dueAt,
        status: "not_started",
        ownerId: source.ownerId,
        ownerName: source.ownerName,
        requirements: source.requirements.map((r, idx) => ({
          ...r,
          id: `req-${Date.now()}-${idx}`,
          status: "pending",
          verifiedBy: undefined,
          verifiedAt: undefined,
        })),
        submissions: [],
        stakeholders: source.stakeholders.map((s, idx) => ({
          ...s,
          id: `stk-${Date.now()}-${idx}`,
        })),
      });
      setActiveIdLocal(createdId);
    } else {
      const createdId = `sim-deliv-${Date.now()}`;
      const duplicated: Deliverable = {
        ...source,
        id: createdId,
        title: copyTitle,
        status: "not_started",
        requirements: source.requirements.map((r, idx) => ({
          ...r,
          id: `sim-req-${Date.now()}-${idx}`,
          deliverableId: createdId,
          status: "pending",
          verifiedBy: undefined,
          verifiedAt: undefined,
        })),
        submissions: [],
        stakeholders: source.stakeholders.map((s, idx) => ({
          ...s,
          id: `sim-stk-${Date.now()}-${idx}`,
          deliverableId: createdId,
        })),
        createdAt: now,
        updatedAt: now,
      };
      setSimDeliverables((prev) => [duplicated, ...prev]);
      setActiveIdSim(createdId);
    }
  };

  const handleDeleteDeliverable = (id: string) => {
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (dataMode === "local") {
      store.deleteDeliverable(id);
      if (activeIdLocal === id) setActiveIdLocal(null);
    } else {
      setSimDeliverables((prev) => prev.filter((d) => d.id !== id));
      if (activeIdSim === id) setActiveIdSim(null);
    }
  };

  const handleMarkDelivered = (id: string) => {
    if (dataMode === "local") {
      store.markDelivered(id);
    } else {
      handleUpdateDeliverable(id, { status: "delivered" });
    }
  };

  const handleAddRequirement = (
    deliverableId: string,
    description: string,
    isMandatory: boolean
  ) => {
    if (dataMode === "local") {
      store.addRequirement(deliverableId, {
        description,
        isMandatory,
        status: "pending",
      });
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          d.id === deliverableId
            ? {
                ...d,
                requirements: [
                  ...d.requirements,
                  {
                    id: `sim-req-${Date.now()}`,
                    deliverableId,
                    description,
                    isMandatory,
                    status: "pending",
                  },
                ],
                updatedAt: now,
              }
            : d
        )
      );
    }
  };

  const handleToggleRequirement = (deliverableId: string, reqId: string) => {
    if (dataMode === "local") {
      store.toggleRequirementStatus(deliverableId, reqId, currentUserName);
    } else {
      const today = getTodayIsoDate();
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          d.id === deliverableId
            ? {
                ...d,
                requirements: d.requirements.map((r) =>
                  r.id === reqId
                    ? {
                        ...r,
                        status: r.status === "met" ? "pending" : "met",
                        verifiedBy: r.status === "met" ? undefined : currentUserName,
                        verifiedAt: r.status === "met" ? undefined : today,
                      }
                    : r
                ),
                updatedAt: now,
              }
            : d
        )
      );
    }
  };

  const handleDeleteRequirement = (deliverableId: string, reqId: string) => {
    if (dataMode === "local") {
      store.deleteRequirement(deliverableId, reqId);
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          d.id === deliverableId
            ? {
                ...d,
                requirements: d.requirements.filter((r) => r.id !== reqId),
                updatedAt: now,
              }
            : d
        )
      );
    }
  };

  const handleCreateSubmission = (
    deliverableId: string,
    fileName: string,
    fileSize: string,
    note: string
  ) => {
    if (dataMode === "local") {
      store.createSubmission(deliverableId, {
        submittedBy: currentUserName,
        fileRefs: [{ name: fileName, size: fileSize }],
        note: note || undefined,
        status: "pending_review",
      });
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) => {
          if (d.id !== deliverableId) return d;
          const version = `v${d.submissions.length + 1}`;
          const updatedOld = d.submissions.map((s) => ({
            ...s,
            status: s.status === "approved" ? s.status : ("superseded" as const),
          }));
          return {
            ...d,
            status: "submitted",
            submissions: [
              ...updatedOld,
              {
                id: `sim-sub-${Date.now()}`,
                deliverableId,
                version,
                submittedBy: currentUserName,
                submittedAt: now,
                fileRefs: [{ name: fileName, size: fileSize }],
                note: note || undefined,
                status: "pending_review",
                reviews: [],
                approvals: [],
              },
            ],
            updatedAt: now,
          };
        })
      );
    }
  };

  const handleRecordApproval = (
    deliverableId: string,
    submissionId: string,
    decision: ApprovalDecision,
    comments: string
  ) => {
    if (dataMode === "local") {
      store.recordApproval(deliverableId, submissionId, {
        approverId: "u-self",
        approverName: currentUserName,
        decision,
        comments: comments || undefined,
      });
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) => {
          if (d.id !== deliverableId) return d;
          const nextStatus: DeliverableStatus =
            decision === "approved"
              ? "approved"
              : decision === "needs_revision"
              ? "needs_revision"
              : "rejected";
          return {
            ...d,
            status: nextStatus,
            submissions: d.submissions.map((s) =>
              s.id === submissionId
                ? {
                    ...s,
                    status:
                      decision === "approved"
                        ? "approved"
                        : decision === "rejected"
                        ? "rejected"
                        : "pending_review",
                    approvals: [
                      ...s.approvals,
                      {
                        id: `sim-app-${Date.now()}`,
                        submissionId,
                        approverId: "sim-u-self",
                        approverName: currentUserName,
                        decision,
                        comments: comments || undefined,
                        decidedAt: now,
                      },
                    ],
                  }
                : s
            ),
            updatedAt: now,
          };
        })
      );
    }
  };

  const handleAddStakeholder = (
    deliverableId: string,
    name: string,
    role: StakeholderRole,
    email?: string
  ) => {
    if (dataMode === "local") {
      store.addStakeholder(deliverableId, {
        personId: `p-${Date.now()}`,
        name,
        role,
        email,
      });
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          d.id === deliverableId
            ? {
                ...d,
                stakeholders: [
                  ...d.stakeholders,
                  {
                    id: `sim-stk-${Date.now()}`,
                    deliverableId,
                    personId: `sim-p-${Date.now()}`,
                    name,
                    role,
                    email,
                  },
                ],
                updatedAt: now,
              }
            : d
        )
      );
    }
  };

  const handleRemoveStakeholder = (deliverableId: string, stakeholderId: string) => {
    if (dataMode === "local") {
      store.removeStakeholder(deliverableId, stakeholderId);
    } else {
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          d.id === deliverableId
            ? {
                ...d,
                stakeholders: d.stakeholders.filter((s) => s.id !== stakeholderId),
                updatedAt: now,
              }
            : d
        )
      );
    }
  };

  // Bulk operations on selected IDs
  const selectedArray = useMemo(() => Array.from(selectedIds), [selectedIds]);

  const handleBulkStatus = (nextStatus: DeliverableStatus) => {
    if (selectedArray.length === 0) return;
    if (dataMode === "local") {
      store.bulkUpdateDeliverableStatus(selectedArray, nextStatus);
    } else {
      const idSet = new Set(selectedArray);
      const now = new Date().toISOString();
      setSimDeliverables((prev) =>
        prev.map((d) =>
          idSet.has(d.id) ? { ...d, status: nextStatus, updatedAt: now } : d
        )
      );
    }
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  const handleBulkDelete = () => {
    if (selectedArray.length === 0) return;
    const idSet = new Set(selectedArray);
    if (dataMode === "local") {
      store.bulkDeleteDeliverables(selectedArray);
      if (activeIdLocal && idSet.has(activeIdLocal)) setActiveIdLocal(null);
    } else {
      setSimDeliverables((prev) => prev.filter((d) => !idSet.has(d.id)));
      if (activeIdSim && idSet.has(activeIdSim)) setActiveIdSim(null);
    }
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  // Register concise T03 views with app shell navigation
  useShellSections([
    {
      id: "list",
      label: "Daftar",
      icon: List,
      active: viewMode === "list",
      onSelect: () => setViewMode("list"),
    },
    {
      id: "table",
      label: "Tabel",
      icon: Table2,
      active: viewMode === "table",
      onSelect: () => setViewMode("table"),
    },
  ]);

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Minimal ShellHeader Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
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
              <List size={17} />
            </button>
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
              onClick={() => setIsCreateOpen(true)}
              title="Tambah Deliverable"
              aria-label="Tambah Deliverable"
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

      {/* Feature-Level Header & Summary Strip */}
      <header className="border-b border-border bg-card/40 px-4 sm:px-6 py-4 space-y-3.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-lg font-semibold tracking-tight text-foreground leading-tight">
              Deliverable Manager
            </h1>
            <p className="text-xs text-muted-foreground">
              Kelola daftar hasil kerja, verifikasi Definition of Done (DoD), pengajuan versi, dan persetujuan serah terima.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Local vs Simulation Mode Switch */}
            <div
              role="group"
              aria-label="Sumber data tampilan"
              className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleModeChange("local")}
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
                onClick={() => handleModeChange("simulation")}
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
              Tambah Deliverable
            </button>
          </div>
        </div>

        {/* Computed Summary Metrics + Honest Storage Notice */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold text-foreground">{summary.total}</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Menunggu Review</span>
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {summary.pendingApproval}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Perlu Revisi</span>
              <span className="font-semibold text-orange-700 dark:text-orange-300">
                {summary.needsAction}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Disetujui / Terkirim</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                {summary.approvedOrDelivered}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Kepatuhan DoD</span>
              <span className="font-semibold text-foreground">
                {summary.compliancePercent === null ? "—" : `${summary.compliancePercent}%`}
              </span>
            </div>
            {summary.overdue > 0 && (
              <div className="flex items-baseline gap-1.5">
                <span className="text-rose-600 dark:text-rose-400">Terlambat</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  {summary.overdue}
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

      {/* Feature-Level Search, Filter, Sort & View Toolbar */}
      <div className="border-b border-border bg-background px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, proyek, PIC, DoD, atau berkas..."
              aria-label="Cari deliverable"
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

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as DeliverableStatusFilter)
            }
            aria-label="Filter status"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Semua Status</option>
            <option value="pending_approval">Menunggu Approval</option>
            <option value="overdue">Terlambat</option>
            <optgroup label="Per Tahap">
              {DELIVERABLE_STATUS_LIST.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </optgroup>
          </select>

          {/* Project Filter */}
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter proyek"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground max-w-[190px] focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Semua Proyek</option>
            {distinctProjects.map((proj) => (
              <option key={proj} value={proj}>
                {proj}
              </option>
            ))}
          </select>

          {/* DoD Filter */}
          <select
            value={dodFilter}
            onChange={(e) => setDodFilter(e.target.value as DeliverableDodFilter)}
            aria-label="Filter kesiapan DoD"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Semua DoD</option>
            <option value="complete">DoD Lengkap</option>
            <option value="incomplete">DoD Belum Lengkap</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3" />
              Hapus Filter
            </button>
          )}
        </div>

        {/* Sort & Local View Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as DeliverableSortKey)}
            aria-label="Urutkan deliverable"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="due_asc">Urut: Tenggat Terdekat</option>
            <option value="updated_desc">Urut: Diperbarui Terbaru</option>
            <option value="title_asc">Urut: Judul A–Z</option>
            <option value="dod_desc">Urut: Progres DoD</option>
            <option value="status_order">Urut: Tahap Alur</option>
          </select>

          <div
            role="group"
            aria-label="Mode tampilan koleksi"
            className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">Daftar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Table2 className="size-3.5" />
              <span className="hidden sm:inline">Tabel</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contextual Bulk Action Bar (visible when items are checked) */}
      {selectedArray.length > 0 && (
        <div className="border-b border-border bg-muted/70 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <CheckSquare className="size-4 text-foreground" />
            <span className="font-medium text-foreground tabular-nums">
              {selectedArray.length} deliverable dipilih
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedIds(new Set());
                setConfirmBulkDelete(false);
              }}
              className="text-muted-foreground hover:text-foreground underline cursor-pointer"
            >
              Batalkan pilihan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              defaultValue=""
              aria-label="Ubah status massal"
              onChange={(e) => {
                const val = e.target.value as DeliverableStatus | "";
                if (val) {
                  handleBulkStatus(val);
                  e.target.value = "";
                }
              }}
              className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="" disabled>
                Ubah status terpilih...
              </option>
              {DELIVERABLE_STATUS_LIST.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            {confirmBulkDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-xs font-semibold cursor-pointer"
                >
                  Konfirmasi Hapus ({selectedArray.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Terpilih
              </button>
            )}
          </div>
        </div>
      )}

      {/* T03 Master-Detail Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <DeliverableCollectionPane
            items={filteredDeliverables}
            totalCount={activeDeliverables.length}
            viewMode={viewMode}
            dataMode={dataMode}
            activeId={activeDeliverable?.id ?? null}
            selectedIds={selectedIds}
            hasActiveFilters={hasActiveFilters}
            onSelectActive={(id) => setActiveId(id)}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onClearFilters={handleClearFilters}
            onOpenCreate={() => setIsCreateOpen(true)}
            onSwitchToSimulation={() => handleModeChange("simulation")}
          />
        </div>

        {activeDeliverable && (
          <DeliverableInspectorPane
            deliverable={activeDeliverable}
            currentUserName={currentUserName}
            onClose={() => setActiveId(null)}
            onUpdate={(updates) =>
              handleUpdateDeliverable(activeDeliverable.id, updates)
            }
            onDuplicate={() => handleDuplicateDeliverable(activeDeliverable)}
            onDelete={() => handleDeleteDeliverable(activeDeliverable.id)}
            onMarkDelivered={() => handleMarkDelivered(activeDeliverable.id)}
            onAddRequirement={(desc, mandatory) =>
              handleAddRequirement(activeDeliverable.id, desc, mandatory)
            }
            onToggleRequirement={(reqId) =>
              handleToggleRequirement(activeDeliverable.id, reqId)
            }
            onDeleteRequirement={(reqId) =>
              handleDeleteRequirement(activeDeliverable.id, reqId)
            }
            onCreateSubmission={(fileName, fileSize, note) =>
              handleCreateSubmission(activeDeliverable.id, fileName, fileSize, note)
            }
            onRecordApproval={(subId, decision, comments) =>
              handleRecordApproval(activeDeliverable.id, subId, decision, comments)
            }
            onAddStakeholder={(name, role, email) =>
              handleAddStakeholder(activeDeliverable.id, name, role, email)
            }
            onRemoveStakeholder={(stkId) =>
              handleRemoveStakeholder(activeDeliverable.id, stkId)
            }
          />
        )}
      </div>

      {/* Create Deliverable Modal */}
      <CreateDeliverableModal
        isOpen={isCreateOpen}
        defaultOwnerName={currentUserName}
        existingProjects={distinctProjects.filter((p) => p !== "Tanpa Proyek")}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateDeliverable}
      />
    </div>
  );
}
