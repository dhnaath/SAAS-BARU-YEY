import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkProductivityOutcomeTab =
  | "productivity-trend-analytics"
  | "time-utilization-tracker"
  | "outcome-tracking"
  | "benefits-realization-analysis";

type TimeCategory =
  | "Deep Work"
  | "Koordinasi & Rapat"
  | "Administrasi"
  | "Pengembangan & Riset";

interface TimeUtilizationLog {
  id: string;
  date: string;
  title: string;
  category: TimeCategory;
  hours: number;
  notes: string;
}

type OutcomeStatus = "Direncanakan" | "Sebagian Terealisasi" | "Terealisasi Penuh";

interface OutcomeBenefitRecord {
  id: string;
  initiativeName: string;
  outcomeStatement: string;
  unitLabel: string;
  plannedBenefit: number;
  realizedBenefit: number;
  owner: string;
  status: OutcomeStatus;
  evidenceNote: string;
}

interface WorkProductivityOutcomeState {
  timeLogs: TimeUtilizationLog[];
  outcomes: OutcomeBenefitRecord[];

  addTimeLog: (item: TimeUtilizationLog) => void;
  deleteTimeLog: (id: string) => void;

  upsertOutcome: (item: OutcomeBenefitRecord) => void;
  updateRealizedBenefit: (id: string, realizedBenefit: number) => void;
  deleteOutcome: (id: string) => void;
}

const useWorkProductivityOutcomeStore = create<WorkProductivityOutcomeState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      timeLogs: [],
      outcomes: [],

      addTimeLog: (item) => set((s) => ({ timeLogs: [item, ...s.timeLogs] })),
      deleteTimeLog: (id) =>
        set((s) => ({ timeLogs: s.timeLogs.filter((t) => t.id !== id) })),

      upsertOutcome: (item) =>
        set((s) => ({
          outcomes: s.outcomes.some((o) => o.id === item.id)
            ? s.outcomes.map((o) => (o.id === item.id ? item : o))
            : [item, ...s.outcomes],
        })),
      updateRealizedBenefit: (id, realizedBenefit) =>
        set((s) => ({
          outcomes: s.outcomes.map((o) => {
            if (o.id !== id) return o;
            const status: OutcomeStatus =
              realizedBenefit >= o.plannedBenefit && o.plannedBenefit > 0
                ? "Terealisasi Penuh"
                : realizedBenefit > 0
                  ? "Sebagian Terealisasi"
                  : "Direncanakan";
            return { ...o, realizedBenefit, status };
          }),
        })),
      deleteOutcome: (id) =>
        set((s) => ({ outcomes: s.outcomes.filter((o) => o.id !== id) })),
    }),
    {
      name: "work_prod_outcome_analytics_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TIME_CATEGORIES: TimeCategory[] = [
  "Deep Work",
  "Koordinasi & Rapat",
  "Administrasi",
  "Pengembangan & Riset",
];

