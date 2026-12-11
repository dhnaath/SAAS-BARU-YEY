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
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkTasksWorkflowTab =
  | "task-queue-dashboard"
  | "task-prioritization-matrix"
  | "task-reminder-automation"
  | "workflow-designer"
  | "process-mapping-tool"
  | "workflow-template";

type TaskQueueStatus = "Antrean" | "Dikerjakan" | "Menunggu" | "Selesai";
type TaskQuadrant = "Kerjakan Segera" | "Jadwalkan" | "Delegasikan" | "Tunda";

interface QueueTaskItem {
  id: string;
  title: string;
  assignee: string;
  dueDate: string;
  status: TaskQueueStatus;
  quadrant: TaskQuadrant;
  notes: string;
}

interface ReminderRuleItem {
  id: string;
  ruleName: string;
  triggerBefore: "1 Jam Sebelum" | "1 Hari Sebelum" | "3 Hari Sebelum" | "Saat Melewati Tenggat";
  channel: "Notifikasi Aplikasi" | "Email Ringkasan" | "Pesan Tim";
  scope: "Semua Tugas" | "Prioritas Tinggi" | "Tugas Terlambat";
  enabled: boolean;
}

interface WorkflowStepNode {
  id: string;
  workflowName: string;
  stepOrder: number;
  stepTitle: string;
  roleOwner: string;
  slaHours: number;
}

interface ProcessMapStage {
  id: string;
  processName: string;
  laneRole: string;
  inputArtifact: string;
  outputArtifact: string;
  cycleMinutes: number;
}

interface SavedWorkflowTemplate {
  id: string;
  name: string;
  category: string;
  stepsText: string;
  updatedAt: string;
}

interface WorkTasksWorkflowState {
  tasks: QueueTaskItem[];
  reminderRules: ReminderRuleItem[];
  workflowSteps: WorkflowStepNode[];
  processStages: ProcessMapStage[];
  savedTemplates: SavedWorkflowTemplate[];

  addTask: (item: QueueTaskItem) => void;
  updateTaskStatus: (id: string, status: TaskQueueStatus) => void;
  updateTaskQuadrant: (id: string, quadrant: TaskQuadrant) => void;
  deleteTask: (id: string) => void;

  addReminderRule: (item: ReminderRuleItem) => void;
  toggleReminderRule: (id: string) => void;
  deleteReminderRule: (id: string) => void;

  addWorkflowStep: (item: WorkflowStepNode) => void;
  deleteWorkflowStep: (id: string) => void;

  addProcessStage: (item: ProcessMapStage) => void;
  deleteProcessStage: (id: string) => void;

  upsertSavedTemplate: (item: SavedWorkflowTemplate) => void;
  deleteSavedTemplate: (id: string) => void;
}

const useWorkTasksWorkflowStore = create<WorkTasksWorkflowState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      tasks: [],
      reminderRules: [],
      workflowSteps: [],
      processStages: [],
      savedTemplates: [],

      addTask: (item) => set((s) => ({ tasks: [item, ...s.tasks] })),
      updateTaskStatus: (id, status) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
        })),
      updateTaskQuadrant: (id, quadrant) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, quadrant } : t)),
        })),
      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      addReminderRule: (item) =>
        set((s) => ({ reminderRules: [item, ...s.reminderRules] })),
      toggleReminderRule: (id) =>
        set((s) => ({
          reminderRules: s.reminderRules.map((r) =>
            r.id === id ? { ...r, enabled: !r.enabled } : r
          ),
        })),
      deleteReminderRule: (id) =>
        set((s) => ({
          reminderRules: s.reminderRules.filter((r) => r.id !== id),
        })),

      addWorkflowStep: (item) =>
        set((s) => ({ workflowSteps: [...s.workflowSteps, item] })),
      deleteWorkflowStep: (id) =>
        set((s) => ({
          workflowSteps: s.workflowSteps.filter((w) => w.id !== id),
        })),

      addProcessStage: (item) =>
        set((s) => ({ processStages: [...s.processStages, item] })),
      deleteProcessStage: (id) =>
        set((s) => ({
          processStages: s.processStages.filter((p) => p.id !== id),
        })),

      upsertSavedTemplate: (item) =>
        set((s) => ({
          savedTemplates: s.savedTemplates.some((t) => t.id === item.id)
            ? s.savedTemplates.map((t) => (t.id === item.id ? item : t))
            : [item, ...s.savedTemplates],
        })),
      deleteSavedTemplate: (id) =>
        set((s) => ({
          savedTemplates: s.savedTemplates.filter((t) => t.id !== id),
        })),
    }),
    {
      name: "work_prod_tasks_workflow_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const QUADRANTS: TaskQuadrant[] = [
  "Kerjakan Segera",
  "Jadwalkan",
  "Delegasikan",
  "Tunda",
];

