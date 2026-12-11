import React, { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { WorkflowDefinition } from "../types";
import { ENTITY_TYPE_LABEL, getSortedStages } from "../workflowPipelineUtils";

export interface CreateInstancePayload {
  workflowDefinitionId: string;
  workflowName: string;
  entityType: string;
  entityId: string;
  entityTitle: string;
  currentStageId: string;
}

interface CreateWorkflowInstanceModalProps {
  isOpen: boolean;
  definition: WorkflowDefinition | null;
  defaultStageId?: string;
  onClose: () => void;
  onCreate: (payload: CreateInstancePayload) => void;
}

export function CreateWorkflowInstanceModal({
  isOpen,
  definition,
  defaultStageId,
  onClose,
  onCreate,
}: CreateWorkflowInstanceModalProps) {
  const stages = definition ? getSortedStages(definition) : [];
  const [entityTitle, setEntityTitle] = useState("");
  const [entityType, setEntityType] = useState("deliverable");
  const [entityId, setEntityId] = useState("");
  const [stageId, setStageId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen || !definition) return;
    setError(null);
    setEntityTitle("");
    setEntityType(definition.applicableEntityTypes[0] ?? "deliverable");
    setEntityId(`WF-${String(Date.now()).slice(-4)}`);
    setStageId(defaultStageId ?? definition.initialStageId ?? stages[0]?.id ?? "");
    const timer = window.setTimeout(() => titleRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [isOpen, definition?.id, defaultStageId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !definition) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = entityTitle.trim();
    if (!cleanTitle) {
      setError("Judul item alur kerja wajib diisi.");
      titleRef.current?.focus();
      return;
    }

    onCreate({
      workflowDefinitionId: definition.id,
      workflowName: definition.name,
      entityType,
      entityId: entityId.trim() || `WF-${String(Date.now()).slice(-4)}`,
      entityTitle: cleanTitle,
      currentStageId: stageId || definition.initialStageId,
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-wf-instance-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-wf-instance-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Tambah Item ke Pipeline
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-sm">
              Blueprint: {definition.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Judul Pekerjaan / Dokumen <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              ref={titleRef}
              type="text"
              value={entityTitle}
              onChange={(e) => {
                setEntityTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Review Kontrak Layanan Cloud Q4"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Tipe Entitas</label>
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {Array.from(
                  new Set([
                    ...definition.applicableEntityTypes,
                    "deliverable",
                    "document",
                    "task",
                    "custom",
                  ])
                ).map((t) => (
                  <option key={t} value={t}>
                    {ENTITY_TYPE_LABEL[t] ?? t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Kode Referensi</label>
              <input
                type="text"
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
                placeholder="DLV-105"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">Tahap Awal</label>
            <select
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  Tahap {s.order}: {s.name}
                  {s.slaHours ? ` (SLA ${s.slaHours}j)` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              Tambahkan ke Papan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export interface CreateBlueprintPayload {
  name: string;
  description: string;
  stages: { name: string; slaHours?: number; isTerminal: boolean }[];
}

interface CreateBlueprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: CreateBlueprintPayload) => void;
}

export function CreateBlueprintModal({
  isOpen,
  onClose,
  onCreate,
}: CreateBlueprintModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [stages, setStages] = useState<
    { id: string; name: string; slaHours: string; isTerminal: boolean }[]
  >([
    { id: "s1", name: "Diajukan", slaHours: "24", isTerminal: false },
    { id: "s2", name: "Ditinjau", slaHours: "24", isTerminal: false },
    { id: "s3", name: "Selesai", slaHours: "", isTerminal: true },
  ]);
  const [newStageName, setNewStageName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setName("");
    setDescription("");
    setNewStageName("");
    const timer = window.setTimeout(() => nameRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddStageRow = () => {
    const clean = newStageName.trim();
    if (!clean) return;
    setStages((prev) => [
      ...prev,
      { id: `s-${Date.now()}`, name: clean, slaHours: "24", isTerminal: false },
    ]);
    setNewStageName("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Nama blueprint workflow wajib diisi.");
      nameRef.current?.focus();
      return;
    }
    const validStages = stages
      .map((s) => ({
        name: s.name.trim(),
        slaHours: s.slaHours.trim() ? Number(s.slaHours) : undefined,
        isTerminal: s.isTerminal,
      }))
      .filter((s) => s.name.length > 0);

    if (validStages.length < 2) {
      setError("Blueprint membutuhkan minimal 2 tahap alur.");
      return;
    }

    // Ensure last stage is terminal if none marked
    if (!validStages.some((s) => s.isTerminal)) {
      validStages[validStages.length - 1].isTerminal = true;
    }

    onCreate({
      name: cleanName,
      description: description.trim(),
      stages: validStages,
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-wf-blueprint-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-wf-blueprint-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Buat Blueprint Pipeline Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Susun tahapan kolom status dan target SLA untuk alur kerja baru.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Nama Blueprint <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              ref={nameRef}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Alur Persetujuan Publikasi Konten"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">Deskripsi</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tujuan alur dan kriteria persetujuan antar tahap..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div className="space-y-2 pt-1 border-t border-border">
            <div className="font-medium text-foreground">
              Tahap Kolom ({stages.length})
            </div>

            <div className="space-y-1.5">
              {stages.map((st, idx) => (
                <div
                  key={st.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5"
                >
                  <span className="text-[11px] font-mono text-muted-foreground w-4">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={st.name}
                    onChange={(e) =>
                      setStages((prev) =>
                        prev.map((row) =>
                          row.id === st.id ? { ...row, name: e.target.value } : row
                        )
                      )
                    }
                    className="flex-1 bg-background border border-border rounded px-2 py-1 text-xs text-foreground"
                  />
                  <input
                    type="number"
                    min={0}
                    value={st.slaHours}
                    onChange={(e) =>
                      setStages((prev) =>
                        prev.map((row) =>
                          row.id === st.id ? { ...row, slaHours: e.target.value } : row
                        )
                      )
                    }
                    placeholder="SLA (j)"
                    title="Target SLA dalam jam"
                    className="w-16 bg-background border border-border rounded px-2 py-1 text-xs tabular-nums text-foreground"
                  />
                  <label className="inline-flex items-center gap-1 text-[11px] text-muted-foreground cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={st.isTerminal}
                      onChange={(e) =>
                        setStages((prev) =>
                          prev.map((row) =>
                            row.id === st.id
                              ? { ...row, isTerminal: e.target.checked }
                              : row
                          )
                        )
                      }
                      className="rounded border-border"
                    />
                    Akhir
                  </label>
                  {stages.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setStages((prev) => prev.filter((row) => row.id !== st.id))
                      }
                      aria-label="Hapus tahap"
                      className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddStageRow();
                  }
                }}
                placeholder="Tambah nama tahap baru..."
                className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={handleAddStageRow}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted/80 cursor-pointer"
              >
                <Plus className="size-3.5" />
                Tahap
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              Simpan Blueprint
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
