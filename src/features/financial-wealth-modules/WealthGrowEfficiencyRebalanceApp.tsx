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
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WealthGrowEffRebalanceTab =
  | "fee-calculator"
  | "product-comparison"
  | "rebalancing-calculator"
  | "rebalancing-workflow";

interface InvestmentProductCandidate {
  id: string;
  name: string;
  provider: string;
  category: "Reksa Dana Indeks" | "Reksa Dana Aktif" | "ETF" | "SBN / Obligasi" | "Deposito / Pasar Uang";
  expenseRatioPct: number;
  entryExitFeePct: number;
  expectedGrossReturnPct: number;
  liquidityDays: number;
  notes: string;
}

interface RebalanceAssetRow {
  id: string;
  assetName: string;
  currentValue: number;
  targetPct: number;
}

interface RebalanceWorkflowRun {
  id: string;
  title: string;
  date: string;
  stage: "Audit Deviasi" | "Cek Biaya & Pajak" | "Eksekusi Order" | "Verifikasi & Arsip";
  notes: string;
  completed: boolean;
}

interface WealthGrowEffRebalanceState {
  // Fee calculator inputs
  initialCapital: number;
  monthlyContribution: number;
  years: number;
  grossReturnPct: number;
  annualFeePct: number;
  transactionFeePct: number;

  products: InvestmentProductCandidate[];
  rebalanceRows: RebalanceAssetRow[];
  additionalCash: number;
  workflows: RebalanceWorkflowRun[];

  setFeeInputs: (patch: {
    initialCapital?: number;
    monthlyContribution?: number;
    years?: number;
    grossReturnPct?: number;
    annualFeePct?: number;
    transactionFeePct?: number;
  }) => void;
  upsertProduct: (p: InvestmentProductCandidate) => void;
  deleteProduct: (id: string) => void;
  addRebalanceRow: (r: RebalanceAssetRow) => void;
  deleteRebalanceRow: (id: string) => void;
  setAdditionalCash: (n: number) => void;
  addWorkflow: (w: RebalanceWorkflowRun) => void;
  updateWorkflowStage: (id: string, stage: RebalanceWorkflowRun["stage"]) => void;
  toggleWorkflowComplete: (id: string) => void;
  deleteWorkflow: (id: string) => void;
}