// Public workflow blueprint catalog (applied ONLY on explicit click)
const PUBLIC_WORKFLOW_TEMPLATES: Array<{
  key: string;
  label: string;
  category: string;
  stepsText: string;
}> = [
  {
    key: "release-cycle",
    label: "Siklus Rilis Produk / Fitur",
    category: "Pengembangan",
    stepsText: [
      "1. Finalisasi Spesifikasi & Kriteria Penerimaan (Product Lead)",
      "2. Implementasi & Tinjauan Kode (Engineering)",
      "3. Pengujian QA & Validasi Staging (QA)",
      "4. Persetujuan Rilis & Catatan Perubahan (Release Manager)",
      "5. Pemantauan Pasca-Rilis 48 Jam (Ops)",
    ].join("\n"),
  },
  {
    key: "onboarding-tim",
    label: "Onboarding Anggota Tim Baru",
    category: "Operasional Tim",
    stepsText: [
      "1. Penyiapan Akses Akun & Perangkat Kerja (IT / Admin)",
      "2. Pengenalan Budaya Kerja & Struktur Tim (Manager)",
      "3. Penugasan Buddy & Materi Orientasi Pekan 1 (Lead)",
      "4. Evaluasi Check-in Hari ke-30 (Manager & Anggota)",
    ].join("\n"),
  },
  {
    key: "vendor-procurement",
    label: "Pengadaan & Verifikasi Vendor",
    category: "Administrasi",
    stepsText: [
      "1. Permintaan Kebutuhan & Estimasi Anggaran (Pemohon)",
      "2. Pembandingan Minimal 2 Penawaran Vendor (Procurement)",
      "3. Persetujuan Biaya & Penandatanganan PO (Finance)",
      "4. Verifikasi Serah Terima & Pembayaran (Ops & Finance)",
    ].join("\n"),
  },
];

