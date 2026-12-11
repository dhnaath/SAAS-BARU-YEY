import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, CheckCircle2, Circle, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WealthLegacyGovGivingTab =
  | "learning-plan"
  | "learning-records"
  | "family-asset-registry"
  | "governance-framework"
  | "governance-workflow"
  | "giving-analysis"
  | "giving-planner";

type GovStage = "Usulan" | "Kajian Dewan Keluarga" | "Disetujui" | "Diimplementasikan" | "Ditunda";

interface LearningPlanItem {
  id: string;
  topic: string;
  audience: string;
  targetDate: string;
  format: "Diskusi Keluarga" | "Buku / Bacaan" | "Kursus" | "Mentoring";
  completed: boolean;
}

interface LearningRecordItem {
  id: string;
  title: string;
  participant: string;
  completedDate: string;
  source: string;
  keyTakeaway: string;
}

interface FamilyAssetRecord {
  id: string;
  assetName: string;
  category: "Properti" | "Saham / Perusahaan" | "Rekening / Investasi" | "Logam Mulia" | "Koleksi / Lainnya";
  legalHolder: string;
  documentLocation: string;
  estimatedValue: number;
  notes: string;
}

interface GovernanceDecisionItem {
  id: string;
  title: string;
  proposer: string;
  meetingDate: string;
  stage: GovStage;
  summary: string;
}

interface GivingRecordItem {
  id: string;
  recipient: string;
  cause: "Zakat" | "Infaq / Sedekah" | "Pendidikan" | "Kesehatan" | "Kemanusiaan" | "Wakaf";
  plannedAmount: number;
  realizedAmount: number;
  date: string;
  notes: string;
}

interface WealthLegacyGovGivingState {
  learningPlans: LearningPlanItem[];
  learningRecords: LearningRecordItem[];
  familyAssets: FamilyAssetRecord[];
  completedGovGuideIds: string[];
  govDecisions: GovernanceDecisionItem[];
  givingItems: GivingRecordItem[];
  annualIncomeBasis: number;
  givingTargetPct: number;

  addLearningPlan: (item: LearningPlanItem) => void;
  toggleLearningPlan: (id: string) => void;
  deleteLearningPlan: (id: string) => void;
  upsertLearningRecord: (item: LearningRecordItem) => void;
  deleteLearningRecord: (id: string) => void;
  upsertFamilyAsset: (item: FamilyAssetRecord) => void;
  deleteFamilyAsset: (id: string) => void;
  toggleGovGuideComplete: (id: string) => void;
  addGovDecision: (item: GovernanceDecisionItem) => void;
  updateGovDecisionStage: (id: string, stage: GovStage) => void;
  deleteGovDecision: (id: string) => void;
  addGivingItem: (item: GivingRecordItem) => void;
  deleteGivingItem: (id: string) => void;
  setGivingBasis: (patch: { annualIncomeBasis?: number; givingTargetPct?: number }) => void;
}

