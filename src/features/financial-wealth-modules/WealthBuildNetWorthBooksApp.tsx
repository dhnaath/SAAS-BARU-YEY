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

export type WealthBuildNetWorthBooksTab =
  | "net-worth-calculator"
  | "net-worth-records"
  | "ledger-records"
  | "reconciliation-tools";

interface NetWorthSnapshot {
  id: string;
  date: string;
  label: string;
  liquidAssets: number;
  investedAssets: number;
  propertyAssets: number;
  shortTermDebt: number;
  longTermDebt: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}

interface LedgerRecord {
  id: string;
  date: string;
  account: string;
  description: string;
  reference: string;
  debit: number;
  credit: number;
  reconciled: boolean;
}

interface ReconAccountCheck {
  id: string;
  accountName: string;
  statementDate: string;
  bookBalance: number;
  bankBalance: number;
  resolved: boolean;
}

interface WealthBuildNetWorthBooksState {
  snapshots: NetWorthSnapshot[];
  ledgerEntries: LedgerRecord[];
  reconChecks: ReconAccountCheck[];

  addSnapshot: (item: NetWorthSnapshot) => void;
  deleteSnapshot: (id: string) => void;
  addLedgerEntry: (item: LedgerRecord) => void;
  toggleLedgerReconciled: (id: string) => void;
  deleteLedgerEntry: (id: string) => void;
  addReconCheck: (item: ReconAccountCheck) => void;
  toggleReconResolved: (id: string) => void;
  deleteReconCheck: (id: string) => void;
}

