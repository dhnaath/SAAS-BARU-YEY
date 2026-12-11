import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Download,
  FilePlus2,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type PolicyGovernanceTab =
  | "policy-research-workspace"
  | "evidence-research-library"
  | "policy-lifecycle-workflow"
  | "policy-impact-assessment"
  | "legislative-tracker"
  | "regulatory-change-alerts";

interface PolicyBriefDoc {
  id: string;
  updatedDate: string;
  title: string;
  authorUnit: string;
  domain: string;
  problemStatement: string;
  empiricalFindings: string;
  recommendations: string;
}

interface EvidenceRecord {
  id: string;
  title: string;
  sourceInstitution: string;
  year: string;
  evidenceType:
    | "Survei Lapangan"
    | "Jurnal / Riset Akademik"
    | "Data Statistik Resmi"
    | "Studi Banding Regulasi"
    | "Evaluasi Program";
  strength: "Tinggi" | "Sedang" | "Awal";
  referenceUrl: string;
  summary: string;
}

interface PolicyProposalItem {
  id: string;
  title: string;
  ownerUnit: string;
  targetQuarter: string;
  stage:
    | "Inisiasi & Naskah"
    | "Konsultasi Publik"
    | "Harmonisasi Hukum"
    | "Pengesahan";
  notes: string;
}

interface PolicyImpactItem {
  id: string;
  policyTitle: string;
  assessedDate: string;
  economicScore: number; // 1-10
  socialScore: number; // 1-10
  environmentalScore: number; // 1-10
  complianceCostScore: number; // 1-10 (higher = lower burden)
  verdict: "Direkomendasikan" | "Revisi Minor" | "Tinjau Ulang";
  notes: string;
}

interface LegislativeBill {
  id: string;
  billCode: string;
  title: string;
  level: "UU / Nasional" | "Peraturan Pemerintah" | "Perda / Daerah" | "Peraturan Menteri";
  proposingBody: string;
  status: "Prolegnas / Draft" | "Pembahasan" | "Harmonisasi" | "Disahkan";
  lastUpdated: string;
  impactSummary: string;
}

interface RegulatoryAlertRule {
  id: string;
  sectorName: string;
  keywords: string;
  authority: string;
  cadence: "Harian" | "Mingguan" | "Bulanan";
  enabled: boolean;
}

interface RegulatoryAlertLog {
  id: string;
  date: string;
  regulationRef: string;
  sectorName: string;
  changeSummary: string;
  actionRequired: string;
}

interface PolicyGovernanceState {
  briefs: PolicyBriefDoc[];
  evidences: EvidenceRecord[];
  proposals: PolicyProposalItem[];
  impacts: PolicyImpactItem[];
  bills: LegislativeBill[];
  alertRules: RegulatoryAlertRule[];
  alertLogs: RegulatoryAlertLog[];

  upsertBrief: (item: PolicyBriefDoc) => void;
  deleteBrief: (id: string) => void;

  upsertEvidence: (item: EvidenceRecord) => void;
  deleteEvidence: (id: string) => void;

  addProposal: (item: PolicyProposalItem) => void;
  advanceProposal: (id: string, stage: PolicyProposalItem["stage"]) => void;
  deleteProposal: (id: string) => void;

  addImpact: (item: PolicyImpactItem) => void;
  deleteImpact: (id: string) => void;

  upsertBill: (item: LegislativeBill) => void;
  deleteBill: (id: string) => void;

  addAlertRule: (item: RegulatoryAlertRule) => void;
  toggleAlertRule: (id: string) => void;
  deleteAlertRule: (id: string) => void;

  addAlertLog: (item: RegulatoryAlertLog) => void;
  deleteAlertLog: (id: string) => void;
}

const usePolicyGovernanceStore = create<PolicyGovernanceState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      briefs: [],
      evidences: [],
      proposals: [],
      impacts: [],
      bills: [],
      alertRules: [],
      alertLogs: [],

      upsertBrief: (item) =>
        set((s) => ({
          briefs: s.briefs.some((b) => b.id === item.id)
            ? s.briefs.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.briefs],
        })),
      deleteBrief: (id) =>
        set((s) => ({ briefs: s.briefs.filter((b) => b.id !== id) })),

      upsertEvidence: (item) =>
        set((s) => ({
          evidences: s.evidences.some((e) => e.id === item.id)
            ? s.evidences.map((e) => (e.id === item.id ? item : e))
            : [item, ...s.evidences],
        })),
      deleteEvidence: (id) =>
        set((s) => ({ evidences: s.evidences.filter((e) => e.id !== id) })),

      addProposal: (item) =>
        set((s) => ({ proposals: [item, ...s.proposals] })),
      advanceProposal: (id, stage) =>
        set((s) => ({
          proposals: s.proposals.map((p) =>
            p.id === id ? { ...p, stage } : p
          ),
        })),
      deleteProposal: (id) =>
        set((s) => ({ proposals: s.proposals.filter((p) => p.id !== id) })),

      addImpact: (item) => set((s) => ({ impacts: [item, ...s.impacts] })),
      deleteImpact: (id) =>
        set((s) => ({ impacts: s.impacts.filter((i) => i.id !== id) })),

      upsertBill: (item) =>
        set((s) => ({
          bills: s.bills.some((b) => b.id === item.id)
            ? s.bills.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.bills],
        })),
      deleteBill: (id) =>
        set((s) => ({ bills: s.bills.filter((b) => b.id !== id) })),

      addAlertRule: (item) =>
        set((s) => ({ alertRules: [item, ...s.alertRules] })),
      toggleAlertRule: (id) =>
        set((s) => ({
          alertRules: s.alertRules.map((r) =>
            r.id === id ? { ...r, enabled: !r.enabled } : r
          ),
        })),
      deleteAlertRule: (id) =>
        set((s) => ({ alertRules: s.alertRules.filter((r) => r.id !== id) })),

      addAlertLog: (item) =>
        set((s) => ({ alertLogs: [item, ...s.alertLogs] })),
      deleteAlertLog: (id) =>
        set((s) => ({ alertLogs: s.alertLogs.filter((l) => l.id !== id) })),
    }),
    {
      name: "public_affairs_policy_governance_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const POLICY_STAGES: PolicyProposalItem["stage"][] = [
  "Inisiasi & Naskah",
  "Konsultasi Publik",
  "Harmonisasi Hukum",
  "Pengesahan",
];