const useWealthGrowEffRebalanceStore = create<WealthGrowEffRebalanceState>()(
  persist(
    (set) => ({
      initialCapital: 0,
      monthlyContribution: 0,
      years: 10,
      grossReturnPct: 9,
      annualFeePct: 1.5,
      transactionFeePct: 0.25,
      products: [],
      rebalanceRows: [],
      additionalCash: 0,
      workflows: [],

      setFeeInputs: (patch) => set((s) => ({ ...s, ...patch })),
      upsertProduct: (p) =>
        set((s) => ({
          products: s.products.some((x) => x.id === p.id)
            ? s.products.map((x) => (x.id === p.id ? p : x))
            : [p, ...s.products],
        })),
      deleteProduct: (id) =>
        set((s) => ({ products: s.products.filter((x) => x.id !== id) })),
      addRebalanceRow: (r) =>
        set((s) => ({ rebalanceRows: [r, ...s.rebalanceRows] })),
      deleteRebalanceRow: (id) =>
        set((s) => ({
          rebalanceRows: s.rebalanceRows.filter((x) => x.id !== id),
        })),
      setAdditionalCash: (n) => set({ additionalCash: Math.max(0, n) }),
      addWorkflow: (w) => set((s) => ({ workflows: [w, ...s.workflows] })),
      updateWorkflowStage: (id, stage) =>
        set((s) => ({
          workflows: s.workflows.map((x) =>
            x.id === id
              ? { ...x, stage, completed: stage === "Verifikasi & Arsip" }
              : x
          ),
        })),
      toggleWorkflowComplete: (id) =>
        set((s) => ({
          workflows: s.workflows.map((x) =>
            x.id === id ? { ...x, completed: !x.completed } : x
          ),
        })),
      deleteWorkflow: (id) =>
        set((s) => ({ workflows: s.workflows.filter((x) => x.id !== id) })),
    }),
    {
      name: "wealth_grow_eff_rebalance_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const REBALANCE_STAGES: RebalanceWorkflowRun["stage"][] = [
  "Audit Deviasi",
  "Cek Biaya & Pajak",
  "Eksekusi Order",
  "Verifikasi & Arsip",
];

const TAB_HEADINGS: Record<
  WealthGrowEffRebalanceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "fee-calculator": {
    title: "Fee Calculator",
    subtitle:
      "Simulasikan erosi nilai jangka panjang akibat expense ratio tahunan dan biaya transaksi terhadap compounding portofolio.",
    templateCode: "T01 Fee Drag Simulator",
  },
  "product-comparison": {
    title: "Product Comparison",
    subtitle:
      "Bandingkan kandidat produk investasi secara objektif berdasarkan biaya pengelolaan, estimasi imbal hasil bersih, dan likuiditas.",
    templateCode: "T03 Product Comparison Matrix",
  },
  "rebalancing-calculator": {
    title: "Rebalancing Calculator",
    subtitle:
      "Hitung nominal beli atau jual tepat per kelas aset untuk mengembalikan portofolio ke bobot target, termasuk opsi tambahan dana baru.",
    templateCode: "T01 Rebalancing Order Tool",
  },
  "rebalancing-workflow": {
    title: "Rebalancing Workflow",
    subtitle:
      "Kelola alur eksekusi rebalancing berkala dari audit deviasi, evaluasi biaya/pajak, eksekusi order, hingga arsip konfirmasi.",
    templateCode: "T03 Rebalancing Workflow",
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

export interface WealthGrowEfficiencyRebalanceAppProps {
  activeTab: WealthGrowEffRebalanceTab;
  onChangeTab: (tab: WealthGrowEffRebalanceTab) => void;
  onBackToHub: () => void;
}

export function WealthGrowEfficiencyRebalanceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthGrowEfficiencyRebalanceAppProps) {
  const store = useWealthGrowEffRebalanceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Product comparison state
  const [prodSearch, setProdSearch] = useState("");
  const [selectedProdId, setSelectedProdId] = useState<string | null>(null);
  const [isCreatingProd, setIsCreatingProd] = useState(false);
  const [prName, setPrName] = useState("");
  const [prProv, setPrProv] = useState("");
  const [prCat, setPrCat] =
    useState<InvestmentProductCandidate["category"]>("Reksa Dana Indeks");
  const [prExp, setPrExp] = useState("0.5");
  const [prEntry, setPrEntry] = useState("0");
  const [prRet, setPrRet] = useState("9");
  const [prLiq, setPrLiq] = useState("2");
  const [prNotes, setPrNotes] = useState("");

  // Rebalance calculator form
  const [rbAsset, setRbAsset] = useState("");
  const [rbCurr, setRbCurr] = useState("");
  const [rbTarget, setRbTarget] = useState("");

  // Workflow form
  const [wfTitle, setWfTitle] = useState("");
  const [wfDate, setWfDate] = useState(todayIso());
  const [wfNotes, setWfNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "fee-calculator",
        label: "Fee Calculator",
        active: activeTab === "fee-calculator",
        onSelect: () => onChangeTab("fee-calculator"),
      },
      {
        id: "product-comparison",
        label: `Products (${store.products.length})`,
        active: activeTab === "product-comparison",
        onSelect: () => onChangeTab("product-comparison"),
      },
      {
        id: "rebalancing-calculator",
        label: `Rebalance Calc (${store.rebalanceRows.length})`,
        active: activeTab === "rebalancing-calculator",
        onSelect: () => onChangeTab("rebalancing-calculator"),
      },
      {
        id: "rebalancing-workflow",
        label: `Workflow (${store.workflows.length})`,
        active: activeTab === "rebalancing-workflow",
        onSelect: () => onChangeTab("rebalancing-workflow"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.products.length,
      store.rebalanceRows.length,
      store.workflows.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "fee-calculator", label: "Fee Calculator" },
      { id: "product-comparison", label: "Product Compare", count: store.products.length },
      { id: "rebalancing-calculator", label: "Rebalance Calc", count: store.rebalanceRows.length },
      { id: "rebalancing-workflow", label: "Workflow", count: store.workflows.length },
    ],
    [store.products.length, store.rebalanceRows.length, store.workflows.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      feeInputs: {
        initialCapital: store.initialCapital,
        monthlyContribution: store.monthlyContribution,
        years: store.years,
        grossReturnPct: store.grossReturnPct,
        annualFeePct: store.annualFeePct,
        transactionFeePct: store.transactionFeePct,
      },
      products: store.products,
      rebalanceRows: store.rebalanceRows,
      additionalCash: store.additionalCash,
      workflows: store.workflows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-grow-efficiency-rebalance-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Fee drag simulation
  const feeSim = useMemo(() => {
    const months = Math.max(1, Math.min(40, store.years)) * 12;
    const grossMonthly = store.grossReturnPct / 100 / 12;
    const netMonthly = (store.grossReturnPct - store.annualFeePct) / 100 / 12;
    const txFactor = 1 - store.transactionFeePct / 100;

    let grossBal = store.initialCapital;
    let netBal = store.initialCapital * txFactor;

    for (let m = 1; m <= months; m++) {
      grossBal = grossBal * (1 + grossMonthly) + store.monthlyContribution;
      netBal = netBal * (1 + netMonthly) + store.monthlyContribution * txFactor;
    }
    const totalContrib = store.initialCapital + store.monthlyContribution * months;
    const feeDrag = Math.max(0, Math.round(grossBal - netBal));
    const dragPct =
      grossBal > 0 ? Math.round((feeDrag / grossBal) * 1000) / 10 : 0;

    return {
      totalContrib: Math.round(totalContrib),
      grossFinal: Math.round(grossBal),
      netFinal: Math.round(netBal),
      feeDrag,
      dragPct,
    };
  }, [
    store.initialCapital,
    store.monthlyContribution,
    store.years,
    store.grossReturnPct,
    store.annualFeePct,
    store.transactionFeePct,
  ]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return store.products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.provider.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [store.products, prodSearch]);

  const rebalancePlan = useMemo(() => {
    const currentTotal = store.rebalanceRows.reduce((s, r) => s + r.currentValue, 0);
    const totalTargetPct = store.rebalanceRows.reduce((s, r) => s + r.targetPct, 0);
    const futureTotal = currentTotal + store.additionalCash;
    const rows = store.rebalanceRows.map((r) => {
      const targetVal = Math.round((futureTotal * r.targetPct) / 100);
      const delta = targetVal - r.currentValue;
      const currentPct =
        currentTotal > 0 ? Math.round((r.currentValue / currentTotal) * 1000) / 10 : 0;
      return { ...r, targetVal, delta, currentPct };
    });
    return { currentTotal, futureTotal, totalTargetPct, rows };
  }, [store.rebalanceRows, store.additionalCash]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthGrowEffRebalanceTab)}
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
            title="Ekspor JSON Efficiency & Rebalancing"
            aria-label="Ekspor JSON Efficiency & Rebalancing"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Efficiency & Rebalancing"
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

      {/* TAB 1: FEE CALCULATOR */}
      {activeTab === "fee-calculator" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Setoran Modal", value: fmtIdr(feeSim.totalContrib) },
              { label: "Nilai Akhir Tanpa Biaya", value: fmtIdr(feeSim.grossFinal) },
              {
                label: "Nilai Akhir Setelah Biaya",
                value: fmtIdr(feeSim.netFinal),
                tone: "positive",
              },
              {
                label: "Total Erosi Biaya (Fee Drag)",
                value: fmtIdr(feeSim.feeDrag),
                sublabel: `${feeSim.dragPct}% dari potensi akhir`,
                tone: feeSim.dragPct > 15 ? "danger" : "warning",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-muted-foreground">Modal Awal (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={store.initialCapital || ""}
                  onChange={(e) =>
                    store.setFeeInputs({
                      initialCapital: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Setoran / Bln (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={store.monthlyContribution || ""}
                  onChange={(e) =>
                    store.setFeeInputs({
                      monthlyContribution: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Horizon (Tahun)</label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={store.years}
                  onChange={(e) =>
                    store.setFeeInputs({ years: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Return Bruto (%/thn)</label>
                <input
                  type="number"
                  step="0.5"
                  value={store.grossReturnPct}
                  onChange={(e) =>
                    store.setFeeInputs({ grossReturnPct: Number(e.target.value) || 0 })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Expense Ratio (%/thn)</label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={store.annualFeePct}
                  onChange={(e) =>
                    store.setFeeInputs({
                      annualFeePct: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Biaya Transaksi (%)</label>
                <input
                  type="number"
                  min={0}
                  step="0.05"
                  value={store.transactionFeePct}
                  onChange={(e) =>
                    store.setFeeInputs({
                      transactionFeePct: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Dampak Biaya terhadap Nilai Akhir Portofolio"
                bars={[
                  {
                    label: "Modal Disetor",
                    value: feeSim.totalContrib,
                    displayValue: fmtIdr(feeSim.totalContrib),
                  },
                  {
                    label: "Hasil Bersih",
                    value: feeSim.netFinal,
                    displayValue: fmtIdr(feeSim.netFinal),
                  },
                  {
                    label: "Tanpa Biaya",
                    value: feeSim.grossFinal,
                    displayValue: fmtIdr(feeSim.grossFinal),
                  },
                  {
                    label: "Hilang ke Biaya",
                    value: feeSim.feeDrag,
                    displayValue: fmtIdr(feeSim.feeDrag),
                  },
                ]}
                emptyLabel="Masukkan modal awal atau setoran bulanan di panel kiri untuk melihat simulasi biaya."
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT COMPARISON */}
      {activeTab === "product-comparison" && (
        <T03MasterDetailShell
          items={filteredProducts}
          selectedId={selectedProdId}
          onSelect={(id) => {
            setIsCreatingProd(false);
            setSelectedProdId(id);
          }}
          searchQuery={prodSearch}
          onSearchChange={setProdSearch}
          searchPlaceholder="Cari nama produk, manajer investasi, atau kategori..."
          onNewClick={() => {
            setIsCreatingProd(true);
            setSelectedProdId(null);
          }}
          newLabel="Tambah Produk"
          emptyTitle="Belum ada produk investasi dibandingkan"
          emptyDesc="Masukkan dua atau lebih produk investasi untuk membandingkan expense ratio dan estimasi imbal hasil bersihnya."
          renderRow={(p) => {
            const net = (p.expectedGrossReturnPct - p.expenseRatioPct).toFixed(2);
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                    {p.category} · {p.provider} · ER {p.expenseRatioPct}% · Cair T+{p.liquidityDays}
                  </p>
                </div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                  Net {net}%/thn
                </span>
              </div>
            );
          }}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{p.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {p.category} · {p.provider}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Expense Ratio</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {p.expenseRatioPct}% / tahun
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Est. Return Bersih</p>
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                    {(p.expectedGrossReturnPct - p.expenseRatioPct).toFixed(2)}% / tahun
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Biaya Beli/Jual: {p.entryExitFeePct}% · Pencairan: T+{p.liquidityDays} hari kerja
              </p>
              <p className="text-xs text-muted-foreground">{p.notes || "Tidak ada catatan."}</p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteProduct(p.id);
                    setSelectedProdId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Produk
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingProd}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!prName.trim()) return;
                const rec: InvestmentProductCandidate = {
                  id: uid("prod"),
                  name: prName.trim(),
                  provider: prProv.trim() || "Penerbit",
                  category: prCat,
                  expenseRatioPct: Math.max(0, Number(prExp) || 0),
                  entryExitFeePct: Math.max(0, Number(prEntry) || 0),
                  expectedGrossReturnPct: Number(prRet) || 0,
                  liquidityDays: Math.max(0, Number(prLiq) || 0),
                  notes: prNotes.trim(),
                };
                store.upsertProduct(rec);
                setSelectedProdId(rec.id);
                setIsCreatingProd(false);
                setPrName("");
                setPrProv("");
                setPrNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Produk Investasi Baru</h3>
              <input
                value={prName}
                onChange={(e) => setPrName(e.target.value)}
                placeholder="Nama produk / ticker"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={prProv}
                  onChange={(e) => setPrProv(e.target.value)}
                  placeholder="Manajer Investasi / Penerbit"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={prCat}
                  onChange={(e) =>
                    setPrCat(e.target.value as InvestmentProductCandidate["category"])
                  }
                  className="px-2.5 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Reksa Dana Indeks">Reksa Dana Indeks</option>
                  <option value="Reksa Dana Aktif">Reksa Dana Aktif</option>
                  <option value="ETF">ETF</option>
                  <option value="SBN / Obligasi">SBN / Obligasi</option>
                  <option value="Deposito / Pasar Uang">Deposito / Pasar Uang</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.05"
                  value={prExp}
                  onChange={(e) => setPrExp(e.target.value)}
                  placeholder="Expense ratio (%/thn)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  step="0.1"
                  value={prRet}
                  onChange={(e) => setPrRet(e.target.value)}
                  placeholder="Return bruto (%/thn)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.05"
                  value={prEntry}
                  onChange={(e) => setPrEntry(e.target.value)}
                  placeholder="Fee beli/jual (%)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={prLiq}
                  onChange={(e) => setPrLiq(e.target.value)}
                  placeholder="Pencairan T+ (hari)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={prNotes}
                onChange={(e) => setPrNotes(e.target.value)}
                placeholder="Catatan risiko atau tracking error"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingProd(false)}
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

      {/* TAB 3: REBALANCING CALCULATOR */}
      {activeTab === "rebalancing-calculator" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Nilai Portofolio Saat Ini", value: fmtIdr(rebalancePlan.currentTotal) },
              { label: "Tambahan Dana Baru", value: fmtIdr(store.additionalCash) },
              {
                label: "Total Pasca Rebalancing",
                value: fmtIdr(rebalancePlan.futureTotal),
                tone: "positive",
              },
              {
                label: "Jumlah Bobot Target",
                value: `${rebalancePlan.totalTargetPct}%`,
                tone: rebalancePlan.totalTargetPct === 100 ? "positive" : "warning",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <label className="text-xs font-semibold text-foreground block">
                  Tambahan Dana Baru untuk Rebalancing (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.additionalCash || ""}
                  onChange={(e) => store.setAdditionalCash(Number(e.target.value) || 0)}
                  placeholder="0 (rebalance jual-beli murni)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <form
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rbAsset.trim()) return;
                  store.addRebalanceRow({
                    id: uid("rbr"),
                    assetName: rbAsset.trim(),
                    currentValue: Math.max(0, Number(rbCurr) || 0),
                    targetPct: Math.max(0, Number(rbTarget) || 0),
                  });
                  setRbAsset("");
                  setRbCurr("");
                  setRbTarget("");
                }}
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Kelas Aset ke Kalkulator
                </h2>
                <input
                  value={rbAsset}
                  onChange={(e) => setRbAsset(e.target.value)}
                  placeholder="Nama kelas aset (mis. Saham, Obligasi, Emas)"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={rbCurr}
                    onChange={(e) => setRbCurr(e.target.value)}
                    placeholder="Nilai saat ini (Rp)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={rbTarget}
                    onChange={(e) => setRbTarget(e.target.value)}
                    placeholder="Target bobot (%)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" /> Tambah Baris
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Instruksi Penyesuaian (Beli / Jual)
                </h2>
              </div>
              {rebalancePlan.rows.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada baris aset. Tambahkan aset beserta nilai aktual dan target bobot (%) di panel kiri.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {rebalancePlan.rows.map((r) => (
                    <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{r.assetName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Aktual {fmtIdr(r.currentValue)} ({r.currentPct}%) → Target{" "}
                          {fmtIdr(r.targetVal)} ({r.targetPct}%)
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            r.delta > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : r.delta < 0
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground"
                          }`}
                        >
                          {r.delta > 0
                            ? `BELI ${fmtIdr(r.delta)}`
                            : r.delta < 0
                              ? `JUAL ${fmtIdr(Math.abs(r.delta))}`
                              : "SEIMBANG"}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteRebalanceRow(r.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus baris"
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

      {/* TAB 4: REBALANCING WORKFLOW */}
      {activeTab === "rebalancing-workflow" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!wfTitle.trim()) return;
              store.addWorkflow({
                id: uid("rwf"),
                title: wfTitle.trim(),
                date: wfDate,
                stage: "Audit Deviasi",
                notes: wfNotes.trim(),
                completed: false,
              });
              setWfTitle("");
              setWfNotes("");
              setNotice("Sesi rebalancing baru dibuat.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Mulai Sesi Rebalancing Baru
            </h2>
            <input
              value={wfTitle}
              onChange={(e) => setWfTitle(e.target.value)}
              placeholder="Judul sesi (mis. Rebalancing Kuartal I)"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="date"
              value={wfDate}
              onChange={(e) => setWfDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
            />
            <textarea
              rows={3}
              value={wfNotes}
              onChange={(e) => setWfNotes(e.target.value)}
              placeholder="Catatan deviasi atau pertimbangan pajak"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Buka Sesi
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Alur Eksekusi Rebalancing ({store.workflows.length})
              </h2>
            </div>
            {store.workflows.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada sesi rebalancing tercatat. Mulai sesi baru di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.workflows.map((w) => (
                  <div
                    key={w.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => store.toggleWorkflowComplete(w.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      {w.completed ? (
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-foreground">{w.title}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {w.date} · {w.notes || "Tanpa catatan tambahan"}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={w.stage}
                        onChange={(e) =>
                          store.updateWorkflowStage(
                            w.id,
                            e.target.value as RebalanceWorkflowRun["stage"]
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
                      >
                        {REBALANCE_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => store.deleteWorkflow(w.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus sesi"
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
