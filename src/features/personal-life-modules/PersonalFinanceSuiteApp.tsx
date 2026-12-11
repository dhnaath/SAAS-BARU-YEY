import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  Calculator,
  Download,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T29ConfigShell,
  TemplateHeader,
} from "./TemplatePrimitives";

export type PersonalFinanceTab =
  | "budget-plan"
  | "spending-limits"
  | "budget-variance"
  | "expense-ledger"
  | "income-log"
  | "cashflow-overview"
  | "savings-calculator"
  | "savings-analytics";

interface BudgetLine {
  id: string;
  month: string;
  category: string;
  plannedAmount: number;
  alertThresholdPct: number;
}

interface ExpenseEntry {
  id: string;
  date: string;
  category: string;
  method: string;
  amount: number;
  note: string;
}

interface IncomeEntry {
  id: string;
  date: string;
  source: string;
  kind: string;
  amount: number;
  note: string;
}

interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  monthlyContribution: number;
  annualReturnPct: number;
  targetDate: string;
}

interface PersonalFinanceState {
  budgets: BudgetLine[];
  expenses: ExpenseEntry[];
  incomes: IncomeEntry[];
  savingsGoals: SavingsGoal[];
  upsertBudget: (item: BudgetLine) => void;
  deleteBudget: (id: string) => void;
  addExpense: (item: ExpenseEntry) => void;
  deleteExpense: (id: string) => void;
  addIncome: (item: IncomeEntry) => void;
  deleteIncome: (id: string) => void;
  upsertSavingsGoal: (item: SavingsGoal) => void;
  deleteSavingsGoal: (id: string) => void;
}

const usePersonalFinanceStore = create<PersonalFinanceState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      budgets: [],
      expenses: [],
      incomes: [],
      savingsGoals: [],
      upsertBudget: (item) =>
        set((s) => ({
          budgets: s.budgets.some((b) => b.id === item.id)
            ? s.budgets.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.budgets],
        })),
      deleteBudget: (id) =>
        set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) })),
      addExpense: (item) => set((s) => ({ expenses: [item, ...s.expenses] })),
      deleteExpense: (id) =>
        set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),
      addIncome: (item) => set((s) => ({ incomes: [item, ...s.incomes] })),
      deleteIncome: (id) =>
        set((s) => ({ incomes: s.incomes.filter((i) => i.id !== id) })),
      upsertSavingsGoal: (item) =>
        set((s) => ({
          savingsGoals: s.savingsGoals.some((g) => g.id === item.id)
            ? s.savingsGoals.map((g) => (g.id === item.id ? item : g))
            : [item, ...s.savingsGoals],
        })),
      deleteSavingsGoal: (id) =>
        set((s) => ({
          savingsGoals: s.savingsGoals.filter((g) => g.id !== id),
        })),
    }),
    {
      name: "personal_finance_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const EXPENSE_CATEGORIES = [
  "Makan & Kebutuhan Pokok",
  "Tempat Tinggal & Utilitas",
  "Transportasi",
  "Kesehatan",
  "Pendidikan & Buku",
  "Gaya Hidup & Hiburan",
  "Tabungan & Investasi",
  "Sosial & Lainnya",
];

const INCOME_KINDS = [
  "Gaji / Tetap",
  "Proyek / Freelance",
  "Hasil Usaha / Dividen",
  "Lainnya",
];

// Public allocation templates (applied only on explicit user click)
const BUDGET_ALLOCATION_TEMPLATES = [
  {
    id: "tpl-503020",
    name: "Aturan 50 / 30 / 20",
    desc: "50% kebutuhan pokok, 30% gaya hidup, 20% tabungan.",
    splits: [
      { category: "Makan & Kebutuhan Pokok", pct: 25 },
      { category: "Tempat Tinggal & Utilitas", pct: 25 },
      { category: "Gaya Hidup & Hiburan", pct: 30 },
      { category: "Tabungan & Investasi", pct: 20 },
    ],
  },
  {
    id: "tpl-602020",
    name: "Konservatif 60 / 20 / 20",
    desc: "60% kebutuhan esensial, 20% cadangan/tabungan, 20% fleksibel.",
    splits: [
      { category: "Makan & Kebutuhan Pokok", pct: 30 },
      { category: "Tempat Tinggal & Utilitas", pct: 20 },
      { category: "Transportasi", pct: 10 },
      { category: "Tabungan & Investasi", pct: 20 },
      { category: "Gaya Hidup & Hiburan", pct: 20 },
    ],
  },
];

