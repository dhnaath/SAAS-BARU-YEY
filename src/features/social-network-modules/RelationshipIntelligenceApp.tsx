import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, CheckCircle2, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  T29ConfigShell,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type RelationshipIntelligenceTab =
  | "personal-relationship-planner"
  | "important-dates-register"
  | "relationship-health-analytics"
  | "network-overview-dashboard"
  | "communication-preference-profiles"
  | "relationship-follow-up-automations";

interface CatchUpPlan {
  id: string;
  date: string;
  timeSlot: string;
  personName: string;
  circle: "Keluarga Besar" | "Sahabat Dekat" | "Rekan Kerja" | "Komunitas";
  activity: string;
  location: string;
  done: boolean;
}

interface ImportantDateItem {
  id: string;
  personName: string;
  occasion: "Ulang Tahun" | "Hari Pernikahan" | "Kelulusan / Karir" | "Momen Khusus";
  dateIso: string; // YYYY-MM-DD
  recurringYearly: boolean;
  giftOrGestureNote: string;
}

interface RelationshipHealthRecord {
  id: string;
  personName: string;
  circle: "Keluarga Besar" | "Sahabat Dekat" | "Rekan Profesional" | "Komunitas";
  preferredChannel: "WhatsApp" | "Telepon" | "Email" | "Tatap Muka";
  cadenceDays: number;
  lastContactDate: string;
  warmth: "Hangat" | "Terjaga" | "Perlu Disapa";
  notes: string;
}

interface ChannelPreferenceProfile {
  id: string;
  personName: string;
  primaryChannel: "WhatsApp" | "Telepon" | "Email" | "Tatap Muka";
  backupChannel: string;
  bestTimeWindow: string;
  etiquetteNote: string;
}

interface FollowUpRule {
  id: string;
  targetName: string;
  circle: string;
  intervalDays: number;
  lastReachedDate: string;
  nextDueDate: string;
  enabled: boolean;
  promptNote: string;
}

interface RelationshipIntelligenceState {
  catchUpPlans: CatchUpPlan[];
  importantDates: ImportantDateItem[];
  healthRecords: RelationshipHealthRecord[];
  channelProfiles: ChannelPreferenceProfile[];
  followUpRules: FollowUpRule[];

  addCatchUp: (item: CatchUpPlan) => void;
  toggleCatchUp: (id: string) => void;
  deleteCatchUp: (id: string) => void;

  upsertImportantDate: (item: ImportantDateItem) => void;
  deleteImportantDate: (id: string) => void;

  upsertHealthRecord: (item: RelationshipHealthRecord) => void;
  deleteHealthRecord: (id: string) => void;

  addChannelProfile: (item: ChannelPreferenceProfile) => void;
  deleteChannelProfile: (id: string) => void;

