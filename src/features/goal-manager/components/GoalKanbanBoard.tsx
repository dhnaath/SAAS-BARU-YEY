import React, { useState } from "react";
import {
  Eye,
  GripVertical,
  Plus,
  RotateCcw,
  Target,
} from "lucide-react";
import {
  CheckIn,
  Contributor,
  Goal,
  GoalDataMode,
  GoalGroupingMode,
  GoalLayoutMode,
  GoalMilestone,
  GoalStatus,
} from "../types";
import {
  GOAL_STAGE_COLUMNS,
  GoalStageColumn,
  STAGE_BY_STATUS,
  formatShortDateId,
} from "../goalPipelineUtils";

interface GoalKanbanBoardProps {
  goals: Goal[];
  totalGoalsCount: number;
  contributors: Contributor[];
  milestones: GoalMilestone[];
  checkIns: CheckIn[];
  grouping: GoalGroupingMode;
  layoutMode: GoalLayoutMode;
  dataMode: GoalDataMode;
  selectedGoalId: string | null;
  getProgress: (goalId: string) => number;
  onSelectGoal: (id: string) => void;
  onMoveStage: (goalId: string, nextStatus: GoalStatus) => void;
  onOpenCreate: (initialStatus?: GoalStatus) => void;
  onSwitchToSimulation: () => void;
  onResetFilters: () => void;
}

