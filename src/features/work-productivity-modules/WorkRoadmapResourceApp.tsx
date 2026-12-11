import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, ArrowRight, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkRoadmapResourceTab =
  | "roadmap-timeline"
  | "dependency-mapper"
  | "resource-capacity-planner"
  | "resource-demand-dashboard"
  | "resource-request-workflow";

type QuarterSlot = "Q1" | "Q2" | "Q3" | "Q4";

interface RoadmapMilestone {
  id: string;
  title: string;
  quarter: QuarterSlot;
  workstream: string;
  owner: string;
  status: "Terjadwal" | "Berjalan" | "Selesai";
  notes: string;
}

interface DependencyEdge {
  id: string;
  upstream: string;
  downstream: string;
  dependencyType: "Finish-to-Start" | "Start-to-Start" | "Approval Gate" | "Shared Resource";
  severity: "Kritis" | "Sedang" | "Rendah";
  mitigation: string;
}

interface ResourceCapacityRow {
  id: string;
  memberOrRole: string;
  team: string;
  availableHours: number;
  allocatedHours: number;
  notes: string;
}

type ResourceRequestStage = "Diajukan" | "Tinjauan Kapasitas" | "Disetujui" | "Dialokasikan";

interface ResourceRequestItem {
  id: string;
  requester: string;
  projectOrTeam: string;
  roleNeeded: string;
  hoursPerWeek: number;
  startDate: string;
  stage: ResourceRequestStage;
}

interface WorkRoadmapResourceState {
  milestones: RoadmapMilestone[];
  dependencies: DependencyEdge[];
  capacities: ResourceCapacityRow[];
  requests: ResourceRequestItem[];

  addMilestone: (item: RoadmapMilestone) => void;
  cycleMilestoneStatus: (id: string) => void;
  deleteMilestone: (id: string) => void;

  addDependency: (item: DependencyEdge) => void;
  deleteDependency: (id: string) => void;

  addCapacity: (item: ResourceCapacityRow) => void;
  updateAllocatedHours: (id: string, allocatedHours: number) => void;
  deleteCapacity: (id: string) => void;

  addRequest: (item: ResourceRequestItem) => void;
  advanceRequestStage: (id: string, stage: ResourceRequestStage) => void;
  deleteRequest: (id: string) => void;
}

