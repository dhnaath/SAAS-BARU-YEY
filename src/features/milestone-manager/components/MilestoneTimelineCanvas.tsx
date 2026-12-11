import React, { useMemo, useRef, useEffect } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  Diamond,
  Eye,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  MilestoneDataMode,
  MilestoneLayoutMode,
  Prerequisite,
  StrategicMilestone,
  TimelineScale,
} from "../types";
import {
  MILESTONE_STATUS_META,
  PREREQ_STATUS_META,
  SOURCE_TYPE_LABELS,
  TimelineAxisMetrics,
  diffDaysIso,
  formatFullDateId,
  formatShortDateId,
  getScheduleConflicts,
  resolvePrerequisiteRange,
} from "../timelineUtils";

const MILESTONE_ROW_HEIGHT = 56;
const PREREQ_ROW_HEIGHT = 40;
const AXIS_HEADER_HEIGHT = 56;

interface MilestoneTimelineCanvasProps {
  milestones: StrategicMilestone[];
  totalMilestonesCount: number;
  prerequisites: Prerequisite[];
  axis: TimelineAxisMetrics;
  scale: TimelineScale;
  layoutMode: MilestoneLayoutMode;
  dataMode: MilestoneDataMode;
  selectedMilestoneId: string | null;
  expandedIds: Record<string, boolean>;
  showPrerequisites: boolean;
  showDependencies: boolean;
  scrollSignal: number;
  onSelectMilestone: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
  onResetFilters: () => void;
}

type TimelineRow =
  | {
      kind: "milestone";
      key: string;
      milestone: StrategicMilestone;
      prereqs: Prerequisite[];
      conflicts: Prerequisite[];
      y: number;
      height: number;
      spanStartX: number | null;
      milestoneX: number;
    }
  | {
      kind: "prerequisite";
      key: string;
      milestone: StrategicMilestone;
      milestoneY: number;
      milestoneX: number;
      prerequisite: Prerequisite;
      startDate: string;
      endDate: string;
      startX: number;
      endX: number;
      isConflict: boolean;
      y: number;
      height: number;
    };