const useWealthBuildNetWorthBooksStore = create<WealthBuildNetWorthBooksState>()(
  persist(
    (set) => ({
      snapshots: [],
      ledgerEntries: [],
      reconChecks: [],

      addSnapshot: (item) => set((s) => ({ snapshots: [item, ...s.snapshots] })),
      deleteSnapshot: (id) =>
        set((s) => ({ snapshots: s.snapshots.filter((x) => x.id !== id) })),
      addLedgerEntry: (item) =>
        set((s) => ({ ledgerEntries: [item, ...s.ledgerEntries] })),
      toggleLedgerReconciled: (id) =>
        set((s) => ({
          ledgerEntries: s.ledgerEntries.map((x) =>
            x.id === id ? { ...x, reconciled: !x.reconciled } : x
          ),
        })),
      deleteLedgerEntry: (id) =>
        set((s) => ({
          ledgerEntries: s.ledgerEntries.filter((x) => x.id !== id),
        })),
      addReconCheck: (item) =>
        set((s) => ({ reconChecks: [item, ...s.reconChecks] })),
      toggleReconResolved: (id) =>
        set((s) => ({
          reconChecks: s.reconChecks.map((x) =>
            x.id === id ? { ...x, resolved: !x.resolved } : x
          ),
        })),
      deleteReconCheck: (id) =>
        set((s) => ({ reconChecks: s.reconChecks.filter((x) => x.id !== id) })),
    }),
    {
      name: "wealth_build_networth_books_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_HEADINGS: Record<
  WealthBuildNetWorthBooksTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "net-worth-calculator": {
    title: "Net Worth Calculator",
    subtitle:
      "Hitung total kekayaan bersih dari komponen aset likuid, investasi, dan properti dikurangi seluruh liabilitas lalu simpan sebagai snapshot.",
    templateCode: "T01 Net Worth Calculator",
  },
  "net-worth-records": {
    title: "Net Worth Records",
    subtitle:
      "Arsip snapshot kekayaan bersih historis antar periode untuk memantau pertumbuhan nilai kekayaan nyata.",
    templateCode: "T03 Historical Snapshots",
  },
  "ledger-records": {
    title: "Ledger Records",
    subtitle:
      "Buku besar pencatatan akun personal dengan kolom debit, kredit, nomor referensi, dan status rekonsiliasi.",
    templateCode: "T08 Personal Ledger",
  },
  "reconciliation-tools": {
    title: "Reconciliation Tools",
    subtitle:
      "Cocokkan saldo pembukuan dengan mutasi rekening bank atau laporan sekuritas untuk mendeteksi selisih secara presisi.",
    templateCode: "T01 Account Reconciliation",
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

export interface WealthBuildNetWorthBooksAppProps {
  activeTab: WealthBuildNetWorthBooksTab;
  onChangeTab: (tab: WealthBuildNetWorthBooksTab) => void;
  onBackToHub: () => void;
}

export function WealthBuildNetWorthBooksApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthBuildNetWorthBooksAppProps) {
  const store = useWealthBuildNetWorthBooksStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Net worth calculator inputs
  const [nwLabel, setNwLabel] = useState(`Periode ${todayIso().slice(0, 7)}`);
  const [nwDate, setNwDate] = useState(todayIso());
  const [nwLiq, setNwLiq] = useState("");
  const [nwInv, setNwInv] = useState("");
  const [nwProp, setNwProp] = useState("");
  const [nwShortDebt, setNwShortDebt] = useState("");
  const [nwLongDebt, setNwLongDebt] = useState("");

  // Net worth records selection
  const [nwSearch, setNwSearch] = useState("");
  const [selectedNwId, setSelectedNwId] = useState<string | null>(null);

  // Ledger form
  const [lgDate, setLgDate] = useState(todayIso());
  const [lgAcc, setLgAcc] = useState("");
  const [lgDesc, setLgDesc] = useState("");
  const [lgRef, setLgRef] = useState("");
  const [lgDebit, setLgDebit] = useState("");
  const [lgCredit, setLgCredit] = useState("");
  const [lgFilter, setLgFilter] = useState("");

  // Recon form
  const [rcAcc, setRcAcc] = useState("");
  const [rcDate, setRcDate] = useState(todayIso());
  const [rcBook, setRcBook] = useState("");
  const [rcBank, setRcBank] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "net-worth-calculator",
        label: "NW Calculator",
        active: activeTab === "net-worth-calculator",
        onSelect: () => onChangeTab("net-worth-calculator"),
      },
      {
        id: "net-worth-records",
        label: `NW Records (${store.snapshots.length})`,
        active: activeTab === "net-worth-records",
        onSelect: () => onChangeTab("net-worth-records"),
      },
      {
        id: "ledger-records",
        label: `Ledger (${store.ledgerEntries.length})`,
        active: activeTab === "ledger-records",
        onSelect: () => onChangeTab("ledger-records"),
      },
      {
        id: "reconciliation-tools",
        label: `Reconcile (${store.reconChecks.length})`,
        active: activeTab === "reconciliation-tools",
        onSelect: () => onChangeTab("reconciliation-tools"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.snapshots.length,
      store.ledgerEntries.length,
      store.reconChecks.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "net-worth-calculator", label: "NW Calculator" },
      { id: "net-worth-records", label: "NW Records", count: store.snapshots.length },
      { id: "ledger-records", label: "Ledger Records", count: store.ledgerEntries.length },
      { id: "reconciliation-tools", label: "Reconciliation", count: store.reconChecks.length },
    ],
    [store.snapshots.length, store.ledgerEntries.length, store.reconChecks.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      snapshots: store.snapshots,
      ledgerEntries: store.ledgerEntries,
      reconChecks: store.reconChecks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-build-networth-books-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const liveCalc = useMemo(() => {
    const liq = Math.max(0, Number(nwLiq) || 0);
    const inv = Math.max(0, Number(nwInv) || 0);
    const prop = Math.max(0, Number(nwProp) || 0);
    const sd = Math.max(0, Number(nwShortDebt) || 0);
    const ld = Math.max(0, Number(nwLongDebt) || 0);
    const totalAssets = liq + inv + prop;
    const totalLiabilities = sd + ld;
    const netWorth = totalAssets - totalLiabilities;
    const debtToAssetPct =
      totalAssets > 0 ? Math.round((totalLiabilities / totalAssets) * 100) : 0;
    return {
      liq,
      inv,
      prop,
      sd,
      ld,
      totalAssets,
      totalLiabilities,
      netWorth,
      debtToAssetPct,
    };
  }, [nwLiq, nwInv, nwProp, nwShortDebt, nwLongDebt]);

  const filteredSnapshots = useMemo(() => {
    const q = nwSearch.trim().toLowerCase();
    return store.snapshots.filter((s) => {
      if (!q) return true;
      return s.label.toLowerCase().includes(q) || s.date.includes(q);
    });
  }, [store.snapshots, nwSearch]);

  const filteredLedger = useMemo(() => {
    const q = lgFilter.trim().toLowerCase();
    return store.ledgerEntries.filter((e) => {
      if (!q) return true;
      return (
        e.account.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.reference.toLowerCase().includes(q)
      );
    });
  }, [store.ledgerEntries, lgFilter]);

  const ledgerTotals = useMemo(() => {
    const totalDebit = filteredLedger.reduce((s, e) => s + e.debit, 0);
    const totalCredit = filteredLedger.reduce((s, e) => s + e.credit, 0);
    return {
      totalDebit,
      totalCredit,
      balance: totalDebit - totalCredit,
      reconciledCount: filteredLedger.filter((e) => e.reconciled).length,
    };
  }, [filteredLedger]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthBuildNetWorthBooksTab)}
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
            title="Ekspor JSON Net Worth & Books"
            aria-label="Ekspor JSON Net Worth & Books"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Net Worth & Book Entry"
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

      {/* TAB 1: NET WORTH CALCULATOR */}
      {activeTab === "net-worth-calculator" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Aset", value: fmtIdr(liveCalc.totalAssets) },
              { label: "Total Liabilitas", value: fmtIdr(liveCalc.totalLiabilities) },
              {
                label: "Kekayaan Bersih (Net Worth)",
                value: fmtIdr(liveCalc.netWorth),
                tone: liveCalc.netWorth >= 0 ? "positive" : "danger",
              },
              {
                label: "Rasio Utang terhadap Aset",
                value: `${liveCalc.debtToAssetPct}%`,
                tone: liveCalc.debtToAssetPct > 50 ? "warning" : "default",
              },
            ]}
          />
          <form
            className="rounded-2xl border border-border bg-card p-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              store.addSnapshot({
                id: uid("nw"),
                date: nwDate,
                label: nwLabel.trim() || `Snapshot ${nwDate}`,
                liquidAssets: liveCalc.liq,
                investedAssets: liveCalc.inv,
                propertyAssets: liveCalc.prop,
                shortTermDebt: liveCalc.sd,
                longTermDebt: liveCalc.ld,
                totalAssets: liveCalc.totalAssets,
                totalLiabilities: liveCalc.totalLiabilities,
                netWorth: liveCalc.netWorth,
              });
              setNotice("Snapshot kekayaan bersih disimpan ke tab NW Records.");
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-foreground">Komponen Aset</h2>
                <input
                  type="number"
                  min={0}
                  value={nwLiq}
                  onChange={(e) => setNwLiq(e.target.value)}
                  placeholder="Kas, Tabungan & Deposito (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={nwInv}
                  onChange={(e) => setNwInv(e.target.value)}
                  placeholder="Investasi (Saham, SBN, Emas, RD, dll.) (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={nwProp}
                  onChange={(e) => setNwProp(e.target.value)}
                  placeholder="Properti, Kendaraan & Aset Bisnis (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>

              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-foreground">
                  Komponen Liabilitas &amp; Periode
                </h2>
                <input
                  type="number"
                  min={0}
                  value={nwShortDebt}
                  onChange={(e) => setNwShortDebt(e.target.value)}
                  placeholder="Utang Jangka Pendek / Kartu Kredit (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={nwLongDebt}
                  onChange={(e) => setNwLongDebt(e.target.value)}
                  placeholder="Utang Jangka Panjang / KPR / Usaha (Rp)"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={nwLabel}
                    onChange={(e) => setNwLabel(e.target.value)}
                    placeholder="Label snapshot"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                  />
                  <input
                    type="date"
                    value={nwDate}
                    onChange={(e) => setNwDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-3 border-t border-border/60">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Simpan ke Net Worth Records
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: NET WORTH RECORDS */}
      {activeTab === "net-worth-records" && (
        <div className="space-y-5">
          <T01SvgBarChart
            title="Riwayat Pertumbuhan Kekayaan Bersih"
            bars={[...store.snapshots]
              .reverse()
              .slice(-8)
              .map((s) => ({
                label: s.date.slice(0, 7),
                value: Math.max(0, s.netWorth),
                displayValue: fmtIdr(s.netWorth),
              }))}
            emptyLabel="Belum ada snapshot kekayaan bersih tersimpan. Simpan snapshot pertama dari tab NW Calculator."
          />

          <T03MasterDetailShell
            items={filteredSnapshots}
            selectedId={selectedNwId}
            onSelect={setSelectedNwId}
            searchQuery={nwSearch}
            onSearchChange={setNwSearch}
            searchPlaceholder="Cari label atau tanggal snapshot..."
            onNewClick={() => onChangeTab("net-worth-calculator")}
            newLabel="Buat Snapshot Baru"
            emptyTitle="Belum ada arsip kekayaan bersih"
            emptyDesc="Gunakan tab NW Calculator untuk menghitung dan mencatat posisi aset serta utang berkala."
            renderRow={(s) => (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{s.label}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {s.date} · Aset {fmtIdr(s.totalAssets)} · Utang {fmtIdr(s.totalLiabilities)}
                  </p>
                </div>
                <span className="text-sm font-bold text-foreground tabular-nums">
                  {fmtIdr(s.netWorth)}
                </span>
              </div>
            )}
            renderInspector={(s) => (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">{s.label}</h3>
                  <p className="text-xs text-muted-foreground tabular-nums">Tanggal {s.date}</p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Aset Likuid</span>
                    <span className="tabular-nums font-medium">{fmtIdr(s.liquidAssets)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Aset Investasi</span>
                    <span className="tabular-nums font-medium">{fmtIdr(s.investedAssets)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Aset Properti / Riil</span>
                    <span className="tabular-nums font-medium">{fmtIdr(s.propertyAssets)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-2">
                    <span className="text-muted-foreground">Utang Pendek + Panjang</span>
                    <span className="tabular-nums font-medium">
                      {fmtIdr(s.totalLiabilities)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-2 font-bold text-foreground">
                    <span>Kekayaan Bersih</span>
                    <span className="tabular-nums">{fmtIdr(s.netWorth)}</span>
                  </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteSnapshot(s.id);
                      setSelectedNwId(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                  >
                    <Trash2 className="size-3.5" /> Hapus Snapshot
                  </button>
                </div>
              </div>
            )}
            isCreating={false}
            renderCreateForm={() => null}
          />
        </div>
      )}

      {/* TAB 3: LEDGER RECORDS */}
      {activeTab === "ledger-records" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Debit", value: fmtIdr(ledgerTotals.totalDebit) },
              { label: "Total Kredit", value: fmtIdr(ledgerTotals.totalCredit) },
              { label: "Saldo Bersih (D - K)", value: fmtIdr(ledgerTotals.balance) },
              {
                label: "Terekonsiliasi",
                value: `${ledgerTotals.reconciledCount}/${filteredLedger.length}`,
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!lgAcc.trim() || !lgDesc.trim()) return;
                store.addLedgerEntry({
                  id: uid("lg"),
                  date: lgDate,
                  account: lgAcc.trim(),
                  description: lgDesc.trim(),
                  reference: lgRef.trim(),
                  debit: Math.max(0, Number(lgDebit) || 0),
                  credit: Math.max(0, Number(lgCredit) || 0),
                  reconciled: false,
                });
                setLgDesc("");
                setLgRef("");
                setLgDebit("");
                setLgCredit("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">Entri Buku Besar Baru</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={lgDate}
                  onChange={(e) => setLgDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  value={lgRef}
                  onChange={(e) => setLgRef(e.target.value)}
                  placeholder="No. Ref / Bukti"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <input
                value={lgAcc}
                onChange={(e) => setLgAcc(e.target.value)}
                placeholder="Nama akun (mis. Kas Bank Utama, Piutang, Beban)"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <input
                value={lgDesc}
                onChange={(e) => setLgDesc(e.target.value)}
                placeholder="Uraian mutasi"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={lgDebit}
                  onChange={(e) => setLgDebit(e.target.value)}
                  placeholder="Debit (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={lgCredit}
                  onChange={(e) => setLgCredit(e.target.value)}
                  placeholder="Kredit (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Catat Entri
              </button>
            </form>

            <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Buku Besar ({filteredLedger.length})
                </h2>
                <input
                  type="search"
                  value={lgFilter}
                  onChange={(e) => setLgFilter(e.target.value)}
                  placeholder="Filter akun atau uraian..."
                  className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              {filteredLedger.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada catatan buku besar. Tambahkan entri debit atau kredit di panel kiri.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {filteredLedger.map((e) => (
                    <div key={e.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => store.toggleLedgerReconciled(e.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {e.reconciled ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {e.account} · {e.description}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {e.date} · Ref {e.reference || "-"} ·{" "}
                            {e.reconciled ? "Terekonsiliasi" : "Belum dicek"}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums text-xs">
                        {e.debit > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            D {fmtIdr(e.debit)}
                          </span>
                        )}
                        {e.credit > 0 && (
                          <span className="text-foreground font-semibold">
                            K {fmtIdr(e.credit)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => store.deleteLedgerEntry(e.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus entri"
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

      {/* TAB 4: RECONCILIATION TOOLS */}
      {activeTab === "reconciliation-tools" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rcAcc.trim()) return;
              store.addReconCheck({
                id: uid("rc"),
                accountName: rcAcc.trim(),
                statementDate: rcDate,
                bookBalance: Number(rcBook) || 0,
                bankBalance: Number(rcBank) || 0,
                resolved: Number(rcBook) === Number(rcBank),
              });
              setRcAcc("");
              setRcBook("");
              setRcBank("");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Rekonsiliasi Saldo Akun
            </h2>
            <input
              value={rcAcc}
              onChange={(e) => setRcAcc(e.target.value)}
              placeholder="Nama akun / rekening bank"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="date"
              value={rcDate}
              onChange={(e) => setRcDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
            />
            <input
              type="number"
              value={rcBook}
              onChange={(e) => setRcBook(e.target.value)}
              placeholder="Saldo menurut catatan buku (Rp)"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
            />
            <input
              type="number"
              value={rcBank}
              onChange={(e) => setRcBank(e.target.value)}
              placeholder="Saldo menurut mutasi bank / RDN (Rp)"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Catat Rekonsiliasi
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Hasil Pencocokan Saldo ({store.reconChecks.length})
              </h2>
            </div>
            {store.reconChecks.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada pencocokan saldo dilakukan. Bandingkan saldo buku vs mutasi bank di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.reconChecks.map((r) => {
                  const diff = r.bankBalance - r.bookBalance;
                  return (
                    <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => store.toggleReconResolved(r.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {r.resolved ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="size-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="text-sm font-semibold text-foreground">{r.accountName}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {r.statementDate} · Buku {fmtIdr(r.bookBalance)} · Bank{" "}
                            {fmtIdr(r.bankBalance)}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            diff === 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {diff === 0 ? "Cocok (0)" : `Selisih ${fmtIdr(diff)}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteReconCheck(r.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus rekonsiliasi"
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
      )}
    </div>
  );
}
