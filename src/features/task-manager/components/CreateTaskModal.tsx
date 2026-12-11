import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { Project, Tag, Task, TaskPriority, TaskStatus } from "../types";
import {
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  fromDateInputValue,
} from "../taskCollectionUtils";

interface CreateTaskModalProps {
  isOpen: boolean;
  projects: Project[];
  tags: Tag[];
  defaultProjectId?: string;
  onClose: () => void;
  onCreate: (payload: Partial<Task>) => void;
}

export function CreateTaskModal({
  isOpen,
  projects,
  tags,
  defaultProjectId,
  onClose,
  onCreate,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("planned");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [assigneeName, setAssigneeName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [checklistRaw, setChecklistRaw] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProjectId(defaultProjectId && defaultProjectId !== "all" && defaultProjectId !== "unassigned" ? defaultProjectId : "");
    setError(null);
  }, [isOpen, defaultProjectId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError("Judul tugas wajib diisi minimal 3 karakter.");
      return;
    }

    const startIso = fromDateInputValue(startDate);
    const dueIso = fromDateInputValue(dueDate);
    if (startIso && dueIso && new Date(startIso) > new Date(dueIso)) {
      setError("Tanggal mulai tidak boleh melewati tanggal tenggat.");
      return;
    }

    const checklistItems = checklistRaw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: `c-${Date.now()}-${idx}`,
        label,
        checked: false,
      }));

    onCreate({
      title: trimmedTitle,
      description: description.trim(),
      status,
      priority,
      projectId: projectId || undefined,
      assigneeName: assigneeName.trim() || undefined,
      startAt: startIso,
      dueAt: dueIso,
      tags: selectedTags,
      checklist: checklistItems,
    });

    // Reset form
    setTitle("");
    setDescription("");
    setStatus("planned");
    setPriority("medium");
    setAssigneeName("");
    setStartDate("");
    setDueDate("");
    setSelectedTags([]);
    setChecklistRaw("");
    setError(null);
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h2
              id="create-task-modal-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Tugas Baru
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Lengkapi rincian tugas untuk ditambahkan ke koleksi aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog tambah tugas"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="create-task-title" className="font-medium text-foreground">
              Judul Tugas <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-task-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Finalisasi proposal kerja sama kuartal II"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="create-task-status" className="font-medium text-foreground">
                Status
              </label>
              <select
                id="create-task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {TASK_STATUS_LIST.filter((s) => s.value !== "archived").map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-priority" className="font-medium text-foreground">
                Prioritas
              </label>
              <select
                id="create-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {TASK_PRIORITY_LIST.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-start" className="font-medium text-foreground">
                Tanggal Mulai
              </label>
              <input
                id="create-task-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-due" className="font-medium text-foreground">
                Tenggat
              </label>
              <input
                id="create-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-project" className="font-medium text-foreground">
                Proyek
              </label>
              <select
                id="create-task-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                <option value="">Tanpa Proyek</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-assignee" className="font-medium text-foreground">
                Penanggung Jawab
              </label>
              <input
                id="create-task-assignee"
                type="text"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                placeholder="Nama PIC"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {tags.length > 0 && (
            <div className="space-y-1.5">
              <div className="font-medium text-foreground">Label</div>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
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

          <div className="space-y-1.5">
            <label htmlFor="create-task-desc" className="font-medium text-foreground">
              Deskripsi
            </label>
            <textarea
              id="create-task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan pekerjaan atau kriteria selesai..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-task-checklist" className="font-medium text-foreground">
              Checklist Awal (opsional, satu item per baris)
            </label>
            <textarea
              id="create-task-checklist"
              rows={2}
              value={checklistRaw}
              onChange={(e) => setChecklistRaw(e.target.value)}
              placeholder={"Siapkan dokumen acuan\nReview bersama pemangku kepentingan"}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Simpan Tugas</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
