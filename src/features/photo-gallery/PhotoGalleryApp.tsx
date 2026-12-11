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
import { usePhotoGalleryStore } from "./store";
import {
  PhotoAlbum,
  PhotoDataMode,
  PhotoRecord,
  PhotoSortBy,
  PhotoUsageStatus,
} from "./types";
import {
  PHOTO_ALBUMS,
  PHOTO_STATUSES,
  createPhotoGallerySimulationBundle,
  sortPhotos,
} from "./photoGalleryUtils";
import { PhotoGalleryGrid } from "./components/PhotoGalleryGrid";
import { PhotoLightboxModal } from "./components/PhotoLightboxModal";
import { CreatePhotoModal } from "./components/CreatePhotoModal";

type GallerySection = "all" | PhotoAlbum | "Arsip";

export const PhotoGalleryApp: React.FC = () => {
  const localPhotos = usePhotoGalleryStore((s) => s.photos);
  const upsertLocalPhoto = usePhotoGalleryStore((s) => s.upsertPhoto);
  const deleteLocalPhoto = usePhotoGalleryStore((s) => s.deletePhoto);
  const replaceLocalPhotos = usePhotoGalleryStore((s) => s.replacePhotos);

  // Dual data mode: local persisted (empty by default) vs ephemeral in-memory simulation
  const [dataMode, setDataMode] = useState<PhotoDataMode>("local");
  const [simulationPhotos, setSimulationPhotos] = useState<PhotoRecord[]>(() =>
    createPhotoGallerySimulationBundle()
  );

  // T21 query & lightbox state (order & filters preserved when closing lightbox)
  const [activeSection, setActiveSection] = useState<GallerySection>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<PhotoUsageStatus | "all">(
    "all"
  );
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [sortBy, setSortBy] = useState<PhotoSortBy>("captured_desc");
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const photos = dataMode === "local" ? localPhotos : simulationPhotos;

  const upsertPhoto = useCallback(
    (photo: PhotoRecord) => {
      if (dataMode === "local") {
        upsertLocalPhoto(photo);
      } else {
        setSimulationPhotos((prev) => {
          const exists = prev.some((p) => p.id === photo.id);
          return exists
            ? prev.map((p) => (p.id === photo.id ? photo : p))
            : [photo, ...prev];
        });
      }
    },
    [dataMode, upsertLocalPhoto]
  );

  const deletePhoto = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalPhoto(id);
      } else {
        setSimulationPhotos((prev) => prev.filter((p) => p.id !== id));
      }
      setLightboxId((prev) => (prev === id ? null : prev));
      setCheckedIds((prev) => prev.filter((cid) => cid !== id));
    },
    [dataMode, deleteLocalPhoto]
  );

  const updateMultiplePhotos = useCallback(
    (updater: (list: PhotoRecord[]) => PhotoRecord[]) => {
      if (dataMode === "local") {
        replaceLocalPhotos(updater(localPhotos));
      } else {
        setSimulationPhotos((prev) => updater(prev));
      }
    },
    [dataMode, localPhotos, replaceLocalPhotos]
  );

  const sectionCounts = useMemo(() => {
    const counts: Record<GallerySection, number> = {
      all: 0,
      Arsitektur: 0,
      "Studio & Editorial": 0,
      "Site Visit": 0,
      Retail: 0,
      Corporate: 0,
      Event: 0,
      Arsip: 0,
    };
    for (const p of photos) {
      if (p.status === "Arsip") {
        counts.Arsip += 1;
      } else {
        counts.all += 1;
        counts[p.album] += 1;
      }
    }
    return counts;
  }, [photos]);

  const summaryStats = useMemo(() => {
    const activeAlbums = new Set(
      photos.filter((p) => p.status !== "Arsip").map((p) => p.album)
    ).size;
    return {
      total: photos.length,
      ready: photos.filter((p) => p.status === "Siap Pakai").length,
      starred: photos.filter((p) => p.isStarred).length,
      activeAlbums,
    };
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = photos.filter((p) => {
      if (activeSection === "Arsip") {
        if (p.status !== "Arsip") return false;
      } else {
        if (p.status === "Arsip") return false;
        if (activeSection !== "all" && p.album !== activeSection) return false;
      }

      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (onlyStarred && !p.isStarred) return false;

      if (q) {
        const haystack = [
          p.title,
          p.client,
          p.album,
          p.location,
          p.photographer,
          p.exif.camera || "",
          p.exif.lens || "",
          p.caption,
          ...p.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return sortPhotos(list, sortBy);
  }, [photos, activeSection, statusFilter, onlyStarred, searchQuery, sortBy]);

  const lightboxIndex = useMemo(() => {
    if (!lightboxId) return -1;
    return filteredPhotos.findIndex((p) => p.id === lightboxId);
  }, [filteredPhotos, lightboxId]);

  const activeLightboxPhoto =
    lightboxIndex >= 0 ? filteredPhotos[lightboxIndex] : null;

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    onlyStarred ||
    activeSection !== "all";

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all");
    setOnlyStarred(false);
    setActiveSection("all");
  }, []);

  const handleSwitchMode = useCallback((nextMode: PhotoDataMode) => {
    setDataMode(nextMode);
    setLightboxId(null);
    setCheckedIds([]);
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulationPhotos(createPhotoGallerySimulationBundle());
    setLightboxId(null);
    setCheckedIds([]);
  }, []);

  const handleExportJson = useCallback(
    (records: PhotoRecord[]) => {
      if (records.length === 0) return;
      const exportable = records.map((r) => ({
        ...r,
        imageUrl: r.imageUrl.startsWith("data:")
          ? "[embedded-local-image]"
          : r.imageUrl,
      }));
      const blob = new Blob([JSON.stringify(exportable, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `photo-gallery-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [dataMode]
  );

  const handleNavigateLightbox = useCallback(
    (direction: "prev" | "next") => {
      if (filteredPhotos.length <= 1 || lightboxIndex < 0) return;
      const nextIdx =
        direction === "next"
          ? (lightboxIndex + 1) % filteredPhotos.length
          : (lightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length;
      setLightboxId(filteredPhotos[nextIdx].id);
    },
    [filteredPhotos, lightboxIndex]
  );

  const handleToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleAllVisible = useCallback(() => {
    const visibleIds = filteredPhotos.map((p) => p.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }, [filteredPhotos, checkedIds]);

  const handleBulkReady = useCallback(() => {
    const now = new Date().toISOString();
    updateMultiplePhotos((list) =>
      list.map((p) =>
        checkedIds.includes(p.id)
          ? { ...p, status: "Siap Pakai", updatedAt: now }
          : p
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultiplePhotos]);

  const handleBulkArchive = useCallback(() => {
    const now = new Date().toISOString();
    updateMultiplePhotos((list) =>
      list.map((p) =>
        checkedIds.includes(p.id)
          ? { ...p, status: "Arsip", updatedAt: now }
          : p
      )
    );
    setCheckedIds([]);
  }, [checkedIds, updateMultiplePhotos]);

  const handleToggleStar = useCallback(
    (id: string) => {
      const target = photos.find((p) => p.id === id);
      if (!target) return;
      upsertPhoto({
        ...target,
        isStarred: !target.isStarred,
        updatedAt: new Date().toISOString(),
      });
    },
    [photos, upsertPhoto]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "all",
        label: `Semua Aktif (${sectionCounts.all})`,
        active: activeSection === "all",
        onSelect: () => setActiveSection("all"),
      },
      ...PHOTO_ALBUMS.map((album) => ({
        id: album,
        label: `${album} (${sectionCounts[album]})`,
        active: activeSection === album,
        onSelect: () => setActiveSection(album),
      })),
      {
        id: "Arsip",
        label: `Arsip (${sectionCounts.Arsip})`,
        active: activeSection === "Arsip",
        onSelect: () => setActiveSection("Arsip"),
      },
    ],
    [sectionCounts, activeSection]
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
            <span>Tambah Foto</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportJson(photos)}
            disabled={photos.length === 0}
            className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-full text-xs font-medium text-foreground hover:bg-muted/70 disabled:opacity-40 transition-colors"
            title="Ekspor metadata katalog foto ke JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor JSON</span>
          </button>
        </div>
      </ShellHeader>

      <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
        {/* T21 Header + Dual Data Mode Switch */}
        <header className="shrink-0 px-4 py-3 border-b border-border bg-card/50 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Photo Gallery
              </h1>
              <span className="text-xs text-muted-foreground tabular-nums">
                {summaryStats.total} foto
                <span className="mx-1.5">·</span>
                {summaryStats.ready} siap pakai
                <span className="mx-1.5">·</span>
                {summaryStats.activeAlbums} album aktif
                <span className="mx-1.5">·</span>
                {summaryStats.starred} pilihan
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi — galeri contoh sementara di memori dan tidak disimpan ke browser."}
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

        {/* T21 Filter & Sort Bar */}
        <div className="shrink-0 px-4 py-2.5 border-b border-border bg-background flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul foto, klien, lokasi, fotografer, kamera, atau tag..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <select
            aria-label="Filter album"
            value={activeSection}
            onChange={(e) =>
              setActiveSection(e.target.value as GallerySection)
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Aktif ({sectionCounts.all})</option>
            {PHOTO_ALBUMS.map((album) => (
              <option key={album} value={album}>
                {album} ({sectionCounts[album]})
              </option>
            ))}
            <option value="Arsip">Arsip ({sectionCounts.Arsip})</option>
          </select>

          <select
            aria-label="Filter status kurasi"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as PhotoUsageStatus | "all")
            }
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="all">Semua Status</option>
            {PHOTO_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyStarred((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border transition-colors",
              onlyStarred
                ? "border-foreground bg-foreground text-background font-medium"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            <Star
              className={cn("w-3.5 h-3.5", onlyStarred && "fill-current")}
            />
            Pilihan
          </button>

          <select
            aria-label="Urutkan galeri"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PhotoSortBy)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
          >
            <option value="captured_desc">Tanggal Foto Terbaru</option>
            <option value="updated_desc">Terbaru Diperbarui</option>
            <option value="title_asc">Judul A–Z</option>
            <option value="album_asc">Album A–Z</option>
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

        {/* T21 Visual Grid */}
        <PhotoGalleryGrid
          photos={filteredPhotos}
          totalCollectionCount={photos.length}
          checkedIds={checkedIds}
          hasActiveFilters={hasActiveFilters}
          dataMode={dataMode}
          onOpenLightbox={(id) => setLightboxId(id)}
          onToggleCheck={handleToggleCheck}
          onToggleAllVisible={handleToggleAllVisible}
          onClearChecks={() => setCheckedIds([])}
          onBulkReady={handleBulkReady}
          onBulkArchive={handleBulkArchive}
          onBulkExport={() =>
            handleExportJson(photos.filter((p) => checkedIds.includes(p.id)))
          }
          onToggleStar={handleToggleStar}
          onCreateNew={() => setShowCreateModal(true)}
          onOpenSimulation={() => handleSwitchMode("simulation")}
          onClearFilters={handleClearFilters}
        />
      </div>

      {activeLightboxPhoto && (
        <PhotoLightboxModal
          photo={activeLightboxPhoto}
          currentIndex={lightboxIndex}
          totalCount={filteredPhotos.length}
          onClose={() => setLightboxId(null)}
          onNavigate={handleNavigateLightbox}
          onUpdate={upsertPhoto}
          onDelete={deletePhoto}
        />
      )}

      {showCreateModal && (
        <CreatePhotoModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(created) => {
            upsertPhoto(created);
            setShowCreateModal(false);
          }}
        />
      )}
    </>
  );
};
