import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkDeliveryProductionTab =
  | "delivery-acceptance-checklist"
  | "delivery-approval-workflow"
  | "production-schedule"
  | "production-output-analytics";

interface AcceptanceCheckItem {
  id: string;
  deliverableName: string;
  criterion: string;
  reviewer: string;
  passed: boolean;
}

type DeliveryStage =
  | "Draf Serah Terima"
  | "Verifikasi QA"
  | "Persetujuan Klien"
  | "Diterima Resmi";

interface DeliveryApprovalItem {
  id: string;
  deliverableTitle: string;
  clientOrStakeholder: string;
  dueDate: string;
  stage: DeliveryStage;
  notes: string;
}

interface ProductionSlotItem {
  id: string;
  date: string;
  timeSlot: string;
  batchTitle: string;
  lineOrChannel: string;
  pic: string;
  plannedUnits: number;
  done: boolean;
}

interface ProductionOutputLog {
  id: string;
  date: string;
  lineOrChannel: string;
  targetUnits: number;
  actualUnits: number;
  defectUnits: number;
  notes: string;
}

interface WorkDeliveryProductionState {
  checklist: AcceptanceCheckItem[];
  approvals: DeliveryApprovalItem[];
  scheduleSlots: ProductionSlotItem[];
  outputLogs: ProductionOutputLog[];

  addCheckItem: (item: AcceptanceCheckItem) => void;
  toggleCheckItem: (id: string) => void;
  deleteCheckItem: (id: string) => void;

  addApproval: (item: DeliveryApprovalItem) => void;
  advanceApproval: (id: string, stage: DeliveryStage) => void;
  deleteApproval: (id: string) => void;

  addScheduleSlot: (item: ProductionSlotItem) => void;
  toggleScheduleSlot: (id: string) => void;
  deleteScheduleSlot: (id: string) => void;

  addOutputLog: (item: ProductionOutputLog) => void;
  deleteOutputLog: (id: string) => void;
}

const useWorkDeliveryProductionStore = create<WorkDeliveryProductionState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      checklist: [],
      approvals: [],
      scheduleSlots: [],
      outputLogs: [],

      addCheckItem: (item) => set((s) => ({ checklist: [item, ...s.checklist] })),
      toggleCheckItem: (id) =>
        set((s) => ({
          checklist: s.checklist.map((c) =>
            c.id === id ? { ...c, passed: !c.passed } : c
          ),
        })),
      deleteCheckItem: (id) =>
        set((s) => ({ checklist: s.checklist.filter((c) => c.id !== id) })),

      addApproval: (item) => set((s) => ({ approvals: [item, ...s.approvals] })),
      advanceApproval: (id, stage) =>
        set((s) => ({
          approvals: s.approvals.map((a) => (a.id === id ? { ...a, stage } : a)),
        })),
      deleteApproval: (id) =>
        set((s) => ({ approvals: s.approvals.filter((a) => a.id !== id) })),

      addScheduleSlot: (item) =>
        set((s) => ({ scheduleSlots: [item, ...s.scheduleSlots] })),
      toggleScheduleSlot: (id) =>
        set((s) => ({
          scheduleSlots: s.scheduleSlots.map((sl) =>
            sl.id === id ? { ...sl, done: !sl.done } : sl
          ),
        })),
      deleteScheduleSlot: (id) =>
        set((s) => ({
          scheduleSlots: s.scheduleSlots.filter((sl) => sl.id !== id),
        })),

      addOutputLog: (item) => set((s) => ({ outputLogs: [item, ...s.outputLogs] })),
      deleteOutputLog: (id) =>
        set((s) => ({ outputLogs: s.outputLogs.filter((l) => l.id !== id) })),
    }),
    {
      name: "work_prod_delivery_production_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const DELIVERY_STAGES: DeliveryStage[] = [
  "Draf Serah Terima",
  "Verifikasi QA",
  "Persetujuan Klien",
  "Diterima Resmi",
];

