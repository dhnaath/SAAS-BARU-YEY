import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type HouseholdOpsHomeTab =
  | "chore-assignment-planner"
  | "maintenance-schedule"
  | "garden-pet-care-log";

interface ChoreAssignment {
  id: string;
  date: string;
  timeSlot: string;
  chore: string;
  assignee: string;
  area: string;
  recurrence: "Harian" | "Mingguan" | "Akhir Pekan" | "Sekali";
  done: boolean;
}

interface MaintenanceScheduleItem {
  id: string;
  task: string;
  area: "AC & Pendingin" | "Air & Plumbing" | "Listrik" | "Atap & Bangunan" | "Taman & Eksterior";
  intervalDays: number;
  lastDoneDate: string;
  nextDueDate: string;
  vendorOrContact: string;
  estimatedCostIdr: number;
  notes: string;
}

interface HomeActivityEntry {
  id: string;
  date: string;
  area: "Kebun & Tanaman" | "Hewan Peliharaan" | "Kebersihan & Perawatan";
  subject: string;
  action: string;
  notes: string;
}

interface HouseholdOpsHomeState {
  choreAssignments: ChoreAssignment[];
  maintenanceSchedules: MaintenanceScheduleItem[];
  homeActivityLogs: HomeActivityEntry[];

  addChore: (item: ChoreAssignment) => void;
  toggleChore: (id: string) => void;
  deleteChore: (id: string) => void;
  upsertMaintenance: (item: MaintenanceScheduleItem) => void;
  deleteMaintenance: (id: string) => void;
  addHomeActivity: (item: HomeActivityEntry) => void;
  deleteHomeActivity: (id: string) => void;
}

