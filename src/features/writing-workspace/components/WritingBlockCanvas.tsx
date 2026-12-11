import React, { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WritingBlock,
  WritingBlockType,
  WritingCategory,
  WritingCoverPresetId,
  WritingManuscript,
  WritingStats,
  WritingStatus,
} from "../types";
import {
  COVER_PRESETS,
  WRITING_CATEGORIES,
  WRITING_STATUSES,
  formatWritingDate,
} from "../writingWorkspaceUtils";

interface WritingBlockCanvasProps {
  manuscript: WritingManuscript;
  stats: WritingStats;
  editorMode: "edit" | "read";
  focusedBlockId: string | null;
  blockRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>;
  titleInputRef: React.RefObject<HTMLInputElement | null>;
  onFocusBlock: (blockId: string) => void;
  onUpdateManuscript: (patch: Partial<WritingManuscript>) => void;
  onUpdateBlock: (blockId: string, patch: Partial<WritingBlock>) => void;
  onInsertBlockAfter: (afterBlockId: string | null, type?: WritingBlockType) => string;
  onRemoveBlock: (blockId: string) => void;
  onMoveBlock: (blockId: string, direction: "up" | "down") => void;
  onSetCoverPreset: (preset: WritingCoverPresetId) => void;
}

function AutoGrowTextarea({
  value,
  onChange,
  onFocus,
  onKeyDown,
  placeholder,
  className,
  textareaRef,
  ariaLabel,
}: {
  value: string;
  onChange: (val: string) => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder: string;
  className: string;
  textareaRef: (el: HTMLTextAreaElement | null) => void;
  ariaLabel: string;
}) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = internalRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={(el) => {
        internalRef.current = el;
        textareaRef(el);
      }}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={cn(
        "w-full bg-transparent resize-none overflow-hidden focus:outline-none",
        className
      )}
    />
  );
}

