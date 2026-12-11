import React, { useState, useEffect } from "react";
import {
  X,
  ArrowRight,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Trash2,
  Ban,
  RotateCcw,
} from "lucide-react";
import { WorkflowDefinition, WorkflowInstance } from "../types";
import {
  ENTITY_TYPE_LABEL,
  INSTANCE_STATUS_LABEL,
  evaluateInstanceSla,
  formatShortTimestamp,
  getSortedStages,
  getStageAccentDot,
} from "../workflowPipelineUtils";

interface WorkflowDetailInspectorProps {
  instance: WorkflowInstance;
  definition: WorkflowDefinition;
  transitionError: string | null;
  onClose: () => void;
  onUpdate: (updates: Partial<WorkflowInstance>) => void;
  onAdvanceTransition: (transitionId: string, note?: string) => void;
  onMoveToStage: (toStageId: string, note?: string) => void;
  onCancelInstance: () => void;
  onReactivateInstance: () => void;
  onDeleteInstance: () => void;
}

export function WorkflowDetailInspector({
  instance,
  definition,
  transitionError,
  onClose,
  onUpdate,
  onAdvanceTransition,
  onMoveToStage,
  onCancelInstance,
  onReactivateInstance,
  onDeleteInstance,
}: WorkflowDetailInspectorProps) {
  const [titleDraft, setTitleDraft] = useState(instance.entityTitle);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [transitionNote, setTransitionNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitleDraft(instance.entityTitle);
    setTitleError(null);
    setTransitionNote("");
    setConfirmDelete(false);
  }, [instance.id, instance.entityTitle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const stages = getSortedStages(definition);
  const currentStage = stages.find((s) => s.id === instance.currentStageId);
  const stageNameById = new Map(stages.map((s) => [s.id, s.name]));
  const outgoingTransitions = definition.transitions.filter(
    (t) => t.fromStageId === instance.currentStageId
  );
  const sla = evaluateInstanceSla(instance, definition);
  const dotClass = currentStage
    ? getStageAccentDot(currentStage, definition.initialStageId)
    : "bg-slate-400";

  const commitTitle = () => {
    const clean = titleDraft.trim();
    if (!clean) {
      setTitleError("Judul item alur tidak boleh kosong.");
      return;
    }
    setTitleError(null);
    if (clean !== instance.entityTitle) {
      onUpdate({ entityTitle: clean });
    }
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Detail Item Alur Kerja"
      className="fixed inset-0 z-40 flex flex-col bg-card text-card-foreground lg:static lg:inset-auto lg:z-auto lg:w-[410px] xl:w-[450px] lg:shrink-0 lg:border-l lg:border-border lg:h-full overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-border flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className={`size-2 rounded-full shrink-0 ${dotClass}`} />
            <span className="font-medium text-foreground/80">
              {currentStage?.name ?? "Tahap Tidak Dikenal"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{INSTANCE_STATUS_LABEL[instance.status]}</span>
          </div>
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => {
              setTitleDraft(e.target.value);
              if (titleError) setTitleError(null);
            }}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            aria-label="Judul item alur kerja"
            className="w-full bg-transparent text-sm font-semibold text-foreground focus:outline-none focus:bg-muted/60 rounded px-1 -mx-1 py-0.5"
          />
          {titleError && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400">{titleError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Tutup panel (Esc)"
          aria-label="Tutup panel"
          className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Metadata & SLA Summary */}
        <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Entitas</span>
            <span className="font-mono font-medium text-foreground">
              {ENTITY_TYPE_LABEL[instance.entityType] ?? instance.entityType} · #{instance.entityId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Mulai Alur</span>
            <span className="tabular-nums text-foreground">
              {formatShortTimestamp(instance.startedAt)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Durasi di Tahap Ini</span>
            <span
              className={`inline-flex items-center gap-1 tabular-nums font-medium ${
                sla.isBreached ? "text-rose-600 dark:text-rose-400" : "text-foreground"
              }`}
            >
              {sla.isBreached ? (
                <AlertTriangle className="size-3.5" />
              ) : (
                <Clock className="size-3.5 text-muted-foreground" />
              )}
              {sla.elapsedLabel}
              {sla.slaHours ? ` / batas ${sla.slaHours}j` : ""}
            </span>
          </div>
        </div>

        {/* T04 Kontrol Transisi Tahap */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Kontrol Transisi Tahap</h3>
            <span className="text-[11px] text-muted-foreground">
              Pilih aksi atau tahap tujuan
            </span>
          </div>

          {transitionError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
            >
              {transitionError}
            </div>
          )}

          {instance.status !== "cancelled" && (
            <>
              <input
                type="text"
                value={transitionNote}
                onChange={(e) => setTransitionNote(e.target.value)}
                placeholder="Catatan perpindahan tahap (opsional)..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />

              {/* Defined Workflow Transitions */}
              {outgoingTransitions.length > 0 && (
                <div className="space-y-2">
                  {outgoingTransitions.map((tr) => {
                    const targetName = stageNameById.get(tr.toStageId) ?? tr.toStageId;
                    return (
                      <div
                        key={tr.id}
                        className="rounded-lg border border-border bg-background p-2.5 space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onAdvanceTransition(tr.id, transitionNote.trim() || undefined);
                            setTransitionNote("");
                          }}
                          className="w-full flex items-center justify-between gap-2 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <span className="truncate">{tr.label}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-normal opacity-90 shrink-0">
                            <ArrowRight className="size-3.5" />
                            {targetName}
                          </span>
                        </button>

                        {tr.rules.length > 0 && (
                          <div className="space-y-1">
                            {tr.rules.map((r) => (
                              <div
                                key={r.id}
                                className="flex items-start gap-1.5 text-[11px] text-muted-foreground"
                              >
                                <ShieldCheck className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                <span>{r.errorMessage}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Direct Stage Selector (Keyboard-accessible alternative to Drag-and-Drop) */}
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Pindah Tahap Langsung
                </label>
                <select
                  value={instance.currentStageId}
                  onChange={(e) => {
                    onMoveToStage(e.target.value, transitionNote.trim() || undefined);
                    setTransitionNote("");
                  }}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      Tahap {s.order}: {s.name}
                      {s.isTerminal ? " (Akhir)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* Chronological Transition Audit Log */}
        <div className="pt-3 border-t border-border space-y-2.5">
          <h3 className="font-semibold text-foreground">
            Riwayat Transisi ({instance.history.length})
          </h3>

          {instance.history.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada perpindahan tahap. Item masih berada pada tahap awal.
            </p>
          ) : (
            <ol className="space-y-2.5 border-l border-border pl-3.5 ml-1">
              {[...instance.history].reverse().map((h) => (
                <li key={h.id} className="relative space-y-0.5">
                  <span className="absolute -left-[19px] top-1.5 size-2 rounded-full bg-primary" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{h.transitionLabel}</span>
                    <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                      {formatShortTimestamp(h.performedAt)}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {stageNameById.get(h.fromStageId) ?? h.fromStageId} →{" "}
                    <strong className="text-foreground font-medium">
                      {stageNameById.get(h.toStageId) ?? h.toStageId}
                    </strong>
                    {h.performedBy ? ` · oleh ${h.performedBy}` : ""}
                  </div>
                  {h.note && (
                    <p className="text-[11px] text-muted-foreground italic">
                      &ldquo;{h.note}&rdquo;
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-between gap-2">
        {instance.status === "cancelled" ? (
          <button
            type="button"
            onClick={onReactivateInstance}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Aktifkan Kembali
          </button>
        ) : (
          <button
            type="button"
            onClick={onCancelInstance}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Ban className="size-3.5" />
            Batalkan Alur
          </button>
        )}

        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDeleteInstance}
              className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            Hapus
          </button>
        )}
      </div>
    </aside>
  );
}
