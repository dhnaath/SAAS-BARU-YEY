import React, { useEffect, useState } from "react";
import {
  Check,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  CollaborationItem,
  CollaborationKind,
  CollaborationPriority,
  CollaborationStage,
  GenericComment,
} from "../types";
import {
  COLLABORATION_STAGES,
  DEFAULT_TEAMS_CATALOG,
  KIND_META,
  PRIORITY_META,
  STAGE_MAP,
  formatTimestamp,
} from "../collaborationPipelineUtils";

interface CollaborationInspectorPanelProps {
  item: CollaborationItem;
  comments: GenericComment[];
  onClose: () => void;
  onMoveStage: (id: string, nextStage: CollaborationStage) => void;
  onUpdateItem: (id: string, updates: Partial<CollaborationItem>) => void;
  onDeleteItem: (id: string) => void;
  onAddComment: (itemId: string, content: string) => void;
  onDeleteComment: (commentId: string) => void;
}

export function CollaborationInspectorPanel({
  item,
  comments,
  onClose,
  onMoveStage,
  onUpdateItem,
  onDeleteItem,
  onAddComment,
  onDeleteComment,
}: CollaborationInspectorPanelProps) {
  const [titleDraft, setTitleDraft] = useState(item.title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [newCheckLabel, setNewCheckLabel] = useState("");
  const [newCollaborator, setNewCollaborator] = useState("");
  const [newComment, setNewComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitleDraft(item.title);
    setTitleError(null);
    setConfirmDelete(false);
  }, [item.id, item.title]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed.length < 3) {
      setTitleError("Judul item kolaborasi minimal 3 karakter.");
      return;
    }
    setTitleError(null);
    if (trimmed !== item.title) {
      onUpdateItem(item.id, { title: trimmed });
    }
  };

  const handleToggleChecklist = (checkId: string) => {
    onUpdateItem(item.id, {
      checklist: item.checklist.map((c) =>
        c.id === checkId ? { ...c, done: !c.done } : c
      ),
    });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckLabel.trim()) return;
    onUpdateItem(item.id, {
      checklist: [
        ...item.checklist,
        { id: `chk-${Date.now()}`, label: newCheckLabel.trim(), done: false },
      ],
    });
    setNewCheckLabel("");
  };

  const handleRemoveChecklist = (checkId: string) => {
    onUpdateItem(item.id, {
      checklist: item.checklist.filter((c) => c.id !== checkId),
    });
  };

  const handleAddCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollaborator.trim();
    if (!trimmed) return;
    if (!item.collaborators.includes(trimmed)) {
      onUpdateItem(item.id, {
        collaborators: [...item.collaborators, trimmed],
      });
    }
    setNewCollaborator("");
  };

  const handleRemoveCollaborator = (name: string) => {
    onUpdateItem(item.id, {
      collaborators: item.collaborators.filter((n) => n !== name),
    });
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    onAddComment(item.id, newComment.trim());
    setNewComment("");
  };

  const stageDef = STAGE_MAP[item.stage];
  const doneChecks = item.checklist.filter((c) => c.done).length;

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-label={`Rincian Kolaborasi: ${item.title}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col border-l border-border bg-card text-foreground shadow-2xl"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`size-2 rounded-full shrink-0 ${stageDef.dotClass}`} />
            <span className="text-xs font-semibold text-foreground truncate">
              Tahap: {stageDef.label}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDelete((v) => !v)}
              title="Hapus item kolaborasi"
              aria-label="Hapus item kolaborasi"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup rincian (Esc)"
              aria-label="Tutup rincian"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Inline Delete Confirmation */}
        {confirmDelete && (
          <div className="flex items-center justify-between gap-2 border-b border-rose-500/30 bg-rose-500/10 px-5 py-2.5 text-xs shrink-0">
            <span className="font-medium text-rose-700 dark:text-rose-300">
              Hapus item kolaborasi ini?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        )}

        {/* Explicit Stage Transition Bar (T04 core user flow: open card -> pick target stage) */}
        <div className="border-b border-border bg-muted/25 px-5 py-3 shrink-0">
          <div className="text-[11px] font-medium text-muted-foreground mb-2">
            Pindahkan ke Tahap Tujuan
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {COLLABORATION_STAGES.map((s) => {
              const active = item.stage === s.stage;
              return (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => onMoveStage(item.id, s.stage)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full shrink-0 ${
                      active ? "bg-background" : s.dotClass
                    }`}
                  />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Details */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
          {/* Editable Title */}
          <div>
            <label htmlFor="collab-inspector-title" className="sr-only">
              Judul Kolaborasi
            </label>
            <input
              id="collab-inspector-title"
              type="text"
              value={titleDraft}
              onChange={(e) => {
                setTitleDraft(e.target.value);
                if (titleError) setTitleError(null);
              }}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 -mx-1.5 text-base font-semibold text-foreground hover:border-border focus:border-border focus:bg-background focus:outline-none"
            />
            {titleError && (
              <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {titleError}
              </p>
            )}
          </div>

          {/* Structured Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-team"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Tim / Kanal
              </label>
              <input
                id="collab-inspector-team"
                list="collab-team-options"
                type="text"
                value={item.teamName}
                onChange={(e) =>
                  onUpdateItem(item.id, { teamName: e.target.value })
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              />
              <datalist id="collab-team-options">
                {DEFAULT_TEAMS_CATALOG.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-kind"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Jenis Kolaborasi
              </label>
              <select
                id="collab-inspector-kind"
                value={item.kind}
                onChange={(e) =>
                  onUpdateItem(item.id, {
                    kind: e.target.value as CollaborationKind,
                  })
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                {(Object.keys(KIND_META) as CollaborationKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_META[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-prio"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Prioritas
              </label>
              <select
                id="collab-inspector-prio"
                value={item.priority}
                onChange={(e) =>
                  onUpdateItem(item.id, {
                    priority: e.target.value as CollaborationPriority,
                  })
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                {(Object.keys(PRIORITY_META) as CollaborationPriority[]).map(
                  (p) => (
                    <option key={p} value={p}>
                      {PRIORITY_META[p].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-date"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Target Selesai
              </label>
              <input
                id="collab-inspector-date"
                type="date"
                value={item.targetDate || ""}
                onChange={(e) =>
                  onUpdateItem(item.id, {
                    targetDate: e.target.value || undefined,
                  })
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-requester"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Pengusul
              </label>
              <input
                id="collab-inspector-requester"
                type="text"
                value={item.requesterName}
                onChange={(e) =>
                  onUpdateItem(item.id, { requesterName: e.target.value })
                }
                placeholder="Nama pengusul"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="collab-inspector-owner"
                className="text-[11px] font-medium text-muted-foreground"
              >
                PIC Koordinasi
              </label>
              <input
                id="collab-inspector-owner"
                type="text"
                value={item.ownerName}
                onChange={(e) =>
                  onUpdateItem(item.id, { ownerName: e.target.value })
                }
                placeholder="Nama penanggung jawab"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Summary */}
          <div className="space-y-1">
            <label
              htmlFor="collab-inspector-summary"
              className="text-[11px] font-medium text-muted-foreground"
            >
              Ringkasan &amp; Catatan Koordinasi
            </label>
            <textarea
              id="collab-inspector-summary"
              rows={3}
              value={item.summary}
              onChange={(e) =>
                onUpdateItem(item.id, { summary: e.target.value })
              }
              placeholder="Jelaskan konteks, keputusan yang dibutuhkan, atau hasil serah terima..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground resize-y"
            />
          </div>

          {/* Collaborators */}
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">
                Pihak Terlibat ({item.collaborators.length})
              </span>
            </div>
            {item.collaborators.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.collaborators.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-foreground"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCollaborator(name)}
                      aria-label={`Hapus ${name}`}
                      className="text-muted-foreground hover:text-rose-600 cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <form onSubmit={handleAddCollaborator} className="flex items-center gap-2">
              <input
                type="text"
                value={newCollaborator}
                onChange={(e) => setNewCollaborator(e.target.value)}
                placeholder="Tambah nama kolaborator..."
                className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!newCollaborator.trim()}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah</span>
              </button>
            </form>
          </div>

          {/* Checklist */}
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">
                Daftar Periksa Koordinasi
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {doneChecks}/{item.checklist.length} selesai
              </span>
            </div>

            {item.checklist.length > 0 && (
              <div className="space-y-1.5">
                {item.checklist.map((chk) => (
                  <div
                    key={chk.id}
                    className="group flex items-start gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklist(chk.id)}
                      aria-label={`Tandai ${chk.label}`}
                      className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                        chk.done
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-muted-foreground/45 hover:border-foreground"
                      }`}
                    >
                      {chk.done && <Check className="size-2.5" strokeWidth={3} />}
                    </button>
                    <span
                      className={`flex-1 leading-snug ${
                        chk.done
                          ? "line-through text-muted-foreground"
                          : "text-foreground"
                      }`}
                    >
                      {chk.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklist(chk.id)}
                      aria-label={`Hapus ${chk.label}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-rose-600 cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddChecklist} className="flex items-center gap-2">
              <input
                type="text"
                value={newCheckLabel}
                onChange={(e) => setNewCheckLabel(e.target.value)}
                placeholder="Tambah langkah persetujuan atau serah terima..."
                className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!newCheckLabel.trim()}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah</span>
              </button>
            </form>
          </div>

          {/* Discussion Comments */}
          <div className="space-y-2.5 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">
                Diskusi &amp; Catatan ({comments.length})
              </span>
            </div>

            <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Tulis catatan atau keputusan diskusi..."
                className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={!newComment.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                <Send className="size-3" />
                <span>Kirim</span>
              </button>
            </form>

            {comments.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-muted-foreground">
                <MessageSquare className="size-4 shrink-0" />
                <span>Belum ada komentar diskusi pada item ini.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {comments.map((cm) => (
                  <div
                    key={cm.id}
                    className="rounded-lg border border-border bg-background p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-foreground">
                        {cm.authorName}
                      </span>
                      <div className="flex items-center gap-2 text-muted-foreground tabular-nums">
                        <span>{formatTimestamp(cm.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteComment(cm.id)}
                          aria-label="Hapus komentar"
                          className="hover:text-rose-600 cursor-pointer"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-foreground/90 leading-relaxed">
                      {cm.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timestamps */}
          <div className="border-t border-border pt-3 text-[11px] text-muted-foreground space-y-0.5 tabular-nums">
            <div>Dibuat: {formatTimestamp(item.createdAt)}</div>
            <div>Diperbarui: {formatTimestamp(item.updatedAt)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