const TAB_META: Record<
  PolicyGovernanceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "policy-research-workspace": {
    title: "Policy Research Workspace",
    subtitle:
      "Susun naskah kajian kebijakan publik berbasis bukti (policy brief) mulai dari rumusan masalah, temuan empiris, hingga rekomendasi.",
    templateCode: "T02 Document & Content Editor",
  },
  "evidence-research-library": {
    title: "Evidence Library",
    subtitle:
      "Repositori data statistik, studi empiris, dan literatur kebijakan untuk mendukung penyusunan naskah akademik dan rekomendasi.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "policy-lifecycle-workflow": {
    title: "Policy Lifecycle Workflow",
    subtitle:
      "Pantau siklus perumusan kebijakan publik dari tahap inisiasi, konsultasi publik, harmonisasi hukum, sampai pengesahan.",
    templateCode: "T04 Policy Pipeline Board",
  },
  "policy-impact-assessment": {
    title: "Policy Impact Assessment",
    subtitle:
      "Lakukan penilaian dampak regulasi (RIA) secara terukur lintas dimensi ekonomi, sosial, lingkungan, dan biaya kepatuhan.",
    templateCode: "T01 Analytics & Impact Scoring",
  },
  "legislative-tracker": {
    title: "Legislative Tracker",
    subtitle:
      "Pantau rancangan undang-undang, peraturan pemerintah, dan peraturan daerah beserta status pembahasan dan dampaknya.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "regulatory-change-alerts": {
    title: "Regulatory Change Alerts",
    subtitle:
      "Kelola aturan pantauan regulasi per sektor/instansi serta catat log pembaruan aturan yang memerlukan tindak lanjut kepatuhan.",
    templateCode: "T29 Watchlist Configuration & Log",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface PolicyGovernanceSuiteAppProps {
  activeTab: PolicyGovernanceTab;
  onChangeTab: (tab: PolicyGovernanceTab) => void;
  onBackToHub: () => void;
}

export function PolicyGovernanceSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PolicyGovernanceSuiteAppProps) {
  const store = usePolicyGovernanceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T02 Policy Brief Editor state
  const [editingBriefId, setEditingBriefId] = useState<string | null>(null);
  const [briefTitle, setBriefTitle] = useState("");
  const [briefAuthor, setBriefAuthor] = useState("");
  const [briefDomain, setBriefDomain] = useState("");
  const [briefProblem, setBriefProblem] = useState("");
  const [briefFindings, setBriefFindings] = useState("");
  const [briefRecs, setBriefRecs] = useState("");

  // Tab 2: T03 Evidence Library state
  const [evSearch, setEvSearch] = useState("");
  const [evFilterType, setEvFilterType] = useState("ALL");
  const [selectedEvId, setSelectedEvId] = useState<string | null>(null);
  const [isCreatingEv, setIsCreatingEv] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evSource, setEvSource] = useState("");
  const [evYear, setEvYear] = useState(String(new Date().getFullYear()));
  const [evType, setEvType] =
    useState<EvidenceRecord["evidenceType"]>("Data Statistik Resmi");
  const [evStrength, setEvStrength] =
    useState<EvidenceRecord["strength"]>("Tinggi");
  const [evUrl, setEvUrl] = useState("");
  const [evSummary, setEvSummary] = useState("");

  // Tab 3: Policy Lifecycle state
  const [propTitle, setPropTitle] = useState("");
  const [propOwner, setPropOwner] = useState("");
  const [propQuarter, setPropQuarter] = useState("Q2 2026");
  const [propNotes, setPropNotes] = useState("");

  // Tab 4: Policy Impact Assessment state
  const [impTitle, setImpTitle] = useState("");
  const [impEco, setImpEco] = useState(7);
  const [impSoc, setImpSoc] = useState(8);
  const [impEnv, setImpEnv] = useState(7);
  const [impCost, setImpCost] = useState(6);
  const [impVerdict, setImpVerdict] =
    useState<PolicyImpactItem["verdict"]>("Direkomendasikan");
  const [impNotes, setImpNotes] = useState("");

  // Tab 5: T03 Legislative Tracker state
  const [billSearch, setBillSearch] = useState("");
  const [billFilterLevel, setBillFilterLevel] = useState("ALL");
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null);
  const [isCreatingBill, setIsCreatingBill] = useState(false);
  const [billCode, setBillCode] = useState("");
  const [billTitle, setBillTitle] = useState("");
  const [billLevel, setBillLevel] =
    useState<LegislativeBill["level"]>("UU / Nasional");
  const [billBody, setBillBody] = useState("");
  const [billStatus, setBillStatus] =
    useState<LegislativeBill["status"]>("Pembahasan");
  const [billImpact, setBillImpact] = useState("");

  // Tab 6: T29 Regulatory Change Alerts state
  const [alertSection, setAlertSection] = useState("rules");
  const [ruleSector, setRuleSector] = useState("");
  const [ruleKeywords, setRuleKeywords] = useState("");
  const [ruleAuth, setRuleAuth] = useState("");
  const [ruleCadence, setRuleCadence] =
    useState<RegulatoryAlertRule["cadence"]>("Mingguan");
  const [logRef, setLogRef] = useState("");
  const [logSector, setLogSector] = useState("");
  const [logSummary, setLogSummary] = useState("");
  const [logAction, setLogAction] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "policy-research-workspace",
        label: `Policy Research (${store.briefs.length})`,
        active: activeTab === "policy-research-workspace",
        onSelect: () => onChangeTab("policy-research-workspace"),
      },
      {
        id: "evidence-research-library",
        label: `Evidence Library (${store.evidences.length})`,
        active: activeTab === "evidence-research-library",
        onSelect: () => onChangeTab("evidence-research-library"),
      },
      {
        id: "policy-lifecycle-workflow",
        label: `Policy Lifecycle (${store.proposals.length})`,
        active: activeTab === "policy-lifecycle-workflow",
        onSelect: () => onChangeTab("policy-lifecycle-workflow"),
      },
      {
        id: "policy-impact-assessment",
        label: `Impact Assessment (${store.impacts.length})`,
        active: activeTab === "policy-impact-assessment",
        onSelect: () => onChangeTab("policy-impact-assessment"),
      },
      {
        id: "legislative-tracker",
        label: `Legislative Tracker (${store.bills.length})`,
        active: activeTab === "legislative-tracker",
        onSelect: () => onChangeTab("legislative-tracker"),
      },
      {
        id: "regulatory-change-alerts",
        label: `Regulatory Alerts (${store.alertRules.length})`,
        active: activeTab === "regulatory-change-alerts",
        onSelect: () => onChangeTab("regulatory-change-alerts"),
      },
    ],
    [
      activeTab,
      store.briefs.length,
      store.evidences.length,
      store.proposals.length,
      store.impacts.length,
      store.bills.length,
      store.alertRules.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "policy-research-workspace",
        label: "Research",
        count: store.briefs.length,
      },
      {
        id: "evidence-research-library",
        label: "Evidence",
        count: store.evidences.length,
      },
      {
        id: "policy-lifecycle-workflow",
        label: "Lifecycle",
        count: store.proposals.length,
      },
      {
        id: "policy-impact-assessment",
        label: "Impact (RIA)",
        count: store.impacts.length,
      },
      {
        id: "legislative-tracker",
        label: "Legislative",
        count: store.bills.length,
      },
      {
        id: "regulatory-change-alerts",
        label: "Alerts",
        count: store.alertRules.length,
      },
    ],
    [
      store.briefs.length,
      store.evidences.length,
      store.proposals.length,
      store.impacts.length,
      store.bills.length,
      store.alertRules.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      briefs: store.briefs,
      evidences: store.evidences,
      proposals: store.proposals,
      impacts: store.impacts,
      bills: store.bills,
      alertRules: store.alertRules,
      alertLogs: store.alertLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `policy-governance-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetBriefEditor = () => {
    setEditingBriefId(null);
    setBriefTitle("");
    setBriefAuthor("");
    setBriefDomain("");
    setBriefProblem("");
    setBriefFindings("");
    setBriefRecs("");
  };

  const filteredEvidence = useMemo(() => {
    const q = evSearch.trim().toLowerCase();
    return store.evidences.filter((e) => {
      if (evFilterType !== "ALL" && e.evidenceType !== evFilterType) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.sourceInstitution.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [store.evidences, evSearch, evFilterType]);

  const filteredBills = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    return store.bills.filter((b) => {
      if (billFilterLevel !== "ALL" && b.level !== billFilterLevel) return false;
      if (!q) return true;
      return (
        b.billCode.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.proposingBody.toLowerCase().includes(q)
      );
    });
  }, [store.bills, billSearch, billFilterLevel]);

  const impactAvgBars = useMemo(() => {
    const n = store.impacts.length;
    if (n === 0) {
      return [
        { label: "Ekonomi", value: 0 },
        { label: "Sosial", value: 0 },
        { label: "Lingkungan", value: 0 },
        { label: "Kepatuhan", value: 0 },
      ];
    }
    const avg = (fn: (i: PolicyImpactItem) => number) =>
      Number((store.impacts.reduce((s, i) => s + fn(i), 0) / n).toFixed(1));
    return [
      { label: "Ekonomi", value: avg((i) => i.economicScore) },
      { label: "Sosial", value: avg((i) => i.socialScore) },
      { label: "Lingkungan", value: avg((i) => i.environmentalScore) },
      { label: "Kepatuhan", value: avg((i) => i.complianceCostScore) },
    ];
  }, [store.impacts]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PolicyGovernanceTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke MPA: Master of Public Administration"
            aria-label="Kembali ke MPA: Master of Public Administration"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Kajian Kebijakan & Legislasi"
            aria-label="Ekspor JSON Kajian Kebijakan & Legislasi"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="MPA: Master of Public Administration"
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
      {/* TAB 1: POLICY RESEARCH WORKSPACE (T02 Document Editor)            */}
      {/* ================================================================= */}
      {activeTab === "policy-research-workspace" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!briefTitle.trim()) return;
              const doc: PolicyBriefDoc = {
                id: editingBriefId ?? uid("brief"),
                updatedDate: todayIso(),
                title: briefTitle.trim(),
                authorUnit: briefAuthor.trim() || "Tim Kajian Kebijakan",
                domain: briefDomain.trim() || "Kebijakan Publik",
                problemStatement: briefProblem.trim(),
                empiricalFindings: briefFindings.trim(),
                recommendations: briefRecs.trim(),
              };
              store.upsertBrief(doc);
              setEditingBriefId(doc.id);
              setNotice("Naskah Policy Brief berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border/70 bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="size-4" />
                <span>
                  {editingBriefId ? "Menyunting Naskah Kajian" : "Naskah Kajian Baru"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetBriefEditor}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Naskah Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Naskah
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <input
                type="text"
                value={briefTitle}
                onChange={(e) => setBriefTitle(e.target.value)}
                placeholder="Judul Risalah Kebijakan (Policy Brief)..."
                className="w-full text-xl font-bold bg-transparent border-b border-border/70 pb-2 focus:outline-none focus:border-primary"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Peneliti / Unit Kerja
                  </label>
                  <input
                    type="text"
                    value={briefAuthor}
                    onChange={(e) => setBriefAuthor(e.target.value)}
                    placeholder="Nama peneliti atau divisi"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Bidang / Sektor Kebijakan
                  </label>
                  <input
                    type="text"
                    value={briefDomain}
                    onChange={(e) => setBriefDomain(e.target.value)}
                    placeholder="Contoh: Transportasi Publik / Tata Kelola Digital"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  1. Rumusan Masalah &amp; Konteks Regulasi
                </label>
                <textarea
                  rows={3}
                  value={briefProblem}
                  onChange={(e) => setBriefProblem(e.target.value)}
                  placeholder="Jelaskan celah kebijakan atau tantangan publik yang perlu diselesaikan..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  2. Temuan Empiris &amp; Analisis Bukti
                </label>
                <textarea
                  rows={4}
                  value={briefFindings}
                  onChange={(e) => setBriefFindings(e.target.value)}
                  placeholder="Rangkum data lapangan, rujukan studi, dan perbandingan opsi kebijakan..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  3. Rekomendasi Kebijakan &amp; Langkah Implementasi
                </label>
                <textarea
                  rows={4}
                  value={briefRecs}
                  onChange={(e) => setBriefRecs(e.target.value)}
                  placeholder="Tuliskan opsi rekomendasi utama, target instansi, dan estimasi dampak..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Repositori Naskah Kajian ({store.briefs.length})
            </h2>
            {store.briefs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Belum ada naskah policy brief tersimpan. Mulai menulis di editor kiri lalu klik &ldquo;Simpan Naskah&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.briefs.map((b) => (
                  <div
                    key={b.id}
                    className={`py-3 px-2 flex items-start justify-between gap-2 ${
                      editingBriefId === b.id ? "bg-primary/8 rounded-lg" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBriefId(b.id);
                        setBriefTitle(b.title);
                        setBriefAuthor(b.authorUnit);
                        setBriefDomain(b.domain);
                        setBriefProblem(b.problemStatement);
                        setBriefFindings(b.empiricalFindings);
                        setBriefRecs(b.recommendations);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-foreground truncate">
                        {b.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {b.updatedDate} · {b.domain}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteBrief(b.id);
                        if (editingBriefId === b.id) resetBriefEditor();
                      }}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus naskah"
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

      {/* ================================================================= */}
      {/* TAB 2: EVIDENCE LIBRARY (T03 Master-Detail)                       */}
      {/* ================================================================= */}
      {activeTab === "evidence-research-library" && (
        <T03MasterDetailShell
          items={filteredEvidence}
          selectedId={selectedEvId}
          onSelect={(id) => {
            setIsCreatingEv(false);
            setSelectedEvId(id);
          }}
          searchQuery={evSearch}
          onSearchChange={setEvSearch}
          searchPlaceholder="Cari judul studi, lembaga penerbit, atau ringkasan bukti..."
          filterSlot={
            <select
              value={evFilterType}
              onChange={(e) => setEvFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Jenis Bukti</option>
              <option value="Survei Lapangan">Survei Lapangan</option>
              <option value="Jurnal / Riset Akademik">
                Jurnal / Riset Akademik
              </option>
              <option value="Data Statistik Resmi">Data Statistik Resmi</option>
              <option value="Studi Banding Regulasi">
                Studi Banding Regulasi
              </option>
              <option value="Evaluasi Program">Evaluasi Program</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingEv(true);
            setSelectedEvId(null);
          }}
          newLabel="Tambah Bukti Empiris"
          emptyTitle="Belum ada rujukan bukti empiris tersimpan"
          emptyDesc="Kumpulkan data statistik resmi, hasil survei lapangan, atau jurnal akademik sebagai dasar penyusunan kebijakan."
          renderRow={(ev) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {ev.title}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {ev.sourceInstitution} · {ev.year} · {ev.evidenceType}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                Bukti {ev.strength}
              </span>
            </div>
          )}
          renderInspector={(ev) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {ev.evidenceType} · {ev.year} · Kekuatan {ev.strength}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {ev.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sumber: {ev.sourceInstitution}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                {ev.referenceUrl && (
                  <div>
                    <p className="text-muted-foreground">Referensi / Arsip</p>
                    <p className="font-medium text-foreground break-all mt-0.5">
                      {ev.referenceUrl}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-muted-foreground">Ringkasan Temuan</p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap leading-relaxed">
                    {ev.summary || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteEvidence(ev.id);
                  setSelectedEvId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Rujukan Bukti
              </button>
            </div>
          )}
          isCreating={isCreatingEv}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!evTitle.trim()) return;
                const item: EvidenceRecord = {
                  id: uid("ev"),
                  title: evTitle.trim(),
                  sourceInstitution: evSource.trim() || "Sumber Internal",
                  year: evYear.trim() || String(new Date().getFullYear()),
                  evidenceType: evType,
                  strength: evStrength,
                  referenceUrl: evUrl.trim(),
                  summary: evSummary.trim(),
                };
                store.upsertEvidence(item);
                setEvTitle("");
                setEvSource("");
                setEvUrl("");
                setEvSummary("");
                setIsCreatingEv(false);
                setSelectedEvId(item.id);
                setNotice("Bukti riset kebijakan berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Rujukan Evidence Library
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Judul Studi / Dataset
                </label>
                <input
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Contoh: Survei Akses Layanan Kesehatan Wilayah 2026"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Institusi / Sumber
                  </label>
                  <input
                    type="text"
                    value={evSource}
                    onChange={(e) => setEvSource(e.target.value)}
                    placeholder="BPS / Universitas / Dinas"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tahun
                  </label>
                  <input
                    type="text"
                    value={evYear}
                    onChange={(e) => setEvYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jenis Bukti
                  </label>
                  <select
                    value={evType}
                    onChange={(e) =>
                      setEvType(e.target.value as EvidenceRecord["evidenceType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Survei Lapangan">Survei Lapangan</option>
                    <option value="Jurnal / Riset Akademik">
                      Jurnal / Riset Akademik
                    </option>
                    <option value="Data Statistik Resmi">
                      Data Statistik Resmi
                    </option>
                    <option value="Studi Banding Regulasi">
                      Studi Banding Regulasi
                    </option>
                    <option value="Evaluasi Program">Evaluasi Program</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kualitas Bukti
                  </label>
                  <select
                    value={evStrength}
                    onChange={(e) =>
                      setEvStrength(e.target.value as EvidenceRecord["strength"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Awal">Awal</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tautan / Kode Arsip (opsional)
                </label>
                <input
                  type="text"
                  value={evUrl}
                  onChange={(e) => setEvUrl(e.target.value)}
                  placeholder="https://... atau kode arsip"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Ringkasan Temuan Utama
                </label>
                <textarea
                  rows={3}
                  value={evSummary}
                  onChange={(e) => setEvSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Bukti
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingEv(false)}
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
      {/* TAB 3: POLICY LIFECYCLE WORKFLOW (T04 4-Stage Board)              */}
      {/* ================================================================= */}
      {activeTab === "policy-lifecycle-workflow" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={POLICY_STAGES.map((stage) => ({
              label: stage,
              value: `${store.proposals.filter((p) => p.stage === stage).length}`,
              sublabel: "Usulan kebijakan",
              tone: stage === "Pengesahan" ? "positive" : "default",
            }))}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!propTitle.trim()) return;
              store.addProposal({
                id: uid("pol"),
                title: propTitle.trim(),
                ownerUnit: propOwner.trim() || "Unit Kebijakan",
                targetQuarter: propQuarter.trim() || "2026",
                stage: "Inisiasi & Naskah",
                notes: propNotes.trim(),
              });
              setPropTitle("");
              setPropNotes("");
              setNotice("Usulan kebijakan ditambahkan ke siklus perumusan.");
            }}
            className="rounded-2xl border border-border bg-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-xs text-muted-foreground mb-1">
                Judul Rancangan Kebijakan
              </label>
              <input
                type="text"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder="Contoh: Pedoman Standar Layanan Terpadu"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs text-muted-foreground mb-1">
                Unit Pengusul
              </label>
              <input
                type="text"
                value={propOwner}
                onChange={(e) => setPropOwner(e.target.value)}
                placeholder="Biro Hukum / Divisi Kebijakan"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs text-muted-foreground mb-1">
                Target &amp; Catatan
              </label>
              <input
                type="text"
                value={propNotes}
                onChange={(e) => setPropNotes(e.target.value)}
                placeholder="Target waktu / catatan kunci"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" />
                Tambah
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {POLICY_STAGES.map((stage, idx) => {
              const items = store.proposals.filter((p) => p.stage === stage);
              const next = POLICY_STAGES[idx + 1];
              return (
                <section
                  key={stage}
                  className="rounded-2xl border border-border bg-card p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-bold text-foreground">
                      {stage}
                    </h2>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-4 text-center">
                      Belum ada kebijakan di tahap ini
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-foreground">
                              {p.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => store.deleteProposal(p.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus rancangan"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {p.ownerUnit} · {p.targetQuarter}
                          </p>
                          {p.notes && (
                            <p className="text-[11px] text-muted-foreground">
                              {p.notes}
                            </p>
                          )}
                          {next && (
                            <button
                              type="button"
                              onClick={() => store.advanceProposal(p.id, next)}
                              className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-border text-[11px] font-medium hover:bg-muted cursor-pointer"
                            >
                              Pindah ke {next}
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: POLICY IMPACT ASSESSMENT (T01 RIA Analytics)               */}
      {/* ================================================================= */}
      {activeTab === "policy-impact-assessment" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Kajian RIA",
                value: `${store.impacts.length}`,
                sublabel: "Penilaian dampak tercatat",
              },
              {
                label: "Direkomendasikan",
                value: `${store.impacts.filter((i) => i.verdict === "Direkomendasikan").length}`,
                tone: "positive",
              },
              {
                label: "Perlu Revisi Minor",
                value: `${store.impacts.filter((i) => i.verdict === "Revisi Minor").length}`,
                tone: "warning",
              },
              {
                label: "Rata-rata Skor Total",
                value:
                  store.impacts.length > 0
                    ? `${(
                        store.impacts.reduce(
                          (s, i) =>
                            s +
                            i.economicScore +
                            i.socialScore +
                            i.environmentalScore +
                            i.complianceCostScore,
                          0
                        ) / store.impacts.length
                      ).toFixed(1)}/40`
                    : "—",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Rata-rata Skor Dampak Regulasi per Dimensi (Skala 1-10)"
                subtitle="Dihitung otomatis dari hasil Regulatory Impact Assessment Anda."
                bars={impactAvgBars}
                emptyLabel="Tambahkan kajian dampak kebijakan di panel kanan untuk menampilkan grafik skor per dimensi."
              />

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Daftar Hasil Penilaian Dampak ({store.impacts.length})
                  </h2>
                </div>
                {store.impacts.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada penilaian dampak regulasi (RIA) tercatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.impacts.map((imp) => {
                      const total =
                        imp.economicScore +
                        imp.socialScore +
                        imp.environmentalScore +
                        imp.complianceCostScore;
                      return (
                        <div
                          key={imp.id}
                          className="p-4 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-semibold text-foreground">
                              {imp.policyTitle}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {imp.assessedDate} · Skor {total}/40 (Ekonomi{" "}
                              {imp.economicScore} · Sosial {imp.socialScore} ·
                              Lingkungan {imp.environmentalScore} · Kepatuhan{" "}
                              {imp.complianceCostScore})
                            </p>
                            {imp.notes && (
                              <p className="text-xs text-muted-foreground">
                                {imp.notes}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-semibold text-foreground">
                              {imp.verdict}
                            </span>
                            <button
                              type="button"
                              onClick={() => store.deleteImpact(imp.id)}
                              className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                              aria-label="Hapus penilaian dampak"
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
                  if (!impTitle.trim()) return;
                  store.addImpact({
                    id: uid("ria"),
                    policyTitle: impTitle.trim(),
                    assessedDate: todayIso(),
                    economicScore: impEco,
                    socialScore: impSoc,
                    environmentalScore: impEnv,
                    complianceCostScore: impCost,
                    verdict: impVerdict,
                    notes: impNotes.trim(),
                  });
                  setImpTitle("");
                  setImpNotes("");
                  setNotice("Hasil Regulatory Impact Assessment berhasil disimpan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Formulir Regulatory Impact Assessment (RIA)
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Rancangan Kebijakan
                  </label>
                  <input
                    type="text"
                    value={impTitle}
                    onChange={(e) => setImpTitle(e.target.value)}
                    placeholder="Contoh: Aturan Retribusi Digital UMKM"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Dampak Ekonomi (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={impEco}
                      onChange={(e) => setImpEco(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Dampak Sosial (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={impSoc}
                      onChange={(e) => setImpSoc(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Dampak Lingkungan (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={impEnv}
                      onChange={(e) => setImpEnv(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Efisiensi Kepatuhan (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={impCost}
                      onChange={(e) => setImpCost(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Rekomendasi Akhir
                  </label>
                  <select
                    value={impVerdict}
                    onChange={(e) =>
                      setImpVerdict(
                        e.target.value as PolicyImpactItem["verdict"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Direkomendasikan">Direkomendasikan</option>
                    <option value="Revisi Minor">Revisi Minor</option>
                    <option value="Tinjau Ulang">Tinjau Ulang</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Analisis Risiko &amp; Mitigasi
                  </label>
                  <textarea
                    rows={2}
                    value={impNotes}
                    onChange={(e) => setImpNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Kajian Dampak
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: LEGISLATIVE TRACKER (T03 Master-Detail)                    */}
      {/* ================================================================= */}
      {activeTab === "legislative-tracker" && (
        <T03MasterDetailShell
          items={filteredBills}
          selectedId={selectedBillId}
          onSelect={(id) => {
            setIsCreatingBill(false);
            setSelectedBillId(id);
          }}
          searchQuery={billSearch}
          onSearchChange={setBillSearch}
          searchPlaceholder="Cari nomor RUU/Perda, judul regulasi, atau lembaga pengusul..."
          filterSlot={
            <select
              value={billFilterLevel}
              onChange={(e) => setBillFilterLevel(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Tingkatan</option>
              <option value="UU / Nasional">UU / Nasional</option>
              <option value="Peraturan Pemerintah">Peraturan Pemerintah</option>
              <option value="Perda / Daerah">Perda / Daerah</option>
              <option value="Peraturan Menteri">Peraturan Menteri</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingBill(true);
            setSelectedBillId(null);
          }}
          newLabel="Tambah Pantauan Regulasi"
          emptyTitle="Belum ada rancangan regulasi yang dipantau"
          emptyDesc="Catat RUU, PP, Permen, atau Raperda yang relevan beserta status pembahasan dan ringkasan dampaknya."
          renderRow={(b) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {b.billCode} · {b.title}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {b.level} · {b.proposingBody} · Update {b.lastUpdated}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {b.status}
              </span>
            </div>
          )}
          renderInspector={(b) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {b.billCode} · {b.level}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {b.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pengusul: {b.proposingBody}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <label className="block text-muted-foreground mb-1">
                    Status Legislasi
                  </label>
                  <select
                    value={b.status}
                    onChange={(e) =>
                      store.upsertBill({
                        ...b,
                        status: e.target.value as LegislativeBill["status"],
                        lastUpdated: todayIso(),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    <option value="Prolegnas / Draft">Prolegnas / Draft</option>
                    <option value="Pembahasan">Pembahasan</option>
                    <option value="Harmonisasi">Harmonisasi</option>
                    <option value="Disahkan">Disahkan</option>
                  </select>
                </div>
                <div>
                  <p className="text-muted-foreground">Ringkasan Dampak</p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap leading-relaxed">
                    {b.impactSummary || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteBill(b.id);
                  setSelectedBillId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus dari Pelacak
              </button>
            </div>
          )}
          isCreating={isCreatingBill}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!billTitle.trim()) return;
                const item: LegislativeBill = {
                  id: uid("leg"),
                  billCode: billCode.trim() || "DRAFT",
                  title: billTitle.trim(),
                  level: billLevel,
                  proposingBody: billBody.trim() || "Pemerintah / Legislatif",
                  status: billStatus,
                  lastUpdated: todayIso(),
                  impactSummary: billImpact.trim(),
                };
                store.upsertBill(item);
                setBillCode("");
                setBillTitle("");
                setBillBody("");
                setBillImpact("");
                setIsCreatingBill(false);
                setSelectedBillId(item.id);
                setNotice("Rancangan regulasi berhasil ditambahkan ke pelacak.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Rancangan Regulasi
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kode / Nomor Rancangan
                  </label>
                  <input
                    type="text"
                    value={billCode}
                    onChange={(e) => setBillCode(e.target.value)}
                    placeholder="RUU / Raperda No..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tingkatan Regulasi
                  </label>
                  <select
                    value={billLevel}
                    onChange={(e) =>
                      setBillLevel(e.target.value as LegislativeBill["level"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="UU / Nasional">UU / Nasional</option>
                    <option value="Peraturan Pemerintah">
                      Peraturan Pemerintah
                    </option>
                    <option value="Perda / Daerah">Perda / Daerah</option>
                    <option value="Peraturan Menteri">Peraturan Menteri</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Judul Rancangan Regulasi
                </label>
                <input
                  type="text"
                  value={billTitle}
                  onChange={(e) => setBillTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lembaga Pengusul
                  </label>
                  <input
                    type="text"
                    value={billBody}
                    onChange={(e) => setBillBody(e.target.value)}
                    placeholder="DPR / DPRD / Kementerian"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Status Saat Ini
                  </label>
                  <select
                    value={billStatus}
                    onChange={(e) =>
                      setBillStatus(e.target.value as LegislativeBill["status"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Prolegnas / Draft">Prolegnas / Draft</option>
                    <option value="Pembahasan">Pembahasan</option>
                    <option value="Harmonisasi">Harmonisasi</option>
                    <option value="Disahkan">Disahkan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Analisis Dampak &amp; Posisi Organisasi
                </label>
                <textarea
                  rows={3}
                  value={billImpact}
                  onChange={(e) => setBillImpact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Pantauan
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingBill(false)}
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
      {/* TAB 6: REGULATORY CHANGE ALERTS (T29 Configuration & Log)         */}
      {/* ================================================================= */}
      {activeTab === "regulatory-change-alerts" && (
        <T29ConfigShell
          sections={[
            {
              id: "rules",
              label: `Aturan Pantauan (${store.alertRules.length})`,
              desc: "Kelola kata kunci, sektor, dan frekuensi pengecekan regulasi.",
            },
            {
              id: "logs",
              label: `Log Perubahan (${store.alertLogs.length})`,
              desc: "Catat perubahan regulasi terbaru dan langkah tindak lanjut.",
            },
          ]}
          activeSectionId={alertSection}
          onSelectSection={setAlertSection}
        >
          {alertSection === "rules" ? (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!ruleSector.trim() || !ruleKeywords.trim()) return;
                  store.addAlertRule({
                    id: uid("rule"),
                    sectorName: ruleSector.trim(),
                    keywords: ruleKeywords.trim(),
                    authority: ruleAuth.trim() || "Instansi Terkait",
                    cadence: ruleCadence,
                    enabled: true,
                  });
                  setRuleSector("");
                  setRuleKeywords("");
                  setRuleAuth("");
                  setNotice("Aturan pantauan perubahan regulasi ditambahkan.");
                }}
                className="space-y-3 border-b border-border/70 pb-5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Aturan Pantauan Regulasi
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Sektor / Domain
                    </label>
                    <input
                      type="text"
                      value={ruleSector}
                      onChange={(e) => setRuleSector(e.target.value)}
                      placeholder="Contoh: Perpajakan / Perlindungan Data"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Instansi / Regulator
                    </label>
                    <input
                      type="text"
                      value={ruleAuth}
                      onChange={(e) => setRuleAuth(e.target.value)}
                      placeholder="Contoh: Kemenkeu / Pemda / OJK"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kata Kunci Pantauan
                    </label>
                    <input
                      type="text"
                      value={ruleKeywords}
                      onChange={(e) => setRuleKeywords(e.target.value)}
                      placeholder="Contoh: tarif, izin usaha, pelaporan elektronik"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Frekuensi Evaluasi
                    </label>
                    <select
                      value={ruleCadence}
                      onChange={(e) =>
                        setRuleCadence(
                          e.target.value as RegulatoryAlertRule["cadence"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Harian">Harian</option>
                      <option value="Mingguan">Mingguan</option>
                      <option value="Bulanan">Bulanan</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Simpan Aturan Pantauan
                </button>
              </form>

              {store.alertRules.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Belum ada aturan pantauan regulasi aktif.
                </p>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.alertRules.map((r) => (
                    <div
                      key={r.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {r.sectorName} · {r.authority}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Kata kunci: {r.keywords} · Evaluasi {r.cadence}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => store.toggleAlertRule(r.id)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                            r.enabled
                              ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {r.enabled ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteAlertRule(r.id)}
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
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!logRef.trim() || !logSummary.trim()) return;
                  store.addAlertLog({
                    id: uid("alog"),
                    date: todayIso(),
                    regulationRef: logRef.trim(),
                    sectorName: logSector.trim() || "Umum",
                    changeSummary: logSummary.trim(),
                    actionRequired: logAction.trim(),
                  });
                  setLogRef("");
                  setLogSector("");
                  setLogSummary("");
                  setLogAction("");
                  setNotice("Log perubahan regulasi berhasil dicatat.");
                }}
                className="space-y-3 border-b border-border/70 pb-5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Pembaruan / Peringatan Regulasi
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nomor / Referensi Aturan
                    </label>
                    <input
                      type="text"
                      value={logRef}
                      onChange={(e) => setLogRef(e.target.value)}
                      placeholder="Contoh: Permen No. 12 Tahun 2026"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Sektor Terdampak
                    </label>
                    <input
                      type="text"
                      value={logSector}
                      onChange={(e) => setLogSector(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Ringkasan Perubahan
                  </label>
                  <textarea
                    rows={2}
                    value={logSummary}
                    onChange={(e) => setLogSummary(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tindak Lanjut Kepatuhan
                  </label>
                  <input
                    type="text"
                    value={logAction}
                    onChange={(e) => setLogAction(e.target.value)}
                    placeholder="Contoh: Perbarui SOP internal sebelum akhir bulan"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Bell className="size-3.5" />
                  Catat Peringatan
                </button>
              </form>

              {store.alertLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Belum ada catatan perubahan regulasi.
                </p>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.alertLogs.map((l) => (
                    <div
                      key={l.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                          {l.regulationRef} · {l.sectorName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {l.changeSummary}
                        </p>
                        {l.actionRequired && (
                          <p className="text-[11px] text-foreground">
                            Tindak lanjut: {l.actionRequired}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteAlertLog(l.id)}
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
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}

export default PolicyGovernanceSuiteApp;