const useWealthLegacyGovGivingStore = create<WealthLegacyGovGivingState>()(
  persist(
    (set) => ({
      learningPlans: [],
      learningRecords: [],
      familyAssets: [],
      completedGovGuideIds: [],
      govDecisions: [],
      givingItems: [],
      annualIncomeBasis: 0,
      givingTargetPct: 5,

      addLearningPlan: (item) =>
        set((s) => ({ learningPlans: [item, ...s.learningPlans] })),
      toggleLearningPlan: (id) =>
        set((s) => ({
          learningPlans: s.learningPlans.map((x) =>
            x.id === id ? { ...x, completed: !x.completed } : x
          ),
        })),
      deleteLearningPlan: (id) =>
        set((s) => ({
          learningPlans: s.learningPlans.filter((x) => x.id !== id),
        })),
      upsertLearningRecord: (item) =>
        set((s) => ({
          learningRecords: s.learningRecords.some((x) => x.id === item.id)
            ? s.learningRecords.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.learningRecords],
        })),
      deleteLearningRecord: (id) =>
        set((s) => ({
          learningRecords: s.learningRecords.filter((x) => x.id !== id),
        })),
      upsertFamilyAsset: (item) =>
        set((s) => ({
          familyAssets: s.familyAssets.some((x) => x.id === item.id)
            ? s.familyAssets.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.familyAssets],
        })),
      deleteFamilyAsset: (id) =>
        set((s) => ({
          familyAssets: s.familyAssets.filter((x) => x.id !== id),
        })),
      toggleGovGuideComplete: (id) =>
        set((s) => ({
          completedGovGuideIds: s.completedGovGuideIds.includes(id)
            ? s.completedGovGuideIds.filter((x) => x !== id)
            : [...s.completedGovGuideIds, id],
        })),
      addGovDecision: (item) =>
        set((s) => ({ govDecisions: [item, ...s.govDecisions] })),
      updateGovDecisionStage: (id, stage) =>
        set((s) => ({
          govDecisions: s.govDecisions.map((x) =>
            x.id === id ? { ...x, stage } : x
          ),
        })),
      deleteGovDecision: (id) =>
        set((s) => ({
          govDecisions: s.govDecisions.filter((x) => x.id !== id),
        })),
      addGivingItem: (item) =>
        set((s) => ({ givingItems: [item, ...s.givingItems] })),
      deleteGivingItem: (id) =>
        set((s) => ({ givingItems: s.givingItems.filter((x) => x.id !== id) })),
      setGivingBasis: (patch) => set((s) => ({ ...s, ...patch })),
    }),
    {
      name: "wealth_legacy_gov_giving_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const GOV_FRAMEWORK_LESSONS: T26LessonItem[] = [
  {
    id: "gov-charter",
    category: "Konstitusi Keluarga",
    title: "Menyusun Piagam Nilai & Konstitusi Keluarga",
    summary:
      "Piagam keluarga (family charter) menetapkan nilai inti, tujuan bersama, etika pengelolaan aset bersama, dan mekanisme penyelesaian perbedaan pendapat sebelum konflik muncul.",
    takeaway:
      "Kekayaan lintas generasi bertahan bukan karena dokumen hukum semata, melainkan kesepakatan nilai yang dipahami setiap anggota keluarga.",
    steps: [
      "Rumuskan 3–5 nilai inti keluarga terkait integritas, kerja keras, dan kepedulian sosial.",
      "Tetapkan batas jelas antara aset pribadi, aset bersama keluarga, dan aset usaha.",
      "Sepakati mekanisme pengambilan keputusan untuk transaksi bernilai besar.",
    ],
  },
  {
    id: "gov-council",
    category: "Forum Tata Kelola",
    title: "Rapat Dewan Keluarga Berkala",
    summary:
      "Pertemuan tahunan atau semesteran yang terstruktur memastikan transparansi informasi aset, kesiapan generasi penerus, serta evaluasi filantropi keluarga.",
    takeaway:
      "Catat setiap agenda, notulen, dan keputusan penting secara tertulis pada tab Governance Workflow.",
    steps: [
      "Tetapkan agenda tetap: tinjauan registri aset, pendidikan generasi penerus, dan rencana filantropi.",
      "Libatkan seluruh anggota keluarga dewasa sesuai peran masing-masing.",
      "Dokumentasikan keputusan yang disepakati beserta penanggung jawab tindak lanjutnya.",
    ],
  },
  {
    id: "gov-custody",
    category: "Pengamanan Aset",
    title: "Pemisahan Kepemilikan & Pengamanan Dokumen Legal",
    summary:
      "Registri aset keluarga yang mutakhir mencegah aset terlantar, lupa lokasi sertifikat, atau salah klaim kepemilikan saat terjadi kondisi darurat.",
    takeaway:
      "Pastikan minimal dua pihak tepercaya mengetahui lokasi penyimpanan dokumen legal utama dan daftar kontak notaris/bankir.",
    steps: [
      "Inventarisasi seluruh aset keluarga di tab Family Asset Registry.",
      "Cantumkan pemegang nama legal (atas nama siapa) dan lokasi penyimpanan fisik/brankas.",
      "Lakukan audit registri minimal sekali setahun bersamaan dengan pelaporan SPT.",
    ],
  },
];

const GOV_STAGES: GovStage[] = [
  "Usulan",
  "Kajian Dewan Keluarga",
  "Disetujui",
  "Diimplementasikan",
  "Ditunda",
];

