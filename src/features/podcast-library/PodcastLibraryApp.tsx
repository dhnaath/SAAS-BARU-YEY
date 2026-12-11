import React, { useCallback, useMemo, useState } from "react";
import {
  Bookmark,
  Database,
  Download,
  Eye,
  FilterX,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { usePodcastLibraryStore } from "./store";
import {
  PodcastCategory,
  PodcastDataMode,
  PodcastEpisodeRecord,
  PodcastPlatform,
  PodcastSortBy,
  PodcastStatus,
} from "./types";
import {
  PODCAST_CATEGORIES,
  PODCAST_PLATFORMS,
  createPodcastId,
  createPodcastLibrarySimulationBundle,
  formatPodcastDuration,
  sortPodcastEpisodes,
} from "./podcastLibraryUtils";
import { PodcastTablePane } from "./components/PodcastTablePane";
import { PodcastInspectorPane } from "./components/PodcastInspectorPane";
import { CreatePodcastModal } from "./components/CreatePodcastModal";

type StatusSection = "active" | PodcastStatus;

export const PodcastLibraryApp: React.FC = () => {
  const localEpisodes = usePodcastLibraryStore((s) => s.episodes);
  const upsertLocalEpisode = usePodcastLibraryStore((s) => s.upsertEpisode);
  const deleteLocalEpisode = usePodcastLibraryStore((s) => s.deleteEpisode);
  const replaceLocalEpisodes = usePodcastLibraryStore((s) => s.replaceEpisodes);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<PodcastDataMode>("local");
  const [simulationEpisodes, setSimulationEpisodes] = useState<
    PodcastEpisodeRecord[]
  >(() => createPodcastLibrarySimulationBundle());

  // T03 collection query & selection state (preserved when closing Inspector)
  const [statusSection, setStatusSection] = useState<StatusSection>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<PodcastCategory | "all">(
    "all"
  );
  const [platformFilter, setPlatformFilter] = useState<PodcastPlatform | "all">(
    "all"
  );
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [sortBy, setSortBy] = useState<PodcastSortBy>("updated_desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const episodes = dataMode === "local" ? localEpisodes : simulationEpisodes;

  const upsertEpisode = useCallback(
    (episode: PodcastEpisodeRecord) => {
      if (dataMode === "local") {
        upsertLocalEpisode(episode);
      } else {
        setSimulationEpisodes((prev) => {
          const exists = prev.some((e) => e.id === episode.id);
          return exists
            ? prev.map((e) => (e.id === episode.id ? episode : e))
            : [episode, ...prev];
        });
      }
    },
    [dataMode, upsertLocalEpisode]
  );

  const deleteEpisode = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalEpisode(id);
      } else {
        setSimulationEpisodes((prev) => prev.filter((e) => e.id !== id));
      }
      setSelectedId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocalEpisode]
  );

  const updateMultipleEpisodes = useCallback(
    (updater: (list: PodcastEpisodeRecord[]) => PodcastEpisodeRecord[]) => {
      if (dataMode === "local") {
        replaceLocalEpisodes(updater(localEpisodes));
      } else {
        setSimulationEpisodes((prev) => updater(prev));
      }
    },
    [dataMode, localEpisodes, replaceLocalEpisodes]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      active: 0,
      Antrean: 0,
      "Sedang Didengar": 0,
      Selesai: 0,
      Arsip: 0,
    };
    for (const ep of episodes) {
      counts[ep.status] += 1;
      if (ep.status !== "Arsip") {
        counts.active += 1;
      }
    }
    return counts;
  }, [episodes]);

  const summaryStats = useMemo(() => {
    const uniqueShows = new Set(
      episodes.map((e) => e.showName.trim().toLowerCase()).filter(Boolean)
    ).size;
    const totalMinutes = episodes.reduce(
      (sum, e) => sum + (e.durationMinutes || 0),
      0
    );
    return {
      total: episodes.length,
      completed: statusCounts.Selesai,
      uniqueShows,
      totalMinutes,
    };
  }, [episodes, statusCounts.Selesai]);

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = episodes.filter((ep) => {
      if (statusSection === "active") {
        if (ep.status === "Arsip") return false;
      } else if (ep.status !== statusSection) {
        return false;
      }

      if (categoryFilter !== "all" && ep.category !== categoryFilter) {
        return false;
      }
      if (platformFilter !== "all" && ep.platform !== platformFilter) {
        return false;
      }
      if (onlyBookmarked && !ep.isBookmarked) return false;

      if (q) {
        const haystack = [
          ep.title,
          ep.showName,
          ep.host,
          ep.episodeNumber || "",
          ep.category,
          ep.platform,
          ep.summary,
          ep.keyTakeaways,
          ...ep.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortPodcastEpisodes(list, sortBy);
  }, [
    episodes,
    statusSection,
    categoryFilter,
    platformFilter,
    onlyBookmarked,
    searchQuery,
    sortBy,
  ]);

  const selectedEpisode = useMemo(
    () => episodes.find((e) => e.id === selectedId) ?? null,
    [episodes, selectedId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    platformFilter !== "all" ||
    onlyBookmarked ||
    statusSection !== "active";

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setCategoryFilter("all");
    setPlatformFilter("all");
    setOnlyBookmarked(false);
    setStatusSection("active");
  }, []);

  const handleSwitchMode = useCallback((nextMode: PodcastDataMode) => {
    setDataMode(nextMode);
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationEpisodes(createPodcastLibrarySimulationBundle());
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (records: PodcastEpisodeRecord[]) => {
      if (records.length === 0) return;
      const blob = new Blob([JSON.stringify(records, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `podcast-library-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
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
    const visibleIds = filteredEpisodes.map((e) => e.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredEpisodes, checkedIds]);

  const handleBulkComplete = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleEpisodes((list) =>
      list.map((ep) =>
        checkedIds.includes(ep.id)
          ? {
              ...ep,
              status: "Selesai",
              listenedMinutes: ep.durationMinutes || ep.listenedMinutes,
              updatedAt: now,
            }
          : ep
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleEpisodes]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleEpisodes((list) =>
      list.map((ep) =>
        checkedIds.includes(ep.id)
          ? { ...ep, status: "Arsip", updatedAt: now }
          : ep
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleEpisodes]);

  const handleToggleBookmark = useCallback(
    (id: string) => {
      const target = episodes.find((e) => e.id === id);
      if (!target) return;
      upsertEpisode({
        ...target,
        isBookmarked: !target.isBookmarked,
        updatedAt: new Date().toISOString(),
      });
    },
    [episodes, upsertEpisode]
  );

  const handleDuplicate = useCallback(
    (ep: PodcastEpisodeRecord) => {
      const now = new Date().toISOString();
      const duplicated: PodcastEpisodeRecord = {
        ...ep,
        id: createPodcastId("pod"),
        title: `${ep.title} (Salinan)`,
        chapterNotes: ep.chapterNotes.map((c) => ({
          ...c,
          id: createPodcastId("ch"),
        })),
        createdAt: now,
        updatedAt: now,
      };
      upsertEpisode(duplicated);
      setSelectedId(duplicated.id);
    },
    [upsertEpisode]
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
        id: "Antrean",
        label: `Antrean (${statusCounts.Antrean})`,
        active: statusSection === "Antrean",
        onSelect: () => setStatusSection("Antrean"),
      },
      {
        id: "Sedang Didengar",
        label: `Sedang Didengar (${statusCounts["Sedang Didengar"]})`,
        active: statusSection === "Sedang Didengar",
        onSelect: () => setStatusSection("Sedang Didengar"),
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
            <span>Tambah Episode</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(episodes)}
            disabled={episodes.length === 0}
            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-full text-xs font-medium text-foreground hover:bg-muted/70 disabled:opacity-40 transition-colors"
            title="Ekspor seluruh katalog podcast ke JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor JSON</span>
          </button>
        </div>
      </ShellHeader>

      <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
        {/* T03 Header + Dual Data Mode Switch */}
        <header className="shrink-0 px-4 py-3 border-b border-border bg-card/50 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Podcast Library
              </h1>
              <span className="text-xs text-muted-foreground tabular-nums">
                {summaryStats.total} episode
                <span className="mx-1.5">·</span>
                {summaryStats.uniqueShows} acara
                <span className="mx-1.5">·</span>
                {summaryStats.completed} selesai
                <span className="mx-1.5">·</span>
                {formatPodcastDuration(summaryStats.totalMinutes)}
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
              placeholder="Cari judul episode, acara, host, tag, atau catatan..."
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
            <option value="Antrean">Antrean ({statusCounts.Antrean})</option>
            <option value="Sedang Didengar">
              Sedang Didengar ({statusCounts["Sedang Didengar"]})
            </option>
            <option value="Selesai">Selesai ({statusCounts.Selesai})</option>
            <option value="Arsip">Arsip ({statusCounts.Arsip})</option>
          </select>

          <select
            aria-label="Filter kategori"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as PodcastCategory | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Kategori</option>
            {PODCAST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter platform"
            value={platformFilter}
            onChange={(e) =>
              setPlatformFilter(e.target.value as PodcastPlatform | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Platform</option>
            {PODCAST_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyBookmarked((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border transition-colors",
              onlyBookmarked
                ? "border-foreground bg-foreground text-background font-medium"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark
              className={cn("w-3.5 h-3.5", onlyBookmarked && "fill-current")}
            />
            Tersimpan
          </button>

          <select
            aria-label="Urutkan katalog"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PodcastSortBy)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="updated_desc">Terbaru Diperbarui</option>
            <option value="published_desc">Rilis Terbaru</option>
            <option value="title_asc">Judul A–Z</option>
            <option value="progress_desc">Progres Tertinggi</option>
            <option value="duration_asc">Durasi Terpendek</option>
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
              selectedEpisode ? "hidden lg:flex" : "flex"
            )}
          >
            <PodcastTablePane
              episodes={filteredEpisodes}
              totalCollectionCount={episodes.length}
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
                  episodes.filter((e) => checkedIds.includes(e.id))
                )
              }
              onToggleBookmark={handleToggleBookmark}
              onCreateNew={() => setShowCreateModal(true)}
              onOpenSimulation={() => handleSwitchMode("simulation")}
              onClearFilters={handleClearFilters}
            />
          </div>

          {selectedEpisode && (
            <PodcastInspectorPane
              episode={selectedEpisode}
              onClose={() => setSelectedId(null)}
              onUpdate={upsertEpisode}
              onDuplicate={handleDuplicate}
              onDelete={deleteEpisode}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreatePodcastModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(created) => {
            upsertEpisode(created);
            setSelectedId(created.id);
            setShowCreateModal(false);
          }}
        />
      )}
    </>
  );
};