const TAB_META: Record<
  WorkTasksWorkflowTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "task-queue-dashboard": {
    title: "Task Queue Dashboard",
    subtitle:
      "Pantau antrean tugas aktif, beban pengerjaan, dan tingkat penyelesaian secara real-time dari data kerja Anda.",
    templateCode: "T01 Dashboard & Queue",
  },
  "task-prioritization-matrix": {
    title: "Task Prioritization Matrix",
    subtitle:
      "Atur ulang prioritas tugas ke dalam 4 kuadran urgensi dan kepentingan agar fokus harian tetap tajam.",
    templateCode: "T04 4-Quadrant Matrix",
  },
  "task-reminder-automation": {
    title: "Task Reminder Automation",
    subtitle:
      "Konfigurasikan aturan pengingat otomatis sebelum dan saat tenggat tugas untuk mencegah keterlambatan.",
    templateCode: "T29 Automation Configuration",
  },
  "workflow-designer": {
    title: "Workflow Designer",
    subtitle:
      "Rancang rangkaian tahapan alur kerja lengkap dengan penanggung jawab peran dan target SLA per langkah.",
    templateCode: "T04 Step Chain Designer",
  },
  "process-mapping-tool": {
    title: "Process Mapping Tool",
    subtitle:
      "Petakan aliran proses lintas peran beserta artefak masukan, keluaran, dan estimasi waktu siklus.",
    templateCode: "T01 Process Flow & Swimlane",
  },
  "workflow-template": {
    title: "Workflow Template",
    subtitle:
      "Simpan pustaka templat alur kerja baku tim Anda atau mulai dari katalog templat publik yang tersedia.",
    templateCode: "T02 Template Library",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkTasksWorkflowAppProps {
  activeTab: WorkTasksWorkflowTab;
  onChangeTab: (tab: WorkTasksWorkflowTab) => void;
  onBackToHub: () => void;
}

export function WorkTasksWorkflowApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkTasksWorkflowAppProps) {
  const store = useWorkTasksWorkflowStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Task form
  const [tTitle, setTTitle] = useState("");
  const [tAssignee, setTAssignee] = useState("");
  const [tDue, setTDue] = useState(todayIso());
  const [tQuad, setTQuad] = useState<TaskQuadrant>("Kerjakan Segera");
  const [tNotes, setTNotes] = useState("");

  // Reminder config
  const [configSection, setConfigSection] = useState("rules");
  const [rName, setRName] = useState("");
  const [rTrigger, setRTrigger] =
    useState<ReminderRuleItem["triggerBefore"]>("1 Hari Sebelum");
  const [rChannel, setRChannel] =
    useState<ReminderRuleItem["channel"]>("Notifikasi Aplikasi");
  const [rScope, setRScope] =
    useState<ReminderRuleItem["scope"]>("Semua Tugas");

  // Workflow designer
  const [wfName, setWfName] = useState("");
  const [wfStepTitle, setWfStepTitle] = useState("");
  const [wfOwner, setWfOwner] = useState("");
  const [wfSla, setWfSla] = useState("24");

  // Process mapping
  const [pmName, setPmName] = useState("");
  const [pmLane, setPmLane] = useState("");
  const [pmIn, setPmIn] = useState("");
  const [pmOut, setPmOut] = useState("");
  const [pmMins, setPmMins] = useState("30");

  // Workflow template
  const [selTplId, setSelTplId] = useState<string | null>(null);
  const [tplName, setTplName] = useState("");
  const [tplCat, setTplCat] = useState("");
  const [tplSteps, setTplSteps] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "task-queue-dashboard",
        label: `Task Queue (${store.tasks.length})`,
        active: activeTab === "task-queue-dashboard",
        onSelect: () => onChangeTab("task-queue-dashboard"),
      },
      {
        id: "task-prioritization-matrix",
        label: "Priority Matrix",
        active: activeTab === "task-prioritization-matrix",
        onSelect: () => onChangeTab("task-prioritization-matrix"),
      },
      {
        id: "task-reminder-automation",
        label: `Reminders (${store.reminderRules.length})`,
        active: activeTab === "task-reminder-automation",
        onSelect: () => onChangeTab("task-reminder-automation"),
      },
      {
        id: "workflow-designer",
        label: `Designer (${store.workflowSteps.length})`,
        active: activeTab === "workflow-designer",
        onSelect: () => onChangeTab("workflow-designer"),
      },
      {
        id: "process-mapping-tool",
        label: `Process Map (${store.processStages.length})`,
        active: activeTab === "process-mapping-tool",
        onSelect: () => onChangeTab("process-mapping-tool"),
      },
      {
        id: "workflow-template",
        label: `Templates (${store.savedTemplates.length})`,
        active: activeTab === "workflow-template",
        onSelect: () => onChangeTab("workflow-template"),
      },
    ],
    [
      activeTab,
      store.tasks.length,
      store.reminderRules.length,
      store.workflowSteps.length,
      store.processStages.length,
      store.savedTemplates.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "task-queue-dashboard", label: "Task Queue", count: store.tasks.length },
      { id: "task-prioritization-matrix", label: "Priority Matrix" },
      { id: "task-reminder-automation", label: "Reminders", count: store.reminderRules.length },
      { id: "workflow-designer", label: "Designer", count: store.workflowSteps.length },
      { id: "process-mapping-tool", label: "Process Map", count: store.processStages.length },
      { id: "workflow-template", label: "Templates", count: store.savedTemplates.length },
    ],
    [
      store.tasks.length,
      store.reminderRules.length,
      store.workflowSteps.length,
      store.processStages.length,
      store.savedTemplates.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      tasks: store.tasks,
      reminderRules: store.reminderRules,
      workflowSteps: store.workflowSteps,
      processStages: store.processStages,
      savedTemplates: store.savedTemplates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-tasks-workflow-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const taskStats = useMemo(() => {
    const total = store.tasks.length;
    const active = store.tasks.filter((t) => t.status === "Dikerjakan").length;
    const queued = store.tasks.filter((t) => t.status === "Antrean").length;
    const done = store.tasks.filter((t) => t.status === "Selesai").length;
    const donePct = total > 0 ? Math.round((done / total) * 100) : 0;
    const statuses: TaskQueueStatus[] = ["Antrean", "Dikerjakan", "Menunggu", "Selesai"];
    const bars = statuses.map((st) => ({
      label: st,
      value: store.tasks.filter((t) => t.status === st).length,
    }));
    return { total, active, queued, done, donePct, bars };
  }, [store.tasks]);

  const totalCycleMins = useMemo(
    () => store.processStages.reduce((s, p) => s + p.cycleMinutes, 0),
    [store.processStages]
  );

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkTasksWorkflowTab)}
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
            title="Ekspor JSON Tasks & Workflow"
            aria-label="Ekspor JSON Tasks & Workflow"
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

      {/* TAB 1: TASK QUEUE DASHBOARD */}
      {activeTab === "task-queue-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Antrean", value: `${taskStats.total}`, sublabel: "Seluruh tugas" },
              { label: "Sedang Dikerjakan", value: `${taskStats.active}`, sublabel: "Fokus aktif" },
              { label: "Menunggu Giliran", value: `${taskStats.queued}`, sublabel: "Dalam antrean" },
              {
                label: "Selesai",
                value: `${taskStats.done}`,
                sublabel: `${taskStats.donePct}% tuntas`,
                tone: taskStats.done > 0 ? "positive" : "default",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Status Antrean Tugas"
                  bars={taskStats.bars}
                  emptyLabel="Tambahkan tugas pada formulir di panel kanan."
                />
                <T01SvgDonutChart
                  title="Rasio Penyelesaian"
                  pct={taskStats.donePct}
                  centerLabel="Selesai"
                  legend={[
                    { label: "Dikerjakan", value: `${taskStats.active}` },
                    { label: "Antrean", value: `${taskStats.queued}` },
                    { label: "Selesai", value: `${taskStats.done}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Antrean Tugas Aktif ({store.tasks.length})
                  </h2>
                </div>
                {store.tasks.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada tugas di antrean.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.tasks.map((t) => (
                      <div
                        key={t.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              t.status === "Selesai"
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {t.assignee} · {t.quadrant} · Tenggat {t.dueDate}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={t.status}
                            onChange={(e) =>
                              store.updateTaskStatus(
                                t.id,
                                e.target.value as TaskQueueStatus
                              )
                            }
                            className="px-2 py-1 rounded-lg border border-border bg-background text-[11px]"
                          >
                            <option value="Antrean">Antrean</option>
                            <option value="Dikerjakan">Dikerjakan</option>
                            <option value="Menunggu">Menunggu</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => store.deleteTask(t.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus tugas"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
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
                  if (!tTitle.trim()) return;
                  store.addTask({
                    id: uid("tsk"),
                    title: tTitle.trim(),
                    assignee: tAssignee.trim() || "Saya",
                    dueDate: tDue,
                    status: "Antrean",
                    quadrant: tQuad,
                    notes: tNotes.trim(),
                  });
                  setTTitle("");
                  setTNotes("");
                  setNotice("Tugas berhasil ditambahkan ke antrean.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">Tambah Tugas ke Antrean</h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Judul Tugas</label>
                  <input
                    type="text"
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Pelaksana</label>
                    <input
                      type="text"
                      value={tAssignee}
                      onChange={(e) => setTAssignee(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Tenggat</label>
                    <input
                      type="date"
                      value={tDue}
                      onChange={(e) => setTDue(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kuadran Prioritas</label>
                  <select
                    value={tQuad}
                    onChange={(e) => setTQuad(e.target.value as TaskQuadrant)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {QUADRANTS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                  <textarea
                    rows={2}
                    value={tNotes}
                    onChange={(e) => setTNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Masukkan ke Antrean
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: TASK PRIORITIZATION MATRIX */}
      {activeTab === "task-prioritization-matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUADRANTS.map((q) => {
            const list = store.tasks.filter((t) => t.quadrant === q);
            return (
              <section
                key={q}
                className="rounded-2xl border border-border bg-card p-5 space-y-3 min-h-[210px]"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h2 className="text-sm font-bold text-foreground">{q}</h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    Belum ada tugas pada kuadran ini. Tambahkan melalui tab Task Queue.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {list.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground">{t.title}</p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              {t.assignee} · Tenggat {t.dueDate} · {t.status}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              store.updateTaskStatus(
                                t.id,
                                t.status === "Selesai" ? "Antrean" : "Selesai"
                              )
                            }
                            className="p-1 text-muted-foreground hover:text-emerald-600 cursor-pointer"
                            aria-label="Tandai selesai"
                          >
                            <CheckCircle2 className="size-4" />
                          </button>
                        </div>
                        <select
                          value={t.quadrant}
                          onChange={(e) =>
                            store.updateTaskQuadrant(t.id, e.target.value as TaskQuadrant)
                          }
                          className="w-full px-2 py-1 rounded-lg border border-border bg-background text-[11px]"
                        >
                          {QUADRANTS.map((opt) => (
                            <option key={opt} value={opt}>
                              Pindahkan ke: {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 3: TASK REMINDER AUTOMATION (T29) */}
      {activeTab === "task-reminder-automation" && (
        <T29ConfigShell
          sections={[
            {
              id: "rules",
              label: "Aturan Pengingat Aktif",
              desc: `${store.reminderRules.filter((r) => r.enabled).length} aturan aktif`,
            },
            {
              id: "create",
              label: "Buat Aturan Baru",
              desc: "Tambah pemicu tenggat otomatis",
            },
          ]}
          activeSectionId={configSection}
          onSelectSection={setConfigSection}
        >
          {configSection === "rules" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Aturan Otomasi Pengingat ({store.reminderRules.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setConfigSection("create")}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Tambah Aturan
                </button>
              </div>
              {store.reminderRules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada aturan pengingat otomatis. Pilih &ldquo;Buat Aturan Baru&rdquo; untuk menambahkan pemicu pengingat tenggat.
                </div>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                  {store.reminderRules.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">{r.ruleName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {r.triggerBefore} · {r.channel} · Lingkup: {r.scope}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => store.toggleReminderRule(r.id)}
                          className={`px-3 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            r.enabled
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {r.enabled ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteReminderRule(r.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus aturan"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rName.trim()) return;
                store.addReminderRule({
                  id: uid("rem"),
                  ruleName: rName.trim(),
                  triggerBefore: rTrigger,
                  channel: rChannel,
                  scope: rScope,
                  enabled: true,
                });
                setRName("");
                setConfigSection("rules");
                setNotice("Aturan pengingat tugas berhasil disimpan.");
              }}
              className="space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Buat Aturan Pengingat Baru</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Aturan</label>
                <input
                  type="text"
                  value={rName}
                  onChange={(e) => setRName(e.target.value)}
                  placeholder="Contoh: Pengingat H-1 Tugas Prioritas"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Waktu Pemicu</label>
                  <select
                    value={rTrigger}
                    onChange={(e) =>
                      setRTrigger(e.target.value as ReminderRuleItem["triggerBefore"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="1 Jam Sebelum">1 Jam Sebelum</option>
                    <option value="1 Hari Sebelum">1 Hari Sebelum</option>
                    <option value="3 Hari Sebelum">3 Hari Sebelum</option>
                    <option value="Saat Melewati Tenggat">Saat Melewati Tenggat</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kanal</label>
                  <select
                    value={rChannel}
                    onChange={(e) =>
                      setRChannel(e.target.value as ReminderRuleItem["channel"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="Notifikasi Aplikasi">Notifikasi Aplikasi</option>
                    <option value="Email Ringkasan">Email Ringkasan</option>
                    <option value="Pesan Tim">Pesan Tim</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Lingkup</label>
                  <select
                    value={rScope}
                    onChange={(e) =>
                      setRScope(e.target.value as ReminderRuleItem["scope"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="Semua Tugas">Semua Tugas</option>
                    <option value="Prioritas Tinggi">Prioritas Tinggi</option>
                    <option value="Tugas Terlambat">Tugas Terlambat</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Aturan
              </button>
            </form>
          )}
        </T29ConfigShell>
      )}

      {/* TAB 4: WORKFLOW DESIGNER */}
      {activeTab === "workflow-designer" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              Rangkaian Tahap Alur Kerja ({store.workflowSteps.length})
            </h2>
            {store.workflowSteps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
                Belum ada langkah alur kerja dirancang. Tambahkan langkah pertama di panel kanan.
              </div>
            ) : (
              <div className="space-y-3">
                {store.workflowSteps.map((st, idx) => (
                  <div
                    key={st.id}
                    className="rounded-xl border border-border bg-background/60 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Langkah {idx + 1} · {st.workflowName} · SLA {st.slaHours} jam
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {st.stepTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">Peran: {st.roleOwner}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteWorkflowStep(st.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus langkah"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!wfStepTitle.trim()) return;
                store.addWorkflowStep({
                  id: uid("wfs"),
                  workflowName: wfName.trim() || "Alur Utama",
                  stepOrder: store.workflowSteps.length + 1,
                  stepTitle: wfStepTitle.trim(),
                  roleOwner: wfOwner.trim() || "Tim",
                  slaHours: Math.max(1, Number(wfSla) || 24),
                });
                setWfStepTitle("");
                setNotice("Langkah alur kerja ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Langkah Alur</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Alur Kerja</label>
                <input
                  type="text"
                  value={wfName}
                  onChange={(e) => setWfName(e.target.value)}
                  placeholder="Contoh: Rilis Fitur / Persetujuan Konten"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Langkah</label>
                <input
                  type="text"
                  value={wfStepTitle}
                  onChange={(e) => setWfStepTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Peran / PIC</label>
                  <input
                    type="text"
                    value={wfOwner}
                    onChange={(e) => setWfOwner(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Target SLA (jam)</label>
                  <input
                    type="number"
                    min={1}
                    value={wfSla}
                    onChange={(e) => setWfSla(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambahkan Langkah
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 5: PROCESS MAPPING TOOL */}
      {activeTab === "process-mapping-tool" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Peta Proses Lintas Peran ({store.processStages.length} tahap)
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                Total Siklus: {totalCycleMins} menit
              </span>
            </div>
            {store.processStages.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada tahapan proses dipetakan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.processStages.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground tabular-nums">
                        {idx + 1}. {p.processName} · Lane {p.laneRole} · {p.cycleMinutes} mnt
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Masukan: {p.inputArtifact || "—"} → Keluaran: {p.outputArtifact || "—"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteProcessStage(p.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus tahap proses"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pmName.trim()) return;
                store.addProcessStage({
                  id: uid("pm"),
                  processName: pmName.trim(),
                  laneRole: pmLane.trim() || "Operasional",
                  inputArtifact: pmIn.trim(),
                  outputArtifact: pmOut.trim(),
                  cycleMinutes: Math.max(1, Number(pmMins) || 15),
                });
                setPmName("");
                setPmIn("");
                setPmOut("");
                setNotice("Tahap peta proses ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Tahap Proses</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Aktivitas Proses</label>
                <input
                  type="text"
                  value={pmName}
                  onChange={(e) => setPmName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Swimlane / Peran</label>
                  <input
                    type="text"
                    value={pmLane}
                    onChange={(e) => setPmLane(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Waktu Siklus (menit)</label>
                  <input
                    type="number"
                    min={1}
                    value={pmMins}
                    onChange={(e) => setPmMins(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Masukan (Input)</label>
                <input
                  type="text"
                  value={pmIn}
                  onChange={(e) => setPmIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Keluaran (Output)</label>
                <input
                  type="text"
                  value={pmOut}
                  onChange={(e) => setPmOut(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Tahap Proses
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 6: WORKFLOW TEMPLATE */}
      {activeTab === "workflow-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Pustaka Templat Anda ({store.savedTemplates.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelTplId(null);
                    setTplName("");
                    setTplCat("");
                    setTplSteps("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.savedTemplates.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada templat alur kerja tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.savedTemplates.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelTplId(t.id);
                        setTplName(t.name);
                        setTplCat(t.category);
                        setTplSteps(t.stepsText);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selTplId === t.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{t.name}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {t.category} · {t.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteSavedTemplate(t.id);
                          if (selTplId === t.id) setSelTplId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus templat"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <h3 className="text-xs font-semibold text-foreground">Katalog Templat Publik</h3>
              {PUBLIC_WORKFLOW_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelTplId(null);
                    setTplName(tpl.label);
                    setTplCat(tpl.category);
                    setTplSteps(tpl.stepsText);
                    setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl border border-border/80 hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tplName.trim() || !tplSteps.trim()) return;
              const id = selTplId ?? uid("wft");
              store.upsertSavedTemplate({
                id,
                name: tplName.trim(),
                category: tplCat.trim() || "Operasional",
                stepsText: tplSteps.trim(),
                updatedAt: todayIso(),
              });
              setSelTplId(id);
              setNotice("Templat alur kerja berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <h2 className="text-sm font-semibold text-foreground">Editor Templat Alur Kerja</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Templat</label>
                <input
                  type="text"
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                <input
                  type="text"
                  value={tplCat}
                  onChange={(e) => setTplCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Daftar Langkah Standar
              </label>
              <textarea
                rows={10}
                value={tplSteps}
                onChange={(e) => setTplSteps(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Templat
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default WorkTasksWorkflowApp;
