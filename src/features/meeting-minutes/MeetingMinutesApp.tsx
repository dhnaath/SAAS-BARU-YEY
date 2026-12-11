import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  Eye,
  FileText,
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
  CreateMeetingMinuteInput,
  buildDocNumber,
  useMeetingMinutesStore,
} from "./store";
import {
  MeetingMinuteRecord,
  MinutesActionItem,
  MinutesScope,
  MinutesStatus,
} from "./types";
import {
  MINUTES_SCOPE_META,
  MINUTES_STATUS_META,
  MinutesDataMode,
  MinutesScopeFilter,
  MinutesSortBy,
  MinutesStatusFilter,
  MinutesViewMode,
  computeMinutesSummary,
  createMinutesSimulationBundle,
  filterAndSortMinutes,
} from "./meetingMinutesUtils";
import { MeetingMinutesCollection } from "./components/MeetingMinutesCollection";
import { MeetingMinutesInspector } from "./components/MeetingMinutesInspector";
import { CreateMinutesModal } from "./components/CreateMinutesModal";

export function MeetingMinutesApp() {
  const store = useMeetingMinutesStore();
  const currentUserName = getCurrentSession()?.name || "Notulis";

  // Dual Data Mode: "local" (default empty []) vs "simulation" (in-memory only, never persisted)
  const [dataMode, setDataMode] = useState<MinutesDataMode>("local");
  const [simRecords, setSimRecords] = useState<MeetingMinuteRecord[]>(() =>
    createMinutesSimulationBundle()
  );

  // Preserved T03 filter / search / sort / view state (stays intact when inspector opens or closes!)
  const [statusFilter, setStatusFilter] = useState<MinutesStatusFilter>("all");
  const [scopeFilter, setScopeFilter] = useState<MinutesScopeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<MinutesSortBy>("date_desc");
  const [viewMode, setViewMode] = useState<MinutesViewMode>("table");

  // Selection state (null = inspector closed; opening/closing never resets search/filter)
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

  const activeRecords = dataMode === "local" ? store.minutes : simRecords;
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
    () => computeMinutesSummary(activeRecords),
    [activeRecords]
  );

  const visibleRecords = useMemo(
    () =>
      filterAndSortMinutes(
        activeRecords,
        statusFilter,
        scopeFilter,
        searchQuery,
        sortBy
      ),
    [activeRecords, statusFilter, scopeFilter, searchQuery, sortBy]
  );

  const selectedRecord = useMemo(
    () => activeRecords.find((r) => r.id === selectedId) ?? null,
    [activeRecords, selectedId]
  );

  const hasActiveFilters =
    statusFilter !== "all" ||
    scopeFilter !== "all" ||
    searchQuery.trim().length > 0;

  // Register status sections in AppShell sidebar/header
  useShellSections([
    {
      id: "all",
      label: `Semua Risalah (${summary.total})`,
      icon: FileText,
      active: statusFilter === "all",
      onSelect: () => setStatusFilter("all"),
    },
    {
      id: "follow_up",
      label: `Butuh Tindak Lanjut (${summary.followUp})`,
      active: statusFilter === "follow_up",
      onSelect: () => setStatusFilter("follow_up"),
    },
    {
      id: "pending_approval",
      label: `Menunggu Persetujuan (${summary.pendingApproval})`,
      active: statusFilter === "pending_approval",
      onSelect: () => setStatusFilter("pending_approval"),
    },
    {
      id: "approved",
      label: `Tuntas Disetujui (${summary.approved})`,
      icon: CheckCircle2,
      active: statusFilter === "approved",
      onSelect: () => setStatusFilter("approved"),
    },
  ]);

  const handleModeChange = (next: MinutesDataMode) => {
    setDataMode(next);
  };

  const handleResetSimulation = () => {
    const fresh = createMinutesSimulationBundle();
    setSimRecords(fresh);
    setSelectedIdSim(null);
    setStatusFilter("all");
    setScopeFilter("all");
    setSearchQuery("");
    setStatusNotice("Koleksi simulasi dikembalikan ke kondisi awal.");
  };

  const handleClearFilters = () => {
    setStatusFilter("all");
    setScopeFilter("all");
    setSearchQuery("");
  };

  // --- Mutations for Local (persisted) & Simulation (in-memory only) ---

  const handleCreate = (input: CreateMeetingMinuteInput) => {
    if (dataMode === "local") {
      const id = store.createMinute(input);
      setSelectedIdLocal(id);
      setStatusNotice("Risalah baru tersimpan di penyimpanan lokal browser.");
      return;
    }

    const now = new Date().toISOString();
    const id = `sim-mom-${Date.now()}`;
    const docNumber =
      input.docNumber?.trim() ||
      buildDocNumber(simRecords.length, input.meetingDate);

    const created: MeetingMinuteRecord = {
      id,
      docNumber,
      title: input.title,
      scope: input.scope,
      status: input.status,
      meetingDate: input.meetingDate,
      meetingTime: input.meetingTime,
      location: input.location,
      chairperson: input.chairperson,
      notetaker: input.notetaker,
      attendees: input.attendees,
      summary: input.summary,
      decisions: input.decisions,
      actionItems: input.actionItems.map((a, idx) => ({
        ...a,
        id: `sim-act-${Date.now()}-${idx}`,
      })),
      createdAt: now,
      updatedAt: now,
      approvedAt: input.status === "approved" ? now : undefined,
    };

    setSimRecords((prev) => [created, ...prev]);
    setSelectedIdSim(id);
    setStatusNotice(`Risalah simulasi ${docNumber} ditambahkan (tidak disimpan permanen).`);
  };

  const handleUpdateSelected = (updates: Partial<MeetingMinuteRecord>) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.updateMinute(selectedRecord.id, updates);
      return;
    }

    const now = new Date().toISOString();
    setSimRecords((prev) =>
      prev.map((r) => {
        if (r.id !== selectedRecord.id) return r;
        const nextStatus = updates.status ?? r.status;
        return {
          ...r,
          ...updates,
          approvedAt:
            nextStatus === "approved" ? r.approvedAt ?? now : undefined,
          updatedAt: now,
        };
      })
    );
  };

  const handleToggleAction = (actionId: string) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.toggleActionItem(selectedRecord.id, actionId);
      return;
    }

    const now = new Date().toISOString();
    setSimRecords((prev) =>
      prev.map((r) =>
        r.id === selectedRecord.id
          ? {
              ...r,
              updatedAt: now,
              actionItems: r.actionItems.map((a) =>
                a.id === actionId ? { ...a, done: !a.done } : a
              ),
            }
          : r
      )
    );
  };

  const handleAddAction = (item: Omit<MinutesActionItem, "id">) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.addActionItem(selectedRecord.id, item);
      return;
    }

    const now = new Date().toISOString();
    setSimRecords((prev) =>
      prev.map((r) =>
        r.id === selectedRecord.id
          ? {
              ...r,
              updatedAt: now,
              actionItems: [
                ...r.actionItems,
                { ...item, id: `sim-act-${Date.now()}` },
              ],
            }
          : r
      )
    );
  };

  const handleRemoveAction = (actionId: string) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.removeActionItem(selectedRecord.id, actionId);
      return;
    }

    const now = new Date().toISOString();
    setSimRecords((prev) =>
      prev.map((r) =>
        r.id === selectedRecord.id
          ? {
              ...r,
              updatedAt: now,
              actionItems: r.actionItems.filter((a) => a.id !== actionId),
            }
          : r
      )
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedRecord) return;
    const code = selectedRecord.docNumber;
    if (dataMode === "local") {
      store.deleteMinute(selectedRecord.id);
      setSelectedIdLocal(null);
    } else {
      setSimRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
      setSelectedIdSim(null);
    }
    setStatusNotice(`Risalah ${code} telah dihapus.`);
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
              title="Buat Risalah Baru"
              aria-label="Buat Risalah Baru"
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

      {/* T03 Header + Dual Mode + Real Metrics */}
      <header className="border-b border-border bg-card/50 px-4 sm:px-5 py-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Meeting Minutes
            </h1>
            <p className="text-xs text-muted-foreground">
              Register risalah rapat formal dengan penomoran dokumen, keputusan resmi, daftar hadir, dan tindak lanjut.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Local vs Ephemeral Simulation Toggle */}
            <div
              role="group"
              aria-label="Sumber data risalah rapat"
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
                <Database className="size-3.5" />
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
              Buat Risalah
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
              onClick={() => setStatusFilter("follow_up")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Butuh Tindak Lanjut:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  summary.followUp > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-foreground"
                }`}
              >
                {summary.followUp}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("approved")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Disetujui:{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {summary.approved}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <span>
              Action Items Terbuka:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {summary.openActionItems}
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

      {/* T03 Search / Filter / Sort Bar (Preserved when inspector opens or closes) */}
      <div className="border-b border-border bg-card px-4 sm:px-5 py-2.5 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor MOM, topik, pemimpin, keputusan, atau action item..."
            aria-label="Cari risalah rapat"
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
            setStatusFilter(e.target.value as MinutesStatusFilter)
          }
          aria-label="Filter status risalah"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Status</option>
          {(Object.keys(MINUTES_STATUS_META) as MinutesStatus[]).map((st) => (
            <option key={st} value={st}>
              {MINUTES_STATUS_META[st].label}
            </option>
          ))}
        </select>

        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value as MinutesScopeFilter)}
          aria-label="Filter lingkup rapat"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Lingkup</option>
          {(Object.keys(MINUTES_SCOPE_META) as MinutesScope[]).map((sc) => (
            <option key={sc} value={sc}>
              {MINUTES_SCOPE_META[sc].shortLabel}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as MinutesSortBy)}
          aria-label="Urutkan risalah"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="date_desc">Tanggal Terbaru</option>
          <option value="date_asc">Tanggal Terlama</option>
          <option value="doc_number">Nomor Dokumen</option>
          <option value="open_actions_desc">Tindak Lanjut Terbanyak</option>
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
          <MeetingMinutesCollection
            items={visibleRecords}
            totalCount={activeRecords.length}
            dataMode={dataMode}
            viewMode={viewMode}
            selectedId={selectedRecord?.id ?? null}
            hasActiveFilters={hasActiveFilters}
            onSelect={setSelectedId}
            onClearFilters={handleClearFilters}
            onOpenCreate={() => setIsCreateOpen(true)}
            onSwitchToSimulation={() => handleModeChange("simulation")}
          />
        </div>

        {/* Optional Side Inspector (Docked lg+, Full-screen Sheet <lg) */}
        {selectedRecord && (
          <MeetingMinutesInspector
            record={selectedRecord}
            defaultOwnerName={currentUserName}
            onClose={() => setSelectedId(null)}
            onUpdate={handleUpdateSelected}
            onToggleAction={handleToggleAction}
            onAddAction={handleAddAction}
            onRemoveAction={handleRemoveAction}
            onDelete={handleDeleteSelected}
          />
        )}
      </div>

      {/* Create Minutes Modal */}
      <CreateMinutesModal
        isOpen={isCreateOpen}
        existingCount={activeRecords.length}
        defaultUserName={currentUserName}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}
