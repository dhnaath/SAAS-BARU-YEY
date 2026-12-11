import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type HouseholdPropertyFinanceTab =
  | "bill-payment-calendar"
  | "property-document-register"
  | "household-asset-register"
  | "warranty-ownership-tracker"
  | "utility-consumption-analytics";

interface BillRecord {
  id: string;
  title: string;
  category:
    | "Listrik"
    | "Air & PDAM"
    | "Internet & TV"
    | "IPL & Lingkungan"
    | "Cicilan & Sewa"
    | "Asuransi & Pajak"
    | "Lainnya";
  dueDate: string;
  amountIdr: number;
  recurrence: "Bulanan" | "Tahunan" | "Sekali";
  status: "Belum Lunas" | "Lunas";
  paymentMethod: string;
  notes: string;
}

interface PropertyDocument {
  id: string;
  title: string;
  docType:
    | "SHM / HGB"
    | "IMB / PBG"
    | "PBB Tahunan"
    | "Akta Jual Beli / Sewa"
    | "Polis Asuransi Properti"
    | "Lainnya";
  propertyName: string;
  docNumber: string;
  issueDate: string;
  validUntil: string;
  storageLocation: string;
  notes: string;
}

interface HouseholdAsset {
  id: string;
  name: string;
  category:
    | "Elektronik"
    | "Perabotan"
    | "Peralatan Dapur"
    | "Pendingin & Utilitas"
    | "Perangkat Kerja"
    | "Lainnya";
  brandModel: string;
  serialNumber: string;
  roomLocation: string;
  purchaseDate: string;
  purchasePriceIdr: number;
  warrantyUntil: string;
  vendorName: string;
  notes: string;
}

interface UtilityReading {
  id: string;
  periodMonth: string; // YYYY-MM
  utilityType: "Listrik (PLN)" | "Air (PDAM)" | "Gas" | "Internet";
  usageValue: number;
  usageUnit: "kWh" | "m³" | "Tabung" | "GB/Bulan";
  costIdr: number;
  meterNote: string;
}

interface HouseholdPropertyFinanceState {
  bills: BillRecord[];
  propertyDocs: PropertyDocument[];
  assets: HouseholdAsset[];
  utilityReadings: UtilityReading[];

  upsertBill: (item: BillRecord) => void;
  toggleBillStatus: (id: string) => void;
  deleteBill: (id: string) => void;

  upsertPropertyDoc: (item: PropertyDocument) => void;
  deletePropertyDoc: (id: string) => void;

  upsertAsset: (item: HouseholdAsset) => void;
  deleteAsset: (id: string) => void;

  addUtilityReading: (item: UtilityReading) => void;
  deleteUtilityReading: (id: string) => void;
}

