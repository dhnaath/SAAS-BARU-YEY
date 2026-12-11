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

export type WealthSuretyTab =
  | "compliance-records"
  | "benefit-coverage-audit"
  | "public-claims-records"
  | "policy-records"
  | "coverage-assessment"
  | "claims-management"
  | "reserve-analysis";

type ComplianceStatus = "Patuh" | "Perlu Tindakan" | "Dalam Review" | "Kedaluwarsa";
type PublicBenefitStatus = "Aktif" | "Tunggakan" | "Belum Terdaftar" | "Perlu Pembaruan";
type ClaimStage =
  | "Persiapan Dokumen"
  | "Diajukan"
  | "Verifikasi"
  | "Disetujui"
  | "Cair"
  | "Ditolak";

interface ComplianceRecord {
  id: string;
  title: string;
  regulator: string;
  docNumber: string;
  dueDate: string;
  status: ComplianceStatus;
  notes: string;
}

interface BenefitAuditItem {
  id: string;
  program: string;
  memberScope: string;
  monthlyContribution: number;
  coverageScore: number; // 0-100
  status: PublicBenefitStatus;
  gapNote: string;
}

interface PublicClaimRecord {
  id: string;
  program: string;
  claimNumber: string;
  incidentDate: string;
  claimedAmount: number;
  approvedAmount: number;
  status: "Diproses" | "Disetujui" | "Cair" | "Ditolak";
  notes: string;
}

interface InsurancePolicyRecord {
  id: string;
  policyName: string;
  insurer: string;
  category: "Kesehatan" | "Jiwa" | "Penyakit Kritis" | "Properti" | "Kendaraan";
  policyNumber: string;
  sumAssured: number;
  annualPremium: number;
  renewalDate: string;
  insuredPerson: string;
}

interface PrivateClaimCase {
  id: string;
  policyName: string;
  claimant: string;
  submittedDate: string;
  claimedAmount: number;
  stage: ClaimStage;
  notes: string;
}

interface ReserveBucket {
  id: string;
  name: string;
  tier: "Instan (Kas/Tabungan)" | "Likuid Cepat (RDPU/Deposito)" | "Cadangan Sekunder";
  balance: number;
  yieldPct: number;
}

interface WealthSuretyState {
  complianceRecords: ComplianceRecord[];
  benefitAudits: BenefitAuditItem[];
  publicClaims: PublicClaimRecord[];
  policies: InsurancePolicyRecord[];
  privateClaims: PrivateClaimCase[];
  reserveBuckets: ReserveBucket[];
  monthlyEssentialExpense: number;
  targetReserveMonths: number;
  annualIncomeRef: number;
  dependentsCount: number;

  upsertCompliance: (item: ComplianceRecord) => void;
  deleteCompliance: (id: string) => void;
  addBenefitAudit: (item: BenefitAuditItem) => void;
  deleteBenefitAudit: (id: string) => void;
  upsertPublicClaim: (item: PublicClaimRecord) => void;
  deletePublicClaim: (id: string) => void;
  upsertPolicy: (item: InsurancePolicyRecord) => void;
  deletePolicy: (id: string) => void;
  addPrivateClaim: (item: PrivateClaimCase) => void;
  updatePrivateClaimStage: (id: string, stage: ClaimStage) => void;
  deletePrivateClaim: (id: string) => void;
  addReserveBucket: (item: ReserveBucket) => void;
  deleteReserveBucket: (id: string) => void;
  setAssumptions: (patch: {
    monthlyEssentialExpense?: number;
    targetReserveMonths?: number;
    annualIncomeRef?: number;
    dependentsCount?: number;
  }) => void;
}

