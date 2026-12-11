import React, { useMemo } from "react";
import { Plus, Clock, Users, MapPin } from "lucide-react";
import {
  CalendarPeriodView,
  GRID_END_HOUR,
  GRID_START_HOUR,
  HOUR_HEIGHT_PX,
  UnifiedCalendarItem,
  computeBlockGeometry,
  formatDayHeader,
  formatLongDate,
  getMonthGridDates,
  getTodayIso,
  getWeekDates,
  minutesToDurationLabel,
  padHour,
  timeToMinutes,
} from "../scheduleCalendarUtils";

interface ScheduleCalendarCanvasProps {
  view: CalendarPeriodView;
  anchorDate: string;
  items: UnifiedCalendarItem[];
  selectedItemKey: string | null;
  onSelectItem: (item: UnifiedCalendarItem) => void;
  onSlotClick: (date: string, startTime?: string, endTime?: string, allDay?: boolean) => void;
  onJumpToDay?: (date: string) => void;
}

interface PositionedTimedItem {
  item: UnifiedCalendarItem;
  topPx: number;
  heightPx: number;
  colIndex: number;
  colCount: number;
}

/** Partition overlapping timed events within a single day into clean side-by-side lanes. */
function layoutDayTimedItems(dayItems: UnifiedCalendarItem[]): PositionedTimedItem[] {
  const sorted = [...dayItems].sort((a, b) =>
    (a.startTime ?? "").localeCompare(b.startTime ?? "")
  );

  // Greedy lane assignment per overlap cluster
  const result: PositionedTimedItem[] = [];
  let cluster: { item: UnifiedCalendarItem; start: number; end: number; lane: number }[] = [];
  let clusterMaxEnd = -1;

  const flushCluster = () => {
    if (cluster.length === 0) return;
    const totalCols = Math.max(...cluster.map((c) => c.lane)) + 1;
    for (const c of cluster) {
      const { topPx, heightPx } = computeBlockGeometry(c.item.startTime, c.item.endTime);
      result.push({
        item: c.item,
        topPx,
        heightPx,
        colIndex: c.lane,
        colCount: totalCols,
      });
    }
    cluster = [];
    clusterMaxEnd = -1;
  };

  for (const item of sorted) {
    const start = timeToMinutes(item.startTime);
    let end = timeToMinutes(item.endTime);
    if (end <= start) end = GRID_END_HOUR * 60;

    if (cluster.length > 0 && start >= clusterMaxEnd) {
      flushCluster();
    }

    const usedLanes = new Set(
      cluster.filter((c) => c.end > start).map((c) => c.lane)
    );
    let lane = 0;
    while (usedLanes.has(lane)) lane++;

    cluster.push({ item, start, end, lane });
    clusterMaxEnd = Math.max(clusterMaxEnd, end);
  }
  flushCluster();
  return result;
}