const TAB_META: Record<
  WorkProductivityOutcomeTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "productivity-trend-analytics": {
    title: "Productivity Trend Analytics",
    subtitle:
      "Analisis tren jam fokus (Deep Work) dibanding rapat dan administrasi berdasarkan log pemanfaatan waktu Anda.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "time-utilization-tracker": {
    title: "Time Utilization Tracker",
    subtitle:
      "Catat dan telusuri alokasi jam kerja operasional harian berdasarkan kategori pekerjaan utama.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "outcome-tracking": {
    title: "Outcome Tracker",
    subtitle:
      "Lacak hasil strategis dan bukti dampak nyata dari setiap inisiatif kerja yang dijalankan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "benefits-realization-analysis": {
    title: "Benefits Realization Analysis",
    subtitle:
      "Evaluasi perbandingan manfaat yang direncanakan versus manfaat aktual yang benar-benar terealisasi.",
    templateCode: "T01 Benefits Realization Dashboard",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkProductivityOutcomeAppProps {
  activeTab: WorkProductivityOutcomeTab;
  onChangeTab: (tab: WorkProductivityOutcomeTab) => void;
  onBackToHub: () => void;
}

export function WorkProductivityOutcomeApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkProductivityOutcomeAppProps) {
  const store = useWorkProductivityOutcomeStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Time Utilization T03 & form
  const [timeSearch, setTimeSearch] = useState("");
  const [timeCatFilter, setTimeCatFilter] = useState("ALL");
  const [selTimeId, setSelTimeId] = useState<string | null>(null);
  const [creatingTime, setCreatingTime] = useState(false);
  const [tlDate, setTlDate] = useState(todayIso());
  const [tlTitle, setTlTitle] = useState("");
  const [tlCat, setTlCat] = useState<TimeCategory>("Deep Work");
  const [tlHours, setTlHours] = useState("2");
  const [tlNotes, setTlNotes] = useState("");

  // Outcome T03 & form
  const [outSearch, setOutSearch] = useState("");
  const [outStatusFilter, setOutStatusFilter] = useState("ALL");
  const [selOutId, setSelOutId] = useState<string | null>(null);
  const [creatingOut, setCreatingOut] = useState(false);
  const [ocInit, setOcInit] = useState("");
  const [ocStmt, setOcStmt] = useState("");
  const [ocUnit, setOcUnit] = useState("poin");
  const [ocPlan, setOcPlan] = useState("100");
  const [ocReal, setOcReal] = useState("0");
  const [ocOwner, setOcOwner] = useState("");
  const [ocEvid, setOcEvid] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "productivity-trend-analytics",
        label: "Productivity Trend",
        active: activeTab === "productivity-trend-analytics",
        onSelect: () => onChangeTab("productivity-trend-analytics"),
      },
      {
        id: "time-utilization-tracker",
        label: `Time Utilization (${store.timeLogs.length})`,
        active: activeTab === "time-utilization-tracker",
        onSelect: () => onChangeTab("time-utilization-tracker"),
      },
      {
        id: "outcome-tracking",
        label: `Outcomes (${store.outcomes.length})`,
        active: activeTab === "outcome-tracking",
        onSelect: () => onChangeTab("outcome-tracking"),
      },
      {
        id: "benefits-realization-analysis",
        label: "Benefits Realization",
        active: activeTab === "benefits-realization-analysis",
        onSelect: () => onChangeTab("benefits-realization-analysis"),
      },
    ],
    [activeTab, store.timeLogs.length, store.outcomes.length, onChangeTab]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "productivity-trend-analytics", label: "Productivity Trend" },
      { id: "time-utilization-tracker", label: "Time Utilization", count: store.timeLogs.length },
      { id: "outcome-tracking", label: "Outcome Tracker", count: store.outcomes.length },
      { id: "benefits-realization-analysis", label: "Benefits Realization" },
    ],
    [store.timeLogs.length, store.outcomes.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      timeLogs: store.timeLogs,
      outcomes: store.outcomes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-productivity-outcomes-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const timeStats = useMemo(() => {
    const totalHours = store.timeLogs.reduce((s, t) => s + t.hours, 0);
    const deepHours = store.timeLogs
      .filter((t) => t.category === "Deep Work" || t.category === "Pengembangan & Riset")
      .reduce((s, t) => s + t.hours, 0);
    const meetingHours = store.timeLogs
      .filter((t) => t.category === "Koordinasi & Rapat")
      .reduce((s, t) => s + t.hours, 0);
    const deepPct = totalHours > 0 ? Math.round((deepHours / totalHours) * 100) : 0;
    const bars = TIME_CATEGORIES.map((cat) => ({
      label: cat.split(" ")[0],
      value: store.timeLogs
        .filter((t) => t.category === cat)
        .reduce((s, t) => s + t.hours, 0),
    }));
    return { totalHours, deepHours, meetingHours, deepPct, bars };
  }, [store.timeLogs]);

  const benefitStats = useMemo(() => {
    const plannedSum = store.outcomes.reduce((s, o) => s + o.plannedBenefit, 0);
    const realizedSum = store.outcomes.reduce((s, o) => s + o.realizedBenefit, 0);
    const fullCount = store.outcomes.filter(
      (o) => o.status === "Terealisasi Penuh"
    ).length;
    const realizationPct =
      plannedSum > 0 ? Math.min(100, Math.round((realizedSum / plannedSum) * 100)) : 0;
    const bars = store.outcomes.slice(0, 6).map((o) => {
      const pct =
        o.plannedBenefit > 0
          ? Math.min(100, Math.round((o.realizedBenefit / o.plannedBenefit) * 100))
          : 0;
      return {
        label:
          o.initiativeName.length > 12
            ? `${o.initiativeName.slice(0, 10)}…`
            : o.initiativeName,
        value: pct,
        displayValue: `${pct}%`,
      };
    });
    return { plannedSum, realizedSum, fullCount, realizationPct, bars };
  }, [store.outcomes]);

  const filteredTimeLogs = useMemo(() => {
    const q = timeSearch.trim().toLowerCase();
    return store.timeLogs.filter((t) => {
      if (timeCatFilter !== "ALL" && t.category !== timeCatFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [store.timeLogs, timeSearch, timeCatFilter]);

  const filteredOutcomes = useMemo(() => {
    const q = outSearch.trim().toLowerCase();
    return store.outcomes.filter((o) => {
      if (outStatusFilter !== "ALL" && o.status !== outStatusFilter) return false;
      if (!q) return true;
      return (
        o.initiativeName.toLowerCase().includes(q) ||
        o.outcomeStatement.toLowerCase().includes(q) ||
        o.owner.toLowerCase().includes(q)
      );
    });
  }, [store.outcomes, outSearch, outStatusFilter]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkProductivityOutcomeTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Productivity Workspace and Workflow Systems"
            aria-label="Kembali ke Productivity Workspace and Workflow Systems"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Productivity & Outcomes"
            aria-label="Ekspor JSON Productivity & Outcomes"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Performance"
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

      {/* TAB 1: PRODUCTIVITY TREND ANALYTICS */}
      {activeTab === "productivity-trend-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Jam Tercatat",
                value: `${timeStats.totalHours} jam`,
                sublabel: `${store.timeLogs.length} sesi`,
              },
              {
                label: "Jam Fokus / Deep Work",
                value: `${timeStats.deepHours} jam`,
                sublabel: `${timeStats.deepPct}% dari total`,
                tone: timeStats.deepPct >= 50 ? "positive" : "default",
              },
              {
                label: "Jam Koordinasi & Rapat",
                value: `${timeStats.meetingHours} jam`,
                sublabel: "Beban sinkronisasi",
              },
              {
                label: "Rasio Kerja Mendalam",
                value: `${timeStats.deepPct}%`,
                sublabel: "Target sehat ≥ 50%",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Distribusi Jam Kerja per Kategori"
                bars={timeStats.bars}
                emptyLabel="Catat log waktu di tab Time Utilization Tracker untuk melihat tren produktivitas."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Proporsi Kerja Fokus"
                pct={timeStats.deepPct}
                centerLabel="Deep Work"
                legend={[
                  { label: "Deep Work & Riset", value: `${timeStats.deepHours} j` },
                  { label: "Koordinasi & Rapat", value: `${timeStats.meetingHours} j` },
                  { label: "Total Tercatat", value: `${timeStats.totalHours} j` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIME UTILIZATION TRACKER (T03) */}
      {activeTab === "time-utilization-tracker" && (
        <T03MasterDetailShell
          items={filteredTimeLogs}
          selectedId={selTimeId}
          onSelect={(id) => {
            setCreatingTime(false);
            setSelTimeId(id);
          }}
          searchQuery={timeSearch}
          onSearchChange={setTimeSearch}
          searchPlaceholder="Cari nama aktivitas atau catatan..."
          filterSlot={
            <select
              value={timeCatFilter}
              onChange={(e) => setTimeCatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Kategori</option>
              {TIME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setCreatingTime(true);
            setSelTimeId(null);
          }}
          newLabel="Catat Sesi Waktu"
          emptyTitle="Belum ada catatan pemanfaatan waktu"
          emptyDesc="Rekam jam kerja harian per kategori untuk melihat rasio Deep Work dan tren produktivitas."
          renderRow={(t) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{t.title}</p>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {t.date} · {t.category}
                </p>
              </div>
              <span className="text-xs font-bold tabular-nums shrink-0">{t.hours} jam</span>
            </div>
          )}
          renderInspector={(t) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t.date} · {t.category} · {t.hours} jam
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{t.title}</h3>
              </div>
              {t.notes && (
                <p className="text-xs text-foreground border-t border-border/60 pt-3 whitespace-pre-wrap">
                  {t.notes}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteTimeLog(t.id);
                  setSelTimeId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Catatan
              </button>
            </div>
          )}
          isCreating={creatingTime}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tlTitle.trim()) return;
                const item: TimeUtilizationLog = {
                  id: uid("tl"),
                  date: tlDate,
                  title: tlTitle.trim(),
                  category: tlCat,
                  hours: Math.max(0.25, Number.parseFloat(tlHours) || 1),
                  notes: tlNotes.trim(),
                };
                store.addTimeLog(item);
                setTlTitle("");
                setTlNotes("");
                setCreatingTime(false);
                setSelTimeId(item.id);
                setNotice("Log pemanfaatan waktu berhasil dicatat.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Pemanfaatan Waktu</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Aktivitas</label>
                <input
                  type="text"
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={tlDate}
                    onChange={(e) => setTlDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <select
                    value={tlCat}
                    onChange={(e) => setTlCat(e.target.value as TimeCategory)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    {TIME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Durasi (jam)</label>
                  <input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={tlHours}
                    onChange={(e) => setTlHours(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                <textarea
                  rows={2}
                  value={tlNotes}
                  onChange={(e) => setTlNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Log Waktu
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingTime(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 3: OUTCOME TRACKER (T03) */}
      {activeTab === "outcome-tracking" && (
        <T03MasterDetailShell
          items={filteredOutcomes}
          selectedId={selOutId}
          onSelect={(id) => {
            setCreatingOut(false);
            setSelOutId(id);
          }}
          searchQuery={outSearch}
          onSearchChange={setOutSearch}
          searchPlaceholder="Cari nama inisiatif, dampak, atau pemilik..."
          filterSlot={
            <select
              value={outStatusFilter}
              onChange={(e) => setOutStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Direncanakan">Direncanakan</option>
              <option value="Sebagian Terealisasi">Sebagian Terealisasi</option>
              <option value="Terealisasi Penuh">Terealisasi Penuh</option>
            </select>
          }
          onNewClick={() => {
            setCreatingOut(true);
            setSelOutId(null);
          }}
          newLabel="Tambah Outcome"
          emptyTitle="Belum ada dampak hasil (outcome) tercatat"
          emptyDesc="Catat hasil strategis yang diharapkan dari inisiatif kerja dan bandingkan realisasi manfaatnya."
          renderRow={(o) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {o.initiativeName}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {o.outcomeStatement} · {o.realizedBenefit}/{o.plannedBenefit} {o.unitLabel}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">{o.status}</span>
            </div>
          )}
          renderInspector={(o) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {o.status} · Owner {o.owner}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{o.initiativeName}</h3>
                <p className="text-xs text-foreground mt-1">{o.outcomeStatement}</p>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <label className="block text-muted-foreground">
                  Perbarui Manfaat Terealisasi ({o.unitLabel}, Target: {o.plannedBenefit})
                </label>
                <input
                  type="number"
                  value={o.realizedBenefit}
                  onChange={(e) =>
                    store.updateRealizedBenefit(o.id, Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs tabular-nums"
                />
                {o.evidenceNote && (
                  <p className="text-foreground pt-1 whitespace-pre-wrap">
                    <span className="text-muted-foreground">Bukti Dampak: </span>
                    {o.evidenceNote}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteOutcome(o.id);
                  setSelOutId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Outcome
              </button>
            </div>
          )}
          isCreating={creatingOut}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ocInit.trim() || !ocStmt.trim()) return;
                const planned = Math.max(1, Number(ocPlan) || 100);
                const realized = Math.max(0, Number(ocReal) || 0);
                const status: OutcomeStatus =
                  realized >= planned
                    ? "Terealisasi Penuh"
                    : realized > 0
                      ? "Sebagian Terealisasi"
                      : "Direncanakan";
                const item: OutcomeBenefitRecord = {
                  id: uid("outc"),
                  initiativeName: ocInit.trim(),
                  outcomeStatement: ocStmt.trim(),
                  unitLabel: ocUnit.trim() || "poin",
                  plannedBenefit: planned,
                  realizedBenefit: realized,
                  owner: ocOwner.trim() || "Tim",
                  status,
                  evidenceNote: ocEvid.trim(),
                };
                store.upsertOutcome(item);
                setOcInit("");
                setOcStmt("");
                setOcEvid("");
                setCreatingOut(false);
                setSelOutId(item.id);
                setNotice("Outcome strategis berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Outcome Strategis</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Inisiatif</label>
                <input
                  type="text"
                  value={ocInit}
                  onChange={(e) => setOcInit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Pernyataan Dampak / Outcome
                </label>
                <input
                  type="text"
                  value={ocStmt}
                  onChange={(e) => setOcStmt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Target</label>
                  <input
                    type="number"
                    min={1}
                    value={ocPlan}
                    onChange={(e) => setOcPlan(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Terealisasi</label>
                  <input
                    type="number"
                    min={0}
                    value={ocReal}
                    onChange={(e) => setOcReal(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Satuan</label>
                  <input
                    type="text"
                    value={ocUnit}
                    onChange={(e) => setOcUnit(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemilik</label>
                <input
                  type="text"
                  value={ocOwner}
                  onChange={(e) => setOcOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Bukti / Catatan</label>
                <textarea
                  rows={2}
                  value={ocEvid}
                  onChange={(e) => setOcEvid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Outcome
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingOut(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: BENEFITS REALIZATION ANALYSIS */}
      {activeTab === "benefits-realization-analysis" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Inisiatif Terukur",
                value: `${store.outcomes.length}`,
                sublabel: "Dalam pelacakan manfaat",
              },
              {
                label: "Total Target Manfaat",
                value: `${benefitStats.plannedSum}`,
                sublabel: "Akumulasi target",
              },
              {
                label: "Manfaat Terealisasi",
                value: `${benefitStats.realizedSum}`,
                sublabel: `${benefitStats.realizationPct}% realisasi`,
                tone: benefitStats.realizationPct >= 75 ? "positive" : "default",
              },
              {
                label: "Terealisasi Penuh",
                value: `${benefitStats.fullCount}`,
                sublabel: "Mencapai 100% target",
                tone: benefitStats.fullCount > 0 ? "positive" : "default",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Realisasi Manfaat per Inisiatif (%)"
                bars={benefitStats.bars}
                emptyLabel="Tambahkan data di Outcome Tracker untuk menganalisis realisasi manfaat."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Tingkat Realisasi Manfaat Total"
                pct={benefitStats.realizationPct}
                centerLabel="Realisasi"
                legend={[
                  { label: "Total Target", value: `${benefitStats.plannedSum}` },
                  { label: "Total Terealisasi", value: `${benefitStats.realizedSum}` },
                  { label: "Tuntas 100%", value: `${benefitStats.fullCount}` },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkProductivityOutcomeApp;
