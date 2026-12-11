import {
  MilestoneStatus,
  MilestoneUpdate,
  Prerequisite,
  PrerequisiteSourceType,
  PrerequisiteStatus,
  Stakeholder,
  StrategicMilestone,
  TimelineScale,
} from "./types";

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return formatIsoDate(d);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

export function formatShortDateId(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]}`;
}

export function formatFullDateId(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatMonthYearId(date: Date): string {
  return `${MONTHS_SHORT_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function resolvePrerequisiteRange(
  prereq: Prerequisite,
  milestoneTargetDate: string,
  indexWithinMilestone: number
): { startDate: string; endDate: string } {
  if (prereq.startDate && prereq.endDate) {
    if (diffDaysIso(prereq.startDate, prereq.endDate) >= 0) {
      return { startDate: prereq.startDate, endDate: prereq.endDate };
    }
    return { startDate: prereq.endDate, endDate: prereq.startDate };
  }
  // Fallback duration for legacy records that only have status & no dates
  const offsetEnd = Math.max(1, (indexWithinMilestone % 3) * 3 + 2);
  const endDate = addDaysIso(milestoneTargetDate, -offsetEnd);
  const startDate = addDaysIso(endDate, -12);
  return { startDate, endDate };
}

export function getScheduleConflicts(
  milestone: StrategicMilestone,
  milestonePrereqs: Prerequisite[]
): Prerequisite[] {
  return milestonePrereqs.filter((p, idx) => {
    const { endDate } = resolvePrerequisiteRange(p, milestone.targetDate, idx);
    return p.currentStatus !== "completed" && diffDaysIso(milestone.targetDate, endDate) > 0;
  });
}

export interface TimelineMonthHeader {
  key: string;
  label: string;
  leftPx: number;
  widthPx: number;
}

export interface TimelineTick {
  key: string;
  label: string;
  subLabel?: string;
  leftPx: number;
  widthPx: number;
  isWeekend?: boolean;
  isCurrentPeriod?: boolean;
}

export interface TimelineAxisMetrics {
  rangeStartIso: string;
  rangeEndIso: string;
  totalDays: number;
  dayWidthPx: number;
  totalWidthPx: number;
  todayX: number | null;
  monthHeaders: TimelineMonthHeader[];
  ticks: TimelineTick[];
  dateToX: (iso: string) => number;
}

export function getScaleDayWidth(scale: TimelineScale): number {
  switch (scale) {
    case "week":
      return 32;
    case "month":
      return 14;
    case "quarter":
      return 7;
  }
}

export function buildTimelineAxis(
  milestones: StrategicMilestone[],
  prerequisites: Prerequisite[],
  scale: TimelineScale,
  windowShiftDays: number
): TimelineAxisMetrics {
  const todayIso = getTodayIso();
  const dayWidthPx = getScaleDayWidth(scale);

  // Collect all dates to ensure axis frames all items cleanly
  const allDates: string[] = [todayIso];
  milestones.forEach((m) => {
    allDates.push(m.targetDate);
    const mPrereqs = prerequisites.filter((p) => p.strategicMilestoneId === m.id);
    mPrereqs.forEach((p, idx) => {
      const { startDate, endDate } = resolvePrerequisiteRange(p, m.targetDate, idx);
      allDates.push(startDate, endDate);
    });
  });

  allDates.sort((a, b) => a.localeCompare(b));
  const earliest = allDates[0] || todayIso;
  const latest = allDates[allDates.length - 1] || todayIso;

  const paddingBefore = scale === "week" ? 10 : scale === "month" ? 18 : 28;
  const paddingAfter = scale === "week" ? 21 : scale === "month" ? 35 : 60;
  const minSpanDays = scale === "week" ? 42 : scale === "month" ? 90 : 165;

  let startIso = addDaysIso(earliest, -paddingBefore + windowShiftDays);
  let endIso = addDaysIso(latest, paddingAfter + windowShiftDays);

  // Snap start to Monday for crisp weekly alignment
  const startDateObj = parseIsoDate(startIso);
  const dow = startDateObj.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  startIso = addDaysIso(startIso, mondayOffset);

  if (diffDaysIso(startIso, endIso) < minSpanDays) {
    endIso = addDaysIso(startIso, minSpanDays);
  }

  const totalDays = Math.max(28, diffDaysIso(startIso, endIso) + 1);
  const totalWidthPx = totalDays * dayWidthPx;

  const dateToX = (iso: string) => diffDaysIso(startIso, iso) * dayWidthPx;

  // Build Month Headers
  const monthHeaders: TimelineMonthHeader[] = [];
  let cursor = parseIsoDate(startIso);
  const endObj = parseIsoDate(endIso);
  while (cursor <= endObj) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const monthStart = new Date(year, month, 1);
    const nextMonthStart = new Date(year, month + 1, 1);
    const clampedStart = monthStart < parseIsoDate(startIso) ? parseIsoDate(startIso) : monthStart;
    const clampedEnd = nextMonthStart > addDaysDate(endObj, 1) ? addDaysDate(endObj, 1) : nextMonthStart;
    const leftDays = diffDaysIso(startIso, formatIsoDate(clampedStart));
    const spanDays = Math.max(1, diffDaysIso(formatIsoDate(clampedStart), formatIsoDate(clampedEnd)));

    monthHeaders.push({
      key: `${year}-${month}`,
      label: formatMonthYearId(clampedStart),
      leftPx: leftDays * dayWidthPx,
      widthPx: spanDays * dayWidthPx,
    });
    cursor = nextMonthStart;
  }

  // Build Ticks
  const ticks: TimelineTick[] = [];
  if (scale === "week") {
    for (let i = 0; i < totalDays; i++) {
      const iso = addDaysIso(startIso, i);
      const d = parseIsoDate(iso);
      const dayOfWeek = d.getDay();
      ticks.push({
        key: iso,
        label: String(d.getDate()),
        subLabel: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][dayOfWeek],
        leftPx: i * dayWidthPx,
        widthPx: dayWidthPx,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        isCurrentPeriod: iso === todayIso,
      });
    }
  } else if (scale === "month") {
    for (let i = 0; i < totalDays; i += 7) {
      const iso = addDaysIso(startIso, i);
      const span = Math.min(7, totalDays - i);
      const weekEndIso = addDaysIso(iso, span - 1);
      const isCurrent =
        diffDaysIso(iso, todayIso) >= 0 && diffDaysIso(todayIso, weekEndIso) >= 0;
      ticks.push({
        key: iso,
        label: formatShortDateId(iso),
        leftPx: i * dayWidthPx,
        widthPx: span * dayWidthPx,
        isCurrentPeriod: isCurrent,
      });
    }
  } else {
    // Quarter scale: 14-day sprint/bi-week intervals
    for (let i = 0; i < totalDays; i += 14) {
      const iso = addDaysIso(startIso, i);
      const span = Math.min(14, totalDays - i);
      const periodEndIso = addDaysIso(iso, span - 1);
      const isCurrent =
        diffDaysIso(iso, todayIso) >= 0 && diffDaysIso(todayIso, periodEndIso) >= 0;
      ticks.push({
        key: iso,
        label: formatShortDateId(iso),
        leftPx: i * dayWidthPx,
        widthPx: span * dayWidthPx,
        isCurrentPeriod: isCurrent,
      });
    }
  }

  const todayOffset = diffDaysIso(startIso, todayIso);
  const todayX =
    todayOffset >= 0 && todayOffset <= totalDays
      ? todayOffset * dayWidthPx + dayWidthPx * 0.5
      : null;

  return {
    rangeStartIso: startIso,
    rangeEndIso: endIso,
    totalDays,
    dayWidthPx,
    totalWidthPx,
    todayX,
    monthHeaders,
    ticks,
    dateToX,
  };
}