const useWealthSuretyStore = create<WealthSuretyState>()(
  persist(
    (set) => ({
      complianceRecords: [],
      benefitAudits: [],
      publicClaims: [],
      policies: [],
      privateClaims: [],
      reserveBuckets: [],
      monthlyEssentialExpense: 0,
      targetReserveMonths: 6,
      annualIncomeRef: 0,
      dependentsCount: 0,

      upsertCompliance: (item) =>
        set((s) => ({
          complianceRecords: s.complianceRecords.some((x) => x.id === item.id)
            ? s.complianceRecords.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.complianceRecords],
        })),
      deleteCompliance: (id) =>
        set((s) => ({
          complianceRecords: s.complianceRecords.filter((x) => x.id !== id),
        })),
      addBenefitAudit: (item) =>
        set((s) => ({ benefitAudits: [item, ...s.benefitAudits] })),
      deleteBenefitAudit: (id) =>
        set((s) => ({
          benefitAudits: s.benefitAudits.filter((x) => x.id !== id),
        })),
      upsertPublicClaim: (item) =>
        set((s) => ({
          publicClaims: s.publicClaims.some((x) => x.id === item.id)
            ? s.publicClaims.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.publicClaims],
        })),
      deletePublicClaim: (id) =>
        set((s) => ({
          publicClaims: s.publicClaims.filter((x) => x.id !== id),
        })),
      upsertPolicy: (item) =>
        set((s) => ({
          policies: s.policies.some((x) => x.id === item.id)
            ? s.policies.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.policies],
        })),
      deletePolicy: (id) =>
        set((s) => ({ policies: s.policies.filter((x) => x.id !== id) })),
      addPrivateClaim: (item) =>
        set((s) => ({ privateClaims: [item, ...s.privateClaims] })),
      updatePrivateClaimStage: (id, stage) =>
        set((s) => ({
          privateClaims: s.privateClaims.map((x) =>
            x.id === id ? { ...x, stage } : x
          ),
        })),
      deletePrivateClaim: (id) =>
        set((s) => ({
          privateClaims: s.privateClaims.filter((x) => x.id !== id),
        })),
      addReserveBucket: (item) =>
        set((s) => ({ reserveBuckets: [item, ...s.reserveBuckets] })),
      deleteReserveBucket: (id) =>
        set((s) => ({
          reserveBuckets: s.reserveBuckets.filter((x) => x.id !== id),
        })),
      setAssumptions: (patch) => set((s) => ({ ...s, ...patch })),
    }),
    {
      name: "wealth_surety_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_HEADINGS: Record<
  WealthSuretyTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "compliance-records": {
    title: "Compliance Records",
    subtitle:
      "Arsip bukti kepatuhan legal finansial, identitas perbankan, perizinan, dan tenggat pembaruan berkala.",
    templateCode: "T03 Compliance Master-Detail",
  },
  "benefit-coverage-audit": {
    title: "Benefit Coverage Audit",
    subtitle:
      "Evaluasi cakupan program perlindungan publik (BPJS Kesehatan, JHT, JP, JKM) dan celah proteksi keluarga.",
    templateCode: "T01 Protection Audit Analytics",
  },
  "public-claims-records": {
    title: "Claims Records",
    subtitle:
      "Catatan riwayat klaim jaminan sosial dan manfaat publik lengkap dengan nominal diajukan dan disetujui.",
    templateCode: "T03 Public Claims Registry",
  },
  "policy-records": {
    title: "Policy Records",
    subtitle:
      "Direktori polis asuransi pribadi (kesehatan, jiwa, penyakit kritis, properti) beserta premi dan jatuh tempo.",
    templateCode: "T03 Policy Master-Detail",
  },
  "coverage-assessment": {
    title: "Coverage Assessment",
    subtitle:
      "Ukur kecukupan uang pertanggungan jiwa dan rasio beban premi terhadap pendapatan tahunan secara objektif.",
    templateCode: "T01 Coverage Gap Analytics",
  },
  "claims-management": {
    title: "Claims Management",
    subtitle:
      "Kelola alur penyelesaian klaim asuransi swasta dari pengumpulan dokumen hingga pencairan dana.",
    templateCode: "T03 Claims Workflow Pipeline",
  },
  "reserve-analysis": {
    title: "Reserve Analysis",
    subtitle:
      "Analisis ketahanan dana darurat, runway bulanan berdasarkan likuiditas, serta uji ketahanan skenario krisis.",
    templateCode: "T01 Liquidity Stress Analytics",
  },
};

const CLAIM_STAGES: ClaimStage[] = [
  "Persiapan Dokumen",
  "Diajukan",
  "Verifikasi",
  "Disetujui",
  "Cair",
  "Ditolak",
];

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

export interface WealthSuretySuiteAppProps {
  activeTab: WealthSuretyTab;
  onChangeTab: (tab: WealthSuretyTab) => void;
  onBackToHub: () => void;
}