export function GoalKanbanBoard({
  goals,
  totalGoalsCount,
  contributors,
  milestones,
  checkIns,
  grouping,
  layoutMode,
  dataMode,
  selectedGoalId,
  getProgress,
  onSelectGoal,
  onMoveStage,
  onOpenCreate,
  onSwitchToSimulation,
  onResetFilters,
}: GoalKanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const isTrulyEmpty = totalGoalsCount === 0;
  const isFilterEmpty = totalGoalsCount > 0 && goals.length === 0;

  const handleDragStart = (e: React.DragEvent, goalId: string) => {
    setDraggingId(goalId);
    e.dataTransfer.setData("text/plain", goalId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverKey(null);
  };

  const handleDropOnStage = (e: React.DragEvent, status: GoalStatus) => {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData("text/plain") || draggingId;
    if (droppedId) {
      onMoveStage(droppedId, status);
    }
    setDraggingId(null);
    setDragOverKey(null);
  };

  const handleCardKeyMove = (
    e: React.KeyboardEvent,
    goal: Goal
  ) => {
    if (!e.altKey) return;
    const currentIdx = GOAL_STAGE_COLUMNS.findIndex((c) => c.status === goal.status);
    if (currentIdx === -1) return;
    if (e.key === "ArrowRight" && currentIdx < GOAL_STAGE_COLUMNS.length - 1) {
      e.preventDefault();
      onMoveStage(goal.id, GOAL_STAGE_COLUMNS[currentIdx + 1].status);
    } else if (e.key === "ArrowLeft" && currentIdx > 0) {
      e.preventDefault();
      onMoveStage(goal.id, GOAL_STAGE_COLUMNS[currentIdx - 1].status);
    }
  };

  // Compact responsive list layout
  if (layoutMode === "list") {
    return (
      <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden">
        {isTrulyEmpty ? (
          <div className="p-6">
            <EmptyGoalBanner
              dataMode={dataMode}
              onOpenCreate={() => onOpenCreate("active")}
              onSwitchToSimulation={onSwitchToSimulation}
            />
          </div>
        ) : isFilterEmpty ? (
          <div className="p-6">
            <EmptyFilterBanner onResetFilters={onResetFilters} />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {goals.map((goal) => {
              const progress = getProgress(goal.id);
              const stage = STAGE_BY_STATUS[goal.status];
              const conCount = contributors.filter((c) => c.goalId === goal.id).length;
              const msCount = milestones.filter((m) => m.goalId === goal.id).length;
              const isSelected = selectedGoalId === goal.id;

              return (
                <div
                  key={goal.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 transition-colors ${
                    isSelected ? "bg-primary/[0.06]" : "hover:bg-muted/35"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectGoal(goal.id)}
                    className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>{goal.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDateId(goal.targetDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{conCount} kontributor</span>
                      <span aria-hidden="true">·</span>
                      <span>{msCount} checkpoint</span>
                    </div>
                    <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                      {goal.title}
                    </div>
                  </button>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28 space-y-1">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="text-muted-foreground">Progres</span>
                        <span className="font-semibold text-foreground">{progress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${stage.barFill}`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <select
                      aria-label={`Pindah tahap ${goal.title}`}
                      value={goal.status}
                      onChange={(e) =>
                        onMoveStage(goal.id, e.target.value as GoalStatus)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                    >
                      {GOAL_STAGE_COLUMNS.map((col) => (
                        <option key={col.status} value={col.status}>
                          {col.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Compute category groups if grouping === "category"
  const categoryGroups: { label: string; items: Goal[] }[] =
    grouping === "category" && goals.length > 0
      ? Array.from(new Set(goals.map((g) => g.category))).map((cat) => ({
          label: cat,
          items: goals.filter((g) => g.category === cat),
        }))
      : [{ label: "", items: goals }];

  return (
    <div className="flex-1 min-w-0 space-y-3">
      {/* Honest Empty or Filter-Empty Notice ABOVE the preserved 4 Kanban columns (PDF T04 hlm. 1) */}
      {isTrulyEmpty && (
        <EmptyGoalBanner
          dataMode={dataMode}
          onOpenCreate={() => onOpenCreate("active")}
          onSwitchToSimulation={onSwitchToSimulation}
        />
      )}
      {isFilterEmpty && (
        <EmptyFilterBanner onResetFilters={onResetFilters} />
      )}

      {/* Preserved 4-Column Pipeline Board (Standard or Category Swimlanes) */}
      <div className="space-y-4">
        {categoryGroups.map((group) => {
          const groupKey = group.label || "all";

          return (
            <div key={groupKey} className="space-y-2">
              {group.label && (
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold text-foreground tracking-tight">
                    {group.label}
                  </h2>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {group.items.length} sasaran
                  </span>
                </div>
              )}

              <div className="overflow-x-auto pb-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
                  {GOAL_STAGE_COLUMNS.map((col) => {
                    const colGoals = group.items.filter(
                      (g) => g.status === col.status
                    );
                    const dropKey = `${groupKey}:${col.status}`;
                    const isDropTarget = dragOverKey === dropKey;

                    return (
                      <section
                        key={dropKey}
                        aria-label={`Kolom tahap ${col.label}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverKey !== dropKey) setDragOverKey(dropKey);
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setDragOverKey((prev) => (prev === dropKey ? null : prev));
                          }
                        }}
                        onDrop={(e) => handleDropOnStage(e, col.status)}
                        className={`flex flex-col rounded-xl border transition-colors min-h-[260px] ${
                          isDropTarget
                            ? "border-primary bg-primary/[0.04] ring-1 ring-primary/35"
                            : "border-border bg-muted/25"
                        }`}
                      >
                        {/* Column Header (shows count ONLY when column has data per PDF T04 hlm. 1) */}
                        <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-border/70">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`size-2 rounded-xs shrink-0 ${col.markerClass}`}
                            />
                            <h3 className="text-xs font-semibold text-foreground truncate">
                              {col.label}
                            </h3>
                            {colGoals.length > 0 && (
                              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                                {colGoals.length}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenCreate(col.status)}
                            title={`Tambah sasaran di tahap ${col.label}`}
                            aria-label={`Tambah sasaran di tahap ${col.label}`}
                            className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>

                        {/* Column Cards Area */}
                        <div className="flex-1 p-2.5 space-y-2.5">
                          {colGoals.length === 0 ? (
                            <div className="h-full min-h-[172px] rounded-lg border border-dashed border-border/70 flex flex-col items-center justify-center p-4 text-center">
                              <p className="text-[11px] text-muted-foreground leading-relaxed max-w-[180px]">
                                {isTrulyEmpty
                                  ? col.description
                                  : `Belum ada sasaran di tahap ${col.shortLabel.toLowerCase()}.`}
                              </p>
                              <button
                                type="button"
                                onClick={() => onOpenCreate(col.status)}
                                className="mt-2.5 text-[11px] font-medium text-foreground/80 hover:text-primary transition-colors cursor-pointer"
                              >
                                + Tambah sasaran
                              </button>
                            </div>
                          ) : (
                            colGoals.map((goal) => {
                              const progress = getProgress(goal.id);
                              const conCount = contributors.filter(
                                (c) => c.goalId === goal.id
                              ).length;
                              const msList = milestones.filter(
                                (m) => m.goalId === goal.id
                              );
                              const msDone = msList.filter(
                                (m) => m.status === "achieved"
                              ).length;
                              const chkCount = checkIns.filter(
                                (ci) => ci.goalId === goal.id
                              ).length;
                              const isSelected = selectedGoalId === goal.id;
                              const isDragging = draggingId === goal.id;

                              return (
                                <GoalCard
                                  key={goal.id}
                                  goal={goal}
                                  column={col}
                                  progress={progress}
                                  conCount={conCount}
                                  msCount={msList.length}
                                  msDone={msDone}
                                  chkCount={chkCount}
                                  isSelected={isSelected}
                                  isDragging={isDragging}
                                  onSelect={() => onSelectGoal(goal.id)}
                                  onMoveStage={(next) => onMoveStage(goal.id, next)}
                                  onDragStart={(e) => handleDragStart(e, goal.id)}
                                  onDragEnd={handleDragEnd}
                                  onKeyDown={(e) => handleCardKeyMove(e, goal)}
                                />
                              );
                            })
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GoalCard({
  goal,
  column,
  progress,
  conCount,
  msCount,
  msDone,
  chkCount,
  isSelected,
  isDragging,
  onSelect,
  onMoveStage,
  onDragStart,
  onDragEnd,
  onKeyDown,
}: {
  goal: Goal;
  column: GoalStageColumn;
  progress: number;
  conCount: number;
  msCount: number;
  msDone: number;
  chkCount: number;
  isSelected: boolean;
  isDragging: boolean;
  onSelect: () => void;
  onMoveStage: (status: GoalStatus) => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}) {
  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onKeyDown={onKeyDown}
      className={`group rounded-lg border bg-card p-3.5 transition-all space-y-2.5 ${
        isSelected
          ? "border-primary ring-1 ring-primary/35 shadow-xs"
          : "border-border hover:border-foreground/25"
      } ${isDragging ? "opacity-45 scale-[0.99]" : "opacity-100"}`}
    >
      {/* Top quiet unboxed metadata kicker + drag affordance */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-medium text-foreground/75 truncate">
            {goal.category}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{formatShortDateId(goal.targetDate)}</span>
        </div>
        <span
          aria-hidden="true"
          title="Seret untuk pindah kolom, atau gunakan pilihan tahap di bawah"
          className="text-muted-foreground/50 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="size-3.5" />
        </span>
      </div>

      {/* Main clickable card body */}
      <button
        type="button"
        onClick={onSelect}
        className="w-full text-left space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded cursor-pointer"
      >
        <h4 className="text-xs sm:text-[13px] font-semibold text-foreground leading-snug group-hover:text-primary transition-colors">
          {goal.title}
        </h4>
        {goal.description && (
          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
            {goal.description}
          </p>
        )}
      </button>

      {/* Progress Indicator */}
      <div className="space-y-1 pt-0.5">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="text-muted-foreground">Progres</span>
          <span className={`font-semibold ${column.accentText}`}>
            {progress}%
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${column.barFill}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Footer: Unboxed counts + Keyboard-Accessible Stage Transition Control */}
      <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
        <div className="text-[11px] text-muted-foreground tabular-nums truncate">
          {conCount > 0
            ? `${conCount} kontributor`
            : msCount > 0
            ? `${msDone}/${msCount} checkpoint`
            : `${chkCount} check-in`}
        </div>

        <select
          aria-label={`Pindah tahap untuk ${goal.title}`}
          value={goal.status}
          onChange={(e) => onMoveStage(e.target.value as GoalStatus)}
          onClick={(e) => e.stopPropagation()}
          className="px-2 py-1 rounded-md bg-background border border-border text-[11px] font-medium text-foreground hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer shrink-0"
        >
          {GOAL_STAGE_COLUMNS.map((opt) => (
            <option key={opt.status} value={opt.status}>
              → {opt.shortLabel}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}

function EmptyGoalBanner({
  dataMode,
  onOpenCreate,
  onSwitchToSimulation,
}: {
  dataMode: GoalDataMode;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-card border border-border">
      <div className="flex items-start gap-3 min-w-0">
        <div className="size-8 rounded-lg bg-muted border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
          <Target className="size-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-semibold text-foreground">
            Papan sasaran masih kosong
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Keempat kolom tahap di bawah siap digunakan. Tambahkan sasaran pertama untuk mulai melacak progres lintas tahap.{" "}
            {dataMode === "local" &&
              "Data tersimpan secara lokal di browser ini dan belum tersinkron ke server."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>Tambah Goal Pertama</span>
        </button>
        {dataMode === "local" && (
          <button
            type="button"
            onClick={onSwitchToSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-background border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="size-3.5" />
            <span>Lihat Pratinjau Simulasi</span>
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyFilterBanner({ onResetFilters }: { onResetFilters: () => void }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-card border border-border">
      <div>
        <h3 className="text-xs font-semibold text-foreground">
          Tidak ada sasaran yang cocok dengan filter aktif
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Reset filter pencarian atau kategori untuk menampilkan kembali seluruh kartu di papan tahap.
        </p>
      </div>
      <button
        type="button"
        onClick={onResetFilters}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RotateCcw className="size-3.5" />
        <span>Reset Filter</span>
      </button>
    </div>
  );
}