export function WritingBlockCanvas({
  manuscript,
  stats,
  editorMode,
  focusedBlockId,
  blockRefs,
  titleInputRef,
  onFocusBlock,
  onUpdateManuscript,
  onUpdateBlock,
  onInsertBlockAfter,
  onRemoveBlock,
  onMoveBlock,
  onSetCoverPreset,
}: WritingBlockCanvasProps) {
  const coverConfig =
    COVER_PRESETS.find((c) => c.id === manuscript.coverPreset) ??
    COVER_PRESETS[0];

  // Track numbered list indices cleanly
  let numberedCounter = 0;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-background">
      {/* Optional T02 Editorial Cover Strip */}
      {manuscript.coverPreset !== "none" && (
        <div
          className={cn(
            "relative h-28 sm:h-36 w-full border-b border-border transition-colors",
            coverConfig.className
          )}
        >
          {editorMode === "edit" && (
            <div className="absolute right-4 bottom-3 flex items-center gap-1 rounded-lg border border-border/80 bg-card/90 backdrop-blur px-2 py-1">
              {COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSetCoverPreset(preset.id)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap",
                    manuscript.coverPreset === preset.id
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {preset.id === "none" ? "Hapus" : preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Centered Editorial Page Column */}
      <article className="max-w-[740px] mx-auto px-5 sm:px-10 py-8 sm:py-10 space-y-6">
        {/* Title & Subtitle */}
        <header className="space-y-3 pb-5 border-b border-border">
          {editorMode === "edit" ? (
            <>
              <input
                ref={titleInputRef}
                type="text"
                value={manuscript.title}
                onChange={(e) => onUpdateManuscript({ title: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const firstId = manuscript.blocks[0]?.id;
                    if (firstId) blockRefs.current[firstId]?.focus();
                  }
                }}
                placeholder="Judul naskah..."
                aria-label="Judul naskah"
                className="w-full bg-transparent text-2xl sm:text-3xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
              />
              <input
                type="text"
                value={manuscript.subtitle}
                onChange={(e) =>
                  onUpdateManuscript({ subtitle: e.target.value })
                }
                placeholder="Subjudul singkat atau ringkasan pembuka (opsional)..."
                aria-label="Subjudul naskah"
                className="w-full bg-transparent text-sm sm:text-base text-muted-foreground placeholder:text-muted-foreground/50 focus:outline-none"
              />
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground leading-tight">
                {manuscript.title.trim() || "Naskah Tanpa Judul"}
              </h1>
              {manuscript.subtitle.trim() && (
                <p className="text-base text-muted-foreground leading-relaxed">
                  {manuscript.subtitle}
                </p>
              )}
            </>
          )}

          {/* Quiet Unboxed Metadata Strip (Zero static pills) */}
          <div className="pt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
            {editorMode === "edit" ? (
              <>
                <select
                  value={manuscript.category}
                  onChange={(e) =>
                    onUpdateManuscript({
                      category: e.target.value as WritingCategory,
                    })
                  }
                  aria-label="Kategori naskah"
                  className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
                >
                  {WRITING_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">·</span>
                <select
                  value={manuscript.status}
                  onChange={(e) =>
                    onUpdateManuscript({
                      status: e.target.value as WritingStatus,
                    })
                  }
                  aria-label="Status naskah"
                  className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
                >
                  {WRITING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">·</span>
                <input
                  type="text"
                  value={manuscript.authorOrClient}
                  onChange={(e) =>
                    onUpdateManuscript({ authorOrClient: e.target.value })
                  }
                  placeholder="Penulis / Klien"
                  aria-label="Penulis atau klien"
                  className="w-36 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:underline"
                />
              </>
            ) : (
              <>
                <span className="font-medium text-foreground">
                  {manuscript.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{manuscript.status}</span>
                {manuscript.authorOrClient.trim() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{manuscript.authorOrClient}</span>
                  </>
                )}
              </>
            )}

            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatWritingDate(manuscript.updatedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {stats.words} kata
              {stats.readingMinutes > 0
                ? ` (${stats.readingMinutes} mnt baca)`
                : ""}
            </span>
          </div>
        </header>

        {/* T02 Content Blocks */}
        <div className="space-y-3">
          {manuscript.blocks.map((block, index) => {
            if (block.type === "numbered") {
              numberedCounter += 1;
            } else {
              numberedCounter = 0;
            }
            const currentNumber = numberedCounter;
            const isFocused = focusedBlockId === block.id;

            if (editorMode === "read") {
              if (block.type === "divider") {
                return (
                  <hr key={block.id} className="my-6 border-border" />
                );
              }
              if (block.type === "h1") {
                return (
                  <h2
                    key={block.id}
                    id={`block-${block.id}`}
                    className="pt-4 text-2xl font-semibold tracking-tight text-foreground"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "h2") {
                return (
                  <h3
                    key={block.id}
                    id={`block-${block.id}`}
                    className="pt-3 text-xl font-semibold tracking-tight text-foreground"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "h3") {
                return (
                  <h4
                    key={block.id}
                    id={`block-${block.id}`}
                    className="pt-2 text-base font-semibold text-foreground"
                  >
                    {block.text}
                  </h4>
                );
              }
              if (block.type === "quote") {
                return (
                  <blockquote
                    key={block.id}
                    className="my-3 rounded-lg border border-border bg-muted/35 px-4 py-3 text-sm sm:text-[15px] italic text-foreground/90 leading-relaxed"
                  >
                    “{block.text}”
                  </blockquote>
                );
              }
              if (block.type === "bullet") {
                return (
                  <div
                    key={block.id}
                    className="flex items-start gap-2.5 pl-2 text-[15px] leading-relaxed text-foreground/90"
                  >
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-foreground/60 shrink-0" />
                    <span>{block.text}</span>
                  </div>
                );
              }
              if (block.type === "numbered") {
                return (
                  <div
                    key={block.id}
                    className="flex items-start gap-2.5 pl-1 text-[15px] leading-relaxed text-foreground/90"
                  >
                    <span className="w-5 text-right text-xs font-medium text-muted-foreground tabular-nums pt-1 shrink-0">
                      {currentNumber}.
                    </span>
                    <span>{block.text}</span>
                  </div>
                );
              }
              if (block.type === "checklist") {
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() =>
                      onUpdateBlock(block.id, { checked: !block.checked })
                    }
                    className="w-full text-left flex items-start gap-2.5 pl-1 text-[15px] leading-relaxed text-foreground/90"
                  >
                    {block.checked ? (
                      <CheckSquare className="w-4 h-4 mt-1 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 mt-1 text-muted-foreground shrink-0" />
                    )}
                    <span
                      className={cn(
                        block.checked && "line-through text-muted-foreground"
                      )}
                    >
                      {block.text}
                    </span>
                  </button>
                );
              }
              return (
                <p
                  key={block.id}
                  className="text-[15px] leading-[1.75] text-foreground/90 whitespace-pre-wrap"
                >
                  {block.text}
                </p>
              );
            }

            // EDIT MODE BLOCK
            const handleBlockKeyDown = (
              e: React.KeyboardEvent<HTMLTextAreaElement>
            ) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                const nextType: WritingBlockType =
                  block.type === "bullet" ||
                  block.type === "numbered" ||
                  block.type === "checklist"
                    ? block.type
                    : "paragraph";
                const newId = onInsertBlockAfter(block.id, nextType);
                window.setTimeout(() => {
                  blockRefs.current[newId]?.focus();
                }, 20);
              } else if (
                e.key === "Backspace" &&
                block.text === "" &&
                manuscript.blocks.length > 1
              ) {
                e.preventDefault();
                const prevBlock = manuscript.blocks[index - 1];
                onRemoveBlock(block.id);
                if (prevBlock) {
                  window.setTimeout(() => {
                    blockRefs.current[prevBlock.id]?.focus();
                  }, 20);
                }
              }
            };

            const textStyleByType: Record<WritingBlockType, string> = {
              h1: "text-2xl font-semibold tracking-tight text-foreground leading-snug pt-3",
              h2: "text-xl font-semibold tracking-tight text-foreground leading-snug pt-2",
              h3: "text-base font-semibold text-foreground leading-snug pt-1",
              paragraph: "text-[15px] leading-[1.7] text-foreground",
              bullet: "text-[15px] leading-[1.65] text-foreground",
              numbered: "text-[15px] leading-[1.65] text-foreground",
              checklist: cn(
                "text-[15px] leading-[1.65] text-foreground",
                block.checked && "line-through text-muted-foreground"
              ),
              quote: "text-sm sm:text-[15px] italic leading-relaxed text-foreground/90",
              divider: "",
            };

            const placeholderByType: Record<WritingBlockType, string> = {
              h1: "Judul bagian utama (H1)...",
              h2: "Subjudul bagian (H2)...",
              h3: "Sub-bagian (H3)...",
              paragraph:
                index === 0
                  ? "Mulai menulis di sini... Tekan Enter untuk blok baru atau pilih format di toolbar."
                  : "Tulis paragraf...",
              bullet: "Butir daftar...",
              numbered: "Langkah bernomor...",
              checklist: "Item daftar periksa...",
              quote: "Tulis kutipan atau catatan penekanan...",
              divider: "",
            };

            return (
              <div
                key={block.id}
                id={`block-${block.id}`}
                className={cn(
                  "group relative rounded-lg px-2 py-1 -mx-2 transition-colors",
                  isFocused && "bg-muted/30"
                )}
              >
                <div className="flex items-start gap-2">
                  {/* Block leading affordance */}
                  {block.type === "bullet" && (
                    <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-foreground/60 shrink-0" />
                  )}
                  {block.type === "numbered" && (
                    <span className="w-5 text-right text-xs font-medium text-muted-foreground tabular-nums pt-1.5 shrink-0">
                      {currentNumber}.
                    </span>
                  )}
                  {block.type === "checklist" && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBlock(block.id, { checked: !block.checked })
                      }
                      aria-label="Ubah status selesai checklist"
                      className="mt-1 text-muted-foreground hover:text-foreground shrink-0"
                    >
                      {block.checked ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  {/* Block body */}
                  <div
                    className={cn(
                      "flex-1 min-w-0",
                      block.type === "quote" &&
                        "rounded-lg border border-border bg-muted/35 px-3.5 py-2.5"
                    )}
                  >
                    {block.type === "divider" ? (
                      <div
                        onClick={() => onFocusBlock(block.id)}
                        className="py-3 cursor-pointer"
                      >
                        <hr className="border-border" />
                      </div>
                    ) : (
                      <AutoGrowTextarea
                        value={block.text}
                        onChange={(val) => onUpdateBlock(block.id, { text: val })}
                        onFocus={() => onFocusBlock(block.id)}
                        onKeyDown={handleBlockKeyDown}
                        placeholder={placeholderByType[block.type]}
                        className={cn(
                          textStyleByType[block.type],
                          "placeholder:text-muted-foreground/50"
                        )}
                        textareaRef={(el) => {
                          blockRefs.current[block.id] = el;
                        }}
                        ariaLabel={`Blok ${block.type} nomor ${index + 1}`}
                      />
                    )}
                  </div>

                  {/* Subtle inline block controls */}
                  <div
                    className={cn(
                      "flex items-center gap-0.5 shrink-0 pt-0.5 transition-opacity",
                      isFocused
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                    )}
                  >
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveBlock(block.id, "up")}
                      title="Pindah ke atas"
                      aria-label="Pindah blok ke atas"
                      className="h-6 w-6 inline-flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === manuscript.blocks.length - 1}
                      onClick={() => onMoveBlock(block.id, "down")}
                      title="Pindah ke bawah"
                      aria-label="Pindah blok ke bawah"
                      className="h-6 w-6 inline-flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBlock(block.id)}
                      title="Hapus blok"
                      aria-label="Hapus blok"
                      className="h-6 w-6 inline-flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Insert Block Row at Bottom (Edit mode) */}
        {editorMode === "edit" && (
          <div className="pt-4 border-t border-border/60 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground mr-1">
              Tambah blok:
            </span>
            {(
              [
                { type: "paragraph", label: "Paragraf" },
                { type: "h2", label: "Subjudul" },
                { type: "bullet", label: "Daftar" },
                { type: "checklist", label: "Checklist" },
                { type: "quote", label: "Kutipan" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.type}
                type="button"
                onClick={() => {
                  const lastId =
                    manuscript.blocks[manuscript.blocks.length - 1]?.id ?? null;
                  const newId = onInsertBlockAfter(lastId, btn.type);
                  window.setTimeout(() => {
                    blockRefs.current[newId]?.focus();
                  }, 20);
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-card text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
              >
                <Plus className="w-3 h-3" />
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