const TAB_HEADINGS: Record<
  WealthLegacyGovGivingTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "learning-plan": {
    title: "Learning Plan",
    subtitle:
      "Susun rencana literasi finansial pribadi dan antargenerasi dengan topik, audiens, format, dan jadwal penyelesaian.",
    templateCode: "T03 Learning Roadmap",
  },
  "learning-records": {
    title: "Learning Records",
    subtitle:
      "Catat buku, kursus, atau diskusi literasi finansial yang telah selesai beserta pelajaran kunci yang diterapkan.",
    templateCode: "T03 Learning Master-Detail",
  },
  "family-asset-registry": {
    title: "Family Asset Registry",
    subtitle:
      "Registri terpusat aset keluarga lengkap dengan pemegang hak legal, lokasi penyimpanan dokumen asli, dan estimasi nilai.",
    templateCode: "T03 Asset Registry",
  },
  "governance-framework": {
    title: "Governance Framework",
    subtitle:
      "Panduan kerangka tata kelola kekayaan keluarga: konstitusi keluarga, rapat dewan keluarga, dan pengamanan legal.",
    templateCode: "T26 Governance Guide Player",
  },
  "governance-workflow": {
    title: "Governance Workflow",
    subtitle:
      "Kelola alur usulan dan keputusan tata kelola keluarga dari tahap usulan, kajian dewan, hingga implementasi.",
    templateCode: "T03 Governance Pipeline",
  },
  "giving-analysis": {
    title: "Giving Analysis",
    subtitle:
      "Analisis total kontribusi zakat, infaq, wakaf, dan filantropi terhadap target serta distribusi per bidang dampak.",
    templateCode: "T01 Philanthropy Analytics",
  },
  "giving-planner": {
    title: "Giving Planner",
    subtitle:
      "Rencanakan anggaran filantropi tahunan/bulanan berdasarkan penghasilan dan pantau realisasi penyalurannya.",
    templateCode: "T01 Philanthropy Planner",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function fmtIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export interface WealthLegacyGovernanceGivingAppProps {
  activeTab: WealthLegacyGovGivingTab;
  onChangeTab: (tab: WealthLegacyGovGivingTab) => void;
  onBackToHub: () => void;
}

export function WealthLegacyGovernanceGivingApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthLegacyGovernanceGivingAppProps) {
  const store = useWealthLegacyGovGivingStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Learning plan form
  const [lpTopic, setLpTopic] = useState("");
  const [lpAud, setLpAud] = useState("");
  const [lpDate, setLpDate] = useState(todayIso());
  const [lpFmt, setLpFmt] = useState<LearningPlanItem["format"]>("Diskusi Keluarga");

  // Learning records state
  const [lrSearch, setLrSearch] = useState("");
  const [selectedLrId, setSelectedLrId] = useState<string | null>(null);
  const [isCreatingLr, setIsCreatingLr] = useState(false);
  const [lrTitle, setLrTitle] = useState("");
  const [lrPart, setLrPart] = useState("");
  const [lrDate, setLrDate] = useState(todayIso());
  const [lrSrc, setLrSrc] = useState("");
  const [lrTake, setLrTake] = useState("");

  // Family asset registry state
  const [faSearch, setFaSearch] = useState("");
  const [selectedFaId, setSelectedFaId] = useState<string | null>(null);
  const [isCreatingFa, setIsCreatingFa] = useState(false);
  const [faName, setFaName] = useState("");
  const [faCat, setFaCat] = useState<FamilyAssetRecord["category"]>("Properti");
  const [faHolder, setFaHolder] = useState("");
  const [faLoc, setFaLoc] = useState("");
  const [faVal, setFaVal] = useState("");
  const [faNotes, setFaNotes] = useState("");

  // Governance workflow form
  const [gwTitle, setGwTitle] = useState("");
  const [gwProp, setGwProp] = useState("");
  const [gwDate, setGwDate] = useState(todayIso());
  const [gwSum, setGwSum] = useState("");

  // Giving planner form
  const [gvRec, setGvRec] = useState("");
  const [gvCause, setGvCause] = useState<GivingRecordItem["cause"]>("Zakat");
  const [gvPlan, setGvPlan] = useState("");
  const [gvReal, setGvReal] = useState("");
  const [gvDate, setGvDate] = useState(todayIso());
  const [gvNotes, setGvNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "learning-plan",
        label: `Learn Plan (${store.learningPlans.length})`,
        active: activeTab === "learning-plan",
        onSelect: () => onChangeTab("learning-plan"),
      },
      {
        id: "learning-records",
        label: `Learn Log (${store.learningRecords.length})`,
        active: activeTab === "learning-records",
        onSelect: () => onChangeTab("learning-records"),
      },
      {
        id: "family-asset-registry",
        label: `Assets (${store.familyAssets.length})`,
        active: activeTab === "family-asset-registry",
        onSelect: () => onChangeTab("family-asset-registry"),
      },
      {
        id: "governance-framework",
        label: "Framework",
        active: activeTab === "governance-framework",
        onSelect: () => onChangeTab("governance-framework"),
      },
      {
        id: "governance-workflow",
        label: `Workflow (${store.govDecisions.length})`,
        active: activeTab === "governance-workflow",
        onSelect: () => onChangeTab("governance-workflow"),
      },
      {
        id: "giving-analysis",
        label: "Giving Analysis",
        active: activeTab === "giving-analysis",
        onSelect: () => onChangeTab("giving-analysis"),
      },
      {
        id: "giving-planner",
        label: `Giving Plan (${store.givingItems.length})`,
        active: activeTab === "giving-planner",
        onSelect: () => onChangeTab("giving-planner"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.learningPlans.length,
      store.learningRecords.length,
      store.familyAssets.length,
      store.govDecisions.length,
      store.givingItems.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "learning-plan", label: "Learn Plan", count: store.learningPlans.length },
      { id: "learning-records", label: "Learn Records", count: store.learningRecords.length },
      { id: "family-asset-registry", label: "Asset Registry", count: store.familyAssets.length },
      { id: "governance-framework", label: "Gov Framework" },
      { id: "governance-workflow", label: "Gov Workflow", count: store.govDecisions.length },
      { id: "giving-analysis", label: "Giving Analysis" },
      { id: "giving-planner", label: "Giving Planner", count: store.givingItems.length },
    ],
    [
      store.learningPlans.length,
      store.learningRecords.length,
      store.familyAssets.length,
      store.govDecisions.length,
      store.givingItems.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      learningPlans: store.learningPlans,
      learningRecords: store.learningRecords,
      familyAssets: store.familyAssets,
      govDecisions: store.govDecisions,
      givingItems: store.givingItems,
      givingConfig: {
        annualIncomeBasis: store.annualIncomeBasis,
        givingTargetPct: store.givingTargetPct,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-legacy-governance-giving-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLr = useMemo(() => {
    const q = lrSearch.trim().toLowerCase();
    return store.learningRecords.filter((r) => {
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.participant.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q)
      );
    });
  }, [store.learningRecords, lrSearch]);

  const filteredFa = useMemo(() => {
    const q = faSearch.trim().toLowerCase();
    return store.familyAssets.filter((a) => {
      if (!q) return true;
      return (
        a.assetName.toLowerCase().includes(q) ||
        a.legalHolder.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [store.familyAssets, faSearch]);

  const givingStats = useMemo(() => {
    const planned = store.givingItems.reduce((s, g) => s + g.plannedAmount, 0);
    const realized = store.givingItems.reduce((s, g) => s + g.realizedAmount, 0);
    const annualTarget = Math.round(
      (store.annualIncomeBasis * store.givingTargetPct) / 100
    );
    const incomeSharePct =
      store.annualIncomeBasis > 0
        ? Math.round((realized / store.annualIncomeBasis) * 1000) / 10
        : 0;
    const causes: GivingRecordItem["cause"][] = [
      "Zakat",
      "Infaq / Sedekah",
      "Pendidikan",
      "Kesehatan",
      "Kemanusiaan",
      "Wakaf",
    ];
    const bars = causes
      .map((c) => {
        const val = store.givingItems
          .filter((g) => g.cause === c)
          .reduce((s, g) => s + g.realizedAmount, 0);
        return { label: c.split(" ")[0], value: val, displayValue: fmtIdr(val) };
      })
      .filter((b) => b.value > 0);
    return { planned, realized, annualTarget, incomeSharePct, bars };
  }, [store.givingItems, store.annualIncomeBasis, store.givingTargetPct]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthLegacyGovGivingTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Spectrum: Finance and Wealth"
            aria-label="Kembali ke Spectrum: Finance and Wealth"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Legacy Governance & Giving"
            aria-label="Ekspor JSON Legacy Governance & Giving"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Legacy Governance & Giving"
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

      {/* TAB 1: LEARNING PLAN */}
      {activeTab === "learning-plan" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!lpTopic.trim()) return;
              store.addLearningPlan({
                id: uid("lp"),
                topic: lpTopic.trim(),
                audience: lpAud.trim() || "Keluarga",
                targetDate: lpDate,
                format: lpFmt,
                completed: false,
              });
              setLpTopic("");
              setLpAud("");
              setNotice("Agenda rencana pembelajaran ditambahkan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Tambah Agenda Literasi Finansial
            </h2>
            <input
              value={lpTopic}
              onChange={(e) => setLpTopic(e.target.value)}
              placeholder="Topik (mis. Dasar Pengelolaan Uang Saku / Pajak)"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              value={lpAud}
              onChange={(e) => setLpAud(e.target.value)}
              placeholder="Peserta / Generasi target"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={lpFmt}
                onChange={(e) =>
                  setLpFmt(e.target.value as LearningPlanItem["format"])
                }
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                <option value="Diskusi Keluarga">Diskusi Keluarga</option>
                <option value="Buku / Bacaan">Buku / Bacaan</option>
                <option value="Kursus">Kursus</option>
                <option value="Mentoring">Mentoring</option>
              </select>
              <input
                type="date"
                value={lpDate}
                onChange={(e) => setLpDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Tambah Rencana
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Daftar Rencana Pembelajaran ({store.learningPlans.length})
              </h2>
            </div>
            {store.learningPlans.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada rencana pembelajaran. Susun agenda literasi finansial di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.learningPlans.map((p) => (
                  <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => store.toggleLearningPlan(p.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      {p.completed ? (
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            p.completed
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {p.topic}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {p.audience} · {p.format} · Target {p.targetDate}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteLearningPlan(p.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus rencana"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEARNING RECORDS */}
      {activeTab === "learning-records" && (
        <T03MasterDetailShell
          items={filteredLr}
          selectedId={selectedLrId}
          onSelect={(id) => {
            setIsCreatingLr(false);
            setSelectedLrId(id);
          }}
          searchQuery={lrSearch}
          onSearchChange={setLrSearch}
          searchPlaceholder="Cari judul materi, peserta, atau sumber bacaan..."
          onNewClick={() => {
            setIsCreatingLr(true);
            setSelectedLrId(null);
          }}
          newLabel="Catat Pembelajaran"
          emptyTitle="Belum ada catatan pembelajaran"
          emptyDesc="Dokumentasikan ringkasan buku, seminar, atau sesi edukasi finansial keluarga."
          renderRow={(r) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{r.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {r.participant} · {r.source} · {r.completedDate}
                </p>
              </div>
            </div>
          )}
          renderInspector={(r) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{r.title}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {r.participant} · {r.source} · {r.completedDate}
                </p>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {r.keyTakeaway || "Tidak ada catatan refleksi."}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteLearningRecord(r.id);
                    setSelectedLrId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Catatan
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingLr}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!lrTitle.trim()) return;
                const rec: LearningRecordItem = {
                  id: uid("lr"),
                  title: lrTitle.trim(),
                  participant: lrPart.trim() || "Pribadi",
                  completedDate: lrDate,
                  source: lrSrc.trim() || "Mandiri",
                  keyTakeaway: lrTake.trim(),
                };
                store.upsertLearningRecord(rec);
                setSelectedLrId(rec.id);
                setIsCreatingLr(false);
                setLrTitle("");
                setLrPart("");
                setLrSrc("");
                setLrTake("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Catatan Pembelajaran Baru</h3>
              <input
                value={lrTitle}
                onChange={(e) => setLrTitle(e.target.value)}
                placeholder="Judul buku / kursus / sesi"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={lrPart}
                  onChange={(e) => setLrPart(e.target.value)}
                  placeholder="Peserta"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="date"
                  value={lrDate}
                  onChange={(e) => setLrDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                value={lrSrc}
                onChange={(e) => setLrSrc(e.target.value)}
                placeholder="Sumber / Penulis / Penyelenggara"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <textarea
                rows={3}
                value={lrTake}
                onChange={(e) => setLrTake(e.target.value)}
                placeholder="Pelajaran utama yang ingin diwariskan atau diterapkan"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingLr(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 3: FAMILY ASSET REGISTRY */}
      {activeTab === "family-asset-registry" && (
        <T03MasterDetailShell
          items={filteredFa}
          selectedId={selectedFaId}
          onSelect={(id) => {
            setIsCreatingFa(false);
            setSelectedFaId(id);
          }}
          searchQuery={faSearch}
          onSearchChange={setFaSearch}
          searchPlaceholder="Cari nama aset, pemegang legal, atau kategori..."
          onNewClick={() => {
            setIsCreatingFa(true);
            setSelectedFaId(null);
          }}
          newLabel="Daftarkan Aset Keluarga"
          emptyTitle="Belum ada aset keluarga terdaftar"
          emptyDesc="Catat aset keluarga beserta pemegang hak legal dan lokasi penyimpanan dokumen aslinya."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{a.assetName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {a.category} · Atas nama {a.legalHolder} · Dokumen: {a.documentLocation || "-"}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(a.estimatedValue)}
              </span>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{a.assetName}</h3>
                <p className="text-xs text-muted-foreground">
                  {a.category} · Pemegang Legal: {a.legalHolder}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 p-3 text-xs space-y-1">
                <p className="text-muted-foreground">Estimasi Nilai</p>
                <p className="text-base font-bold text-foreground tabular-nums">
                  {fmtIdr(a.estimatedValue)}
                </p>
                <p className="text-muted-foreground pt-1">
                  Lokasi Dokumen: <span className="text-foreground">{a.documentLocation || "-"}</span>
                </p>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                {a.notes || "Tidak ada catatan tambahan."}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteFamilyAsset(a.id);
                    setSelectedFaId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus dari Registri
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingFa}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!faName.trim()) return;
                const rec: FamilyAssetRecord = {
                  id: uid("fa"),
                  assetName: faName.trim(),
                  category: faCat,
                  legalHolder: faHolder.trim() || "Keluarga",
                  documentLocation: faLoc.trim(),
                  estimatedValue: Math.max(0, Number(faVal) || 0),
                  notes: faNotes.trim(),
                };
                store.upsertFamilyAsset(rec);
                setSelectedFaId(rec.id);
                setIsCreatingFa(false);
                setFaName("");
                setFaHolder("");
                setFaLoc("");
                setFaVal("");
                setFaNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Aset Keluarga Baru</h3>
              <input
                value={faName}
                onChange={(e) => setFaName(e.target.value)}
                placeholder="Nama aset (mis. Tanah & Rumah Utama)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={faCat}
                  onChange={(e) => setFaCat(e.target.value as FamilyAssetRecord["category"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Properti">Properti</option>
                  <option value="Saham / Perusahaan">Saham / Perusahaan</option>
                  <option value="Rekening / Investasi">Rekening / Investasi</option>
                  <option value="Logam Mulia">Logam Mulia</option>
                  <option value="Koleksi / Lainnya">Koleksi / Lainnya</option>
                </select>
                <input
                  value={faHolder}
                  onChange={(e) => setFaHolder(e.target.value)}
                  placeholder="Pemegang hak legal"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={faLoc}
                  onChange={(e) => setFaLoc(e.target.value)}
                  placeholder="Lokasi dokumen asli / SDB"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={faVal}
                  onChange={(e) => setFaVal(e.target.value)}
                  placeholder="Estimasi nilai (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={faNotes}
                onChange={(e) => setFaNotes(e.target.value)}
                placeholder="Nomor SHM/akta atau catatan perwalian"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingFa(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: GOVERNANCE FRAMEWORK */}
      {activeTab === "governance-framework" && (
        <T26CoursePlayer
          lessons={GOV_FRAMEWORK_LESSONS}
          completedIds={store.completedGovGuideIds}
          onToggleComplete={store.toggleGovGuideComplete}
        />
      )}

      {/* TAB 5: GOVERNANCE WORKFLOW */}
      {activeTab === "governance-workflow" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!gwTitle.trim()) return;
              store.addGovDecision({
                id: uid("gov"),
                title: gwTitle.trim(),
                proposer: gwProp.trim() || "Dewan Keluarga",
                meetingDate: gwDate,
                stage: "Usulan",
                summary: gwSum.trim(),
              });
              setGwTitle("");
              setGwProp("");
              setGwSum("");
              setNotice("Agenda keputusan tata kelola ditambahkan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Ajukan Agenda Tata Kelola
            </h2>
            <input
              value={gwTitle}
              onChange={(e) => setGwTitle(e.target.value)}
              placeholder="Judul keputusan / kebijakan keluarga"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={gwProp}
                onChange={(e) => setGwProp(e.target.value)}
                placeholder="Pengusul"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                type="date"
                value={gwDate}
                onChange={(e) => setGwDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            </div>
            <textarea
              rows={3}
              value={gwSum}
              onChange={(e) => setGwSum(e.target.value)}
              placeholder="Ringkasan pertimbangan dan hasil musyawarah"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Tambah Agenda
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Alur Keputusan Tata Kelola ({store.govDecisions.length})
              </h2>
            </div>
            {store.govDecisions.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada keputusan tata kelola tercatat. Ajukan agenda di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.govDecisions.map((d) => (
                  <div
                    key={d.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{d.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Pengusul {d.proposer} · {d.meetingDate}
                      </p>
                      {d.summary && (
                        <p className="text-xs text-muted-foreground mt-0.5">{d.summary}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={d.stage}
                        onChange={(e) =>
                          store.updateGovDecisionStage(d.id, e.target.value as GovStage)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                      >
                        {GOV_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => store.deleteGovDecision(d.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus keputusan"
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
      )}

      {/* TAB 6: GIVING ANALYSIS */}
      {activeTab === "giving-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Realisasi Filantropi", value: fmtIdr(givingStats.realized), tone: "positive" },
              { label: "Total Rencana Penyaluran", value: fmtIdr(givingStats.planned) },
              {
                label: `Target Tahunan (${store.givingTargetPct}%)`,
                value: fmtIdr(givingStats.annualTarget),
              },
              {
                label: "Rasio terhadap Penghasilan",
                value: `${givingStats.incomeSharePct}%`,
              },
            ]}
          />
          <T01SvgBarChart
            title="Distribusi Realisasi Kontribusi per Bidang Dampak"
            bars={givingStats.bars}
            emptyLabel="Belum ada catatan kontribusi amal/filantropi. Tambahkan rencana dan realisasi di tab Giving Planner."
          />
        </div>
      )}

      {/* TAB 7: GIVING PLANNER */}
      {activeTab === "giving-planner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Target Anggaran Filantropi
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-muted-foreground">
                    Penghasilan Tahunan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={store.annualIncomeBasis || ""}
                    onChange={(e) =>
                      store.setGivingBasis({
                        annualIncomeBasis: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground">Target (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={store.givingTargetPct}
                    onChange={(e) =>
                      store.setGivingBasis({
                        givingTargetPct: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Target tahunan: <span className="font-semibold text-foreground">{fmtIdr(givingStats.annualTarget)}</span>
              </p>
            </div>

            <form
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!gvRec.trim()) return;
                store.addGivingItem({
                  id: uid("gv"),
                  recipient: gvRec.trim(),
                  cause: gvCause,
                  plannedAmount: Math.max(0, Number(gvPlan) || 0),
                  realizedAmount: Math.max(0, Number(gvReal) || 0),
                  date: gvDate,
                  notes: gvNotes.trim(),
                });
                setGvRec("");
                setGvPlan("");
                setGvReal("");
                setGvNotes("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Program Penyaluran
              </h2>
              <input
                value={gvRec}
                onChange={(e) => setGvRec(e.target.value)}
                placeholder="Lembaga / penerima manfaat"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={gvCause}
                  onChange={(e) =>
                    setGvCause(e.target.value as GivingRecordItem["cause"])
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Zakat">Zakat</option>
                  <option value="Infaq / Sedekah">Infaq / Sedekah</option>
                  <option value="Pendidikan">Pendidikan</option>
                  <option value="Kesehatan">Kesehatan</option>
                  <option value="Kemanusiaan">Kemanusiaan</option>
                  <option value="Wakaf">Wakaf</option>
                </select>
                <input
                  type="date"
                  value={gvDate}
                  onChange={(e) => setGvDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={gvPlan}
                  onChange={(e) => setGvPlan(e.target.value)}
                  placeholder="Rencana (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={gvReal}
                  onChange={(e) => setGvReal(e.target.value)}
                  placeholder="Realisasi (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                value={gvNotes}
                onChange={(e) => setGvNotes(e.target.value)}
                placeholder="Catatan bukti setor / kuitansi"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Simpan Program
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Daftar Rencana &amp; Realisasi Filantropi ({store.givingItems.length})
              </h2>
            </div>
            {store.givingItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada program filantropi direncanakan. Tambahkan lembaga atau program penyaluran di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.givingItems.map((g) => (
                  <div key={g.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{g.recipient}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {g.cause} · {g.date} · Rencana {fmtIdr(g.plannedAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {fmtIdr(g.realizedAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => store.deleteGivingItem(g.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus program"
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
      )}
    </div>
  );
}
