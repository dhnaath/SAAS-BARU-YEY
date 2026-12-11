import React, { useCallback, useMemo, useState } from "react";
import {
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
import { useFilmLibraryStore } from "./store";
import {
  FilmDataMode,
  FilmGenre,
  FilmPlatform,
  FilmRecord,
  FilmSortBy,
  FilmStatus,
} from "./types";
import {
  FILM_GENRES,
  FILM_PLATFORMS,
  createFilmId,
  createFilmLibrarySimulationBundle,
  formatRuntime,
  sortFilms,
} from "./filmLibraryUtils";
import { FilmTablePane } from "./components/FilmTablePane";
import { FilmInspectorPane } from "./components/FilmInspectorPane";
import { CreateFilmModal } from "./components/CreateFilmModal";

type StatusSection = "active" | FilmStatus;

export const FilmLibraryApp: React.FC = () => {
  const localFilms = useFilmLibraryStore((s) => s.films);
  const upsertLocalFilm = useFilmLibraryStore((s) => s.upsertFilm);
  const deleteLocalFilm = useFilmLibraryStore((s) => s.deleteFilm);
  const replaceLocalFilms = useFilmLibraryStore((s) => s.replaceFilms);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<FilmDataMode>("local");
  const [simulationFilms, setSimulationFilms] = useState<FilmRecord[]>(() =>
    createFilmLibrarySimulationBundle()
  );

  // T03 collection query & selection state (preserved when closing Inspector)
  const [statusSection, setStatusSection] = useState<StatusSection>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState<FilmGenre | "all">("all");
  const [platformFilter, setPlatformFilter] = useState<FilmPlatform | "all">("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<FilmSortBy>("updated_desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const films = dataMode === "local" ? localFilms : simulationFilms;

  const upsertFilm = useCallback(
    (film: FilmRecord) => {
      if (dataMode === "local") {
        upsertLocalFilm(film);
      } else {
        setSimulationFilms((prev) => {
          const exists = prev.some((f) => f.id === film.id);
          return exists
            ? prev.map((f) => (f.id === film.id ? film : f))
            : [film, ...prev];
        });
      }
    },
    [dataMode, upsertLocalFilm]
  );

  const deleteFilm = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalFilm(id);
      } else {
        setSimulationFilms((prev) => prev.filter((f) => f.id !== id));
      }
      setSelectedId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocalFilm]
  );

  const updateMultipleFilms = useCallback(
    (updater: (list: FilmRecord[]) => FilmRecord[]) => {
      if (dataMode === "local") {
        replaceLocalFilms(updater(localFilms));
      } else {
        setSimulationFilms((prev) => updater(prev));
      }
    },
    [dataMode, localFilms, replaceLocalFilms]
  );

  // Counts calculated strictly from active records
  const statusCounts = useMemo(() => {
    const counts = {
      active: 0,
      Watchlist: 0,
      "Sedang Ditonton": 0,
      Selesai: 0,
      Arsip: 0,
    };
    for (const f of films) {
      counts[f.status] += 1;
      if (f.status !== "Arsip") {
        counts.active += 1;
      }
    }
    return counts;
  }, [films]);

  const summaryStats = useMemo(() => {
    const rated = films.filter((f) => f.rating !== null);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, f) => sum + (f.rating ?? 0), 0) / rated.length
        : null;
    const totalMinutes = films.reduce(
      (sum, f) => sum + (f.runtimeMinutes || 0),
      0
    );
    return {
      total: films.length,
      completed: statusCounts.Selesai,
      avgRating,
      totalMinutes,
    };
  }, [films, statusCounts.Selesai]);

  const filteredFilms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = films.filter((f) => {
      if (statusSection === "active") {
        if (f.status === "Arsip") return false;
      } else if (f.status !== statusSection) {
        return false;
      }

      if (genreFilter !== "all" && f.genre !== genreFilter) return false;
      if (platformFilter !== "all" && f.platform !== platformFilter) return false;
      if (onlyFavorites && !f.isFavorite) return false;

      if (q) {
        const haystack = [
          f.title,
          f.director,
          String(f.year),
          f.genre,
          f.format,
          f.platform,
          f.synopsis,
          f.takeaway,
          ...f.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortFilms(list, sortBy);
  }, [
    films,
    statusSection,
    genreFilter,
    platformFilter,
    onlyFavorites,
    searchQuery,
    sortBy,
  ]);

  const selectedFilm = useMemo(
    () => films.find((f) => f.id === selectedId) ?? null,
    [films, selectedId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    genreFilter !== "all" ||
    platformFilter !== "all" ||
    onlyFavorites ||
    statusSection !== "active";

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setGenreFilter("all");
    setPlatformFilter("all");
    setOnlyFavorites(false);
    setStatusSection("active");
  }, []);

  const handleSwitchMode = useCallback((nextMode: FilmDataMode) => {
    setDataMode(nextMode);
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationFilms(createFilmLibrarySimulationBundle());
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (records: FilmRecord[]) => {
      if (records.length === 0) return;
      const blob = new Blob([JSON.stringify(records, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `film-library-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [dataMode]
  );

  const handleToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleAllVisible = useCallback(() => {
    const visibleIds = filteredFilms.map((f) => f.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredFilms, checkedIds]);

  const handleBulkComplete = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleFilms((list) =>
      list.map((f) =>
        checkedIds.includes(f.id)
          ? {
              ...f,
              status: "Selesai",
              watchedAt: f.watchedAt || now.slice(0, 10),
              updatedAt: now,
            }
          : f
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleFilms]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleFilms((list) =>
      list.map((f) =>
        checkedIds.includes(f.id)
          ? { ...f, status: "Arsip", updatedAt: now }
          : f
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleFilms]);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const target = films.find((f) => f.id === id);
      if (!target) return;
      upsertFilm({
        ...target,
        isFavorite: !target.isFavorite,
        updatedAt: new Date().toISOString(),
      });
    },
    [films, upsertFilm]
  );

  const handleDuplicate = useCallback(
    (film: FilmRecord) => {
      const now = new Date().toISOString();
      const duplicated: FilmRecord = {
        ...film,
        id: createFilmId("film"),
        title: `${film.title} (Salinan)`,
        sceneNotes: film.sceneNotes.map((s) => ({
          ...s,
          id: createFilmId("scene"),
        })),
        createdAt: now,
        updatedAt: now,
      };
      upsertFilm(duplicated);
      setSelectedId(duplicated.id);
    },
    [upsertFilm]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "active",
        label: `Semua Aktif (${statusCounts.active})`,
        active: statusSection === "active",
        onSelect: () => setStatusSection("active"),
      },
      {
        id: "Watchlist",
        label: `Watchlist (${statusCounts.Watchlist})`,
        active: statusSection === "Watchlist",
        onSelect: () => setStatusSection("Watchlist"),
      },
      {
        id: "Sedang Ditonton",
        label: `Sedang Ditonton (${statusCounts["Sedang Ditonton"]})`,
        active: statusSection === "Sedang Ditonton",
        onSelect: () => setStatusSection("Sedang Ditonton"),
      },
      {
        id: "Selesai",
        label: `Selesai (${statusCounts.Selesai})`,
        active: statusSection === "Selesai",
        onSelect: () => setStatusSection("Selesai"),
      },
      {
        id: "Arsip",
        label: `Arsip (${statusCounts.Arsip})`,
        active: statusSection === "Arsip",
        onSelect: () => setStatusSection("Arsip"),
      },
    ],
    [statusCounts, statusSection]
  );

  useShellSections(shellSections);

  return (
    <>
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="inline-flex items-center gap-1 h-[46px] p-1 rounded-full liquid-glass-header-pill"
        >
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-full text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Judul</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(films)}
            disabled={films.length === 0}
            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-full text-xs font-medium text-foreground hover:bg-muted/70 disabled:opacity-40 transition-colors"
            title="Ekspor seluruh katalog aktif ke JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor JSON</span>
          </button>
        </div>
      </ShellHeader>

      <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
        {/* T03 Header + Data Mode Switch */}
        <header className="shrink-0 px-4 py-3 border-b border-border bg-card/50 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Film Library
              </h1>
              <span className="text-xs text-muted-foreground tabular-nums">
                {summaryStats.total} judul
                <span className="mx-1.5">·</span>
                {summaryStats.completed} selesai
                <span className="mx-1.5">·</span>
                Rata-rata{" "}
                {summaryStats.avgRating !== null
                  ? `${summaryStats.avgRating.toFixed(1)}/10`
                  : "—"}
                <span className="mx-1.5">·</span>
                {formatRuntime(summaryStats.totalMinutes)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi — data sementara di memori dan tidak disimpan ke browser."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Mode Data"
              className="inline-flex items-center p-0.5 rounded-md border border-border bg-background"
            >
              <button
                type="button"
                onClick={() => handleSwitchMode("local")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors",
                  dataMode === "local"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Database className="w-3.5 h-3.5" />
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("simulation")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors",
                  dataMode === "simulation"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Eye className="w-3.5 h-3.5" />
                Pratinjau Simulasi
              </button>
            </div>

            {dataMode === "simulation" && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Simulasi
              </button>
            )}
          </div>
        </header>

        {/* T03 Search / Filter / Sort Bar */}
        <div className="shrink-0 px-4 py-2.5 border-b border-border bg-background flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, sutradara, tahun, tag, atau catatan..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <select
            aria-label="Filter status"
            value={statusSection}
            onChange={(e) => setStatusSection(e.target.value as StatusSection)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="active">Semua Aktif ({statusCounts.active})</option>
            <option value="Watchlist">Watchlist ({statusCounts.Watchlist})</option>
            <option value="Sedang Ditonton">
              Sedang Ditonton ({statusCounts["Sedang Ditonton"]})
            </option>
            <option value="Selesai">Selesai ({statusCounts.Selesai})</option>
            <option value="Arsip">Arsip ({statusCounts.Arsip})</option>
          </select>

          <select
            aria-label="Filter genre"
            value={genreFilter}
            onChange={(e) =>
              setGenreFilter(e.target.value as FilmGenre | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Genre</option>
            {FILM_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter platform"
            value={platformFilter}
            onChange={(e) =>
              setPlatformFilter(e.target.value as FilmPlatform | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Platform</option>
            {FILM_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border transition-colors",
              onlyFavorites
                ? "border-foreground bg-foreground text-background font-medium"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            <Star className={cn("w-3.5 h-3.5", onlyFavorites && "fill-current")} />
            Favorit
          </button>

          <select
            aria-label="Urutkan katalog"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as FilmSortBy)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="updated_desc">Terbaru Diperbarui</option>
            <option value="title_asc">Judul A–Z</option>
            <option value="year_desc">Tahun Terbaru</option>
            <option value="rating_desc">Skor Tertinggi</option>
            <option value="runtime_asc">Durasi Terpendek</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <FilterX className="w-3.5 h-3.5" />
              Hapus Filter
            </button>
          )}
        </div>

        {/* T03 Master-Detail Split Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div
            className={cn(
              "flex-1 min-w-0 min-h-0 flex flex-col",
              selectedFilm ? "hidden lg:flex" : "flex"
            )}
          >
            <FilmTablePane
              films={filteredFilms}
              totalCollectionCount={films.length}
              selectedId={selectedId}
              checkedIds={checkedIds}
              hasActiveFilters={hasActiveFilters}
              dataMode={dataMode}
              onSelect={(id) => setSelectedId(id)}
              onToggleCheck={handleToggleCheck}
              onToggleAllVisible={handleToggleAllVisible}
              onClearChecks={() => setCheckedIds([])}
              onBulkComplete={handleBulkComplete}
              onBulkArchive={handleBulkArchive}
              onBulkExport={() =>
                handleExportJson(
                  films.filter((f) => checkedIds.includes(f.id))
                )
              }
              onToggleFavorite={handleToggleFavorite}
              onCreateNew={() => setShowCreateModal(true)}
              onOpenSimulation={() => handleSwitchMode("simulation")}
              onClearFilters={handleClearFilters}
            />
          </div>

          {selectedFilm && (
            <FilmInspectorPane
              film={selectedFilm}
              onClose={() => setSelectedId(null)}
              onUpdate={upsertFilm}
              onDuplicate={handleDuplicate}
              onDelete={deleteFilm}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreateFilmModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(created) => {
            upsertFilm(created);
            setSelectedId(created.id);
            setShowCreateModal(false);
          }}
        />
      )}
    </>
  );
};
