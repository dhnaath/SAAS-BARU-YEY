import React, { useCallback, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Database,
  Download,
  Eye,
  FilterX,
  Plus,
  RotateCcw,
  Search,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useInnovationsHubStore } from "./store";
import {
  ImpactLevel,
  InnovationCategory,
  InnovationDataMode,
  InnovationHorizon,
  InnovationRecord,
  InnovationSortBy,
  InnovationStage,
} from "./types";
import {
  IMPACT_LEVELS,
  INNOVATION_CATEGORIES,
  INNOVATION_HORIZONS,
  NEXT_STAGE_MAP,
  RELATED_WORKSPACE_MODULES,
  createInnovationsSimulationBundle,
  generateNextCode,
  sortInnovations,
} from "./innovationsHubUtils";
import { InnovationsTablePane } from "./components/InnovationsTablePane";
import { InnovationInspectorPane } from "./components/InnovationInspectorPane";
import { CreateInnovationModal } from "./components/CreateInnovationModal";

type HubSection = "active" | InnovationStage | "related";

export const InnovationsHubApp: React.FC = () => {
  const localInnovations = useInnovationsHubStore((s) => s.innovations);
  const upsertLocal = useInnovationsHubStore((s) => s.upsertInnovation);
  const deleteLocal = useInnovationsHubStore((s) => s.deleteInnovation);
  const replaceLocal = useInnovationsHubStore((s) => s.replaceInnovations);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<InnovationDataMode>("local");
  const [simulationRecords, setSimulationRecords] = useState<
    InnovationRecord[]
  >(() => createInnovationsSimulationBundle());

  // T03 query & selection state (preserved when closing Inspector)
  const [activeSection, setActiveSection] = useState<HubSection>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    InnovationCategory | "all"
  >("all");
  const [horizonFilter, setHorizonFilter] = useState<InnovationHorizon | "all">(
    "all"
  );
  const [impactFilter, setImpactFilter] = useState<ImpactLevel | "all">("all");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [sortBy, setSortBy] = useState<InnovationSortBy>("updated_desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const records = dataMode === "local" ? localInnovations : simulationRecords;

  const upsertRecord = useCallback(
    (record: InnovationRecord) => {
      if (dataMode === "local") {
        upsertLocal(record);
      } else {
        setSimulationRecords((prev) => {
          const exists = prev.some((item) => item.id === record.id);
          return exists
            ? prev.map((item) => (item.id === record.id ? record : item))
            : [record, ...prev];
        });
      }
    },
    [dataMode, upsertLocal]
  );

  const deleteRecord = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocal(id);
      } else {
        setSimulationRecords((prev) => prev.filter((item) => item.id !== id));
      }
      setSelectedId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocal]
  );

  const updateMultiple = useCallback(
    (updater: (list: InnovationRecord[]) => InnovationRecord[]) => {
      if (dataMode === "local") {
        replaceLocal(updater(localInnovations));
      } else {
        setSimulationRecords((prev) => updater(prev));
      }
    },
    [dataMode, localInnovations, replaceLocal]
  );

  const stageCounts = useMemo(() => {
    const counts = {
      active: 0,
      Eksplorasi: 0,
      Prototipe: 0,
      "Uji Coba": 0,
      Diterapkan: 0,
      Arsip: 0,
    };
    for (const r of records) {
      counts[r.stage] += 1;
      if (r.stage !== "Arsip") {
        counts.active += 1;
      }
    }
    return counts;
  }, [records]);

  const summaryStats = useMemo(() => {
    const activeBuilding = stageCounts.Prototipe + stageCounts["Uji Coba"];
    const validatedExperiments = records.reduce(
      (sum, r) =>
        sum + r.experiments.filter((e) => e.verdict === "Tervalidasi").length,
      0
    );
    return {
      total: records.length,
      activeBuilding,
      adopted: stageCounts.Diterapkan,
      validatedExperiments,
    };
  }, [records, stageCounts]);

  const filteredRecords = useMemo(() => {
    if (activeSection === "related") return [];
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((r) => {
      if (activeSection === "active") {
        if (r.stage === "Arsip") return false;
      } else if (r.stage !== activeSection) {
        return false;
      }

      if (categoryFilter !== "all" && r.category !== categoryFilter) {
        return false;
      }
      if (horizonFilter !== "all" && r.horizon !== horizonFilter) {
        return false;
      }
      if (impactFilter !== "all" && r.impact !== impactFilter) {
        return false;
      }
      if (onlyStarred && !r.isStarred) return false;

      if (q) {
        const haystack = [
          r.code,
          r.title,
          r.category,
          r.horizon,
          r.owner,
          r.problemStatement,
          r.hypothesis,
          r.successMetric,
          ...r.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortInnovations(list, sortBy);
  }, [
    records,
    activeSection,
    categoryFilter,
    horizonFilter,
    impactFilter,
    onlyStarred,
    searchQuery,
    sortBy,
  ]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? null,
    [records, selectedId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    horizonFilter !== "all" ||
    impactFilter !== "all" ||
    onlyStarred ||
    (activeSection !== "active" && activeSection !== "related");

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setCategoryFilter("all");
    setHorizonFilter("all");
    setImpactFilter("all");
    setOnlyStarred(false);
    setActiveSection("active");
  }, []);

  const handleSwitchMode = useCallback((nextMode: InnovationDataMode) => {
    setDataMode(nextMode);
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationRecords(createInnovationsSimulationBundle());
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (items: InnovationRecord[]) => {
      if (items.length === 0) return;
      const blob = new Blob([JSON.stringify(items, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `innovations-hub-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [dataMode]
  );

  const handleToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleCheckAll = useCallback(() => {
    const visibleIds = filteredRecords.map((r) => r.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredRecords, checkedIds]);

  const handleBulkAdvanceStage = useCallback(() => {
    const now = new Date().toISOString();
    updateMultiple((list) =>
      list.map((r) =>
        checkedIds.includes(r.id)
          ? { ...r, stage: NEXT_STAGE_MAP[r.stage], updatedAt: now }
          : r
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultiple]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultiple((list) =>
      list.map((r) =>
        checkedIds.includes(r.id)
          ? { ...r, stage: "Arsip", updatedAt: now }
          : r
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultiple]);

  const handleToggleStar = useCallback(
    (id: string) => {
      const target = records.find((r) => r.id === id);
      if (!target) return;
      upsertRecord({
        ...target,
        isStarred: !target.isStarred,
        updatedAt: new Date().toISOString(),
      });
    },
    [records, upsertRecord]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "active",
        label: `Semua Aktif (${stageCounts.active})`,
        active: activeSection === "active",
        onSelect: () => setActiveSection("active"),
      },
      {
        id: "Eksplorasi",
        label: `Eksplorasi (${stageCounts.Eksplorasi})`,
        active: activeSection === "Eksplorasi",
        onSelect: () => setActiveSection("Eksplorasi"),
      },
      {
        id: "Prototipe",
        label: `Prototipe (${stageCounts.Prototipe})`,
        active: activeSection === "Prototipe",
        onSelect: () => setActiveSection("Prototipe"),
      },
      {
        id: "Uji Coba",
        label: `Uji Coba (${stageCounts["Uji Coba"]})`,
        active: activeSection === "Uji Coba",
        onSelect: () => setActiveSection("Uji Coba"),
      },
      {
        id: "Diterapkan",
        label: `Diterapkan (${stageCounts.Diterapkan})`,
        active: activeSection === "Diterapkan",
        onSelect: () => setActiveSection("Diterapkan"),
      },
      {
        id: "Arsip",
        label: `Arsip (${stageCounts.Arsip})`,
        active: activeSection === "Arsip",
        onSelect: () => setActiveSection("Arsip"),
      },
      {
        id: "related",
        label: "Modul Terkait",
        active: activeSection === "related",
        onSelect: () => setActiveSection("related"),
      },
    ],
    [activeSection, stageCounts]
  );

  useShellSections(shellSections);

  const nextCode = useMemo(() => generateNextCode(records), [records]);

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4 space-y-5">
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto inline-flex items-center gap-1 h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-full text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Inovasi Baru</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(records)}
            disabled={records.length === 0}
            title="Ekspor JSON"
            aria-label="Ekspor JSON"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
          >
            <Download size={18} className="shrink-0" />
          </button>
        </div>
      </ShellHeader>

      {/* Top Mode & Honest Storage Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              {dataMode === "local" ? "Data Lokal" : "Pratinjau Simulasi"}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Data contoh sementara di memori untuk peninjauan visual; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => handleSwitchMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "local"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Lokal</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "simulation"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>

          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Real-Data Summary Strip (Computed strictly from active records) */}
      {activeSection !== "related" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Total Inisiatif
            </div>
            <div className="mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
              {summaryStats.total}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Prototipe & Uji Coba
            </div>
            <div className="mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
              {summaryStats.activeBuilding}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Sudah Diterapkan
            </div>
            <div className="mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
              {summaryStats.adopted}
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Uji Coba Tervalidasi
            </div>
            <div className="mt-1 text-xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
              {summaryStats.validatedExperiments}
            </div>
          </div>
        </div>
      )}

      {/* Section View: Related Workspace Modules OR T03 Master-Detail */}
      {activeSection === "related" ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Modul Pendukung Eksekusi & Tata Kelola
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Akses cepat ke modul pencatatan terkait saat inisiatif beralih dari eksperimen menuju implementasi penuh.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {RELATED_WORKSPACE_MODULES.map((mod) => (
              <Link
                key={mod.id}
                to={mod.to as any}
                className="group p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors shrink-0 mt-0.5" />
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* T03 Search / Filter / Sort Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, judul, hipotesis, penanggung jawab, atau tag..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter kategori"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as InnovationCategory | "all"
                  )
                }
                className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200"
              >
                <option value="all">Semua Kategori</option>
                {INNOVATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter horizon"
                value={horizonFilter}
                onChange={(e) =>
                  setHorizonFilter(e.target.value as InnovationHorizon | "all")
                }
                className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200"
              >
                <option value="all">Semua Horizon</option>
                {INNOVATION_HORIZONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter dampak"
                value={impactFilter}
                onChange={(e) =>
                  setImpactFilter(e.target.value as ImpactLevel | "all")
                }
                className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200"
              >
                <option value="all">Semua Dampak</option>
                {IMPACT_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    Dampak {lv}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyStarred((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  onlyStarred
                    ? "border-neutral-900 dark:border-white bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
                    : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900"
                )}
              >
                <Star
                  className="w-3.5 h-3.5"
                  fill={onlyStarred ? "currentColor" : "none"}
                />
                <span>Prioritas</span>
              </button>

              <select
                aria-label="Urutkan inisiatif"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as InnovationSortBy)}
                className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200"
              >
                <option value="updated_desc">Terbaru Diperbarui</option>
                <option value="target_asc">Target Terdekat</option>
                <option value="impact_desc">Dampak Tertinggi</option>
                <option value="title_asc">Judul A–Z</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FilterX className="w-3.5 h-3.5" />
                  <span>Hapus Filter</span>
                </button>
              )}
            </div>
          </div>

          {/* T03 Master-Detail Split Grid */}
          <div
            className={cn(
              "grid gap-5 items-start",
              selectedRecord
                ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px]"
                : "grid-cols-1"
            )}
          >
            <InnovationsTablePane
              records={filteredRecords}
              totalCountInMode={records.length}
              dataMode={dataMode}
              hasActiveFilters={hasActiveFilters}
              selectedId={selectedId}
              checkedIds={checkedIds}
              onSelect={(id) =>
                setSelectedId((prev) => (prev === id ? null : id))
              }
              onToggleCheck={handleToggleCheck}
              onToggleCheckAll={handleToggleCheckAll}
              onClearChecks={() => setCheckedIds([])}
              onToggleStar={handleToggleStar}
              onBulkAdvanceStage={handleBulkAdvanceStage}
              onBulkArchive={handleBulkArchive}
              onBulkExport={() =>
                handleExportJson(
                  records.filter((r) => checkedIds.includes(r.id))
                )
              }
              onOpenCreate={() => setShowCreateModal(true)}
              onSwitchToSimulation={() => handleSwitchMode("simulation")}
              onClearFilters={handleClearFilters}
            />

            {selectedRecord && (
              <div className="xl:sticky xl:top-4">
                <InnovationInspectorPane
                  record={selectedRecord}
                  onClose={() => setSelectedId(null)}
                  onUpdate={upsertRecord}
                  onDelete={deleteRecord}
                />
              </div>
            )}
          </div>
        </>
      )}

      {showCreateModal && (
        <CreateInnovationModal
          nextCode={nextCode}
          onClose={() => setShowCreateModal(false)}
          onCreate={(record) => {
            upsertRecord(record);
            setSelectedId(record.id);
            if (activeSection === "related" || activeSection === "Arsip") {
              setActiveSection("active");
            }
          }}
        />
      )}
    </div>
  );
};

export default InnovationsHubApp;
