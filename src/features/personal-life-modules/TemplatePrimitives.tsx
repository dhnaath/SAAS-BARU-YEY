import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Filter,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useRegisterPageTemplateInfo } from "@/app/shell-header";

/**
 * Reusable UI primitives aligned with RuangModul Studio T01–T30 templates:
 * - T01 Dashboard & Analytics (KPI strip + SVG bar/donut chart + activity list)
 * - T02 Document & Content Editor (toolbar + structured document canvas + outline)
 * - T03 Collection & Master-Detail (search/filter/sort + selectable list + right inspector)
 * - T05 Calendar & Scheduling (period nav + Day/Week/Agenda switcher + hourly slot grid)
 * - T08 Metrics & Transaction Ledger (scope + KPIs + SVG bar trend + filterable ledger + footer reconciliation)
 * - T26 Learning & Course Player (active lesson stage + right curriculum & progress tracker)
 * - T29 Administration & Configuration (left settings nav + policy controls & toggles)
 */

export interface TemplateHeaderProps {
  breadcrumb: string;
  templateCode: string;
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}

export function TemplateHeader({
  breadcrumb,
  templateCode,
  title,
  subtitle,
  rightSlot,
}: TemplateHeaderProps) {
  useRegisterPageTemplateInfo({
    breadcrumb,
    templateCode,
    title,
    subtitle,
  });

  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border/60 pb-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          {breadcrumb} · {templateCode}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">{subtitle}</p>
      </div>
      <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
        {rightSlot}
        <p className="text-[11px] text-muted-foreground">
          Data tersimpan lokal di browser ini (belum tersinkron ke server)
        </p>
      </div>
    </header>
  );
}

// ============================================================================
// T01: Dashboard & Analytics Visual Primitives
// ============================================================================

export interface T01KpiItem {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "positive" | "warning" | "danger";
}