const TAB_META: Record<
  WorkDeliveryProductionTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "delivery-acceptance-checklist": {
    title: "Delivery Acceptance Checklist",
    subtitle:
      "Verifikasi kriteria kelayakan serah terima deliverable sebelum dikirim ke pemangku kepentingan atau klien.",
    templateCode: "T03 Verification Checklist",
  },
  "delivery-approval-workflow": {
    title: "Delivery Approval Workflow",
    subtitle:
      "Pantau alur persetujuan rilis hasil kerja dari draf awal, verifikasi QA, hingga tanda terima resmi.",
    templateCode: "T04 4-Stage Approval Board",
  },
  "production-schedule": {
    title: "Production Schedule",
    subtitle:
      "Jadwalkan batch produksi, rilis konten, atau sesi operasional berdasarkan tanggal dan slot jam kerja.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "production-output-analytics": {
    title: "Production Output Analytics",
    subtitle:
      "Evaluasi perbandingan target versus keluaran aktual serta tingkat cacat dari catatan produksi nyata Anda.",
    templateCode: "T01 Dashboard & Analytics",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkDeliveryProductionAppProps {
  activeTab: WorkDeliveryProductionTab;
  onChangeTab: (tab: WorkDeliveryProductionTab) => void;
  onBackToHub: () => void;
}

export function WorkDeliveryProductionApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkDeliveryProductionAppProps) {
  const store = useWorkDeliveryProductionStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: Checklist
  const [ckDeliv, setCkDeliv] = useState("");
  const [ckCrit, setCkCrit] = useState("");
  const [ckRev, setCkRev] = useState("");

  // Tab 2: Approval
  const [apTitle, setApTitle] = useState("");
  const [apClient, setApClient] = useState("");
  const [apDue, setApDue] = useState(todayIso());
  const [apNotes, setApNotes] = useState("");

  // Tab 3: Schedule
  const [scDate, setScDate] = useState(todayIso());
  const [selSlotId, setSelSlotId] = useState<string | null>(null);
  const [scTime, setScTime] = useState("09:00");
  const [scBatch, setScBatch] = useState("");
  const [scLine, setScLine] = useState("");
  const [scPic, setScPic] = useState("");
  const [scUnits, setScUnits] = useState("10");

  // Tab 4: Output Log
  const [outDate, setOutDate] = useState(todayIso());
  const [outLine, setOutLine] = useState("");
  const [outTarget, setOutTarget] = useState("100");
  const [outActual, setOutActual] = useState("95");
  const [outDefect, setOutDefect] = useState("0");
  const [outNotes, setOutNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "delivery-acceptance-checklist",
        label: `Checklist (${store.checklist.length})`,
        active: activeTab === "delivery-acceptance-checklist",
        onSelect: () => onChangeTab("delivery-acceptance-checklist"),
      },
      {
        id: "delivery-approval-workflow",
        label: `Approval (${store.approvals.length})`,
        active: activeTab === "delivery-approval-workflow",
        onSelect: () => onChangeTab("delivery-approval-workflow"),
      },
      {
        id: "production-schedule",
        label: `Schedule (${store.scheduleSlots.length})`,
        active: activeTab === "production-schedule",
        onSelect: () => onChangeTab("production-schedule"),
      },
      {
        id: "production-output-analytics",
        label: `Output (${store.outputLogs.length})`,
        active: activeTab === "production-output-analytics",
        onSelect: () => onChangeTab("production-output-analytics"),
      },
    ],
    [
      activeTab,
      store.checklist.length,
      store.approvals.length,
      store.scheduleSlots.length,
      store.outputLogs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "delivery-acceptance-checklist", label: "Acceptance", count: store.checklist.length },
      { id: "delivery-approval-workflow", label: "Approval", count: store.approvals.length },
      { id: "production-schedule", label: "Schedule", count: store.scheduleSlots.length },
      { id: "production-output-analytics", label: "Output", count: store.outputLogs.length },
    ],
    [
      store.checklist.length,
      store.approvals.length,
      store.scheduleSlots.length,
      store.outputLogs.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      checklist: store.checklist,
      approvals: store.approvals,
      scheduleSlots: store.scheduleSlots,
      outputLogs: store.outputLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-delivery-production-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const checklistPct = useMemo(() => {
    if (store.checklist.length === 0) return 0;
    const passed = store.checklist.filter((c) => c.passed).length;
    return Math.round((passed / store.checklist.length) * 100);
  }, [store.checklist]);

  const outputStats = useMemo(() => {
    const targetSum = store.outputLogs.reduce((s, l) => s + l.targetUnits, 0);
    const actualSum = store.outputLogs.reduce((s, l) => s + l.actualUnits, 0);
    const defectSum = store.outputLogs.reduce((s, l) => s + l.defectUnits, 0);
    const attainmentPct =
      targetSum > 0 ? Math.min(100, Math.round((actualSum / targetSum) * 100)) : 0;
    const qualityPct =
      actualSum > 0
        ? Math.max(0, Math.round(((actualSum - defectSum) / actualSum) * 100))
        : 0;

    const byLine = new Map<string, number>();
    for (const l of store.outputLogs) {
      byLine.set(l.lineOrChannel, (byLine.get(l.lineOrChannel) ?? 0) + l.actualUnits);
    }
    const bars = Array.from(byLine.entries())
      .slice(0, 6)
      .map(([label, value]) => ({
        label: label.length > 12 ? `${label.slice(0, 10)}…` : label,
        value,
      }));
    return { targetSum, actualSum, defectSum, attainmentPct, qualityPct, bars };
  }, [store.outputLogs]);

  const selectedSlot =
    store.scheduleSlots.find((s) => s.id === selSlotId) ?? null;

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkDeliveryProductionTab)}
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
            title="Ekspor JSON Delivery & Production"
            aria-label="Ekspor JSON Delivery & Production"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Execution"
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

      {/* TAB 1: DELIVERY ACCEPTANCE CHECKLIST */}
      {activeTab === "delivery-acceptance-checklist" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <T01SvgDonutChart
              title="Kesiapan Serah Terima (Acceptance Readiness)"
              pct={checklistPct}
              centerLabel="Lulus"
              legend={[
                {
                  label: "Kriteria Lulus",
                  value: `${store.checklist.filter((c) => c.passed).length}`,
                },
                {
                  label: "Belum Lulus",
                  value: `${store.checklist.filter((c) => !c.passed).length}`,
                },
                { label: "Total Item", value: `${store.checklist.length}` },
              ]}
            />
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Periksa Penerimaan ({store.checklist.length})
                </h2>
              </div>
              {store.checklist.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada item daftar periksa serah terima.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.checklist.map((c) => (
                    <div
                      key={c.id}
                      className="px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => store.toggleCheckItem(c.id)}
                        className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                      >
                        {c.passed ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              c.passed ? "line-through text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {c.criterion}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Deliverable {c.deliverableName} · Pemeriksa {c.reviewer}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteCheckItem(c.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus kriteria"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ckCrit.trim()) return;
                store.addCheckItem({
                  id: uid("ck"),
                  deliverableName: ckDeliv.trim() || "Deliverable Utama",
                  criterion: ckCrit.trim(),
                  reviewer: ckRev.trim() || "QA / Lead",
                  passed: false,
                });
                setCkCrit("");
                setNotice("Kriteria penerimaan ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Kriteria Penerimaan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Deliverable</label>
                <input
                  type="text"
                  value={ckDeliv}
                  onChange={(e) => setCkDeliv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Kriteria Kelayakan
                </label>
                <input
                  type="text"
                  value={ckCrit}
                  onChange={(e) => setCkCrit(e.target.value)}
                  placeholder="Contoh: Dokumen panduan lengkap dan diuji"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemeriksa</label>
                <input
                  type="text"
                  value={ckRev}
                  onChange={(e) => setCkRev(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambah ke Daftar Periksa
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 2: DELIVERY APPROVAL WORKFLOW */}
      {activeTab === "delivery-approval-workflow" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DELIVERY_STAGES.map((stage, idx) => {
              const list = store.approvals.filter((a) => a.stage === stage);
              const nextStage = DELIVERY_STAGES[idx + 1];
              return (
                <section
                  key={stage}
                  className="rounded-2xl border border-border bg-card p-3.5 space-y-3 min-h-[250px]"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-bold text-foreground">{stage}</h2>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {list.length}
                    </span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-8 text-center">
                      Belum ada item
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">
                                {a.deliverableTitle}
                              </p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {a.clientOrStakeholder} · Target {a.dueDate}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteApproval(a.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus approval"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => store.advanceApproval(a.id, nextStage)}
                              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-border text-[11px] font-medium hover:bg-muted cursor-pointer"
                            >
                              Lanjut: {nextStage}
                              <ArrowRight className="size-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <aside className="xl:col-span-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!apTitle.trim()) return;
                store.addApproval({
                  id: uid("apr"),
                  deliverableTitle: apTitle.trim(),
                  clientOrStakeholder: apClient.trim() || "Stakeholder",
                  dueDate: apDue,
                  stage: "Draf Serah Terima",
                  notes: apNotes.trim(),
                });
                setApTitle("");
                setApClient("");
                setApNotes("");
                setNotice("Deliverable diajukan ke alur persetujuan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Ajukan Persetujuan Rilis</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Deliverable</label>
                <input
                  type="text"
                  value={apTitle}
                  onChange={(e) => setApTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Penerima / Klien</label>
                <input
                  type="text"
                  value={apClient}
                  onChange={(e) => setApClient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Target Serah Terima</label>
                <input
                  type="date"
                  value={apDue}
                  onChange={(e) => setApDue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                <textarea
                  rows={2}
                  value={apNotes}
                  onChange={(e) => setApNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Ajukan Deliverable
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 3: PRODUCTION SCHEDULE (T05) */}
      {activeTab === "production-schedule" && (
        <T05CalendarGrid
          selectedDate={scDate}
          onChangeDate={setScDate}
          events={store.scheduleSlots.map((sl) => ({
            id: sl.id,
            date: sl.date,
            startHour: parseStartHour(sl.timeSlot),
            timeLabel: sl.timeSlot,
            title: sl.batchTitle,
            meta: `${sl.lineOrChannel} · ${sl.plannedUnits} unit · PIC ${sl.pic}`,
            done: sl.done,
          }))}
          selectedEventId={selSlotId}
          onSelectEvent={setSelSlotId}
          onSlotClick={(hour) => {
            setSelSlotId(null);
            setScTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <div className="space-y-4">
              {selectedSlot && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {selectedSlot.date} · {selectedSlot.timeSlot} · {selectedSlot.lineOrChannel}
                    </p>
                    <h3 className="text-base font-bold text-foreground mt-0.5">
                      {selectedSlot.batchTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Target {selectedSlot.plannedUnits} unit · PIC {selectedSlot.pic}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleScheduleSlot(selectedSlot.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      {selectedSlot.done ? "Tandai Belum Selesai" : "Tandai Selesai"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteScheduleSlot(selectedSlot.id);
                        setSelSlotId(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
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
                  if (!scBatch.trim()) return;
                  const item: ProductionSlotItem = {
                    id: uid("prd"),
                    date: scDate,
                    timeSlot: scTime || "09:00",
                    batchTitle: scBatch.trim(),
                    lineOrChannel: scLine.trim() || "Lini Utama",
                    pic: scPic.trim() || "Operator",
                    plannedUnits: Math.max(1, Number(scUnits) || 1),
                    done: false,
                  };
                  store.addScheduleSlot(item);
                  setScBatch("");
                  setSelSlotId(item.id);
                  setNotice("Jadwal produksi ditambahkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">Jadwalkan Batch Produksi</h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Nama Batch / Sesi</label>
                  <input
                    type="text"
                    value={scBatch}
                    onChange={(e) => setScBatch(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Lini / Kanal</label>
                    <input
                      type="text"
                      value={scLine}
                      onChange={(e) => setScLine(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Jam Mulai</label>
                    <input
                      type="time"
                      value={scTime}
                      onChange={(e) => setScTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">PIC</label>
                    <input
                      type="text"
                      value={scPic}
                      onChange={(e) => setScPic(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Target Unit</label>
                    <input
                      type="number"
                      min={1}
                      value={scUnits}
                      onChange={(e) => setScUnits(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal
                </button>
              </form>
            </div>
          }
        />
      )}

      {/* TAB 4: PRODUCTION OUTPUT ANALYTICS (T01) */}
      {activeTab === "production-output-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Target",
                value: `${outputStats.targetSum}`,
                sublabel: "Unit direncanakan",
              },
              {
                label: "Keluaran Aktual",
                value: `${outputStats.actualSum}`,
                sublabel: `${outputStats.attainmentPct}% dari target`,
                tone: outputStats.attainmentPct >= 90 ? "positive" : "default",
              },
              {
                label: "Rasio Lolos Mutu",
                value: `${outputStats.qualityPct}%`,
                sublabel: `${outputStats.defectSum} unit cacat`,
                tone: outputStats.defectSum > 0 ? "warning" : "default",
              },
              {
                label: "Batch Tercatat",
                value: `${store.outputLogs.length}`,
                sublabel: "Laporan produksi",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Output Aktual per Lini"
                  bars={outputStats.bars}
                  emptyLabel="Catat laporan hasil produksi di panel kanan."
                />
                <T01SvgDonutChart
                  title="Pencapaian Target Produksi"
                  pct={outputStats.attainmentPct}
                  centerLabel="Tercapai"
                  legend={[
                    { label: "Target", value: `${outputStats.targetSum}` },
                    { label: "Aktual", value: `${outputStats.actualSum}` },
                    { label: "Cacat / Rework", value: `${outputStats.defectSum}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Log Keluaran Produksi ({store.outputLogs.length})
                  </h2>
                </div>
                {store.outputLogs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada log keluaran produksi.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.outputLogs.map((l) => (
                      <div
                        key={l.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {l.lineOrChannel} · {l.date}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Aktual {l.actualUnits} / Target {l.targetUnits} · Cacat {l.defectUnits}
                            {l.notes ? ` · ${l.notes}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteOutputLog(l.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus log"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!outLine.trim()) return;
                  store.addOutputLog({
                    id: uid("out"),
                    date: outDate,
                    lineOrChannel: outLine.trim(),
                    targetUnits: Math.max(1, Number(outTarget) || 1),
                    actualUnits: Math.max(0, Number(outActual) || 0),
                    defectUnits: Math.max(0, Number(outDefect) || 0),
                    notes: outNotes.trim(),
                  });
                  setOutLine("");
                  setOutNotes("");
                  setNotice("Laporan keluaran produksi dicatat.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">Catat Keluaran Produksi</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Tanggal</label>
                    <input
                      type="date"
                      value={outDate}
                      onChange={(e) => setOutDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Lini / Unit</label>
                    <input
                      type="text"
                      value={outLine}
                      onChange={(e) => setOutLine(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Target</label>
                    <input
                      type="number"
                      min={1}
                      value={outTarget}
                      onChange={(e) => setOutTarget(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Aktual</label>
                    <input
                      type="number"
                      min={0}
                      value={outActual}
                      onChange={(e) => setOutActual(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Cacat</label>
                    <input
                      type="number"
                      min={0}
                      value={outDefect}
                      onChange={(e) => setOutDefect(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                  <input
                    type="text"
                    value={outNotes}
                    onChange={(e) => setOutNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Log Output
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkDeliveryProductionApp;