const useHouseholdPropertyFinanceStore = create<HouseholdPropertyFinanceState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      bills: [],
      propertyDocs: [],
      assets: [],
      utilityReadings: [],

      upsertBill: (item) =>
        set((s) => ({
          bills: s.bills.some((b) => b.id === item.id)
            ? s.bills.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.bills],
        })),
      toggleBillStatus: (id) =>
        set((s) => ({
          bills: s.bills.map((b) =>
            b.id === id
              ? { ...b, status: b.status === "Lunas" ? "Belum Lunas" : "Lunas" }
              : b
          ),
        })),
      deleteBill: (id) =>
        set((s) => ({ bills: s.bills.filter((b) => b.id !== id) })),

      upsertPropertyDoc: (item) =>
        set((s) => ({
          propertyDocs: s.propertyDocs.some((d) => d.id === item.id)
            ? s.propertyDocs.map((d) => (d.id === item.id ? item : d))
            : [item, ...s.propertyDocs],
        })),
      deletePropertyDoc: (id) =>
        set((s) => ({
          propertyDocs: s.propertyDocs.filter((d) => d.id !== id),
        })),

      upsertAsset: (item) =>
        set((s) => ({
          assets: s.assets.some((a) => a.id === item.id)
            ? s.assets.map((a) => (a.id === item.id ? item : a))
            : [item, ...s.assets],
        })),
      deleteAsset: (id) =>
        set((s) => ({ assets: s.assets.filter((a) => a.id !== id) })),

      addUtilityReading: (item) =>
        set((s) => ({ utilityReadings: [item, ...s.utilityReadings] })),
      deleteUtilityReading: (id) =>
        set((s) => ({
          utilityReadings: s.utilityReadings.filter((u) => u.id !== id),
        })),
    }),
    {
      name: "household_property_finance_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  HouseholdPropertyFinanceTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "bill-payment-calendar": {
    title: "Bill Payment Calendar",
    subtitle:
      "Kelola jadwal jatuh tempo tagihan listrik, air, internet, IPL, dan kewajiban rumah tangga lengkap dengan rekonsiliasi pembayaran.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "property-document-register": {
    title: "Property Document Register",
    subtitle:
      "Registri dokumen kepemilikan dan sewa hunian keluarga (SHM/HGB, IMB/PBG, PBB, akta kontrak, dan polis properti).",
    templateCode: "T03 Collection & Master-Detail",
  },
  "household-asset-register": {
    title: "Household Asset Register",
    subtitle:
      "Inventarisasi aset rumah tangga bersama seperti elektronik, perabotan, dan peralatan lengkap dengan lokasi dan nilai perolehan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "warranty-ownership-tracker": {
    title: "Warranty Tracker",
    subtitle:
      "Pantau masa berlaku garansi dan bukti kepemilikan aset rumah tangga secara otomatis dari daftar aset Anda.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "utility-consumption-analytics": {
    title: "Utility Consumption Analytics",
    subtitle:
      "Analisis konsumsi listrik, air, gas, dan internet bulanan untuk memantau efisiensi pengeluaran utilitas hunian.",
    templateCode: "T01 Dashboard & T08 Utility Ledger",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthIso(): string {
  return new Date().toISOString().slice(0, 7);
}

function daysUntil(iso: string): number | null {
  if (!iso) return null;
  const target = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date(`${todayIso()}T00:00:00`);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface HouseholdPropertyFinanceAppProps {
  activeTab: HouseholdPropertyFinanceTab;
  onChangeTab: (tab: HouseholdPropertyFinanceTab) => void;
  onBackToHub: () => void;
}

export function HouseholdPropertyFinanceApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: HouseholdPropertyFinanceAppProps) {
  const store = useHouseholdPropertyFinanceStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T08 Bill Payment Calendar state
  const [billFilterCat, setBillFilterCat] = useState("ALL");
  const [billFilterStatus, setBillFilterStatus] = useState("ALL");
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null);
  const [billTitle, setBillTitle] = useState("");
  const [billCat, setBillCat] = useState<BillRecord["category"]>("Listrik");
  const [billDue, setBillDue] = useState(todayIso());
  const [billAmount, setBillAmount] = useState("");
  const [billRec, setBillRec] = useState<BillRecord["recurrence"]>("Bulanan");
  const [billMethod, setBillMethod] = useState("Transfer Bank / Auto-Debit");
  const [billNotes, setBillNotes] = useState("");

  // T03 Property Document Register state
  const [propSearch, setPropSearch] = useState("");
  const [propFilterType, setPropFilterType] = useState("ALL");
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [isCreatingProp, setIsCreatingProp] = useState(false);
  const [propTitle, setPropTitle] = useState("");
  const [propType, setPropType] = useState<PropertyDocument["docType"]>("SHM / HGB");
  const [propName, setPropName] = useState("");
  const [propNumber, setPropNumber] = useState("");
  const [propIssue, setPropIssue] = useState(todayIso());
  const [propValid, setPropValid] = useState("");
  const [propLoc, setPropLoc] = useState("");
  const [propNotes, setPropNotes] = useState("");

  // T03 Household Asset Register & Warranty Tracker shared state
  const [assetSearch, setAssetSearch] = useState("");
  const [assetFilterCat, setAssetFilterCat] = useState("ALL");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isCreatingAsset, setIsCreatingAsset] = useState(false);
  const [warrantySearch, setWarrantySearch] = useState("");
  const [warrantyStatusFilter, setWarrantyStatusFilter] = useState<
    "ALL" | "ACTIVE" | "EXPIRING" | "EXPIRED"
  >("ALL");
  const [selectedWarrantyId, setSelectedWarrantyId] = useState<string | null>(null);
  const [isCreatingWarranty, setIsCreatingWarranty] = useState(false);

  const [assetName, setAssetName] = useState("");
  const [assetCat, setAssetCat] = useState<HouseholdAsset["category"]>("Elektronik");
  const [assetBrand, setAssetBrand] = useState("");
  const [assetSerial, setAssetSerial] = useState("");
  const [assetRoom, setAssetRoom] = useState("");
  const [assetPurchaseDate, setAssetPurchaseDate] = useState(todayIso());
  const [assetPrice, setAssetPrice] = useState("");
  const [assetWarrantyUntil, setAssetWarrantyUntil] = useState("");
  const [assetVendor, setAssetVendor] = useState("");
  const [assetNotes, setAssetNotes] = useState("");

  // T01 + T08 Utility Consumption Analytics state
  const [utilFilterType, setUtilFilterType] = useState("ALL");
  const [utilPeriod, setUtilPeriod] = useState(currentMonthIso());
  const [utilType, setUtilType] =
    useState<UtilityReading["utilityType"]>("Listrik (PLN)");
  const [utilUsage, setUtilUsage] = useState("");
  const [utilUnit, setUtilUnit] = useState<UtilityReading["usageUnit"]>("kWh");
  const [utilCost, setUtilCost] = useState("");
  const [utilNote, setUtilNote] = useState("");

  const warrantedAssetsCount = useMemo(
    () => store.assets.filter((a) => Boolean(a.warrantyUntil)).length,
    [store.assets]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "bill-payment-calendar",
        label: `Bill Calendar (${store.bills.length})`,
        active: activeTab === "bill-payment-calendar",
        onSelect: () => onChangeTab("bill-payment-calendar"),
      },
      {
        id: "property-document-register",
        label: `Property Docs (${store.propertyDocs.length})`,
        active: activeTab === "property-document-register",
        onSelect: () => onChangeTab("property-document-register"),
      },
      {
        id: "household-asset-register",
        label: `Asset Register (${store.assets.length})`,
        active: activeTab === "household-asset-register",
        onSelect: () => onChangeTab("household-asset-register"),
      },
      {
        id: "warranty-ownership-tracker",
        label: `Warranty Tracker (${warrantedAssetsCount})`,
        active: activeTab === "warranty-ownership-tracker",
        onSelect: () => onChangeTab("warranty-ownership-tracker"),
      },
      {
        id: "utility-consumption-analytics",
        label: `Utility Analytics (${store.utilityReadings.length})`,
        active: activeTab === "utility-consumption-analytics",
        onSelect: () => onChangeTab("utility-consumption-analytics"),
      },
    ],
    [
      activeTab,
      store.bills.length,
      store.propertyDocs.length,
      store.assets.length,
      warrantedAssetsCount,
      store.utilityReadings.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "bill-payment-calendar",
        label: "Bill Calendar",
        count: store.bills.length,
      },
      {
        id: "property-document-register",
        label: "Property Docs",
        count: store.propertyDocs.length,
      },
      {
        id: "household-asset-register",
        label: "Assets",
        count: store.assets.length,
      },
      {
        id: "warranty-ownership-tracker",
        label: "Warranty",
        count: warrantedAssetsCount,
      },
      {
        id: "utility-consumption-analytics",
        label: "Utilities",
        count: store.utilityReadings.length,
      },
    ],
    [
      store.bills.length,
      store.propertyDocs.length,
      store.assets.length,
      warrantedAssetsCount,
      store.utilityReadings.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      bills: store.bills,
      propertyDocs: store.propertyDocs,
      assets: store.assets,
      utilityReadings: store.utilityReadings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `household-property-finance-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Computed data for T08 Bill Payment Calendar ---
  const filteredBills = useMemo(() => {
    return store.bills
      .filter((b) => {
        if (billFilterCat !== "ALL" && b.category !== billFilterCat) return false;
        if (billFilterStatus !== "ALL" && b.status !== billFilterStatus) return false;
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [store.bills, billFilterCat, billFilterStatus]);

  const billMetrics = useMemo(() => {
    const total = store.bills.reduce((acc, b) => acc + b.amountIdr, 0);
    const paid = store.bills
      .filter((b) => b.status === "Lunas")
      .reduce((acc, b) => acc + b.amountIdr, 0);
    const unpaid = total - paid;
    const dueSoon = store.bills.filter((b) => {
      if (b.status === "Lunas") return false;
      const d = daysUntil(b.dueDate);
      return d !== null && d <= 7;
    }).length;
    return { total, paid, unpaid, dueSoon };
  }, [store.bills]);

  const billChartBars = useMemo(() => {
    const categories: BillRecord["category"][] = [
      "Listrik",
      "Air & PDAM",
      "Internet & TV",
      "IPL & Lingkungan",
      "Cicilan & Sewa",
      "Asuransi & Pajak",
    ];
    return categories.map((cat) => {
      const sum = store.bills
        .filter((b) => b.category === cat)
        .reduce((acc, b) => acc + b.amountIdr, 0);
      return {
        label: cat.split(" ")[0],
        value: sum,
        displayValue: sum > 0 ? `${Math.round(sum / 1000)}rb` : "0",
      };
    });
  }, [store.bills]);

  const selectedBill =
    store.bills.find((b) => b.id === selectedBillId) ?? null;

  // --- Computed data for T03 Property Documents ---
  const filteredPropertyDocs = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return store.propertyDocs.filter((d) => {
      if (propFilterType !== "ALL" && d.docType !== propFilterType) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.propertyName.toLowerCase().includes(q) ||
        d.docNumber.toLowerCase().includes(q) ||
        d.storageLocation.toLowerCase().includes(q)
      );
    });
  }, [store.propertyDocs, propSearch, propFilterType]);

  // --- Computed data for T03 Household Assets & Warranty ---
  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    return store.assets.filter((a) => {
      if (assetFilterCat !== "ALL" && a.category !== assetFilterCat) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.brandModel.toLowerCase().includes(q) ||
        a.roomLocation.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q)
      );
    });
  }, [store.assets, assetSearch, assetFilterCat]);

  const filteredWarrantyAssets = useMemo(() => {
    const q = warrantySearch.trim().toLowerCase();
    return store.assets
      .filter((a) => {
        if (q) {
          const hit =
            a.name.toLowerCase().includes(q) ||
            a.brandModel.toLowerCase().includes(q) ||
            a.vendorName.toLowerCase().includes(q) ||
            a.serialNumber.toLowerCase().includes(q);
          if (!hit) return false;
        }
        const rem = daysUntil(a.warrantyUntil);
        if (warrantyStatusFilter === "ACTIVE") return rem !== null && rem > 60;
        if (warrantyStatusFilter === "EXPIRING")
          return rem !== null && rem >= 0 && rem <= 60;
        if (warrantyStatusFilter === "EXPIRED") return rem !== null && rem < 0;
        return true;
      })
      .sort(
        (a, b) =>
          (daysUntil(a.warrantyUntil) ?? 99999) -
          (daysUntil(b.warrantyUntil) ?? 99999)
      );
  }, [store.assets, warrantySearch, warrantyStatusFilter]);

  // --- Computed data for T01 + T08 Utility Consumption ---
  const filteredUtilities = useMemo(() => {
    return store.utilityReadings
      .filter((u) => utilFilterType === "ALL" || u.utilityType === utilFilterType)
      .sort((a, b) => b.periodMonth.localeCompare(a.periodMonth));
  }, [store.utilityReadings, utilFilterType]);

  const utilityMetrics = useMemo(() => {
    const totalCost = store.utilityReadings.reduce((acc, u) => acc + u.costIdr, 0);
    const uniqueMonths = new Set(store.utilityReadings.map((u) => u.periodMonth)).size;
    const avgMonthly = uniqueMonths > 0 ? Math.round(totalCost / uniqueMonths) : 0;
    const totalKwh = store.utilityReadings
      .filter((u) => u.utilityType === "Listrik (PLN)")
      .reduce((acc, u) => acc + u.usageValue, 0);
    const totalWater = store.utilityReadings
      .filter((u) => u.utilityType === "Air (PDAM)")
      .reduce((acc, u) => acc + u.usageValue, 0);
    const electricCost = store.utilityReadings
      .filter((u) => u.utilityType === "Listrik (PLN)")
      .reduce((acc, u) => acc + u.costIdr, 0);
    const electricPct =
      totalCost > 0 ? Math.round((electricCost / totalCost) * 100) : 0;
    return {
      totalCost,
      uniqueMonths,
      avgMonthly,
      totalKwh,
      totalWater,
      electricCost,
      electricPct,
    };
  }, [store.utilityReadings]);

  const utilityMonthBars = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of store.utilityReadings) {
      map.set(u.periodMonth, (map.get(u.periodMonth) ?? 0) + u.costIdr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, sum]) => ({
        label: month,
        value: sum,
        displayValue: `${Math.round(sum / 1000)}rb`,
      }));
  }, [store.utilityReadings]);

  const resetAssetForm = () => {
    setAssetName("");
    setAssetCat("Elektronik");
    setAssetBrand("");
    setAssetSerial("");
    setAssetRoom("");
    setAssetPurchaseDate(todayIso());
    setAssetPrice("");
    setAssetWarrantyUntil("");
    setAssetVendor("");
    setAssetNotes("");
  };

  const handleSaveAsset = (e: React.FormEvent, fromWarrantyTab = false) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    const item: HouseholdAsset = {
      id: uid("asset"),
      name: assetName.trim(),
      category: assetCat,
      brandModel: assetBrand.trim() || "—",
      serialNumber: assetSerial.trim() || "—",
      roomLocation: assetRoom.trim() || "Rumah Utama",
      purchaseDate: assetPurchaseDate,
      purchasePriceIdr: Number(assetPrice) || 0,
      warrantyUntil: assetWarrantyUntil,
      vendorName: assetVendor.trim() || "—",
      notes: assetNotes.trim(),
    };
    store.upsertAsset(item);
    resetAssetForm();
    if (fromWarrantyTab) {
      setIsCreatingWarranty(false);
      setSelectedWarrantyId(item.id);
    } else {
      setIsCreatingAsset(false);
      setSelectedAssetId(item.id);
    }
    setNotice("Aset dan data garansi berhasil disimpan ke browser ini.");
  };

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as HouseholdPropertyFinanceTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Household Planning and Family Records"
            aria-label="Kembali ke Household Planning and Family Records"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Properti, Tagihan & Utilitas"
            aria-label="Ekspor JSON Properti, Tagihan & Utilitas"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Household Planning & Family Records"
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
      {/* TAB 1: BILL PAYMENT CALENDAR (T08 Metrics & Transaction Ledger)   */}
      {/* ================================================================= */}
      {activeTab === "bill-payment-calendar" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Tagihan Tercatat",
                value: formatIdr(billMetrics.total),
                sublabel: `${store.bills.length} jadwal tagihan`,
              },
              {
                label: "Sudah Dibayar (Lunas)",
                value: formatIdr(billMetrics.paid),
                tone: billMetrics.paid > 0 ? "positive" : "default",
              },
              {
                label: "Belum Dibayar",
                value: formatIdr(billMetrics.unpaid),
                tone: billMetrics.unpaid > 0 ? "warning" : "default",
              },
              {
                label: "Jatuh Tempo ≤ 7 Hari",
                value: `${billMetrics.dueSoon}`,
                sublabel: "Tagihan belum lunas",
                tone: billMetrics.dueSoon > 0 ? "danger" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Distribusi Tagihan per Kategori"
                subtitle="Dihitung murni dari jadwal tagihan yang Anda catat."
                bars={billChartBars}
                emptyLabel="Belum ada tagihan tercatat. Tambahkan jadwal tagihan melalui formulir di panel kanan."
              />

              {/* T08 Ledger Table */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Buku Besar Tagihan ({filteredBills.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={billFilterCat}
                      onChange={(e) => setBillFilterCat(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                    >
                      <option value="ALL">Semua Kategori</option>
                      <option value="Listrik">Listrik</option>
                      <option value="Air & PDAM">Air &amp; PDAM</option>
                      <option value="Internet & TV">Internet &amp; TV</option>
                      <option value="IPL & Lingkungan">IPL &amp; Lingkungan</option>
                      <option value="Cicilan & Sewa">Cicilan &amp; Sewa</option>
                      <option value="Asuransi & Pajak">Asuransi &amp; Pajak</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    <select
                      value={billFilterStatus}
                      onChange={(e) => setBillFilterStatus(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="Belum Lunas">Belum Lunas</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                  </div>
                </div>

                {filteredBills.length === 0 ? (
                  <div className="p-10 text-center space-y-1.5">
                    <p className="text-sm font-semibold text-foreground">
                      Belum ada tagihan pada daftar ini
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Tambahkan tagihan listrik, air, internet, atau IPL di panel kanan untuk memantau jatuh tempo.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/35 text-muted-foreground border-b border-border/70">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Jatuh Tempo</th>
                          <th className="px-4 py-2.5 font-medium">Tagihan</th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Nominal
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredBills.map((b) => {
                          const rem = daysUntil(b.dueDate);
                          const isSelected = selectedBillId === b.id;
                          return (
                            <tr
                              key={b.id}
                              onClick={() => setSelectedBillId(b.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? "bg-primary/8" : "hover:bg-muted/30"
                              }`}
                            >
                              <td className="px-4 py-3 tabular-nums text-muted-foreground whitespace-nowrap">
                                {b.dueDate}
                                {b.status === "Belum Lunas" && rem !== null && (
                                  <span
                                    className={`block text-[11px] ${
                                      rem < 0
                                        ? "text-destructive"
                                        : rem <= 7
                                          ? "text-amber-600 dark:text-amber-400"
                                          : "text-muted-foreground"
                                    }`}
                                  >
                                    {rem < 0
                                      ? `Lewat ${Math.abs(rem)}h`
                                      : rem === 0
                                        ? "Hari ini"
                                        : `${rem}h lagi`}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-foreground">
                                  {b.title}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {b.category} · {b.recurrence}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                                {formatIdr(b.amountIdr)}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    store.toggleBillStatus(b.id);
                                  }}
                                  className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                                    b.status === "Lunas"
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-amber-600 dark:text-amber-400"
                                  }`}
                                >
                                  {b.status === "Lunas" ? (
                                    <CheckCircle2 className="size-3.5" />
                                  ) : (
                                    <Circle className="size-3.5" />
                                  )}
                                  {b.status}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-muted/25 border-t border-border font-semibold text-xs">
                        <tr>
                          <td colSpan={2} className="px-4 py-2.5 text-muted-foreground">
                            Rekonsiliasi Baris Terfilter ({filteredBills.length} item)
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                            {formatIdr(
                              filteredBills.reduce((s, b) => s + b.amountIdr, 0)
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">
                            {
                              filteredBills.filter((b) => b.status === "Lunas")
                                .length
                            }{" "}
                            lunas
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel: Selected Bill Inspector + Add Bill Form */}
            <aside className="lg:col-span-5 space-y-4">
              {selectedBill && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        {selectedBill.category} · {selectedBill.recurrence}
                      </p>
                      <h3 className="text-base font-bold text-foreground">
                        {selectedBill.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteBill(selectedBill.id);
                        setSelectedBillId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus tagihan"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-border/60">
                    <div>
                      <p className="text-muted-foreground">Nominal</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {formatIdr(selectedBill.amountIdr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Jatuh Tempo</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {selectedBill.dueDate}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Metode Pembayaran</p>
                      <p className="font-medium text-foreground mt-0.5">
                        {selectedBill.paymentMethod || "—"}
                      </p>
                    </div>
                    {selectedBill.notes && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Catatan</p>
                        <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                          {selectedBill.notes}
                        </p>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleBillStatus(selectedBill.id)}
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedBill.status === "Lunas"
                      ? "Tandai Belum Lunas"
                      : "Tandai Sudah Dibayar (Lunas)"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!billTitle.trim()) return;
                  const item: BillRecord = {
                    id: uid("bill"),
                    title: billTitle.trim(),
                    category: billCat,
                    dueDate: billDue,
                    amountIdr: Number(billAmount) || 0,
                    recurrence: billRec,
                    status: "Belum Lunas",
                    paymentMethod: billMethod.trim(),
                    notes: billNotes.trim(),
                  };
                  store.upsertBill(item);
                  setSelectedBillId(item.id);
                  setBillTitle("");
                  setBillAmount("");
                  setBillNotes("");
                  setNotice("Jadwal tagihan baru berhasil dicatat.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Jadwal Tagihan Rumah Tangga
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Tagihan
                  </label>
                  <input
                    type="text"
                    value={billTitle}
                    onChange={(e) => setBillTitle(e.target.value)}
                    placeholder="Contoh: Tagihan Listrik PLN Rumah"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori
                    </label>
                    <select
                      value={billCat}
                      onChange={(e) =>
                        setBillCat(e.target.value as BillRecord["category"])
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Listrik">Listrik</option>
                      <option value="Air & PDAM">Air &amp; PDAM</option>
                      <option value="Internet & TV">Internet &amp; TV</option>
                      <option value="IPL & Lingkungan">IPL &amp; Lingkungan</option>
                      <option value="Cicilan & Sewa">Cicilan &amp; Sewa</option>
                      <option value="Asuransi & Pajak">Asuransi &amp; Pajak</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Siklus
                    </label>
                    <select
                      value={billRec}
                      onChange={(e) =>
                        setBillRec(e.target.value as BillRecord["recurrence"])
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Bulanan">Bulanan</option>
                      <option value="Tahunan">Tahunan</option>
                      <option value="Sekali">Sekali</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Tanggal Jatuh Tempo
                    </label>
                    <input
                      type="date"
                      value={billDue}
                      onChange={(e) => setBillDue(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nominal (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                      placeholder="450000"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Metode / Nomor Pelanggan
                  </label>
                  <input
                    type="text"
                    value={billMethod}
                    onChange={(e) => setBillMethod(e.target.value)}
                    placeholder="ID Pelanggan / Rekening Pembayaran"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={billNotes}
                    onChange={(e) => setBillNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal Tagihan
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PROPERTY DOCUMENT REGISTER (T03 Master-Detail)             */}
      {/* ================================================================= */}
      {activeTab === "property-document-register" && (
        <T03MasterDetailShell
          items={filteredPropertyDocs}
          selectedId={selectedPropId}
          onSelect={(id) => {
            setIsCreatingProp(false);
            setSelectedPropId(id);
          }}
          searchQuery={propSearch}
          onSearchChange={setPropSearch}
          searchPlaceholder="Cari judul sertifikat, properti, atau nomor dokumen..."
          filterSlot={
            <select
              value={propFilterType}
              onChange={(e) => setPropFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="SHM / HGB">SHM / HGB</option>
              <option value="IMB / PBG">IMB / PBG</option>
              <option value="PBB Tahunan">PBB Tahunan</option>
              <option value="Akta Jual Beli / Sewa">Akta Jual Beli / Sewa</option>
              <option value="Polis Asuransi Properti">
                Polis Asuransi Properti
              </option>
              <option value="Lainnya">Lainnya</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingProp(true);
            setSelectedPropId(null);
          }}
          newLabel="Tambah Dokumen Properti"
          emptyTitle="Belum ada dokumen properti tercatat"
          emptyDesc="Catat lokasi penyimpanan fisik dan nomor dokumen SHM, IMB/PBG, PBB, atau kontrak sewa rumah keluarga Anda."
          renderRow={(doc) => {
            const rem = daysUntil(doc.validUntil);
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {doc.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                    {doc.docType} · {doc.propertyName} · No. {doc.docNumber}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-medium text-foreground">
                    {doc.storageLocation}
                  </p>
                  <p
                    className={`text-[11px] tabular-nums ${
                      rem !== null && rem <= 30
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {doc.validUntil ? `Berlaku s/d ${doc.validUntil}` : "Permanen"}
                  </p>
                </div>
              </div>
            );
          }}
          renderInspector={(doc) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {doc.docType} · {doc.propertyName}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {doc.title}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Nomor Dokumen</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {doc.docNumber}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Tanggal Terbit</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {doc.issueDate || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Masa Berlaku / Tempo</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {doc.validUntil || "Permanen / Tanpa batas"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Lokasi Penyimpanan</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {doc.storageLocation}
                  </p>
                </div>
                {doc.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Catatan</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {doc.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deletePropertyDoc(doc.id);
                  setSelectedPropId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Dokumen Properti
              </button>
            </div>
          )}
          isCreating={isCreatingProp}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!propTitle.trim()) return;
                const item: PropertyDocument = {
                  id: uid("pdoc"),
                  title: propTitle.trim(),
                  docType: propType,
                  propertyName: propName.trim() || "Rumah Utama",
                  docNumber: propNumber.trim() || "—",
                  issueDate: propIssue,
                  validUntil: propValid,
                  storageLocation: propLoc.trim() || "Brankas Dokumen Rumah",
                  notes: propNotes.trim(),
                };
                store.upsertPropertyDoc(item);
                setPropTitle("");
                setPropNumber("");
                setPropValid("");
                setPropNotes("");
                setIsCreatingProp(false);
                setSelectedPropId(item.id);
                setNotice("Dokumen properti berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Dokumen Properti
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Dokumen
                </label>
                <input
                  type="text"
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  placeholder="Contoh: Sertifikat Hak Milik Rumah Utama"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jenis Dokumen
                  </label>
                  <select
                    value={propType}
                    onChange={(e) =>
                      setPropType(e.target.value as PropertyDocument["docType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="SHM / HGB">SHM / HGB</option>
                    <option value="IMB / PBG">IMB / PBG</option>
                    <option value="PBB Tahunan">PBB Tahunan</option>
                    <option value="Akta Jual Beli / Sewa">
                      Akta Jual Beli / Sewa
                    </option>
                    <option value="Polis Asuransi Properti">
                      Polis Asuransi Properti
                    </option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama / Alamat Properti
                  </label>
                  <input
                    type="text"
                    value={propName}
                    onChange={(e) => setPropName(e.target.value)}
                    placeholder="Rumah Utama"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nomor Dokumen
                  </label>
                  <input
                    type="text"
                    value={propNumber}
                    onChange={(e) => setPropNumber(e.target.value)}
                    placeholder="NOP / Nomor Sertifikat"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi Penyimpanan Fisik
                  </label>
                  <input
                    type="text"
                    value={propLoc}
                    onChange={(e) => setPropLoc(e.target.value)}
                    placeholder="Map Biru / Safe Deposit Box"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Terbit
                  </label>
                  <input
                    type="date"
                    value={propIssue}
                    onChange={(e) => setPropIssue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Berlaku Hingga (opsional)
                  </label>
                  <input
                    type="date"
                    value={propValid}
                    onChange={(e) => setPropValid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={propNotes}
                  onChange={(e) => setPropNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Dokumen
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingProp(false)}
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
      {/* TAB 3: HOUSEHOLD ASSET REGISTER (T03 Master-Detail)               */}
      {/* ================================================================= */}
      {activeTab === "household-asset-register" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              {
                label: "Total Aset Tercatat",
                value: `${store.assets.length}`,
                sublabel: "Elektronik & perabot rumah",
              },
              {
                label: "Estimasi Nilai Perolehan",
                value: formatIdr(
                  store.assets.reduce((s, a) => s + a.purchasePriceIdr, 0)
                ),
                sublabel: "Akumulasi harga beli",
              },
              {
                label: "Aset Bergaransi Aktif",
                value: `${
                  store.assets.filter((a) => {
                    const d = daysUntil(a.warrantyUntil);
                    return d !== null && d >= 0;
                  }).length
                }`,
                tone: "positive",
              },
              {
                label: "Garansi Habis ≤ 60 Hari",
                value: `${
                  store.assets.filter((a) => {
                    const d = daysUntil(a.warrantyUntil);
                    return d !== null && d >= 0 && d <= 60;
                  }).length
                }`,
                tone: "warning",
              },
            ]}
          />

          <T03MasterDetailShell
            items={filteredAssets}
            selectedId={selectedAssetId}
            onSelect={(id) => {
              setIsCreatingAsset(false);
              setSelectedAssetId(id);
            }}
            searchQuery={assetSearch}
            onSearchChange={setAssetSearch}
            searchPlaceholder="Cari nama aset, merek, ruangan, atau nomor seri..."
            filterSlot={
              <select
                value={assetFilterCat}
                onChange={(e) => setAssetFilterCat(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Elektronik">Elektronik</option>
                <option value="Perabotan">Perabotan</option>
                <option value="Peralatan Dapur">Peralatan Dapur</option>
                <option value="Pendingin & Utilitas">
                  Pendingin &amp; Utilitas
                </option>
                <option value="Perangkat Kerja">Perangkat Kerja</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            }
            onNewClick={() => {
              setIsCreatingAsset(true);
              setSelectedAssetId(null);
            }}
            newLabel="Tambah Aset Rumah"
            emptyTitle="Belum ada aset rumah tangga tercatat"
            emptyDesc="Catat kulkas, AC, mesin cuci, perabotan, atau perangkat elektronik bersama beserta tanggal beli dan masa garansinya."
            renderRow={(a) => (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {a.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {a.category} · {a.brandModel} · {a.roomLocation}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-xs font-semibold text-foreground">
                    {a.purchasePriceIdr > 0
                      ? formatIdr(a.purchasePriceIdr)
                      : "—"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Beli {a.purchaseDate}
                  </p>
                </div>
              </div>
            )}
            renderInspector={(a) => {
              const rem = daysUntil(a.warrantyUntil);
              return (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {a.category} · {a.roomLocation}
                    </p>
                    <h3 className="text-lg font-bold text-foreground mt-0.5">
                      {a.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {a.brandModel}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                    <div>
                      <p className="text-muted-foreground">Nilai Perolehan</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {a.purchasePriceIdr > 0
                          ? formatIdr(a.purchasePriceIdr)
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Tanggal Pembelian</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {a.purchaseDate}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Nomor Seri</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {a.serialNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Toko / Vendor</p>
                      <p className="font-semibold text-foreground mt-0.5">
                        {a.vendorName}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Status Garansi</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {!a.warrantyUntil
                          ? "Tidak dicatat"
                          : rem !== null && rem < 0
                            ? `Berakhir ${a.warrantyUntil} (${Math.abs(rem)} hari lalu)`
                            : `Aktif hingga ${a.warrantyUntil} (sisa ${rem} hari)`}
                      </p>
                    </div>
                    {a.notes && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Catatan</p>
                        <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                          {a.notes}
                        </p>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      store.deleteAsset(a.id);
                      setSelectedAssetId(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Aset
                  </button>
                </div>
              );
            }}
            isCreating={isCreatingAsset}
            renderCreateForm={() => (
              <form
                onSubmit={(e) => handleSaveAsset(e, false)}
                className="space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Aset Rumah Tangga
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Aset
                  </label>
                  <input
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Contoh: Mesin Cuci Front Loading"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori
                    </label>
                    <select
                      value={assetCat}
                      onChange={(e) =>
                        setAssetCat(e.target.value as HouseholdAsset["category"])
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Elektronik">Elektronik</option>
                      <option value="Perabotan">Perabotan</option>
                      <option value="Peralatan Dapur">Peralatan Dapur</option>
                      <option value="Pendingin & Utilitas">
                        Pendingin &amp; Utilitas
                      </option>
                      <option value="Perangkat Kerja">Perangkat Kerja</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Ruangan / Lokasi
                    </label>
                    <input
                      type="text"
                      value={assetRoom}
                      onChange={(e) => setAssetRoom(e.target.value)}
                      placeholder="Area Cuci / Ruang Tamu"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Merek &amp; Tipe
                    </label>
                    <input
                      type="text"
                      value={assetBrand}
                      onChange={(e) => setAssetBrand(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nomor Seri
                    </label>
                    <input
                      type="text"
                      value={assetSerial}
                      onChange={(e) => setAssetSerial(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Tanggal Beli
                    </label>
                    <input
                      type="date"
                      value={assetPurchaseDate}
                      onChange={(e) => setAssetPurchaseDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Harga Beli (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={assetPrice}
                      onChange={(e) => setAssetPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Garansi Berlaku s/d
                    </label>
                    <input
                      type="date"
                      value={assetWarrantyUntil}
                      onChange={(e) => setAssetWarrantyUntil(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Toko / Vendor
                    </label>
                    <input
                      type="text"
                      value={assetVendor}
                      onChange={(e) => setAssetVendor(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Bukti Pembelian / Nota
                  </label>
                  <textarea
                    rows={2}
                    value={assetNotes}
                    onChange={(e) => setAssetNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Simpan Aset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingAsset(false)}
                    className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: WARRANTY TRACKER (T03 auto-derived from Asset Register)    */}
      {/* ================================================================= */}
      {activeTab === "warranty-ownership-tracker" && (
        <T03MasterDetailShell
          items={filteredWarrantyAssets}
          selectedId={selectedWarrantyId}
          onSelect={(id) => {
            setIsCreatingWarranty(false);
            setSelectedWarrantyId(id);
          }}
          searchQuery={warrantySearch}
          onSearchChange={setWarrantySearch}
          searchPlaceholder="Cari nama aset, merek, nomor seri, atau vendor garansi..."
          filterSlot={
            <select
              value={warrantyStatusFilter}
              onChange={(e) =>
                setWarrantyStatusFilter(
                  e.target.value as "ALL" | "ACTIVE" | "EXPIRING" | "EXPIRED"
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Aset</option>
              <option value="ACTIVE">Garansi Aktif (&gt;60h)</option>
              <option value="EXPIRING">Segera Berakhir (≤60h)</option>
              <option value="EXPIRED">Garansi Berakhir</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingWarranty(true);
            setSelectedWarrantyId(null);
          }}
          newLabel="Catat Garansi Aset"
          emptyTitle="Belum ada kartu garansi aset tercatat"
          emptyDesc="Data garansi tersinkron otomatis dari Household Asset Register. Tambahkan aset bergaransi baru agar batas klaim mudah dipantau."
          renderRow={(a) => {
            const rem = daysUntil(a.warrantyUntil);
            const statusText = !a.warrantyUntil
              ? "Tanggal garansi belum diisi"
              : rem !== null && rem < 0
                ? `Kedaluwarsa ${Math.abs(rem)}h lalu`
                : rem !== null && rem <= 60
                  ? `Sisa ${rem} hari`
                  : `Aktif · s/d ${a.warrantyUntil}`;
            const statusTone = !a.warrantyUntil
              ? "text-muted-foreground"
              : rem !== null && rem < 0
                ? "text-destructive"
                : rem !== null && rem <= 60
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400";
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {a.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                    {a.brandModel} · SN: {a.serialNumber} · {a.vendorName}
                  </p>
                </div>
                <span className={`text-xs font-semibold tabular-nums shrink-0 ${statusTone}`}>
                  {statusText}
                </span>
              </div>
            );
          }}
          renderInspector={(a) => {
            const rem = daysUntil(a.warrantyUntil);
            return (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {a.category} · {a.brandModel}
                    </p>
                    <h3 className="text-lg font-bold text-foreground mt-0.5">
                      {a.name}
                    </h3>
                  </div>
                  <ShieldCheck className="size-5 text-primary shrink-0" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                  <div>
                    <p className="text-muted-foreground">Nomor Seri</p>
                    <p className="font-semibold text-foreground tabular-nums mt-0.5">
                      {a.serialNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Vendor / Service Center</p>
                    <p className="font-semibold text-foreground mt-0.5">
                      {a.vendorName}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tanggal Pembelian</p>
                    <p className="font-semibold text-foreground tabular-nums mt-0.5">
                      {a.purchaseDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Batas Garansi</p>
                    <p className="font-semibold text-foreground tabular-nums mt-0.5">
                      {a.warrantyUntil || "Belum ditetapkan"}
                      {rem !== null && ` (${rem >= 0 ? `sisa ${rem}h` : "habis"})`}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-border/60 space-y-2">
                  <label className="block text-xs text-muted-foreground">
                    Perbarui Tanggal Akhir Garansi
                  </label>
                  <input
                    type="date"
                    value={a.warrantyUntil}
                    onChange={(e) =>
                      store.upsertAsset({ ...a, warrantyUntil: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                {a.notes && (
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                    Catatan kepemilikan: {a.notes}
                  </p>
                )}
              </div>
            );
          }}
          isCreating={isCreatingWarranty}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => handleSaveAsset(e, true)}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Aset &amp; Kartu Garansi Baru
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Aset
                </label>
                <input
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Contoh: Kulkas 2 Pintu"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Merek &amp; Model
                  </label>
                  <input
                    type="text"
                    value={assetBrand}
                    onChange={(e) => setAssetBrand(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nomor Seri
                  </label>
                  <input
                    type="text"
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Beli
                  </label>
                  <input
                    type="date"
                    value={assetPurchaseDate}
                    onChange={(e) => setAssetPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Berakhir Garansi
                  </label>
                  <input
                    type="date"
                    value={assetWarrantyUntil}
                    onChange={(e) => setAssetWarrantyUntil(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Vendor / Lokasi Nota Garansi
                </label>
                <input
                  type="text"
                  value={assetVendor}
                  onChange={(e) => setAssetVendor(e.target.value)}
                  placeholder="Contoh: Official Store · Nota di Map Elektronik"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Garansi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingWarranty(false)}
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
      {/* TAB 5: UTILITY CONSUMPTION ANALYTICS (T01 + T08 Ledger)           */}
      {/* ================================================================= */}
      {activeTab === "utility-consumption-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Biaya Utilitas",
                value: formatIdr(utilityMetrics.totalCost),
                sublabel: `${store.utilityReadings.length} catatan meteran`,
              },
              {
                label: "Rata-rata per Bulan",
                value: formatIdr(utilityMetrics.avgMonthly),
                sublabel:
                  utilityMetrics.uniqueMonths > 0
                    ? `${utilityMetrics.uniqueMonths} bulan tercatat`
                    : "Belum ada periode",
              },
              {
                label: "Total Listrik Tercatat",
                value: `${utilityMetrics.totalKwh} kWh`,
                sublabel: "Akumulasi PLN",
              },
              {
                label: "Total Air Tercatat",
                value: `${utilityMetrics.totalWater} m³`,
                sublabel: "Akumulasi PDAM",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Tren Biaya Utilitas Bulanan"
                  subtitle="6 periode terakhir berdasarkan input nyata Anda."
                  bars={utilityMonthBars}
                  emptyLabel="Catat pembacaan meteran listrik, air, gas, atau internet untuk melihat grafik bulanan."
                />
                <T01SvgDonutChart
                  title="Porsi Biaya Listrik"
                  pct={utilityMetrics.electricPct}
                  centerLabel="Listrik"
                  legend={[
                    {
                      label: "Listrik (PLN)",
                      value: formatIdr(utilityMetrics.electricCost),
                    },
                    {
                      label: "Air, Gas & Internet",
                      value: formatIdr(
                        Math.max(
                          0,
                          utilityMetrics.totalCost - utilityMetrics.electricCost
                        )
                      ),
                    },
                    {
                      label: "Total Utilitas",
                      value: formatIdr(utilityMetrics.totalCost),
                    },
                  ]}
                />
              </div>

              {/* T08 Utility Ledger */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Riwayat Pembacaan Utilitas ({filteredUtilities.length})
                  </h2>
                  <select
                    value={utilFilterType}
                    onChange={(e) => setUtilFilterType(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="ALL">Semua Utilitas</option>
                    <option value="Listrik (PLN)">Listrik (PLN)</option>
                    <option value="Air (PDAM)">Air (PDAM)</option>
                    <option value="Gas">Gas</option>
                    <option value="Internet">Internet</option>
                  </select>
                </div>

                {filteredUtilities.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada catatan konsumsi utilitas. Masukkan pemakaian bulanan melalui panel kanan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/35 text-muted-foreground border-b border-border/70">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Periode</th>
                          <th className="px-4 py-2.5 font-medium">Utilitas</th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Pemakaian
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Biaya
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredUtilities.map((u) => (
                          <tr key={u.id} className="hover:bg-muted/25">
                            <td className="px-4 py-3 tabular-nums text-muted-foreground">
                              {u.periodMonth}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-foreground">
                                {u.utilityType}
                              </p>
                              {u.meterNote && (
                                <p className="text-[11px] text-muted-foreground">
                                  {u.meterNote}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {u.usageValue} {u.usageUnit}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">
                              {formatIdr(u.costIdr)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => store.deleteUtilityReading(u.id)}
                                className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                                aria-label="Hapus catatan utilitas"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/25 border-t border-border font-semibold text-xs">
                        <tr>
                          <td colSpan={3} className="px-4 py-2.5 text-muted-foreground">
                            Total Baris Terfilter ({filteredUtilities.length} catatan)
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                            {formatIdr(
                              filteredUtilities.reduce((s, u) => s + u.costIdr, 0)
                            )}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel: Add Utility Reading Form */}
            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const item: UtilityReading = {
                    id: uid("util"),
                    periodMonth: utilPeriod,
                    utilityType: utilType,
                    usageValue: Number(utilUsage) || 0,
                    usageUnit: utilUnit,
                    costIdr: Number(utilCost) || 0,
                    meterNote: utilNote.trim(),
                  };
                  store.addUtilityReading(item);
                  setUtilUsage("");
                  setUtilCost("");
                  setUtilNote("");
                  setNotice("Catatan konsumsi utilitas berhasil disimpan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Konsumsi Utilitas Bulanan
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Periode Bulan
                    </label>
                    <input
                      type="month"
                      value={utilPeriod}
                      onChange={(e) => setUtilPeriod(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jenis Utilitas
                    </label>
                    <select
                      value={utilType}
                      onChange={(e) => {
                        const next = e.target
                          .value as UtilityReading["utilityType"];
                        setUtilType(next);
                        if (next === "Listrik (PLN)") setUtilUnit("kWh");
                        else if (next === "Air (PDAM)") setUtilUnit("m³");
                        else if (next === "Gas") setUtilUnit("Tabung");
                        else setUtilUnit("GB/Bulan");
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Listrik (PLN)">Listrik (PLN)</option>
                      <option value="Air (PDAM)">Air (PDAM)</option>
                      <option value="Gas">Gas</option>
                      <option value="Internet">Internet</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jumlah Pemakaian ({utilUnit})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={utilUsage}
                      onChange={(e) => setUtilUsage(e.target.value)}
                      placeholder="320"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Total Biaya (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={utilCost}
                      onChange={(e) => setUtilCost(e.target.value)}
                      placeholder="550000"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Meteran / Efisiensi (opsional)
                  </label>
                  <input
                    type="text"
                    value={utilNote}
                    onChange={(e) => setUtilNote(e.target.value)}
                    placeholder="Contoh: Stand meter awal-akhir atau catatan AC"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Catatan Utilitas
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

export default HouseholdPropertyFinanceApp;