const useWorkRoadmapResourceStore = create<WorkRoadmapResourceState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      milestones: [],
      dependencies: [],
      capacities: [],
      requests: [],

      addMilestone: (item) => set((s) => ({ milestones: [item, ...s.milestones] })),
      cycleMilestoneStatus: (id) =>
        set((s) => ({
          milestones: s.milestones.map((m) =>
            m.id === id
              ? {
                  ...m,
                  status:
                    m.status === "Terjadwal"
                      ? "Berjalan"
                      : m.status === "Berjalan"
                        ? "Selesai"
                        : "Terjadwal",
                }
              : m
          ),
        })),
      deleteMilestone: (id) =>
        set((s) => ({ milestones: s.milestones.filter((m) => m.id !== id) })),

      addDependency: (item) => set((s) => ({ dependencies: [item, ...s.dependencies] })),
      deleteDependency: (id) =>
        set((s) => ({ dependencies: s.dependencies.filter((d) => d.id !== id) })),

      addCapacity: (item) => set((s) => ({ capacities: [item, ...s.capacities] })),
      updateAllocatedHours: (id, allocatedHours) =>
        set((s) => ({
          capacities: s.capacities.map((c) =>
            c.id === id ? { ...c, allocatedHours } : c
          ),
        })),
      deleteCapacity: (id) =>
        set((s) => ({ capacities: s.capacities.filter((c) => c.id !== id) })),

      addRequest: (item) => set((s) => ({ requests: [item, ...s.requests] })),
      advanceRequestStage: (id, stage) =>
        set((s) => ({
          requests: s.requests.map((r) => (r.id === id ? { ...r, stage } : r)),
        })),
      deleteRequest: (id) =>
        set((s) => ({ requests: s.requests.filter((r) => r.id !== id) })),
    }),
    {
      name: "work_prod_roadmap_resource_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const QUARTERS: QuarterSlot[] = ["Q1", "Q2", "Q3", "Q4"];
const REQ_STAGES: ResourceRequestStage[] = [
  "Diajukan",
  "Tinjauan Kapasitas",
  "Disetujui",
  "Dialokasikan",
];

const TAB_META: Record<
  WorkRoadmapResourceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "roadmap-timeline": {
    title: "Roadmap Timeline",
    subtitle:
      "Susun tonggak rencana strategis lintas kuartal Q1–Q4 lengkap dengan workstream dan status eksekusi.",
    templateCode: "T04 Quarterly Roadmap Board",
  },
  "dependency-mapper": {
    title: "Dependency Mapper",
    subtitle:
      "Petakan ketergantungan hulu-hilir antar tahapan proyek atau tim secara visual untuk mencegah kemacetan.",
    templateCode: "T01 Dependency Graph & Register",
  },
  "resource-capacity-planner": {
    title: "Resource Capacity Planner",
    subtitle:
      "Bandingkan jam tersedia dengan beban alokasi mingguan setiap anggota atau peran untuk menjaga beban kerja seimbang.",
    templateCode: "T03 Capacity Planner",
  },
  "resource-demand-dashboard": {
    title: "Resource Demand Dashboard",
    subtitle:
      "Analisis total kapasitas tersedia, kebutuhan jam alokasi, serta utilitas beban kerja lintas tim.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "resource-request-workflow": {
    title: "Resource Request Workflow",
    subtitle:
      "Kelola permintaan tambahan tenaga atau jam kerja lintas proyek dari pengajuan hingga alokasi resmi.",
    templateCode: "T04 4-Stage Workflow Board",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkRoadmapResourceAppProps {
  activeTab: WorkRoadmapResourceTab;
  onChangeTab: (tab: WorkRoadmapResourceTab) => void;
  onBackToHub: () => void;
}

export function WorkRoadmapResourceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkRoadmapResourceAppProps) {
  const store = useWorkRoadmapResourceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Roadmap form
  const [rmTitle, setRmTitle] = useState("");
  const [rmQuarter, setRmQuarter] = useState<QuarterSlot>("Q1");
  const [rmStream, setRmStream] = useState("");
  const [rmOwner, setRmOwner] = useState("");
  const [rmNotes, setRmNotes] = useState("");

  // Dependency form
  const [depUp, setDepUp] = useState("");
  const [depDown, setDepDown] = useState("");
  const [depType, setDepType] =
    useState<DependencyEdge["dependencyType"]>("Finish-to-Start");
  const [depSev, setDepSev] = useState<DependencyEdge["severity"]>("Sedang");
  const [depMit, setDepMit] = useState("");

  // Capacity form
  const [capName, setCapName] = useState("");
  const [capTeam, setCapTeam] = useState("");
  const [capAvail, setCapAvail] = useState("40");
  const [capAlloc, setCapAlloc] = useState("30");
  const [capNotes, setCapNotes] = useState("");

  // Request form
  const [reqBy, setReqBy] = useState("");
  const [reqProj, setReqProj] = useState("");
  const [reqRole, setReqRole] = useState("");
  const [reqHours, setReqHours] = useState("16");
  const [reqStart, setReqStart] = useState(todayIso());

  const shellSections = useMemo(
    () => [
      {
        id: "roadmap-timeline",
        label: `Roadmap (${store.milestones.length})`,
        active: activeTab === "roadmap-timeline",
        onSelect: () => onChangeTab("roadmap-timeline"),
      },
      {
        id: "dependency-mapper",
        label: `Dependencies (${store.dependencies.length})`,
        active: activeTab === "dependency-mapper",
        onSelect: () => onChangeTab("dependency-mapper"),
      },
      {
        id: "resource-capacity-planner",
        label: `Capacity (${store.capacities.length})`,
        active: activeTab === "resource-capacity-planner",
        onSelect: () => onChangeTab("resource-capacity-planner"),
      },
      {
        id: "resource-demand-dashboard",
        label: "Demand Dashboard",
        active: activeTab === "resource-demand-dashboard",
        onSelect: () => onChangeTab("resource-demand-dashboard"),
      },
      {
        id: "resource-request-workflow",
        label: `Requests (${store.requests.length})`,
        active: activeTab === "resource-request-workflow",
        onSelect: () => onChangeTab("resource-request-workflow"),
      },
    ],
    [
      activeTab,
      store.milestones.length,
      store.dependencies.length,
      store.capacities.length,
      store.requests.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "roadmap-timeline", label: "Roadmap", count: store.milestones.length },
      { id: "dependency-mapper", label: "Dependencies", count: store.dependencies.length },
      { id: "resource-capacity-planner", label: "Capacity", count: store.capacities.length },
      { id: "resource-demand-dashboard", label: "Demand" },
      { id: "resource-request-workflow", label: "Requests", count: store.requests.length },
    ],
    [
      store.milestones.length,
      store.dependencies.length,
      store.capacities.length,
      store.requests.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      milestones: store.milestones,
      dependencies: store.dependencies,
      capacities: store.capacities,
      requests: store.requests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-roadmap-resources-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const uniqueDepNodes = useMemo(() => {
    const set = new Set<string>();
    for (const d of store.dependencies) {
      set.add(d.upstream);
      set.add(d.downstream);
    }
    return Array.from(set).slice(0, 10);
  }, [store.dependencies]);

  const capacityStats = useMemo(() => {
    const totalAvail = store.capacities.reduce((s, c) => s + c.availableHours, 0);
    const totalAlloc = store.capacities.reduce((s, c) => s + c.allocatedHours, 0);
    const pendingDemand = store.requests
      .filter((r) => r.stage !== "Dialokasikan")
      .reduce((s, r) => s + r.hoursPerWeek, 0);
    const utilPct = totalAvail > 0 ? Math.round((totalAlloc / totalAvail) * 100) : 0;
    const overloaded = store.capacities.filter(
      (c) => c.allocatedHours > c.availableHours
    ).length;

    const bars = store.capacities.slice(0, 6).map((c) => ({
      label: c.memberOrRole.length > 12 ? `${c.memberOrRole.slice(0, 10)}…` : c.memberOrRole,
      value: c.allocatedHours,
      displayValue: `${c.allocatedHours}j`,
    }));

    return { totalAvail, totalAlloc, pendingDemand, utilPct, overloaded, bars };
  }, [store.capacities, store.requests]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkRoadmapResourceTab)}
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
            title="Ekspor JSON Roadmap & Resources"
            aria-label="Ekspor JSON Roadmap & Resources"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Planning"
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

      {/* TAB 1: ROADMAP TIMELINE */}
      {activeTab === "roadmap-timeline" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUARTERS.map((q) => {
              const list = store.milestones.filter((m) => m.quarter === q);
              return (
                <section
                  key={q}
                  className="rounded-2xl border border-border bg-card p-4 space-y-3 min-h-[260px]"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-bold text-foreground">{q}</h2>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {list.length}
                    </span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-8 text-center">
                      Belum ada tonggak di {q}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">
                                {m.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">
                                {m.workstream} · {m.owner}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteMilestone(m.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus milestone"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => store.cycleMilestoneStatus(m.id)}
                            className="w-full px-2.5 py-1 rounded-lg border border-border text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                          >
                            Status: {m.status}
                          </button>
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
                if (!rmTitle.trim()) return;
                store.addMilestone({
                  id: uid("rm"),
                  title: rmTitle.trim(),
                  quarter: rmQuarter,
                  workstream: rmStream.trim() || "Utama",
                  owner: rmOwner.trim() || "Tim",
                  status: "Terjadwal",
                  notes: rmNotes.trim(),
                });
                setRmTitle("");
                setRmStream("");
                setRmOwner("");
                setRmNotes("");
                setNotice("Milestone roadmap ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Tonggak Roadmap</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Tonggak</label>
                <input
                  type="text"
                  value={rmTitle}
                  onChange={(e) => setRmTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kuartal</label>
                  <select
                    value={rmQuarter}
                    onChange={(e) => setRmQuarter(e.target.value as QuarterSlot)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {QUARTERS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Workstream</label>
                  <input
                    type="text"
                    value={rmStream}
                    onChange={(e) => setRmStream(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">PIC</label>
                <input
                  type="text"
                  value={rmOwner}
                  onChange={(e) => setRmOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Milestone
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 2: DEPENDENCY MAPPER */}
      {activeTab === "dependency-mapper" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Grafik Ketergantungan Antartahapan
              </h2>
              {uniqueDepNodes.length === 0 ? (
                <div className="h-52 rounded-xl border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground text-center px-4">
                  Belum ada ketergantungan dipetakan. Tambahkan pasangan hulu dan hilir di panel kanan.
                </div>
              ) : (
                <svg
                  viewBox="0 0 560 260"
                  className="w-full h-60 rounded-xl bg-muted/20 border border-border/60"
                >
                  {(() => {
                    const cx = 280;
                    const cy = 130;
                    const rx = 200;
                    const ry = 90;
                    const coords = new Map<string, { x: number; y: number }>();
                    uniqueDepNodes.forEach((n, idx) => {
                      const angle =
                        (idx / Math.max(1, uniqueDepNodes.length)) * Math.PI * 2 - Math.PI / 2;
                      coords.set(n, {
                        x: cx + Math.cos(angle) * rx,
                        y: cy + Math.sin(angle) * ry,
                      });
                    });
                    return (
                      <>
                        {store.dependencies.map((d) => {
                          const a = coords.get(d.upstream);
                          const b = coords.get(d.downstream);
                          if (!a || !b) return null;
                          return (
                            <line
                              key={d.id}
                              x1={a.x}
                              y1={a.y}
                              x2={b.x}
                              y2={b.y}
                              stroke="currentColor"
                              className={
                                d.severity === "Kritis"
                                  ? "text-destructive/75"
                                  : "text-primary/50"
                              }
                              strokeWidth={d.severity === "Kritis" ? 2.5 : 1.5}
                            />
                          );
                        })}
                        {uniqueDepNodes.map((n) => {
                          const pt = coords.get(n)!;
                          return (
                            <g key={n}>
                              <circle cx={pt.x} cy={pt.y} r={13} className="fill-primary/90" />
                              <text
                                x={pt.x}
                                y={pt.y + 25}
                                textAnchor="middle"
                                className="fill-foreground text-[10px] font-semibold"
                              >
                                {n.length > 18 ? `${n.slice(0, 16)}…` : n}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Registri Ketergantungan ({store.dependencies.length})
                </h2>
              </div>
              {store.dependencies.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada tautan ketergantungan tercatat.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.dependencies.map((d) => (
                    <div
                      key={d.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {d.upstream} → {d.downstream}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {d.dependencyType} · Tingkat {d.severity}
                          {d.mitigation ? ` · Mitigasi: ${d.mitigation}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteDependency(d.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus ketergantungan"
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
                if (!depUp.trim() || !depDown.trim()) return;
                store.addDependency({
                  id: uid("dep"),
                  upstream: depUp.trim(),
                  downstream: depDown.trim(),
                  dependencyType: depType,
                  severity: depSev,
                  mitigation: depMit.trim(),
                });
                setDepUp("");
                setDepDown("");
                setDepMit("");
                setNotice("Ketergantungan antartahapan berhasil dipetakan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Ketergantungan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tahap / Tim Hulu (Prasyarat)
                </label>
                <input
                  type="text"
                  value={depUp}
                  onChange={(e) => setDepUp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tahap / Tim Hilir (Tergantung)
                </label>
                <input
                  type="text"
                  value={depDown}
                  onChange={(e) => setDepDown(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tipe</label>
                  <select
                    value={depType}
                    onChange={(e) =>
                      setDepType(e.target.value as DependencyEdge["dependencyType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Finish-to-Start">Finish-to-Start</option>
                    <option value="Start-to-Start">Start-to-Start</option>
                    <option value="Approval Gate">Approval Gate</option>
                    <option value="Shared Resource">Shared Resource</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Keparahan</label>
                  <select
                    value={depSev}
                    onChange={(e) => setDepSev(e.target.value as DependencyEdge["severity"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Kritis">Kritis</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rencana Mitigasi</label>
                <input
                  type="text"
                  value={depMit}
                  onChange={(e) => setDepMit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Petakan Ketergantungan
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 3: RESOURCE CAPACITY PLANNER */}
      {activeTab === "resource-capacity-planner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Kapasitas Mingguan Sumber Daya ({store.capacities.length})
              </h2>
            </div>
            {store.capacities.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada kapasitas anggota atau peran tercatat. Tambahkan pada formulir di kanan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.capacities.map((c) => {
                  const pct =
                    c.availableHours > 0
                      ? Math.round((c.allocatedHours / c.availableHours) * 100)
                      : 0;
                  const over = pct > 100;
                  return (
                    <div key={c.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {c.memberOrRole}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {c.team}
                            {c.notes ? ` · ${c.notes}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              over ? "text-destructive" : "text-foreground"
                            }`}
                          >
                            {c.allocatedHours}/{c.availableHours} jam ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteCapacity(c.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus kapasitas"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(60, c.availableHours + 16)}
                        value={c.allocatedHours}
                        onChange={(e) =>
                          store.updateAllocatedHours(c.id, Number(e.target.value))
                        }
                        className="w-full cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!capName.trim()) return;
                store.addCapacity({
                  id: uid("cap"),
                  memberOrRole: capName.trim(),
                  team: capTeam.trim() || "Tim Inti",
                  availableHours: Math.max(1, Number(capAvail) || 40),
                  allocatedHours: Math.max(0, Number(capAlloc) || 0),
                  notes: capNotes.trim(),
                });
                setCapName("");
                setCapTeam("");
                setCapNotes("");
                setNotice("Data kapasitas sumber daya berhasil disimpan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Sumber Daya</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Anggota / Peran
                </label>
                <input
                  type="text"
                  value={capName}
                  onChange={(e) => setCapName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tim / Divisi</label>
                <input
                  type="text"
                  value={capTeam}
                  onChange={(e) => setCapTeam(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jam Tersedia / Minggu
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={capAvail}
                    onChange={(e) => setCapAvail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jam Teralokasi
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={capAlloc}
                    onChange={(e) => setCapAlloc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                <input
                  type="text"
                  value={capNotes}
                  onChange={(e) => setCapNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Kapasitas
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 4: RESOURCE DEMAND DASHBOARD (T01) */}
      {activeTab === "resource-demand-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Jam Tersedia",
                value: `${capacityStats.totalAvail} jam`,
                sublabel: "Per minggu",
              },
              {
                label: "Jam Teralokasi",
                value: `${capacityStats.totalAlloc} jam`,
                sublabel: "Beban aktif",
              },
              {
                label: "Permintaan Menunggu",
                value: `${capacityStats.pendingDemand} jam`,
                sublabel: "Belum dialokasikan",
                tone: capacityStats.pendingDemand > 0 ? "warning" : "default",
              },
              {
                label: "Kelebihan Beban (>100%)",
                value: `${capacityStats.overloaded}`,
                sublabel: "Peran/anggota",
                tone: capacityStats.overloaded > 0 ? "danger" : "positive",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Beban Alokasi Jam per Sumber Daya"
                bars={capacityStats.bars}
                emptyLabel="Tambahkan kapasitas sumber daya pada tab Capacity."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Utilisasi Kapasitas Total"
                pct={Math.min(100, capacityStats.utilPct)}
                centerLabel="Terpakai"
                legend={[
                  { label: "Jam Tersedia", value: `${capacityStats.totalAvail} j` },
                  { label: "Jam Teralokasi", value: `${capacityStats.totalAlloc} j` },
                  { label: "Permintaan Baru", value: `${capacityStats.pendingDemand} j` },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: RESOURCE REQUEST WORKFLOW (T04) */}
      {activeTab === "resource-request-workflow" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REQ_STAGES.map((stage, idx) => {
              const list = store.requests.filter((r) => r.stage === stage);
              const nextStage = REQ_STAGES[idx + 1];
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
                      Belum ada permintaan
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">
                                {r.roleNeeded}
                              </p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {r.projectOrTeam} · {r.hoursPerWeek} jam/mgg · {r.startDate}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Pemohon: {r.requester}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteRequest(r.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus permintaan"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => store.advanceRequestStage(r.id, nextStage)}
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
                if (!reqRole.trim()) return;
                store.addRequest({
                  id: uid("req"),
                  requester: reqBy.trim() || "Tim",
                  projectOrTeam: reqProj.trim() || "Proyek",
                  roleNeeded: reqRole.trim(),
                  hoursPerWeek: Math.max(1, Number(reqHours) || 8),
                  startDate: reqStart,
                  stage: "Diajukan",
                });
                setReqBy("");
                setReqProj("");
                setReqRole("");
                setNotice("Permintaan sumber daya diajukan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Ajukan Sumber Daya</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Peran Dibutuhkan</label>
                <input
                  type="text"
                  value={reqRole}
                  onChange={(e) => setReqRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Proyek / Inisiatif</label>
                <input
                  type="text"
                  value={reqProj}
                  onChange={(e) => setReqProj(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemohon</label>
                <input
                  type="text"
                  value={reqBy}
                  onChange={(e) => setReqBy(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Jam/Minggu</label>
                  <input
                    type="number"
                    min={1}
                    value={reqHours}
                    onChange={(e) => setReqHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Mulai</label>
                  <input
                    type="date"
                    value={reqStart}
                    onChange={(e) => setReqStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Kirim Permintaan
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}

export default WorkRoadmapResourceApp;
