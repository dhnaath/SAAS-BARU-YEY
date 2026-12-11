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

export type WealthFlowCashflowTab =
  | "liability-records"
  | "budget-analysis"
  | "income-forecast"
  | "account-records"
  | "cashflow-dashboard"
  | "liquidity-analysis"
  | "liquidity-forecast";

interface LiabilityRecord {
  id: string;
  name: string;
  lender: string;
  category: "KPR" | "Kendaraan" | "Kartu Kredit" | "Usaha" | "Personal";
  remainingPrincipal: number;
  monthlyInstallment: number;
  annualRatePct: number;
  maturityDate: string;
  notes: string;
}

interface BudgetVarianceItem {
  id: string;
  category: string;
  plannedAmount: number;
  actualAmount: number;
  period: string;
}

interface IncomeStreamItem {
  id: string;
  source: string;
  kind: "Aktif" | "Pasif" | "Proyek/Bonus";
  monthlyBase: number;
  annualGrowthPct: number;
  reliabilityPct: number;
}

interface AccountRecord {
  id: string;
  accountName: string;
  institution: string;
  accountType: "Tabungan" | "Giro" | "E-Wallet" | "Deposito" | "Kartu Kredit";
  currentBalance: number;
  creditLimit: number;
  isLiquid: boolean;
  notes: string;
}

interface CashflowEntry {
  id: string;
  date: string;
  title: string;
  direction: "Masuk" | "Keluar";
  category: string;
  amount: number;
}

interface WealthFlowCashflowState {
  liabilities: LiabilityRecord[];
  budgetItems: BudgetVarianceItem[];
  incomeStreams: IncomeStreamItem[];
  accounts: AccountRecord[];
  cashflows: CashflowEntry[];
  shortTermObligations: number;

  upsertLiability: (item: LiabilityRecord) => void;
  deleteLiability: (id: string) => void;
  addBudgetItem: (item: BudgetVarianceItem) => void;
  deleteBudgetItem: (id: string) => void;
  addIncomeStream: (item: IncomeStreamItem) => void;
  deleteIncomeStream: (id: string) => void;
  upsertAccount: (item: AccountRecord) => void;
  deleteAccount: (id: string) => void;
  addCashflow: (item: CashflowEntry) => void;
  deleteCashflow: (id: string) => void;
  setShortTermObligations: (amount: number) => void;
}

