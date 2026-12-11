import React, { useState } from "react";
import {
  CheckCircle2,
  ListTree,
  MessageSquare,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  OutlineHeadingItem,
  WritingComment,
  WritingStats,
} from "../types";
import { formatWritingDate, formatWritingTime } from "../writingWorkspaceUtils";

interface WritingOutlinePanelProps {
  headings: OutlineHeadingItem[];
  comments: WritingComment[];
  stats: WritingStats;
  focusedBlockId: string | null;
  onJumpToHeading: (blockId: string) => void;
  onAddComment: (text: string) => void;
  onToggleResolveComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
}

export function WritingOutlinePanel({
  headings,
  comments,
  stats,
  focusedBlockId,
  onJumpToHeading,
  onAddComment,
  onToggleResolveComment,
  onDeleteComment,
}: WritingOutlinePanelProps) {
  const [tab, setTab] = useState<"outline" | "comments">("outline");
  const [commentInput, setCommentInput] = useState("");

  const openCommentCount = comments.filter((c) => !c.resolved).length;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    onAddComment(commentInput.trim());
    setCommentInput("");
  };

  return (
    <aside
      aria-label="Outline dan komentar naskah"
      className="w-full lg:w-[290px] shrink-0 border-l border-border bg-card flex flex-col h-full min-h-0"
    >
      {/* Rail Tabs */}
      <div className="shrink-0 px-3 pt-2.5 border-b border-border flex items-center gap-4 text-xs">
        <button
          type="button"
          onClick={() => setTab("outline")}
          className={cn(
            "pb-2.5 inline-flex items-center gap-1.5 font-medium border-b-2 transition-colors whitespace-nowrap tabular-nums",
            tab === "outline"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ListTree className="w-3.5 h-3.5" />
          Outline ({headings.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("comments")}
          className={cn(
            "pb-2.5 inline-flex items-center gap-1.5 font-medium border-b-2 transition-colors whitespace-nowrap tabular-nums",
            tab === "comments"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Komentar ({openCommentCount})
        </button>
      </div>

      {/* Rail Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {tab === "outline" ? (
          <>
            {headings.length === 0 ? (
              <div className="rounded-lg border border-border bg-background p-3.5 space-y-1.5">
                <p className="text-xs font-medium text-foreground">
                  Outline otomatis belum terbentuk
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Tambahkan blok H1, H2, atau H3 melalui toolbar editor. Struktur subjudul akan muncul di sini untuk melompat cepat antar bagian.
                </p>
              </div>
            ) : (
              <nav aria-label="Daftar isi naskah" className="space-y-0.5">
                {headings.map((item) => {
                  const isActive = focusedBlockId === item.blockId;
                  return (
                    <button
                      key={item.blockId}
                      type="button"
                      onClick={() => onJumpToHeading(item.blockId)}
                      className={cn(
                        "w-full text-left py-1.5 px-2 rounded-md text-xs transition-colors line-clamp-2",
                        item.level === 2 && "pl-4",
                        item.level === 3 && "pl-7 text-[11px]",
                        isActive
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      {item.text}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Quiet Real Document Summary */}
            <dl className="pt-3 border-t border-border grid grid-cols-2 gap-2.5 text-[11px]">
              <div>
                <dt className="text-muted-foreground">Jumlah Kata</dt>
                <dd className="font-semibold text-foreground tabular-nums mt-0.5">
                  {stats.words}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Estimasi Baca</dt>
                <dd className="font-semibold text-foreground tabular-nums mt-0.5">
                  {stats.readingMinutes > 0 ? `${stats.readingMinutes} menit` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Subjudul</dt>
                <dd className="font-semibold text-foreground tabular-nums mt-0.5">
                  {stats.headingCount}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Blok Konten</dt>
                <dd className="font-semibold text-foreground tabular-nums mt-0.5">
                  {stats.blockCount}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <div className="space-y-3">
            <form onSubmit={handleSubmitComment} className="space-y-2">
              <textarea
                rows={2}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Tambahkan catatan suntingan atau pengingat revisi..."
                aria-label="Tulis komentar editor"
                className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                className="w-full h-8 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                Tambah Komentar
              </button>
            </form>

            {comments.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                Belum ada komentar pada naskah ini.
              </p>
            ) : (
              <div className="space-y-2">
                {comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className={cn(
                      "rounded-lg border border-border bg-background p-3 space-y-1.5 text-xs",
                      cmt.resolved && "opacity-65"
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground truncate">
                        {cmt.author}
                      </span>
                      <span className="tabular-nums whitespace-nowrap shrink-0">
                        {formatWritingDate(cmt.createdAt)}{" "}
                        {formatWritingTime(cmt.createdAt)}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "text-foreground/90 leading-relaxed",
                        cmt.resolved && "line-through text-muted-foreground"
                      )}
                    >
                      {cmt.text}
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => onToggleResolveComment(cmt.id)}
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                      >
                        {cmt.resolved ? (
                          <>
                            <RotateCcw className="w-3 h-3" />
                            Buka lagi
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            Selesai
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteComment(cmt.id)}
                        aria-label="Hapus komentar"
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
