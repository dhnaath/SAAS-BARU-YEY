import React, { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  Columns3,
  Download,
  FilterX,
  List,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { useDatabaseStore } from "./store";
import {
  DatabaseData,
  DatabaseField,
  DatabaseRecord,
  DatabaseTable,
  FieldConfig,
  FieldType,
} from "./types";
import {
  DatabaseCollectionView,
  DatabaseDataMode,
  DatabaseSortState,
  computeTableStats,
  createDatabaseSimulationBundle,
  filterAndSortRecords,
  formatFieldPlainText,
  getRecordDisplayTitle,
} from "./databaseCollectionUtils";
import { DatabaseCollectionPane } from "./components/DatabaseCollectionPane";
import { DatabaseRecordInspector } from "./components/DatabaseRecordInspector";
import {
  CreateFieldModal,
  CreateRecordModal,
  CreateTableModal,
} from "./components/DatabaseModals";

export function DatabaseApp() {
  const localStore = useDatabaseStore();

  // Dual data mode: default "local" (empty initial records per AGENTS.md)
  // "simulation" stays strictly in memory and never touches localStorage
  const [dataMode, setDataMode] = useState<DatabaseDataMode>("local");
  const [simData, setSimData] = useState<DatabaseData>(() =>
    createDatabaseSimulationBundle()
  );

  // Page-level T03 controls (preserved when inspector opens/closes)
  const [activeTableId, setActiveTableId] = useState<string>(
    localStore.tables[0]?.id || "tbl-vendor"
  );
  const [collectionView, setCollectionView] =
    useState<DatabaseCollectionView>("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectFilterValue, setSelectFilterValue] = useState<string>("all");
  const [sortState, setSortState] = useState<DatabaseSortState>({
    fieldId: "__updatedAt",
    direction: "desc",
  });

  // Selection & optional inspector
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Modals & inline feedback
  const [isCreateRecordOpen, setIsCreateRecordOpen] = useState(false);
  const [isCreateTableOpen, setIsCreateTableOpen] = useState(false);
  const [isCreateFieldOpen, setIsCreateFieldOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Active data source
  const activeData: DatabaseData =
    dataMode === "simulation" ? simData : localStore.data;

  const currentTable: DatabaseTable | undefined = useMemo(
    () =>
      activeData.tables.find((t) => t.id === activeTableId) ||
      activeData.tables[0],
    [activeData.tables, activeTableId]
  );

  const currentFields = useMemo(
    () =>
      currentTable
        ? activeData.fields
            .filter((f) => f.tableId === currentTable.id)
            .sort((a, b) => a.order - b.order)
        : [],
    [activeData.fields, currentTable]
  );

  const tableRecords = useMemo(
    () =>
      currentTable
        ? activeData.records.filter((r) => r.tableId === currentTable.id)
        : [],
    [activeData.records, currentTable]
  );

  // Pick the most useful select field on the active table for quick filtering (prefer status-like field)
  const filterableSelectField = useMemo(() => {
    const selectFields = currentFields.filter(
      (f) => f.type === "select" && (f.config?.options?.length || 0) > 0
    );
    if (selectFields.length === 0) return null;
    return (
      selectFields.find((f) =>
        /status|kondisi|tahap|kategori/i.test(f.name)
      ) || selectFields[0]
    );
  }, [currentFields]);

  const filteredRecords = useMemo(
    () =>
      filterAndSortRecords(
        tableRecords,
        currentFields,
        activeData,
        searchQuery,
        filterableSelectField?.id || null,
        selectFilterValue,
        sortState
      ),
    [
      tableRecords,
      currentFields,
      activeData,
      searchQuery,
      filterableSelectField,
      selectFilterValue,
      sortState,
    ]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" || selectFilterValue !== "all";

  const stats = useMemo(
    () => computeTableStats(tableRecords, currentFields),
    [tableRecords, currentFields]
  );

  const activeRecord = useMemo(() => {
    if (!activeRecordId) return null;
    return tableRecords.find((r) => r.id === activeRecordId) || null;
  }, [tableRecords, activeRecordId]);

  const handleSelectTable = (tableId: string) => {
    setActiveTableId(tableId);
    setActiveRecordId(null);
    setSelectedRecordIds([]);
    setConfirmBulkDelete(false);
    setSelectFilterValue("all");
    setSortState({ fieldId: "__updatedAt", direction: "desc" });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectFilterValue("all");
  };

  const handleSwitchMode = (nextMode: DatabaseDataMode) => {
    setDataMode(nextMode);
    setSelectedRecordIds([]);
    setConfirmBulkDelete(false);
    setSelectFilterValue("all");
    const targetData = nextMode === "simulation" ? simData : localStore.data;
    const nextTableId =
      targetData.tables.find((t) => t.id === activeTableId)?.id ||
      targetData.tables[0]?.id ||
      "";
    setActiveTableId(nextTableId);
    if (nextMode === "simulation") {
      const firstRec = targetData.records.find((r) => r.tableId === nextTableId);
      setActiveRecordId(firstRec?.id ?? null);
    } else {
      setActiveRecordId(null);
    }
  };

  const handleResetSimulation = () => {
    const fresh = createDatabaseSimulationBundle();
    setSimData(fresh);
    setActiveTableId(fresh.tables[0].id);
    setActiveRecordId(
      fresh.records.find((r) => r.tableId === fresh.tables[0].id)?.id ?? null
    );
    setSelectedRecordIds([]);
    setConfirmBulkDelete(false);
    handleResetFilters();
    showFeedback("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  };

  // Unified CRUD handlers (local persisted vs ephemeral simulation)
  const handleCreateRecord = (values: Record<string, unknown>) => {
    if (!currentTable) return;
    if (dataMode === "simulation") {
      const now = new Date().toISOString();
      const created: DatabaseRecord = {
        id: `sim-rec-${Date.now()}`,
        tableId: currentTable.id,
        values,
        createdAt: now,
        updatedAt: now,
      };
      setSimData((prev) => ({
        ...prev,
        records: [created, ...prev.records],
      }));
      setActiveRecordId(created.id);
      showFeedback(
        `Record "${getRecordDisplayTitle(created, currentTable)}" ditambahkan ke simulasi.`
      );
      return;
    }

    const created = localStore.addRecord(currentTable.id, values);
    setActiveRecordId(created.id);
    showFeedback(
      `Record "${getRecordDisplayTitle(created, currentTable)}" tersimpan secara lokal.`
    );
  };

  const handleUpdateRecordValue = (
    recordId: string,
    fieldId: string,
    value: unknown
  ) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        records: prev.records.map((r) =>
          r.id === recordId
            ? {
                ...r,
                values: { ...r.values, [fieldId]: value },
                updatedAt: new Date().toISOString(),
              }
            : r
        ),
      }));
      return;
    }
    localStore.updateRecordValue(recordId, fieldId, value);
  };

  const handleDuplicateRecord = (rec: DatabaseRecord) => {
    if (!currentTable) return;
    const baseTitle = getRecordDisplayTitle(rec, currentTable);
    const clonedValues = {
      ...rec.values,
      [currentTable.primaryFieldId]: `${baseTitle} (Salinan)`,
    };
    handleCreateRecord(clonedValues);
  };

  const handleDeleteRecord = (recordId: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        records: prev.records.filter((r) => r.id !== recordId),
      }));
    } else {
      localStore.deleteRecord(recordId);
    }
    setSelectedRecordIds((prev) => prev.filter((id) => id !== recordId));
    if (activeRecordId === recordId) {
      setActiveRecordId(null);
    }
    showFeedback("Record berhasil dihapus.");
  };

  const handleCreateTable = (
    name: string,
    primaryFieldName: string,
    description: string
  ) => {
    if (dataMode === "simulation") {
      const tableId = `sim-tbl-${Date.now()}`;
      const primaryFieldId = `sim-fld-p-${Date.now()}`;
      const now = new Date().toISOString();
      const newTable: DatabaseTable = {
        id: tableId,
        name,
        description,
        primaryFieldId,
        createdAt: now,
      };
      const primaryField: DatabaseField = {
        id: primaryFieldId,
        tableId,
        name: primaryFieldName,
        type: "text",
        isRequired: true,
        order: 1,
      };
      setSimData((prev) => ({
        ...prev,
        tables: [...prev.tables, newTable],
        fields: [...prev.fields, primaryField],
      }));
      handleSelectTable(tableId);
      showFeedback(`Tabel "${name}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    const created = localStore.addTable({ name, description }, primaryFieldName);
    handleSelectTable(created.id);
    showFeedback(`Tabel "${name}" tersimpan secara lokal.`);
  };

  const handleCreateField = (
    name: string,
    type: FieldType,
    optionsRaw: string,
    relatedTableId?: string
  ) => {
    if (!currentTable) return;
    const config: FieldConfig = {};
    if (type === "select" || type === "multi_select") {
      const colors = ["blue", "green", "amber", "purple", "red"];
      config.options = optionsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label, idx) => ({
          id: `opt-${Date.now()}-${idx}`,
          label,
          color: colors[idx % colors.length],
        }));
    } else if (type === "relation") {
      config.relatedTableId = relatedTableId || activeData.tables[0]?.id;
    } else if (type === "currency") {
      config.currencySymbol = "Rp";
    }

    if (dataMode === "simulation") {
      const newField: DatabaseField = {
        id: `sim-fld-${Date.now()}`,
        tableId: currentTable.id,
        name,
        type,
        config,
        order: currentFields.length + 1,
      };
      setSimData((prev) => ({
        ...prev,
        fields: [...prev.fields, newField],
      }));
      showFeedback(`Kolom "${name}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    localStore.addField({
      tableId: currentTable.id,
      name,
      type,
      config,
    });
    showFeedback(`Kolom "${name}" ditambahkan ke tabel ${currentTable.name}.`);
  };

  // Multi-select & bulk actions
  const handleToggleSelect = (id: string) => {
    setSelectedRecordIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const visibleIds = filteredRecords.map((r) => r.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedRecordIds.includes(id));
    if (allSelected) {
      setSelectedRecordIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedRecordIds(Array.from(new Set([...selectedRecordIds, ...visibleIds])));
    }
  };

  const handleBulkDeleteConfirmed = () => {
    if (selectedRecordIds.length === 0) return;
    const count = selectedRecordIds.length;
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        records: prev.records.filter((r) => !selectedRecordIds.includes(r.id)),
      }));
    } else {
      selectedRecordIds.forEach((id) => localStore.deleteRecord(id));
    }
    if (activeRecordId && selectedRecordIds.includes(activeRecordId)) {
      setActiveRecordId(null);
    }
    setSelectedRecordIds([]);
    setConfirmBulkDelete(false);
    showFeedback(`${count} record berhasil dihapus.`);
  };

  // CSV Export (all visible or selected records)
  const handleExportCSV = (onlySelected = false) => {
    if (!currentTable) return;
    const targetRecords = onlySelected
      ? filteredRecords.filter((r) => selectedRecordIds.includes(r.id))
      : filteredRecords;
    if (targetRecords.length === 0) {
      showFeedback("Tidak ada record untuk diekspor ke CSV.");
      return;
    }

    const header = currentFields
      .map((f) => `"${f.name.replace(/"/g, '""')}"`)
      .join(",");
    const rows = targetRecords.map((rec) =>
      currentFields
        .map((f) => {
          const text = formatFieldPlainText(rec, f, activeData);
          return `"${(text === "—" ? "" : text).replace(/"/g, '""')}"`;
        })
        .join(",")
    );

    const blob = new Blob(["\uFEFF" + [header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${currentTable.name.replace(/\s+/g, "_")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback(`${targetRecords.length} record diekspor ke CSV.`);
  };

  const handleSortSelectChange = (encoded: string) => {
    const [fieldId, dir] = encoded.split("::");
    setSortState({
      fieldId,
      direction: dir === "asc" ? "asc" : "desc",
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Minimal ShellHeader controls — view switcher + quick add */}
      <ShellHeader>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-full border border-border/70 bg-muted/60 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCollectionView("table")}
              aria-label="Tampilan Tabel"
              title="Tampilan Tabel"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                collectionView === "table"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Table2 className="size-3.5" />
              <span className="hidden sm:inline">Tabel</span>
            </button>
            <button
              type="button"
              onClick={() => setCollectionView("list")}
              aria-label="Tampilan Daftar"
              title="Tampilan Daftar"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                collectionView === "list"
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
            onClick={() => setIsCreateRecordOpen(true)}
            aria-label="Tambah Record Baru"
            title="Tambah Record Baru"
            className="inline-flex size-7 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </ShellHeader>

      {/* Main Feature Page Container */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 pt-3 pb-14 sm:px-6">
        {/* 1. Header (Anatomi T03: Header) */}
        <header className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Database Manager
              </h1>
              <span className="text-xs text-muted-foreground">
                {currentTable?.description ||
                  "Koleksi tabel terstruktur dengan rincian record terpadu"}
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
                Tabel{" "}
                <strong className="font-semibold text-foreground">
                  {activeData.tables.length}
                </strong>
              </span>
              <span>
                Record{" "}
                <strong className="font-semibold text-foreground">
                  {stats.totalRecords}
                </strong>
              </span>
              <span>
                Kolom{" "}
                <strong className="font-semibold text-foreground">
                  {stats.totalFields}
                </strong>
              </span>
              <span>
                Kelengkapan{" "}
                <strong className="font-semibold text-foreground">
                  {stats.fillRate}%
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
              onClick={() => handleExportCSV(false)}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateRecordOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Tambah Record</span>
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

        {/* 2. Collection Table Selector + Search / Filter / Sort Toolbar (Anatomi T03) */}
        <section
          aria-label="Pemilih tabel, pencarian, filter, dan pengurutan"
          className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3"
        >
          {/* Table Tabs Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeData.tables.map((tbl) => {
                const isActive = tbl.id === currentTable?.id;
                const count = activeData.records.filter(
                  (r) => r.tableId === tbl.id
                ).length;
                return (
                  <button
                    key={tbl.id}
                    type="button"
                    onClick={() => handleSelectTable(tbl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <span>{tbl.name}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? "opacity-75" : "text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setIsCreateTableOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:border-foreground/50 hover:text-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tabel Baru</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsCreateFieldOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Columns3 className="size-3.5" />
              <span>Tambah Kolom</span>
            </button>
          </div>

          {/* Search / Filter / Sort Row */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Cari record di ${currentTable?.name || "tabel"}...`}
                aria-label="Cari record"
                className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {filterableSelectField && (
                <select
                  aria-label={`Filter ${filterableSelectField.name}`}
                  value={selectFilterValue}
                  onChange={(e) => setSelectFilterValue(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                >
                  <option value="all">
                    Semua {filterableSelectField.name}
                  </option>
                  {(filterableSelectField.config?.options || []).map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="__empty">Belum Diisi</option>
                </select>
              )}

              <select
                aria-label="Urutkan record"
                value={`${sortState.fieldId}::${sortState.direction}`}
                onChange={(e) => handleSortSelectChange(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                <option value="__updatedAt::desc">Urut: Terbaru Diubah</option>
                {currentTable && (
                  <>
                    <option value={`${currentTable.primaryFieldId}::asc`}>
                      Urut: Nama A–Z
                    </option>
                    <option value={`${currentTable.primaryFieldId}::desc`}>
                      Urut: Nama Z–A
                    </option>
                  </>
                )}
                {currentFields
                  .filter(
                    (f) =>
                      f.id !== currentTable?.primaryFieldId &&
                      (f.type === "currency" ||
                        f.type === "number" ||
                        f.type === "date")
                  )
                  .map((f) => (
                    <React.Fragment key={f.id}>
                      <option value={`${f.id}::desc`}>
                        Urut: {f.name} (Tertinggi / Terbaru)
                      </option>
                      <option value={`${f.id}::asc`}>
                        Urut: {f.name} (Terendah / Terlama)
                      </option>
                    </React.Fragment>
                  ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  <FilterX className="size-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Bulk Selection Bar (Anatomi T03: seleksi) */}
        {selectedRecordIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-medium text-foreground tabular-nums">
              <span>{selectedRecordIds.length} record dipilih</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedRecordIds([]);
                  setConfirmBulkDelete(false);
                }}
                className="text-muted-foreground underline hover:text-foreground cursor-pointer"
              >
                Batal pilih
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportCSV(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Export Terpilih</span>
              </button>

              {confirmBulkDelete ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5">
                  <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    Hapus {selectedRecordIds.length} record?
                  </span>
                  <button
                    type="button"
                    onClick={handleBulkDeleteConfirmed}
                    className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-background px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. Master-Detail Workspace (Anatomi T03: tabel/list + inspector opsional) */}
        {currentTable && (
          <div className="flex flex-1 items-start gap-4 min-h-0">
            <div className="min-w-0 flex-1">
              <DatabaseCollectionPane
                table={currentTable}
                fields={currentFields}
                records={filteredRecords}
                totalUnfilteredCount={tableRecords.length}
                allData={activeData}
                viewMode={collectionView}
                dataMode={dataMode}
                activeRecordId={activeRecordId}
                selectedIds={selectedRecordIds}
                hasActiveFilters={hasActiveFilters}
                onSelectRecord={(id) => setActiveRecordId(id)}
                onToggleSelect={handleToggleSelect}
                onToggleSelectAll={handleToggleSelectAll}
                onResetFilters={handleResetFilters}
                onOpenCreateRecord={() => setIsCreateRecordOpen(true)}
                onOpenCreateField={() => setIsCreateFieldOpen(true)}
                onSwitchToSimulation={() => handleSwitchMode("simulation")}
              />
            </div>

            {activeRecord && (
              <DatabaseRecordInspector
                record={activeRecord}
                table={currentTable}
                fields={currentFields}
                allData={activeData}
                onClose={() => setActiveRecordId(null)}
                onUpdateValue={handleUpdateRecordValue}
                onDuplicateRecord={handleDuplicateRecord}
                onDeleteRecord={handleDeleteRecord}
              />
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {currentTable && (
        <>
          <CreateRecordModal
            isOpen={isCreateRecordOpen}
            table={currentTable}
            fields={currentFields}
            onClose={() => setIsCreateRecordOpen(false)}
            onCreate={handleCreateRecord}
          />
          <CreateFieldModal
            isOpen={isCreateFieldOpen}
            tableName={currentTable.name}
            tables={activeData.tables}
            onClose={() => setIsCreateFieldOpen(false)}
            onCreate={handleCreateField}
          />
        </>
      )}

      <CreateTableModal
        isOpen={isCreateTableOpen}
        onClose={() => setIsCreateTableOpen(false)}
        onCreate={handleCreateTable}
      />
    </div>
  );
}
