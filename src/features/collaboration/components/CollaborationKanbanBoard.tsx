import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  Plus,
  Users,
} from "lucide-react";
import {
  CollaborationGrouping,
  CollaborationItem,
  CollaborationLayoutMode,
  CollaborationPriority,
  CollaborationStage,
  GenericComment,
} from "../types";
import {
  COLLABORATION_STAGES,
  KIND_META,
  PRIORITY_META,
  STAGE_MAP,
  formatTargetDate,
  getAdjacentStages,
} from "../collaborationPipelineUtils";

interface CollaborationKanbanBoardProps {
  items: CollaborationItem[];
  comments: GenericComment[];
  layoutMode: CollaborationLayoutMode;
  grouping: CollaborationGrouping;
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onMoveStage: (id: string, nextStage: CollaborationStage) => void;
  onCreateInStage: (stage: CollaborationStage) => void;
}

export function CollaborationKanbanBoard({
  items,
  comments,
  layoutMode,
  grouping,
  selectedItemId,
  onSelectItem,
  onMoveStage,
  onCreateInStage,
}: CollaborationKanbanBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<CollaborationStage | null>(
    null
  );

  const commentCountByItem = React.useMemo(() => {
    const map = new Map<string, number>();
    comments.forEach((c) => {
      if (c.entityType === "collaboration") {
        map.set(c.entityId, (map.get(c.entityId) || 0) + 1);
      }
    });
    return map;
  }, [comments]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverStage(null);
  };

  const handleDropOnStage = (e: React.DragEvent, targetStage: CollaborationStage) => {
    e.preventDefault();
    const id = draggedId || e.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverStage(null);
    if (!id) return;
    onMoveStage(id, targetStage);
  };

  // Compact list layout (responsive alternative / quick scan)
  if (layoutMode === "list") {
    return (
      <div className="space-y-4">
        {COLLABORATION_STAGES.map((stageDef) => {
          const stageItems = items.filter((i) => i.stage === stageDef.stage);
          return (
            <section
              key={stageDef.stage}
              aria-label={`Tahap ${stageDef.label}`}
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${stageDef.dotClass}`} />
                  <h3 className="text-xs font-semibold text-foreground">
                    {stageDef.label}
                  </h3>
                  {stageItems.length > 0 && (
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {stageItems.length}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onCreateInStage(stageDef.stage)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  <Plus className="size-3" />
                  <span>Tambah</span>
                </button>
              </div>

              {stageItems.length === 0 ? (
                <div className="px-4 py-5 text-xs text-muted-foreground">
                  Belum ada item pada tahap {stageDef.label.toLowerCase()}.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {stageItems.map((item) => {
                    const isSelected = selectedItemId === item.id;
                    const prio = PRIORITY_META[item.priority];
                    const commentCount = commentCountByItem.get(item.id) || 0;
                    const doneChecks = item.checklist.filter((c) => c.done).length;

                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectItem(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectItem(item.id);
                          }
                        }}
                        className={`flex flex-col gap-2 px-4 py-3 text-xs transition-colors cursor-pointer sm:flex-row sm:items-center sm:justify-between focus:outline-none focus-visible:bg-muted/70 ${
                          isSelected ? "bg-muted/70" : "hover:bg-muted/35"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-medium text-foreground truncate">
                            {item.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tabular-nums">
                            <span>{item.teamName}</span>
                            <span>·</span>
                            <span>{KIND_META[item.kind].label}</span>
                            <span>·</span>
                            <span className={prio.textClass}>{prio.label}</span>
                            <span>·</span>
                            <span>PIC: {item.ownerName || "Belum ditentukan"}</span>
                            {item.checklist.length > 0 && (
                              <>
                                <span>·</span>
                                <span>
                                  Checklist {doneChecks}/{item.checklist.length}
                                </span>
                              </>
                            )}
                            {commentCount > 0 && (
                              <>
                                <span>·</span>
                                <span>{commentCount} komentar</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <label className="sr-only" htmlFor={`list-stage-${item.id}`}>
                            Pindah tahap untuk {item.title}
                          </label>
                          <select
                            id={`list-stage-${item.id}`}
                            value={item.stage}
                            onChange={(e) =>
                              onMoveStage(
                                item.id,
                                e.target.value as CollaborationStage
                              )
                            }
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] text-foreground"
                          >
                            {COLLABORATION_STAGES.map((s) => (
                              <option key={s.stage} value={s.stage}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    );
  }

  // Card renderer (shared across flat board and swimlane rows)
  const renderCard = (item: CollaborationItem) => {
    const isSelected = selectedItemId === item.id;
    const isDragging = draggedId === item.id;
    const prio = PRIORITY_META[item.priority];
    const { prev, next } = getAdjacentStages(item.stage);
    const commentCount = commentCountByItem.get(item.id) || 0;
    const doneChecks = item.checklist.filter((c) => c.done).length;

    return (
      <article
        key={item.id}
        draggable
        onDragStart={(e) => handleDragStart(e, item.id)}
        onDragEnd={handleDragEnd}
        onClick={() => onSelectItem(item.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectItem(item.id);
          }
        }}
        tabIndex={0}
        aria-selected={isSelected}
        className={`group rounded-xl border bg-card p-3.5 text-xs transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 ${
          isSelected
            ? "border-foreground shadow-xs"
            : "border-border hover:border-foreground/40"
        } ${isDragging ? "opacity-50" : "opacity-100"}`}
      >
        {/* Unboxed top meta line */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-medium text-muted-foreground">
            {item.teamName} · {KIND_META[item.kind].label}
          </span>
          <span className={`shrink-0 font-semibold ${prio.textClass}`}>
            {prio.label}
          </span>
        </div>

        {/* Title */}
        <h4 className="mt-1.5 text-[13px] font-semibold leading-snug text-foreground">
          {item.title}
        </h4>

        {/* Brief Summary */}
        {item.summary && (
          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {item.summary}
          </p>
        )}

        {/* Participants, Checklist, Comments, Target Date */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground tabular-nums">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="inline-flex items-center gap-1 truncate">
              <Users className="size-3 shrink-0" />
              <span className="truncate">
                {item.ownerName || item.requesterName || "Belum ditentukan"}
              </span>
            </span>
            {item.checklist.length > 0 && (
              <span>
                · {doneChecks}/{item.checklist.length}
              </span>
            )}
            {commentCount > 0 && (
              <span className="inline-flex items-center gap-0.5">
                · <MessageSquare className="size-3" /> {commentCount}
              </span>
            )}
          </div>
          {item.targetDate && (
            <span className="shrink-0">{formatTargetDate(item.targetDate)}</span>
          )}
        </div>

        {/* Keyboard-accessible stage transition controls (T04 requirement) */}
        <div
          className="mt-2.5 flex items-center justify-between gap-1.5 pt-2 border-t border-border/40"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!prev}
              onClick={() => prev && onMoveStage(item.id, prev)}
              title={
                prev
                  ? `Pindah ke ${STAGE_MAP[prev].label}`
                  : "Sudah di tahap awal"
              }
              aria-label={
                prev
                  ? `Pindahkan ${item.title} ke ${STAGE_MAP[prev].label}`
                  : "Sudah di tahap awal"
              }
              className="inline-flex items-center justify-center rounded-md border border-border bg-background p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowLeft className="size-3" />
            </button>
            <button
              type="button"
              disabled={!next}
              onClick={() => next && onMoveStage(item.id, next)}
              title={
                next
                  ? `Pindah ke ${STAGE_MAP[next].label}`
                  : "Sudah di tahap akhir"
              }
              aria-label={
                next
                  ? `Pindahkan ${item.title} ke ${STAGE_MAP[next].label}`
                  : "Sudah di tahap akhir"
              }
              className="inline-flex items-center justify-center rounded-md border border-border bg-background p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowRight className="size-3" />
            </button>
          </div>

          <label className="sr-only" htmlFor={`card-stage-${item.id}`}>
            Pilih tahap tujuan untuk {item.title}
          </label>
          <select
            id={`card-stage-${item.id}`}
            value={item.stage}
            onChange={(e) =>
              onMoveStage(item.id, e.target.value as CollaborationStage)
            }
            className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
          >
            {COLLABORATION_STAGES.map((s) => (
              <option key={s.stage} value={s.stage}>
                → {s.label}
              </option>
            ))}
          </select>
        </div>
      </article>
    );
  };

  // Render a 4-column stage grid (for a specific subset of items or all items)
  const renderColumnsGrid = (subsetItems: CollaborationItem[], laneKey: string) => (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4 overflow-x-auto pb-1">
      {COLLABORATION_STAGES.map((stageDef) => {
        const colItems = subsetItems.filter((i) => i.stage === stageDef.stage);
        const isDropTarget = dragOverStage === stageDef.stage;

        return (
          <div
            key={`${laneKey}-${stageDef.stage}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverStage !== stageDef.stage) {
                setDragOverStage(stageDef.stage);
              }
            }}
            onDragLeave={() => {
              if (dragOverStage === stageDef.stage) {
                setDragOverStage(null);
              }
            }}
            onDrop={(e) => handleDropOnStage(e, stageDef.stage)}
            className={`flex min-h-[240px] flex-col rounded-xl border transition-colors ${
              isDropTarget
                ? "border-foreground bg-muted/60"
                : "border-border bg-muted/25"
            }`}
          >
            {/* Column Header — show count when column has data (T04 rule) */}
            <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`size-2 rounded-full shrink-0 ${stageDef.dotClass}`} />
                <h3 className="text-xs font-semibold text-foreground truncate">
                  {stageDef.label}
                </h3>
                {colItems.length > 0 && (
                  <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                    {colItems.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onCreateInStage(stageDef.stage)}
                title={`Tambah item di tahap ${stageDef.label}`}
                aria-label={`Tambah item di tahap ${stageDef.label}`}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            {/* Cards Stack — column remains preserved even when empty (T04 rule) */}
            <div className="flex flex-1 flex-col gap-2.5 p-2.5">
              {colItems.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border/70 px-3 py-8 text-center">
                  <p className="text-[11px] text-muted-foreground">
                    Belum ada kartu di tahap {stageDef.label.toLowerCase()}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onCreateInStage(stageDef.stage)}
                    className="mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <Plus className="size-3" />
                    <span>Tambah di sini</span>
                  </button>
                </div>
              ) : (
                colItems.map(renderCard)
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  // Swimlane Grouping (Anatomi T04: grouping)
  if (grouping === "team" && items.length > 0) {
    const teamGroups = Array.from(new Set(items.map((i) => i.teamName || "Umum")));
    return (
      <div className="space-y-6">
        {teamGroups.map((teamName) => {
          const groupItems = items.filter((i) => (i.teamName || "Umum") === teamName);
          return (
            <section key={teamName} className="space-y-2.5">
              <div className="flex items-baseline justify-between border-b border-border pb-1.5">
                <h3 className="text-xs font-semibold text-foreground">
                  {teamName}
                </h3>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {groupItems.length} item
                </span>
              </div>
              {renderColumnsGrid(groupItems, `team-${teamName}`)}
            </section>
          );
        })}
      </div>
    );
  }

  if (grouping === "priority" && items.length > 0) {
    const priorityOrder: CollaborationPriority[] = [
      "urgent",
      "high",
      "medium",
      "low",
    ];
    const activePriorities = priorityOrder.filter((p) =>
      items.some((i) => i.priority === p)
    );
    return (
      <div className="space-y-6">
        {activePriorities.map((prio) => {
          const groupItems = items.filter((i) => i.priority === prio);
          const meta = PRIORITY_META[prio];
          return (
            <section key={prio} className="space-y-2.5">
              <div className="flex items-baseline justify-between border-b border-border pb-1.5">
                <h3 className={`text-xs font-semibold ${meta.textClass}`}>
                  Prioritas {meta.label}
                </h3>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {groupItems.length} item
                </span>
              </div>
              {renderColumnsGrid(groupItems, `prio-${prio}`)}
            </section>
          );
        })}
      </div>
    );
  }

  return renderColumnsGrid(items, "flat");
}
