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
import { useInteractiveGamesStore } from "./store";
import {
  GameCategory,
  GameDataMode,
  GamePlatform,
  GameRecord,
  GameSortBy,
  GameStatus,
} from "./types";
import {
  GAME_CATEGORIES,
  GAME_PLATFORMS,
  createGameId,
  createGamesSimulationBundle,
  formatGameHours,
  sortGames,
} from "./gamesLibraryUtils";
import { GamesTablePane } from "./components/GamesTablePane";
import { GameInspectorPane } from "./components/GameInspectorPane";
import { CreateGameModal } from "./components/CreateGameModal";
import { DecisionSimulatorPane } from "./components/DecisionSimulatorPane";

type WorkspaceSection = "active" | GameStatus | "simulator";

export const InteractiveGamesApp: React.FC = () => {
  const localGames = useInteractiveGamesStore((s) => s.games);
  const upsertLocalGame = useInteractiveGamesStore((s) => s.upsertGame);
  const deleteLocalGame = useInteractiveGamesStore((s) => s.deleteGame);
  const replaceLocalGames = useInteractiveGamesStore((s) => s.replaceGames);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<GameDataMode>("local");
  const [simulationGames, setSimulationGames] = useState<GameRecord[]>(() =>
    createGamesSimulationBundle()
  );

  // T03 query & selection state (preserved when closing Inspector)
  const [activeSection, setActiveSection] = useState<WorkspaceSection>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<GameCategory | "all">(
    "all"
  );
  const [platformFilter, setPlatformFilter] = useState<GamePlatform | "all">(
    "all"
  );
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<GameSortBy>("updated_desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const games = dataMode === "local" ? localGames : simulationGames;

  const upsertGame = useCallback(
    (game: GameRecord) => {
      if (dataMode === "local") {
        upsertLocalGame(game);
      } else {
        setSimulationGames((prev) => {
          const exists = prev.some((g) => g.id === game.id);
          return exists
            ? prev.map((g) => (g.id === game.id ? game : g))
            : [game, ...prev];
        });
      }
    },
    [dataMode, upsertLocalGame]
  );

  const deleteGame = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalGame(id);
      } else {
        setSimulationGames((prev) => prev.filter((g) => g.id !== id));
      }
      setSelectedId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocalGame]
  );

  const updateMultipleGames = useCallback(
    (updater: (list: GameRecord[]) => GameRecord[]) => {
      if (dataMode === "local") {
        replaceLocalGames(updater(localGames));
      } else {
        setSimulationGames((prev) => updater(prev));
      }
    },
    [dataMode, localGames, replaceLocalGames]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      active: 0,
      Backlog: 0,
      "Sedang Dimainkan": 0,
      Selesai: 0,
      Arsip: 0,
    };
    for (const g of games) {
      counts[g.status] += 1;
      if (g.status !== "Arsip") {
        counts.active += 1;
      }
    }
    return counts;
  }, [games]);

  const summaryStats = useMemo(() => {
    const rated = games.filter((g) => g.rating !== null);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, g) => sum + (g.rating ?? 0), 0) / rated.length
        : null;
    const totalHours = games.reduce((sum, g) => sum + (g.hoursPlayed || 0), 0);
    return {
      total: games.length,
      completed: statusCounts.Selesai,
      avgRating,
      totalHours,
    };
  }, [games, statusCounts.Selesai]);

  const filteredGames = useMemo(() => {
    if (activeSection === "simulator") return [];
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((g) => {
      if (activeSection === "active") {
        if (g.status === "Arsip") return false;
      } else if (g.status !== activeSection) {
        return false;
      }

      if (categoryFilter !== "all" && g.category !== categoryFilter) {
        return false;
      }
      if (platformFilter !== "all" && g.platform !== platformFilter) {
        return false;
      }
      if (onlyFavorites && !g.isFavorite) return false;

      if (q) {
        const haystack = [
          g.title,
          g.studio,
          String(g.releaseYear),
          g.category,
          g.platform,
          g.mechanicsFocus,
          g.strategicTakeaway,
          ...g.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortGames(list, sortBy);
  }, [
    games,
    activeSection,
    categoryFilter,
    platformFilter,
    onlyFavorites,
    searchQuery,
    sortBy,
  ]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedId) ?? null,
    [games, selectedId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    platformFilter !== "all" ||
    onlyFavorites ||
    (activeSection !== "active" && activeSection !== "simulator");

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setCategoryFilter("all");
    setPlatformFilter("all");
    setOnlyFavorites(false);
    setActiveSection("active");
  }, []);

  const handleSwitchMode = useCallback((nextMode: GameDataMode) => {
    setDataMode(nextMode);
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationGames(createGamesSimulationBundle());
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (records: GameRecord[]) => {
      if (records.length === 0) return;
      const blob = new Blob([JSON.stringify(records, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `interactive-games-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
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
    const visibleIds = filteredGames.map((g) => g.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredGames, checkedIds]);

  const handleBulkComplete = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleGames((list) =>
      list.map((g) =>
        checkedIds.includes(g.id)
          ? { ...g, status: "Selesai", updatedAt: now }
          : g
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleGames]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleGames((list) =>
      list.map((g) =>
        checkedIds.includes(g.id)
          ? { ...g, status: "Arsip", updatedAt: now }
          : g
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleGames]);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const target = games.find((g) => g.id === id);
      if (!target) return;
      upsertGame({
        ...target,
        isFavorite: !target.isFavorite,
        updatedAt: new Date().toISOString(),
      });
    },
    [games, upsertGame]
  );

  const handleDuplicate = useCallback(
    (game: GameRecord) => {
      const now = new Date().toISOString();
      const duplicated: GameRecord = {
        ...game,
        id: createGameId("game"),
        title: `${game.title} (Salinan)`,
        sessionNotes: game.sessionNotes.map((s) => ({
          ...s,
          id: createGameId("gs"),
        })),
        createdAt: now,
        updatedAt: now,
      };
      upsertGame(duplicated);
      setSelectedId(duplicated.id);
    },
    [upsertGame]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "active",
        label: `Semua Aktif (${statusCounts.active})`,
        active: activeSection === "active",
        onSelect: () => setActiveSection("active"),
      },
      {
        id: "Sedang Dimainkan",
        label: `Sedang Dimainkan (${statusCounts["Sedang Dimainkan"]})`,
        active: activeSection === "Sedang Dimainkan",
        onSelect: () => setActiveSection("Sedang Dimainkan"),
      },
      {
        id: "Backlog",
        label: `Backlog (${statusCounts.Backlog})`,
        active: activeSection === "Backlog",
        onSelect: () => setActiveSection("Backlog"),
      },
      {
        id: "Selesai",
        label: `Selesai (${statusCounts.Selesai})`,
        active: activeSection === "Selesai",
        onSelect: () => setActiveSection("Selesai"),
      },
      {
        id: "Arsip",
        label: `Arsip (${statusCounts.Arsip})`,
        active: activeSection === "Arsip",
        onSelect: () => setActiveSection("Arsip"),
      },
      {
        id: "simulator",
        label: "Simulator Keputusan",
        active: activeSection === "simulator",
        onSelect: () => setActiveSection("simulator"),
      },
    ],
    [statusCounts, activeSection]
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
            onClick={() => {
              if (activeSection === "simulator") setActiveSection("active");
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-full text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Game</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(games)}
            disabled={games.length === 0}
            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-full text-xs font-medium text-foreground hover:bg-muted/70 disabled:opacity-40 transition-colors"
            title="Ekspor seluruh katalog game ke JSON"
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
                Interactive Games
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
                {formatGameHours(summaryStats.totalHours)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {activeSection === "simulator"
                ? "Simulator Keputusan Strategis — skenario latihan interaktif di memori."
                : dataMode === "local"
                  ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                  : "Mode Pratinjau Simulasi — data sementara di memori dan tidak disimpan ke browser."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeSection !== "simulator" ? (
              <>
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
              </>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection("active")}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
              >
                Kembali ke Katalog
              </button>
            )}
          </div>
        </header>

        {activeSection === "simulator" ? (
          <DecisionSimulatorPane />
        ) : (
          <>
            {/* T03 Search / Filter / Sort Bar */}
            <div className="shrink-0 px-4 py-2.5 border-b border-border bg-background flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul game, studio, mekanika, tag, atau pelajaran..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                />
              </div>

              <select
                aria-label="Filter status"
                value={activeSection}
                onChange={(e) =>
                  setActiveSection(e.target.value as WorkspaceSection)
                }
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              >
                <option value="active">
                  Semua Aktif ({statusCounts.active})
                </option>
                <option value="Sedang Dimainkan">
                  Sedang Dimainkan ({statusCounts["Sedang Dimainkan"]})
                </option>
                <option value="Backlog">Backlog ({statusCounts.Backlog})</option>
                <option value="Selesai">Selesai ({statusCounts.Selesai})</option>
                <option value="Arsip">Arsip ({statusCounts.Arsip})</option>
              </select>

              <select
                aria-label="Filter kategori"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as GameCategory | "all")
                }
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              >
                <option value="all">Semua Kategori</option>
                {GAME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter platform"
                value={platformFilter}
                onChange={(e) =>
                  setPlatformFilter(e.target.value as GamePlatform | "all")
                }
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              >
                <option value="all">Semua Platform</option>
                {GAME_PLATFORMS.map((p) => (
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
                <Star
                  className={cn("w-3.5 h-3.5", onlyFavorites && "fill-current")}
                />
                Favorit
              </button>

              <select
                aria-label="Urutkan katalog"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as GameSortBy)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              >
                <option value="updated_desc">Terbaru Diperbarui</option>
                <option value="title_asc">Judul A–Z</option>
                <option value="rating_desc">Skor Tertinggi</option>
                <option value="hours_desc">Jam Main Terbanyak</option>
                <option value="year_desc">Tahun Terbaru</option>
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
                  selectedGame ? "hidden lg:flex" : "flex"
                )}
              >
                <GamesTablePane
                  games={filteredGames}
                  totalCollectionCount={games.length}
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
                      games.filter((g) => checkedIds.includes(g.id))
                    )
                  }
                  onToggleFavorite={handleToggleFavorite}
                  onCreateNew={() => setShowCreateModal(true)}
                  onOpenSimulation={() => handleSwitchMode("simulation")}
                  onOpenDecisionSimulator={() => setActiveSection("simulator")}
                  onClearFilters={handleClearFilters}
                />
              </div>

              {selectedGame && (
                <GameInspectorPane
                  game={selectedGame}
                  onClose={() => setSelectedId(null)}
                  onUpdate={upsertGame}
                  onDuplicate={handleDuplicate}
                  onDelete={deleteGame}
                />
              )}
            </div>
          </>
        )}
      </div>

      {showCreateModal && (
        <CreateGameModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(created) => {
            upsertGame(created);
            setSelectedId(created.id);
            setShowCreateModal(false);
          }}
        />
      )}
    </>
  );
};
