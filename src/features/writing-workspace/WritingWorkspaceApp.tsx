import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Database,
  Download,
  Eye,
  FilePlus2,
  LayoutTemplate,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";
import { useWritingWorkspaceStore } from "./store";
import {
  WritingBlock,
  WritingBlockType,
  WritingCoverPresetId,
  WritingDataMode,
  WritingManuscript,
  WritingTemplate,
} from "./types";
import {
  COVER_PRESETS,
  computeWritingStats,
  createBlankManuscript,
  createBlock,
  createWritingId,
  createWritingSimulationBundle,
  extractOutlineHeadings,
  formatWritingTime,
  isManuscriptMeaningful,
  manuscriptToMarkdown,
} from "./writingWorkspaceUtils";
import { WritingEditorToolbar } from "./components/WritingEditorToolbar";
import { WritingBlockCanvas } from "./components/WritingBlockCanvas";
import { WritingOutlinePanel } from "./components/WritingOutlinePanel";
import { WritingManuscriptsDrawer } from "./components/WritingManuscriptsDrawer";
import { WritingTemplatesModal } from "./components/WritingTemplatesModal";

export function WritingWorkspaceApp() {
  const store = useWritingWorkspaceStore();

  // Dual Data Mode: "local" (empty persisted store + uncommitted blank draft ready to write) vs "simulation" (ephemeral in-memory)
  const [dataMode, setDataMode] = useState<WritingDataMode>("local");
  const [simManuscripts, setSimManuscripts] = useState<WritingManuscript[]>(
    () => createWritingSimulationBundle()
  );

  // Uncommitted blank draft for Local Mode when user hasn't started typing yet (AGENTS.md: never persist empty dummy record!)
  const [scratchDraft, setScratchDraft] = useState<WritingManuscript>(() =>
    createBlankManuscript()
  );
  const [activeLocalId, setActiveLocalId] = useState<string | null>(
    () => store.manuscripts[0]?.id ?? null
  );
  const [activeSimId, setActiveSimId] = useState<string>(
    () => simManuscripts[0]?.id ?? ""
  );

  const [editorMode, setEditorMode] = useState<"edit" | "read">("edit");
  const [showLeftDrawer, setShowLeftDrawer] = useState(false);
  const [showRightRail, setShowRightRail] = useState(true);
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const blockRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const isSimulation = dataMode === "simulation";
  const manuscripts = isSimulation ? simManuscripts : store.manuscripts;

  const activeManuscript: WritingManuscript = useMemo(() => {
    if (isSimulation) {
      return (
        simManuscripts.find((m) => m.id === activeSimId) ??
        simManuscripts[0] ??
        scratchDraft
      );
    }
    if (activeLocalId) {
      const found = store.manuscripts.find((m) => m.id === activeLocalId);
      if (found) return found;
    }
    return scratchDraft;
  }, [
    isSimulation,
    simManuscripts,
    activeSimId,
    activeLocalId,
    store.manuscripts,
    scratchDraft,
  ]);

  const isPersistedLocal =
    !isSimulation &&
    store.manuscripts.some((m) => m.id === activeManuscript.id);

  const headings = useMemo(
    () => extractOutlineHeadings(activeManuscript.blocks),
    [activeManuscript.blocks]
  );
  const stats = useMemo(
    () => computeWritingStats(activeManuscript),
    [activeManuscript]
  );

  const activeBlockType: WritingBlockType | null = useMemo(() => {
    if (!focusedBlockId) return activeManuscript.blocks[0]?.type ?? null;
    return (
      activeManuscript.blocks.find((b) => b.id === focusedBlockId)?.type ?? null
    );
  }, [activeManuscript.blocks, focusedBlockId]);

  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  useEffect(() => {
    if (!copiedMarkdown) return;
    const t = window.setTimeout(() => setCopiedMarkdown(false), 2000);
    return () => window.clearTimeout(t);
  }, [copiedMarkdown]);

  // Commit changes to active manuscript (local persisted once meaningful, or simulation memory)
  const commitManuscript = useCallback(
    (updater: (prev: WritingManuscript) => WritingManuscript) => {
      const next: WritingManuscript = {
        ...updater(activeManuscript),
        updatedAt: new Date().toISOString(),
      };

      if (isSimulation) {
        setSimManuscripts((prev) => {
          const exists = prev.some((m) => m.id === next.id);
          return exists
            ? prev.map((m) => (m.id === next.id ? next : m))
            : [next, ...prev];
        });
        setActiveSimId(next.id);
        return;
      }

      if (isPersistedLocal || isManuscriptMeaningful(next)) {
        store.upsertManuscript(next);
        setActiveLocalId(next.id);
      } else {
        setScratchDraft(next);
      }
    },
    [activeManuscript, isSimulation, isPersistedLocal, store]
  );

  const handleUpdateManuscript = useCallback(
    (patch: Partial<WritingManuscript>) => {
      commitManuscript((prev) => ({ ...prev, ...patch }));
    },
    [commitManuscript]
  );

  const handleUpdateBlock = useCallback(
    (blockId: string, patch: Partial<WritingBlock>) => {
      commitManuscript((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === blockId ? { ...b, ...patch } : b
        ),
      }));
    },
    [commitManuscript]
  );

  const handleInsertBlockAfter = useCallback(
    (afterBlockId: string | null, type: WritingBlockType = "paragraph"): string => {
      const created = createBlock(type, "");
      commitManuscript((prev) => {
        if (!afterBlockId) {
          return { ...prev, blocks: [...prev.blocks, created] };
        }
        const idx = prev.blocks.findIndex((b) => b.id === afterBlockId);
        if (idx === -1) {
          return { ...prev, blocks: [...prev.blocks, created] };
        }
        const nextBlocks = [...prev.blocks];
        nextBlocks.splice(idx + 1, 0, created);
        return { ...prev, blocks: nextBlocks };
      });
      setFocusedBlockId(created.id);
      return created.id;
    },
    [commitManuscript]
  );

  const handleRemoveBlock = useCallback(
    (blockId: string) => {
      commitManuscript((prev) => {
        const remaining = prev.blocks.filter((b) => b.id !== blockId);
        return {
          ...prev,
          blocks:
            remaining.length > 0 ? remaining : [createBlock("paragraph", "")],
        };
      });
    },
    [commitManuscript]
  );

  const handleMoveBlock = useCallback(
    (blockId: string, direction: "up" | "down") => {
      commitManuscript((prev) => {
        const idx = prev.blocks.findIndex((b) => b.id === blockId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.blocks.length) return prev;
        const nextBlocks = [...prev.blocks];
        const [moved] = nextBlocks.splice(idx, 1);
        nextBlocks.splice(targetIdx, 0, moved);
        return { ...prev, blocks: nextBlocks };
      });
    },
    [commitManuscript]
  );

  const handleApplyBlockType = useCallback(
    (type: WritingBlockType) => {
      if (type === "divider") {
        const targetId =
          focusedBlockId ??
          activeManuscript.blocks[activeManuscript.blocks.length - 1]?.id ??
          null;
        const divId = handleInsertBlockAfter(targetId, "divider");
        handleInsertBlockAfter(divId, "paragraph");
        return;
      }

      const targetId = focusedBlockId ?? activeManuscript.blocks[0]?.id;
      if (!targetId) {
        const createdId = handleInsertBlockAfter(null, type);
        window.setTimeout(() => blockRefs.current[createdId]?.focus(), 20);
        return;
      }

      const targetBlock = activeManuscript.blocks.find((b) => b.id === targetId);
      if (targetBlock?.type === "divider") {
        const createdId = handleInsertBlockAfter(targetId, type);
        window.setTimeout(() => blockRefs.current[createdId]?.focus(), 20);
        return;
      }

      handleUpdateBlock(targetId, {
        type,
        checked: type === "checklist" ? Boolean(targetBlock?.checked) : undefined,
      });
      window.setTimeout(() => blockRefs.current[targetId]?.focus(), 20);
    },
    [
      focusedBlockId,
      activeManuscript.blocks,
      handleInsertBlockAfter,
      handleUpdateBlock,
    ]
  );

  const handleCycleCover = useCallback(() => {
    const idx = COVER_PRESETS.findIndex(
      (c) => c.id === activeManuscript.coverPreset
    );
    const next = COVER_PRESETS[(idx + 1) % COVER_PRESETS.length];
    handleUpdateManuscript({ coverPreset: next.id });
  }, [activeManuscript.coverPreset, handleUpdateManuscript]);

  const handleCreateBlank = useCallback(() => {
    const fresh = createBlankManuscript();
    if (isSimulation) {
      setSimManuscripts((prev) => [fresh, ...prev]);
      setActiveSimId(fresh.id);
    } else {
      setScratchDraft(fresh);
      setActiveLocalId(null);
    }
    setEditorMode("edit");
    setFocusedBlockId(fresh.blocks[0]?.id ?? null);
    window.setTimeout(() => titleInputRef.current?.focus(), 40);
  }, [isSimulation]);

  const handleApplyTemplate = useCallback(
    (tpl: WritingTemplate) => {
      const now = new Date().toISOString();
      const actor = getCurrentSession()?.name || "Penulis";
      const created: WritingManuscript = {
        id: createWritingId("ms"),
        title: tpl.name,
        subtitle: tpl.subtitle,
        authorOrClient: actor,
        category: tpl.category,
        status: "Draft",
        coverPreset: tpl.coverPreset,
        tags: [...tpl.tags],
        blocks: tpl.blocks.map((b) =>
          createBlock(b.type, b.text, Boolean(b.checked))
        ),
        comments: [],
        createdAt: now,
        updatedAt: now,
      };

      if (isSimulation) {
        setSimManuscripts((prev) => [created, ...prev]);
        setActiveSimId(created.id);
      } else {
        store.upsertManuscript(created);
        setActiveLocalId(created.id);
      }
      setEditorMode("edit");
      setFocusedBlockId(created.blocks[0]?.id ?? null);
      flashNotice(`Template "${tpl.name}" siap disunting.`);
    },
    [isSimulation, store, flashNotice]
  );

  const handleDuplicateManuscript = useCallback(
    (ms: WritingManuscript) => {
      const now = new Date().toISOString();
      const copy: WritingManuscript = {
        ...ms,
        id: createWritingId("ms"),
        title: `${ms.title.trim() || "Naskah"} (Salinan)`,
        status: "Draft",
        blocks: ms.blocks.map((b) => ({ ...b, id: createWritingId("blk") })),
        comments: [],
        createdAt: now,
        updatedAt: now,
      };
      if (isSimulation) {
        setSimManuscripts((prev) => [copy, ...prev]);
        setActiveSimId(copy.id);
      } else {
        store.upsertManuscript(copy);
        setActiveLocalId(copy.id);
      }
      flashNotice("Salinan naskah dibuat.");
    },
    [isSimulation, store, flashNotice]
  );

  const handleDeleteManuscript = useCallback(
    (id: string) => {
      if (isSimulation) {
        setSimManuscripts((prev) => {
          const next = prev.filter((m) => m.id !== id);
          if (activeSimId === id) {
            setActiveSimId(next[0]?.id ?? "");
          }
          return next;
        });
      } else {
        store.deleteManuscript(id);
        if (activeLocalId === id) {
          const remaining = store.manuscripts.filter((m) => m.id !== id);
          if (remaining.length > 0) {
            setActiveLocalId(remaining[0].id);
          } else {
            setActiveLocalId(null);
            setScratchDraft(createBlankManuscript());
          }
        }
      }
      flashNotice("Naskah dihapus.");
    },
    [isSimulation, activeSimId, store, activeLocalId, flashNotice]
  );

  const handleJumpToHeading = useCallback((blockId: string) => {
    setFocusedBlockId(blockId);
    const domEl = document.getElementById(`block-${blockId}`);
    if (domEl) {
      domEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.setTimeout(() => {
      blockRefs.current[blockId]?.focus();
    }, 150);
  }, []);

  const handleAddComment = useCallback(
    (text: string) => {
      const author = getCurrentSession()?.name || "Editor";
      const newCmt = {
        id: createWritingId("cmt"),
        author,
        text,
        resolved: false,
        createdAt: new Date().toISOString(),
      };
      commitManuscript((prev) => ({
        ...prev,
        comments: [newCmt, ...prev.comments],
      }));
    },
    [commitManuscript]
  );

  const handleToggleResolveComment = useCallback(
    (commentId: string) => {
      commitManuscript((prev) => ({
        ...prev,
        comments: prev.comments.map((c) =>
          c.id === commentId ? { ...c, resolved: !c.resolved } : c
        ),
      }));
    },
    [commitManuscript]
  );

  const handleDeleteComment = useCallback(
    (commentId: string) => {
      commitManuscript((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
    },
    [commitManuscript]
  );

  const handleCopyMarkdown = useCallback(() => {
    const md = manuscriptToMarkdown(activeManuscript);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(md)
        .then(() => {
          setCopiedMarkdown(true);
          flashNotice("Naskah Markdown disalin ke clipboard.");
        })
        .catch(() => {
          flashNotice("Tidak dapat mengakses clipboard browser.");
        });
    }
  }, [activeManuscript, flashNotice]);

  const handleDownloadMarkdown = useCallback(() => {
    const md = manuscriptToMarkdown(activeManuscript);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (activeManuscript.title.trim() || "naskah")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "naskah"}.md`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice("Naskah diunduh dalam format Markdown (.md).");
  }, [activeManuscript, flashNotice]);

  const handleResetSimulation = useCallback(() => {
    const fresh = createWritingSimulationBundle();
    setSimManuscripts(fresh);
    setActiveSimId(fresh[0]?.id ?? "");
    setEditorMode("edit");
    flashNotice("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  }, [flashNotice]);

  const savedLabel = isSimulation
    ? "Draf tersimpan di simulasi"
    : isPersistedLocal
      ? `Tersimpan lokal · ${formatWritingTime(activeManuscript.updatedAt)}`
      : "Draf kosong belum tersimpan";

  // Register AppShell sections
  useShellSections([
    {
      id: "writing-editor",
      label: "Editor Naskah",
      active: editorMode === "edit" && !showLeftDrawer,
      onSelect: () => {
        setEditorMode("edit");
        setShowLeftDrawer(false);
      },
    },
    {
      id: "writing-read",
      label: "Mode Baca",
      active: editorMode === "read",
      onSelect: () => setEditorMode("read"),
    },
    {
      id: "writing-list",
      label: `Daftar Naskah (${manuscripts.length})`,
      active: showLeftDrawer,
      onSelect: () => setShowLeftDrawer((v) => !v),
    },
    {
      id: "writing-templates",
      label: "Template Naskah",
      active: isTemplatesOpen,
      onSelect: () => setIsTemplatesOpen(true),
    },
  ]);

  return (
    <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
      {/* Floating ShellHeader Icon Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="inline-flex items-center gap-1 h-[46px] p-1 rounded-full liquid-glass-header-pill"
        >
          <button
            type="button"
            onClick={handleCreateBlank}
            title="Buat naskah baru"
            aria-label="Buat naskah baru"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            title="Katalog template naskah"
            aria-label="Katalog template naskah"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <LayoutTemplate className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            title="Unduh Markdown (.md)"
            aria-label="Unduh Markdown (.md)"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </ShellHeader>

      {/* Workspace Top Bar */}
      <header className="shrink-0 border-b border-border bg-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h1 className="text-base font-semibold tracking-tight text-foreground whitespace-nowrap">
              Writing Workspace
            </h1>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {isSimulation
                ? "Pratinjau Simulasi di memori · tidak menulis ke penyimpanan lokal"
                : "Tersimpan secara lokal di browser ini · belum tersinkron ke server"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Dual Data Mode Switcher */}
          <div
            role="group"
            aria-label="Mode sumber data naskah"
            className="inline-flex items-center p-0.5 rounded-lg border border-border bg-muted/50"
          >
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                !isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              Data Lokal
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              Pratinjau Simulasi
            </button>
          </div>

          {isSimulation && (
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Simulasi
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            Template
          </button>

          <button
            type="button"
            onClick={handleCreateBlank}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Naskah Baru
          </button>
        </div>
      </header>

      {/* T02 Editor Formatting Toolbar */}
      <WritingEditorToolbar
        activeBlockType={activeBlockType}
        editorMode={editorMode}
        coverPreset={activeManuscript.coverPreset}
        showLeftDrawer={showLeftDrawer}
        showRightRail={showRightRail}
        copiedMarkdown={copiedMarkdown}
        savedLabel={savedLabel}
        onApplyBlockType={handleApplyBlockType}
        onCycleCover={handleCycleCover}
        onToggleEditorMode={() =>
          setEditorMode((m) => (m === "edit" ? "read" : "edit"))
        }
        onToggleLeftDrawer={() => setShowLeftDrawer((v) => !v)}
        onToggleRightRail={() => setShowRightRail((v) => !v)}
        onCopyMarkdown={handleCopyMarkdown}
        onDownloadMarkdown={handleDownloadMarkdown}
      />

      {/* Inline Notice */}
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="shrink-0 px-5 py-1.5 border-b border-border bg-muted/40 text-xs text-foreground flex items-center justify-between gap-2"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
          >
            Tutup
          </button>
        </div>
      )}

      {/* T02 Main Body: Optional Left Manuscripts Drawer + Centered Document Canvas + Optional Right Outline & Comments Rail */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {showLeftDrawer && (
          <WritingManuscriptsDrawer
            manuscripts={manuscripts}
            activeId={activeManuscript.id}
            onSelect={(id) => {
              if (isSimulation) setActiveSimId(id);
              else setActiveLocalId(id);
              setFocusedBlockId(null);
            }}
            onCreateNew={handleCreateBlank}
            onDuplicate={handleDuplicateManuscript}
            onDelete={handleDeleteManuscript}
            onOpenTemplates={() => setIsTemplatesOpen(true)}
          />
        )}

        <WritingBlockCanvas
          manuscript={activeManuscript}
          stats={stats}
          editorMode={editorMode}
          focusedBlockId={focusedBlockId}
          blockRefs={blockRefs}
          titleInputRef={titleInputRef}
          onFocusBlock={setFocusedBlockId}
          onUpdateManuscript={handleUpdateManuscript}
          onUpdateBlock={handleUpdateBlock}
          onInsertBlockAfter={handleInsertBlockAfter}
          onRemoveBlock={handleRemoveBlock}
          onMoveBlock={handleMoveBlock}
          onSetCoverPreset={(preset: WritingCoverPresetId) =>
            handleUpdateManuscript({ coverPreset: preset })
          }
        />

        {showRightRail && (
          <div className="hidden md:flex min-h-0">
            <WritingOutlinePanel
              headings={headings}
              comments={activeManuscript.comments}
              stats={stats}
              focusedBlockId={focusedBlockId}
              onJumpToHeading={handleJumpToHeading}
              onAddComment={handleAddComment}
              onToggleResolveComment={handleToggleResolveComment}
              onDeleteComment={handleDeleteComment}
            />
          </div>
        )}
      </div>

      {/* Public Templates Modal */}
      <WritingTemplatesModal
        open={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />
    </div>
  );
}