export function WealthSuretySuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthSuretySuiteAppProps) {
  const store = useWealthSuretyStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Compliance form state
  const [compSearch, setCompSearch] = useState("");
  const [compStatusFilter, setCompStatusFilter] = useState("ALL");
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [isCreatingComp, setIsCreatingComp] = useState(false);
  const [compTitle, setCompTitle] = useState("");
  const [compReg, setCompReg] = useState("");
  const [compDoc, setCompDoc] = useState("");
  const [compDue, setCompDue] = useState(todayIso());
  const [compStatus, setCompStatus] = useState<ComplianceStatus>("Patuh");
  const [compNotes, setCompNotes] = useState("");

  // Benefit audit form
  const [baProgram, setBaProgram] = useState("");
  const [baScope, setBaScope] = useState("");
  const [baContrib, setBaContrib] = useState("");
  const [baScore, setBaScore] = useState("80");
  const [baStatus, setBaStatus] = useState<PublicBenefitStatus>("Aktif");
  const [baGap, setBaGap] = useState("");

  // Public claims state
  const [pcSearch, setPcSearch] = useState("");
  const [selectedPcId, setSelectedPcId] = useState<string | null>(null);
  const [isCreatingPc, setIsCreatingPc] = useState(false);
  const [pcProgram, setPcProgram] = useState("");
  const [pcNumber, setPcNumber] = useState("");
  const [pcDate, setPcDate] = useState(todayIso());
  const [pcClaimed, setPcClaimed] = useState("");
  const [pcApproved, setPcApproved] = useState("");
  const [pcStatus, setPcStatus] = useState<PublicClaimRecord["status"]>("Diproses");
  const [pcNotes, setPcNotes] = useState("");

  // Policy records state
  const [polSearch, setPolSearch] = useState("");
  const [polCatFilter, setPolCatFilter] = useState("ALL");
  const [selectedPolId, setSelectedPolId] = useState<string | null>(null);
  const [isCreatingPol, setIsCreatingPol] = useState(false);
  const [polName, setPolName] = useState("");
  const [polInsurer, setPolInsurer] = useState("");
  const [polCat, setPolCat] = useState<InsurancePolicyRecord["category"]>("Kesehatan");
  const [polNum, setPolNum] = useState("");
  const [polSum, setPolSum] = useState("");
  const [polPrem, setPolPrem] = useState("");
  const [polRenew, setPolRenew] = useState(todayIso());
  const [polPerson, setPolPerson] = useState("");

  // Private claim workflow form
  const [clPolicy, setClPolicy] = useState("");
  const [clClaimant, setClClaimant] = useState("");
  const [clDate, setClDate] = useState(todayIso());
  const [clAmount, setClAmount] = useState("");
  const [clStage, setClStage] = useState<ClaimStage>("Persiapan Dokumen");
  const [clNotes, setClNotes] = useState("");

  // Reserve bucket form
  const [rbName, setRbName] = useState("");
  const [rbTier, setRbTier] = useState<ReserveBucket["tier"]>("Instan (Kas/Tabungan)");
  const [rbBalance, setRbBalance] = useState("");
  const [rbYield, setRbYield] = useState("0");
  const [crisisExpenseIncreasePct, setCrisisExpenseIncreasePct] = useState(20);

  const shellSections = useMemo(
    () => [
      {
        id: "compliance-records",
        label: `Compliance (${store.complianceRecords.length})`,
        active: activeTab === "compliance-records",
        onSelect: () => onChangeTab("compliance-records"),
      },
      {
        id: "benefit-coverage-audit",
        label: `Benefit Audit (${store.benefitAudits.length})`,
        active: activeTab === "benefit-coverage-audit",
        onSelect: () => onChangeTab("benefit-coverage-audit"),
      },
      {
        id: "public-claims-records",
        label: `Public Claims (${store.publicClaims.length})`,
        active: activeTab === "public-claims-records",
        onSelect: () => onChangeTab("public-claims-records"),
      },
      {
        id: "policy-records",
        label: `Policies (${store.policies.length})`,
        active: activeTab === "policy-records",
        onSelect: () => onChangeTab("policy-records"),
      },
      {
        id: "coverage-assessment",
        label: "Coverage Gap",
        active: activeTab === "coverage-assessment",
        onSelect: () => onChangeTab("coverage-assessment"),
      },
      {
        id: "claims-management",
        label: `Claims Flow (${store.privateClaims.length})`,
        active: activeTab === "claims-management",
        onSelect: () => onChangeTab("claims-management"),
      },
      {
        id: "reserve-analysis",
        label: "Reserve Analysis",
        active: activeTab === "reserve-analysis",
        onSelect: () => onChangeTab("reserve-analysis"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.complianceRecords.length,
      store.benefitAudits.length,
      store.publicClaims.length,
      store.policies.length,
      store.privateClaims.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "compliance-records", label: "Compliance", count: store.complianceRecords.length },
      { id: "benefit-coverage-audit", label: "Benefit Audit", count: store.benefitAudits.length },
      { id: "public-claims-records", label: "Public Claims", count: store.publicClaims.length },
      { id: "policy-records", label: "Policies", count: store.policies.length },
      { id: "coverage-assessment", label: "Coverage" },
      { id: "claims-management", label: "Claims", count: store.privateClaims.length },
      { id: "reserve-analysis", label: "Reserves" },
    ],
    [
      store.complianceRecords.length,
      store.benefitAudits.length,
      store.publicClaims.length,
      store.policies.length,
      store.privateClaims.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      complianceRecords: store.complianceRecords,
      benefitAudits: store.benefitAudits,
      publicClaims: store.publicClaims,
      policies: store.policies,
      privateClaims: store.privateClaims,
      reserveBuckets: store.reserveBuckets,
      assumptions: {
        monthlyEssentialExpense: store.monthlyEssentialExpense,
        targetReserveMonths: store.targetReserveMonths,
        annualIncomeRef: store.annualIncomeRef,
        dependentsCount: store.dependentsCount,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-surety-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredComp = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    return store.complianceRecords.filter((c) => {
      if (compStatusFilter !== "ALL" && c.status !== compStatusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.regulator.toLowerCase().includes(q) ||
        c.docNumber.toLowerCase().includes(q)
      );
    });
  }, [store.complianceRecords, compSearch, compStatusFilter]);

  const filteredPublicClaims = useMemo(() => {
    const q = pcSearch.trim().toLowerCase();
    return store.publicClaims.filter((c) => {
      if (!q) return true;
      return (
        c.program.toLowerCase().includes(q) ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
      );
    });
  }, [store.publicClaims, pcSearch]);

  const filteredPolicies = useMemo(() => {
    const q = polSearch.trim().toLowerCase();
    return store.policies.filter((p) => {
      if (polCatFilter !== "ALL" && p.category !== polCatFilter) return false;
      if (!q) return true;
      return (
        p.policyName.toLowerCase().includes(q) ||
        p.insurer.toLowerCase().includes(q) ||
        p.policyNumber.toLowerCase().includes(q)
      );
    });
  }, [store.policies, polSearch, polCatFilter]);

  // Coverage analytics
  const coverageStats = useMemo(() => {
    const totalAnnualPremium = store.policies.reduce((s, p) => s + p.annualPremium, 0);
    const totalLifeSum = store.policies
      .filter((p) => p.category === "Jiwa")
      .reduce((s, p) => s + p.sumAssured, 0);
    const totalHealthSum = store.policies
      .filter((p) => p.category === "Kesehatan" || p.category === "Penyakit Kritis")
      .reduce((s, p) => s + p.sumAssured, 0);
    const recommendedLife =
      store.annualIncomeRef > 0
        ? store.annualIncomeRef * Math.max(5, Math.min(10, 5 + store.dependentsCount))
        : 0;
    const lifeCoveragePct =
      recommendedLife > 0 ? Math.min(100, Math.round((totalLifeSum / recommendedLife) * 100)) : 0;
    const premiumToIncomePct =
      store.annualIncomeRef > 0
        ? Math.round((totalAnnualPremium / store.annualIncomeRef) * 1000) / 10
        : 0;
    return {
      totalAnnualPremium,
      totalLifeSum,
      totalHealthSum,
      recommendedLife,
      lifeCoveragePct,
      premiumToIncomePct,
    };
  }, [store.policies, store.annualIncomeRef, store.dependentsCount]);

  // Reserve analytics
  const reserveStats = useMemo(() => {
    const totalReserve = store.reserveBuckets.reduce((s, b) => s + b.balance, 0);
    const targetAmount = store.monthlyEssentialExpense * store.targetReserveMonths;
    const runwayMonths =
      store.monthlyEssentialExpense > 0
        ? Math.round((totalReserve / store.monthlyEssentialExpense) * 10) / 10
        : 0;
    const crisisMonthly =
      store.monthlyEssentialExpense * (1 + crisisExpenseIncreasePct / 100);
    const crisisRunway =
      crisisMonthly > 0 ? Math.round((totalReserve / crisisMonthly) * 10) / 10 : 0;
    const readinessPct =
      targetAmount > 0 ? Math.min(100, Math.round((totalReserve / targetAmount) * 100)) : 0;
    const tiers: ReserveBucket["tier"][] = [
      "Instan (Kas/Tabungan)",
      "Likuid Cepat (RDPU/Deposito)",
      "Cadangan Sekunder",
    ];
    const bars = tiers.map((tier) => {
      const val = store.reserveBuckets
        .filter((b) => b.tier === tier)
        .reduce((s, b) => s + b.balance, 0);
      return {
        label: tier.split(" ")[0],
        value: val,
        displayValue: fmtIdr(val),
      };
    });
    return { totalReserve, targetAmount, runwayMonths, crisisRunway, readinessPct, bars };
  }, [
    store.reserveBuckets,
    store.monthlyEssentialExpense,
    store.targetReserveMonths,
    crisisExpenseIncreasePct,
  ]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthSuretyTab)}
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
            title="Ekspor JSON Surety Suite"
            aria-label="Ekspor JSON Surety Suite"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Surety"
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

      {/* TAB 1: COMPLIANCE RECORDS */}
      {activeTab === "compliance-records" && (
        <T03MasterDetailShell
          items={filteredComp}
          selectedId={selectedCompId}
          onSelect={(id) => {
            setIsCreatingComp(false);
            setSelectedCompId(id);
          }}
          searchQuery={compSearch}
          onSearchChange={setCompSearch}
          searchPlaceholder="Cari dokumen, regulator, atau nomor registrasi..."
          filterSlot={
            <select
              value={compStatusFilter}
              onChange={(e) => setCompStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Patuh">Patuh</option>
              <option value="Perlu Tindakan">Perlu Tindakan</option>
              <option value="Dalam Review">Dalam Review</option>
              <option value="Kedaluwarsa">Kedaluwarsa</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingComp(true);
            setSelectedCompId(null);
          }}
          newLabel="Tambah Catatan"
          emptyTitle="Belum ada catatan kepatuhan"
          emptyDesc="Simpan arsip NPWP, KYC perbankan, izin usaha, atau pemenuhan regulasi beserta tenggat pembaruannya."
          renderRow={(item) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {item.regulator} · No. {item.docNumber || "-"} · Tenggat {item.dueDate}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {item.status}
              </span>
            </div>
          )}
          renderInspector={(item) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {item.regulator} · {item.status} · Tenggat {item.dueDate}
                </p>
              </div>
              <div className="space-y-2 text-xs">
                <p>
                  <span className="text-muted-foreground">Nomor Dokumen: </span>
                  <span className="font-medium text-foreground tabular-nums">
                    {item.docNumber || "-"}
                  </span>
                </p>
                <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {item.notes || "Tidak ada catatan tambahan."}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border/60">
                <select
                  value={item.status}
                  onChange={(e) =>
                    store.upsertCompliance({
                      ...item,
                      status: e.target.value as ComplianceStatus,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
                >
                  <option value="Patuh">Patuh</option>
                  <option value="Perlu Tindakan">Perlu Tindakan</option>
                  <option value="Dalam Review">Dalam Review</option>
                  <option value="Kedaluwarsa">Kedaluwarsa</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteCompliance(item.id);
                    setSelectedCompId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingComp}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!compTitle.trim()) return;
                const rec: ComplianceRecord = {
                  id: uid("comp"),
                  title: compTitle.trim(),
                  regulator: compReg.trim() || "Umum",
                  docNumber: compDoc.trim(),
                  dueDate: compDue,
                  status: compStatus,
                  notes: compNotes.trim(),
                };
                store.upsertCompliance(rec);
                setSelectedCompId(rec.id);
                setIsCreatingComp(false);
                setCompTitle("");
                setCompReg("");
                setCompDoc("");
                setCompNotes("");
                setNotice("Catatan kepatuhan disimpan.");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Catatan Kepatuhan Baru</h3>
              <input
                value={compTitle}
                onChange={(e) => setCompTitle(e.target.value)}
                placeholder="Nama kewajiban / dokumen (mis. Pembaruan KYC Bank)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={compReg}
                  onChange={(e) => setCompReg(e.target.value)}
                  placeholder="Lembaga / Regulator"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  value={compDoc}
                  onChange={(e) => setCompDoc(e.target.value)}
                  placeholder="Nomor referensi"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={compDue}
                  onChange={(e) => setCompDue(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <select
                  value={compStatus}
                  onChange={(e) => setCompStatus(e.target.value as ComplianceStatus)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Patuh">Patuh</option>
                  <option value="Perlu Tindakan">Perlu Tindakan</option>
                  <option value="Dalam Review">Dalam Review</option>
                  <option value="Kedaluwarsa">Kedaluwarsa</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={compNotes}
                onChange={(e) => setCompNotes(e.target.value)}
                placeholder="Catatan pemenuhan atau lokasi arsip fisik/digital"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingComp(false)}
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

      {/* TAB 2: BENEFIT COVERAGE AUDIT */}
      {activeTab === "benefit-coverage-audit" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Program Terdata",
                value: String(store.benefitAudits.length),
                sublabel: "Program perlindungan publik",
              },
              {
                label: "Status Aktif",
                value: String(store.benefitAudits.filter((b) => b.status === "Aktif").length),
                tone: "positive",
              },
              {
                label: "Total Iuran / Bulan",
                value: fmtIdr(
                  store.benefitAudits.reduce((s, b) => s + b.monthlyContribution, 0)
                ),
              },
              {
                label: "Rata-Rata Skor Cakupan",
                value:
                  store.benefitAudits.length > 0
                    ? `${Math.round(
                        store.benefitAudits.reduce((s, b) => s + b.coverageScore, 0) /
                          store.benefitAudits.length
                      )}%`
                    : "0%",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!baProgram.trim()) return;
                store.addBenefitAudit({
                  id: uid("ba"),
                  program: baProgram.trim(),
                  memberScope: baScope.trim() || "Pribadi",
                  monthlyContribution: Math.max(0, Number(baContrib) || 0),
                  coverageScore: Math.min(100, Math.max(0, Number(baScore) || 0)),
                  status: baStatus,
                  gapNote: baGap.trim(),
                });
                setBaProgram("");
                setBaScope("");
                setBaContrib("");
                setBaGap("");
                setNotice("Item audit perlindungan publik ditambahkan.");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Evaluasi Program Publik
              </h2>
              <input
                value={baProgram}
                onChange={(e) => setBaProgram(e.target.value)}
                placeholder="Nama program (mis. BPJS Kesehatan, BPJS JHT, JKP)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={baScope}
                  onChange={(e) => setBaScope(e.target.value)}
                  placeholder="Cakupan anggota"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={baContrib}
                  onChange={(e) => setBaContrib(e.target.value)}
                  placeholder="Iuran / bulan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={baScore}
                  onChange={(e) => setBaScore(e.target.value)}
                  placeholder="Skor cakupan (0-100)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <select
                  value={baStatus}
                  onChange={(e) => setBaStatus(e.target.value as PublicBenefitStatus)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Tunggakan">Tunggakan</option>
                  <option value="Belum Terdaftar">Belum Terdaftar</option>
                  <option value="Perlu Pembaruan">Perlu Pembaruan</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={baGap}
                onChange={(e) => setBaGap(e.target.value)}
                placeholder="Catatan celah manfaat atau tindakan lanjutan"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Simpan Evaluasi
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <T01SvgBarChart
                title="Skor Cakupan per Program (%)"
                bars={store.benefitAudits.map((b) => ({
                  label: b.program.slice(0, 12),
                  value: b.coverageScore,
                  displayValue: `${b.coverageScore}%`,
                }))}
                emptyLabel="Belum ada program jaminan publik dievaluasi. Tambahkan program di panel kiri."
              />
              {store.benefitAudits.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.benefitAudits.map((b) => (
                    <div key={b.id} className="px-4 py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{b.program}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {b.memberScope} · {b.status} · Iuran {fmtIdr(b.monthlyContribution)}/bln · Skor {b.coverageScore}%
                        </p>
                        {b.gapNote && (
                          <p className="text-xs text-muted-foreground mt-1">{b.gapNote}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteBenefitAudit(b.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus audit"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PUBLIC CLAIMS RECORDS */}
      {activeTab === "public-claims-records" && (
        <T03MasterDetailShell
          items={filteredPublicClaims}
          selectedId={selectedPcId}
          onSelect={(id) => {
            setIsCreatingPc(false);
            setSelectedPcId(id);
          }}
          searchQuery={pcSearch}
          onSearchChange={setPcSearch}
          searchPlaceholder="Cari program atau nomor klaim..."
          onNewClick={() => {
            setIsCreatingPc(true);
            setSelectedPcId(null);
          }}
          newLabel="Catat Klaim Publik"
          emptyTitle="Belum ada catatan klaim publik"
          emptyDesc="Dokumentasikan pengajuan klaim jaminan sosial atau manfaat publik beserta nominal yang disetujui."
          renderRow={(c) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{c.program}</p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  No. {c.claimNumber || "-"} · {c.incidentDate} · Diajukan {fmtIdr(c.claimedAmount)}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">{c.status}</span>
            </div>
          )}
          renderInspector={(c) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{c.program}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Klaim {c.claimNumber || "-"} · {c.incidentDate} · {c.status}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Diajukan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(c.claimedAmount)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Disetujui</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(c.approvedAmount)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                {c.notes || "Tidak ada catatan tambahan."}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deletePublicClaim(c.id);
                    setSelectedPcId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Catatan
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingPc}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!pcProgram.trim()) return;
                const rec: PublicClaimRecord = {
                  id: uid("pclaim"),
                  program: pcProgram.trim(),
                  claimNumber: pcNumber.trim(),
                  incidentDate: pcDate,
                  claimedAmount: Math.max(0, Number(pcClaimed) || 0),
                  approvedAmount: Math.max(0, Number(pcApproved) || 0),
                  status: pcStatus,
                  notes: pcNotes.trim(),
                };
                store.upsertPublicClaim(rec);
                setSelectedPcId(rec.id);
                setIsCreatingPc(false);
                setPcProgram("");
                setPcNumber("");
                setPcClaimed("");
                setPcApproved("");
                setPcNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Catat Klaim Jaminan Publik</h3>
              <input
                value={pcProgram}
                onChange={(e) => setPcProgram(e.target.value)}
                placeholder="Nama program (mis. Klaim JHT / Rawat Inap BPJS)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={pcNumber}
                  onChange={(e) => setPcNumber(e.target.value)}
                  placeholder="Nomor klaim"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="date"
                  value={pcDate}
                  onChange={(e) => setPcDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={pcClaimed}
                  onChange={(e) => setPcClaimed(e.target.value)}
                  placeholder="Nominal diajukan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={pcApproved}
                  onChange={(e) => setPcApproved(e.target.value)}
                  placeholder="Nominal disetujui (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <select
                value={pcStatus}
                onChange={(e) => setPcStatus(e.target.value as PublicClaimRecord["status"])}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                <option value="Diproses">Diproses</option>
                <option value="Disetujui">Disetujui</option>
                <option value="Cair">Cair</option>
                <option value="Ditolak">Ditolak</option>
              </select>
              <textarea
                rows={2}
                value={pcNotes}
                onChange={(e) => setPcNotes(e.target.value)}
                placeholder="Catatan kelengkapan atau kronologi"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingPc(false)}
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

      {/* TAB 4: POLICY RECORDS */}
      {activeTab === "policy-records" && (
        <T03MasterDetailShell
          items={filteredPolicies}
          selectedId={selectedPolId}
          onSelect={(id) => {
            setIsCreatingPol(false);
            setSelectedPolId(id);
          }}
          searchQuery={polSearch}
          onSearchChange={setPolSearch}
          searchPlaceholder="Cari nama polis, penerbit, atau nomor polis..."
          filterSlot={
            <select
              value={polCatFilter}
              onChange={(e) => setPolCatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="Kesehatan">Kesehatan</option>
              <option value="Jiwa">Jiwa</option>
              <option value="Penyakit Kritis">Penyakit Kritis</option>
              <option value="Properti">Properti</option>
              <option value="Kendaraan">Kendaraan</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingPol(true);
            setSelectedPolId(null);
          }}
          newLabel="Tambah Polis"
          emptyTitle="Belum ada polis asuransi tercatat"
          emptyDesc="Catat polis asuransi pribadi agar uang pertanggungan, premi tahunan, dan jadwal perpanjangan terpantau rapi."
          renderRow={(p) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{p.policyName}</p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {p.category} · {p.insurer} · UP {fmtIdr(p.sumAssured)}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                {fmtIdr(p.annualPremium)}/thn
              </span>
            </div>
          )}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{p.policyName}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {p.category} · {p.insurer} · No. {p.policyNumber || "-"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Uang Pertanggungan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(p.sumAssured)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Premi Tahunan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(p.annualPremium)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Tertanggung: {p.insuredPerson || "-"} · Perpanjangan: {p.renewalDate}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deletePolicy(p.id);
                    setSelectedPolId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Polis
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingPol}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!polName.trim()) return;
                const rec: InsurancePolicyRecord = {
                  id: uid("pol"),
                  policyName: polName.trim(),
                  insurer: polInsurer.trim() || "Penerbit",
                  category: polCat,
                  policyNumber: polNum.trim(),
                  sumAssured: Math.max(0, Number(polSum) || 0),
                  annualPremium: Math.max(0, Number(polPrem) || 0),
                  renewalDate: polRenew,
                  insuredPerson: polPerson.trim(),
                };
                store.upsertPolicy(rec);
                setSelectedPolId(rec.id);
                setIsCreatingPol(false);
                setPolName("");
                setPolInsurer("");
                setPolNum("");
                setPolSum("");
                setPolPrem("");
                setPolPerson("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Polis Asuransi Baru</h3>
              <input
                value={polName}
                onChange={(e) => setPolName(e.target.value)}
                placeholder="Nama produk / polis"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={polInsurer}
                  onChange={(e) => setPolInsurer(e.target.value)}
                  placeholder="Perusahaan asuransi"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={polCat}
                  onChange={(e) =>
                    setPolCat(e.target.value as InsurancePolicyRecord["category"])
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Kesehatan">Kesehatan</option>
                  <option value="Jiwa">Jiwa</option>
                  <option value="Penyakit Kritis">Penyakit Kritis</option>
                  <option value="Properti">Properti</option>
                  <option value="Kendaraan">Kendaraan</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={polSum}
                  onChange={(e) => setPolSum(e.target.value)}
                  placeholder="Uang Pertanggungan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={polPrem}
                  onChange={(e) => setPolPrem(e.target.value)}
                  placeholder="Premi tahunan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={polNum}
                  onChange={(e) => setPolNum(e.target.value)}
                  placeholder="No. Polis"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  value={polPerson}
                  onChange={(e) => setPolPerson(e.target.value)}
                  placeholder="Tertanggung"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="date"
                  value={polRenew}
                  onChange={(e) => setPolRenew(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingPol(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Polis
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: COVERAGE ASSESSMENT */}
      {activeTab === "coverage-assessment" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Total UP Jiwa Aktif",
                value: fmtIdr(coverageStats.totalLifeSum),
                sublabel: `Rekomendasi: ${fmtIdr(coverageStats.recommendedLife)}`,
              },
              {
                label: "Total Limit Kesehatan & Kritis",
                value: fmtIdr(coverageStats.totalHealthSum),
              },
              {
                label: "Total Premi Tahunan",
                value: fmtIdr(coverageStats.totalAnnualPremium),
                sublabel: `${coverageStats.premiumToIncomePct}% dari penghasilan`,
                tone:
                  coverageStats.premiumToIncomePct > 15
                    ? "danger"
                    : coverageStats.premiumToIncomePct > 10
                      ? "warning"
                      : "default",
              },
              {
                label: "Kecukupan Proteksi Jiwa",
                value: `${coverageStats.lifeCoveragePct}%`,
                tone: coverageStats.lifeCoveragePct >= 80 ? "positive" : "warning",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Evaluasi Proteksi
              </h2>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground block">
                  Penghasilan Tahunan Bersih (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.annualIncomeRef || ""}
                  onChange={(e) =>
                    store.setAssumptions({
                      annualIncomeRef: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="Masukkan penghasilan tahunan"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground block">
                  Jumlah Tanggungan Keluarga
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={store.dependentsCount}
                  onChange={(e) =>
                    store.setAssumptions({
                      dependentsCount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Acuan praktis premi asuransi murni umumnya maksimal 5%–10% dari penghasilan tahunan, dengan uang pertanggungan jiwa setara 5× hingga 10× penghasilan tahunan sesuai jumlah tanggungan.
              </p>
            </div>

            <div className="lg:col-span-7">
              <T01SvgDonutChart
                title="Rasio Kecukupan Proteksi Jiwa"
                pct={coverageStats.lifeCoveragePct}
                centerLabel="Terpenuhi"
                legend={[
                  { label: "UP Jiwa Terdaftar", value: fmtIdr(coverageStats.totalLifeSum) },
                  {
                    label: "Target Acuan UP Jiwa",
                    value: fmtIdr(coverageStats.recommendedLife),
                  },
                  {
                    label: "Selisih / Celah Proteksi",
                    value: fmtIdr(
                      Math.max(0, coverageStats.recommendedLife - coverageStats.totalLifeSum)
                    ),
                  },
                  {
                    label: "Jumlah Polis Tercatat",
                    value: `${store.policies.length} polis`,
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CLAIMS MANAGEMENT WORKFLOW */}
      {activeTab === "claims-management" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!clPolicy.trim()) return;
              store.addPrivateClaim({
                id: uid("cl"),
                policyName: clPolicy.trim(),
                claimant: clClaimant.trim() || "Pribadi",
                submittedDate: clDate,
                claimedAmount: Math.max(0, Number(clAmount) || 0),
                stage: clStage,
                notes: clNotes.trim(),
              });
              setClPolicy("");
              setClClaimant("");
              setClAmount("");
              setClNotes("");
              setNotice("Kasus klaim asuransi ditambahkan ke alur.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">Buka Kasus Klaim Baru</h2>
            <input
              value={clPolicy}
              onChange={(e) => setClPolicy(e.target.value)}
              placeholder="Nama polis / produk"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={clClaimant}
                onChange={(e) => setClClaimant(e.target.value)}
                placeholder="Tertanggung"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                type="date"
                value={clDate}
                onChange={(e) => setClDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={clAmount}
                onChange={(e) => setClAmount(e.target.value)}
                placeholder="Nominal klaim (Rp)"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <select
                value={clStage}
                onChange={(e) => setClStage(e.target.value as ClaimStage)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                {CLAIM_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={clNotes}
              onChange={(e) => setClNotes(e.target.value)}
              placeholder="Kelengkapan berkas medis/kuitansi"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Tambah Kasus Klaim
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Alur Penyelesaian Klaim ({store.privateClaims.length})
              </h2>
            </div>
            {store.privateClaims.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada kasus klaim aktif. Buka kasus klaim baru di panel kiri untuk melacak statusnya.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.privateClaims.map((c) => (
                  <div
                    key={c.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{c.policyName}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {c.claimant} · {c.submittedDate} · {fmtIdr(c.claimedAmount)}
                      </p>
                      {c.notes && (
                        <p className="text-xs text-muted-foreground mt-0.5">{c.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={c.stage}
                        onChange={(e) =>
                          store.updatePrivateClaimStage(c.id, e.target.value as ClaimStage)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                      >
                        {CLAIM_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => store.deletePrivateClaim(c.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus klaim"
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

      {/* TAB 7: RESERVE ANALYSIS */}
      {activeTab === "reserve-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Total Cadangan Likuid",
                value: fmtIdr(reserveStats.totalReserve),
                sublabel: `Target ${store.targetReserveMonths} bulan: ${fmtIdr(reserveStats.targetAmount)}`,
              },
              {
                label: "Runway Normal",
                value: `${reserveStats.runwayMonths} bln`,
                tone:
                  reserveStats.runwayMonths >= store.targetReserveMonths
                    ? "positive"
                    : "warning",
              },
              {
                label: `Runway Krisis (+${crisisExpenseIncreasePct}% beban)`,
                value: `${reserveStats.crisisRunway} bln`,
              },
              {
                label: "Rasio Kecukupan",
                value: `${reserveStats.readinessPct}%`,
                tone: reserveStats.readinessPct >= 100 ? "positive" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <h2 className="text-sm font-semibold text-foreground">
                  Asumsi Pengeluaran & Uji Stres
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-muted-foreground">
                      Pengeluaran Pokok / Bln (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={store.monthlyEssentialExpense || ""}
                      onChange={(e) =>
                        store.setAssumptions({
                          monthlyEssentialExpense: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground">Target Bulan</label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={store.targetReserveMonths}
                      onChange={(e) =>
                        store.setAssumptions({
                          targetReserveMonths: Math.max(1, Number(e.target.value) || 6),
                        })
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground flex justify-between">
                    <span>Simulasi Kenaikan Biaya Darurat</span>
                    <span className="tabular-nums font-medium">+{crisisExpenseIncreasePct}%</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={crisisExpenseIncreasePct}
                    onChange={(e) => setCrisisExpenseIncreasePct(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </div>
              </div>

              <form
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rbName.trim()) return;
                  store.addReserveBucket({
                    id: uid("rb"),
                    name: rbName.trim(),
                    tier: rbTier,
                    balance: Math.max(0, Number(rbBalance) || 0),
                    yieldPct: Math.max(0, Number(rbYield) || 0),
                  });
                  setRbName("");
                  setRbBalance("");
                  setRbYield("0");
                }}
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Kantong Cadangan
                </h2>
                <input
                  value={rbName}
                  onChange={(e) => setRbName(e.target.value)}
                  placeholder="Nama rekening / instrumen (mis. Tabungan Darurat)"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={rbTier}
                  onChange={(e) => setRbTier(e.target.value as ReserveBucket["tier"])}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Instan (Kas/Tabungan)">Instan (Kas/Tabungan)</option>
                  <option value="Likuid Cepat (RDPU/Deposito)">
                    Likuid Cepat (RDPU/Deposito)
                  </option>
                  <option value="Cadangan Sekunder">Cadangan Sekunder</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={rbBalance}
                    onChange={(e) => setRbBalance(e.target.value)}
                    placeholder="Saldo saat ini (Rp)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={rbYield}
                    onChange={(e) => setRbYield(e.target.value)}
                    placeholder="Imbal hasil (%/thn)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" /> Tambah Kantong
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <T01SvgBarChart
                title="Komposisi Cadangan Berdasarkan Tingkat Likuiditas"
                bars={reserveStats.bars}
                emptyLabel="Belum ada kantong cadangan tercatat. Tambahkan instrumen cadangan di panel kiri."
              />
              {store.reserveBuckets.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.reserveBuckets.map((b) => (
                    <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{b.name}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {b.tier} · Estimasi yield {b.yieldPct}%/thn
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {fmtIdr(b.balance)}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteReserveBucket(b.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus kantong"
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
        </div>
      )}
    </div>
  );
}
