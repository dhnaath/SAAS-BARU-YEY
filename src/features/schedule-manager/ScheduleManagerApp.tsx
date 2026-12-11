import React, { useState, useMemo, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
  RotateCcw,
  HardDrive,
  Eye,
  CalendarDays,
  CalendarRange,
  Calendar,
  List,
} from "lucide-react";
import { useScheduleStore } from "./store";
import { usePeopleStore } from "../people-manager/store";
import {
  CalendarEvent,
  ExceptionStatus,
  ShiftAssignmentStatus,
} from "./types";
import {
  CalendarKindFilter,
  CalendarPeriodView,
  ScheduleDataBundle,
  ScheduleDataMode,
  UnifiedCalendarItem,
  addDays,
  addMonths,
  buildUnifiedCalendarItems,
  computePeriodSummary,
  createScheduleSimulationBundle,
  formatPeriodLabel,
  getMonthGridDates,
  getTodayIso,
  getWeekDates,
} from "./scheduleCalendarUtils";
import { ScheduleCalendarCanvas } from "./components/ScheduleCalendarCanvas";
import { ScheduleDetailInspector } from "./components/ScheduleDetailInspector";
import {
  CreateEventInput,
  CreateExceptionInput,
  CreateHolidayInput,
  CreateShiftAssignmentInput,
  ScheduleCreateModal,
  SlotPrefill,
} from "./components/ScheduleCreateModal";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";

function getInitialPeriodView(): CalendarPeriodView {
  if (typeof window !== "undefined" && window.innerWidth < 768) {
    return "agenda";
  }
  return "week";
}