const HOURS = Array.from(
  { length: GRID_END_HOUR - GRID_START_HOUR },
  (_, i) => GRID_START_HOUR + i
);
const WEEKDAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function ScheduleCalendarCanvas({
  view,
  anchorDate,
  items,
  selectedItemKey,
  onSelectItem,
  onSlotClick,
  onJumpToDay,
}: ScheduleCalendarCanvasProps) {
  const todayIso = getTodayIso();

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [items]);

  // Live current-time bar offset (if within visible grid hours)
  const nowMinutes = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, []);
  const nowIndicatorTopPx =
    nowMinutes >= GRID_START_HOUR * 60 && nowMinutes <= GRID_END_HOUR * 60
      ? ((nowMinutes - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT_PX
      : null;

  // =========================================================================
  // VIEW 1 & 2: DAY / WEEK TIME GRID (Core T05 Slot-Based Grid)
  // =========================================================================
  if (view === "day" || view === "week") {
    const visibleDays = view === "day" ? [anchorDate] : getWeekDates(anchorDate);
    const totalGridHeight = HOURS.length * HOUR_HEIGHT_PX;

    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-auto">
          <div className={view === "week" ? "min-w-[740px]" : "min-w-0"}>
            {/* Sticky Column Headers + Dedicated All-Day Band */}
            <div className="sticky top-0 z-20 bg-card border-b border-border">
              {/* Day Header Row */}
              <div
                className="grid border-b border-border"
                style={{
                  gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                }}
              >
                <div className="px-2 py-2.5 text-[10px] font-medium text-muted-foreground flex items-end justify-end border-r border-border">
                  WIB
                </div>
                {visibleDays.map((iso) => {
                  const { weekday, dayNum } = formatDayHeader(iso);
                  const isToday = iso === todayIso;
                  return (
                    <div
                      key={iso}
                      className={`px-2.5 py-2 border-r last:border-r-0 border-border flex items-center justify-between gap-1 ${
                        isToday ? "bg-primary/5" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onJumpToDay?.(iso)}
                        className="flex items-center gap-1.5 text-left cursor-pointer group"
                      >
                        <span className="text-[11px] font-medium text-muted-foreground uppercase">
                          {weekday}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center size-6 rounded-full text-xs font-semibold tabular-nums ${
                            isToday
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground group-hover:bg-muted"
                          }`}
                        >
                          {dayNum}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSlotClick(iso, "09:00", "10:00", false)}
                        title={`Tambah jadwal pada ${iso}`}
                        aria-label={`Tambah jadwal pada ${iso}`}
                        className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* All-Day Band (Distinguishing All-Day vs Timed per T05 spec) */}
              <div
                className="grid bg-muted/25"
                style={{
                  gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                }}
              >
                <div className="px-2 py-2 text-[10px] font-medium text-muted-foreground text-right border-r border-border leading-tight">
                  Sepanjang
                  <br />
                  Hari
                </div>
                {visibleDays.map((iso) => {
                  const allDayItems = (itemsByDate.get(iso) ?? []).filter((i) => i.allDay);
                  return (
                    <div
                      key={iso}
                      onClick={() => onSlotClick(iso, undefined, undefined, true)}
                      title="Klik untuk menambah kegiatan sepanjang hari"
                      className="min-h-[38px] p-1 border-r last:border-r-0 border-border space-y-1 cursor-pointer hover:bg-muted/40 transition-colors"
                    >
                      {allDayItems.map((item) => {
                        const isSelected = item.key === selectedItemKey;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectItem(item);
                            }}
                            className={`w-full text-left px-2 py-1 rounded-md border text-[11px] font-medium truncate flex items-center gap-1.5 transition-all cursor-pointer ${
                              item.cardClass
                            } ${isSelected ? "ring-2 ring-ring" : ""}`}
                          >
                            <span className={`size-1.5 rounded-full shrink-0 ${item.dotClass}`} />
                            <span className="truncate">{item.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hourly Time Grid */}
            <div
              className="grid relative"
              style={{
                gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                height: `${totalGridHeight}px`,
              }}
            >
              {/* Left Hour Axis */}
              <div className="border-r border-border bg-card/30 relative select-none">
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: `${HOUR_HEIGHT_PX}px` }}
                    className="pr-2 -mt-2 text-right text-[11px] text-muted-foreground tabular-nums"
                  >
                    {hour > GRID_START_HOUR ? padHour(hour) : ""}
                  </div>
                ))}
              </div>

              {/* Day Columns with Clickable Empty Slots + Positioned Timed Events */}
              {visibleDays.map((iso) => {
                const isToday = iso === todayIso;
                const timedItems = (itemsByDate.get(iso) ?? []).filter((i) => !i.allDay);
                const positioned = layoutDayTimedItems(timedItems);

                return (
                  <div
                    key={iso}
                    className={`relative border-r last:border-r-0 border-border ${
                      isToday ? "bg-primary/[0.02]" : ""
                    }`}
                  >
                    {/* Clickable Hour Slots */}
                    {HOURS.map((hour) => {
                      const slotStart = padHour(hour);
                      const slotEnd = padHour(Math.min(23, hour + 1));
                      return (
                        <button
                          key={hour}
                          type="button"
                          onClick={() => onSlotClick(iso, slotStart, slotEnd, false)}
                          aria-label={`Jadwalkan pada ${iso} pukul ${slotStart}`}
                          style={{ height: `${HOUR_HEIGHT_PX}px` }}
                          className="group w-full block border-b border-border/60 hover:bg-muted/40 transition-colors text-left px-2 py-1 cursor-pointer focus:outline-none focus-visible:bg-muted/60"
                        >
                          <span className="opacity-0 group-hover:opacity-100 text-[10px] text-muted-foreground transition-opacity">
                            + {slotStart}
                          </span>
                        </button>
                      );
                    })}

                    {/* Live Current Time Line */}
                    {isToday && nowIndicatorTopPx !== null && (
                      <div
                        style={{ top: `${nowIndicatorTopPx}px` }}
                        className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
                      >
                        <span className="size-2 rounded-full bg-rose-500 -ml-1" />
                        <div className="h-[1.5px] flex-1 bg-rose-500" />
                      </div>
                    )}

                    {/* Positioned Timed Event & Shift Blocks */}
                    {positioned.map(({ item, topPx, heightPx, colIndex, colCount }) => {
                      const isSelected = item.key === selectedItemKey;
                      const widthPct = 100 / colCount;
                      const leftPct = colIndex * widthPct;
                      const isCompact = heightPx < 46;

                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectItem(item);
                          }}
                          style={{
                            top: `${topPx + 1}px`,
                            height: `${heightPx - 2}px`,
                            left: `calc(${leftPct}% + 3px)`,
                            width: `calc(${widthPct}% - 6px)`,
                          }}
                          className={`absolute z-10 rounded-lg border px-2 py-1 text-left overflow-hidden flex flex-col justify-start transition-all cursor-pointer ${
                            item.cardClass
                          } ${isSelected ? "ring-2 ring-ring shadow-sm z-20" : ""}`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`size-1.5 rounded-full shrink-0 ${item.dotClass}`} />
                            <span className="text-[11px] font-semibold truncate leading-tight">
                              {item.title}
                            </span>
                          </div>
                          {!isCompact && (
                            <div className="text-[10px] opacity-80 tabular-nums truncate mt-0.5">
                              {item.startTime}–{item.endTime}
                              {item.participants.length > 0
                                ? ` · ${item.participants.slice(0, 2).join(", ")}${
                                    item.participants.length > 2
                                      ? ` +${item.participants.length - 2}`
                                      : ""
                                  }`
                                : ""}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: MONTH GRID
  // =========================================================================
  if (view === "month") {
    const gridDays = getMonthGridDates(anchorDate);

    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-auto bg-background">
        <div className="min-w-[680px] flex-1 flex flex-col">
          {/* Weekday Header */}
          <div className="grid grid-cols-7 border-b border-border bg-card sticky top-0 z-10">
            {WEEKDAY_NAMES.map((dayName) => (
              <div
                key={dayName}
                className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-r last:border-r-0 border-border"
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* 6x7 Month Matrix */}
          <div className="grid grid-cols-7 flex-1 auto-rows-[minmax(112px,1fr)]">
            {gridDays.map(({ iso, inCurrentMonth }) => {
              const isToday = iso === todayIso;
              const dayItems = itemsByDate.get(iso) ?? [];
              const allDayList = dayItems.filter((i) => i.allDay);
              const timedList = dayItems.filter((i) => !i.allDay);
              const ordered = [...allDayList, ...timedList];
              const visible = ordered.slice(0, 3);
              const overflowCount = Math.max(0, ordered.length - visible.length);
              const dayNum = Number(iso.split("-")[2]);

              return (
                <div
                  key={iso}
                  onClick={() => onSlotClick(iso, "09:00", "10:00", false)}
                  className={`group border-r border-b border-border p-1.5 flex flex-col gap-1 cursor-pointer transition-colors hover:bg-muted/30 ${
                    inCurrentMonth ? "bg-background" : "bg-muted/25 text-muted-foreground"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToDay?.(iso);
                      }}
                      className={`size-6 rounded-full text-xs font-medium tabular-nums flex items-center justify-center cursor-pointer ${
                        isToday
                          ? "bg-primary text-primary-foreground font-semibold"
                          : inCurrentMonth
                          ? "text-foreground hover:bg-muted"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {dayNum}
                    </button>
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] text-muted-foreground transition-opacity pr-1">
                      + Tambah
                    </span>
                  </div>

                  <div className="space-y-1 flex-1 min-w-0">
                    {visible.map((item) => {
                      const isSelected = item.key === selectedItemKey;
                      if (item.allDay) {
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectItem(item);
                            }}
                            className={`w-full text-left px-1.5 py-0.5 rounded border text-[11px] font-medium truncate block cursor-pointer ${
                              item.cardClass
                            } ${isSelected ? "ring-2 ring-ring" : ""}`}
                          >
                            {item.title}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectItem(item);
                          }}
                          className={`w-full text-left px-1.5 py-0.5 rounded text-[11px] truncate flex items-center gap-1.5 hover:bg-muted cursor-pointer ${
                            isSelected ? "bg-muted ring-1 ring-ring" : ""
                          }`}
                        >
                          <span className={`size-1.5 rounded-full shrink-0 ${item.dotClass}`} />
                          <span className="tabular-nums text-muted-foreground shrink-0">
                            {item.startTime}
                          </span>
                          <span className="truncate text-foreground font-medium">
                            {item.title}
                          </span>
                        </button>
                      );
                    })}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToDay?.(iso);
                        }}
                        className="text-[10px] font-medium text-muted-foreground hover:text-foreground px-1.5 cursor-pointer"
                      >
                        +{overflowCount} lainnya
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: AGENDA LIST (Optimized for Narrow/Mobile Screens per T05)
  // =========================================================================
  const weekDays = getWeekDates(anchorDate);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-background">
      {weekDays.map((iso) => {
        const isToday = iso === todayIso;
        const dayItems = itemsByDate.get(iso) ?? [];
        const allDayItems = dayItems.filter((i) => i.allDay);
        const timedItems = dayItems.filter((i) => !i.allDay);

        return (
          <section
            key={iso}
            className="rounded-xl border border-border bg-card/50 overflow-hidden"
          >
            <div
              className={`px-4 py-2.5 border-b border-border flex items-center justify-between gap-2 ${
                isToday ? "bg-primary/5" : "bg-muted/30"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-foreground truncate">
                  {formatLongDate(iso)}
                </span>
                {isToday && (
                  <span className="text-[11px] font-medium text-primary">· Hari Ini</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSlotClick(iso, "09:00", "10:00", false)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground px-2 py-1 rounded-md hover:bg-muted transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="size-3.5" />
                Jadwalkan
              </button>
            </div>

            {dayItems.length === 0 ? (
              <div className="px-4 py-3 text-xs text-muted-foreground flex items-center justify-between">
                <span>Slot waktu tersedia sepanjang hari (06:00–22:00).</span>
                <button
                  type="button"
                  onClick={() => onSlotClick(iso, "09:00", "10:00", false)}
                  className="text-xs font-medium text-foreground underline cursor-pointer"
                >
                  Isi slot
                </button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {/* All-Day Section */}
                {allDayItems.length > 0 && (
                  <div className="p-3 bg-muted/20 space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Sepanjang Hari
                    </div>
                    {allDayItems.map((item) => {
                      const isSelected = item.key === selectedItemKey;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            item.cardClass
                          } ${isSelected ? "ring-2 ring-ring" : ""}`}
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className={`size-2 rounded-full shrink-0 ${item.dotClass}`} />
                            <span className="font-medium truncate">{item.title}</span>
                          </div>
                          <span className="text-[11px] opacity-80 shrink-0">
                            {item.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Timed Section */}
                {timedItems.map((item) => {
                  const isSelected = item.key === selectedItemKey;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted/40 transition-colors cursor-pointer ${
                        isSelected ? "bg-muted/70" : ""
                      }`}
                    >
                      <div className="w-24 shrink-0 text-xs tabular-nums">
                        <div className="font-semibold text-foreground">
                          {item.startTime}–{item.endTime}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {minutesToDurationLabel(item.startTime, item.endTime)}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`size-2 rounded-full shrink-0 ${item.dotClass}`} />
                          <span className="text-xs font-semibold text-foreground truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            {item.subtitle}
                          </span>
                          {item.participants.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="size-3" />
                              {item.participants.join(", ")}
                            </span>
                          )}
                          {item.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" />
                              {item.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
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
