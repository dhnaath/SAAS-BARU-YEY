import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { DesignPage } from "../types";

interface PageThumbnailsRailProps {
  pages: DesignPage[];
  pageWidth: number;
  pageHeight: number;
  activePageId: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, direction: "up" | "down") => void;
}

export function PageThumbnailsRail({
  pages,
  pageWidth,
  pageHeight,
  activePageId,
  isOpenMobile,
  onCloseMobile,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
}: PageThumbnailsRailProps) {
  const thumbWidth = 152;
  const scale = thumbWidth / pageWidth;
  const thumbHeight = Math.max(54, Math.round(pageHeight * scale));

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Daftar Thumbnail Halaman"
      className={`${
        isOpenMobile
          ? "fixed inset-0 z-40 flex flex-col bg-card"
          : "hidden md:flex md:flex-col"
      } md:static md:inset-auto md:z-auto md:w-[210px] md:shrink-0 md:border-r md:border-border md:bg-card/50 h-full overflow-hidden`}
    >
      {/* Header */}
      <div className="px-3 py-2.5 border-b border-border bg-card flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-foreground">
          Halaman ({pages.length})
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddPage}
            title="Tambah Halaman"
            aria-label="Tambah Halaman"
            className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3" />
            Baru
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup daftar halaman"
            className="md:hidden size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Page Thumbnails */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;

          return (
            <div
              key={page.id}
              className={`rounded-xl border p-2 space-y-2 transition-colors ${
                isActive
                  ? "border-primary bg-primary/[0.06] shadow-2xs"
                  : "border-border bg-card hover:bg-muted/40"
              }`}
            >
              {/* Miniature Stage Preview */}
              <button
                type="button"
                onClick={() => {
                  onSelectPage(page.id);
                  onCloseMobile();
                }}
                aria-label={`Pilih ${page.title}`}
                aria-current={isActive ? "page" : undefined}
                className="w-full flex justify-center focus:outline-none cursor-pointer"
              >
                <div
                  className="relative overflow-hidden rounded-md border border-border/80 shadow-2xs shrink-0"
                  style={{
                    width: `${thumbWidth}px`,
                    height: `${thumbHeight}px`,
                    backgroundColor: page.background,
                  }}
                >
                  <div
                    className="origin-top-left pointer-events-none select-none"
                    style={{
                      width: `${pageWidth}px`,
                      height: `${pageHeight}px`,
                      transform: `scale(${scale})`,
                    }}
                  >
                    {page.objects
                      .filter((o) => !o.hidden)
                      .map((obj) => (
                        <div
                          key={obj.id}
                          style={{
                            position: "absolute",
                            left: `${obj.x}px`,
                            top: `${obj.y}px`,
                            width: `${obj.width}px`,
                            height: `${obj.height}px`,
                            transform: obj.rotation
                              ? `rotate(${obj.rotation}deg)`
                              : undefined,
                            opacity: (obj.opacity ?? 100) / 100,
                            backgroundColor:
                              obj.fill === "transparent" ? undefined : obj.fill,
                            border:
                              obj.strokeWidth > 0 && obj.stroke !== "transparent"
                                ? `${obj.strokeWidth}px solid ${obj.stroke}`
                                : undefined,
                            borderRadius:
                              obj.type === "circle"
                                ? "9999px"
                                : `${obj.borderRadius}px`,
                            color: obj.textColor || "#0f172a",
                            fontSize: `${obj.fontSize ?? 16}px`,
                            fontWeight:
                              obj.fontWeight === "bold"
                                ? 700
                                : obj.fontWeight === "semibold"
                                ? 600
                                : 400,
                            textAlign: obj.textAlign || "left",
                            padding:
                              obj.type === "text"
                                ? "2px"
                                : obj.type === "badge"
                                ? "0 8px"
                                : "12px",
                            display: obj.type === "badge" ? "flex" : "block",
                            alignItems:
                              obj.type === "badge" ? "center" : undefined,
                            justifyContent:
                              obj.type === "badge"
                                ? obj.textAlign === "right"
                                  ? "flex-end"
                                  : obj.textAlign === "left"
                                  ? "flex-start"
                                  : "center"
                                : undefined,
                            overflow: "hidden",
                            whiteSpace: "pre-wrap",
                            lineHeight: 1.25,
                          }}
                        >
                          {obj.text}
                        </div>
                      ))}
                  </div>
                </div>
              </button>

              {/* Page Title & Reorder / Duplicate / Delete Controls */}
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage(page.id);
                    onCloseMobile();
                  }}
                  className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                >
                  <span className="font-mono font-semibold text-muted-foreground tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-foreground truncate">
                    {page.title}
                  </span>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMovePage(page.id, "up")}
                    title="Pindah ke atas"
                    aria-label={`Pindah ${page.title} ke atas`}
                    className="size-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === pages.length - 1}
                    onClick={() => onMovePage(page.id, "down")}
                    title="Pindah ke bawah"
                    aria-label={`Pindah ${page.title} ke bawah`}
                    className="size-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicatePage(page.id)}
                    title="Duplikat halaman"
                    aria-label={`Duplikat ${page.title}`}
                    className="size-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                  >
                    <Copy className="size-3" />
                  </button>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeletePage(page.id)}
                      title="Hapus halaman"
                      aria-label={`Hapus ${page.title}`}
                      className="size-5 rounded flex items-center justify-center text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