const useHouseholdOpsHomeStore = create<HouseholdOpsHomeState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      choreAssignments: [],
      maintenanceSchedules: [],
      homeActivityLogs: [],

      addChore: (item) =>
        set((s) => ({ choreAssignments: [item, ...s.choreAssignments] })),
      toggleChore: (id) =>
        set((s) => ({
          choreAssignments: s.choreAssignments.map((c) =>
            c.id === id ? { ...c, done: !c.done } : c
          ),
        })),
      deleteChore: (id) =>
        set((s) => ({
          choreAssignments: s.choreAssignments.filter((c) => c.id !== id),
        })),
      upsertMaintenance: (item) =>
        set((s) => ({
          maintenanceSchedules: s.maintenanceSchedules.some((m) => m.id === item.id)
            ? s.maintenanceSchedules.map((m) => (m.id === item.id ? item : m))
            : [item, ...s.maintenanceSchedules],
        })),
      deleteMaintenance: (id) =>
        set((s) => ({
          maintenanceSchedules: s.maintenanceSchedules.filter((m) => m.id !== id),
        })),
      addHomeActivity: (item) =>
        set((s) => ({ homeActivityLogs: [item, ...s.homeActivityLogs] })),
      deleteHomeActivity: (id) =>
        set((s) => ({
          homeActivityLogs: s.homeActivityLogs.filter((l) => l.id !== id),
        })),
    }),
    {
      name: "household_ops_home_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  HouseholdOpsHomeTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "chore-assignment-planner": {
    title: "Chore Assignment Planner",
    subtitle:
      "Alokasikan giliran pekerjaan kebersihan rumah ke anggota keluarga pada slot waktu harian maupun agenda.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "maintenance-schedule": {
    title: "Maintenance Schedule",
    subtitle:
      "Jadwal perawatan preventif berkala (AC, listrik, air, atap) lengkap dengan hitungan otomatis jadwal berikutnya.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "garden-pet-care-log": {
    title: "Home Activity Log",
    subtitle:
      "Catatan harian penyiraman & pemupukan tanaman, perawatan hewan peliharaan, serta aktivitas lingkungan rumah.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(baseIso: string, days: number) {
  const dt = new Date(`${baseIso || todayIso()}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return todayIso();
  dt.setDate(dt.getDate() + Math.max(1, days));
  return dt.toISOString().slice(0, 10);
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatIDR(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

interface HouseholdOpsHomeAppProps {
  activeTab: HouseholdOpsHomeTab;
  onChangeTab: (tab: HouseholdOpsHomeTab) => void;
  onBackToHub: () => void;
}

export function HouseholdOpsHomeApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: HouseholdOpsHomeAppProps) {
  const store = useHouseholdOpsHomeStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T05 Chore Assignment state
  const [choreDate, setChoreDate] = useState(todayIso());
  const [selectedChoreId, setSelectedChoreId] = useState<string | null>(null);
  const [choreTime, setChoreTime] = useState("08:00");
  const [choreName, setChoreName] = useState("");
  const [choreAssignee, setChoreAssignee] = useState("");
  const [choreArea, setChoreArea] = useState("Ruang Keluarga & Dapur");
  const [choreRec, setChoreRec] =
    useState<ChoreAssignment["recurrence"]>("Harian");

  // T03 Maintenance Schedule state
  const [msSearch, setMsSearch] = useState("");
  const [msFilterArea, setMsFilterArea] = useState("ALL");
  const [selectedMsId, setSelectedMsId] = useState<string | null>(null);
  const [isCreatingMs, setIsCreatingMs] = useState(false);
  const [msTask, setMsTask] = useState("");
  const [msArea, setMsArea] =
    useState<MaintenanceScheduleItem["area"]>("AC & Pendingin");
  const [msInterval, setMsInterval] = useState(90);
  const [msNextDue, setMsNextDue] = useState(addDaysIso(todayIso(), 90));
  const [msVendor, setMsVendor] = useState("");
  const [msCost, setMsCost] = useState("");
  const [msNotes, setMsNotes] = useState("");

  // T03 Home Activity Log state
  const [actSearch, setActSearch] = useState("");
  const [actFilterArea, setActFilterArea] = useState("ALL");
  const [selectedActId, setSelectedActId] = useState<string | null>(null);
  const [isCreatingAct, setIsCreatingAct] = useState(false);
  const [actDate, setActDate] = useState(todayIso());
  const [actArea, setActArea] =
    useState<HomeActivityEntry["area"]>("Kebun & Tanaman");
  const [actSubject, setActSubject] = useState("");
  const [actAction, setActAction] = useState("");
  const [actNotes, setActNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "chore-assignment-planner",
        label: `Chore Planner (${store.choreAssignments.length})`,
        active: activeTab === "chore-assignment-planner",
        onSelect: () => onChangeTab("chore-assignment-planner"),
      },
      {
        id: "maintenance-schedule",
        label: `Maintenance Schedule (${store.maintenanceSchedules.length})`,
        active: activeTab === "maintenance-schedule",
        onSelect: () => onChangeTab("maintenance-schedule"),
      },
      {
        id: "garden-pet-care-log",
        label: `Home Activity Log (${store.homeActivityLogs.length})`,
        active: activeTab === "garden-pet-care-log",
        onSelect: () => onChangeTab("garden-pet-care-log"),
      },
    ],
    [
      activeTab,
      store.choreAssignments.length,
      store.maintenanceSchedules.length,
      store.homeActivityLogs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "chore-assignment-planner",
        label: "Chore Planner",
        count: store.choreAssignments.length,
      },
      {
        id: "maintenance-schedule",
        label: "Maintenance",
        count: store.maintenanceSchedules.length,
      },
      {
        id: "garden-pet-care-log",
        label: "Home Activity",
        count: store.homeActivityLogs.length,
      },
    ],
    [
      store.choreAssignments.length,
      store.maintenanceSchedules.length,
      store.homeActivityLogs.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      choreAssignments: store.choreAssignments,
      maintenanceSchedules: store.maintenanceSchedules,
      homeActivityLogs: store.homeActivityLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `household-operations-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredMaintenance = useMemo(() => {
    const q = msSearch.trim().toLowerCase();
    return store.maintenanceSchedules
      .filter((m) => {
        if (msFilterArea !== "ALL" && m.area !== msFilterArea) return false;
        if (!q) return true;
        return (
          m.task.toLowerCase().includes(q) ||
          m.vendorOrContact.toLowerCase().includes(q) ||
          m.area.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          (daysUntil(a.nextDueDate) ?? 99999) - (daysUntil(b.nextDueDate) ?? 99999)
      );
  }, [store.maintenanceSchedules, msSearch, msFilterArea]);

  const filteredActivities = useMemo(() => {
    const q = actSearch.trim().toLowerCase();
    return store.homeActivityLogs.filter((l) => {
      if (actFilterArea !== "ALL" && l.area !== actFilterArea) return false;
      if (!q) return true;
      return (
        l.subject.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.notes.toLowerCase().includes(q)
      );
    });
  }, [store.homeActivityLogs, actSearch, actFilterArea]);

  const selectedChore =
    store.choreAssignments.find((c) => c.id === selectedChoreId) ?? null;

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as HouseholdOpsHomeTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Household Planning and Family Records"
            aria-label="Kembali ke Household Planning and Family Records"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Operasional Rumah Tangga"
            aria-label="Ekspor JSON Operasional Rumah Tangga"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Household Planning and Family Records · Operations"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-border bg-muted/40 text-xs text-foreground">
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

      {/* TAB 1: CHORE ASSIGNMENT PLANNER (T05) */}
      {activeTab === "chore-assignment-planner" && (
        <T05CalendarGrid
          selectedDate={choreDate}
          onChangeDate={setChoreDate}
          events={store.choreAssignments.map((c) => ({
            id: c.id,
            date: c.date,
            startHour: parseStartHour(c.timeSlot),
            timeLabel: c.timeSlot,
            title: c.chore,
            meta: `${c.assignee || "Belum ditugaskan"} · ${c.area} · ${c.recurrence}`,
            done: c.done,
          }))}
          selectedEventId={selectedChoreId}
          onSelectEvent={setSelectedChoreId}
          onSlotClick={(hour) => {
            setSelectedChoreId(null);
            setChoreTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <>
              {selectedChore && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {selectedChore.date} · {selectedChore.timeSlot} ·{" "}
                      {selectedChore.recurrence}
                    </p>
                    <h3 className="text-sm font-bold text-foreground mt-0.5">
                      {selectedChore.chore}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      PIC: {selectedChore.assignee || "Bersama"} · Area{" "}
                      {selectedChore.area}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleChore(selectedChore.id)}
                      className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                    >
                      {selectedChore.done ? "Tandai Belum" : "Tandai Selesai"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteChore(selectedChore.id);
                        setSelectedChoreId(null);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!choreName.trim()) return;
                  const nextId = `ch-${Date.now()}`;
                  store.addChore({
                    id: nextId,
                    date: choreDate,
                    timeSlot: choreTime,
                    chore: choreName.trim(),
                    assignee: choreAssignee.trim() || "Bersama",
                    area: choreArea.trim() || "Umum",
                    recurrence: choreRec,
                    done: false,
                  });
                  setChoreName("");
                  setSelectedChoreId(nextId);
                  setNotice("Giliran tugas domestik dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Giliran Tugas ({choreDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Pekerjaan Rumah
                  </label>
                  <input
                    type="text"
                    value={choreName}
                    onChange={(e) => setChoreName(e.target.value)}
                    placeholder="Contoh: Sapu & pel lantai / Cuci piring malam"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Penanggung Jawab
                    </label>
                    <input
                      type="text"
                      value={choreAssignee}
                      onChange={(e) => setChoreAssignee(e.target.value)}
                      placeholder="Nama anggota"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={choreTime}
                      onChange={(e) => setChoreTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Area Rumah
                    </label>
                    <input
                      type="text"
                      value={choreArea}
                      onChange={(e) => setChoreArea(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Frekuensi
                    </label>
                    <select
                      value={choreRec}
                      onChange={(e) =>
                        setChoreRec(
                          e.target.value as ChoreAssignment["recurrence"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Harian">Harian</option>
                      <option value="Mingguan">Mingguan</option>
                      <option value="Akhir Pekan">Akhir Pekan</option>
                      <option value="Sekali">Sekali</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Giliran Tugas
                </button>
              </form>
            </>
          }
        />
      )}

      {/* TAB 2: MAINTENANCE SCHEDULE (T03) */}
      {activeTab === "maintenance-schedule" && (
        <T03MasterDetailShell
          items={filteredMaintenance}
          selectedId={selectedMsId}
          onSelect={(id) => {
            setIsCreatingMs(false);
            setSelectedMsId(id);
          }}
          searchQuery={msSearch}
          onSearchChange={setMsSearch}
          searchPlaceholder="Cari jadwal perawatan atau kontak teknisi..."
          filterSlot={
            <select
              value={msFilterArea}
              onChange={(e) => setMsFilterArea(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Area</option>
              <option value="AC & Pendingin">AC &amp; Pendingin</option>
              <option value="Air & Plumbing">Air &amp; Plumbing</option>
              <option value="Listrik">Listrik</option>
              <option value="Atap & Bangunan">Atap &amp; Bangunan</option>
              <option value="Taman & Eksterior">Taman &amp; Eksterior</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingMs(true);
            setSelectedMsId(null);
          }}
          newLabel="Tambah Jadwal Perawatan"
          emptyTitle="Belum ada jadwal perawatan preventif"
          emptyDesc="Jadwalkan cuci AC berkala, kuras tandon air, pemeriksaan atap, atau servis instalasi rumah."
          isCreating={isCreatingMs}
          renderRow={(m) => {
            const left = daysUntil(m.nextDueDate);
            const label =
              left === null
                ? "—"
                : left < 0
                  ? `Lewat ${Math.abs(left)} hr`
                  : `${left} hari lagi`;
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {m.task}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {m.area} · Setiap {m.intervalDays} hari · Jadwal {m.nextDueDate}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums shrink-0 ${
                    left !== null && left < 0
                      ? "text-destructive"
                      : left !== null && left <= 14
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          }}
          renderInspector={(m) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{m.task}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.area} · Siklus {m.intervalDays} hari
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Jadwal Berikutnya</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {m.nextDueDate}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Terakhir Dikerjakan</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {m.lastDoneDate || "Belum pernah"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Teknisi / Vendor</dt>
                  <dd className="font-semibold mt-0.5">
                    {m.vendorOrContact || "—"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Estimasi Biaya</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {m.estimatedCostIdr > 0 ? formatIDR(m.estimatedCostIdr) : "—"}
                  </dd>
                </div>
              </dl>
              {m.notes && (
                <p className="text-xs text-foreground/85">{m.notes}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    const today = todayIso();
                    store.upsertMaintenance({
                      ...m,
                      lastDoneDate: today,
                      nextDueDate: addDaysIso(today, m.intervalDays),
                    });
                    setNotice(
                      `Perawatan "${m.task}" dicatat selesai; jadwal berikutnya dihitung otomatis.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  Selesai Hari Ini &amp; Jadwalkan Ulang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteMaintenance(m.id);
                    setSelectedMsId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!msTask.trim()) return;
                const nextId = `ms-${Date.now()}`;
                store.upsertMaintenance({
                  id: nextId,
                  task: msTask.trim(),
                  area: msArea,
                  intervalDays: Math.max(7, Number(msInterval) || 90),
                  lastDoneDate: "",
                  nextDueDate: msNextDue || addDaysIso(todayIso(), msInterval),
                  vendorOrContact: msVendor.trim(),
                  estimatedCostIdr: Math.max(0, Number(msCost) || 0),
                  notes: msNotes.trim(),
                });
                setMsTask("");
                setMsVendor("");
                setMsCost("");
                setMsNotes("");
                setIsCreatingMs(false);
                setSelectedMsId(nextId);
                setNotice("Jadwal perawatan rumah ditambahkan.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Jadwal Perawatan Preventif
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Perawatan
                </label>
                <input
                  type="text"
                  value={msTask}
                  onChange={(e) => setMsTask(e.target.value)}
                  placeholder="Contoh: Cuci AC kamar utama / Kuras tandon air"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Area
                  </label>
                  <select
                    value={msArea}
                    onChange={(e) =>
                      setMsArea(
                        e.target.value as MaintenanceScheduleItem["area"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="AC & Pendingin">AC &amp; Pendingin</option>
                    <option value="Air & Plumbing">Air &amp; Plumbing</option>
                    <option value="Listrik">Listrik</option>
                    <option value="Atap & Bangunan">Atap &amp; Bangunan</option>
                    <option value="Taman & Eksterior">Taman &amp; Eksterior</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Interval (hari)
                  </label>
                  <input
                    type="number"
                    min={7}
                    value={msInterval}
                    onChange={(e) => setMsInterval(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jadwal Berikutnya
                  </label>
                  <input
                    type="date"
                    value={msNextDue}
                    onChange={(e) => setMsNextDue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Estimasi Biaya (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={msCost}
                    onChange={(e) => setMsCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Kontak Teknisi / Vendor
                </label>
                <input
                  type="text"
                  value={msVendor}
                  onChange={(e) => setMsVendor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingMs(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 3: HOME ACTIVITY LOG (T03) */}
      {activeTab === "garden-pet-care-log" && (
        <T03MasterDetailShell
          items={filteredActivities}
          selectedId={selectedActId}
          onSelect={(id) => {
            setIsCreatingAct(false);
            setSelectedActId(id);
          }}
          searchQuery={actSearch}
          onSearchChange={setActSearch}
          searchPlaceholder="Cari tanaman, hewan peliharaan, atau tindakan..."
          filterSlot={
            <select
              value={actFilterArea}
              onChange={(e) => setActFilterArea(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Area</option>
              <option value="Kebun & Tanaman">Kebun &amp; Tanaman</option>
              <option value="Hewan Peliharaan">Hewan Peliharaan</option>
              <option value="Kebersihan & Perawatan">
                Kebersihan &amp; Perawatan
              </option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingAct(true);
            setSelectedActId(null);
          }}
          newLabel="Catat Aktivitas"
          emptyTitle="Log aktivitas hunian masih kosong"
          emptyDesc="Catat penyiraman, pemupukan, grooming/vaksin hewan peliharaan, atau perawatan lingkungan rumah."
          isCreating={isCreatingAct}
          renderRow={(l) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {l.subject} — {l.action}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {l.date} · {l.area}
                </p>
              </div>
            </div>
          )}
          renderInspector={(l) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {l.subject}
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {l.date} · {l.area}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3 text-xs">
                <p className="text-[11px] text-muted-foreground">Tindakan</p>
                <p className="font-medium text-foreground mt-0.5">{l.action}</p>
              </div>
              {l.notes && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3 text-xs text-foreground">
                  {l.notes}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteHomeActivity(l.id);
                  setSelectedActId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Log
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!actSubject.trim() || !actAction.trim()) return;
                const nextId = `hact-${Date.now()}`;
                store.addHomeActivity({
                  id: nextId,
                  date: actDate || todayIso(),
                  area: actArea,
                  subject: actSubject.trim(),
                  action: actAction.trim(),
                  notes: actNotes.trim(),
                });
                setActSubject("");
                setActAction("");
                setActNotes("");
                setIsCreatingAct(false);
                setSelectedActId(nextId);
                setNotice("Aktivitas hunian dicatat ke Home Activity Log.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Aktivitas Kebun, Hewan &amp; Rumah
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={actDate}
                    onChange={(e) => setActDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Area
                  </label>
                  <select
                    value={actArea}
                    onChange={(e) =>
                      setActArea(e.target.value as HomeActivityEntry["area"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Kebun & Tanaman">Kebun &amp; Tanaman</option>
                    <option value="Hewan Peliharaan">Hewan Peliharaan</option>
                    <option value="Kebersihan & Perawatan">
                      Kebersihan &amp; Perawatan
                    </option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Subjek (Tanaman / Hewan / Ruang)
                </label>
                <input
                  type="text"
                  value={actSubject}
                  onChange={(e) => setActSubject(e.target.value)}
                  placeholder="Contoh: Tanaman Monstera teras / Kucing Milo"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tindakan
                </label>
                <input
                  type="text"
                  value={actAction}
                  onChange={(e) => setActAction(e.target.value)}
                  placeholder="Contoh: Pemupukan NPK / Vaksin tahunan"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan (opsional)
                </label>
                <textarea
                  rows={2}
                  value={actNotes}
                  onChange={(e) => setActNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Log
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingAct(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}
    </div>
  );
}

export default HouseholdOpsHomeApp;