const TAB_META: Record<
  PersonalFinanceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "budget-plan": {
    title: "Personal Budget Plan",
    subtitle:
      "Alokasi anggaran bulanan pribadi per kategori lengkap dengan agregat KPI, grafik batang, dan buku rencana.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "spending-limits": {
    title: "Personal Spending Limits",
    subtitle:
      "Konfigurasi ambang peringatan pemakaian (default 80%) dan kebijakan kontrol batas belanja bulanan.",
    templateCode: "T29 Administration & Configuration",
  },
  "budget-variance": {
    title: "Budget Variance Analytics",
    subtitle:
      "Rekonsiliasi rencana anggaran melawan realisasi pengeluaran bulan berjalan beserta inspector transaksi per kategori.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "expense-ledger": {
    title: "Daily Expense Ledger",
    subtitle:
      "Buku kas pengeluaran harian dengan KPI ringkas, tren kategori, filter pencarian, inspector rincian, dan total rekonsiliasi.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "income-log": {
    title: "Personal Income Log",
    subtitle:
      "Buku kas pemasukan pribadi per sumber pendapatan lengkap dengan grafik distribusi dan total periode.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "cashflow-overview": {
    title: "Daily Cashflow Overview",
    subtitle:
      "Ringkasan arus kas bersih, rasio tabungan, proporsi pengeluaran, dan daftar transaksi mutakhir.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "savings-calculator": {
    title: "Savings Target Calculator",
    subtitle:
      "Form simulasi parameter tabungan di kiri dengan pratinjau langsung proyeksi waktu dan pertumbuhan di kanan.",
    templateCode: "T07 Structured Form & Preview",
  },
  "savings-analytics": {
    title: "Savings Goal Analytics",
    subtitle:
      "Dashboard progres dana terkumpul, visualisasi capaian per target, dan pencatatan setoran berkala.",
    templateCode: "T01 Dashboard & Analytics",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthIso() {
  return new Date().toISOString().slice(0, 7);
}

function formatIDR(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

function shortIDR(n: number) {
  if (!Number.isFinite(n) || n === 0) return "0";
  if (Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}jt`;
  }
  if (Math.abs(n) >= 1_000) {
    return `${Math.round(n / 1_000)}rb`;
  }
  return String(Math.round(n));
}

interface PersonalFinanceSuiteAppProps {
  activeTab: PersonalFinanceTab;
  onChangeTab: (tab: PersonalFinanceTab) => void;
  onBackToHub: () => void;
}

export function PersonalFinanceSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PersonalFinanceSuiteAppProps) {
  const store = usePersonalFinanceStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [activeMonth, setActiveMonth] = useState(currentMonthIso());

  // T08 Budget Plan state
  const [bCat, setBCat] = useState(EXPENSE_CATEGORIES[0]);
  const [bAmount, setBAmount] = useState("");
  const [bThreshold, setBThreshold] = useState(80);
  const [templateIncomeBase, setTemplateIncomeBase] = useState("10000000");
  const [budgetSearch, setBudgetSearch] = useState("");
  const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);
  const [isAddingBudget, setIsAddingBudget] = useState(false);

  // T29 Spending Limits section
  const [limitsSection, setLimitsSection] = useState("categories");

  // T08 Variance inspector
  const [varianceSearch, setVarianceSearch] = useState("");
  const [selectedVarianceCat, setSelectedVarianceCat] = useState<string | null>(
    null
  );

  // T08 Expense Ledger state
  const [expDate, setExpDate] = useState(todayIso());
  const [expCat, setExpCat] = useState(EXPENSE_CATEGORIES[0]);
  const [expMethod, setExpMethod] = useState("QRIS / Transfer");
  const [expAmount, setExpAmount] = useState("");
  const [expNote, setExpNote] = useState("");
  const [expFilterCat, setExpFilterCat] = useState("ALL");
  const [expSearch, setExpSearch] = useState("");
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);
  const [isAddingExp, setIsAddingExp] = useState(false);

  // T08 Income Log state
  const [incDate, setIncDate] = useState(todayIso());
  const [incSource, setIncSource] = useState("");
  const [incKind, setIncKind] = useState(INCOME_KINDS[0]);
  const [incAmount, setIncAmount] = useState("");
  const [incNote, setIncNote] = useState("");
  const [incFilterKind, setIncFilterKind] = useState("ALL");
  const [incSearch, setIncSearch] = useState("");
  const [selectedIncId, setSelectedIncId] = useState<string | null>(null);
  const [isAddingInc, setIsAddingInc] = useState(false);

  // T07 Savings Calculator state
  const [calcGoalName, setCalcGoalName] = useState("");
  const [calcTarget, setCalcTarget] = useState("25000000");
  const [calcInitial, setCalcInitial] = useState("0");
  const [calcMonthly, setCalcMonthly] = useState("2000000");
  const [calcReturn, setCalcReturn] = useState("4");

  const shellSections = useMemo(
    () => [
      {
        id: "budget-plan",
        label: `Budget Plan (${store.budgets.length})`,
        active: activeTab === "budget-plan",
        onSelect: () => onChangeTab("budget-plan"),
      },
      {
        id: "spending-limits",
        label: "Spending Limits",
        active: activeTab === "spending-limits",
        onSelect: () => onChangeTab("spending-limits"),
      },
      {
        id: "budget-variance",
        label: "Budget Variance",
        active: activeTab === "budget-variance",
        onSelect: () => onChangeTab("budget-variance"),
      },
      {
        id: "expense-ledger",
        label: `Expense Ledger (${store.expenses.length})`,
        active: activeTab === "expense-ledger",
        onSelect: () => onChangeTab("expense-ledger"),
      },
      {
        id: "income-log",
        label: `Income Log (${store.incomes.length})`,
        active: activeTab === "income-log",
        onSelect: () => onChangeTab("income-log"),
      },
      {
        id: "cashflow-overview",
        label: "Cashflow Overview",
        active: activeTab === "cashflow-overview",
        onSelect: () => onChangeTab("cashflow-overview"),
      },
      {
        id: "savings-calculator",
        label: "Savings Calculator",
        active: activeTab === "savings-calculator",
        onSelect: () => onChangeTab("savings-calculator"),
      },
      {
        id: "savings-analytics",
        label: `Savings Goals (${store.savingsGoals.length})`,
        active: activeTab === "savings-analytics",
        onSelect: () => onChangeTab("savings-analytics"),
      },
    ],
    [
      activeTab,
      store.budgets.length,
      store.expenses.length,
      store.incomes.length,
      store.savingsGoals.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "budget-plan", label: "Budget Plan", count: store.budgets.length },
      { id: "spending-limits", label: "Limits" },
      { id: "budget-variance", label: "Variance" },
      { id: "expense-ledger", label: "Expenses", count: store.expenses.length },
      { id: "income-log", label: "Income", count: store.incomes.length },
      { id: "cashflow-overview", label: "Cashflow" },
      { id: "savings-calculator", label: "Calculator" },
      { id: "savings-analytics", label: "Goals", count: store.savingsGoals.length },
    ],
    [
      store.budgets.length,
      store.expenses.length,
      store.incomes.length,
      store.savingsGoals.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      budgets: store.budgets,
      expenses: store.expenses,
      incomes: store.incomes,
      savingsGoals: store.savingsGoals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-finance-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthBudgets = useMemo(
    () => store.budgets.filter((b) => b.month === activeMonth),
    [store.budgets, activeMonth]
  );

  const filteredBudgets = useMemo(() => {
    const q = budgetSearch.trim().toLowerCase();
    if (!q) return monthBudgets;
    return monthBudgets.filter((b) => b.category.toLowerCase().includes(q));
  }, [monthBudgets, budgetSearch]);

  const monthExpenses = useMemo(
    () => store.expenses.filter((e) => e.date.startsWith(activeMonth)),
    [store.expenses, activeMonth]
  );

  const filteredExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return monthExpenses.filter((e) => {
      if (expFilterCat !== "ALL" && e.category !== expFilterCat) return false;
      if (!q) return true;
      return (
        e.category.toLowerCase().includes(q) ||
        e.note.toLowerCase().includes(q) ||
        e.method.toLowerCase().includes(q)
      );
    });
  }, [monthExpenses, expFilterCat, expSearch]);

  const monthIncomes = useMemo(
    () => store.incomes.filter((i) => i.date.startsWith(activeMonth)),
    [store.incomes, activeMonth]
  );

  const filteredIncomes = useMemo(() => {
    const q = incSearch.trim().toLowerCase();
    return monthIncomes.filter((i) => {
      if (incFilterKind !== "ALL" && i.kind !== incFilterKind) return false;
      if (!q) return true;
      return (
        i.source.toLowerCase().includes(q) ||
        i.kind.toLowerCase().includes(q) ||
        i.note.toLowerCase().includes(q)
      );
    });
  }, [monthIncomes, incFilterKind, incSearch]);

  const varianceRows = useMemo(() => {
    const map = new Map<
      string,
      { planned: number; actual: number; threshold: number; id?: string }
    >();
    for (const b of monthBudgets) {
      map.set(b.category, {
        planned: b.plannedAmount,
        actual: 0,
        threshold: b.alertThresholdPct,
        id: b.id,
      });
    }
    for (const e of monthExpenses) {
      const cur = map.get(e.category) || {
        planned: 0,
        actual: 0,
        threshold: 80,
      };
      cur.actual += e.amount;
      map.set(e.category, cur);
    }
    return Array.from(map.entries()).map(([category, v]) => {
      const pct = v.planned > 0 ? Math.round((v.actual / v.planned) * 100) : 0;
      return {
        category,
        planned: v.planned,
        actual: v.actual,
        remaining: v.planned - v.actual,
        pct,
        threshold: v.threshold,
        id: v.id,
      };
    });
  }, [monthBudgets, monthExpenses]);

  const filteredVarianceRows = useMemo(() => {
    const q = varianceSearch.trim().toLowerCase();
    if (!q) return varianceRows;
    return varianceRows.filter((r) => r.category.toLowerCase().includes(q));
  }, [varianceRows, varianceSearch]);

  const cashflow = useMemo(() => {
    const totalIncome = monthIncomes.reduce((s, i) => s + i.amount, 0);
    const totalExpense = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const totalPlanned = monthBudgets.reduce((s, b) => s + b.plannedAmount, 0);
    const net = totalIncome - totalExpense;
    const savingsRate =
      totalIncome > 0
        ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100)
        : 0;
    const byCategory = new Map<string, number>();
    for (const e of monthExpenses) {
      byCategory.set(e.category, (byCategory.get(e.category) || 0) + e.amount);
    }
    const breakdown = Array.from(byCategory.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        share: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
    return { totalIncome, totalExpense, totalPlanned, net, savingsRate, breakdown };
  }, [monthIncomes, monthExpenses, monthBudgets]);

  const calcResult = useMemo(() => {
    const target = Math.max(0, Number(calcTarget) || 0);
    const initial = Math.max(0, Number(calcInitial) || 0);
    const monthly = Math.max(0, Number(calcMonthly) || 0);
    const annualRate = Math.max(0, Number(calcReturn) || 0) / 100;
    const r = annualRate / 12;

    if (target <= initial) {
      return {
        months: 0,
        totalContributed: initial,
        interestEarned: 0,
        projectedDate: todayIso(),
        principalPct: 100,
      };
    }
    if (monthly <= 0 && r <= 0) {
      return {
        months: null,
        totalContributed: initial,
        interestEarned: 0,
        projectedDate: "—",
        principalPct: 0,
      };
    }

    let balance = initial;
    let months = 0;
    while (balance < target && months < 600) {
      balance = balance * (1 + r) + monthly;
      months += 1;
    }
    if (balance < target) {
      return {
        months: null,
        totalContributed: initial,
        interestEarned: 0,
        projectedDate: "> 50 tahun",
        principalPct: 0,
      };
    }
    const totalContributed = initial + monthly * months;
    const interestEarned = Math.max(0, Math.round(balance - totalContributed));
    const dt = new Date();
    dt.setMonth(dt.getMonth() + months);
    const principalPct =
      balance > 0 ? Math.min(100, Math.round((totalContributed / balance) * 100)) : 100;
    return {
      months,
      totalContributed,
      interestEarned,
      projectedDate: dt.toISOString().slice(0, 10),
      principalPct,
    };
  }, [calcTarget, calcInitial, calcMonthly, calcReturn]);

  const savingsTotals = useMemo(() => {
    const totalTarget = store.savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = store.savingsGoals.reduce((s, g) => s + g.savedAmount, 0);
    const remaining = Math.max(0, totalTarget - totalSaved);
    const overallPct =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalTarget, totalSaved, remaining, overallPct };
  }, [store.savingsGoals]);

  const heading = TAB_META[activeTab];
  const selectedBudget = monthBudgets.find((b) => b.id === selectedBudgetId) ?? null;
  const selectedExpense = monthExpenses.find((e) => e.id === selectedExpId) ?? null;
  const selectedIncome = monthIncomes.find((i) => i.id === selectedIncId) ?? null;

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PersonalFinanceTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Sync: Living and Lifestyle"
            aria-label="Kembali ke Sync: Living and Lifestyle"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Keuangan Pribadi"
            aria-label="Ekspor JSON Keuangan Pribadi"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Personal Finance"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
        rightSlot={
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Periode</label>
            <input
              type="month"
              value={activeMonth}
              onChange={(e) => setActiveMonth(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground tabular-nums"
            />
          </div>
        }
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

      {/* TAB 1: BUDGET PLAN (T08 Metrics & Transaction Ledger) */}
      {activeTab === "budget-plan" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: `Total Alokasi (${activeMonth})`,
                value:
                  monthBudgets.length > 0 ? formatIDR(cashflow.totalPlanned) : "—",
                sublabel: `${monthBudgets.length} pos kategori`,
              },
              {
                label: "Realisasi Bulan Ini",
                value:
                  monthExpenses.length > 0 ? formatIDR(cashflow.totalExpense) : "—",
                sublabel: `${monthExpenses.length} transaksi keluar`,
              },
              {
                label: "Sisa Ruang Anggaran",
                value:
                  monthBudgets.length > 0
                    ? formatIDR(cashflow.totalPlanned - cashflow.totalExpense)
                    : "—",
                tone:
                  cashflow.totalPlanned - cashflow.totalExpense < 0
                    ? "danger"
                    : "positive",
              },
              {
                label: "Rasio Serapan",
                value:
                  cashflow.totalPlanned > 0
                    ? `${Math.round((cashflow.totalExpense / cashflow.totalPlanned) * 100)}%`
                    : "—",
                sublabel: "Terhadap total rencana",
              },
            ]}
          />

          <T01SvgBarChart
            title={`Distribusi Rencana Anggaran (${activeMonth})`}
            subtitle="Perbandingan nominal alokasi per kategori pada periode terpilih."
            bars={monthBudgets.map((b) => ({
              label: b.category.split(" ")[0],
              value: b.plannedAmount,
              displayValue: shortIDR(b.plannedAmount),
            }))}
            emptyLabel="Tambahkan pos anggaran atau terapkan templat rasio di bawah untuk menampilkan grafik alokasi."
          />

          {/* T08 Filter & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={budgetSearch}
                onChange={(e) => setBudgetSearch(e.target.value)}
                placeholder="Cari kategori pos anggaran..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingBudget(true);
                setSelectedBudgetId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" />
              Tambah Pos Anggaran
            </button>
          </div>

          {/* T08 Ledger Table + Right Inspector/Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              {filteredBudgets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2.5 bg-card/40">
                  <Wallet className="size-7 text-muted-foreground/60 mx-auto" />
                  <p className="text-sm font-semibold text-foreground">
                    Belum ada rencana anggaran untuk {activeMonth}
                  </p>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Klik &ldquo;Tambah Pos Anggaran&rdquo; atau pilih salah satu templat pembagian rasio di bawah.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground bg-muted/20">
                      <tr>
                        <th className="py-3 px-4 font-medium">Kategori</th>
                        <th className="py-3 px-4 font-medium text-right">Ambang</th>
                        <th className="py-3 px-4 font-medium text-right">Alokasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBudgets.map((b) => {
                        const selected = !isAddingBudget && selectedBudgetId === b.id;
                        return (
                          <tr
                            key={b.id}
                            onClick={() => {
                              setIsAddingBudget(false);
                              setSelectedBudgetId(b.id);
                            }}
                            className={`cursor-pointer transition-colors ${
                              selected ? "bg-primary/8" : "hover:bg-muted/30"
                            }`}
                          >
                            <td className="py-3 px-4 font-medium text-foreground">
                              {b.category}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-muted-foreground">
                              {b.alertThresholdPct}%
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-foreground">
                              {formatIDR(b.plannedAmount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t border-border bg-muted/25 font-semibold">
                      <tr>
                        <td className="py-3 px-4 text-foreground" colSpan={2}>
                          Rekonsiliasi Total ({filteredBudgets.length} pos)
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-foreground">
                          {formatIDR(
                            filteredBudgets.reduce((s, b) => s + b.plannedAmount, 0)
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5 rounded-2xl border border-border bg-card p-5">
              {isAddingBudget || !selectedBudget ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Number(bAmount);
                    if (!amt || amt <= 0) return;
                    const existing = monthBudgets.find((b) => b.category === bCat);
                    const nextId = existing?.id || `bdg-${Date.now()}`;
                    store.upsertBudget({
                      id: nextId,
                      month: activeMonth,
                      category: bCat,
                      plannedAmount: amt,
                      alertThresholdPct: Math.min(100, Math.max(10, bThreshold)),
                    });
                    setBAmount("");
                    setIsAddingBudget(false);
                    setSelectedBudgetId(nextId);
                    setNotice(`Anggaran ${bCat} (${activeMonth}) disimpan.`);
                  }}
                  className="space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <h2 className="text-sm font-semibold text-foreground">
                      Tetapkan Pos Anggaran ({activeMonth})
                    </h2>
                    {isAddingBudget && (
                      <button
                        type="button"
                        onClick={() => setIsAddingBudget(false)}
                        className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori
                    </label>
                    <select
                      value={bCat}
                      onChange={(e) => setBCat(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Alokasi (Rp)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={bAmount}
                        onChange={(e) => setBAmount(e.target.value)}
                        placeholder="1500000"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Ambang Peringatan (%)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={bThreshold}
                        onChange={(e) => setBThreshold(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Simpan Pos Anggaran
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Inspector Pos Anggaran
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetId(null)}
                      className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-foreground">
                      {selectedBudget.category}
                    </h3>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Periode {selectedBudget.month} · Ambang peringatan{" "}
                      {selectedBudget.alertThresholdPct}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/25 p-3.5 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Nominal Alokasi
                    </span>
                    <span className="text-lg font-bold tabular-nums text-foreground">
                      {formatIDR(selectedBudget.plannedAmount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => {
                        setBCat(selectedBudget.category);
                        setBAmount(String(selectedBudget.plannedAmount));
                        setBThreshold(selectedBudget.alertThresholdPct);
                        setIsAddingBudget(true);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                    >
                      Ubah Nilai
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteBudget(selectedBudget.id);
                        setSelectedBudgetId(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus Pos
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>

          <section className="pt-3 border-t border-border/60 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Katalog Template Pembagian Anggaran
                </h2>
                <p className="text-xs text-muted-foreground">
                  Masukkan acuan pendapatan bulanan Anda untuk menerapkan templat rasio ke{" "}
                  {activeMonth}.
                </p>
              </div>
              <input
                type="number"
                value={templateIncomeBase}
                onChange={(e) => setTemplateIncomeBase(e.target.value)}
                placeholder="Acuan pendapatan (Rp)"
                className="w-52 px-3 py-1.5 rounded-lg border border-border bg-card text-xs tabular-nums"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BUDGET_ALLOCATION_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {tpl.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {tpl.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const base = Math.max(0, Number(templateIncomeBase) || 0);
                      if (base <= 0) return;
                      tpl.splits.forEach((sp, i) => {
                        const existing = monthBudgets.find(
                          (b) => b.category === sp.category
                        );
                        store.upsertBudget({
                          id: existing?.id || `bdg-${Date.now()}-${i}`,
                          month: activeMonth,
                          category: sp.category,
                          plannedAmount: Math.round((base * sp.pct) / 100),
                          alertThresholdPct: 80,
                        });
                      });
                      setNotice(
                        `Template "${tpl.name}" diterapkan ke anggaran ${activeMonth}.`
                      );
                    }}
                    className="self-start px-3.5 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                  >
                    Terapkan Template
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: SPENDING LIMITS (T29 Administration & Configuration) */}
      {activeTab === "spending-limits" && (
        <T29ConfigShell
          sections={[
            {
              id: "categories",
              label: "Ambang Per Kategori",
              desc: `Atur batas peringatan untuk ${monthBudgets.length} pos anggaran`,
            },
            {
              id: "policy",
              label: "Kebijakan & Preset Massal",
              desc: "Terapkan ambang default secara seragam ke semua kategori",
            },
          ]}
          activeSectionId={limitsSection}
          onSelectSection={setLimitsSection}
        >
          {limitsSection === "categories" ? (
            <div className="space-y-4">
              <div className="border-b border-border/60 pb-3">
                <h2 className="text-base font-semibold text-foreground">
                  Kontrol Ambang Peringatan ({activeMonth})
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nilai bawaan sistem: 80%. Geser ambang untuk mengubah kapan status beralih ke &ldquo;Mendekati Batas&rdquo;.
                </p>
              </div>
              {monthBudgets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-2">
                  <Wallet className="size-7 text-muted-foreground/60 mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Belum ada batas belanja untuk {activeMonth}
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Buat pos anggaran di tab Budget Plan terlebih dahulu untuk mengatur batas pemakaian per kategori.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeTab("budget-plan")}
                    className="mt-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    Atur di Budget Plan
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {monthBudgets.map((b) => {
                    const actual = monthExpenses
                      .filter((e) => e.category === b.category)
                      .reduce((s, e) => s + e.amount, 0);
                    const pct =
                      b.plannedAmount > 0
                        ? Math.round((actual / b.plannedAmount) * 100)
                        : 0;
                    const status =
                      pct > 100
                        ? "Melewati Batas"
                        : pct >= b.alertThresholdPct
                          ? "Mendekati Batas"
                          : "Terkendali";
                    return (
                      <div key={b.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">
                              {b.category}
                            </h3>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Terpakai {formatIDR(actual)} dari {formatIDR(b.plannedAmount)}{" "}
                              ({pct}%)
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              pct > 100
                                ? "text-destructive"
                                : pct >= b.alertThresholdPct
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct > 100
                                ? "bg-destructive"
                                : pct >= b.alertThresholdPct
                                  ? "bg-amber-500"
                                  : "bg-primary"
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-muted-foreground">
                            Ambang peringatan (default 80%)
                          </span>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={50}
                              max={100}
                              step={5}
                              value={b.alertThresholdPct}
                              onChange={(e) =>
                                store.upsertBudget({
                                  ...b,
                                  alertThresholdPct: Number(e.target.value),
                                })
                              }
                              className="w-32"
                            />
                            <span className="tabular-nums font-semibold w-10 text-right">
                              {b.alertThresholdPct}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-border/60 pb-3">
                <h2 className="text-base font-semibold text-foreground">
                  Preset Kebijakan Ambang Massal
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Terapkan ambang peringatan seragam ke seluruh {monthBudgets.length} pos anggaran bulan {activeMonth}.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { pct: 70, label: "Ketat (70%)", desc: "Peringatan lebih dini" },
                  { pct: 80, label: "Standar (80%)", desc: "Nilai bawaan sistem" },
                  { pct: 90, label: "Longgar (90%)", desc: "Peringatan dekat pagu" },
                ].map((preset) => (
                  <button
                    key={preset.pct}
                    type="button"
                    disabled={monthBudgets.length === 0}
                    onClick={() => {
                      monthBudgets.forEach((b) =>
                        store.upsertBudget({ ...b, alertThresholdPct: preset.pct })
                      );
                      setNotice(
                        `Ambang peringatan seluruh pos ${activeMonth} disetel ke ${preset.pct}%.`
                      );
                    }}
                    className="rounded-xl border border-border p-4 text-left hover:bg-muted/40 disabled:opacity-40 cursor-pointer space-y-1"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {preset.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{preset.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </T29ConfigShell>
      )}

      {/* TAB 3: BUDGET VARIANCE ANALYTICS (T08 Metrics & Transaction Ledger) */}
      {activeTab === "budget-variance" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Rencana",
                value:
                  varianceRows.length > 0 ? formatIDR(cashflow.totalPlanned) : "—",
                sublabel: `Periode ${activeMonth}`,
              },
              {
                label: "Total Realisasi",
                value:
                  varianceRows.length > 0 ? formatIDR(cashflow.totalExpense) : "—",
                sublabel: `${monthExpenses.length} transaksi`,
              },
              {
                label: "Selisih Bersih",
                value:
                  varianceRows.length > 0
                    ? formatIDR(cashflow.totalPlanned - cashflow.totalExpense)
                    : "—",
                tone:
                  cashflow.totalPlanned - cashflow.totalExpense < 0
                    ? "danger"
                    : "positive",
              },
              {
                label: "Pos Melewati Pagu",
                value:
                  varianceRows.length > 0
                    ? String(varianceRows.filter((r) => r.remaining < 0).length)
                    : "—",
                tone:
                  varianceRows.some((r) => r.remaining < 0) ? "danger" : "default",
              },
            ]}
          />

          <T01SvgBarChart
            title={`Realisasi Pengeluaran per Kategori (${activeMonth})`}
            subtitle="Klik baris tabel di bawah untuk memeriksa rincian transaksi di tiap kategori."
            bars={varianceRows.map((r) => ({
              label: r.category.split(" ")[0],
              value: r.actual,
              displayValue: shortIDR(r.actual),
            }))}
            emptyLabel="Catat rencana anggaran dan pengeluaran harian untuk melihat grafik varian secara otomatis."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={varianceSearch}
                onChange={(e) => setVarianceSearch(e.target.value)}
                placeholder="Filter kategori varian..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-xs"
              />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {filteredVarianceRows.length} kategori dibandingkan
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              {filteredVarianceRows.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2 bg-card/40">
                  <TrendingUp className="size-7 text-muted-foreground/60 mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Belum ada data anggaran atau pengeluaran untuk {activeMonth}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Catat rencana anggaran dan pengeluaran harian untuk melihat selisih (varian) secara otomatis.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground bg-muted/20">
                      <tr>
                        <th className="py-3 px-4 font-medium">Kategori</th>
                        <th className="py-3 px-4 font-medium text-right">Rencana</th>
                        <th className="py-3 px-4 font-medium text-right">Realisasi</th>
                        <th className="py-3 px-4 font-medium text-right">Selisih</th>
                        <th className="py-3 px-4 font-medium text-right">Serapan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredVarianceRows.map((row) => (
                        <tr
                          key={row.category}
                          onClick={() => setSelectedVarianceCat(row.category)}
                          className={`cursor-pointer transition-colors ${
                            selectedVarianceCat === row.category
                              ? "bg-primary/8"
                              : "hover:bg-muted/30"
                          }`}
                        >
                          <td className="py-3 px-4 font-medium text-foreground">
                            {row.category}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {formatIDR(row.planned)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {formatIDR(row.actual)}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-semibold tabular-nums ${
                              row.remaining < 0
                                ? "text-destructive"
                                : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {formatIDR(row.remaining)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {row.pct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-border bg-muted/25 font-semibold">
                      <tr>
                        <td className="py-3 px-4">Rekonsiliasi Total</td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatIDR(
                            filteredVarianceRows.reduce((s, r) => s + r.planned, 0)
                          )}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatIDR(
                            filteredVarianceRows.reduce((s, r) => s + r.actual, 0)
                          )}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatIDR(
                            filteredVarianceRows.reduce((s, r) => s + r.remaining, 0)
                          )}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">—</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-xs font-semibold text-muted-foreground">
                  Inspector Kategori
                </span>
                {selectedVarianceCat && (
                  <button
                    type="button"
                    onClick={() => setSelectedVarianceCat(null)}
                    className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              {!selectedVarianceCat ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Pilih salah satu baris kategori di tabel kiri untuk melihat daftar transaksi pembentuk realisasi.
                </p>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    {selectedVarianceCat}
                  </h3>
                  {monthExpenses.filter((e) => e.category === selectedVarianceCat)
                    .length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Belum ada pengeluaran tercatat di kategori ini pada {activeMonth}.
                    </p>
                  ) : (
                    <div className="divide-y divide-border/70">
                      {monthExpenses
                        .filter((e) => e.category === selectedVarianceCat)
                        .map((e) => (
                          <div
                            key={e.id}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-foreground truncate">
                                {e.note || e.category}
                              </p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {e.date} · {e.method}
                              </p>
                            </div>
                            <span className="font-semibold tabular-nums shrink-0">
                              {formatIDR(e.amount)}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 4: DAILY EXPENSE LEDGER (T08 Metrics & Transaction Ledger) */}
      {activeTab === "expense-ledger" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: `Total Pengeluaran (${activeMonth})`,
                value:
                  monthExpenses.length > 0 ? formatIDR(cashflow.totalExpense) : "—",
                sublabel: `${monthExpenses.length} transaksi tercatat`,
              },
              {
                label: "Rata-rata / Transaksi",
                value:
                  monthExpenses.length > 0
                    ? formatIDR(Math.round(cashflow.totalExpense / monthExpenses.length))
                    : "—",
                sublabel: "Periode berjalan",
              },
              {
                label: "Kategori Terbesar",
                value: cashflow.breakdown[0]
                  ? cashflow.breakdown[0].category.split(" ")[0]
                  : "—",
                sublabel: cashflow.breakdown[0]
                  ? `${formatIDR(cashflow.breakdown[0].amount)} (${cashflow.breakdown[0].share}%)`
                  : "Belum ada data",
              },
              {
                label: "Total Tampil (Filter)",
                value:
                  filteredExpenses.length > 0
                    ? formatIDR(
                        filteredExpenses.reduce((s, e) => s + e.amount, 0)
                      )
                    : "—",
                sublabel: `${filteredExpenses.length} baris terpilih`,
              },
            ]}
          />

          <T01SvgBarChart
            title={`Tren Pengeluaran per Kategori (${activeMonth})`}
            bars={cashflow.breakdown.map((b) => ({
              label: b.category.split(" ")[0],
              value: b.amount,
              displayValue: shortIDR(b.amount),
            }))}
            emptyLabel="Catat pengeluaran harian Anda untuk membentuk grafik kategori secara otomatis."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  placeholder="Cari keterangan / metode..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <select
                value={expFilterCat}
                onChange={(e) => setExpFilterCat(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background"
              >
                <option value="ALL">Semua Kategori</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingExp(true);
                setSelectedExpId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" />
              Catat Pengeluaran
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              {filteredExpenses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2 bg-card/40">
                  <Receipt className="size-7 text-muted-foreground/60 mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Belum ada catatan pengeluaran untuk periode ini
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground bg-muted/20">
                      <tr>
                        <th className="py-3 px-4 font-medium">Tanggal</th>
                        <th className="py-3 px-4 font-medium">Keterangan &amp; Kategori</th>
                        <th className="py-3 px-4 font-medium">Metode</th>
                        <th className="py-3 px-4 font-medium text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredExpenses.map((e) => {
                        const selected = !isAddingExp && selectedExpId === e.id;
                        return (
                          <tr
                            key={e.id}
                            onClick={() => {
                              setIsAddingExp(false);
                              setSelectedExpId(e.id);
                            }}
                            className={`cursor-pointer transition-colors ${
                              selected ? "bg-primary/8" : "hover:bg-muted/30"
                            }`}
                          >
                            <td className="py-3 px-4 tabular-nums text-muted-foreground whitespace-nowrap">
                              {e.date}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-foreground">
                                {e.note || e.category}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {e.category}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {e.method}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-foreground whitespace-nowrap">
                              {formatIDR(e.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t border-border bg-muted/25 font-semibold">
                      <tr>
                        <td className="py-3 px-4" colSpan={3}>
                          Total Rekonsiliasi ({filteredExpenses.length} transaksi)
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatIDR(
                            filteredExpenses.reduce((s, e) => s + e.amount, 0)
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5 rounded-2xl border border-border bg-card p-5">
              {isAddingExp || !selectedExpense ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Number(expAmount);
                    if (!amt || amt <= 0) return;
                    const nextId = `exp-${Date.now()}`;
                    store.addExpense({
                      id: nextId,
                      date: expDate || todayIso(),
                      category: expCat,
                      method: expMethod,
                      amount: amt,
                      note: expNote.trim(),
                    });
                    setExpAmount("");
                    setExpNote("");
                    setIsAddingExp(false);
                    setSelectedExpId(nextId);
                    setNotice("Pengeluaran dicatat ke Daily Expense Ledger.");
                  }}
                  className="space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <h2 className="text-sm font-semibold text-foreground">
                      Catat Pengeluaran Harian
                    </h2>
                    {isAddingExp && (
                      <button
                        type="button"
                        onClick={() => setIsAddingExp(false)}
                        className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={expDate}
                        onChange={(e) => setExpDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Nominal (Rp)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={expAmount}
                        onChange={(e) => setExpAmount(e.target.value)}
                        placeholder="75000"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Kategori
                      </label>
                      <select
                        value={expCat}
                        onChange={(e) => setExpCat(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      >
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Metode
                      </label>
                      <select
                        value={expMethod}
                        onChange={(e) => setExpMethod(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      >
                        <option>QRIS / Transfer</option>
                        <option>Tunai</option>
                        <option>Debit</option>
                        <option>Dompet Digital</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Keterangan
                    </label>
                    <input
                      type="text"
                      value={expNote}
                      onChange={(e) => setExpNote(e.target.value)}
                      placeholder="Contoh: Belanja bahan masakan mingguan"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Simpan Pengeluaran
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Inspector Transaksi Keluar
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedExpId(null)}
                      className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      {selectedExpense.note || selectedExpense.category}
                    </h3>
                    <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                      {selectedExpense.date} · {selectedExpense.category} ·{" "}
                      {selectedExpense.method}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/25 p-3.5 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Nominal</span>
                    <span className="text-lg font-bold tabular-nums text-foreground">
                      {formatIDR(selectedExpense.amount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteExpense(selectedExpense.id);
                      setSelectedExpId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Transaksi
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 5: PERSONAL INCOME LOG (T08 Metrics & Transaction Ledger) */}
      {activeTab === "income-log" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: `Total Pemasukan (${activeMonth})`,
                value:
                  monthIncomes.length > 0 ? formatIDR(cashflow.totalIncome) : "—",
                sublabel: `${monthIncomes.length} catatan masuk`,
                tone: monthIncomes.length > 0 ? "positive" : "default",
              },
              {
                label: "Rata-rata / Catatan",
                value:
                  monthIncomes.length > 0
                    ? formatIDR(Math.round(cashflow.totalIncome / monthIncomes.length))
                    : "—",
                sublabel: "Periode berjalan",
              },
              {
                label: "Arus Kas Bersih",
                value:
                  monthIncomes.length > 0 || monthExpenses.length > 0
                    ? formatIDR(cashflow.net)
                    : "—",
                tone: cashflow.net < 0 ? "danger" : "positive",
              },
              {
                label: "Total Tampil (Filter)",
                value:
                  filteredIncomes.length > 0
                    ? formatIDR(
                        filteredIncomes.reduce((s, i) => s + i.amount, 0)
                      )
                    : "—",
                sublabel: `${filteredIncomes.length} baris terpilih`,
              },
            ]}
          />

          <T01SvgBarChart
            title={`Distribusi Pemasukan per Jenis (${activeMonth})`}
            bars={INCOME_KINDS.map((kind) => {
              const total = monthIncomes
                .filter((i) => i.kind === kind)
                .reduce((s, i) => s + i.amount, 0);
              return {
                label: kind.split(" ")[0],
                value: total,
                displayValue: shortIDR(total),
              };
            })}
            emptyLabel="Catat pemasukan pribadi Anda untuk menampilkan grafik distribusi sumber pendapatan."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={incSearch}
                  onChange={(e) => setIncSearch(e.target.value)}
                  placeholder="Cari sumber pemasukan..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <select
                value={incFilterKind}
                onChange={(e) => setIncFilterKind(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background"
              >
                <option value="ALL">Semua Jenis</option>
                {INCOME_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingInc(true);
                setSelectedIncId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" />
              Catat Pemasukan
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              {filteredIncomes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2 bg-card/40">
                  <Wallet className="size-7 text-muted-foreground/60 mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Belum ada catatan pemasukan pada {activeMonth}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground bg-muted/20">
                      <tr>
                        <th className="py-3 px-4 font-medium">Tanggal</th>
                        <th className="py-3 px-4 font-medium">Sumber</th>
                        <th className="py-3 px-4 font-medium">Jenis</th>
                        <th className="py-3 px-4 font-medium text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredIncomes.map((inc) => {
                        const selected = !isAddingInc && selectedIncId === inc.id;
                        return (
                          <tr
                            key={inc.id}
                            onClick={() => {
                              setIsAddingInc(false);
                              setSelectedIncId(inc.id);
                            }}
                            className={`cursor-pointer transition-colors ${
                              selected ? "bg-primary/8" : "hover:bg-muted/30"
                            }`}
                          >
                            <td className="py-3 px-4 tabular-nums text-muted-foreground whitespace-nowrap">
                              {inc.date}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-foreground">
                                {inc.source}
                              </p>
                              {inc.note && (
                                <p className="text-[11px] text-muted-foreground">
                                  {inc.note}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {inc.kind}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                              +{formatIDR(inc.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t border-border bg-muted/25 font-semibold">
                      <tr>
                        <td className="py-3 px-4" colSpan={3}>
                          Total Rekonsiliasi ({filteredIncomes.length} catatan)
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                          +
                          {formatIDR(
                            filteredIncomes.reduce((s, i) => s + i.amount, 0)
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5 rounded-2xl border border-border bg-card p-5">
              {isAddingInc || !selectedIncome ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Number(incAmount);
                    if (!incSource.trim() || !amt || amt <= 0) return;
                    const nextId = `inc-${Date.now()}`;
                    store.addIncome({
                      id: nextId,
                      date: incDate || todayIso(),
                      source: incSource.trim(),
                      kind: incKind,
                      amount: amt,
                      note: incNote.trim(),
                    });
                    setIncSource("");
                    setIncAmount("");
                    setIncNote("");
                    setIsAddingInc(false);
                    setSelectedIncId(nextId);
                    setNotice("Pemasukan dicatat ke Personal Income Log.");
                  }}
                  className="space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <h2 className="text-sm font-semibold text-foreground">
                      Catat Pemasukan Pribadi
                    </h2>
                    {isAddingInc && (
                      <button
                        type="button"
                        onClick={() => setIsAddingInc(false)}
                        className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={incDate}
                        onChange={(e) => setIncDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">
                        Nominal (Rp)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={incAmount}
                        onChange={(e) => setIncAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Sumber Pemasukan
                    </label>
                    <input
                      type="text"
                      value={incSource}
                      onChange={(e) => setIncSource(e.target.value)}
                      placeholder="Contoh: Gaji bulanan / proyek desain"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jenis
                    </label>
                    <select
                      value={incKind}
                      onChange={(e) => setIncKind(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      {INCOME_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Catatan (opsional)
                    </label>
                    <input
                      type="text"
                      value={incNote}
                      onChange={(e) => setIncNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Simpan Pemasukan
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Inspector Pemasukan
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedIncId(null)}
                      className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      {selectedIncome.source}
                    </h3>
                    <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                      {selectedIncome.date} · {selectedIncome.kind}
                    </p>
                    {selectedIncome.note && (
                      <p className="text-xs text-foreground/80 mt-2">
                        {selectedIncome.note}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl border border-border bg-muted/25 p-3.5 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Nominal</span>
                    <span className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      +{formatIDR(selectedIncome.amount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteIncome(selectedIncome.id);
                      setSelectedIncId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Pemasukan
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 6: DAILY CASHFLOW OVERVIEW (T01 Dashboard & Analytics) */}
      {activeTab === "cashflow-overview" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: `Total Pemasukan (${activeMonth})`,
                value:
                  monthIncomes.length > 0 ? formatIDR(cashflow.totalIncome) : "—",
                sublabel: `${monthIncomes.length} pemasukan`,
                tone: monthIncomes.length > 0 ? "positive" : "default",
              },
              {
                label: `Total Pengeluaran (${activeMonth})`,
                value:
                  monthExpenses.length > 0 ? formatIDR(cashflow.totalExpense) : "—",
                sublabel: `${monthExpenses.length} pengeluaran`,
              },
              {
                label: "Arus Kas Bersih",
                value:
                  monthIncomes.length > 0 || monthExpenses.length > 0
                    ? formatIDR(cashflow.net)
                    : "—",
                tone: cashflow.net < 0 ? "danger" : "positive",
              },
              {
                label: "Rasio Tabungan",
                value:
                  cashflow.totalIncome > 0 ? `${cashflow.savingsRate}%` : "—",
                sublabel: "Surplus terhadap pemasukan",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title={`Proporsi Pengeluaran per Kategori (${activeMonth})`}
                bars={cashflow.breakdown.map((row) => ({
                  label: row.category.split(" ")[0],
                  value: row.amount,
                  displayValue: `${row.share}%`,
                }))}
                emptyLabel="Catat pemasukan dan pengeluaran harian untuk melihat proporsi kategori secara langsung."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Rasio Tabungan & Arus Kas"
                pct={Math.max(0, cashflow.savingsRate)}
                centerLabel="Tabungan"
                legend={[
                  {
                    label: "Pemasukan",
                    value:
                      monthIncomes.length > 0
                        ? formatIDR(cashflow.totalIncome)
                        : "—",
                  },
                  {
                    label: "Pengeluaran",
                    value:
                      monthExpenses.length > 0
                        ? formatIDR(cashflow.totalExpense)
                        : "—",
                  },
                  {
                    label: "Arus Kas Bersih",
                    value:
                      monthIncomes.length > 0 || monthExpenses.length > 0
                        ? formatIDR(cashflow.net)
                        : "—",
                  },
                ]}
              />
            </div>
          </div>

          {cashflow.breakdown.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Rincian Kategori Pengeluaran ({activeMonth})
              </h2>
              <div className="space-y-3">
                {cashflow.breakdown.map((row) => (
                  <div key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {row.category}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatIDR(row.amount)} · {row.share}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${row.share}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 7: SAVINGS TARGET CALCULATOR (T07 Structured Form & Preview) */}
      {activeTab === "savings-calculator" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-border/60 pb-3">
              <Calculator className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Simulasi Target Tabungan
              </h2>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Nama Target (untuk disimpan)
              </label>
              <input
                type="text"
                value={calcGoalName}
                onChange={(e) => setCalcGoalName(e.target.value)}
                placeholder="Contoh: Dana Darurat 6 Bulan / Laptop Baru"
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Target Dana (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={calcTarget}
                  onChange={(e) => setCalcTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Saldo Awal (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={calcInitial}
                  onChange={(e) => setCalcInitial(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Setoran Bulanan (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={calcMonthly}
                  onChange={(e) => setCalcMonthly(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Estimasi Imbal Hasil (% / thn)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={calcReturn}
                  onChange={(e) => setCalcReturn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = Math.max(0, Number(calcTarget) || 0);
                if (!calcGoalName.trim() || target <= 0) {
                  setNotice(
                    "Isi nama target dan nominal target terlebih dahulu."
                  );
                  return;
                }
                store.upsertSavingsGoal({
                  id: `goal-${Date.now()}`,
                  name: calcGoalName.trim(),
                  targetAmount: target,
                  savedAmount: Math.max(0, Number(calcInitial) || 0),
                  monthlyContribution: Math.max(0, Number(calcMonthly) || 0),
                  annualReturnPct: Math.max(0, Number(calcReturn) || 0),
                  targetDate: calcResult.projectedDate,
                });
                setCalcGoalName("");
                setNotice("Target tabungan disimpan ke Savings Goal Analytics.");
                onChangeTab("savings-analytics");
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <PiggyBank className="size-4" />
              Simpan sebagai Target Tabungan
            </button>
          </div>

          <aside className="lg:col-span-6 rounded-2xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <p className="text-[11px] text-muted-foreground">
                  Pratinjau Real-Time
                </p>
                <h3 className="text-base font-bold text-foreground">
                  {calcGoalName.trim() || "Simulasi Target Tabungan"}
                </h3>
              </div>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                Target {formatIDR(Number(calcTarget) || 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">Estimasi Durasi</p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  {calcResult.months === null
                    ? "—"
                    : `${calcResult.months} bulan`}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">
                  Perkiraan Tercapai
                </p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  {calcResult.projectedDate}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">
                  Total Setoran Pokok
                </p>
                <p className="text-base font-semibold tabular-nums mt-1">
                  {formatIDR(calcResult.totalContributed)}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5">
                <p className="text-xs text-muted-foreground">
                  Estimasi Pertumbuhan
                </p>
                <p className="text-base font-semibold tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                  {formatIDR(calcResult.interestEarned)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                <span>Komposisi Pokok vs Imbal Hasil</span>
                <span>
                  Pokok {calcResult.principalPct}% · Imbal{" "}
                  {100 - calcResult.principalPct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-emerald-500/25 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${calcResult.principalPct}%` }}
                />
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 8: SAVINGS GOAL ANALYTICS (T01 Dashboard & Analytics) */}
      {activeTab === "savings-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Target Tabungan",
                value:
                  store.savingsGoals.length > 0
                    ? formatIDR(savingsTotals.totalTarget)
                    : "—",
                sublabel: `${store.savingsGoals.length} target aktif`,
              },
              {
                label: "Dana Terkumpul",
                value:
                  store.savingsGoals.length > 0
                    ? formatIDR(savingsTotals.totalSaved)
                    : "—",
                tone: store.savingsGoals.length > 0 ? "positive" : "default",
              },
              {
                label: "Sisa Kebutuhan",
                value:
                  store.savingsGoals.length > 0
                    ? formatIDR(savingsTotals.remaining)
                    : "—",
              },
              {
                label: "Capaian Gabungan",
                value:
                  store.savingsGoals.length > 0
                    ? `${savingsTotals.overallPct}%`
                    : "—",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Progres per Target Tabungan (%)"
                bars={store.savingsGoals.map((g) => {
                  const pct =
                    g.targetAmount > 0
                      ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100))
                      : 0;
                  return {
                    label: g.name.slice(0, 12),
                    value: pct,
                    displayValue: `${pct}%`,
                  };
                })}
                emptyLabel="Simpan target dari Savings Target Calculator untuk memantau progres secara visual."
              />
            </div>
            <div className="lg:col-span-5">
              <T01SvgDonutChart
                title="Pendanaan Keseluruhan"
                pct={savingsTotals.overallPct}
                centerLabel="Tercapai"
                legend={[
                  {
                    label: "Terkumpul",
                    value:
                      store.savingsGoals.length > 0
                        ? formatIDR(savingsTotals.totalSaved)
                        : "—",
                  },
                  {
                    label: "Target Total",
                    value:
                      store.savingsGoals.length > 0
                        ? formatIDR(savingsTotals.totalTarget)
                        : "—",
                  },
                  {
                    label: "Sisa",
                    value:
                      store.savingsGoals.length > 0
                        ? formatIDR(savingsTotals.remaining)
                        : "—",
                  },
                ]}
              />
            </div>
          </div>

          {store.savingsGoals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2 bg-card/40">
              <PiggyBank className="size-7 text-muted-foreground/60 mx-auto" />
              <p className="text-sm font-medium text-foreground">
                Belum ada target tabungan tersimpan
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Gunakan Savings Target Calculator untuk menghitung dan menyimpan target tabungan pribadi Anda.
              </p>
              <button
                type="button"
                onClick={() => onChangeTab("savings-calculator")}
                className="mt-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                Buka Kalkulator Tabungan
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {store.savingsGoals.map((g) => {
                const pct =
                  g.targetAmount > 0
                    ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100))
                    : 0;
                const remaining = Math.max(0, g.targetAmount - g.savedAmount);
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-border bg-card p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          {g.name}
                        </h3>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Terkumpul {formatIDR(g.savedAmount)} dari{" "}
                          {formatIDR(g.targetAmount)} ({pct}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteSavingsGoal(g.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                      <span>Sisa {formatIDR(remaining)}</span>
                      <span>Setoran {formatIDR(g.monthlyContribution)}/bln</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          store.upsertSavingsGoal({
                            ...g,
                            savedAmount:
                              g.savedAmount +
                              Math.max(100000, g.monthlyContribution),
                          })
                        }
                        className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                      >
                        + Tambah Setoran Bulanan
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PersonalFinanceSuiteApp;