export function MilestoneTimelineCanvas({
  milestones,
  totalMilestonesCount,
  prerequisites,
  axis,
  layoutMode,
  dataMode,
  selectedMilestoneId,
  expandedIds,
  showPrerequisites,
  showDependencies,
  scrollSignal,
  onSelectMilestone,
  onToggleExpand,
  onOpenCreate,
  onSwitchToSimulation,
  onResetFilters,
}: MilestoneTimelineCanvasProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Center on "Today" when requested or on initial mount
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || axis.todayX === null) return;
    const viewportW = el.clientWidth;
    const stickyCol = viewportW >= 768 ? 304 : 200;
    const visibleTimelineW = Math.max(240, viewportW - stickyCol);
    const targetLeft = Math.max(0, axis.todayX - visibleTimelineW * 0.28);
    el.scrollTo({ left: targetLeft, behavior: scrollSignal > 0 ? "smooth" : "auto" });
  }, [axis.todayX, scrollSignal]);

  const { rows, totalBodyHeight } = useMemo(() => {
    const builtRows: TimelineRow[] = [];
    let currentY = 0;

    milestones.forEach((milestone) => {
      const mPrereqs = prerequisites.filter(
        (p) => p.strategicMilestoneId === milestone.id
      );
      const conflicts = getScheduleConflicts(milestone, mPrereqs);
      const milestoneX = axis.dateToX(milestone.targetDate) + axis.dayWidthPx * 0.5;

      let earliestStartX: number | null = null;
      const resolvedPrereqs = mPrereqs.map((p, idx) => {
        const { startDate, endDate } = resolvePrerequisiteRange(
          p,
          milestone.targetDate,
          idx
        );
        const startX = axis.dateToX(startDate);
        const endX = Math.max(
          startX + Math.max(18, axis.dayWidthPx),
          axis.dateToX(endDate) + axis.dayWidthPx
        );
        if (earliestStartX === null || startX < earliestStartX) {
          earliestStartX = startX;
        }
        const isConflict =
          p.currentStatus !== "completed" &&
          diffDaysIso(milestone.targetDate, endDate) > 0;
        return { p, startDate, endDate, startX, endX, isConflict };
      });

      const milestoneY = currentY;
      builtRows.push({
        kind: "milestone",
        key: `ms-${milestone.id}`,
        milestone,
        prereqs: mPrereqs,
        conflicts,
        y: milestoneY,
        height: MILESTONE_ROW_HEIGHT,
        spanStartX: earliestStartX,
        milestoneX,
      });
      currentY += MILESTONE_ROW_HEIGHT;

      const isExpanded = expandedIds[milestone.id] ?? true;
      if (showPrerequisites && isExpanded && resolvedPrereqs.length > 0) {
        resolvedPrereqs.forEach((item) => {
          builtRows.push({
            kind: "prerequisite",
            key: `pre-${item.p.id}`,
            milestone,
            milestoneY,
            milestoneX,
            prerequisite: item.p,
            startDate: item.startDate,
            endDate: item.endDate,
            startX: item.startX,
            endX: item.endX,
            isConflict: item.isConflict,
            y: currentY,
            height: PREREQ_ROW_HEIGHT,
          });
          currentY += PREREQ_ROW_HEIGHT;
        });
      }
    });

    return {
      rows: builtRows,
      totalBodyHeight: Math.max(currentY, 320),
    };
  }, [milestones, prerequisites, axis, expandedIds, showPrerequisites]);

  const dependencyPaths = useMemo(() => {
    if (!showDependencies || !showPrerequisites) return [];
    return rows
      .filter((r): r is Extract<TimelineRow, { kind: "prerequisite" }> => r.kind === "prerequisite")
      .map((row) => {
        const startX = row.endX;
        const startY = row.y + row.height / 2;
        const targetX = row.milestoneX;
        const targetY = row.milestoneY + MILESTONE_ROW_HEIGHT / 2 + 8;

        const isSelected = selectedMilestoneId === row.milestone.id;
        const turnX =
          targetX >= startX + 12 ? targetX : Math.max(startX + 12, targetX + 12);

        const d =
          targetX >= startX + 12
            ? `M ${startX} ${startY} L ${targetX} ${startY} L ${targetX} ${targetY}`
            : `M ${startX} ${startY} L ${turnX} ${startY} L ${turnX} ${targetY + 8} L ${targetX} ${targetY + 8} L ${targetX} ${targetY}`;

        return {
          key: `dep-${row.key}`,
          d,
          targetX,
          targetY,
          isSelected,
          isConflict: row.isConflict,
          isCritical: row.prerequisite.isCritical,
        };
      });
  }, [rows, showDependencies, showPrerequisites, selectedMilestoneId]);

  const isTrulyEmpty = totalMilestonesCount === 0;
  const isFilterEmpty = totalMilestonesCount > 0 && milestones.length === 0;

  // Compact responsive list layout (mobile-friendly or toggled explicitly)
  if (layoutMode === "list") {
    return (
      <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden">
        {isTrulyEmpty ? (
          <EmptyMilestoneState
            dataMode={dataMode}
            onOpenCreate={onOpenCreate}
            onSwitchToSimulation={onSwitchToSimulation}
          />
        ) : isFilterEmpty ? (
          <EmptyFilterState onResetFilters={onResetFilters} />
        ) : (
          <div className="divide-y divide-border">
            {milestones.map((m) => {
              const mPrereqs = prerequisites.filter(
                (p) => p.strategicMilestoneId === m.id
              );
              const conflicts = getScheduleConflicts(m, mPrereqs);
              const statusMeta = MILESTONE_STATUS_META[m.status];
              const isSelected = selectedMilestoneId === m.id;
              const isExpanded = expandedIds[m.id] ?? true;

              return (
                <div
                  key={m.id}
                  className={`transition-colors ${
                    isSelected ? "bg-primary/[0.05]" : "bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleExpand(m.id)}
                        aria-label={isExpanded ? "Tutup pendahulu" : "Buka pendahulu"}
                        className="mt-0.5 size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                      >
                        {isExpanded ? (
                          <ChevronDown className="size-4" />
                        ) : (
                          <ChevronRight className="size-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectMilestone(m.id)}
                        className="text-left min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`size-2.5 rotate-45 shrink-0 ${statusMeta.diamondBg}`}
                          />
                          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {m.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-muted-foreground tabular-nums">
                          <span className="font-medium text-foreground/85">
                            {formatFullDateId(m.targetDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-medium ${statusMeta.textClass}`}>
                            {statusMeta.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{m.ownerName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{mPrereqs.length} pendahulu</span>
                          {conflicts.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-rose-700 dark:text-rose-400 font-medium inline-flex items-center gap-1">
                                <AlertTriangle className="size-3" />
                                {conflicts.length} konflik tanggal
                              </span>
                            </>
                          )}
                        </div>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectMilestone(m.id)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
                    >
                      Detail
                    </button>
                  </div>

                  {showPrerequisites && isExpanded && mPrereqs.length > 0 && (
                    <div className="pl-11 pr-4 pb-3 space-y-1.5">
                      {mPrereqs.map((p, idx) => {
                        const { startDate, endDate } = resolvePrerequisiteRange(
                          p,
                          m.targetDate,
                          idx
                        );
                        const pMeta = PREREQ_STATUS_META[p.currentStatus];
                        const isConflict =
                          p.currentStatus !== "completed" &&
                          diffDaysIso(m.targetDate, endDate) > 0;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectMilestone(m.id)}
                            className="w-full text-left flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-foreground truncate">
                                {p.title}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums mt-0.5">
                                <span>{SOURCE_TYPE_LABELS[p.sourceType]}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {formatShortDateId(startDate)} – {formatShortDateId(endDate)}
                                </span>
                                {p.isCritical && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-rose-700 dark:text-rose-400 font-medium">
                                      Kritis
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-medium whitespace-nowrap ${
                                isConflict
                                  ? "text-rose-700 dark:text-rose-400"
                                  : pMeta.textClass
                              }`}
                            >
                              {isConflict ? "Melewati tonggak" : pMeta.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Primary T13 Split View: Sticky Hierarchy List + Synchronized Horizontal Time Axis
  return (
    <div className="flex-1 min-w-0 bg-card border border-border rounded-xl overflow-hidden flex flex-col">
      {/* Legend Strip inside Canvas Top */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/25 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rotate-45 bg-foreground inline-block"
            />
            <span>Tonggak (1 tanggal)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-4 h-2 rounded-xs bg-primary/25 border border-primary/50 inline-block"
            />
            <span>Aktivitas pendahulu (berdurasi)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-3.5 h-px bg-rose-600 dark:bg-rose-400 inline-block"
            />
            <span>Garis hari ini</span>
          </span>
        </div>
        <span className="tabular-nums text-[11px]">
          Periode: {formatShortDateId(axis.rangeStartIso)} –{" "}
          {formatFullDateId(axis.rangeEndIso)}
        </span>
      </div>

      {/* Unified Horizontal Scroll Area with Sticky Hierarchy Column */}
      <div
        ref={scrollRef}
        className="relative w-full overflow-x-auto overflow-y-auto max-h-[calc(100vh-290px)] min-h-[390px]"
      >
        <div
          className="relative flex min-w-full"
          style={{ width: `calc(304px + ${axis.totalWidthPx}px)` }}
        >
          {/* LEFT COLUMN: Sticky Hierarchy List */}
          <div className="sticky left-0 z-20 w-[220px] sm:w-[304px] shrink-0 bg-card border-r border-border shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)]">
            {/* Sticky Left Column Header */}
            <div
              className="sticky top-0 z-30 flex items-center justify-between px-3.5 border-b border-border bg-card/95 backdrop-blur-xs"
              style={{ height: AXIS_HEADER_HEIGHT }}
            >
              <span className="text-xs font-semibold text-foreground">
                Daftar Tonggak &amp; Pendahulu
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {milestones.length} item
              </span>
            </div>

            {/* Hierarchy Rows */}
            {rows.length > 0 ? (
              <div className="divide-y divide-border/60">
                {rows.map((row) => {
                  if (row.kind === "milestone") {
                    const m = row.milestone;
                    const isSelected = selectedMilestoneId === m.id;
                    const isExpanded = expandedIds[m.id] ?? true;
                    const statusMeta = MILESTONE_STATUS_META[m.status];
                    const criticalTotal = row.prereqs.filter((p) => p.isCritical).length;
                    const criticalDone = row.prereqs.filter(
                      (p) => p.isCritical && p.currentStatus === "completed"
                    ).length;

                    return (
                      <div
                        key={row.key}
                        style={{ height: row.height }}
                        className={`flex items-center gap-1.5 px-2.5 transition-colors ${
                          isSelected
                            ? "bg-primary/[0.08]"
                            : "hover:bg-muted/45"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleExpand(m.id)}
                          disabled={row.prereqs.length === 0 || !showPrerequisites}
                          aria-label={
                            isExpanded
                              ? `Ciutkan pendahulu ${m.title}`
                              : `Bentangkan pendahulu ${m.title}`
                          }
                          className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 shrink-0 transition-colors cursor-pointer"
                        >
                          {isExpanded && showPrerequisites && row.prereqs.length > 0 ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectMilestone(m.id)}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowRight" && !isExpanded) {
                              e.preventDefault();
                              onToggleExpand(m.id);
                            } else if (e.key === "ArrowLeft" && isExpanded) {
                              e.preventDefault();
                              onToggleExpand(m.id);
                            }
                          }}
                          className="flex-1 min-w-0 text-left py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`size-2.5 rotate-45 shrink-0 ${statusMeta.diamondBg}`}
                            />
                            <span className="text-xs font-semibold text-foreground truncate">
                              {m.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums mt-0.5 pl-4 truncate">
                            <span className="text-foreground/80">
                              {formatShortDateId(m.targetDate)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={statusMeta.textClass}>{statusMeta.label}</span>
                            {criticalTotal > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {criticalDone}/{criticalTotal} kritis
                                </span>
                              </>
                            )}
                          </div>
                        </button>

                        {row.conflicts.length > 0 && (
                          <span
                            title={`${row.conflicts.length} pendahulu melewati tanggal tonggak`}
                            className="text-rose-600 dark:text-rose-400 shrink-0 pr-0.5"
                          >
                            <AlertTriangle className="size-3.5" />
                          </span>
                        )}
                      </div>
                    );
                  }

                  // Child Prerequisite Row
                  const p = row.prerequisite;
                  const pMeta = PREREQ_STATUS_META[p.currentStatus];
                  const isParentSelected = selectedMilestoneId === row.milestone.id;

                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => onSelectMilestone(row.milestone.id)}
                      style={{ height: row.height }}
                      className={`w-full text-left flex items-center gap-2 pl-8 pr-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        isParentSelected
                          ? "bg-primary/[0.03] hover:bg-primary/[0.06]"
                          : "hover:bg-muted/35"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-px bg-border shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-foreground/90 truncate leading-tight">
                          {p.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground tabular-nums truncate mt-0.5">
                          <span>{SOURCE_TYPE_LABELS[p.sourceType]}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatShortDateId(row.startDate)}–{formatShortDateId(row.endDate)}
                          </span>
                          {p.isCritical && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-rose-700 dark:text-rose-400 font-medium">
                                Kritis
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className={pMeta.textClass}>{pMeta.label}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                className="flex flex-col items-center justify-center px-4 text-center text-xs text-muted-foreground"
                style={{ height: totalBodyHeight }}
              >
                <Diamond className="size-4 mb-2 opacity-40" />
                <span>
                  {isTrulyEmpty
                    ? "Belum ada tonggak terjadwal"
                    : "0 hasil pada filter aktif"}
                </span>
              </div>
            )}
          </div>

          {/* RIGHT AREA: Synchronized Time Axis & Canvas */}
          <div
            className="relative shrink-0 bg-background/50"
            style={{ width: axis.totalWidthPx }}
          >
            {/* 2-Row Sticky Calendar Header */}
            <div
              className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-xs select-none"
              style={{ height: AXIS_HEADER_HEIGHT }}
            >
              {/* Top Row: Months */}
              <div className="relative h-7 border-b border-border/60">
                {axis.monthHeaders.map((mh) => (
                  <div
                    key={mh.key}
                    style={{ left: mh.leftPx, width: mh.widthPx }}
                    className="absolute top-0 bottom-0 flex items-center px-2.5 border-r border-border/60 text-[11px] font-semibold text-foreground/85 whitespace-nowrap overflow-hidden"
                  >
                    {mh.label}
                  </div>
                ))}
              </div>

              {/* Bottom Row: Ticks (Days / Weeks / Bi-Weeks) */}
              <div className="relative h-7">
                {axis.ticks.map((tick) => (
                  <div
                    key={tick.key}
                    style={{ left: tick.leftPx, width: tick.widthPx }}
                    className={`absolute top-0 bottom-0 flex flex-col items-center justify-center border-r border-border/40 text-[10px] tabular-nums whitespace-nowrap overflow-hidden ${
                      tick.isCurrentPeriod
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 font-semibold"
                        : tick.isWeekend
                        ? "bg-muted/45 text-muted-foreground/70"
                        : "text-muted-foreground"
                    }`}
                  >
                    <span>{tick.label}</span>
                  </div>
                ))}

                {/* Today Label Pill on Axis */}
                {axis.todayX !== null && (
                  <div
                    style={{ left: axis.todayX }}
                    className="absolute -translate-x-1/2 bottom-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-[9px] font-semibold text-white leading-none shadow-2xs pointer-events-none"
                  >
                    Hari ini
                  </div>
                )}
              </div>
            </div>

            {/* Canvas Grid + Bars + Milestones + Dependency Lines */}
            <div
              className="relative"
              style={{ height: totalBodyHeight, width: axis.totalWidthPx }}
            >
              {/* Vertical Background Grid Lines */}
              <div className="absolute inset-0 pointer-events-none">
                {axis.ticks.map((tick) => (
                  <div
                    key={`grid-${tick.key}`}
                    style={{ left: tick.leftPx, width: tick.widthPx }}
                    className={`absolute top-0 bottom-0 border-r border-border/35 ${
                      tick.isWeekend ? "bg-muted/25" : ""
                    }`}
                  />
                ))}
              </div>

              {/* Horizontal Row Hairlines */}
              <div className="absolute inset-0 pointer-events-none">
                {rows.map((row) => (
                  <div
                    key={`hl-${row.key}`}
                    style={{ top: row.y, height: row.height }}
                    className={`absolute left-0 right-0 border-b border-border/45 ${
                      row.kind === "milestone" && selectedMilestoneId === row.milestone.id
                        ? "bg-primary/[0.06]"
                        : row.kind === "prerequisite" &&
                          selectedMilestoneId === row.milestone.id
                        ? "bg-primary/[0.025]"
                        : ""
                    }`}
                  />
                ))}
              </div>

              {/* Vertical Today Indicator Line */}
              {axis.todayX !== null && (
                <div
                  aria-hidden="true"
                  style={{ left: axis.todayX }}
                  className="absolute top-0 bottom-0 w-px bg-rose-600/80 dark:bg-rose-400/80 z-[6] pointer-events-none"
                />
              )}

              {/* SVG Dependency Connectors */}
              {dependencyPaths.length > 0 && (
                <svg
                  width={axis.totalWidthPx}
                  height={totalBodyHeight}
                  className="absolute inset-0 pointer-events-none z-[7]"
                >
                  {dependencyPaths.map((dep) => {
                    const strokeClass = dep.isConflict
                      ? "stroke-rose-600 dark:stroke-rose-400"
                      : dep.isSelected
                      ? "stroke-primary"
                      : "stroke-muted-foreground/45";
                    const fillClass = dep.isConflict
                      ? "fill-rose-600 dark:fill-rose-400"
                      : dep.isSelected
                      ? "fill-primary"
                      : "fill-muted-foreground/45";
                    return (
                      <g
                        key={dep.key}
                        opacity={
                          selectedMilestoneId
                            ? dep.isSelected
                              ? 0.95
                              : 0.25
                            : 0.6
                        }
                      >
                        <path
                          d={dep.d}
                          fill="none"
                          className={strokeClass}
                          strokeWidth={dep.isSelected || dep.isConflict ? 1.75 : 1.15}
                          strokeDasharray={dep.isCritical ? undefined : "3 3"}
                          strokeLinejoin="round"
                        />
                        <polygon
                          points={`${dep.targetX},${dep.targetY} ${dep.targetX - 3.5},${dep.targetY + 5} ${dep.targetX + 3.5},${dep.targetY + 5}`}
                          className={fillClass}
                        />
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* Interactive Rows: Milestone Diamonds & Prerequisite Duration Bars */}
              {rows.map((row) => {
                if (row.kind === "milestone") {
                  const m = row.milestone;
                  const statusMeta = MILESTONE_STATUS_META[m.status];
                  const isSelected = selectedMilestoneId === m.id;
                  const hasConflict = row.conflicts.length > 0;
                  const spanLeft =
                    row.spanStartX !== null
                      ? Math.min(row.spanStartX, row.milestoneX)
                      : null;
                  const spanWidth =
                    spanLeft !== null
                      ? Math.max(0, row.milestoneX - spanLeft)
                      : 0;

                  return (
                    <div
                      key={`bar-${row.key}`}
                      style={{ top: row.y, height: row.height }}
                      className="absolute left-0 right-0 z-[8]"
                    >
                      {/* Subtle Phase Envelope Connector Line */}
                      {spanLeft !== null && spanWidth > 6 && (
                        <div
                          aria-hidden="true"
                          style={{
                            left: spanLeft,
                            width: spanWidth,
                            top: row.height / 2 - 1,
                          }}
                          className={`absolute h-[2px] rounded-full ${
                            isSelected
                              ? "bg-primary/45"
                              : "bg-muted-foreground/25"
                          }`}
                        />
                      )}

                      {/* Single-Date Milestone Diamond Marker */}
                      <button
                        type="button"
                        onClick={() => onSelectMilestone(m.id)}
                        style={{
                          left: row.milestoneX,
                          top: row.height / 2,
                        }}
                        title={`${m.title} — Target ${formatFullDateId(m.targetDate)} (${statusMeta.label})`}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center cursor-pointer focus-visible:outline-none"
                      >
                        <span
                          className={`size-4 rotate-45 rounded-[2px] border-2 border-card transition-transform duration-150 group-hover:scale-115 ${
                            statusMeta.diamondBg
                          } ${
                            isSelected
                              ? `ring-4 ${statusMeta.diamondRing} scale-115`
                              : ""
                          }`}
                        />

                        {/* Inline Label beside Diamond */}
                        <span
                          className={`ml-2.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors border tabular-nums ${
                            isSelected
                              ? "bg-foreground text-background border-foreground shadow-xs"
                              : hasConflict
                              ? "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-700/70"
                              : "bg-card/95 text-foreground border-border/80 group-hover:border-foreground/40"
                          }`}
                        >
                          {formatShortDateId(m.targetDate)} · {m.title}
                          {hasConflict ? " !" : ""}
                        </span>
                      </button>
                    </div>
                  );
                }

                // Prerequisite Duration Bar
                const p = row.prerequisite;
                const pMeta = PREREQ_STATUS_META[p.currentStatus];
                const barWidth = Math.max(24, row.endX - row.startX);
                const isParentSelected = selectedMilestoneId === row.milestone.id;

                return (
                  <div
                    key={`bar-${row.key}`}
                    style={{ top: row.y, height: row.height }}
                    className="absolute left-0 right-0 z-[8]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMilestone(row.milestone.id)}
                      style={{
                        left: row.startX,
                        width: barWidth,
                        top: (row.height - 24) / 2,
                      }}
                      title={`${p.title} (${formatShortDateId(row.startDate)} – ${formatShortDateId(row.endDate)}) · ${pMeta.label}`}
                      className={`group absolute h-[24px] rounded-md border px-2 flex items-center justify-between gap-1.5 overflow-hidden cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        row.isConflict
                          ? "bg-rose-500/20 border-rose-600/60 text-rose-950 dark:bg-rose-500/25 dark:border-rose-400/70 dark:text-rose-100"
                          : pMeta.barClass
                      } ${isParentSelected ? "ring-1 ring-primary/35" : ""}`}
                    >
                      {/* Subtle Progress Fill */}
                      <span
                        aria-hidden="true"
                        style={{ width: `${pMeta.progressPct}%` }}
                        className="absolute inset-y-0 left-0 bg-current opacity-[0.10] pointer-events-none"
                      />
                      <span className="relative z-10 text-[11px] font-medium truncate">
                        {p.title}
                      </span>
                      {barWidth >= 120 && (
                        <span className="relative z-10 text-[10px] opacity-80 tabular-nums shrink-0">
                          {pMeta.label}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}

              {/* Empty States Overlaid on Visible Time Axis (PDF T13 Requirement) */}
              {(isTrulyEmpty || isFilterEmpty) && (
                <div className="sticky left-[220px] sm:left-[304px] z-10 flex items-center justify-center h-full px-6 py-8 max-w-[calc(100vw-260px)] sm:max-w-[760px]">
                  {isTrulyEmpty ? (
                    <EmptyMilestoneState
                      dataMode={dataMode}
                      onOpenCreate={onOpenCreate}
                      onSwitchToSimulation={onSwitchToSimulation}
                    />
                  ) : (
                    <EmptyFilterState onResetFilters={onResetFilters} />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyMilestoneState({
  dataMode,
  onOpenCreate,
  onSwitchToSimulation,
}: {
  dataMode: MilestoneDataMode;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}) {
  return (
    <div className="w-full max-w-md bg-card/95 backdrop-blur-xs border border-border rounded-xl p-6 text-center shadow-xs space-y-3.5">
      <div className="size-10 rounded-lg bg-muted border border-border flex items-center justify-center mx-auto text-foreground">
        <Calendar className="size-5" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground">
          Sumbu waktu tonggak masih kosong
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Tambahkan tonggak pertama untuk memetakan tanggal target dan aktivitas pendahulunya di sepanjang garis waktu.{" "}
          {dataMode === "local" &&
            "Data yang Anda buat tersimpan secara lokal di browser ini dan belum tersinkron ke server."}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>Tambah Tonggak Pertama</span>
        </button>
        {dataMode === "local" && (
          <button
            type="button"
            onClick={onSwitchToSimulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-background border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="size-3.5" />
            <span>Lihat Pratinjau Simulasi</span>
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyFilterState({ onResetFilters }: { onResetFilters: () => void }) {
  return (
    <div className="w-full max-w-sm bg-card/95 backdrop-blur-xs border border-border rounded-xl p-5 text-center shadow-xs space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">
          Tidak ada tonggak yang cocok
        </h3>
        <p className="text-xs text-muted-foreground">
          Ubah kata kunci pencarian atau reset filter status untuk menampilkan kembali seluruh tonggak pada sumbu waktu.
        </p>
      </div>
      <button
        type="button"
        onClick={onResetFilters}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-background border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
      >
        <RotateCcw className="size-3.5" />
        <span>Reset Filter</span>
      </button>
    </div>
  );
}