const useWealthFlowCashflowStore = create<WealthFlowCashflowState>()(
  persist(
    (set) => ({
      liabilities: [],
      budgetItems: [],
      incomeStreams: [],
      accounts: [],
      cashflows: [],
      shortTermObligations: 0,

      upsertLiability: (item) =>
        set((s) => ({
          liabilities: s.liabilities.some((x) => x.id === item.id)
            ? s.liabilities.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.liabilities],
        })),
      deleteLiability: (id) =>
        set((s) => ({ liabilities: s.liabilities.filter((x) => x.id !== id) })),
      addBudgetItem: (item) =>
        set((s) => ({ budgetItems: [item, ...s.budgetItems] })),
      deleteBudgetItem: (id) =>
        set((s) => ({ budgetItems: s.budgetItems.filter((x) => x.id !== id) })),
      addIncomeStream: (item) =>
        set((s) => ({ incomeStreams: [item, ...s.incomeStreams] })),
      deleteIncomeStream: (id) =>
        set((s) => ({ incomeStreams: s.incomeStreams.filter((x) => x.id !== id) })),
      upsertAccount: (item) =>
        set((s) => ({
          accounts: s.accounts.some((x) => x.id === item.id)
            ? s.accounts.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.accounts],
        })),
      deleteAccount: (id) =>
        set((s) => ({ accounts: s.accounts.filter((x) => x.id !== id) })),
      addCashflow: (item) =>
        set((s) => ({ cashflows: [item, ...s.cashflows] })),
      deleteCashflow: (id) =>
        set((s) => ({ cashflows: s.cashflows.filter((x) => x.id !== id) })),
      setShortTermObligations: (amount) =>
        set({ shortTermObligations: Math.max(0, amount) }),
    }),
    {
      name: "wealth_flow_cashflow_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_HEADINGS: Record<
  WealthFlowCashflowTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "liability-records": {
    title: "Liability Records",
    subtitle:
      "Arsip menyeluruh kewajiban finansial, sisa pokok utang, cicilan bulanan, suku bunga/margin, dan jatuh tempo.",
    templateCode: "T03 Liability Master-Detail",
  },
  "budget-analysis": {
    title: "Budget Analysis",
    subtitle:
      "Bandingkan target anggaran vs realisasi per pos pengeluaran untuk mendeteksi varians dan kebocoran kas.",
    templateCode: "T01 Budget Variance Analytics",
  },
  "income-forecast": {
    title: "Income Forecast",
    subtitle:
      "Proyeksikan arus pendapatan 12 bulan ke depan dari sumber aktif, pasif, dan proyek berdasarkan tingkat kepastian.",
    templateCode: "T01 Income Projection Model",
  },
  "account-records": {
    title: "Account Records",
    subtitle:
      "Direktori rekening bank, e-wallet, deposito, dan fasilitas kredit lengkap dengan saldo serta klasifikasi likuiditas.",
    templateCode: "T03 Account Registry",
  },
  "cashflow-dashboard": {
    title: "Cashflow Dashboard",
    subtitle:
      "Pantau arus kas masuk, arus kas keluar, surplus bersih, dan rasio tabungan dari transaksi nyata Anda.",
    templateCode: "T01 Cashflow Analytics",
  },
  "liquidity-analysis": {
    title: "Liquidity Analysis",
    subtitle:
      "Evaluasi rasio likuiditas lancar antara aset kas/setara kas dengan kewajiban jangka pendek dan beban cicilan.",
    templateCode: "T01 Liquidity Ratio Analytics",
  },
  "liquidity-forecast": {
    title: "Liquidity Forecast",
    subtitle:
      "Simulasikan saldo kas bersih 6 bulan ke depan berdasarkan saldo awal likuid, estimasi pemasukan, dan pengeluaran.",
    templateCode: "T01 6-Month Cash Runway",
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

export interface WealthFlowCashflowAppProps {
  activeTab: WealthFlowCashflowTab;
  onChangeTab: (tab: WealthFlowCashflowTab) => void;
  onBackToHub: () => void;
}

export function WealthFlowCashflowApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthFlowCashflowAppProps) {
  const store = useWealthFlowCashflowStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Liability state
  const [liabSearch, setLiabSearch] = useState("");
  const [selectedLiabId, setSelectedLiabId] = useState<string | null>(null);
  const [isCreatingLiab, setIsCreatingLiab] = useState(false);
  const [lName, setLName] = useState("");
  const [lLender, setLLender] = useState("");
  const [lCat, setLCat] = useState<LiabilityRecord["category"]>("KPR");
  const [lRem, setLRem] = useState("");
  const [lInst, setLInst] = useState("");
  const [lRate, setLRate] = useState("");
  const [lDue, setLDue] = useState(todayIso());
  const [lNotes, setLNotes] = useState("");

  // Budget form
  const [bCat, setBCat] = useState("");
  const [bPlan, setBPlan] = useState("");
  const [bAct, setBAct] = useState("");
  const [bPeriod, setBPeriod] = useState(todayIso().slice(0, 7));

  // Income forecast form
  const [incSource, setIncSource] = useState("");
  const [incKind, setIncKind] = useState<IncomeStreamItem["kind"]>("Aktif");
  const [incBase, setIncBase] = useState("");
  const [incGrowth, setIncGrowth] = useState("5");
  const [incRel, setIncRel] = useState("90");

  // Account records state
  const [accSearch, setAccSearch] = useState("");
  const [selectedAccId, setSelectedAccId] = useState<string | null>(null);
  const [isCreatingAcc, setIsCreatingAcc] = useState(false);
  const [aName, setAName] = useState("");
  const [aInst, setAInst] = useState("");
  const [aType, setAType] = useState<AccountRecord["accountType"]>("Tabungan");
  const [aBal, setABal] = useState("");
  const [aLim, setALim] = useState("");
  const [aLiquid, setALiquid] = useState(true);
  const [aNotes, setANotes] = useState("");

  // Cashflow entry form
  const [cfTitle, setCfTitle] = useState("");
  const [cfDir, setCfDir] = useState<"Masuk" | "Keluar">("Masuk");
  const [cfCat, setCfCat] = useState("");
  const [cfAmt, setCfAmt] = useState("");
  const [cfDate, setCfDate] = useState(todayIso());

  // Liquidity forecast extra simulation
  const [extraMonthlyOutflow, setExtraMonthlyOutflow] = useState(0);

  const shellSections = useMemo(
    () => [
      {
        id: "liability-records",
        label: `Liabilities (${store.liabilities.length})`,
        active: activeTab === "liability-records",
        onSelect: () => onChangeTab("liability-records"),
      },
      {
        id: "budget-analysis",
        label: `Budget (${store.budgetItems.length})`,
        active: activeTab === "budget-analysis",
        onSelect: () => onChangeTab("budget-analysis"),
      },
      {
        id: "income-forecast",
        label: `Income (${store.incomeStreams.length})`,
        active: activeTab === "income-forecast",
        onSelect: () => onChangeTab("income-forecast"),
      },
      {
        id: "account-records",
        label: `Accounts (${store.accounts.length})`,
        active: activeTab === "account-records",
        onSelect: () => onChangeTab("account-records"),
      },
      {
        id: "cashflow-dashboard",
        label: `Cashflow (${store.cashflows.length})`,
        active: activeTab === "cashflow-dashboard",
        onSelect: () => onChangeTab("cashflow-dashboard"),
      },
      {
        id: "liquidity-analysis",
        label: "Liquidity",
        active: activeTab === "liquidity-analysis",
        onSelect: () => onChangeTab("liquidity-analysis"),
      },
      {
        id: "liquidity-forecast",
        label: "Forecast",
        active: activeTab === "liquidity-forecast",
        onSelect: () => onChangeTab("liquidity-forecast"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.liabilities.length,
      store.budgetItems.length,
      store.incomeStreams.length,
      store.accounts.length,
      store.cashflows.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "liability-records", label: "Liabilities", count: store.liabilities.length },
      { id: "budget-analysis", label: "Budget", count: store.budgetItems.length },
      { id: "income-forecast", label: "Income", count: store.incomeStreams.length },
      { id: "account-records", label: "Accounts", count: store.accounts.length },
      { id: "cashflow-dashboard", label: "Cashflow", count: store.cashflows.length },
      { id: "liquidity-analysis", label: "Liquidity" },
      { id: "liquidity-forecast", label: "Forecast" },
    ],
    [
      store.liabilities.length,
      store.budgetItems.length,
      store.incomeStreams.length,
      store.accounts.length,
      store.cashflows.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      liabilities: store.liabilities,
      budgetItems: store.budgetItems,
      incomeStreams: store.incomeStreams,
      accounts: store.accounts,
      cashflows: store.cashflows,
      shortTermObligations: store.shortTermObligations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-flow-cashflow-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLiabs = useMemo(() => {
    const q = liabSearch.trim().toLowerCase();
    return store.liabilities.filter((l) => {
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.lender.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q)
      );
    });
  }, [store.liabilities, liabSearch]);

  const filteredAccs = useMemo(() => {
    const q = accSearch.trim().toLowerCase();
    return store.accounts.filter((a) => {
      if (!q) return true;
      return (
        a.accountName.toLowerCase().includes(q) ||
        a.institution.toLowerCase().includes(q) ||
        a.accountType.toLowerCase().includes(q)
      );
    });
  }, [store.accounts, accSearch]);

  const budgetStats = useMemo(() => {
    const planned = store.budgetItems.reduce((s, b) => s + b.plannedAmount, 0);
    const actual = store.budgetItems.reduce((s, b) => s + b.actualAmount, 0);
    const variance = planned - actual;
    const adherencePct =
      planned > 0 ? Math.min(100, Math.round((actual / planned) * 100)) : 0;
    return { planned, actual, variance, adherencePct };
  }, [store.budgetItems]);

  const incomeProjection = useMemo(() => {
    const monthlyExpected = store.incomeStreams.reduce(
      (s, i) => s + i.monthlyBase * (i.reliabilityPct / 100),
      0
    );
    const bars = Array.from({ length: 6 }, (_, idx) => {
      const m = idx + 1;
      const val = store.incomeStreams.reduce((s, i) => {
        const monthlyGrowthFactor = Math.pow(1 + i.annualGrowthPct / 100 / 12, m - 1);
        return s + i.monthlyBase * (i.reliabilityPct / 100) * monthlyGrowthFactor;
      }, 0);
      return {
        label: `Bln +${m}`,
        value: Math.round(val),
        displayValue: fmtIdr(Math.round(val)),
      };
    });
    const annualProjected = Math.round(
      store.incomeStreams.reduce((s, i) => {
        const avgGrowth = 1 + i.annualGrowthPct / 200;
        return s + i.monthlyBase * 12 * (i.reliabilityPct / 100) * avgGrowth;
      }, 0)
    );
    return { monthlyExpected: Math.round(monthlyExpected), annualProjected, bars };
  }, [store.incomeStreams]);

  const cashflowStats = useMemo(() => {
    const inflow = store.cashflows
      .filter((c) => c.direction === "Masuk")
      .reduce((s, c) => s + c.amount, 0);
    const outflow = store.cashflows
      .filter((c) => c.direction === "Keluar")
      .reduce((s, c) => s + c.amount, 0);
    const net = inflow - outflow;
    const savingRate = inflow > 0 ? Math.round((net / inflow) * 100) : 0;
    const totalInstallments = store.liabilities.reduce(
      (s, l) => s + l.monthlyInstallment,
      0
    );
    return { inflow, outflow, net, savingRate, totalInstallments };
  }, [store.cashflows, store.liabilities]);

  const liquidityStats = useMemo(() => {
    const liquidCash = store.accounts
      .filter((a) => a.isLiquid && a.accountType !== "Kartu Kredit")
      .reduce((s, a) => s + a.currentBalance, 0);
    const totalBalance = store.accounts
      .filter((a) => a.accountType !== "Kartu Kredit")
      .reduce((s, a) => s + a.currentBalance, 0);
    const creditUsed = store.accounts
      .filter((a) => a.accountType === "Kartu Kredit")
      .reduce((s, a) => s + a.currentBalance, 0);
    const totalShortTerm =
      store.shortTermObligations +
      creditUsed +
      store.liabilities.reduce((s, l) => s + l.monthlyInstallment, 0);
    const currentRatio =
      totalShortTerm > 0 ? Math.round((liquidCash / totalShortTerm) * 100) / 100 : 0;
    const liquidSharePct =
      totalBalance > 0 ? Math.round((liquidCash / totalBalance) * 100) : 0;

    // 6-month forecast
    const estMonthlyIn =
      incomeProjection.monthlyExpected > 0
        ? incomeProjection.monthlyExpected
        : cashflowStats.inflow;
    const estMonthlyOut =
      (budgetStats.actual > 0 ? budgetStats.actual : cashflowStats.outflow) +
      extraMonthlyOutflow;
    const monthlyNet = estMonthlyIn - estMonthlyOut;
    const forecastBars = Array.from({ length: 6 }, (_, idx) => {
      const m = idx + 1;
      const proj = Math.max(0, Math.round(liquidCash + monthlyNet * m));
      return {
        label: `Bln +${m}`,
        value: proj,
        displayValue: fmtIdr(proj),
      };
    });

    return {
      liquidCash,
      totalBalance,
      totalShortTerm,
      currentRatio,
      liquidSharePct,
      estMonthlyIn,
      estMonthlyOut,
      monthlyNet,
      forecastBars,
    };
  }, [
    store.accounts,
    store.shortTermObligations,
    store.liabilities,
    incomeProjection.monthlyExpected,
    cashflowStats.inflow,
    cashflowStats.outflow,
    budgetStats.actual,
    extraMonthlyOutflow,
  ]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthFlowCashflowTab)}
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
            title="Ekspor JSON Flow Cashflow"
            aria-label="Ekspor JSON Flow Cashflow"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Flow & Cashflow"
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

      {/* TAB 1: LIABILITY RECORDS */}
      {activeTab === "liability-records" && (
        <T03MasterDetailShell
          items={filteredLiabs}
          selectedId={selectedLiabId}
          onSelect={(id) => {
            setIsCreatingLiab(false);
            setSelectedLiabId(id);
          }}
          searchQuery={liabSearch}
          onSearchChange={setLiabSearch}
          searchPlaceholder="Cari kewajiban, kreditur, atau kategori..."
          onNewClick={() => {
            setIsCreatingLiab(true);
            setSelectedLiabId(null);
          }}
          newLabel="Tambah Liabilitas"
          emptyTitle="Belum ada catatan liabilitas"
          emptyDesc="Catat KPR, cicilan kendaraan, kartu kredit, atau pembiayaan lain untuk memantau beban utang secara jujur."
          renderRow={(l) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{l.name}</p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {l.category} · {l.lender} · Cicilan {fmtIdr(l.monthlyInstallment)}/bln · Bunga {l.annualRatePct}%
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(l.remainingPrincipal)}
              </span>
            </div>
          )}
          renderInspector={(l) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{l.name}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {l.category} · {l.lender} · Jatuh tempo {l.maturityDate}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Sisa Pokok</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(l.remainingPrincipal)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Cicilan / Bulan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(l.monthlyInstallment)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                {l.notes || "Tidak ada catatan tambahan."}
              </p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteLiability(l.id);
                    setSelectedLiabId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Liabilitas
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingLiab}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!lName.trim()) return;
                const rec: LiabilityRecord = {
                  id: uid("liab"),
                  name: lName.trim(),
                  lender: lLender.trim() || "Bank/Lembaga",
                  category: lCat,
                  remainingPrincipal: Math.max(0, Number(lRem) || 0),
                  monthlyInstallment: Math.max(0, Number(lInst) || 0),
                  annualRatePct: Math.max(0, Number(lRate) || 0),
                  maturityDate: lDue,
                  notes: lNotes.trim(),
                };
                store.upsertLiability(rec);
                setSelectedLiabId(rec.id);
                setIsCreatingLiab(false);
                setLName("");
                setLLender("");
                setLRem("");
                setLInst("");
                setLRate("");
                setLNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Liabilitas Baru</h3>
              <input
                value={lName}
                onChange={(e) => setLName(e.target.value)}
                placeholder="Nama kewajiban (mis. KPR Rumah Utama)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={lLender}
                  onChange={(e) => setLLender(e.target.value)}
                  placeholder="Kreditur / Bank"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={lCat}
                  onChange={(e) => setLCat(e.target.value as LiabilityRecord["category"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="KPR">KPR</option>
                  <option value="Kendaraan">Kendaraan</option>
                  <option value="Kartu Kredit">Kartu Kredit</option>
                  <option value="Usaha">Usaha</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={lRem}
                  onChange={(e) => setLRem(e.target.value)}
                  placeholder="Sisa pokok (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={lInst}
                  onChange={(e) => setLInst(e.target.value)}
                  placeholder="Cicilan / bulan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={lRate}
                  onChange={(e) => setLRate(e.target.value)}
                  placeholder="Bunga/Margin (%/thn)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="date"
                  value={lDue}
                  onChange={(e) => setLDue(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={lNotes}
                onChange={(e) => setLNotes(e.target.value)}
                placeholder="Catatan akad atau opsi pelunasan dipercepat"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingLiab(false)}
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

      {/* TAB 2: BUDGET ANALYSIS */}
      {activeTab === "budget-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Anggaran", value: fmtIdr(budgetStats.planned) },
              { label: "Total Realisasi", value: fmtIdr(budgetStats.actual) },
              {
                label: "Varians (Sisa / Defisit)",
                value: fmtIdr(budgetStats.variance),
                tone: budgetStats.variance >= 0 ? "positive" : "danger",
              },
              {
                label: "Serapan Anggaran",
                value: `${budgetStats.adherencePct}%`,
                tone: budgetStats.adherencePct > 100 ? "danger" : "default",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!bCat.trim()) return;
                store.addBudgetItem({
                  id: uid("bdg"),
                  category: bCat.trim(),
                  plannedAmount: Math.max(0, Number(bPlan) || 0),
                  actualAmount: Math.max(0, Number(bAct) || 0),
                  period: bPeriod,
                });
                setBCat("");
                setBPlan("");
                setBAct("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Pos Evaluasi Anggaran
              </h2>
              <input
                value={bCat}
                onChange={(e) => setBCat(e.target.value)}
                placeholder="Kategori pos (mis. Pangan, Utilitas, Transport)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                type="month"
                value={bPeriod}
                onChange={(e) => setBPeriod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={bPlan}
                  onChange={(e) => setBPlan(e.target.value)}
                  placeholder="Rencana (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={bAct}
                  onChange={(e) => setBAct(e.target.value)}
                  placeholder="Realisasi (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Tambah Pos
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              <T01SvgBarChart
                title="Realisasi per Kategori Anggaran"
                bars={store.budgetItems.map((b) => ({
                  label: b.category.slice(0, 12),
                  value: b.actualAmount,
                  displayValue: fmtIdr(b.actualAmount),
                }))}
                emptyLabel="Belum ada pos anggaran dibandingkan. Masukkan rencana dan realisasi di panel kiri."
              />
              {store.budgetItems.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.budgetItems.map((b) => {
                    const diff = b.plannedAmount - b.actualAmount;
                    return (
                      <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{b.category}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {b.period} · Rencana {fmtIdr(b.plannedAmount)} · Realisasi {fmtIdr(b.actualAmount)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              diff >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-destructive"
                            }`}
                          >
                            {diff >= 0 ? `Hemat ${fmtIdr(diff)}` : `Lebih ${fmtIdr(Math.abs(diff))}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteBudgetItem(b.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus pos anggaran"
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
        </div>
      )}

      {/* TAB 3: INCOME FORECAST */}
      {activeTab === "income-forecast" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Sumber Pendapatan",
                value: String(store.incomeStreams.length),
              },
              {
                label: "Estimasi Bulanan Tertimbang",
                value: fmtIdr(incomeProjection.monthlyExpected),
              },
              {
                label: "Proyeksi 12 Bulan",
                value: fmtIdr(incomeProjection.annualProjected),
                tone: "positive",
              },
              {
                label: "Sumber Pasif",
                value: String(store.incomeStreams.filter((i) => i.kind === "Pasif").length),
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!incSource.trim()) return;
                store.addIncomeStream({
                  id: uid("inc"),
                  source: incSource.trim(),
                  kind: incKind,
                  monthlyBase: Math.max(0, Number(incBase) || 0),
                  annualGrowthPct: Number(incGrowth) || 0,
                  reliabilityPct: Math.min(100, Math.max(0, Number(incRel) || 100)),
                });
                setIncSource("");
                setIncBase("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Sumber Pendapatan
              </h2>
              <input
                value={incSource}
                onChange={(e) => setIncSource(e.target.value)}
                placeholder="Sumber (mis. Gaji Bulanan, Dividen, Jasa Konsultasi)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <select
                value={incKind}
                onChange={(e) => setIncKind(e.target.value as IncomeStreamItem["kind"])}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                <option value="Aktif">Aktif</option>
                <option value="Pasif">Pasif</option>
                <option value="Proyek/Bonus">Proyek/Bonus</option>
              </select>
              <input
                type="number"
                min={0}
                value={incBase}
                onChange={(e) => setIncBase(e.target.value)}
                placeholder="Basis nominal / bulan (Rp)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.5"
                  value={incGrowth}
                  onChange={(e) => setIncGrowth(e.target.value)}
                  placeholder="Pertumbuhan %/thn"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={incRel}
                  onChange={(e) => setIncRel(e.target.value)}
                  placeholder="Kepastian (%)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Tambah Sumber
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              <T01SvgBarChart
                title="Proyeksi Pendapatan Bulanan (6 Bulan ke Depan)"
                bars={incomeProjection.bars}
                emptyLabel="Belum ada sumber pendapatan tercatat. Tambahkan sumber pendapatan di panel kiri."
              />
              {store.incomeStreams.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.incomeStreams.map((i) => (
                    <div key={i.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{i.source}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {i.kind} · Basis {fmtIdr(i.monthlyBase)}/bln · Kepastian {i.reliabilityPct}% · Tumbuh {i.annualGrowthPct}%/thn
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteIncomeStream(i.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus sumber pendapatan"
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

      {/* TAB 4: ACCOUNT RECORDS */}
      {activeTab === "account-records" && (
        <T03MasterDetailShell
          items={filteredAccs}
          selectedId={selectedAccId}
          onSelect={(id) => {
            setIsCreatingAcc(false);
            setSelectedAccId(id);
          }}
          searchQuery={accSearch}
          onSearchChange={setAccSearch}
          searchPlaceholder="Cari nama rekening, bank, atau jenis akun..."
          onNewClick={() => {
            setIsCreatingAcc(true);
            setSelectedAccId(null);
          }}
          newLabel="Tambah Rekening"
          emptyTitle="Belum ada rekening tercatat"
          emptyDesc="Catat rekening bank, deposito, dompet digital, atau kartu kredit sebagai dasar analisis likuiditas."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{a.accountName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {a.accountType} · {a.institution} · {a.isLiquid ? "Likuid" : "Non-Likuid"}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(a.currentBalance)}
              </span>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{a.accountName}</h3>
                <p className="text-xs text-muted-foreground">
                  {a.accountType} · {a.institution} · {a.isLiquid ? "Likuid" : "Non-Likuid"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Saldo / Tagihan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(a.currentBalance)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Limit Kredit</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(a.creditLimit)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{a.notes || "Tidak ada catatan."}</p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteAccount(a.id);
                    setSelectedAccId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Rekening
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingAcc}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!aName.trim()) return;
                const rec: AccountRecord = {
                  id: uid("acc"),
                  accountName: aName.trim(),
                  institution: aInst.trim() || "Bank",
                  accountType: aType,
                  currentBalance: Math.max(0, Number(aBal) || 0),
                  creditLimit: Math.max(0, Number(aLim) || 0),
                  isLiquid: aLiquid,
                  notes: aNotes.trim(),
                };
                store.upsertAccount(rec);
                setSelectedAccId(rec.id);
                setIsCreatingAcc(false);
                setAName("");
                setAInst("");
                setABal("");
                setALim("");
                setANotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Rekening / Akun Baru</h3>
              <input
                value={aName}
                onChange={(e) => setAName(e.target.value)}
                placeholder="Nama rekening (mis. Tabungan Operasional)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={aInst}
                  onChange={(e) => setAInst(e.target.value)}
                  placeholder="Bank / Penyedia"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={aType}
                  onChange={(e) => setAType(e.target.value as AccountRecord["accountType"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Tabungan">Tabungan</option>
                  <option value="Giro">Giro</option>
                  <option value="E-Wallet">E-Wallet</option>
                  <option value="Deposito">Deposito</option>
                  <option value="Kartu Kredit">Kartu Kredit</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={aBal}
                  onChange={(e) => setABal(e.target.value)}
                  placeholder="Saldo / Pemakaian (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={aLim}
                  onChange={(e) => setALim(e.target.value)}
                  placeholder="Limit kredit (opsional)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={aLiquid}
                  onChange={(e) => setALiquid(e.target.checked)}
                />
                Dapat dicairkan instan / masuk kategori kas likuid
              </label>
              <textarea
                rows={2}
                value={aNotes}
                onChange={(e) => setANotes(e.target.value)}
                placeholder="Catatan fungsi rekening"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingAcc(false)}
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

      {/* TAB 5: CASHFLOW DASHBOARD */}
      {activeTab === "cashflow-dashboard" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Arus Kas Masuk", value: fmtIdr(cashflowStats.inflow), tone: "positive" },
              { label: "Arus Kas Keluar", value: fmtIdr(cashflowStats.outflow) },
              {
                label: "Arus Kas Bersih",
                value: fmtIdr(cashflowStats.net),
                tone: cashflowStats.net >= 0 ? "positive" : "danger",
              },
              {
                label: "Rasio Surplus / Tabungan",
                value: `${cashflowStats.savingRate}%`,
                sublabel: `Cicilan tercatat: ${fmtIdr(cashflowStats.totalInstallments)}/bln`,
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!cfTitle.trim()) return;
                store.addCashflow({
                  id: uid("cf"),
                  date: cfDate,
                  title: cfTitle.trim(),
                  direction: cfDir,
                  category: cfCat.trim() || "Umum",
                  amount: Math.max(0, Number(cfAmt) || 0),
                });
                setCfTitle("");
                setCfCat("");
                setCfAmt("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Arus Kas Cepat</h2>
              <input
                value={cfTitle}
                onChange={(e) => setCfTitle(e.target.value)}
                placeholder="Keterangan transaksi"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cfDir}
                  onChange={(e) => setCfDir(e.target.value as "Masuk" | "Keluar")}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Masuk">Arus Masuk</option>
                  <option value="Keluar">Arus Keluar</option>
                </select>
                <input
                  type="date"
                  value={cfDate}
                  onChange={(e) => setCfDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={cfCat}
                  onChange={(e) => setCfCat(e.target.value)}
                  placeholder="Kategori"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={cfAmt}
                  onChange={(e) => setCfAmt(e.target.value)}
                  placeholder="Nominal (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Tambah Mutasi
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              <T01SvgBarChart
                title="Perbandingan Arus Kas Masuk vs Keluar"
                bars={[
                  {
                    label: "Kas Masuk",
                    value: cashflowStats.inflow,
                    displayValue: fmtIdr(cashflowStats.inflow),
                  },
                  {
                    label: "Kas Keluar",
                    value: cashflowStats.outflow,
                    displayValue: fmtIdr(cashflowStats.outflow),
                  },
                  {
                    label: "Surplus",
                    value: Math.max(0, cashflowStats.net),
                    displayValue: fmtIdr(Math.max(0, cashflowStats.net)),
                  },
                ]}
                emptyLabel="Belum ada mutasi arus kas tercatat. Catat arus masuk atau keluar di panel kiri."
              />
              {store.cashflows.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.cashflows.map((c) => (
                    <div key={c.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{c.title}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {c.date} · {c.category} · {c.direction}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            c.direction === "Masuk"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-foreground"
                          }`}
                        >
                          {c.direction === "Masuk" ? "+" : "-"}
                          {fmtIdr(c.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteCashflow(c.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus mutasi"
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

      {/* TAB 6: LIQUIDITY ANALYSIS */}
      {activeTab === "liquidity-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Kas Likuid", value: fmtIdr(liquidityStats.liquidCash) },
              {
                label: "Kewajiban Jangka Pendek",
                value: fmtIdr(liquidityStats.totalShortTerm),
              },
              {
                label: "Rasio Likuiditas Lancar",
                value: `${liquidityStats.currentRatio}×`,
                tone: liquidityStats.currentRatio >= 1.5 ? "positive" : "warning",
              },
              {
                label: "Porsi Aset Likuid",
                value: `${liquidityStats.liquidSharePct}%`,
                sublabel: `Dari total saldo ${fmtIdr(liquidityStats.totalBalance)}`,
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Kewajiban Jatuh Tempo &lt; 30 Hari
              </h2>
              <label className="text-xs text-muted-foreground block">
                Tagihan jangka pendek di luar cicilan &amp; kartu kredit (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={store.shortTermObligations || ""}
                onChange={(e) => store.setShortTermObligations(Number(e.target.value) || 0)}
                placeholder="Mis. tagihan listrik, sewa, uang sekolah"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Rasio likuiditas lancar dihitung dari saldo akun bertanda likuid pada tab Accounts dibagi total cicilan bulanan, pemakaian kartu kredit, dan kewajiban jangka pendek di atas.
              </p>
            </div>
            <div className="lg:col-span-7">
              <T01SvgDonutChart
                title="Proporsi Saldo Likuid vs Total Saldo Rekening"
                pct={liquidityStats.liquidSharePct}
                centerLabel="Likuid"
                legend={[
                  { label: "Kas & Setara Kas Likuid", value: fmtIdr(liquidityStats.liquidCash) },
                  {
                    label: "Saldo Non-Likuid / Terikat",
                    value: fmtIdr(
                      Math.max(0, liquidityStats.totalBalance - liquidityStats.liquidCash)
                    ),
                  },
                  {
                    label: "Total Kewajiban Pendek",
                    value: fmtIdr(liquidityStats.totalShortTerm),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: LIQUIDITY FORECAST */}
      {activeTab === "liquidity-forecast" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Saldo Likuid Awal", value: fmtIdr(liquidityStats.liquidCash) },
              { label: "Estimasi Masuk / Bln", value: fmtIdr(liquidityStats.estMonthlyIn) },
              { label: "Estimasi Keluar / Bln", value: fmtIdr(liquidityStats.estMonthlyOut) },
              {
                label: "Arus Kas Bersih / Bln",
                value: fmtIdr(liquidityStats.monthlyNet),
                tone: liquidityStats.monthlyNet >= 0 ? "positive" : "danger",
              },
            ]}
          />
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Simulasi Tekanan Pengeluaran Tambahan
                </h2>
                <p className="text-xs text-muted-foreground">
                  Uji dampak pengeluaran tambahan bulanan terhadap posisi kas 6 bulan mendatang.
                </p>
              </div>
              <input
                type="number"
                min={0}
                value={extraMonthlyOutflow || ""}
                onChange={(e) =>
                  setExtraMonthlyOutflow(Math.max(0, Number(e.target.value) || 0))
                }
                placeholder="Tambahan keluar / bln (Rp)"
                className="w-56 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
            </div>
            <T01SvgBarChart
              title="Proyeksi Posisi Kas Likuid 6 Bulan ke Depan"
              bars={liquidityStats.forecastBars}
              emptyLabel="Tambahkan saldo rekening likuid pada tab Accounts serta estimasi pendapatan/anggaran untuk melihat kurva proyeksi."
            />
          </div>
        </div>
      )}
    </div>
  );
}
