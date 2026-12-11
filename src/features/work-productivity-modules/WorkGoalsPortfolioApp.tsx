import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkGoalsPortfolioTab =
  | "goal-alignment"
  | "smart-goal-builder"
  | "goal-progress-dashboard"
  | "project-scope-canvas"
  | "project-brief-template"
  | "portfolio-overview"
  | "portfolio-prioritization-matrix";

type GoalStatus = "Direncanakan" | "Berjalan" | "Berisiko" | "Tercapai";

interface WorkGoalItem {
  id: string;
  title: string;
  pillar: string;
  owner: string;
  specific: string;
  measurable: string;
  achievable: string;
  relevant: string;
  dueDate: string;
  progressPct: number;
  status: GoalStatus;
}

interface ProjectScopeCanvasItem {
  id: string;
  projectName: string;
  owner: string;
  objectives: string;
  inScope: string;
  outOfScope: string;
  deliverables: string;
  constraints: string;
  stakeholders: string;
  updatedAt: string;
}

interface ProjectBriefDoc {
  id: string;
  title: string;
  sponsor: string;
  targetLaunch: string;
  body: string;
  updatedAt: string;
}

type PortfolioStatus = "Aktif" | "Perencanaan" | "Tertahan" | "Selesai";

interface PortfolioInitiative {
  id: string;
  name: string;
  department: string;
  lead: string;
  status: PortfolioStatus;
  impactScore: number; // 1-5
  effortScore: number; // 1-5
  budgetNote: string;
  targetQuarter: string;
}

interface WorkGoalsPortfolioState {
  goals: WorkGoalItem[];
  scopes: ProjectScopeCanvasItem[];
  briefs: ProjectBriefDoc[];
  initiatives: PortfolioInitiative[];

  upsertGoal: (item: WorkGoalItem) => void;
  updateGoalProgress: (id: string, progressPct: number) => void;
  deleteGoal: (id: string) => void;

  upsertScope: (item: ProjectScopeCanvasItem) => void;
  deleteScope: (id: string) => void;

  upsertBrief: (doc: ProjectBriefDoc) => void;
  deleteBrief: (id: string) => void;

  upsertInitiative: (item: PortfolioInitiative) => void;
  updateInitiativeStatus: (id: string, status: PortfolioStatus) => void;
  deleteInitiative: (id: string) => void;
}

