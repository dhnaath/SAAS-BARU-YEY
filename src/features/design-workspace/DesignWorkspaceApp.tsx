import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Circle,
  Database,
  Download,
  Eye,
  Grid2x2,
  LayoutTemplate,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  Square,
  Tag,
  Type,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useDesignWorkspaceStore } from "./store";
import {
  DesignDocument,
  DesignObject,
  DesignObjectType,
  DesignPage,
  PagePresetId,
} from "./types";
import {
  DesignDataMode,
  PAGE_PRESETS,
  buildPageSvgExport,
  createBlankPage,
  createDesignObject,
  createDesignSimulationDocument,
} from "./designWorkspaceUtils";
import { PageThumbnailsRail } from "./components/PageThumbnailsRail";
import { DesignStageCanvas } from "./components/DesignStageCanvas";
import { DesignPropertiesPanel } from "./components/DesignPropertiesPanel";

export function DesignWorkspaceApp() {
  const store = useDesignWorkspaceStore();

  // Dual Data Mode: "local" (default 1 blank page persisted locally) vs "simulation" (ephemeral 3-page deck)
  const [dataMode, setDataMode] = useState<DesignDataMode>("local");
  const [simDoc, setSimDoc] = useState<DesignDocument>(() =>
    createDesignSimulationDocument()
  );

  const activeDoc = dataMode === "local" ? store.document : simDoc;

  const [activePageIdLocal, setActivePageIdLocal] = useState<string>(
    () => store.document.pages[0]?.id ?? "page-local-1"
  );
  const [activePageIdSim, setActivePageIdSim] = useState<string>(
    () => simDoc.pages[0]?.id ?? "sim-page-1"
  );

  const activePageId =
    dataMode === "local" ? activePageIdLocal : activePageIdSim;

  const setActivePageId = useCallback(
    (pageId: string) => {
      if (dataMode === "local") setActivePageIdLocal(pageId);
      else setActivePageIdSim(pageId);
    },
    [dataMode]
  );

  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.78);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [isPagesDrawerOpen, setIsPagesDrawerOpen] = useState(false);
  const [isPropsDrawerOpen, setIsPropsDrawerOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  // Ensure active page always resolves
  const activePage: DesignPage = useMemo(() => {
    return (
      activeDoc.pages.find((p) => p.id === activePageId) ?? activeDoc.pages[0]
    );
  }, [activeDoc.pages, activePageId]);

  const selectedObject = useMemo(
    () =>
      activePage?.objects.find((o) => o.id === selectedObjectId) ?? null,
    [activePage, selectedObjectId]
  );

  const commitDoc = useCallback(
    (updater: (prev: DesignDocument) => DesignDocument) => {
      const next = {
        ...updater(activeDoc),
        updatedAt: new Date().toISOString(),
      };
      if (dataMode === "local") {
        store.setDocument(next);
      } else {
        setSimDoc(next);
      }
    },
    [activeDoc, dataMode, store]
  );

  // Register pages in AppShell section switcher so users can jump pages from shell too
  useShellSections(
    activeDoc.pages.slice(0, 5).map((p, i) => ({
      id: p.id,
      label: `${String(i + 1).padStart(2, "0")} ${p.title}`,
      active: p.id === activePage.id,
      onSelect: () => {
        setActivePageId(p.id);
        setSelectedObjectId(null);
      },
    }))
  );

  // Keyboard shortcuts: nudge selected object with Arrow keys, Delete to remove, Escape to deselect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === "Escape") {
        setSelectedObjectId(null);
        return;
      }

      if (!selectedObject || selectedObject.locked) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        commitDoc((doc) => ({
          ...doc,
          pages: doc.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  objects: p.objects.filter((o) => o.id !== selectedObject.id),
                }
              : p
          ),
        }));
        setSelectedObjectId(null);
        return;
      }

      const step = e.shiftKey ? 8 : 2;
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        e.preventDefault();
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        commitDoc((doc) => ({
          ...doc,
          pages: doc.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  objects: p.objects.map((o) =>
                    o.id === selectedObject.id
                      ? { ...o, x: o.x + dx, y: o.y + dy }
                      : o
                  ),
                }
              : p
          ),
        }));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObject, activePage.id, commitDoc]);

  // --- Page Operations ---

  const handleSelectPage = (pageId: string) => {
    setActivePageId(pageId);
    setSelectedObjectId(null);
  };

  const handleAddPage = () => {
    const newPage = createBlankPage(activeDoc.pages.length + 1);
    commitDoc((doc) => ({
      ...doc,
      pages: [...doc.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setSelectedObjectId(null);
  };

  const handleDuplicatePage = (pageId: string) => {
    const idx = activeDoc.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const source = activeDoc.pages[idx];
    const cloned: DesignPage = {
      ...source,
      id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Salinan)`,
      objects: source.objects.map((o, i) => ({
        ...o,
        id: `obj-${Date.now()}-${i}`,
      })),
    };
    const nextPages = [...activeDoc.pages];
    nextPages.splice(idx + 1, 0, cloned);
    commitDoc((doc) => ({ ...doc, pages: nextPages }));
    setActivePageId(cloned.id);
    setSelectedObjectId(null);
  };

  const handleDeletePage = (pageId: string) => {
    if (activeDoc.pages.length <= 1) return;
    const idx = activeDoc.pages.findIndex((p) => p.id === pageId);
    const remaining = activeDoc.pages.filter((p) => p.id !== pageId);
    commitDoc((doc) => ({ ...doc, pages: remaining }));
    if (activePage.id === pageId) {
      const fallback = remaining[Math.max(0, idx - 1)] ?? remaining[0];
      setActivePageId(fallback.id);
      setSelectedObjectId(null);
    }
  };

  const handleMovePage = (pageId: string, direction: "up" | "down") => {
    const idx = activeDoc.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= activeDoc.pages.length) return;
    const nextPages = [...activeDoc.pages];
    const [moved] = nextPages.splice(idx, 1);
    nextPages.splice(targetIdx, 0, moved);
    commitDoc((doc) => ({ ...doc, pages: nextPages }));
    setStatusNotice(`Urutan ${moved.title} dipindahkan ke posisi ${targetIdx + 1}.`);
  };

  const handleUpdateActivePage = (updates: Partial<DesignPage>) => {
    commitDoc((doc) => ({
      ...doc,
      pages: doc.pages.map((p) =>
        p.id === activePage.id ? { ...p, ...updates } : p
      ),
    }));
  };

  const handleChangePreset = (presetId: PagePresetId) => {
    const preset = PAGE_PRESETS[presetId];
    commitDoc((doc) => ({
      ...doc,
      presetId,
      width: preset.width,
      height: preset.height,
    }));
  };

  // --- Object Operations ---

  const handleAddObject = (type: DesignObjectType) => {
    const newObj = createDesignObject(
      type,
      activeDoc.width,
      activeDoc.height,
      activePage.objects.length
    );
    commitDoc((doc) => ({
      ...doc,
      pages: doc.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, objects: [...p.objects, newObj] }
          : p
      ),
    }));
    setSelectedObjectId(newObj.id);
  };

  const handleUpdateObject = useCallback(
    (objectId: string, updates: Partial<DesignObject>) => {
      commitDoc((doc) => ({
        ...doc,
        pages: doc.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                objects: p.objects.map((o) =>
                  o.id === objectId ? { ...o, ...updates } : o
                ),
              }
            : p
        ),
      }));
    },
    [activePage.id, commitDoc]
  );

  const handleDuplicateObject = (objectId: string) => {
    const source = activePage.objects.find((o) => o.id === objectId);
    if (!source) return;
    const cloned: DesignObject = {
      ...source,
      id: `obj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${source.name} (Salinan)`,
      x: source.x + 20,
      y: source.y + 20,
      locked: false,
    };
    commitDoc((doc) => ({
      ...doc,
      pages: doc.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, objects: [...p.objects, cloned] }
          : p
      ),
    }));
    setSelectedObjectId(cloned.id);
  };

  const handleMoveObjectLayer = (
    objectId: string,
    dir: "front" | "up" | "down" | "back"
  ) => {
    commitDoc((doc) => ({
      ...doc,
      pages: doc.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const idx = p.objects.findIndex((o) => o.id === objectId);
        if (idx === -1) return p;
        const arr = [...p.objects];
        const [item] = arr.splice(idx, 1);
        if (dir === "front") arr.push(item);
        else if (dir === "back") arr.unshift(item);
        else if (dir === "up") arr.splice(Math.min(arr.length, idx + 1), 0, item);
        else if (dir === "down") arr.splice(Math.max(0, idx - 1), 0, item);
        return { ...p, objects: arr };
      }),
    }));
  };

  const handleDeleteObject = (objectId: string) => {
    commitDoc((doc) => ({
      ...doc,
      pages: doc.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, objects: p.objects.filter((o) => o.id !== objectId) }
          : p
      ),
    }));
    if (selectedObjectId === objectId) setSelectedObjectId(null);
  };

  const handleExportSvg = () => {
    const svg = buildPageSvgExport(activePage, activeDoc.width, activeDoc.height);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = activePage.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.href = url;
    link.download = `${slug || "halaman"}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusNotice(`Halaman "${activePage.title}" berhasil diekspor ke SVG.`);
  };

  const handleModeChange = (nextMode: DesignDataMode) => {
    setDataMode(nextMode);
    setSelectedObjectId(null);
  };

  const handleResetSimulation = () => {
    const fresh = createDesignSimulationDocument();
    setSimDoc(fresh);
    setActivePageIdSim(fresh.pages[0].id);
    setSelectedObjectId(null);
    setStatusNotice("Dokumen simulasi dikembalikan ke kondisi awal (3 halaman).");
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
              onClick={() => handleAddObject("text")}
              title="Tambah Teks"
              aria-label="Tambah Teks"
              className="size-9 rounded-full flex items-center justify-center text-foreground/75 hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer shrink-0"
            >
              <Type size={17} />
            </button>
            <button
              type="button"
              onClick={() => handleAddObject("rect")}
              title="Tambah Kotak"
              aria-label="Tambah Kotak"
              className="size-9 rounded-full flex items-center justify-center text-foreground/75 hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer shrink-0"
            >
              <Square size={16} />
            </button>
            <button
              type="button"
              onClick={handleExportSvg}
              title="Ekspor Halaman ke SVG"
              aria-label="Ekspor Halaman ke SVG"
              className="size-9 rounded-full flex items-center justify-center text-foreground/75 hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer shrink-0"
            >
              <Download size={16} />
            </button>
            <button
              type="button"
              onClick={handleAddPage}
              title="Tambah Halaman Baru"
              aria-label="Tambah Halaman Baru"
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

      {/* Top T15 Studio Header & Dual Mode Bar */}
      <header className="border-b border-border bg-card/60 px-4 py-2.5 space-y-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsPagesDrawerOpen(true)}
              aria-label="Buka panel halaman"
              className="md:hidden size-8 rounded-lg border border-border bg-background flex items-center justify-center text-foreground hover:bg-muted cursor-pointer"
            >
              <PanelLeft className="size-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={activeDoc.name}
                  onChange={(e) =>
                    commitDoc((doc) => ({ ...doc, name: e.target.value }))
                  }
                  aria-label="Nama dokumen desain"
                  className="bg-transparent text-sm sm:text-base font-semibold tracking-tight text-foreground focus:outline-none focus:bg-background focus:ring-2 focus:ring-ring rounded px-1 -ml-1 max-w-[260px] sm:max-w-[360px] truncate"
                />
                <span className="hidden sm:inline text-[11px] text-muted-foreground tabular-nums">
                  {activeDoc.width} × {activeDoc.height} px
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
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Local vs Simulation Switcher */}
            <div
              role="group"
              aria-label="Sumber dokumen desain"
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
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Ekspor SVG</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPropsDrawerOpen(true)}
              aria-label="Buka panel properti"
              className="xl:hidden inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              <PanelRight className="size-3.5" />
              <span>Properti</span>
            </button>
          </div>
        </div>

        {/* Object Controls & Zoom Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-border/70">
          {/* Insert Object Controls */}
          <div className="flex flex-wrap items-center gap-1 text-xs">
            <span className="text-[11px] font-medium text-muted-foreground mr-1 hidden sm:inline">
              Tambah Objek:
            </span>
            <button
              type="button"
              onClick={() => handleAddObject("text")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Type className="size-3.5" />
              Teks
            </button>
            <button
              type="button"
              onClick={() => handleAddObject("rect")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Square className="size-3.5" />
              Kotak
            </button>
            <button
              type="button"
              onClick={() => handleAddObject("circle")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Circle className="size-3.5" />
              Lingkaran
            </button>
            <button
              type="button"
              onClick={() => handleAddObject("badge")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Tag className="size-3.5" />
              Label
            </button>
            <button
              type="button"
              onClick={() => handleAddObject("card")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <LayoutTemplate className="size-3.5" />
              Kartu
            </button>
          </div>

          {/* Stage Zoom & Snap Controls */}
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setSnapToGrid((s) => !s)}
              aria-pressed={snapToGrid}
              title="Snap ke Grid 8px"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                snapToGrid
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <Grid2x2 className="size-3.5" />
              Snap 8px
            </button>

            <div className="inline-flex items-center rounded-md border border-border bg-background">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                aria-label="Perkecil zoom"
                className="px-2 py-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ZoomOut className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(0.78)}
                title="Reset zoom ke pas layar"
                className="px-1.5 py-1 text-[11px] font-medium tabular-nums text-foreground min-w-[44px] text-center cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                aria-label="Perbesar zoom"
                className="px-2 py-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ZoomIn className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* T15 Three-Pane Visual Editor Body: Page Thumbnails • Editing Stage • Properties Inspector */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Pane 1: Page Thumbnails Rail */}
        <PageThumbnailsRail
          pages={activeDoc.pages}
          pageWidth={activeDoc.width}
          pageHeight={activeDoc.height}
          activePageId={activePage.id}
          isOpenMobile={isPagesDrawerOpen}
          onCloseMobile={() => setIsPagesDrawerOpen(false)}
          onSelectPage={handleSelectPage}
          onAddPage={handleAddPage}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleDeletePage}
          onMovePage={handleMovePage}
        />

        {/* Pane 2: Fixed-Size Editing Stage */}
        <DesignStageCanvas
          page={activePage}
          pageWidth={activeDoc.width}
          pageHeight={activeDoc.height}
          zoom={zoom}
          snapToGrid={snapToGrid}
          dataMode={dataMode}
          selectedObjectId={selectedObjectId}
          onSelectObject={setSelectedObjectId}
          onUpdateObject={handleUpdateObject}
          onAddObject={handleAddObject}
          onDuplicateObject={handleDuplicateObject}
          onMoveObjectLayer={(id, dir) => handleMoveObjectLayer(id, dir)}
          onDeleteObject={handleDeleteObject}
          onSwitchToSimulation={() => handleModeChange("simulation")}
        />

        {/* Pane 3: Properties & Layers Inspector */}
        <DesignPropertiesPanel
          page={activePage}
          presetId={activeDoc.presetId}
          selectedObject={selectedObject}
          isOpenDrawer={isPropsDrawerOpen}
          onCloseDrawer={() => setIsPropsDrawerOpen(false)}
          onSelectObject={setSelectedObjectId}
          onUpdateObject={handleUpdateObject}
          onDuplicateObject={handleDuplicateObject}
          onMoveObjectLayer={handleMoveObjectLayer}
          onDeleteObject={handleDeleteObject}
          onUpdatePage={handleUpdateActivePage}
          onChangePreset={handleChangePreset}
        />
      </div>
    </div>
  );
}
