import React from "react";
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Eye,
  Heading1,
  Heading2,
  Heading3,
  Image,
  List,
  ListOrdered,
  Minus,
  PanelLeft,
  PanelRight,
  Pilcrow,
  Quote,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WritingBlockType, WritingCoverPresetId } from "../types";

interface WritingEditorToolbarProps {
  activeBlockType: WritingBlockType | null;
  editorMode: "edit" | "read";
  coverPreset: WritingCoverPresetId;
  showLeftDrawer: boolean;
  showRightRail: boolean;
  copiedMarkdown: boolean;
  savedLabel: string;
  onApplyBlockType: (type: WritingBlockType) => void;
  onCycleCover: () => void;
  onToggleEditorMode: () => void;
  onToggleLeftDrawer: () => void;
  onToggleRightRail: () => void;
  onCopyMarkdown: () => void;
  onDownloadMarkdown: () => void;
}

const BLOCK_TOOLS: Array<{
  type: WritingBlockType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "paragraph", label: "Paragraf", icon: Pilcrow },
  { type: "h1", label: "Judul H1", icon: Heading1 },
  { type: "h2", label: "Subjudul H2", icon: Heading2 },
  { type: "h3", label: "Subjudul H3", icon: Heading3 },
  { type: "bullet", label: "Daftar Poin", icon: List },
  { type: "numbered", label: "Daftar Bernomor", icon: ListOrdered },
  { type: "checklist", label: "Checklist", icon: CheckSquare },
  { type: "quote", label: "Kutipan", icon: Quote },
  { type: "divider", label: "Garis Pemisah", icon: Minus },
];

export function WritingEditorToolbar({
  activeBlockType,
  editorMode,
  coverPreset,
  showLeftDrawer,
  showRightRail,
  copiedMarkdown,
  savedLabel,
  onApplyBlockType,
  onCycleCover,
  onToggleEditorMode,
  onToggleLeftDrawer,
  onToggleRightRail,
  onCopyMarkdown,
  onDownloadMarkdown,
}: WritingEditorToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Toolbar penyuntingan naskah"
      className="shrink-0 border-b border-border bg-card/85 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2"
    >
      {/* Left: Drawer toggle + Block Formatting Controls */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={onToggleLeftDrawer}
          title={showLeftDrawer ? "Sembunyikan daftar naskah" : "Tampilkan daftar naskah"}
          aria-label={showLeftDrawer ? "Sembunyikan daftar naskah" : "Tampilkan daftar naskah"}
          aria-pressed={showLeftDrawer}
          className={cn(
            "h-8 w-8 inline-flex items-center justify-center rounded-md border text-xs transition-colors shrink-0",
            showLeftDrawer
              ? "border-foreground/30 bg-muted text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <span aria-hidden="true" className="h-4 w-px bg-border mx-1 shrink-0" />

        {BLOCK_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = editorMode === "edit" && activeBlockType === tool.type;
          return (
            <button
              key={tool.type}
              type="button"
              disabled={editorMode === "read"}
              onClick={() => onApplyBlockType(tool.type)}
              title={tool.label}
              aria-label={tool.label}
              className={cn(
                "h-8 w-8 inline-flex items-center justify-center rounded-md text-xs transition-colors shrink-0 disabled:opacity-40 disabled:pointer-events-none",
                isActive
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <span aria-hidden="true" className="h-4 w-px bg-border mx-1 shrink-0" />

        <button
          type="button"
          disabled={editorMode === "read"}
          onClick={onCycleCover}
          title="Ubah atau sembunyikan cover"
          className={cn(
            "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none",
            coverPreset !== "none"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Image className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Cover</span>
        </button>
      </div>

      {/* Right: Saved status + Read/Edit toggle + Export + Outline/Comment rail toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="hidden xl:inline text-[11px] text-muted-foreground tabular-nums mr-1 whitespace-nowrap">
          {savedLabel}
        </span>

        <button
          type="button"
          onClick={onToggleEditorMode}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
        >
          {editorMode === "edit" ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              Mode Baca
            </>
          ) : (
            <>
              <Edit3 className="w-3.5 h-3.5" />
              Kembali Sunting
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCopyMarkdown}
          title="Salin naskah sebagai Markdown"
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
        >
          {copiedMarkdown ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">
            {copiedMarkdown ? "Tersalin" : "Salin"}
          </span>
        </button>

        <button
          type="button"
          onClick={onDownloadMarkdown}
          title="Unduh naskah (.md)"
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">.md</span>
        </button>

        <button
          type="button"
          onClick={onToggleRightRail}
          title={showRightRail ? "Sembunyikan outline & komentar" : "Tampilkan outline & komentar"}
          aria-label={showRightRail ? "Sembunyikan outline & komentar" : "Tampilkan outline & komentar"}
          aria-pressed={showRightRail}
          className={cn(
            "h-8 w-8 inline-flex items-center justify-center rounded-md border text-xs transition-colors shrink-0",
            showRightRail
              ? "border-foreground/30 bg-muted text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