export function ScheduleManagerApp() {
  const store = useScheduleStore();
  const { people } = usePeopleStore();
  const currentUserName = getCurrentSession()?.name || "Pengguna";

  // Dual data mode: "local" (persisted in workspaceStorage) vs "simulation" (in-memory only)
  const [dataMode, setDataMode] = useState<ScheduleDataMode>("local");
  const [simBundle, setSimBundle] = useState<ScheduleDataBundle>(() =>
    createScheduleSimulationBundle(store.shifts, store.holidays)
  );

  // T05 Calendar state
  const [view, setView] = useState<CalendarPeriodView>(() => getInitialPeriodView());
  const [anchorDate, setAnchorDate] = useState<string>(() => getTodayIso());
  const [kindFilter, setKindFilter] = useState<CalendarKindFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKeyLocal, setSelectedKeyLocal] = useState<string | null>(null);
  const [selectedKeySim, setSelectedKeySim] = useState<string | null>(null);

  // Create modal state with clicked slot prefill
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [slotPrefill, setSlotPrefill] = useState<SlotPrefill | null>(null);

  const selectedKey = dataMode === "local" ? selectedKeyLocal : selectedKeySim;
  const setSelectedKey = useCallback(
    (key: string | null) => {
      if (dataMode === "local") setSelectedKeyLocal(key);
      else setSelectedKeySim(key);
    },
    [dataMode]
  );

  const activeBundle: ScheduleDataBundle = useMemo(
    () =>
      dataMode === "local"
        ? {
            events: store.events,
            shifts: store.shifts,
            shiftAssignments: store.shiftAssignments,
            exceptions: store.exceptions,
            holidays: store.holidays,
          }
        : simBundle,
    [
      dataMode,
      store.events,
      store.shifts,
      store.shiftAssignments,
      store.exceptions,
      store.holidays,
      simBundle,
    ]
  );

  const unifiedItems = useMemo(
    () => buildUnifiedCalendarItems(activeBundle, kindFilter, searchQuery),
    [activeBundle, kindFilter, searchQuery]
  );

  const visibleDateSet = useMemo(() => {
    if (view === "day") return new Set([anchorDate]);
    if (view === "month") return new Set(getMonthGridDates(anchorDate).map((d) => d.iso));
    return new Set(getWeekDates(anchorDate));
  }, [view, anchorDate]);

  const periodSummary = useMemo(
    () => computePeriodSummary(unifiedItems, visibleDateSet, activeBundle.exceptions),
    [unifiedItems, visibleDateSet, activeBundle.exceptions]
  );

  const selectedItem: UnifiedCalendarItem | null = useMemo(
    () => unifiedItems.find((i) => i.key === selectedKey) ?? null,
    [unifiedItems, selectedKey]
  );

  const userRecordCount =
    activeBundle.events.length +
    activeBundle.shiftAssignments.length +
    activeBundle.exceptions.length;

  const peopleNames = useMemo(
    () => people.map((p) => p.fullName).filter(Boolean),
    [people]
  );

  const hasActiveFilters = kindFilter !== "all" || searchQuery.trim().length > 0;

  // Period Navigation (Prev / Today / Next)
  const handlePrevPeriod = () => {
    if (view === "day") setAnchorDate((d) => addDays(d, -1));
    else if (view === "month") setAnchorDate((d) => addMonths(d, -1));
    else setAnchorDate((d) => addDays(d, -7));
  };

  const handleNextPeriod = () => {
    if (view === "day") setAnchorDate((d) => addDays(d, 1));
    else if (view === "month") setAnchorDate((d) => addMonths(d, 1));
    else setAnchorDate((d) => addDays(d, 7));
  };

  const handleJumpToday = () => {
    setAnchorDate(getTodayIso());
  };

  const handleOpenCreateAtSlot = (
    date: string,
    startTime?: string,
    endTime?: string,
    allDay?: boolean
  ) => {
    setSlotPrefill({ date, startTime, endTime, allDay, defaultTab: "event" });
    setIsCreateOpen(true);
  };

  const handleResetSimulation = () => {
    setSimBundle(createScheduleSimulationBundle(store.shifts, store.holidays));
    setSelectedKeySim(null);
    setAnchorDate(getTodayIso());
  };

  // Unified CRUD Handlers (Local Store vs Ephemeral Simulation)
  const handleCreateEvent = (input: CreateEventInput) => {
    if (dataMode === "local") {
      const id = store.createEvent({
        ...input,
        status: "confirmed",
      });
      setSelectedKeyLocal(`event:${id}`);
    } else {
      const id = `sim-evt-${Date.now()}`;
      const now = new Date().toISOString();
      const newEvt: CalendarEvent = {
        ...input,
        id,
        status: "confirmed",
        createdAt: now,
        updatedAt: now,
      };
      setSimBundle((prev) => ({ ...prev, events: [...prev.events, newEvt] }));
      setSelectedKeySim(`event:${id}`);
    }
    setAnchorDate(input.date);
  };

  const handleUpdateEvent = (id: string, updates: Partial<CalendarEvent>) => {
    if (dataMode === "local") {
      store.updateEvent(id, updates);
    } else {
      const now = new Date().toISOString();
      setSimBundle((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === id ? { ...e, ...updates, updatedAt: now } : e
        ),
      }));
    }
  };

  const handleDeleteEvent = (id: string) => {
    if (dataMode === "local") {
      store.deleteEvent(id);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
    }
  };

  const handleAssignShift = (input: CreateShiftAssignmentInput) => {
    if (dataMode === "local") {
      const id = store.assignShift({
        personId: `p-${Date.now()}`,
        personName: input.personName,
        shiftId: input.shiftId,
        shiftName: input.shiftName,
        date: input.date,
        status: "scheduled",
      });
      setSelectedKeyLocal(`shift:${id}`);
    } else {
      const id = `sim-sa-${Date.now()}`;
      setSimBundle((prev) => ({
        ...prev,
        shiftAssignments: [
          ...prev.shiftAssignments,
          {
            id,
            personId: `sim-p-${Date.now()}`,
            personName: input.personName,
            shiftId: input.shiftId,
            shiftName: input.shiftName,
            date: input.date,
            status: "scheduled",
          },
        ],
      }));
      setSelectedKeySim(`shift:${id}`);
    }
    setAnchorDate(input.date);
  };

  const handleUpdateShiftStatus = (id: string, status: ShiftAssignmentStatus) => {
    if (dataMode === "local") {
      store.updateShiftStatus(id, status);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        shiftAssignments: prev.shiftAssignments.map((s) =>
          s.id === id ? { ...s, status } : s
        ),
      }));
    }
  };

  const handleDeleteShift = (id: string) => {
    if (dataMode === "local") {
      store.deleteShiftAssignment(id);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        shiftAssignments: prev.shiftAssignments.filter((s) => s.id !== id),
      }));
    }
  };

  const handleRequestException = (input: CreateExceptionInput) => {
    if (dataMode === "local") {
      const id = store.requestException({
        ownerType: "person",
        ownerId: `p-${Date.now()}`,
        ownerName: input.ownerName,
        date: input.date,
        type: input.type,
        note: input.note,
      });
      setSelectedKeyLocal(`exception:${id}`);
    } else {
      const id = `sim-exc-${Date.now()}`;
      setSimBundle((prev) => ({
        ...prev,
        exceptions: [
          {
            id,
            ownerType: "person",
            ownerId: `sim-p-${Date.now()}`,
            ownerName: input.ownerName,
            date: input.date,
            type: input.type,
            status: "pending",
            note: input.note,
          },
          ...prev.exceptions,
        ],
      }));
      setSelectedKeySim(`exception:${id}`);
    }
    setAnchorDate(input.date);
  };

  const handleReviewException = (id: string, status: ExceptionStatus) => {
    if (dataMode === "local") {
      store.reviewException(id, status);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        exceptions: prev.exceptions.map((e) =>
          e.id === id ? { ...e, status } : e
        ),
      }));
    }
  };

  const handleDeleteException = (id: string) => {
    if (dataMode === "local") {
      store.deleteException(id);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        exceptions: prev.exceptions.filter((e) => e.id !== id),
      }));
    }
  };

  const handleAddHoliday = (input: CreateHolidayInput) => {
    if (dataMode === "local") {
      const id = store.addHoliday({
        name: input.name,
        date: input.date,
        appliesTo: "all",
      });
      setSelectedKeyLocal(`holiday:${id}`);
    } else {
      const id = `sim-hol-${Date.now()}`;
      setSimBundle((prev) => ({
        ...prev,
        holidays: [
          ...prev.holidays,
          { id, name: input.name, date: input.date, appliesTo: "all" },
        ],
      }));
      setSelectedKeySim(`holiday:${id}`);
    }
    setAnchorDate(input.date);
  };

  const handleDeleteHoliday = (id: string) => {
    if (dataMode === "local") {
      store.deleteHoliday(id);
    } else {
      setSimBundle((prev) => ({
        ...prev,
        holidays: prev.holidays.filter((h) => h.id !== id),
      }));
    }
  };

  useShellSections([
    {
      id: "day",
      label: "Hari",
      icon: CalendarDays,
      active: view === "day",
      onSelect: () => setView("day"),
    },
    {
      id: "week",
      label: "Minggu",
      icon: CalendarRange,
      active: view === "week",
      onSelect: () => setView("week"),
    },
    {
      id: "month",
      label: "Bulan",
      icon: Calendar,
      active: view === "month",
      onSelect: () => setView("month"),
    },
    {
      id: "agenda",
      label: "Agenda",
      icon: List,
      active: view === "agenda",
      onSelect: () => setView("agenda"),
    },
  ]);

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Minimal ShellHeader Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setView("week")}
              title="Tampilan Minggu"
              aria-label="Tampilan Minggu"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                view === "week"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <CalendarRange size={17} />
            </button>
            <button
              type="button"
              onClick={() => setView("month")}
              title="Tampilan Bulan"
              aria-label="Tampilan Bulan"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                view === "month"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <Calendar size={17} />
            </button>
            <button
              type="button"
              onClick={() => setView("agenda")}
              title="Tampilan Agenda"
              aria-label="Tampilan Agenda"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                view === "agenda"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <List size={17} />
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreateAtSlot(anchorDate, "09:00", "10:00", false)}
              title="Jadwalkan Kegiatan Baru"
              aria-label="Jadwalkan Kegiatan Baru"
              className="group size-9 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-bold shadow-2xs transition-colors cursor-pointer aspect-square shrink-0 hover:opacity-90"
            >
              <Plus
                size={19}
                className="shrink-0 transition-transform duration-200 group-hover:rotate-90"
              />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Feature Header & Mode Switch */}
      <header className="border-b border-border bg-card/40 px-4 sm:px-6 py-3.5 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-lg font-semibold tracking-tight text-foreground leading-tight">
              Schedule Manager
            </h1>
            <p className="text-xs text-muted-foreground">
              Kelola jadwal produksi, slot waktu kegiatan, giliran shift, cuti/WFH, dan hari libur pada satu kalender terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Local vs Simulation Switch */}
            <div
              role="group"
              aria-label="Sumber data jadwal"
              className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setDataMode("local")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <HardDrive className="size-3.5" />
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => setDataMode("simulation")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "simulation"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Eye className="size-3.5" />
                Pratinjau Simulasi
              </button>
            </div>

            {dataMode === "simulation" && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                Reset Simulasi
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenCreateAtSlot(anchorDate, "09:00", "10:00", false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Tambah Jadwal
            </button>
          </div>
        </div>

        {/* Computed Period Summary + Honest Local Storage Notice */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Periode Ini</span>
              <span className="font-semibold text-foreground">
                {periodSummary.totalInPeriod} jadwal
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Berjam Mulai</span>
              <span className="font-semibold text-foreground">{periodSummary.timedCount}</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-muted-foreground">Sepanjang Hari</span>
              <span className="font-semibold text-foreground">{periodSummary.allDayCount}</span>
            </div>
            {periodSummary.pendingExceptions > 0 && (
              <div className="flex items-baseline gap-1.5">
                <span className="text-amber-700 dark:text-amber-300">Menunggu Persetujuan</span>
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {periodSummary.pendingExceptions}
                </span>
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            {dataMode === "local"
              ? "Tersimpan lokal di browser ini dan belum tersinkron ke server."
              : "Mode pratinjau simulasi (sementara di memori, tidak disimpan ke browser)."}
          </p>
        </div>
      </header>

      {/* T05 Period Navigation, Day/Week/Month/Agenda Switcher, & Local Filter Bar */}
      <div className="border-b border-border bg-background px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        {/* Left: Period Navigation */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-background overflow-hidden">
            <button
              type="button"
              onClick={handlePrevPeriod}
              aria-label="Periode sebelumnya"
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1.5 text-xs font-medium text-foreground border-x border-border hover:bg-muted transition-colors cursor-pointer"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={handleNextPeriod}
              aria-label="Periode berikutnya"
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <h2 className="text-sm font-semibold text-foreground tracking-tight tabular-nums">
            {formatPeriodLabel(view, anchorDate)}
          </h2>
        </div>

        {/* Right: Filter + Day/Week/Month/Agenda */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-44 sm:w-52">
            <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari agenda atau peserta..."
              aria-label="Cari jadwal"
              className="w-full rounded-lg border border-border bg-background pl-8 pr-7 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as CalendarKindFilter)}
            aria-label="Filter jenis jadwal"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Semua Jenis</option>
            <option value="event">Kegiatan</option>
            <option value="shift">Shift Tim</option>
            <option value="exception">Cuti / WFH</option>
            <option value="holiday">Hari Libur</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setKindFilter("all");
                setSearchQuery("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3" />
              Hapus Filter
            </button>
          )}

          {/* Day / Week / Month / Agenda Switcher */}
          <div
            role="group"
            aria-label="Tampilan kalender"
            className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5 text-xs"
          >
            {(
              [
                { id: "day", label: "Hari" },
                { id: "week", label: "Minggu" },
                { id: "month", label: "Bulan" },
                { id: "agenda", label: "Agenda" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setView(opt.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  view === opt.id
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Non-blocking Local Empty Helper Strip (Keeps T05 Date & Time Grid Always Visible!) */}
      {dataMode === "local" && userRecordCount === 0 && (
        <div className="border-b border-border bg-muted/40 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-muted-foreground">
            Belum ada jadwal tersimpan di browser ini. Klik langsung slot waktu kosong di kalender untuk mulai menjadwalkan.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenCreateAtSlot(anchorDate, "09:00", "10:00", false)}
              className="text-xs font-semibold text-foreground underline cursor-pointer"
            >
              Tambah Jadwal
            </button>
            <span className="text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Eye className="size-3" />
              Lihat Pratinjau Simulasi
            </button>
          </div>
        </div>
      )}

      {/* Main Split Area: Calendar Time Grid + Optional Detail Inspector */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <ScheduleCalendarCanvas
            view={view}
            anchorDate={anchorDate}
            items={unifiedItems}
            selectedItemKey={selectedItem?.key ?? null}
            onSelectItem={(item) => setSelectedKey(item.key)}
            onSlotClick={handleOpenCreateAtSlot}
            onJumpToDay={(iso) => {
              setAnchorDate(iso);
              setView("day");
            }}
          />
        </div>

        {selectedItem && (
          <ScheduleDetailInspector
            item={selectedItem}
            onClose={() => setSelectedKey(null)}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onUpdateShiftStatus={handleUpdateShiftStatus}
            onDeleteShift={handleDeleteShift}
            onReviewException={handleReviewException}
            onDeleteException={handleDeleteException}
            onDeleteHoliday={handleDeleteHoliday}
          />
        )}
      </div>

      {/* Create Schedule Item Modal */}
      <ScheduleCreateModal
        isOpen={isCreateOpen}
        prefill={slotPrefill}
        defaultUserName={currentUserName}
        peopleNames={peopleNames}
        shifts={activeBundle.shifts}
        onClose={() => setIsCreateOpen(false)}
        onCreateEvent={handleCreateEvent}
        onAssignShift={handleAssignShift}
        onRequestException={handleRequestException}
        onAddHoliday={handleAddHoliday}
      />
    </div>
  );
}
