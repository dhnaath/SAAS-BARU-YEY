import {
  CalendarEvent,
  CalendarEventCategory,
  ExceptionStatus,
  ExceptionType,
  Holiday,
  ScheduleException,
  Shift,
  ShiftAssignment,
  ShiftAssignmentStatus,
} from "./types";

export type CalendarPeriodView = "day" | "week" | "month" | "agenda";
export type ScheduleDataMode = "local" | "simulation";
export type CalendarKindFilter = "all" | "event" | "shift" | "exception" | "holiday";

export type UnifiedCalendarItemKind = "event" | "shift" | "exception" | "holiday";

export interface UnifiedCalendarItem {
  key: string; // e.g., "event:evt-1"
  id: string;
  kind: UnifiedCalendarItemKind;
  title: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  subtitle?: string;
  participants: string[];
  location?: string;
  note?: string;
  statusLabel?: string;
  dotClass: string;
  cardClass: string;
  rawEvent?: CalendarEvent;
  rawShift?: ShiftAssignment;
  rawException?: ScheduleException;
  rawHoliday?: Holiday;
}

export const GRID_START_HOUR = 6; // 06:00
export const GRID_END_HOUR = 22; // 22:00
export const HOUR_HEIGHT_PX = 56; // 56px per hour

export const EVENT_CATEGORY_META: Record<
  CalendarEventCategory,
  { label: string; dotClass: string; cardClass: string }
> = {
  production: {
    label: "Produksi",
    dotClass: "bg-blue-500",
    cardClass:
      "border-blue-500/35 bg-blue-500/10 text-blue-900 dark:text-blue-100 hover:bg-blue-500/15",
  },
  publishing: {
    label: "Publikasi",
    dotClass: "bg-teal-500",
    cardClass:
      "border-teal-500/35 bg-teal-500/10 text-teal-900 dark:text-teal-100 hover:bg-teal-500/15",
  },
  meeting: {
    label: "Rapat & Review",
    dotClass: "bg-violet-500",
    cardClass:
      "border-violet-500/35 bg-violet-500/10 text-violet-900 dark:text-violet-100 hover:bg-violet-500/15",
  },
  operation: {
    label: "Operasional",
    dotClass: "bg-amber-500",
    cardClass:
      "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-100 hover:bg-amber-500/15",
  },
  focus: {
    label: "Sesi Fokus",
    dotClass: "bg-emerald-500",
    cardClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-500/15",
  },
};

export const EXCEPTION_TYPE_LABEL: Record<ExceptionType, string> = {
  leave: "Cuti Tahunan",
  sick: "Izin Sakit",
  wfh: "WFH",
  holiday_override: "Override Libur",
  overtime: "Lembur",
};

export const EXCEPTION_STATUS_LABEL: Record<ExceptionStatus, string> = {
  pending: "Menunggu Persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export const SHIFT_STATUS_LABEL: Record<ShiftAssignmentStatus, string> = {
  scheduled: "Terjadwal",
  completed: "Selesai",
  swapped: "Ditukar",
  absent: "Tidak Hadir",
};

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function addMonths(iso: string, months: number): string {
  const d = parseIsoDate(iso);
  d.setMonth(d.getMonth() + months);
  return toIsoDate(d);
}

/** Returns Monday (ISO YYYY-MM-DD) of the week containing `iso`. */
export function getWeekStartIso(iso: string): string {
  const d = parseIsoDate(iso);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toIsoDate(d);
}