export function T01KpiStrip({ items }: { items: T01KpiItem[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-2xl border border-border bg-card p-4 space-y-1"
        >
          <p className="text-xs text-muted-foreground">{kpi.label}</p>
          <p
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              kpi.tone === "positive"
                ? "text-emerald-600 dark:text-emerald-400"
                : kpi.tone === "warning"
                  ? "text-amber-600 dark:text-amber-400"
                  : kpi.tone === "danger"
                    ? "text-destructive"
                    : "text-foreground"
            }`}
          >
            {kpi.value}
          </p>
          {kpi.sublabel && (
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {kpi.sublabel}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function T01SvgBarChart({
  title,
  subtitle,
  bars,
  emptyLabel,
}: {
  title: string;
  subtitle?: string;
  bars: Array<{ label: string; value: number; displayValue?: string }>;
  emptyLabel: string;
}) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  const hasData = bars.some((b) => b.value > 0);
  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {!hasData ? (
        <div className="h-40 rounded-xl border border-dashed border-border/80 flex items-center justify-center text-xs text-muted-foreground text-center px-4">
          {emptyLabel}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px] grid gap-3 items-end h-44 pt-4" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
            {bars.map((b) => {
              const hPct = Math.max(4, Math.round((b.value / max) * 100));
              return (
                <div key={b.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-medium text-foreground tabular-nums">
                    {b.displayValue ?? b.value}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg bg-primary/85 transition-all"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground truncate max-w-full">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function T01SvgDonutChart({
  title,
  pct,
  centerLabel,
  legend,
}: {
  title: string;
  pct: number;
  centerLabel: string;
  legend: Array<{ label: string; value: string }>;
}) {
  const clamped = Math.min(100, Math.max(0, pct));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 110 110" className="size-28 shrink-0">
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-muted/60"
            strokeWidth="12"
          />
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-primary transition-all duration-300"
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform="rotate(-90 55 55)"
          />
          <text
            x="55"
            y="53"
            textAnchor="middle"
            className="fill-foreground text-lg font-bold"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {clamped}%
          </text>
          <text
            x="55"
            y="68"
            textAnchor="middle"
            className="fill-muted-foreground text-[9px]"
          >
            {centerLabel}
          </text>
        </svg>
        <div className="flex-1 min-w-0 space-y-2">
          {legend.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 text-xs border-b border-border/50 pb-1.5 last:border-none last:pb-0"
            >
              <span className="text-muted-foreground truncate">{row.label}</span>
              <span className="font-semibold text-foreground tabular-nums shrink-0">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// T03: Collection & Master-Detail Shell
// ============================================================================

export function T03MasterDetailShell<T extends { id: string }>({
  items,
  selectedId,
  onSelect,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  filterSlot,
  onNewClick,
  newLabel = "Tambah Baru",
  emptyTitle,
  emptyDesc,
  renderRow,
  renderInspector,
  isCreating,
  renderCreateForm,
}: {
  items: T[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchPlaceholder: string;
  filterSlot?: React.ReactNode;
  onNewClick: () => void;
  newLabel?: string;
  emptyTitle: string;
  emptyDesc: string;
  renderRow: (item: T, isSelected: boolean) => React.ReactNode;
  renderInspector: (item: T) => React.ReactNode;
  isCreating: boolean;
  renderCreateForm: () => React.ReactNode;
}) {
  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  return (
    <div className="space-y-4">
      {/* T03 Top Search / Filter / Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground"
            />
          </div>
          {filterSlot && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="size-3.5 shrink-0" />
              {filterSlot}
            </div>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Hapus filter
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onNewClick}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
        >
          <Plus className="size-3.5" />
          {newLabel}
        </button>
      </div>

      {/* T03 Split Master List (Left) + Inspector / Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2.5 bg-card/40">
              <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {emptyDesc}
              </p>
              <button
                type="button"
                onClick={onNewClick}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" />
                {newLabel}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
              {items.map((item) => {
                const isSelected = !isCreating && item.id === selectedId;
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelect(item.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-primary/8" : "hover:bg-muted/30"
                    }`}
                  >
                    {renderRow(item, isSelected)}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 rounded-2xl border border-border bg-card p-5">
          {isCreating ? (
            renderCreateForm()
          ) : selectedItem ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-xs font-semibold text-muted-foreground">
                  Inspector Detail
                </span>
                <button
                  type="button"
                  onClick={() => onSelect(null)}
                  className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Tutup inspector"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              {renderInspector(selectedItem)}
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                Pilih satu baris untuk melihat rincian
              </p>
              <p className="text-xs text-muted-foreground">
                Klik item di daftar kiri untuk membuka panel inspector, atau klik &ldquo;{newLabel}&rdquo; untuk menambah catatan baru.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// T05: Calendar & Scheduling Time-Slot Grid
// ============================================================================

export interface T05EventSlot {
  id: string;
  date: string;
  startHour: number;
  timeLabel: string;
  title: string;
  meta: string;
  done?: boolean;
}

const DEFAULT_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

export function parseStartHour(timeStr: string): number {
  const m = timeStr.match(/(\d{1,2})/);
  if (!m) return 9;
  const h = Number(m[1]);
  if (Number.isNaN(h)) return 9;
  return Math.min(21, Math.max(6, h));
}

export function T05CalendarGrid({
  selectedDate,
  onChangeDate,
  events,
  selectedEventId,
  onSelectEvent,
  onSlotClick,
  rightPanel,
}: {
  selectedDate: string;
  onChangeDate: (iso: string) => void;
  events: T05EventSlot[];
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
  onSlotClick: (hour: number) => void;
  rightPanel: React.ReactNode;
}) {
  const [viewMode, setViewMode] = useState<"day" | "agenda">("day");

  const shiftDay = (delta: number) => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return;
    dt.setDate(dt.getDate() + delta);
    onChangeDate(dt.toISOString().slice(0, 10));
  };

  const dayEvents = useMemo(
    () => events.filter((e) => e.date === selectedDate),
    [events, selectedDate]
  );

  return (
    <div className="space-y-4">
      {/* T05 Period & View Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Hari sebelumnya"
          >
            <ChevronLeft className="size-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs font-medium text-foreground tabular-nums"
          />
          <button
            type="button"
            onClick={() => shiftDay(1)}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Hari berikutnya"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeDate(new Date().toISOString().slice(0, 10))}
            className="px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Hari Ini
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-border p-0.5 bg-muted/40">
          <button
            type="button"
            onClick={() => setViewMode("day")}
            className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              viewMode === "day"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Grid Jam
          </button>
          <button
            type="button"
            onClick={() => setViewMode("agenda")}
            className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              viewMode === "agenda"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Daftar Agenda ({events.length})
          </button>
        </div>
      </div>

      {/* T05 Split Grid + Inspector/Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {viewMode === "day" ? (
            <div className="divide-y divide-border/70">
              {DEFAULT_HOURS.map((hour) => {
                const hh = `${String(hour).padStart(2, "0")}:00`;
                const slotEvents = dayEvents.filter((e) => e.startHour === hour);
                return (
                  <div
                    key={hour}
                    className="grid grid-cols-[64px_1fr] min-h-[46px] group"
                  >
                    <div className="px-3 py-2 text-[11px] text-muted-foreground tabular-nums border-r border-border/70 bg-muted/20">
                      {hh}
                    </div>
                    <div className="p-1.5 flex flex-col gap-1">
                      {slotEvents.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => onSlotClick(hour)}
                          className="w-full h-full min-h-[32px] text-left px-2.5 rounded-lg text-[11px] text-transparent group-hover:text-muted-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                        >
                          + Jadwalkan di {hh}
                        </button>
                      ) : (
                        slotEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => onSelectEvent(ev.id)}
                            className={`w-full text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                              selectedEventId === ev.id
                                ? "border-primary bg-primary/10"
                                : "border-border/80 bg-muted/35 hover:bg-muted/60"
                            }`}
                          >
                            <p
                              className={`text-xs font-semibold ${
                                ev.done
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {ev.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              {ev.timeLabel} · {ev.meta}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-xs text-muted-foreground">
              Belum ada kegiatan terjadwal. Pilih slot jam pada tampilan Grid Jam atau tambahkan kegiatan di panel kanan.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selectedEventId === ev.id ? "bg-primary/8" : "hover:bg-muted/30"
                  }`}
                >
                  <p
                    className={`text-sm font-medium ${
                      ev.done ? "line-through text-muted-foreground" : "text-foreground"
                    }`}
                  >
                    {ev.title}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                    {ev.date} · {ev.timeLabel} · {ev.meta}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-4">{rightPanel}</aside>
      </div>
    </div>
  );
}

// ============================================================================
// T26: Learning & Course Player Shell (for Guides & Curriculum)
// ============================================================================

export interface T26LessonItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  takeaway?: string;
  steps?: string[];
  actionLabel?: string;
  onAction?: () => void;
}

export function T26CoursePlayer({
  lessons,
  completedIds,
  onToggleComplete,
}: {
  lessons: T26LessonItem[];
  completedIds: string[];
  onToggleComplete: (id: string) => void;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(lessons.length - 1, Math.max(0, activeIdx));
  const active = lessons[safeIdx];
  const progressPct =
    lessons.length > 0
      ? Math.round((completedIds.length / lessons.length) * 100)
      : 0;

  if (!active) return null;
  const isDone = completedIds.includes(active.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Active Lesson Content Player */}
      <article className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
          <p className="text-xs font-medium text-muted-foreground tabular-nums">
            Materi {safeIdx + 1} dari {lessons.length} · {active.category}
          </p>
          <span
            className={`text-xs font-semibold ${
              isDone
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground"
            }`}
          >
            {isDone ? "Selesai dibaca" : "Sedang dibuka"}
          </span>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {active.title}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {active.summary}
          </p>
          {active.takeaway && (
            <div className="rounded-xl border border-border/80 bg-muted/30 p-4 text-xs text-foreground">
              <span className="font-semibold">Kunci Praktik: </span>
              {active.takeaway}
            </div>
          )}
          {active.steps && active.steps.length > 0 && (
            <ol className="list-decimal list-inside space-y-2 text-xs text-foreground/90 pt-1">
              {active.steps.map((st, idx) => (
                <li key={idx} className="leading-relaxed">
                  {st}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Lesson Navigation & Action Footer */}
        <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safeIdx >= lessons.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(lessons.length - 1, i + 1))}
              className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
          <div className="flex items-center gap-2">
            {active.actionLabel && active.onAction && (
              <button
                type="button"
                onClick={active.onAction}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                {active.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onToggleComplete(active.id);
                if (!isDone && safeIdx < lessons.length - 1) {
                  setActiveIdx(safeIdx + 1);
                }
              }}
              className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              {isDone ? "Batalkan Selesai" : "Tandai Selesai & Lanjut"}
            </button>
          </div>
        </div>
      </article>

      {/* Right: Curriculum & Progress */}
      <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">Progres Panduan</span>
            <span className="text-muted-foreground tabular-nums">
              {completedIds.length}/{lessons.length} ({progressPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="divide-y divide-border/70 border-t border-border/70">
          {lessons.map((lesson, idx) => {
            const done = completedIds.includes(lesson.id);
            const current = idx === safeIdx;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-full text-left py-3 px-2 flex items-start gap-2.5 transition-colors cursor-pointer ${
                  current ? "bg-primary/8 rounded-lg" : "hover:bg-muted/30"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">
                    {idx + 1}. {lesson.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {lesson.category}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// T29: Administration & Configuration Shell
// ============================================================================

export function T29ConfigShell({
  sections,
  activeSectionId,
  onSelectSection,
  children,
}: {
  sections: Array<{ id: string; label: string; desc: string }>;
  activeSectionId: string;
  onSelectSection: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <nav className="lg:col-span-4 rounded-2xl border border-border bg-card p-2 space-y-1">
        {sections.map((sec) => {
          const active = sec.id === activeSectionId;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectSection(sec.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted/50 text-foreground"
              }`}
            >
              <p className="text-xs font-semibold">{sec.label}</p>
              <p
                className={`text-[11px] mt-0.5 ${
                  active ? "text-primary-foreground/80" : "text-muted-foreground"
                }`}
              >
                {sec.desc}
              </p>
            </button>
          );
        })}
      </nav>
      <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-5">
        {children}
      </div>
    </div>
  );
}
