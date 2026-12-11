import React, { useCallback, useMemo, useState } from "react";
import {
  Database,
  Download,
  Eye,
  FilterX,
  Heart,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useMusicLibraryStore } from "./store";
import {
  MusicCollection,
  MusicDataMode,
  MusicEnergy,
  MusicSortBy,
  MusicStatus,
  MusicTrackRecord,
} from "./types";
import {
  MUSIC_COLLECTIONS,
  MUSIC_ENERGIES,
  MUSIC_ENERGY_LABEL,
  createMusicId,
  createMusicLibrarySimulationBundle,
  formatTotalMusicDuration,
  sortMusicTracks,
} from "./musicLibraryUtils";
import { MusicTablePane } from "./components/MusicTablePane";
import { MusicInspectorPane } from "./components/MusicInspectorPane";
import { CreateTrackModal } from "./components/CreateTrackModal";

type StatusSection = "active" | MusicStatus;

export const MusicLibraryApp: React.FC = () => {
  const localTracks = useMusicLibraryStore((s) => s.tracks);
  const upsertLocalTrack = useMusicLibraryStore((s) => s.upsertTrack);
  const deleteLocalTrack = useMusicLibraryStore((s) => s.deleteTrack);
  const replaceLocalTracks = useMusicLibraryStore((s) => s.replaceTracks);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<MusicDataMode>("local");
  const [simulationTracks, setSimulationTracks] = useState<MusicTrackRecord[]>(
    () => createMusicLibrarySimulationBundle()
  );

  // T03 collection query & selection state (preserved when closing Inspector)
  const [statusSection, setStatusSection] = useState<StatusSection>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [collectionFilter, setCollectionFilter] = useState<
    MusicCollection | "all"
  >("all");
  const [energyFilter, setEnergyFilter] = useState<MusicEnergy | "all">("all");
  const [onlyLiked, setOnlyLiked] = useState(false);
  const [sortBy, setSortBy] = useState<MusicSortBy>("updated_desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const tracks = dataMode === "local" ? localTracks : simulationTracks;

  const upsertTrack = useCallback(
    (track: MusicTrackRecord) => {
      if (dataMode === "local") {
        upsertLocalTrack(track);
      } else {
        setSimulationTracks((prev) => {
          const exists = prev.some((t) => t.id === track.id);
          return exists
            ? prev.map((t) => (t.id === track.id ? track : t))
            : [track, ...prev];
        });
      }
    },
    [dataMode, upsertLocalTrack]
  );

  const deleteTrack = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalTrack(id);
      } else {
        setSimulationTracks((prev) => prev.filter((t) => t.id !== id));
      }
      setSelectedId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocalTrack]
  );

  const updateMultipleTracks = useCallback(
    (updater: (list: MusicTrackRecord[]) => MusicTrackRecord[]) => {
      if (dataMode === "local") {
        replaceLocalTracks(updater(localTracks));
      } else {
        setSimulationTracks((prev) => updater(prev));
      }
    },
    [dataMode, localTracks, replaceLocalTracks]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      active: 0,
      "Rotasi Utama": 0,
      Aktif: 0,
      Referensi: 0,
      Arsip: 0,
    };
    for (const t of tracks) {
      counts[t.status] += 1;
      if (t.status !== "Arsip") {
        counts.active += 1;
      }
    }
    return counts;
  }, [tracks]);

  const summaryStats = useMemo(() => {
    const withBpm = tracks.filter((t) => t.bpm !== null);
    const avgBpm =
      withBpm.length > 0
        ? Math.round(
            withBpm.reduce((sum, t) => sum + (t.bpm ?? 0), 0) / withBpm.length
          )
        : null;
    const totalSeconds = tracks.reduce(
      (sum, t) => sum + (t.durationSeconds || 0),
      0
    );
    const likedCount = tracks.filter((t) => t.isLiked).length;
    return {
      total: tracks.length,
      likedCount,
      avgBpm,
      totalSeconds,
    };
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (statusSection === "active") {
        if (t.status === "Arsip") return false;
      } else if (t.status !== statusSection) {
        return false;
      }

      if (collectionFilter !== "all" && t.collection !== collectionFilter) {
        return false;
      }
      if (energyFilter !== "all" && t.energy !== energyFilter) {
        return false;
      }
      if (onlyLiked && !t.isLiked) return false;

      if (q) {
        const haystack = [
          t.title,
          t.artist,
          t.album,
          t.collection,
          t.license,
          t.musicalKey || "",
          t.productionNotes,
          ...t.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortMusicTracks(list, sortBy);
  }, [
    tracks,
    statusSection,
    collectionFilter,
    energyFilter,
    onlyLiked,
    searchQuery,
    sortBy,
  ]);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? null,
    [tracks, selectedId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    collectionFilter !== "all" ||
    energyFilter !== "all" ||
    onlyLiked ||
    statusSection !== "active";

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setCollectionFilter("all");
    setEnergyFilter("all");
    setOnlyLiked(false);
    setStatusSection("active");
  }, []);

  const handleSwitchMode = useCallback((nextMode: MusicDataMode) => {
    setDataMode(nextMode);
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationTracks(createMusicLibrarySimulationBundle());
    setSelectedId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (records: MusicTrackRecord[]) => {
      if (records.length === 0) return;
      const blob = new Blob([JSON.stringify(records, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `music-library-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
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
    const visibleIds = filteredTracks.map((t) => t.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredTracks, checkedIds]);

  const handleBulkPromote = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleTracks((list) =>
      list.map((t) =>
        checkedIds.includes(t.id)
          ? { ...t, status: "Rotasi Utama", updatedAt: now }
          : t
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleTracks]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultipleTracks((list) =>
      list.map((t) =>
        checkedIds.includes(t.id)
          ? { ...t, status: "Arsip", updatedAt: now }
          : t
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultipleTracks]);

  const handleToggleLike = useCallback(
    (id: string) => {
      const target = tracks.find((t) => t.id === id);
      if (!target) return;
      upsertTrack({
        ...target,
        isLiked: !target.isLiked,
        updatedAt: new Date().toISOString(),
      });
    },
    [tracks, upsertTrack]
  );

  const handleDuplicate = useCallback(
    (track: MusicTrackRecord) => {
      const now = new Date().toISOString();
      const duplicated: MusicTrackRecord = {
        ...track,
        id: createMusicId("trk"),
        title: `${track.title} (Salinan)`,
        cueNotes: track.cueNotes.map((c) => ({
          ...c,
          id: createMusicId("cue"),
        })),
        createdAt: now,
        updatedAt: now,
      };
      upsertTrack(duplicated);
      setSelectedId(duplicated.id);
    },
    [upsertTrack]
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
        id: "Rotasi Utama",
        label: `Rotasi Utama (${statusCounts["Rotasi Utama"]})`,
        active: statusSection === "Rotasi Utama",
        onSelect: () => setStatusSection("Rotasi Utama"),
      },
      {
        id: "Aktif",
        label: `Aktif (${statusCounts.Aktif})`,
        active: statusSection === "Aktif",
        onSelect: () => setStatusSection("Aktif"),
      },
      {
        id: "Referensi",
        label: `Referensi (${statusCounts.Referensi})`,
        active: statusSection === "Referensi",
        onSelect: () => setStatusSection("Referensi"),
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
            <span>Tambah Trek</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(tracks)}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-full text-xs font-medium text-foreground hover:bg-muted/70 disabled:opacity-40 transition-colors"
            title="Ekspor seluruh katalog musik ke JSON"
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
                Music Library
              </h1>
              <span className="text-xs text-muted-foreground tabular-nums">
                {summaryStats.total} trek
                <span className="mx-1.5">·</span>
                {summaryStats.likedCount} disukai
                <span className="mx-1.5">·</span>
                Rata-rata{" "}
                {summaryStats.avgBpm !== null
                  ? `${summaryStats.avgBpm} BPM`
                  : "—"}
                <span className="mx-1.5">·</span>
                {formatTotalMusicDuration(summaryStats.totalSeconds)}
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
              placeholder="Cari judul trek, artis, album, kunci nada, tag, atau catatan..."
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
            <option value="Rotasi Utama">
              Rotasi Utama ({statusCounts["Rotasi Utama"]})
            </option>
            <option value="Aktif">Aktif ({statusCounts.Aktif})</option>
            <option value="Referensi">
              Referensi ({statusCounts.Referensi})
            </option>
            <option value="Arsip">Arsip ({statusCounts.Arsip})</option>
          </select>

          <select
            aria-label="Filter koleksi"
            value={collectionFilter}
            onChange={(e) =>
              setCollectionFilter(e.target.value as MusicCollection | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Koleksi</option>
            {MUSIC_COLLECTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter energi"
            value={energyFilter}
            onChange={(e) =>
              setEnergyFilter(e.target.value as MusicEnergy | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Energi</option>
            {MUSIC_ENERGIES.map((en) => (
              <option key={en} value={en}>
                Energi {MUSIC_ENERGY_LABEL[en]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyLiked((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border transition-colors",
              onlyLiked
                ? "border-foreground bg-foreground text-background font-medium"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            <Heart className={cn("w-3.5 h-3.5", onlyLiked && "fill-current")} />
            Disukai
          </button>

          <select
            aria-label="Urutkan katalog"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as MusicSortBy)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="updated_desc">Terbaru Diperbarui</option>
            <option value="title_asc">Judul A–Z</option>
            <option value="bpm_asc">BPM Terendah</option>
            <option value="bpm_desc">BPM Tertinggi</option>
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
              selectedTrack ? "hidden lg:flex" : "flex"
            )}
          >
            <MusicTablePane
              tracks={filteredTracks}
              totalCollectionCount={tracks.length}
              selectedId={selectedId}
              checkedIds={checkedIds}
              hasActiveFilters={hasActiveFilters}
              dataMode={dataMode}
              onSelect={(id) => setSelectedId(id)}
              onToggleCheck={handleToggleCheck}
              onToggleAllVisible={handleToggleAllVisible}
              onClearChecks={() => setCheckedIds([])}
              onBulkPromote={handleBulkPromote}
              onBulkArchive={handleBulkArchive}
              onBulkExport={() =>
                handleExportJson(
                  tracks.filter((t) => checkedIds.includes(t.id))
                )
              }
              onToggleLike={handleToggleLike}
              onCreateNew={() => setShowCreateModal(true)}
              onOpenSimulation={() => handleSwitchMode("simulation")}
              onClearFilters={handleClearFilters}
            />
          </div>

          {selectedTrack && (
            <MusicInspectorPane
              track={selectedTrack}
              onClose={() => setSelectedId(null)}
              onUpdate={upsertTrack}
              onDuplicate={handleDuplicate}
              onDelete={deleteTrack}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreateTrackModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(created) => {
            upsertTrack(created);
            setSelectedId(created.id);
            setShowCreateModal(false);
          }}
        />
      )}
    </>
  );
};