const useWorkGoalsPortfolioStore = create<WorkGoalsPortfolioState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      goals: [],
      scopes: [],
      briefs: [],
      initiatives: [],

      upsertGoal: (item) =>
        set((s) => ({
          goals: s.goals.some((g) => g.id === item.id)
            ? s.goals.map((g) => (g.id === item.id ? item : g))
            : [item, ...s.goals],
        })),
      updateGoalProgress: (id, progressPct) =>
        set((s) => ({
          goals: s.goals.map((g) =>
            g.id === id
              ? {
                  ...g,
                  progressPct,
                  status:
                    progressPct >= 100
                      ? "Tercapai"
                      : progressPct > 0
                        ? "Berjalan"
                        : "Direncanakan",
                }
              : g
          ),
        })),
      deleteGoal: (id) =>
        set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),

      upsertScope: (item) =>
        set((s) => ({
          scopes: s.scopes.some((c) => c.id === item.id)
            ? s.scopes.map((c) => (c.id === item.id ? item : c))
            : [item, ...s.scopes],
        })),
      deleteScope: (id) =>
        set((s) => ({ scopes: s.scopes.filter((c) => c.id !== id) })),

      upsertBrief: (doc) =>
        set((s) => ({
          briefs: s.briefs.some((b) => b.id === doc.id)
            ? s.briefs.map((b) => (b.id === doc.id ? doc : b))
            : [doc, ...s.briefs],
        })),
      deleteBrief: (id) =>
        set((s) => ({ briefs: s.briefs.filter((b) => b.id !== id) })),

      upsertInitiative: (item) =>
        set((s) => ({
          initiatives: s.initiatives.some((i) => i.id === item.id)
            ? s.initiatives.map((i) => (i.id === item.id ? item : i))
            : [item, ...s.initiatives],
        })),
      updateInitiativeStatus: (id, status) =>
        set((s) => ({
          initiatives: s.initiatives.map((i) =>
            i.id === id ? { ...i, status } : i
          ),
        })),
      deleteInitiative: (id) =>
        set((s) => ({
          initiatives: s.initiatives.filter((i) => i.id !== id),
        })),
    }),
    {
      name: "work_prod_goals_portfolio_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

// Public starter templates for Project Brief (applied ONLY on explicit user click)
const BRIEF_TEMPLATES: Array<{ key: string; label: string; title: string; body: string }> = [
  {
    key: "product-launch",
    label: "Peluncuran Produk / Fitur",
    title: "Project Brief: Peluncuran Inisiatif Produk",
    body: [
      "1. Latar Belakang & Masalah",
      "Jelaskan kebutuhan pengguna atau peluang bisnis yang menjadi pemicu proyek ini.",
      "",
      "2. Sasaran & Indikator Keberhasilan",
      "- Target utama yang ingin dicapai dalam 90 hari pertama.",
      "- Metrik keberhasilan yang dapat diukur secara objektif.",
      "",
      "3. Ruang Lingkup Utama & Batasan",
      "- Termasuk dalam lingkup: ...",
      "- Di luar lingkup fase ini: ...",
      "",
      "4. Lini Masa & Tim Penanggung Jawab",
      "- Sponsor, Lead Proyek, dan jadwal checkpoint utama.",
    ].join("\n"),
  },
  {
    key: "ops-improvement",
    label: "Perbaikan Proses Operasional",
    title: "Project Brief: Optimasi Proses Operasional",
    body: [
      "1. Kondisi Saat Ini (Baseline)",
      "Uraikan hambatan, waktu siklus saat ini, dan titik rawan kesalahan.",
      "",
      "2. Target Perbaikan",
      "Tentukan target efisiensi waktu, biaya, atau tingkat kualitas yang diharapkan.",
      "",
      "3. Rencana Implementasi & Uji Coba",
      "- Fase pemetaan proses",
      "- Uji coba terbatas (pilot)",
      "- Peluncuran penuh & pelatihan SOP",
    ].join("\n"),
  },
  {
    key: "research-pilot",
    label: "Riset & Eksperimen Terukur",
    title: "Project Brief: Studi Kelayakan & Pilot",
    body: [
      "1. Hipotesis Utama",
      "Rumuskan pertanyaan inti yang harus dijawab oleh eksperimen ini.",
      "",
      "2. Metodologi & Sumber Data",
      "Jelaskan cara pengumpulan data, sampel, dan kriteria validasi.",
      "",
      "3. Kriteria Lanjut / Berhenti (Go / No-Go)",
      "Tetapkan ambang batas keputusan di akhir masa uji coba.",
    ].join("\n"),
  },
];

const TAB_META: Record<
  WorkGoalsPortfolioTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "goal-alignment": {
    title: "Goal Alignment",
    subtitle:
      "Selaraskan sasaran tim dan individu terhadap pilar strategis organisasi agar setiap inisiatif bergerak pada arah yang sama.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "smart-goal-builder": {
    title: "SMART Goal Builder",
    subtitle:
      "Susun target kerja yang terukur melalui kerangka Specific, Measurable, Achievable, Relevant, dan Time-bound.",
    templateCode: "T02 Guided Builder",
  },
  "goal-progress-dashboard": {
    title: "Goal Progress Dashboard",
    subtitle:
      "Pantau ketercapaian seluruh sasaran, sebaran status, dan perbarui persentase progres secara langsung.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "project-scope-canvas": {
    title: "Project Scope Canvas",
    subtitle:
      "Petakan batas in-scope, out-of-scope, deliverable, kendala, serta pemangku kepentingan proyek dalam satu kanvas terstruktur.",
    templateCode: "T02 Structured Canvas",
  },
  "project-brief-template": {
    title: "Project Brief Template",
    subtitle:
      "Tulis dan arsipkan dokumen ringkasan proyek dengan pilihan templat publik yang dapat diterapkan sesuai kebutuhan.",
    templateCode: "T02 Document Editor",
  },
  "portfolio-overview": {
    title: "Portfolio Overview",
    subtitle:
      "Ikhtisar menyeluruh seluruh inisiatif portofolio berjalan berdasarkan status pelaksanaan dan tingkat dampak.",
    templateCode: "T01 Executive Dashboard",
  },
  "portfolio-prioritization-matrix": {
    title: "Portfolio Prioritization Matrix",
    subtitle:
      "Kelompokkan inisiatif portofolio ke dalam 4 kuadran Dampak vs Usaha untuk menentukan urutan eksekusi paling strategis.",
    templateCode: "T01 2×2 Prioritization Matrix",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getQuadrant(impact: number, effort: number): string {
  if (impact >= 3 && effort <= 3) return "Quick Wins";
  if (impact >= 3 && effort > 3) return "Strategic Bets";
  if (impact < 3 && effort <= 3) return "Fill-Ins";
  return "Reconsider";
}

export interface WorkGoalsPortfolioAppProps {
  activeTab: WorkGoalsPortfolioTab;
  onChangeTab: (tab: WorkGoalsPortfolioTab) => void;
  onBackToHub: () => void;
}

export function WorkGoalsPortfolioApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkGoalsPortfolioAppProps) {
  const store = useWorkGoalsPortfolioStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Goal Alignment & SMART Goal state
  const [goalSearch, setGoalSearch] = useState("");
  const [goalFilterStatus, setGoalFilterStatus] = useState("ALL");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isCreatingGoal, setIsCreatingGoal] = useState(false);

  const [gTitle, setGTitle] = useState("");
  const [gPillar, setGPillar] = useState("");
  const [gOwner, setGOwner] = useState("");
  const [gSpecific, setGSpecific] = useState("");
  const [gMeasurable, setGMeasurable] = useState("");
  const [gAchievable, setGAchievable] = useState("");
  const [gRelevant, setGRelevant] = useState("");
  const [gDueDate, setGDueDate] = useState(todayIso());

  // Scope Canvas state
  const [selectedScopeId, setSelectedScopeId] = useState<string | null>(null);
  const [scName, setScName] = useState("");
  const [scOwner, setScOwner] = useState("");
  const [scObj, setScObj] = useState("");
  const [scIn, setScIn] = useState("");
  const [scOut, setScOut] = useState("");
  const [scDeliv, setScDeliv] = useState("");
  const [scConst, setScConst] = useState("");
  const [scStake, setScStake] = useState("");

  // Project Brief state
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(null);
  const [brTitle, setBrTitle] = useState("");
  const [brSponsor, setBrSponsor] = useState("");
  const [brLaunch, setBrLaunch] = useState(todayIso());
  const [brBody, setBrBody] = useState("");
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Portfolio state
  const [pfName, setPfName] = useState("");
  const [pfDept, setPfDept] = useState("");
  const [pfLead, setPfLead] = useState("");
  const [pfStatus, setPfStatus] = useState<PortfolioStatus>("Perencanaan");
  const [pfImpact, setPfImpact] = useState(4);
  const [pfEffort, setPfEffort] = useState(3);
  const [pfBudget, setPfBudget] = useState("");
  const [pfQuarter, setPfQuarter] = useState("Q1");

  const shellSections = useMemo(
    () => [
      {
        id: "goal-alignment",
        label: `Goal Alignment (${store.goals.length})`,
        active: activeTab === "goal-alignment",
        onSelect: () => onChangeTab("goal-alignment"),
      },
      {
        id: "smart-goal-builder",
        label: "SMART Builder",
        active: activeTab === "smart-goal-builder",
        onSelect: () => onChangeTab("smart-goal-builder"),
      },
      {
        id: "goal-progress-dashboard",
        label: "Goal Progress",
        active: activeTab === "goal-progress-dashboard",
        onSelect: () => onChangeTab("goal-progress-dashboard"),
      },
      {
        id: "project-scope-canvas",
        label: `Scope Canvas (${store.scopes.length})`,
        active: activeTab === "project-scope-canvas",
        onSelect: () => onChangeTab("project-scope-canvas"),
      },
      {
        id: "project-brief-template",
        label: `Project Brief (${store.briefs.length})`,
        active: activeTab === "project-brief-template",
        onSelect: () => onChangeTab("project-brief-template"),
      },
      {
        id: "portfolio-overview",
        label: `Portfolio (${store.initiatives.length})`,
        active: activeTab === "portfolio-overview",
        onSelect: () => onChangeTab("portfolio-overview"),
      },
      {
        id: "portfolio-prioritization-matrix",
        label: "Prioritization",
        active: activeTab === "portfolio-prioritization-matrix",
        onSelect: () => onChangeTab("portfolio-prioritization-matrix"),
      },
    ],
    [
      activeTab,
      store.goals.length,
      store.scopes.length,
      store.briefs.length,
      store.initiatives.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "goal-alignment", label: "Alignment", count: store.goals.length },
      { id: "smart-goal-builder", label: "SMART Goal" },
      { id: "goal-progress-dashboard", label: "Progress" },
      { id: "project-scope-canvas", label: "Scope Canvas", count: store.scopes.length },
      { id: "project-brief-template", label: "Briefs", count: store.briefs.length },
      { id: "portfolio-overview", label: "Portfolio", count: store.initiatives.length },
      { id: "portfolio-prioritization-matrix", label: "Matrix" },
    ],
    [store.goals.length, store.scopes.length, store.briefs.length, store.initiatives.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      goals: store.goals,
      scopes: store.scopes,
      briefs: store.briefs,
      initiatives: store.initiatives,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-goals-portfolio-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredGoals = useMemo(() => {
    const q = goalSearch.trim().toLowerCase();
    return store.goals.filter((g) => {
      if (goalFilterStatus !== "ALL" && g.status !== goalFilterStatus) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.pillar.toLowerCase().includes(q) ||
        g.owner.toLowerCase().includes(q)
      );
    });
  }, [store.goals, goalSearch, goalFilterStatus]);

  const goalStats = useMemo(() => {
    const total = store.goals.length;
    const done = store.goals.filter((g) => g.status === "Tercapai").length;
    const atRisk = store.goals.filter((g) => g.status === "Berisiko").length;
    const avg =
      total > 0
        ? Math.round(store.goals.reduce((s, g) => s + g.progressPct, 0) / total)
        : 0;
    const statuses: GoalStatus[] = ["Direncanakan", "Berjalan", "Berisiko", "Tercapai"];
    const bars = statuses.map((st) => ({
      label: st,
      value: store.goals.filter((g) => g.status === st).length,
    }));
    return { total, done, atRisk, avg, bars };
  }, [store.goals]);

  const portfolioStats = useMemo(() => {
    const total = store.initiatives.length;
    const active = store.initiatives.filter((i) => i.status === "Aktif").length;
    const completed = store.initiatives.filter((i) => i.status === "Selesai").length;
    const quickWins = store.initiatives.filter(
      (i) => getQuadrant(i.impactScore, i.effortScore) === "Quick Wins"
    ).length;
    const statuses: PortfolioStatus[] = ["Perencanaan", "Aktif", "Tertahan", "Selesai"];
    const bars = statuses.map((st) => ({
      label: st,
      value: store.initiatives.filter((i) => i.status === st).length,
    }));
    const activePct = total > 0 ? Math.round(((active + completed) / total) * 100) : 0;
    return { total, active, completed, quickWins, bars, activePct };
  }, [store.initiatives]);

  const smartFilledCount = [gSpecific, gMeasurable, gAchievable, gRelevant, gDueDate].filter(
    (v) => v.trim().length > 0
  ).length;

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkGoalsPortfolioTab)}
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
            title="Ekspor JSON Goals & Portfolio"
            aria-label="Ekspor JSON Goals & Portfolio"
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

      {/* TAB 1: GOAL ALIGNMENT (T03) */}
      {activeTab === "goal-alignment" && (
        <T03MasterDetailShell
          items={filteredGoals}
          selectedId={selectedGoalId}
          onSelect={(id) => {
            setIsCreatingGoal(false);
            setSelectedGoalId(id);
          }}
          searchQuery={goalSearch}
          onSearchChange={setGoalSearch}
          searchPlaceholder="Cari judul sasaran, pilar strategis, atau penanggung jawab..."
          filterSlot={
            <select
              value={goalFilterStatus}
              onChange={(e) => setGoalFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Direncanakan">Direncanakan</option>
              <option value="Berjalan">Berjalan</option>
              <option value="Berisiko">Berisiko</option>
              <option value="Tercapai">Tercapai</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingGoal(true);
            setSelectedGoalId(null);
          }}
          newLabel="Tambah Sasaran"
          emptyTitle="Belum ada sasaran terselaraskan"
          emptyDesc="Tambahkan sasaran tim atau individu dan tautkan ke pilar strategis organisasi."
          renderRow={(g) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{g.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  Pilar {g.pillar} · PIC {g.owner} · Tenggat {g.dueDate}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {g.progressPct}% · {g.status}
              </span>
            </div>
          )}
          renderInspector={(g) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Pilar {g.pillar} · {g.status}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{g.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                  Penanggung jawab {g.owner} · Tenggat {g.dueDate}
                </p>
              </div>
              <div className="space-y-2 text-xs border-t border-border/60 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Progres Capaian</span>
                  <span className="font-semibold tabular-nums">{g.progressPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={g.progressPct}
                  onChange={(e) => store.updateGoalProgress(g.id, Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
                {g.specific && (
                  <p className="text-foreground pt-1">
                    <span className="text-muted-foreground">Specific: </span>
                    {g.specific}
                  </p>
                )}
                {g.measurable && (
                  <p className="text-foreground">
                    <span className="text-muted-foreground">Measurable: </span>
                    {g.measurable}
                  </p>
                )}
                {g.relevant && (
                  <p className="text-foreground">
                    <span className="text-muted-foreground">Relevant: </span>
                    {g.relevant}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteGoal(g.id);
                  setSelectedGoalId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Sasaran
              </button>
            </div>
          )}
          isCreating={isCreatingGoal}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gTitle.trim()) return;
                const item: WorkGoalItem = {
                  id: uid("goal"),
                  title: gTitle.trim(),
                  pillar: gPillar.trim() || "Strategi Inti",
                  owner: gOwner.trim() || "Tim",
                  specific: gSpecific.trim(),
                  measurable: gMeasurable.trim(),
                  achievable: gAchievable.trim(),
                  relevant: gRelevant.trim(),
                  dueDate: gDueDate,
                  progressPct: 0,
                  status: "Direncanakan",
                };
                store.upsertGoal(item);
                setGTitle("");
                setGPillar("");
                setGOwner("");
                setGSpecific("");
                setGMeasurable("");
                setGAchievable("");
                setGRelevant("");
                setIsCreatingGoal(false);
                setSelectedGoalId(item.id);
                setNotice("Sasaran strategis berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Sasaran Baru</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Sasaran</label>
                <input
                  type="text"
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pilar Strategis</label>
                  <input
                    type="text"
                    value={gPillar}
                    onChange={(e) => setGPillar(e.target.value)}
                    placeholder="Efisiensi / Pertumbuhan"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Penanggung Jawab</label>
                  <input
                    type="text"
                    value={gOwner}
                    onChange={(e) => setGOwner(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Indikator Keberhasilan</label>
                <input
                  type="text"
                  value={gMeasurable}
                  onChange={(e) => setGMeasurable(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Target Tanggal</label>
                <input
                  type="date"
                  value={gDueDate}
                  onChange={(e) => setGDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Sasaran
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingGoal(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: SMART GOAL BUILDER */}
      {activeTab === "smart-goal-builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!gTitle.trim()) return;
              store.upsertGoal({
                id: uid("smart"),
                title: gTitle.trim(),
                pillar: gPillar.trim() || "SMART Target",
                owner: gOwner.trim() || "Saya",
                specific: gSpecific.trim(),
                measurable: gMeasurable.trim(),
                achievable: gAchievable.trim(),
                relevant: gRelevant.trim(),
                dueDate: gDueDate,
                progressPct: 0,
                status: "Direncanakan",
              });
              setGTitle("");
              setGPillar("");
              setGOwner("");
              setGSpecific("");
              setGMeasurable("");
              setGAchievable("");
              setGRelevant("");
              setNotice("Sasaran SMART berhasil disimpan dan tersambung ke Goal Progress Dashboard.");
            }}
            className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-sm font-semibold text-foreground">Penyusun Sasaran SMART</h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                Kelengkapan: {smartFilledCount}/5 kriteria
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-muted-foreground mb-1">Judul Target</label>
                <input
                  type="text"
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pilar / Tim</label>
                <input
                  type="text"
                  value={gPillar}
                  onChange={(e) => setGPillar(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                S — Specific (Apa hasil konkret yang ingin dicapai?)
              </label>
              <textarea
                rows={2}
                value={gSpecific}
                onChange={(e) => setGSpecific(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                M — Measurable (Angka atau bukti objektif keberhasilannya?)
              </label>
              <input
                type="text"
                value={gMeasurable}
                onChange={(e) => setGMeasurable(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                A — Achievable (Sumber daya & langkah realistisnya?)
              </label>
              <input
                type="text"
                value={gAchievable}
                onChange={(e) => setGAchievable(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                R — Relevant (Mengapa target ini penting saat ini?)
              </label>
              <input
                type="text"
                value={gRelevant}
                onChange={(e) => setGRelevant(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  T — Time-bound (Tenggat Waktu)
                </label>
                <input
                  type="date"
                  value={gDueDate}
                  onChange={(e) => setGDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Penanggung Jawab</label>
                <input
                  type="text"
                  value={gOwner}
                  onChange={(e) => setGOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan Sasaran SMART
            </button>
          </form>

          <aside className="lg:col-span-5 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Daftar Sasaran Tersimpan ({store.goals.length})
              </h3>
            </div>
            {store.goals.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada sasaran SMART tersimpan. Lengkapi formulir di sebelah kiri untuk membuat sasaran pertama.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.goals.map((g) => (
                  <div key={g.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{g.title}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {g.pillar} · Tenggat {g.dueDate} · {g.progressPct}%
                      </p>
                      {g.measurable && (
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Ukuran: {g.measurable}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteGoal(g.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus sasaran"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 3: GOAL PROGRESS DASHBOARD (T01) */}
      {activeTab === "goal-progress-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Sasaran", value: `${goalStats.total}`, sublabel: "Seluruh pilar" },
              {
                label: "Rata-rata Progres",
                value: `${goalStats.avg}%`,
                sublabel: "Dihitung dari data aktual",
                tone: goalStats.avg >= 70 ? "positive" : "default",
              },
              {
                label: "Sasaran Tercapai",
                value: `${goalStats.done}`,
                sublabel: "100% selesai",
                tone: goalStats.done > 0 ? "positive" : "default",
              },
              {
                label: "Berisiko",
                value: `${goalStats.atRisk}`,
                sublabel: "Perlu perhatian",
                tone: goalStats.atRisk > 0 ? "danger" : "default",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <T01SvgBarChart
                title="Distribusi Status Sasaran"
                subtitle="Jumlah target berdasarkan status pelaksanaan."
                bars={goalStats.bars}
                emptyLabel="Tambahkan sasaran di tab Goal Alignment atau SMART Goal Builder."
              />
            </div>
            <div className="lg:col-span-6">
              <T01SvgDonutChart
                title="Indeks Capaian Rata-rata"
                pct={goalStats.avg}
                centerLabel="Capaian"
                legend={[
                  { label: "Tercapai", value: `${goalStats.done}` },
                  { label: "Berisiko", value: `${goalStats.atRisk}` },
                  { label: "Total Terdaftar", value: `${goalStats.total}` },
                ]}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Pembaruan Progres Sasaran ({store.goals.length})
              </h2>
            </div>
            {store.goals.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada sasaran yang dapat dipantau.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.goals.map((g) => (
                  <div
                    key={g.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{g.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {g.pillar} · PIC {g.owner} · Tenggat {g.dueDate} · {g.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 sm:w-64 shrink-0">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={g.progressPct}
                        onChange={(e) => store.updateGoalProgress(g.id, Number(e.target.value))}
                        className="flex-1 cursor-pointer"
                      />
                      <span className="text-xs font-bold tabular-nums w-10 text-right">
                        {g.progressPct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PROJECT SCOPE CANVAS */}
      {activeTab === "project-scope-canvas" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Kanvas Tersimpan ({store.scopes.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedScopeId(null);
                  setScName("");
                  setScOwner("");
                  setScObj("");
                  setScIn("");
                  setScOut("");
                  setScDeliv("");
                  setScConst("");
                  setScStake("");
                }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                + Baru
              </button>
            </div>
            {store.scopes.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Belum ada kanvas ruang lingkup. Isi kanvas di sisi kanan lalu simpan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.scopes.map((sc) => (
                  <div
                    key={sc.id}
                    onClick={() => {
                      setSelectedScopeId(sc.id);
                      setScName(sc.projectName);
                      setScOwner(sc.owner);
                      setScObj(sc.objectives);
                      setScIn(sc.inScope);
                      setScOut(sc.outOfScope);
                      setScDeliv(sc.deliverables);
                      setScConst(sc.constraints);
                      setScStake(sc.stakeholders);
                    }}
                    className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                      selectedScopeId === sc.id ? "bg-primary/8" : "hover:bg-muted/30"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {sc.projectName}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {sc.owner} · {sc.updatedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        store.deleteScope(sc.id);
                        if (selectedScopeId === sc.id) setSelectedScopeId(null);
                      }}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus kanvas"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!scName.trim()) return;
              const id = selectedScopeId ?? uid("scope");
              store.upsertScope({
                id,
                projectName: scName.trim(),
                owner: scOwner.trim() || "Project Lead",
                objectives: scObj.trim(),
                inScope: scIn.trim(),
                outOfScope: scOut.trim(),
                deliverables: scDeliv.trim(),
                constraints: scConst.trim(),
                stakeholders: scStake.trim(),
                updatedAt: todayIso(),
              });
              setSelectedScopeId(id);
              setNotice("Project Scope Canvas berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Proyek</label>
                <input
                  type="text"
                  value={scName}
                  onChange={(e) => setScName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Project Owner / Lead</label>
                <input
                  type="text"
                  value={scOwner}
                  onChange={(e) => setScOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  1. Tujuan Proyek (Objectives)
                </label>
                <textarea
                  rows={3}
                  value={scObj}
                  onChange={(e) => setScObj(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  2. Hasil Utama (Key Deliverables)
                </label>
                <textarea
                  rows={3}
                  value={scDeliv}
                  onChange={(e) => setScDeliv(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  3. Termasuk Lingkup (In-Scope)
                </label>
                <textarea
                  rows={3}
                  value={scIn}
                  onChange={(e) => setScIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  4. Di Luar Lingkup (Out-of-Scope)
                </label>
                <textarea
                  rows={3}
                  value={scOut}
                  onChange={(e) => setScOut(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  5. Kendala &amp; Asumsi (Constraints)
                </label>
                <textarea
                  rows={3}
                  value={scConst}
                  onChange={(e) => setScConst(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  6. Pemangku Kepentingan (Stakeholders)
                </label>
                <textarea
                  rows={3}
                  value={scStake}
                  onChange={(e) => setScStake(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2 border-t border-border/60">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Kanvas
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 5: PROJECT BRIEF TEMPLATE (T02) */}
      {activeTab === "project-brief-template" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Brief Tersimpan ({store.briefs.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setBrTitle("");
                    setBrSponsor("");
                    setBrLaunch(todayIso());
                    setBrBody("");
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.briefs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada ringkasan proyek tersimpan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.briefs.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        setSelectedBriefId(b.id);
                        setBrTitle(b.title);
                        setBrSponsor(b.sponsor);
                        setBrLaunch(b.targetLaunch);
                        setBrBody(b.body);
                      }}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                        selectedBriefId === b.id ? "bg-primary/8" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{b.title}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {b.sponsor} · Target {b.targetLaunch}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteBrief(b.id);
                          if (selectedBriefId === b.id) setSelectedBriefId(null);
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus brief"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <h3 className="text-xs font-semibold text-foreground">Katalog Templat Brief</h3>
              <p className="text-[11px] text-muted-foreground">
                Klik templat untuk memuat kerangka dokumen ke editor.
              </p>
              {BRIEF_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => {
                    setSelectedBriefId(null);
                    setBrTitle(tpl.title);
                    setBrBody(tpl.body);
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
              if (!brTitle.trim() || !brBody.trim()) return;
              const id = selectedBriefId ?? uid("brief");
              store.upsertBrief({
                id,
                title: brTitle.trim(),
                sponsor: brSponsor.trim() || "Sponsor",
                targetLaunch: brLaunch,
                body: brBody.trim(),
                updatedAt: todayIso(),
              });
              setSelectedBriefId(id);
              setNotice("Project Brief berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-sm font-semibold text-foreground">Editor Project Brief</h2>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${brTitle}\n\n${brBody}`);
                    setCopiedBrief(true);
                    setTimeout(() => setCopiedBrief(false), 1800);
                  } catch {}
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                {copiedBrief ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedBrief ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Brief</label>
              <input
                type="text"
                value={brTitle}
                onChange={(e) => setBrTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Sponsor / PIC</label>
                <input
                  type="text"
                  value={brSponsor}
                  onChange={(e) => setBrSponsor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Target Peluncuran</label>
                <input
                  type="date"
                  value={brLaunch}
                  onChange={(e) => setBrLaunch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Isi Ringkasan Proyek</label>
              <textarea
                rows={11}
                value={brBody}
                onChange={(e) => setBrBody(e.target.value)}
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
                Simpan Project Brief
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 6: PORTFOLIO OVERVIEW (T01) */}
      {activeTab === "portfolio-overview" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              { label: "Total Inisiatif", value: `${portfolioStats.total}`, sublabel: "Dalam portofolio" },
              {
                label: "Sedang Aktif",
                value: `${portfolioStats.active}`,
                sublabel: "Berjalan saat ini",
                tone: portfolioStats.active > 0 ? "positive" : "default",
              },
              {
                label: "Quick Wins",
                value: `${portfolioStats.quickWins}`,
                sublabel: "Dampak tinggi · usaha rendah",
              },
              {
                label: "Selesai",
                value: `${portfolioStats.completed}`,
                sublabel: "Tuntas dieksekusi",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Inisiatif per Status"
                  bars={portfolioStats.bars}
                  emptyLabel="Tambahkan inisiatif proyek di panel kanan."
                />
                <T01SvgDonutChart
                  title="Rasio Eksekusi Portofolio"
                  pct={portfolioStats.activePct}
                  centerLabel="Aktif/Selesai"
                  legend={[
                    { label: "Aktif", value: `${portfolioStats.active}` },
                    { label: "Selesai", value: `${portfolioStats.completed}` },
                    { label: "Total", value: `${portfolioStats.total}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Daftar Inisiatif Portofolio ({store.initiatives.length})
                  </h2>
                </div>
                {store.initiatives.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada inisiatif portofolio tercatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.initiatives.map((i) => (
                      <div
                        key={i.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">{i.name}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {i.department} · Lead {i.lead} · {i.targetQuarter} ·{" "}
                            {getQuadrant(i.impactScore, i.effortScore)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={i.status}
                            onChange={(e) =>
                              store.updateInitiativeStatus(
                                i.id,
                                e.target.value as PortfolioStatus
                              )
                            }
                            className="px-2 py-1 rounded-lg border border-border bg-background text-[11px]"
                          >
                            <option value="Perencanaan">Perencanaan</option>
                            <option value="Aktif">Aktif</option>
                            <option value="Tertahan">Tertahan</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => store.deleteInitiative(i.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus inisiatif"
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
                  if (!pfName.trim()) return;
                  store.upsertInitiative({
                    id: uid("pf"),
                    name: pfName.trim(),
                    department: pfDept.trim() || "Lintas Fungsi",
                    lead: pfLead.trim() || "PM",
                    status: pfStatus,
                    impactScore: pfImpact,
                    effortScore: pfEffort,
                    budgetNote: pfBudget.trim(),
                    targetQuarter: pfQuarter,
                  });
                  setPfName("");
                  setPfDept("");
                  setPfLead("");
                  setPfBudget("");
                  setNotice("Inisiatif portofolio ditambahkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Inisiatif Portofolio
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Nama Inisiatif</label>
                  <input
                    type="text"
                    value={pfName}
                    onChange={(e) => setPfName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Unit / Tim</label>
                    <input
                      type="text"
                      value={pfDept}
                      onChange={(e) => setPfDept(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Lead</label>
                    <input
                      type="text"
                      value={pfLead}
                      onChange={(e) => setPfLead(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Status</label>
                    <select
                      value={pfStatus}
                      onChange={(e) => setPfStatus(e.target.value as PortfolioStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Perencanaan">Perencanaan</option>
                      <option value="Aktif">Aktif</option>
                      <option value="Tertahan">Tertahan</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Target Kuartal</label>
                    <select
                      value={pfQuarter}
                      onChange={(e) => setPfQuarter(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Q1">Q1</option>
                      <option value="Q2">Q2</option>
                      <option value="Q3">Q3</option>
                      <option value="Q4">Q4</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                      Dampak ({pfImpact}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={pfImpact}
                      onChange={(e) => setPfImpact(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                      Usaha ({pfEffort}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={pfEffort}
                      onChange={(e) => setPfEffort(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Inisiatif
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 7: PORTFOLIO PRIORITIZATION MATRIX (2×2) */}
      {activeTab === "portfolio-prioritization-matrix" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  key: "Quick Wins",
                  subtitle: "Dampak Tinggi (3–5) · Usaha Rendah (1–3) — Prioritaskan segera",
                },
                {
                  key: "Strategic Bets",
                  subtitle: "Dampak Tinggi (3–5) · Usaha Tinggi (4–5) — Rencanakan bertahap",
                },
                {
                  key: "Fill-Ins",
                  subtitle: "Dampak Rendah (1–2) · Usaha Rendah (1–3) — Eksekusi saat kapasitas luang",
                },
                {
                  key: "Reconsider",
                  subtitle: "Dampak Rendah (1–2) · Usaha Tinggi (4–5) — Tinjau ulang atau tunda",
                },
              ] as const
            ).map((q) => {
              const list = store.initiatives.filter(
                (i) => getQuadrant(i.impactScore, i.effortScore) === q.key
              );
              return (
                <section
                  key={q.key}
                  className="rounded-2xl border border-border bg-card p-5 space-y-3 min-h-[210px]"
                >
                  <div className="border-b border-border/60 pb-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-foreground">{q.key}</h2>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {list.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{q.subtitle}</p>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">
                      Belum ada inisiatif di kuadran ini. Tambahkan melalui tab Portfolio.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {list.map((i) => (
                        <div
                          key={i.id}
                          className="rounded-xl border border-border/80 bg-background/70 px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {i.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              Dampak {i.impactScore}/5 · Usaha {i.effortScore}/5 · {i.status}
                            </p>
                          </div>
                          <span className="text-[11px] font-medium text-muted-foreground shrink-0">
                            {i.targetQuarter}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkGoalsPortfolioApp;