  addFollowUpRule: (item: FollowUpRule) => void;
  toggleFollowUpRule: (id: string) => void;
  completeFollowUpToday: (id: string) => void;
  deleteFollowUpRule: (id: string) => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return todayIso();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00`);
  const b = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function nextAnnualDaysUntil(iso: string, recurring: boolean): number | null {
  if (!iso) return null;
  const now = new Date(`${todayIso()}T00:00:00`);
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (!recurring) {
    return Math.round((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }
  const candidate = new Date(
    now.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );
  if (candidate < now) {
    candidate.setFullYear(now.getFullYear() + 1);
  }
  return Math.round((candidate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const useRelationshipIntelligenceStore = create<RelationshipIntelligenceState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      catchUpPlans: [],
      importantDates: [],
      healthRecords: [],
      channelProfiles: [],
      followUpRules: [],

      addCatchUp: (item) =>
        set((s) => ({ catchUpPlans: [item, ...s.catchUpPlans] })),
      toggleCatchUp: (id) =>
        set((s) => ({
          catchUpPlans: s.catchUpPlans.map((c) =>
            c.id === id ? { ...c, done: !c.done } : c
          ),
        })),
      deleteCatchUp: (id) =>
        set((s) => ({
          catchUpPlans: s.catchUpPlans.filter((c) => c.id !== id),
        })),

      upsertImportantDate: (item) =>
        set((s) => ({
          importantDates: s.importantDates.some((d) => d.id === item.id)
            ? s.importantDates.map((d) => (d.id === item.id ? item : d))
            : [item, ...s.importantDates],
        })),
      deleteImportantDate: (id) =>
        set((s) => ({
          importantDates: s.importantDates.filter((d) => d.id !== id),
        })),

      upsertHealthRecord: (item) =>
        set((s) => ({
          healthRecords: s.healthRecords.some((h) => h.id === item.id)
            ? s.healthRecords.map((h) => (h.id === item.id ? item : h))
            : [item, ...s.healthRecords],
        })),
      deleteHealthRecord: (id) =>
        set((s) => ({
          healthRecords: s.healthRecords.filter((h) => h.id !== id),
        })),

      addChannelProfile: (item) =>
        set((s) => ({ channelProfiles: [item, ...s.channelProfiles] })),
      deleteChannelProfile: (id) =>
        set((s) => ({
          channelProfiles: s.channelProfiles.filter((c) => c.id !== id),
        })),

      addFollowUpRule: (item) =>
        set((s) => ({ followUpRules: [item, ...s.followUpRules] })),
      toggleFollowUpRule: (id) =>
        set((s) => ({
          followUpRules: s.followUpRules.map((r) =>
            r.id === id ? { ...r, enabled: !r.enabled } : r
          ),
        })),
      completeFollowUpToday: (id) =>
        set((s) => ({
          followUpRules: s.followUpRules.map((r) =>
            r.id === id
              ? {
                  ...r,
                  lastReachedDate: todayIso(),
                  nextDueDate: addDaysIso(todayIso(), r.intervalDays),
                }
              : r
          ),
        })),
      deleteFollowUpRule: (id) =>
        set((s) => ({
          followUpRules: s.followUpRules.filter((r) => r.id !== id),
        })),
    }),
    {
      name: "social_net_relationship_intel_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  RelationshipIntelligenceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "personal-relationship-planner": {
    title: "Personal Relationship Planner",
    subtitle:
      "Jadwalkan silaturahmi, makan bersama, dan percakapan rutin dengan keluarga besar serta sahabat terdekat.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "important-dates-register": {
    title: "Important Dates Register",
    subtitle:
      "Catat tanggal ulang tahun, hari jadi, dan momen spesial orang-orang penting lengkap dengan hitung mundur otomatis.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "relationship-health-analytics": {
    title: "Relationship Health Analytics",
    subtitle:
      "Pantau kehangatan dan frekuensi interaksi relasi Anda untuk mengenali siapa yang perlu segera disapa kembali.",
    templateCode: "T01 Relationship Health Dashboard",
  },
  "network-overview-dashboard": {
    title: "Network Overview Dashboard",
    subtitle:
      "Ringkasan menyeluruh kondisi jejaring, sebaran saluran komunikasi, tanggal penting mendatang, dan antrean sapaan.",
    templateCode: "T01 Executive Network Overview",
  },
  "communication-preference-profiles": {
    title: "Channel Preferences",
    subtitle:
      "Simpan preferensi kanal komunikasi, jam terbaik menghubungi, dan etika berkomunikasi untuk setiap kontak utama.",
    templateCode: "T29 Preferences Configuration",
  },
  "relationship-follow-up-automations": {
    title: "Follow-Up Automations",
    subtitle:
      "Tetapkan ritme sapaan berkala untuk setiap lingkaran relasi dengan penjadwalan ulang otomatis saat selesai dihubungi.",
    templateCode: "T29 Cadence Rules & Due Queue",
  },
};

export interface RelationshipIntelligenceAppProps {
  activeTab: RelationshipIntelligenceTab;
  onChangeTab: (tab: RelationshipIntelligenceTab) => void;
  onBackToHub: () => void;
}

export function RelationshipIntelligenceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: RelationshipIntelligenceAppProps) {
  const store = useRelationshipIntelligenceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T05 Personal Relationship Planner
  const [cuDate, setCuDate] = useState(todayIso());
  const [selectedCuId, setSelectedCuId] = useState<string | null>(null);
  const [cuTime, setCuTime] = useState("18:00");
  const [cuPerson, setCuPerson] = useState("");
  const [cuCircle, setCuCircle] =
    useState<CatchUpPlan["circle"]>("Sahabat Dekat");
  const [cuActivity, setCuActivity] = useState("");
  const [cuLoc, setCuLoc] = useState("");

  // Tab 2: T03 Important Dates
  const [idSearch, setIdSearch] = useState("");
  const [idFilterOcc, setIdFilterOcc] = useState("ALL");
  const [selectedDateId, setSelectedDateId] = useState<string | null>(null);
  const [isCreatingDate, setIsCreatingDate] = useState(false);
  const [idPerson, setIdPerson] = useState("");
  const [idOccasion, setIdOccasion] =
    useState<ImportantDateItem["occasion"]>("Ulang Tahun");
  const [idDateVal, setIdDateVal] = useState(todayIso());
  const [idRecurring, setIdRecurring] = useState(true);
  const [idNote, setIdNote] = useState("");

  // Tab 3: Relationship Health Analytics
  const [hrPerson, setHrPerson] = useState("");
  const [hrCircle, setHrCircle] =
    useState<RelationshipHealthRecord["circle"]>("Sahabat Dekat");
  const [hrChannel, setHrChannel] =
    useState<RelationshipHealthRecord["preferredChannel"]>("WhatsApp");
  const [hrCadence, setHrCadence] = useState(30);
  const [hrLastDate, setHrLastDate] = useState(todayIso());
  const [hrNotes, setHrNotes] = useState("");

  // Tab 5: T29 Channel Preferences
  const [prefSec, setPrefSec] = useState("profiles");
  const [cpName, setCpName] = useState("");
  const [cpPrimary, setCpPrimary] =
    useState<ChannelPreferenceProfile["primaryChannel"]>("WhatsApp");
  const [cpBackup, setCpBackup] = useState("Email");
  const [cpWindow, setCpWindow] = useState("Hari kerja 09:00–17:00");
  const [cpEtiquette, setCpEtiquette] = useState("");

  // Tab 6: T29 Follow-Up Automations
  const [fuSec, setFuSec] = useState("queue");
  const [fuName, setFuName] = useState("");
  const [fuCircle, setFuCircle] = useState("Rekan Profesional");
  const [fuInterval, setFuInterval] = useState(30);
  const [fuPrompt, setFuPrompt] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "personal-relationship-planner",
        label: `Planner (${store.catchUpPlans.length})`,
        active: activeTab === "personal-relationship-planner",
        onSelect: () => onChangeTab("personal-relationship-planner"),
      },
      {
        id: "important-dates-register",
        label: `Important Dates (${store.importantDates.length})`,
        active: activeTab === "important-dates-register",
        onSelect: () => onChangeTab("important-dates-register"),
      },
      {
        id: "relationship-health-analytics",
        label: `Health (${store.healthRecords.length})`,
        active: activeTab === "relationship-health-analytics",
        onSelect: () => onChangeTab("relationship-health-analytics"),
      },
      {
        id: "network-overview-dashboard",
        label: "Network Overview",
        active: activeTab === "network-overview-dashboard",
        onSelect: () => onChangeTab("network-overview-dashboard"),
      },
      {
        id: "communication-preference-profiles",
        label: `Channels (${store.channelProfiles.length})`,
        active: activeTab === "communication-preference-profiles",
        onSelect: () => onChangeTab("communication-preference-profiles"),
      },
      {
        id: "relationship-follow-up-automations",
        label: `Follow-Ups (${store.followUpRules.length})`,
        active: activeTab === "relationship-follow-up-automations",
        onSelect: () => onChangeTab("relationship-follow-up-automations"),
      },
    ],
    [
      activeTab,
      store.catchUpPlans.length,
      store.importantDates.length,
      store.healthRecords.length,
      store.channelProfiles.length,
      store.followUpRules.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "personal-relationship-planner",
        label: "Planner",
        count: store.catchUpPlans.length,
      },
      {
        id: "important-dates-register",
        label: "Dates",
        count: store.importantDates.length,
      },
      {
        id: "relationship-health-analytics",
        label: "Health",
        count: store.healthRecords.length,
      },
      {
        id: "network-overview-dashboard",
        label: "Overview",
      },
      {
        id: "communication-preference-profiles",
        label: "Channels",
        count: store.channelProfiles.length,
      },
      {
        id: "relationship-follow-up-automations",
        label: "Follow-Ups",
        count: store.followUpRules.length,
      },
    ],
    [
      store.catchUpPlans.length,
      store.importantDates.length,
      store.healthRecords.length,
      store.channelProfiles.length,
      store.followUpRules.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      catchUpPlans: store.catchUpPlans,
      importantDates: store.importantDates,
      healthRecords: store.healthRecords,
      channelProfiles: store.channelProfiles,
      followUpRules: store.followUpRules,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relationship-intelligence-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedCatchUp =
    store.catchUpPlans.find((c) => c.id === selectedCuId) ?? null;

  const filteredDates = useMemo(() => {
    const q = idSearch.trim().toLowerCase();
    return store.importantDates
      .filter((d) => {
        if (idFilterOcc !== "ALL" && d.occasion !== idFilterOcc) return false;
        if (!q) return true;
        return (
          d.personName.toLowerCase().includes(q) ||
          d.occasion.toLowerCase().includes(q) ||
          d.giftOrGestureNote.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          (nextAnnualDaysUntil(a.dateIso, a.recurringYearly) ?? 99999) -
          (nextAnnualDaysUntil(b.dateIso, b.recurringYearly) ?? 99999)
      );
  }, [store.importantDates, idSearch, idFilterOcc]);

  const healthStats = useMemo(() => {
    const today = todayIso();
    let healthy = 0;
    let needsPing = 0;
    for (const h of store.healthRecords) {
      const elapsed = daysBetween(h.lastContactDate, today);
      if (elapsed > h.cadenceDays) needsPing++;
      else healthy++;
    }
    const total = store.healthRecords.length;
    const healthyPct = total > 0 ? Math.round((healthy / total) * 100) : 0;
    return { total, healthy, needsPing, healthyPct };
  }, [store.healthRecords]);

  const healthCircleBars = useMemo(() => {
    const circles: RelationshipHealthRecord["circle"][] = [
      "Keluarga Besar",
      "Sahabat Dekat",
      "Rekan Profesional",
      "Komunitas",
    ];
    return circles.map((c) => ({
      label: c.split(" ")[0],
      value: store.healthRecords.filter((h) => h.circle === c).length,
    }));
  }, [store.healthRecords]);

  const channelBars = useMemo(() => {
    const channels: ChannelPreferenceProfile["primaryChannel"][] = [
      "WhatsApp",
      "Telepon",
      "Email",
      "Tatap Muka",
    ];
    return channels.map((ch) => ({
      label: ch,
      value:
        store.channelProfiles.filter((c) => c.primaryChannel === ch).length +
        store.healthRecords.filter((h) => h.preferredChannel === ch).length,
    }));
  }, [store.channelProfiles, store.healthRecords]);

  const dueFollowUps = useMemo(() => {
    const today = todayIso();
    return store.followUpRules
      .filter((r) => r.enabled)
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
      .map((r) => ({
        ...r,
        daysRemaining: daysBetween(today, r.nextDueDate),
      }));
  }, [store.followUpRules]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as RelationshipIntelligenceTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Contact Directory and Social Networks"
            aria-label="Kembali ke Contact Directory and Social Networks"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Relasi & Analitik Jejaring"
            aria-label="Ekspor JSON Relasi & Analitik Jejaring"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Contact Directory & Social Networks"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 flex items-center justify-between text-xs text-foreground">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: PERSONAL RELATIONSHIP PLANNER (T05 Calendar)               */}
      {/* ================================================================= */}
      {activeTab === "personal-relationship-planner" && (
        <T05CalendarGrid
          selectedDate={cuDate}
          onChangeDate={setCuDate}
          events={store.catchUpPlans.map((c) => ({
            id: c.id,
            date: c.date,
            startHour: parseStartHour(c.timeSlot),
            timeLabel: c.timeSlot,
            title: `${c.personName} · ${c.activity}`,
            meta: `${c.circle}${c.location ? ` · ${c.location}` : ""}`,
            done: c.done,
          }))}
          selectedEventId={selectedCuId}
          onSelectEvent={setSelectedCuId}
          onSlotClick={(hour) => {
            setCuTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedCuId(null);
          }}
          rightPanel={
            <>
              {selectedCatchUp && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedCatchUp.date} · {selectedCatchUp.timeSlot} ·{" "}
                        {selectedCatchUp.circle}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedCatchUp.personName}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {selectedCatchUp.activity}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteCatchUp(selectedCatchUp.id);
                        setSelectedCuId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus rencana"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleCatchUp(selectedCatchUp.id)}
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedCatchUp.done
                      ? "Tandai Belum Terlaksana"
                      : "Tandai Silaturahmi Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cuPerson.trim() || !cuActivity.trim()) return;
                  const item: CatchUpPlan = {
                    id: uid("cu"),
                    date: cuDate,
                    timeSlot: cuTime,
                    personName: cuPerson.trim(),
                    circle: cuCircle,
                    activity: cuActivity.trim(),
                    location: cuLoc.trim(),
                    done: false,
                  };
                  store.addCatchUp(item);
                  setSelectedCuId(item.id);
                  setCuPerson("");
                  setCuActivity("");
                  setCuLoc("");
                  setNotice("Rencana silaturahmi berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Sapaan &amp; Pertemuan ({cuDate})
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nama Kontak
                    </label>
                    <input
                      type="text"
                      value={cuPerson}
                      onChange={(e) => setCuPerson(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Lingkaran
                    </label>
                    <select
                      value={cuCircle}
                      onChange={(e) =>
                        setCuCircle(e.target.value as CatchUpPlan["circle"])
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Keluarga Besar">Keluarga Besar</option>
                      <option value="Sahabat Dekat">Sahabat Dekat</option>
                      <option value="Rekan Kerja">Rekan Kerja</option>
                      <option value="Komunitas">Komunitas</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam
                    </label>
                    <input
                      type="time"
                      value={cuTime}
                      onChange={(e) => setCuTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Lokasi / Media
                    </label>
                    <input
                      type="text"
                      value={cuLoc}
                      onChange={(e) => setCuLoc(e.target.value)}
                      placeholder="Kafe / Telepon / Rumah"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Rencana Aktivitas
                  </label>
                  <input
                    type="text"
                    value={cuActivity}
                    onChange={(e) => setCuActivity(e.target.value)}
                    placeholder="Contoh: Ngopi sore / Telepon kabar keluarga"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal Silaturahmi
                </button>
              </form>
            </>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 2: IMPORTANT DATES REGISTER (T03 Master-Detail)               */}
      {/* ================================================================= */}
      {activeTab === "important-dates-register" && (
        <T03MasterDetailShell
          items={filteredDates}
          selectedId={selectedDateId}
          onSelect={(id) => {
            setIsCreatingDate(false);
            setSelectedDateId(id);
          }}
          searchQuery={idSearch}
          onSearchChange={setIdSearch}
          searchPlaceholder="Cari nama orang, acara, atau ide ucapan/bingkisan..."
          filterSlot={
            <select
              value={idFilterOcc}
              onChange={(e) => setIdFilterOcc(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Momen</option>
              <option value="Ulang Tahun">Ulang Tahun</option>
              <option value="Hari Pernikahan">Hari Pernikahan</option>
              <option value="Kelulusan / Karir">Kelulusan / Karir</option>
              <option value="Momen Khusus">Momen Khusus</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingDate(true);
            setSelectedDateId(null);
          }}
          newLabel="Tambah Tanggal Penting"
          emptyTitle="Belum ada tanggal penting tersimpan"
          emptyDesc="Catat ulang tahun, hari jadi pernikahan, atau momen berharga orang terdekat agar tidak pernah terlewat."
          renderRow={(d) => {
            const rem = nextAnnualDaysUntil(d.dateIso, d.recurringYearly);
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {d.personName} · {d.occasion}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                    {d.dateIso} · {d.recurringYearly ? "Berulang tahunan" : "Sekali"}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums shrink-0 ${
                    rem !== null && rem <= 14
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {rem === null
                    ? "—"
                    : rem === 0
                      ? "Hari ini"
                      : rem > 0
                        ? `${rem}h lagi`
                        : `${Math.abs(rem)}h lalu`}
                </span>
              </div>
            );
          }}
          renderInspector={(d) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {d.occasion} · {d.recurringYearly ? "Tahunan" : "Sekali"}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {d.personName}
                </h3>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Tanggal</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {d.dateIso}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ide Ucapan / Apresiasi</p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                    {d.giftOrGestureNote || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteImportantDate(d.id);
                  setSelectedDateId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Tanggal Penting
              </button>
            </div>
          )}
          isCreating={isCreatingDate}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!idPerson.trim()) return;
                const item: ImportantDateItem = {
                  id: uid("date"),
                  personName: idPerson.trim(),
                  occasion: idOccasion,
                  dateIso: idDateVal,
                  recurringYearly: idRecurring,
                  giftOrGestureNote: idNote.trim(),
                };
                store.upsertImportantDate(item);
                setIdPerson("");
                setIdNote("");
                setIsCreatingDate(false);
                setSelectedDateId(item.id);
                setNotice("Tanggal penting berhasil dicatat.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Tanggal Penting
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Orang / Pasangan
                </label>
                <input
                  type="text"
                  value={idPerson}
                  onChange={(e) => setIdPerson(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jenis Momen
                  </label>
                  <select
                    value={idOccasion}
                    onChange={(e) =>
                      setIdOccasion(
                        e.target.value as ImportantDateItem["occasion"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Ulang Tahun">Ulang Tahun</option>
                    <option value="Hari Pernikahan">Hari Pernikahan</option>
                    <option value="Kelulusan / Karir">Kelulusan / Karir</option>
                    <option value="Momen Khusus">Momen Khusus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={idDateVal}
                    onChange={(e) => setIdDateVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={idRecurring}
                  onChange={(e) => setIdRecurring(e.target.checked)}
                />
                Ingatkan berulang setiap tahun
              </label>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Ucapan / Preferensi Bingkisan
                </label>
                <textarea
                  rows={2}
                  value={idNote}
                  onChange={(e) => setIdNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Tanggal
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingDate(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* ================================================================= */}
      {/* TAB 3: RELATIONSHIP HEALTH ANALYTICS (T01 Health Dashboard)       */}
      {/* ================================================================= */}
      {activeTab === "relationship-health-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Relasi Dipantau",
                value: `${healthStats.total}`,
                sublabel: "Kontak dalam pemantauan",
              },
              {
                label: "Relasi Terjaga",
                value: `${healthStats.healthy}`,
                tone: healthStats.healthy > 0 ? "positive" : "default",
              },
              {
                label: "Perlu Segera Disapa",
                value: `${healthStats.needsPing}`,
                tone: healthStats.needsPing > 0 ? "warning" : "default",
              },
              {
                label: "Skor Kesehatan Jejaring",
                value: `${healthStats.healthyPct}%`,
                sublabel: "Dalam ritme interaksi",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Sebaran Relasi per Lingkaran"
                  subtitle="Jumlah kontak terpantau per kategori."
                  bars={healthCircleBars}
                  emptyLabel="Tambahkan relasi yang ingin dijaga ritmenya di panel kanan."
                />
                <T01SvgDonutChart
                  title="Indeks Kehangatan Relasi"
                  pct={healthStats.healthyPct}
                  centerLabel="Terjaga"
                  legend={[
                    { label: "Sesuai Ritme", value: `${healthStats.healthy}` },
                    { label: "Perlu Disapa", value: `${healthStats.needsPing}` },
                    { label: "Total Relasi", value: `${healthStats.total}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Status Kesehatan Relasi ({store.healthRecords.length})
                  </h2>
                </div>
                {store.healthRecords.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada kontak yang dipantau kesehatannya.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.healthRecords.map((h) => {
                      const elapsed = daysBetween(h.lastContactDate, todayIso());
                      const overdue = elapsed > h.cadenceDays;
                      return (
                        <div
                          key={h.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {h.personName} · {h.circle}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Terakhir kontak {h.lastContactDate} ({elapsed}h
                              lalu) · Target tiap {h.cadenceDays}h ·{" "}
                              {h.preferredChannel}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs font-semibold ${
                                overdue
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              {overdue ? "Perlu Disapa" : "Terjaga"}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                store.upsertHealthRecord({
                                  ...h,
                                  lastContactDate: todayIso(),
                                  warmth: "Hangat",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                            >
                              Sapa Hari Ini
                            </button>
                            <button
                              type="button"
                              onClick={() => store.deleteHealthRecord(h.id)}
                              className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                              aria-label="Hapus pemantauan"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!hrPerson.trim()) return;
                  store.upsertHealthRecord({
                    id: uid("hr"),
                    personName: hrPerson.trim(),
                    circle: hrCircle,
                    preferredChannel: hrChannel,
                    cadenceDays: Math.max(1, Number(hrCadence) || 30),
                    lastContactDate: hrLastDate,
                    warmth: "Terjaga",
                    notes: hrNotes.trim(),
                  });
                  setHrPerson("");
                  setHrNotes("");
                  setNotice("Kontak ditambahkan ke pemantauan kesehatan relasi.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Pantau Kesehatan Relasi Baru
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Kontak
                  </label>
                  <input
                    type="text"
                    value={hrPerson}
                    onChange={(e) => setHrPerson(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Lingkaran
                    </label>
                    <select
                      value={hrCircle}
                      onChange={(e) =>
                        setHrCircle(
                          e.target.value as RelationshipHealthRecord["circle"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Keluarga Besar">Keluarga Besar</option>
                      <option value="Sahabat Dekat">Sahabat Dekat</option>
                      <option value="Rekan Profesional">
                        Rekan Profesional
                      </option>
                      <option value="Komunitas">Komunitas</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kanal Utama
                    </label>
                    <select
                      value={hrChannel}
                      onChange={(e) =>
                        setHrChannel(
                          e.target
                            .value as RelationshipHealthRecord["preferredChannel"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Telepon">Telepon</option>
                      <option value="Email">Email</option>
                      <option value="Tatap Muka">Tatap Muka</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Interval Sapa (hari)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={hrCadence}
                      onChange={(e) => setHrCadence(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Interaksi Terakhir
                    </label>
                    <input
                      type="date"
                      value={hrLastDate}
                      onChange={(e) => setHrLastDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Topik / Catatan Terakhir
                  </label>
                  <input
                    type="text"
                    value={hrNotes}
                    onChange={(e) => setHrNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Mulai Pantau Relasi
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: NETWORK OVERVIEW DASHBOARD (T01 Executive Overview)        */}
      {/* ================================================================= */}
      {activeTab === "network-overview-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Relasi Terpantau",
                value: `${store.healthRecords.length}`,
                sublabel: `${healthStats.healthyPct}% sesuai ritme`,
              },
              {
                label: "Agenda Silaturahmi",
                value: `${store.catchUpPlans.length}`,
                sublabel: `${store.catchUpPlans.filter((c) => !c.done).length} mendatang`,
              },
              {
                label: "Tanggal Penting",
                value: `${store.importantDates.length}`,
                sublabel: "Ulang tahun & hari jadi",
              },
              {
                label: "Aturan Follow-Up Aktif",
                value: `${dueFollowUps.length}`,
                sublabel: `${dueFollowUps.filter((f) => f.daysRemaining <= 0).length} jatuh tempo`,
                tone:
                  dueFollowUps.some((f) => f.daysRemaining <= 0)
                    ? "warning"
                    : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <T01SvgBarChart
                title="Preferensi Saluran Komunikasi Jejaring"
                subtitle="Agregasi dari profil kanal & kesehatan relasi Anda."
                bars={channelBars}
                emptyLabel="Tambahkan preferensi kanal atau relasi untuk melihat distribusi saluran komunikasi."
              />
            </div>
            <div className="lg:col-span-6 rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Antrean Sapaan &amp; Tanggal Penting Terdekat
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab("important-dates-register")}
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  Kelola Tanggal
                </button>
              </div>
              {filteredDates.length === 0 && dueFollowUps.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  Belum ada jadwal follow-up atau tanggal penting tercatat. Tambahkan di tab Dates atau Follow-Ups.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {filteredDates.slice(0, 4).map((d) => {
                    const rem = nextAnnualDaysUntil(d.dateIso, d.recurringYearly);
                    return (
                      <div
                        key={d.id}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-foreground">
                          {d.personName} · {d.occasion}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {rem === 0 ? "Hari ini" : `${rem}h lagi`}
                        </span>
                      </div>
                    );
                  })}
                  {dueFollowUps.slice(0, 4).map((f) => (
                    <div
                      key={f.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-foreground">
                        Sapa {f.targetName} ({f.circle})
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          f.daysRemaining <= 0
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {f.daysRemaining <= 0
                          ? "Jatuh tempo"
                          : `${f.daysRemaining}h lagi`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: CHANNEL PREFERENCES (T29 Config Shell)                     */}
      {/* ================================================================= */}
      {activeTab === "communication-preference-profiles" && (
        <T29ConfigShell
          sections={[
            {
              id: "profiles",
              label: `Profil Kanal Kontak (${store.channelProfiles.length})`,
              desc: "Tetapkan saluran prioritas dan jam terbaik menghubungi tiap kontak.",
            },
            {
              id: "etiquette",
              label: "Panduan Etika Komunikasi",
              desc: "Prinsip umum pemilihan kanal (pesan teks, telepon, email, tatap muka).",
            },
          ]}
          activeSectionId={prefSec}
          onSelectSection={setPrefSec}
        >
          {prefSec === "profiles" ? (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cpName.trim()) return;
                  store.addChannelProfile({
                    id: uid("cp"),
                    personName: cpName.trim(),
                    primaryChannel: cpPrimary,
                    backupChannel: cpBackup.trim() || "—",
                    bestTimeWindow: cpWindow.trim() || "Fleksibel",
                    etiquetteNote: cpEtiquette.trim(),
                  });
                  setCpName("");
                  setCpEtiquette("");
                  setNotice("Preferensi kanal komunikasi berhasil disimpan.");
                }}
                className="space-y-3 border-b border-border/70 pb-5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Profil Preferensi Kanal
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nama Kontak / Pihak
                    </label>
                    <input
                      type="text"
                      value={cpName}
                      onChange={(e) => setCpName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kanal Prioritas
                    </label>
                    <select
                      value={cpPrimary}
                      onChange={(e) =>
                        setCpPrimary(
                          e.target
                            .value as ChannelPreferenceProfile["primaryChannel"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Telepon">Telepon</option>
                      <option value="Email">Email</option>
                      <option value="Tatap Muka">Tatap Muka</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kanal Cadangan
                    </label>
                    <input
                      type="text"
                      value={cpBackup}
                      onChange={(e) => setCpBackup(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Waktu Terbaik Menghubungi
                    </label>
                    <input
                      type="text"
                      value={cpWindow}
                      onChange={(e) => setCpWindow(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Etika / Preferensi
                  </label>
                  <input
                    type="text"
                    value={cpEtiquette}
                    onChange={(e) => setCpEtiquette(e.target.value)}
                    placeholder="Contoh: Kirim pesan singkat sebelum menelepon"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Simpan Profil Kanal
                </button>
              </form>

              {store.channelProfiles.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Belum ada profil preferensi kanal tersimpan.
                </p>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.channelProfiles.map((c) => (
                    <div
                      key={c.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {c.personName} · Utama: {c.primaryChannel}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Cadangan: {c.backupChannel} · Waktu: {c.bestTimeWindow}
                        </p>
                        {c.etiquetteNote && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {c.etiquetteNote}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteChannelProfile(c.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus profil"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <h2 className="text-sm font-semibold text-foreground">
                Referensi Etika Pemilihan Kanal Komunikasi
              </h2>
              <p>
                <strong className="text-foreground">Pesan Teks / WhatsApp:</strong>{" "}
                Cocok untuk koordinasi cepat, konfirmasi jadwal, dan menanyakan kesediaan waktu sebelum menelepon.
              </p>
              <p>
                <strong className="text-foreground">Email Resmi:</strong> Ideal
                untuk pengajuan kerja sama, ringkasan hasil rapat, dokumen formal, dan korespondensi lintas institusi.
              </p>
              <p>
                <strong className="text-foreground">Telepon / Tatap Muka:</strong>{" "}
                Utamakan untuk diskusi sensitif, silaturahmi keluarga, dan negosiasi kemitraan strategis.
              </p>
            </div>
          )}
        </T29ConfigShell>
      )}

      {/* ================================================================= */}
      {/* TAB 6: FOLLOW-UP AUTOMATIONS (T29 Cadence Rules & Due Queue)      */}
      {/* ================================================================= */}
      {activeTab === "relationship-follow-up-automations" && (
        <T29ConfigShell
          sections={[
            {
              id: "queue",
              label: `Antrean Sapaan (${dueFollowUps.length})`,
              desc: "Daftar kontak berdasarkan urutan jatuh tempo tindak lanjut.",
            },
            {
              id: "add",
              label: "Tambah Aturan Ritme",
              desc: "Buat pengingat otomatis berkala (14, 30, 60, atau 90 hari).",
            },
          ]}
          activeSectionId={fuSec}
          onSelectSection={setFuSec}
        >
          {fuSec === "queue" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Aturan &amp; Antrean Follow-Up ({store.followUpRules.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setFuSec("add")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Aturan Baru
                </button>
              </div>
              {store.followUpRules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada aturan pengingat tindak lanjut relasi. Klik &ldquo;Aturan Baru&rdquo; untuk memulai.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.followUpRules.map((r) => {
                    const rem = daysBetween(todayIso(), r.nextDueDate);
                    return (
                      <div
                        key={r.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {r.targetName} · {r.circle}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Tiap {r.intervalDays}h · Berikutnya {r.nextDueDate} (
                            {rem <= 0 ? "Jatuh tempo" : `sisa ${rem}h`})
                          </p>
                          {r.promptNote && (
                            <p className="text-[11px] text-muted-foreground">
                              {r.promptNote}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              store.completeFollowUpToday(r.id);
                              setNotice(
                                `Follow-up ${r.targetName} dicatat selesai dan dijadwalkan ulang +${r.intervalDays} hari.`
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Selesai &amp; Ulang
                          </button>
                          <button
                            type="button"
                            onClick={() => store.toggleFollowUpRule(r.id)}
                            className="px-2 py-1 rounded-lg border border-border text-xs text-muted-foreground cursor-pointer"
                          >
                            {r.enabled ? "Aktif" : "Jeda"}
                          </button>
                          <button
                            type="button"
                            onClick={() => store.deleteFollowUpRule(r.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus aturan"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fuName.trim()) return;
                const days = Math.max(1, Number(fuInterval) || 30);
                store.addFollowUpRule({
                  id: uid("fu"),
                  targetName: fuName.trim(),
                  circle: fuCircle.trim() || "Umum",
                  intervalDays: days,
                  lastReachedDate: todayIso(),
                  nextDueDate: addDaysIso(todayIso(), days),
                  enabled: true,
                  promptNote: fuPrompt.trim(),
                });
                setFuName("");
                setFuPrompt("");
                setFuSec("queue");
                setNotice("Aturan follow-up otomatis berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Buat Aturan Follow-Up Berkala
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Kontak / Grup
                  </label>
                  <input
                    type="text"
                    value={fuName}
                    onChange={(e) => setFuName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lingkaran Relasi
                  </label>
                  <input
                    type="text"
                    value={fuCircle}
                    onChange={(e) => setFuCircle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Interval Pengingat (hari)
                </label>
                <input
                  type="number"
                  min={1}
                  value={fuInterval}
                  onChange={(e) => setFuInterval(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Pengingat Topik / Pesan Sapaan
                </label>
                <input
                  type="text"
                  value={fuPrompt}
                  onChange={(e) => setFuPrompt(e.target.value)}
                  placeholder="Contoh: Tanyakan kabar proyek baru atau ajak makan siang"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Aktifkan Aturan Follow-Up
              </button>
            </form>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}

export default RelationshipIntelligenceApp;
