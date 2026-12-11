import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  Eye,
  LayoutList,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Table2,
  X,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";
import {
  CreateResolutionInput,
  buildResolutionNumber,
  useMeetingResolutionsStore,
} from "./store";
import {
  MeetingResolutionRecord,
  ResolutionDomain,
  ResolutionStatus,
} from "./types";
import {
  RESOLUTION_DOMAIN_META,
  RESOLUTION_STATUS_META,
  ResolutionDomainFilter,
  ResolutionSortBy,
  ResolutionStatusFilter,
  ResolutionViewMode,
  ResolutionsDataMode,
  computeResolutionsSummary,
  createResolutionsSimulationBundle,
  filterAndSortResolutions,
} from "./meetingResolutionsUtils";
import { MeetingResolutionsCollection } from "./components/MeetingResolutionsCollection";
import { MeetingResolutionInspector } from "./components/MeetingResolutionInspector";
import { CreateResolutionModal } from "./components/CreateResolutionModal";

export function MeetingResolutionsApp() {
  const store = useMeetingResolutionsStore();
  const currentUserName = getCurrentSession()?.name || "Notulis";

  // Dual Data Mode: "local" (default empty []) vs "simulation" (in-memory only, never persisted)
  const [dataMode, setDataMode] = useState<ResolutionsDataMode>("local");
  const [simRecords, setSimRecords] = useState<MeetingResolutionRecord[]>(() =>
    createResolutionsSimulationBundle()
  );

  // Preserved T03 filter / search / sort / view state
  const [statusFilter, setStatusFilter] =
    useState<ResolutionStatusFilter>("all");
  const [domainFilter, setDomainFilter] =
    useState<ResolutionDomainFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<ResolutionSortBy>("effective_desc");
  const [viewMode, setViewMode] = useState<ResolutionViewMode>("table");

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

  const activeRecords = dataMode === "local" ? store.resolutions : simRecords;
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
    () => computeResolutionsSummary(activeRecords),
    [activeRecords]
  );

  const visibleRecords = useMemo(
    () =>
      filterAndSortResolutions(
        activeRecords,
        statusFilter,
        domainFilter,
        searchQuery,
        sortBy
      ),
    [activeRecords, statusFilter, domainFilter, searchQuery, sortBy]
  );

  const selectedRecord = useMemo(
    () => activeRecords.find((r) => r.id === selectedId) ?? null,
    [activeRecords, selectedId]
  );

  const hasActiveFilters =
    statusFilter !== "all" ||
    domainFilter !== "all" ||
    searchQuery.trim().length > 0;

  useShellSections([
    {
      id: "all",
      label: `Semua Ketetapan (${summary.total})`,
      icon: Scale,
      active: statusFilter === "all",
      onSelect: () => setStatusFilter("all"),
    },
    {
      id: "active",
      label: `Aktif Berlaku (${summary.active})`,
      icon: CheckCircle2,
      active: statusFilter === "active",
      onSelect: () => setStatusFilter("active"),
    },
    {
      id: "under_review",
      label: `Dalam Evaluasi (${summary.underReview})`,
      active: statusFilter === "under_review",
      onSelect: () => setStatusFilter("under_review"),
    },
    {
      id: "completed",
      label: `Selesai (${summary.completed})`,
      active: statusFilter === "completed",
      onSelect: () => setStatusFilter("completed"),
    },
  ]);

  const handleResetSimulation = () => {
    setSimRecords(createResolutionsSimulationBundle());
    setSelectedIdSim(null);
    setStatusFilter("all");
    setDomainFilter("all");
    setSearchQuery("");
    setStatusNotice("Registri simulasi dikembalikan ke kondisi awal.");
  };

  const handleClearFilters = () => {
    setStatusFilter("all");
    setDomainFilter("all");
    setSearchQuery("");
  };

  const handleCreate = (input: CreateResolutionInput) => {
    if (dataMode === "local") {
      const id = store.createResolution(input, currentUserName);
      setSelectedIdLocal(id);
      setStatusNotice("Ketetapan baru tersimpan di penyimpanan lokal browser.");
      return;
    }

    const now = new Date().toISOString();
    const id = `sim-res-${Date.now()}`;
    const resolutionNumber =
      input.resolutionNumber?.trim() ||
      buildResolutionNumber(simRecords.length, input.effectiveDate);

    const created: MeetingResolutionRecord = {
      id,
      resolutionNumber,
      title: input.title,
      domain: input.domain,
      status: input.status,
      mechanism: input.mechanism,
      votes: input.mechanism === "majority_vote" ? input.votes : undefined,
      effectiveDate: input.effectiveDate,
      reviewDate: input.reviewDate,
      meetingRef: input.meetingRef,
      proposedBy: input.proposedBy,
      owner: input.owner,
      rationale: input.rationale,
      alternatives: input.alternatives,
      impactNotes: input.impactNotes,
      history: [
        {
          id: `sim-hist-${Date.now()}`,
          timestamp: now,
          actor: currentUserName,
          note: `Ketetapan ${resolutionNumber} dicatat dari ${input.meetingRef}.`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setSimRecords((prev) => [created, ...prev]);
    setSelectedIdSim(id);
    setStatusNotice(
      `Ketetapan simulasi ${resolutionNumber} ditambahkan (tidak disimpan permanen).`
    );
  };

  const handleUpdateSelected = (
    updates: Partial<MeetingResolutionRecord>,
    historyNote?: string
  ) => {
    if (!selectedRecord) return;
    if (dataMode === "local") {
      store.updateResolution(
        selectedRecord.id,
        updates,
        currentUserName,
        historyNote
      );
      return;
    }

    const now = new Date().toISOString();
    setSimRecords((prev) =>
      prev.map((r) => {
        if (r.id !== selectedRecord.id) return r;
        const nextHistory = historyNote
          ? [
              {
                id: `sim-hist-${Date.now()}`,
                timestamp: now,
                actor: currentUserName,
                note: historyNote,
              },
              ...r.history,
            ]
          : r.history;
        return {
          ...r,
          ...updates,
          updatedAt: now,
          history: nextHistory,
        };
      })
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedRecord) return;
    const code = selectedRecord.resolutionNumber;
    if (dataMode === "local") {
      store.deleteResolution(selectedRecord.id);
      setSelectedIdLocal(null);
    } else {
      setSimRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
      setSelectedIdSim(null);
    }
    setStatusNotice(`Ketetapan ${code} telah dihapus.`);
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
              title="Catat Ketetapan Baru"
              aria-label="Catat Ketetapan Baru"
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

      {/* T03 Header & Real Summary Metrics */}
      <header className="border-b border-border bg-card/50 px-4 sm:px-5 py-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Meeting Resolutions
            </h1>
            <p className="text-xs text-muted-foreground">
              Registri ketetapan konsensus resmi rapat beserta alasan keputusan, opsi alternatif, rekap voting, dan riwayat pelaksanaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Sumber data ketetapan rapat"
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
              Catat Ketetapan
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
              onClick={() => setStatusFilter("active")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Aktif Berlaku:{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {summary.active}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("under_review")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Dalam Evaluasi:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  summary.underReview > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-foreground"
                }`}
              >
                {summary.underReview}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("completed")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Selesai:{" "}
              <span className="font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                {summary.completed}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setStatusFilter("superseded")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Digantikan:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {summary.superseded}
              </span>
            </button>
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

      {/* T03 Search / Filter / Sort Bar (Preserved on inspector toggle) */}
      <div className="border-b border-border bg-card px-4 sm:px-5 py-2.5 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor RES, judul ketetapan, alasan, sumber rapat, atau pelaksana..."
            aria-label="Cari ketetapan rapat"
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
            setStatusFilter(e.target.value as ResolutionStatusFilter)
          }
          aria-label="Filter status ketetapan"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Status</option>
          {(Object.keys(RESOLUTION_STATUS_META) as ResolutionStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {RESOLUTION_STATUS_META[st].label}
              </option>
            )
          )}
        </select>

        <select
          value={domainFilter}
          onChange={(e) =>
            setDomainFilter(e.target.value as ResolutionDomainFilter)
          }
          aria-label="Filter bidang ketetapan"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Bidang</option>
          {(Object.keys(RESOLUTION_DOMAIN_META) as ResolutionDomain[]).map(
            (d) => (
              <option key={d} value={d}>
                {RESOLUTION_DOMAIN_META[d].shortLabel}
              </option>
            )
          )}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ResolutionSortBy)}
          aria-label="Urutkan ketetapan"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="effective_desc">Berlaku Terbaru</option>
          <option value="effective_asc">Berlaku Terlama</option>
          <option value="number_desc">Nomor Ketetapan</option>
          <option value="status">Prioritas Status</option>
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
          <MeetingResolutionsCollection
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
          <MeetingResolutionInspector
            record={selectedRecord}
            onClose={() => setSelectedId(null)}
            onUpdate={handleUpdateSelected}
            onDelete={handleDeleteSelected}
          />
        )}
      </div>

      {/* Create Resolution Modal */}
      <CreateResolutionModal
        isOpen={isCreateOpen}
        existingCount={activeRecords.length}
        defaultUserName={currentUserName}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}