function addDaysDate(d: Date, days: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export const MILESTONE_STATUS_META: Record<
  MilestoneStatus,
  {
    label: string;
    textClass: string;
    diamondBg: string;
    diamondRing: string;
    barAccent: string;
  }
> = {
  on_track: {
    label: "On Track",
    textClass: "text-emerald-700 dark:text-emerald-400",
    diamondBg: "bg-emerald-600 dark:bg-emerald-500",
    diamondRing: "ring-emerald-600/25 dark:ring-emerald-400/30",
    barAccent: "bg-emerald-600 dark:bg-emerald-500",
  },
  at_risk: {
    label: "At Risk",
    textClass: "text-amber-700 dark:text-amber-400",
    diamondBg: "bg-amber-500 dark:bg-amber-400",
    diamondRing: "ring-amber-500/25 dark:ring-amber-400/30",
    barAccent: "bg-amber-500 dark:bg-amber-400",
  },
  delayed: {
    label: "Delayed",
    textClass: "text-rose-700 dark:text-rose-400",
    diamondBg: "bg-rose-600 dark:bg-rose-500",
    diamondRing: "ring-rose-600/25 dark:ring-rose-400/30",
    barAccent: "bg-rose-600 dark:bg-rose-500",
  },
  achieved: {
    label: "Achieved",
    textClass: "text-sky-700 dark:text-sky-400",
    diamondBg: "bg-sky-600 dark:bg-sky-500",
    diamondRing: "ring-sky-600/25 dark:ring-sky-400/30",
    barAccent: "bg-sky-600 dark:bg-sky-500",
  },
  cancelled: {
    label: "Cancelled",
    textClass: "text-muted-foreground",
    diamondBg: "bg-muted-foreground",
    diamondRing: "ring-muted-foreground/25",
    barAccent: "bg-muted-foreground",
  },
};

export const PREREQ_STATUS_META: Record<
  PrerequisiteStatus,
  {
    label: string;
    barClass: string;
    textClass: string;
    progressPct: number;
  }
> = {
  completed: {
    label: "Selesai",
    barClass: "bg-emerald-500/20 border-emerald-600/45 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/45 dark:text-emerald-200",
    textClass: "text-emerald-700 dark:text-emerald-400",
    progressPct: 100,
  },
  on_track: {
    label: "On Track",
    barClass: "bg-primary/14 border-primary/40 text-foreground dark:bg-primary/20 dark:border-primary/45 dark:text-foreground",
    textClass: "text-primary",
    progressPct: 68,
  },
  at_risk: {
    label: "At Risk",
    barClass: "bg-amber-500/18 border-amber-600/45 text-amber-950 dark:bg-amber-500/20 dark:border-amber-400/45 dark:text-amber-200",
    textClass: "text-amber-700 dark:text-amber-400",
    progressPct: 45,
  },
  delayed: {
    label: "Delayed",
    barClass: "bg-rose-500/18 border-rose-600/50 text-rose-950 dark:bg-rose-500/22 dark:border-rose-400/50 dark:text-rose-200",
    textClass: "text-rose-700 dark:text-rose-400",
    progressPct: 30,
  },
  needs_revision: {
    label: "Perlu Revisi",
    barClass: "bg-rose-500/18 border-rose-600/50 text-rose-950 dark:bg-rose-500/22 dark:border-rose-400/50 dark:text-rose-200",
    textClass: "text-rose-700 dark:text-rose-400",
    progressPct: 40,
  },
};

export const SOURCE_TYPE_LABELS: Record<PrerequisiteSourceType, string> = {
  project: "Project",
  goal: "Goal",
  task: "Task",
  deliverable: "Deliverable",
};

export interface SimulationBundle {
  milestones: StrategicMilestone[];
  prerequisites: Prerequisite[];
  stakeholders: Stakeholder[];
  updates: MilestoneUpdate[];
}

/**
 * Ephemeral in-memory simulation dataset for visual UI preview of Template T13.
 * Never written to localStorage / workspaceStorage (compliant with AGENTS.md).
 */
export function createSimulationBundle(): SimulationBundle {
  const today = getTodayIso();
  const nowIso = new Date().toISOString();

  const m1Date = addDaysIso(today, -6);
  const m2Date = addDaysIso(today, 14);
  const m3Date = addDaysIso(today, 34);
  const m4Date = addDaysIso(today, 56);

  const milestones: StrategicMilestone[] = [
    {
      id: "sim-m1",
      title: "Validasi Kontrak Data & Arsitektur Modul",
      description:
        "Persetujuan skema kanonis lintas workspace sebelum implementasi fitur inti dimulai.",
      targetDate: m1Date,
      status: "achieved",
      ownerName: "Nadia Pratama",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-m2",
      title: "Peluncuran Beta Tertutup Gelombang 1",
      description:
        "Gerbang rilis ke 25 pengguna pilot internal untuk validasi alur kerja dan performa.",
      targetDate: m2Date,
      status: "at_risk",
      ownerName: "Raka Mahendra",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-m3",
      title: "Audit Kesiapan Operasional & SLA",
      description:
        "Verifikasi keamanan akses peran, ketahanan penyimpanan lokal, dan panduan migrasi.",
      targetDate: m3Date,
      status: "delayed",
      ownerName: "Siti Rahmawati",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "sim-m4",
      title: "Rilis Umum Workspace Generasi 2",
      description:
        "Peluncuran penuh seluruh modul perencanaan dan pelacakan sasaran ke tim operasional.",
      targetDate: m4Date,
      status: "on_track",
      ownerName: "Bima Nugroho",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const prerequisites: Prerequisite[] = [
    // M1 prerequisites (completed)
    {
      id: "sim-p1",
      strategicMilestoneId: "sim-m1",
      title: "Finalisasi skema penyimpanan & migrasi aman",
      sourceType: "deliverable",
      sourceId: "sim-src-1",
      isCritical: true,
      currentStatus: "completed",
      startDate: addDaysIso(m1Date, -18),
      endDate: addDaysIso(m1Date, -5),
    },
    {
      id: "sim-p2",
      strategicMilestoneId: "sim-m1",
      title: "Penyelarasan taksonomi Goal & Milestone",
      sourceType: "goal",
      sourceId: "sim-src-2",
      isCritical: true,
      currentStatus: "completed",
      startDate: addDaysIso(m1Date, -12),
      endDate: addDaysIso(m1Date, -1),
    },

    // M2 prerequisites (1 at_risk critical)
    {
      id: "sim-p3",
      strategicMilestoneId: "sim-m2",
      title: "Implementasi antarmuka Timeline & Inspector",
      sourceType: "project",
      sourceId: "sim-src-3",
      isCritical: true,
      currentStatus: "completed",
      startDate: addDaysIso(today, -10),
      endDate: addDaysIso(today, 2),
    },
    {
      id: "sim-p4",
      strategicMilestoneId: "sim-m2",
      title: "Uji aksesibilitas keyboard & layar sempit",
      sourceType: "task",
      sourceId: "sim-src-4",
      isCritical: true,
      currentStatus: "at_risk",
      startDate: addDaysIso(today, -2),
      endDate: addDaysIso(m2Date, -2),
    },
    {
      id: "sim-p5",
      strategicMilestoneId: "sim-m2",
      title: "Penyusunan skenario uji pengguna pilot",
      sourceType: "deliverable",
      sourceId: "sim-src-5",
      isCritical: false,
      currentStatus: "on_track",
      startDate: addDaysIso(today, 1),
      endDate: addDaysIso(m2Date, -3),
    },

    // M3 prerequisites (1 delayed critical that slightly crosses target date when shifted)
    {
      id: "sim-p6",
      strategicMilestoneId: "sim-m3",
      title: "Penutupan celah validasi akses peran modul",
      sourceType: "task",
      sourceId: "sim-src-6",
      isCritical: true,
      currentStatus: "delayed",
      startDate: addDaysIso(today, 4),
      endDate: addDaysIso(m3Date, 2),
    },
    {
      id: "sim-p7",
      strategicMilestoneId: "sim-m3",
      title: "Simulasi pemulihan data & audit log lokal",
      sourceType: "project",
      sourceId: "sim-src-7",
      isCritical: true,
      currentStatus: "on_track",
      startDate: addDaysIso(today, 10),
      endDate: addDaysIso(m3Date, -5),
    },

    // M4 prerequisites (on track)
    {
      id: "sim-p8",
      strategicMilestoneId: "sim-m4",
      title: "Dokumentasi panduan operasional tiap divisi",
      sourceType: "deliverable",
      sourceId: "sim-src-8",
      isCritical: true,
      currentStatus: "on_track",
      startDate: addDaysIso(m3Date, -4),
      endDate: addDaysIso(m4Date, -8),
    },
    {
      id: "sim-p9",
      strategicMilestoneId: "sim-m4",
      title: "Sesi pelatihan koordinator Goal Management",
      sourceType: "task",
      sourceId: "sim-src-9",
      isCritical: false,
      currentStatus: "on_track",
      startDate: addDaysIso(m3Date, 4),
      endDate: addDaysIso(m4Date, -2),
    },
  ];

  const stakeholders: Stakeholder[] = [
    {
      id: "sim-sh-1",
      strategicMilestoneId: "sim-m2",
      personName: "Dewi Kusuma",
      role: "executive_sponsor",
      department: "Product Operations",
    },
    {
      id: "sim-sh-2",
      strategicMilestoneId: "sim-m3",
      personName: "Hendra Wijaya",
      role: "coordinator",
      department: "Quality & Governance",
    },
  ];

  const updates: MilestoneUpdate[] = [
    {
      id: "sim-u1",
      strategicMilestoneId: "sim-m2",
      content:
        "Implementasi linimasa utama telah selesai; fokus pekan ini merampungkan uji interaksi layar sempit sebelum sesi pilot.",
      authorName: "Raka Mahendra",
      createdAt: nowIso,
    },
    {
      id: "sim-u2",
      strategicMilestoneId: "sim-m3",
      content:
        "Tugas validasi akses peran melewati target 2 hari. Pertimbangkan menggeser tanggal tonggak +4 hari atau menambah dukungan review.",
      authorName: "Siti Rahmawati",
      createdAt: nowIso,
    },
  ];

  return { milestones, prerequisites, stakeholders, updates };
}
