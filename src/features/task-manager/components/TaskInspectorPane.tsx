import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  Activity,
  Comment,
  Project,
  Tag,
  Task,
  TaskPriority,
  TaskStatus,
} from "../types";
import {
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  formatShortDateTime,
  fromDateInputValue,
  isTaskOverdue,
  toDateInputValue,
} from "../taskCollectionUtils";

interface TaskInspectorPaneProps {
  task: Task;
  projects: Project[];
  tags: Tag[];
  comments: Comment[];
  activities: Activity[];
  onClose: () => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onToggleComplete: (task: Task) => void;
  onDuplicateTask: (id: string) => void;
  onArchiveToggle: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onToggleChecklist: (taskId: string, itemId: string) => void;
  onAddChecklistItem: (taskId: string, label: string) => void;
  onDeleteChecklistItem: (taskId: string, itemId: string) => void;
  onAddComment: (taskId: string, content: string) => void;
}

export function TaskInspectorPane({
  task,
  projects,
  tags,
  comments,
  activities,
  onClose,
  onUpdateTask,
  onToggleComplete,
  onDuplicateTask,
  onArchiveToggle,
  onDeleteTask,
  onToggleChecklist,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onAddComment,
}: TaskInspectorPaneProps) {
  const [activeTab, setActiveTab] = useState<"detail" | "activity">("detail");
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newComment, setNewComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitleDraft(task.title);
    setTitleError(null);
    setDateError(null);
    setConfirmDelete(false);
  }, [task.id, task.title]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const isDone = task.status === "completed";
  const isArchived = task.status === "archived";
  const overdue = isTaskOverdue(task);
  const checkedCount = task.checklist.filter((c) => c.checked).length;

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed.length < 3) {
      setTitleError("Judul tugas minimal 3 karakter.");
      return;
    }
    setTitleError(null);
    if (trimmed !== task.title) {
      onUpdateTask(task.id, { title: trimmed });
    }
  };

  const handleStartDateChange = (value: string) => {
    const nextStart = fromDateInputValue(value);
    if (nextStart && task.dueAt && new Date(nextStart) > new Date(task.dueAt)) {
      setDateError("Tanggal mulai tidak boleh melewati tanggal tenggat.");
      return;
    }
    setDateError(null);
    onUpdateTask(task.id, { startAt: nextStart });
  };

  const handleDueDateChange = (value: string) => {
    const nextDue = fromDateInputValue(value);
    if (nextDue && task.startAt && new Date(task.startAt) > new Date(nextDue)) {
      setDateError("Tanggal tenggat tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    setDateError(null);
    onUpdateTask(task.id, { dueAt: nextDue });
  };

  const handleToggleTag = (tagId: string) => {
    const nextTags = task.tags.includes(tagId)
      ? task.tags.filter((t) => t !== tagId)
      : [...task.tags, tagId];
    onUpdateTask(task.id, { tags: nextTags });
  };

  const handleChecklistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistLabel.trim()) return;
    onAddChecklistItem(task.id, newChecklistLabel.trim());
    setNewChecklistLabel("");
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    onAddComment(task.id, newComment.trim());
    setNewComment("");
  };

  const panelBody = (
    <div className="flex h-full flex-col bg-card text-foreground">
      {/* Top Action Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onToggleComplete(task)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              isDone
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            <Check className="size-3.5" />
            <span>{isDone ? "Selesai" : "Tandai Selesai"}</span>
          </button>
          {overdue && (
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              Terlambat
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicateTask(task.id)}
            title="Duplikat tugas"
            aria-label="Duplikat tugas"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onArchiveToggle(task)}
            title={isArchived ? "Pulihkan dari arsip" : "Arsipkan tugas"}
            aria-label={isArchived ? "Pulihkan dari arsip" : "Arsipkan tugas"}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            {isArchived ? (
              <ArchiveRestore className="size-3.5" />
            ) : (
              <Archive className="size-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            title="Hapus tugas"
            aria-label="Hapus tugas"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Tutup panel rincian (Esc)"
            aria-label="Tutup panel rincian"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Inline Delete Confirmation (no window.confirm) */}
      {confirmDelete && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs shrink-0">
          <span className="font-medium text-rose-700 dark:text-rose-300">
            Hapus tugas ini secara permanen?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onDeleteTask(task.id)}
              className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      )}

      {/* Local Inspector Tabs */}
      <div className="flex items-center gap-4 border-b border-border px-4 text-xs shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab("detail")}
          className={`border-b-2 py-2.5 font-medium transition-colors cursor-pointer ${
            activeTab === "detail"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Rincian
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("activity")}
          className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 font-medium transition-colors cursor-pointer ${
            activeTab === "activity"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Komentar & Aktivitas</span>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            ({comments.length + activities.length})
          </span>
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {activeTab === "detail" ? (
          <>
            {/* Editable Title */}
            <div>
              <label htmlFor="inspector-task-title" className="sr-only">
                Judul Tugas
              </label>
              <input
                id="inspector-task-title"
                type="text"
                value={titleDraft}
                onChange={(e) => {
                  setTitleDraft(e.target.value);
                  if (titleError) setTitleError(null);
                }}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                  }
                }}
                className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 -mx-1.5 text-base font-semibold text-foreground hover:border-border focus:border-border focus:bg-background focus:outline-none"
              />
              {titleError && (
                <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {titleError}
                </p>
              )}
            </div>

            {/* Structured Property Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label
                  htmlFor="inspector-status"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Status
                </label>
                <select
                  id="inspector-status"
                  value={task.status}
                  onChange={(e) =>
                    onUpdateTask(task.id, {
                      status: e.target.value as TaskStatus,
                      completedAt:
                        e.target.value === "completed"
                          ? new Date().toISOString()
                          : undefined,
                    })
                  }
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                >
                  {TASK_STATUS_LIST.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inspector-priority"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Prioritas
                </label>
                <select
                  id="inspector-priority"
                  value={task.priority}
                  onChange={(e) =>
                    onUpdateTask(task.id, {
                      priority: e.target.value as TaskPriority,
                    })
                  }
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                >
                  {TASK_PRIORITY_LIST.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inspector-start"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="inspector-start"
                  type="date"
                  value={toDateInputValue(task.startAt)}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-foreground/30"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inspector-due"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Tenggat
                </label>
                <input
                  id="inspector-due"
                  type="date"
                  value={toDateInputValue(task.dueAt)}
                  onChange={(e) => handleDueDateChange(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-foreground/30"
                />
              </div>

              {dateError && (
                <p className="sm:col-span-2 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {dateError}
                </p>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="inspector-project"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Proyek
                </label>
                <select
                  id="inspector-project"
                  value={task.projectId || ""}
                  onChange={(e) =>
                    onUpdateTask(task.id, {
                      projectId: e.target.value || undefined,
                    })
                  }
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                >
                  <option value="">Tanpa Proyek</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inspector-assignee"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Penanggung Jawab
                </label>
                <input
                  id="inspector-assignee"
                  type="text"
                  value={task.assigneeName || ""}
                  onChange={(e) =>
                    onUpdateTask(task.id, { assigneeName: e.target.value })
                  }
                  placeholder="Nama penanggung jawab"
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                />
              </div>
            </div>

            {/* Tags */}
            {tags.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-muted-foreground">
                  Label
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => {
                    const active = task.tags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleToggleTag(tag.id)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        #{tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description & Notes */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="inspector-desc"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Deskripsi
                </label>
                <textarea
                  id="inspector-desc"
                  rows={3}
                  value={task.description || ""}
                  onChange={(e) =>
                    onUpdateTask(task.id, { description: e.target.value })
                  }
                  placeholder="Ringkasan ruang lingkup dan hasil akhir tugas..."
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inspector-notes"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Catatan Kerja
                </label>
                <textarea
                  id="inspector-notes"
                  rows={2}
                  value={task.notes || ""}
                  onChange={(e) =>
                    onUpdateTask(task.id, { notes: e.target.value })
                  }
                  placeholder="Catatan tindak lanjut, keputusan rapat, atau kendala..."
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30 resize-y"
                />
              </div>
            </div>

            {/* Interactive Checklist */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Checklist</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {checkedCount}/{task.checklist.length} selesai
                </span>
              </div>

              {task.checklist.length > 0 && (
                <div className="space-y-1.5">
                  {task.checklist.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-start gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleChecklist(task.id, item.id)}
                        aria-label={`Tandai ${item.label}`}
                        className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                          item.checked
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-muted-foreground/45 hover:border-foreground"
                        }`}
                      >
                        {item.checked && <Check className="size-2.5" strokeWidth={3} />}
                      </button>
                      <span
                        className={`flex-1 leading-snug ${
                          item.checked
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {item.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteChecklistItem(task.id, item.id)}
                        aria-label={`Hapus item ${item.label}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-0.5 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 transition-opacity cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleChecklistSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newChecklistLabel}
                  onChange={(e) => setNewChecklistLabel(e.target.value)}
                  placeholder="Tambah langkah checklist..."
                  className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                />
                <button
                  type="submit"
                  disabled={!newChecklistLabel.trim()}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Tambah</span>
                </button>
              </form>
            </div>

            {/* Record Metadata Footer */}
            <div className="border-t border-border pt-3 text-[11px] text-muted-foreground space-y-1 tabular-nums">
              <div>Dibuat: {formatShortDateTime(task.createdAt)}</div>
              <div>Diperbarui: {formatShortDateTime(task.updatedAt)}</div>
            </div>
          </>
        ) : (
          <div className="space-y-5">
            {/* Add Comment */}
            <form onSubmit={handleCommentSubmit} className="space-y-2">
              <label
                htmlFor="inspector-new-comment"
                className="text-[11px] font-medium text-muted-foreground"
              >
                Tambah Komentar
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="inspector-new-comment"
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Tulis pembaruan singkat..."
                  className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="size-3" />
                  <span>Kirim</span>
                </button>
              </div>
            </form>

            {/* Comments List */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Komentar ({comments.length})
              </h4>
              {comments.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-4 text-xs text-muted-foreground">
                  <MessageSquare className="size-4 shrink-0" />
                  <span>Belum ada komentar pada tugas ini.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-lg border border-border bg-background p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-foreground">
                          {comment.userName}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatShortDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-foreground/90 leading-relaxed">
                        {comment.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity Log */}
            <div className="space-y-2 border-t border-border pt-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Riwayat Perubahan ({activities.length})
              </h4>
              {activities.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada riwayat perubahan tercatat.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {activities.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-baseline justify-between gap-2 border-b border-border/50 pb-2 last:border-b-0"
                    >
                      <span className="text-foreground/90">
                        <span className="font-medium">{act.type}</span>
                        {act.newValue && (
                          <span className="text-muted-foreground">
                            {" "}
                            · {act.oldValue ? `${act.oldValue} → ` : ""}
                            {act.newValue}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                        {formatShortDateTime(act.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Master-Detail Side Inspector */}
      <aside
        aria-label="Panel Rincian Tugas"
        className="hidden lg:flex w-[390px] xl:w-[420px] shrink-0 rounded-xl border border-border bg-card overflow-hidden sticky top-20 max-h-[calc(100vh-6.5rem)]"
      >
        <div className="w-full h-full">{panelBody}</div>
      </aside>

      {/* Mobile / Narrow-Screen Full-Screen Detail Sheet (T03 rule: detail boleh memenuhi layar) */}
      <div
        data-expand-popover-modal="true"
        role="dialog"
        aria-modal="true"
        aria-label={`Rincian Tugas: ${task.title}`}
        className="lg:hidden fixed inset-0 z-50 flex flex-col bg-background"
      >
        {panelBody}
      </div>
    </>
  );
}