export function getWeekDates(anchorIso: string): string[] {
  const start = getWeekStartIso(anchorIso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Returns 42 dates (6 weeks starting Monday) covering the month of `anchorIso`. */
export function getMonthGridDates(anchorIso: string): {
  iso: string;
  inCurrentMonth: boolean;
}[] {
  const anchor = parseIsoDate(anchorIso);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = toIsoDate(new Date(year, month, 1));
  const gridStart = getWeekStartIso(firstOfMonth);
  return Array.from({ length: 42 }, (_, i) => {
    const iso = addDays(gridStart, i);
    const parsed = parseIsoDate(iso);
    return {
      iso,
      inCurrentMonth: parsed.getMonth() === month && parsed.getFullYear() === year,
    };
  });
}

export function formatPeriodLabel(view: CalendarPeriodView, anchorIso: string): string {
  const anchor = parseIsoDate(anchorIso);
  if (view === "day") {
    return anchor.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
  if (view === "week" || view === "agenda") {
    const days = getWeekDates(anchorIso);
    const first = parseIsoDate(days[0]);
    const last = parseIsoDate(days[6]);
    const sameMonth = first.getMonth() === last.getMonth();
    if (sameMonth) {
      return `${first.getDate()}–${last.getDate()} ${last.toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      })}`;
    }
    return `${first.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    })} – ${last.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })}`;
  }
  return anchor.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}

export function formatDayHeader(iso: string): { weekday: string; dayNum: string } {
  const d = parseIsoDate(iso);
  return {
    weekday: d.toLocaleDateString("id-ID", { weekday: "short" }),
    dayNum: String(d.getDate()),
  };
}

export function formatLongDate(iso: string): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function timeToMinutes(hhmm?: string): number {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToDurationLabel(startTime?: string, endTime?: string): string {
  if (!startTime || !endTime) return "";
  let diff = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (diff <= 0) diff += 24 * 60;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours}j ${mins}m`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} menit`;
}

export function computeBlockGeometry(
  startTime?: string,
  endTime?: string
): { topPx: number; heightPx: number } {
  const gridStartMin = GRID_START_HOUR * 60;
  const gridEndMin = GRID_END_HOUR * 60;
  const rawStart = timeToMinutes(startTime);
  let rawEnd = timeToMinutes(endTime);
  if (rawEnd <= rawStart) {
    // Overnight shift clipped cleanly to end of visible grid
    rawEnd = gridEndMin;
  }

  const clampedStart = Math.max(gridStartMin, Math.min(gridEndMin - 30, rawStart));
  const clampedEnd = Math.max(clampedStart + 30, Math.min(gridEndMin, rawEnd));

  const topPx = ((clampedStart - gridStartMin) / 60) * HOUR_HEIGHT_PX;
  const heightPx = Math.max(28, ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT_PX);
  return { topPx, heightPx };
}

export function padHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export interface ScheduleDataBundle {
  events: CalendarEvent[];
  shifts: Shift[];
  shiftAssignments: ShiftAssignment[];
  exceptions: ScheduleException[];
  holidays: Holiday[];
}

export function buildUnifiedCalendarItems(
  bundle: ScheduleDataBundle,
  kindFilter: CalendarKindFilter,
  searchQuery: string
): UnifiedCalendarItem[] {
  const shiftMap = new Map<string, Shift>();
  for (const s of bundle.shifts) shiftMap.set(s.id, s);

  const items: UnifiedCalendarItem[] = [];

  if (kindFilter === "all" || kindFilter === "event") {
    for (const evt of bundle.events) {
      const meta = EVENT_CATEGORY_META[evt.category] ?? EVENT_CATEGORY_META.production;
      items.push({
        key: `event:${evt.id}`,
        id: evt.id,
        kind: "event",
        title: evt.title,
        date: evt.date,
        allDay: evt.allDay,
        startTime: evt.allDay ? undefined : evt.startTime || "09:00",
        endTime: evt.allDay ? undefined : evt.endTime || "10:00",
        subtitle: meta.label,
        participants: evt.participants,
        location: evt.location,
        note: evt.note,
        statusLabel:
          evt.status === "tentative"
            ? "Tentatif"
            : evt.status === "cancelled"
            ? "Dibatalkan"
            : "Terkonfirmasi",
        dotClass: meta.dotClass,
        cardClass: meta.cardClass,
        rawEvent: evt,
      });
    }
  }

  if (kindFilter === "all" || kindFilter === "shift") {
    for (const sa of bundle.shiftAssignments) {
      const shiftDef = shiftMap.get(sa.shiftId);
      const startTime = shiftDef?.startTime ?? "08:00";
      const endTime = shiftDef?.endTime ?? "16:00";
      items.push({
        key: `shift:${sa.id}`,
        id: sa.id,
        kind: "shift",
        title: `${sa.shiftName} — ${sa.personName}`,
        date: sa.date,
        allDay: false,
        startTime,
        endTime,
        subtitle: `Shift · ${SHIFT_STATUS_LABEL[sa.status]}`,
        participants: [sa.personName],
        statusLabel: SHIFT_STATUS_LABEL[sa.status],
        dotClass: "bg-cyan-500",
        cardClass:
          "border-cyan-500/35 bg-cyan-500/10 text-cyan-900 dark:text-cyan-100 hover:bg-cyan-500/15",
        rawShift: sa,
      });
    }
  }

  if (kindFilter === "all" || kindFilter === "exception") {
    for (const exc of bundle.exceptions) {
      const isLeave = exc.type === "leave" || exc.type === "sick";
      items.push({
        key: `exception:${exc.id}`,
        id: exc.id,
        kind: "exception",
        title: `${EXCEPTION_TYPE_LABEL[exc.type]} — ${exc.ownerName}`,
        date: exc.date,
        allDay: true,
        subtitle: EXCEPTION_STATUS_LABEL[exc.status],
        participants: [exc.ownerName],
        note: exc.note,
        statusLabel: EXCEPTION_STATUS_LABEL[exc.status],
        dotClass: isLeave ? "bg-rose-500" : "bg-orange-500",
        cardClass: isLeave
          ? "border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-100 hover:bg-rose-500/15"
          : "border-orange-500/35 bg-orange-500/10 text-orange-900 dark:text-orange-100 hover:bg-orange-500/15",
        rawException: exc,
      });
    }
  }

  if (kindFilter === "all" || kindFilter === "holiday") {
    for (const hol of bundle.holidays) {
      items.push({
        key: `holiday:${hol.id}`,
        id: hol.id,
        kind: "holiday",
        title: hol.name,
        date: hol.date,
        allDay: true,
        subtitle: "Hari Libur",
        participants: [],
        statusLabel: "Berlaku Nasional / Tim",
        dotClass: "bg-purple-500",
        cardClass:
          "border-purple-500/35 bg-purple-500/10 text-purple-900 dark:text-purple-100 hover:bg-purple-500/15",
        rawHoliday: hol,
      });
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? items.filter((item) => {
        const hay = `${item.title} ${item.subtitle ?? ""} ${item.participants.join(" ")} ${
          item.location ?? ""
        } ${item.note ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
    : items;

  return filtered.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    return (a.startTime ?? "").localeCompare(b.startTime ?? "");
  });
}

export interface PeriodSummary {
  totalInPeriod: number;
  allDayCount: number;
  timedCount: number;
  pendingExceptions: number;
}

export function computePeriodSummary(
  items: UnifiedCalendarItem[],
  visibleDates: Set<string>,
  allExceptions: ScheduleException[]
): PeriodSummary {
  const inPeriod = items.filter((i) => visibleDates.has(i.date));
  return {
    totalInPeriod: inPeriod.length,
    allDayCount: inPeriod.filter((i) => i.allDay).length,
    timedCount: inPeriod.filter((i) => !i.allDay).length,
    pendingExceptions: allExceptions.filter((e) => e.status === "pending").length,
  };
}

/**
 * Ephemeral in-memory simulation data anchored to the user's current week.
 * NEVER persisted to localStorage / workspaceStorage.
 */
export function createScheduleSimulationBundle(
  baseShifts: Shift[],
  baseHolidays: Holiday[]
): ScheduleDataBundle {
  const today = getTodayIso();
  const monday = getWeekStartIso(today);
  const nowIso = new Date().toISOString();

  const events: CalendarEvent[] = [
    {
      id: "sim-evt-1",
      title: "Kickoff Sprint Produksi Konten Q4",
      date: monday,
      allDay: false,
      startTime: "09:00",
      endTime: "10:30",
      category: "meeting",
      status: "confirmed",
      participants: ["Nadia Kartika", "Bima Mahendra", "Aulia Rahma"],
      location: "Ruang Studio A / Google Meet",
      note: "Finalisasi kalender editorial, pembagian PIC produksi, dan tenggat review akhir.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-evt-2",
      title: "Sesi Rekaman & Pengambilan Aset Visual",
      date: addDays(monday, 1),
      allDay: false,
      startTime: "13:00",
      endTime: "15:30",
      category: "production",
      status: "confirmed",
      participants: ["Bima Mahendra", "Fajar Nugroho"],
      location: "Studio Lantai 3",
      note: "Pengambilan foto produk dan klip demo fitur untuk rilis publikasi minggu ini.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-evt-3",
      title: "Jendela Publikasi Kampanye Rilis v2.4",
      date: addDays(monday, 2),
      allDay: true,
      category: "publishing",
      status: "confirmed",
      participants: ["Aulia Rahma", "Nadia Kartika"],
      location: "Portal Blog & Kanal Newsletter",
      note: "Publikasi serentak catatan rilis, panduan pengguna, dan pengumuman pelanggan.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-evt-4",
      title: "Review Kualitas & QA Sebelum Tayang",
      date: addDays(monday, 2),
      allDay: false,
      startTime: "10:00",
      endTime: "11:30",
      category: "meeting",
      status: "confirmed",
      participants: ["Raka Pratama", "Nadia Kartika", "Dewi Anggraini"],
      location: "Ruang Rapat 2",
      note: "Verifikasi checklist publikasi, tautan dokumentasi, dan kesiapan dukungan pelanggan.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-evt-5",
      title: "Blok Fokus Penyuntingan Materi Modul",
      date: addDays(monday, 3),
      allDay: false,
      startTime: "08:30",
      endTime: "11:00",
      category: "focus",
      status: "confirmed",
      participants: ["Aulia Rahma"],
      note: "Tanpa rapat; fokus menyelesaikan naskah dokumentasi dan ringkasan eksekutif.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-evt-6",
      title: "Sinkronisasi Operasional & Evaluasi SLA Mingguan",
      date: addDays(monday, 4),
      allDay: false,
      startTime: "14:00",
      endTime: "15:00",
      category: "operation",
      status: "tentative",
      participants: ["Raka Pratama", "Fajar Nugroho", "Hendra Wijaya"],
      location: "Ruang Komando Operasional",
      note: "Meninjau keterisian shift akhir pekan dan beban kapasitas minggu depan.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const shiftAssignments: ShiftAssignment[] = [
    {
      id: "sim-sa-1",
      personId: "sim-u-6",
      personName: "Fajar Nugroho",
      shiftId: baseShifts[0]?.id ?? "shift-pagi",
      shiftName: baseShifts[0]?.name ?? "Shift Pagi",
      date: addDays(monday, 3),
      status: "scheduled",
    },
    {
      id: "sim-sa-2",
      personId: "sim-u-3",
      personName: "Dewi Anggraini",
      shiftId: baseShifts[1]?.id ?? "shift-siang",
      shiftName: baseShifts[1]?.name ?? "Shift Siang",
      date: addDays(monday, 4),
      status: "scheduled",
    },
  ];

  const exceptions: ScheduleException[] = [
    {
      id: "sim-exc-1",
      ownerType: "person",
      ownerId: "sim-u-4",
      ownerName: "Bima Mahendra",
      date: addDays(monday, 3),
      type: "wfh",
      status: "approved",
      note: "Fokus penyuntingan aset desain dari rumah.",
    },
    {
      id: "sim-exc-2",
      ownerType: "person",
      ownerId: "sim-u-8",
      ownerName: "Aulia Rahma",
      date: addDays(monday, 4),
      type: "leave",
      status: "pending",
      note: "Cuti tahunan keperluan keluarga.",
    },
  ];

  const simHoliday: Holiday = {
    id: "sim-hol-week",
    name: "Hari Evaluasi Internal Perusahaan (Simulasi)",
    date: addDays(monday, 5),
    appliesTo: "all",
  };

  return {
    events,
    shifts: baseShifts,
    shiftAssignments,
    exceptions,
    holidays: [...baseHolidays, simHoliday],
  };
}
