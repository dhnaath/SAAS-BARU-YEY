import React, { useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Clock,
  AlertTriangle,
  History,
} from "lucide-react";
import { WorkflowDefinition, WorkflowInstance } from "../types";
import {
  ENTITY_TYPE_LABEL,
  WorkflowGroupingMode,
  evaluateInstanceSla,
  getSortedStages,
  getStageAccentDot,
  groupInstancesForSwimlanes,
} from "../workflowPipelineUtils";

interface WorkflowPipelineBoardProps {
  definition: WorkflowDefinition;
  instances: WorkflowInstance[];
  grouping: WorkflowGroupingMode;
  selectedInstanceId: string | null;
  onSelectInstance: (id: string) => void;
  onAdvanceTransition: (instanceId: string, transitionId: string) => void;
  onMoveToStage: (instanceId: string, toStageId: string) => void;
  onQuickAddAtStage: (stageId: string) => void;
}

export function WorkflowPipelineBoard({
  definition,
  instances,
  grouping,
  selectedInstanceId,
  onSelectInstance,
  onAdvanceTransition,
  onMoveToStage,
  onQuickAddAtStage,
}: WorkflowPipelineBoardProps) {
  const stages = getSortedStages(definition);
  const swimlanes = groupInstancesForSwimlanes(instances, definition, grouping);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null);

  const handleCardKeyDown = (
    e: React.KeyboardEvent,
    inst: WorkflowInstance,
    stageIdx: number
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectInstance(inst.id);
      return;
    }
    if (inst.status === "cancelled") return;
    if (e.key === "ArrowRight" && stageIdx < stages.length - 1) {
      e.preventDefault();
      onMoveToStage(inst.id, stages[stageIdx + 1].id);
    } else if (e.key === "ArrowLeft" && stageIdx > 0) {
      e.preventDefault();
      onMoveToStage(inst.id, stages[stageIdx - 1].id);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-4 sm:p-5 space-y-6 bg-background">
      {swimlanes.map((lane) => (
        <section key={lane.id} className="space-y-2.5">
          {grouping !== "none" && (
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {lane.label}
              </h3>
              {lane.items.length > 0 && (
                <span className="text-xs font-medium text-foreground tabular-nums">
                  {lane.items.length} item
                </span>
              )}
            </div>
          )}

          {/* Stage Columns Grid — Always preserved even when empty (T04 rule) */}
          <div className="flex items-stretch gap-3.5 overflow-x-auto pb-2">
            {stages.map((stage, stageIdx) => {
              const colKey = `${lane.id}:${stage.id}`;
              const colItems = lane.items.filter(
                (i) => i.currentStageId === stage.id
              );
              const isDropTarget = dragOverColKey === colKey;
              const dotClass = getStageAccentDot(stage, definition.initialStageId);

              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverColKey !== colKey) setDragOverColKey(colKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverColKey === colKey) setDragOverColKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverColKey(null);
                    const droppedId =
                      e.dataTransfer.getData("text/plain") || draggingId;
                    setDraggingId(null);
                    if (droppedId) {
                      onMoveToStage(droppedId, stage.id);
                    }
                  }}
                  className={`w-[288px] sm:w-[304px] shrink-0 rounded-xl border flex flex-col transition-colors ${
                    isDropTarget
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border bg-muted/25"
                  }`}
                >
                  {/* Column Header */}
                  <div className="px-3.5 py-3 border-b border-border flex items-center justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`size-2 rounded-full shrink-0 ${dotClass}`} />
                        <h4 className="text-xs font-semibold text-foreground truncate">
                          {stage.name}
                        </h4>
                        {colItems.length > 0 && (
                          <span className="text-xs font-semibold text-muted-foreground tabular-nums shrink-0">
                            {colItems.length}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground tabular-nums">
                        {stage.isTerminal
                          ? "Tahap Akhir"
                          : stage.slaHours
                          ? `Target SLA ${stage.slaHours} jam`
                          : `Tahap ${stage.order}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickAddAtStage(stage.id)}
                      title={`Tambah item di tahap ${stage.name}`}
                      aria-label={`Tambah item di tahap ${stage.name}`}
                      className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  {/* Column Body */}
                  <div className="p-2.5 flex-1 min-h-[168px] space-y-2.5">
                    {colItems.length === 0 ? (
                      <div className="h-full min-h-[124px] rounded-lg border border-dashed border-border/80 flex flex-col items-center justify-center p-4 text-center gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          Belum ada item di tahap ini
                        </span>
                        <button
                          type="button"
                          onClick={() => onQuickAddAtStage(stage.id)}
                          className="text-[11px] font-medium text-foreground/80 hover:text-foreground underline cursor-pointer"
                        >
                          + Tambah di sini
                        </button>
                      </div>
                    ) : (
                      colItems.map((inst) => {
                        const sla = evaluateInstanceSla(inst, definition);
                        const isSelected = inst.id === selectedInstanceId;
                        const outgoingTransitions = definition.transitions.filter(
                          (t) => t.fromStageId === inst.currentStageId
                        );
                        const primaryForwardTransition = outgoingTransitions.find((t) => {
                          const target = stages.find((s) => s.id === t.toStageId);
                          return target && target.order > stage.order;
                        });
                        const prevStage = stageIdx > 0 ? stages[stageIdx - 1] : null;
                        const nextStage =
                          stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;

                        return (
                          <article
                            key={inst.id}
                            draggable={inst.status !== "cancelled"}
                            tabIndex={0}
                            onDragStart={(e) => {
                              setDraggingId(inst.id);
                              e.dataTransfer.setData("text/plain", inst.id);
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverColKey(null);
                            }}
                            onClick={() => onSelectInstance(inst.id)}
                            onKeyDown={(e) => handleCardKeyDown(e, inst, stageIdx)}
                            className={`rounded-lg border bg-card p-3 space-y-2.5 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              isSelected
                                ? "border-primary ring-1 ring-primary shadow-xs"
                                : "border-border hover:border-foreground/30"
                            } ${draggingId === inst.id ? "opacity-50" : ""}`}
                          >
                            {/* Top Unboxed Metadata Line */}
                            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <span className="truncate font-mono">
                                {ENTITY_TYPE_LABEL[inst.entityType] ?? inst.entityType} · #
                                {inst.entityId}
                              </span>
                              {sla.isBreached ? (
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium shrink-0 tabular-nums">
                                  <AlertTriangle className="size-3" />
                                  SLA {sla.elapsedLabel}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                                  <Clock className="size-3" />
                                  {sla.elapsedLabel}
                                </span>
                              )}
                            </div>

                            {/* Card Title */}
                            <h5 className="text-xs font-semibold text-foreground leading-snug line-clamp-2">
                              {inst.entityTitle}
                            </h5>

                            {/* Subtle SLA Bar when active and SLA defined */}
                            {inst.status === "active" && sla.percentUsed !== null && (
                              <div className="space-y-1">
                                <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      sla.isBreached
                                        ? "bg-rose-500"
                                        : sla.percentUsed >= 75
                                        ? "bg-amber-500"
                                        : "bg-primary"
                                    }`}
                                    style={{ width: `${sla.percentUsed}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Footer: Audit count + Keyboard/Click Transition Controls */}
                            <div
                              className="pt-2 border-t border-border flex items-center justify-between gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                                <History className="size-3" />
                                {inst.history.length} transisi
                              </span>

                              {inst.status !== "cancelled" && (
                                <div className="flex items-center gap-1">
                                  {prevStage && (
                                    <button
                                      type="button"
                                      onClick={() => onMoveToStage(inst.id, prevStage.id)}
                                      title={`Kembalikan ke ${prevStage.name} (←)`}
                                      aria-label={`Pindah ke ${prevStage.name}`}
                                      className="size-6 rounded-md border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                    >
                                      <ChevronLeft className="size-3.5" />
                                    </button>
                                  )}

                                  {primaryForwardTransition ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAdvanceTransition(
                                          inst.id,
                                          primaryForwardTransition.id
                                        )
                                      }
                                      title={`${primaryForwardTransition.label} (→)`}
                                      className="inline-flex items-center gap-1 rounded-md bg-muted hover:bg-primary hover:text-primary-foreground px-2 py-1 text-[11px] font-medium text-foreground transition-colors max-w-[140px] cursor-pointer"
                                    >
                                      <span className="truncate">
                                        {primaryForwardTransition.label}
                                      </span>
                                      <ArrowRight className="size-3 shrink-0" />
                                    </button>
                                  ) : nextStage ? (
                                    <button
                                      type="button"
                                      onClick={() => onMoveToStage(inst.id, nextStage.id)}
                                      title={`Pindah ke ${nextStage.name} (→)`}
                                      aria-label={`Pindah ke ${nextStage.name}`}
                                      className="size-6 rounded-md border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                    >
                                      <ChevronRight className="size-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
