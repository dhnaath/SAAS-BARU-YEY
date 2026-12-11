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
  T05CalendarGrid,
  T26CoursePlayer,
  type T26LessonItem,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WealthFlowTaxAutoTab =
  | "tax-records"
  | "tax-analysis"
  | "tax-guide"
  | "payment-schedule"
  | "savings-automation";

interface TaxRecord {
  id: string;
  taxYear: string;
  taxType: "PPh 21" | "PPh Final" | "PBB" | "PKB" | "SPT Tahunan" | "Lainnya";
  referenceNo: string;
  taxableIncome: number;
  taxPaid: number;
  status: "Lunas & Dilaporkan" | "Sudah Bayar" | "Belum Bayar";
  date: string;
  notes: string;
}

interface PaymentScheduleItem {
  id: string;
  title: string;
  category: string;
  dueDate: string;
  dueTime: string;
  amount: number;
  recurrence: "Bulanan" | "Kuartalan" | "Tahunan" | "Sekali";
  paid: boolean;
}

interface SavingsRule {
  id: string;
  name: string;
  trigger: "Tanggal Gajian" | "Setiap Awal Bulan" | "Mingguan" | "Setiap Bonus Masuk";
  destination: string;
  allocationType: "Persentase (%)" | "Nominal Tetap (Rp)";
  value: number;
  active: boolean;
}

interface WealthFlowTaxAutoState {
  taxRecords: TaxRecord[];
  completedGuideIds: string[];
  schedules: PaymentScheduleItem[];
  savingsRules: SavingsRule[];
  monthlyIncomeBasis: number;
  paydayDayOfMonth: number;

  upsertTaxRecord: (item: TaxRecord) => void;
  deleteTaxRecord: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
  addSchedule: (item: PaymentScheduleItem) => void;
  toggleSchedulePaid: (id: string) => void;
  deleteSchedule: (id: string) => void;
  addSavingsRule: (item: SavingsRule) => void;
  toggleSavingsRule: (id: string) => void;
  deleteSavingsRule: (id: string) => void;
  setAutomationConfig: (patch: {
    monthlyIncomeBasis?: number;
    paydayDayOfMonth?: number;
  }) => void;
}

const useWealthFlowTaxAutoStore = create<WealthFlowTaxAutoState>()(
  persist(
    (set) => ({
      taxRecords: [],
      completedGuideIds: [],
      schedules: [],
      savingsRules: [],
      monthlyIncomeBasis: 0,
      paydayDayOfMonth: 25,

      upsertTaxRecord: (item) =>
        set((s) => ({
          taxRecords: s.taxRecords.some((x) => x.id === item.id)
            ? s.taxRecords.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.taxRecords],
        })),
      deleteTaxRecord: (id) =>
        set((s) => ({ taxRecords: s.taxRecords.filter((x) => x.id !== id) })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
      addSchedule: (item) =>
        set((s) => ({ schedules: [item, ...s.schedules] })),
      toggleSchedulePaid: (id) =>
        set((s) => ({
          schedules: s.schedules.map((x) =>
            x.id === id ? { ...x, paid: !x.paid } : x
          ),
        })),
      deleteSchedule: (id) =>
        set((s) => ({ schedules: s.schedules.filter((x) => x.id !== id) })),
      addSavingsRule: (item) =>
        set((s) => ({ savingsRules: [item, ...s.savingsRules] })),
      toggleSavingsRule: (id) =>
        set((s) => ({
          savingsRules: s.savingsRules.map((x) =>
            x.id === id ? { ...x, active: !x.active } : x
          ),
        })),
      deleteSavingsRule: (id) =>
        set((s) => ({
          savingsRules: s.savingsRules.filter((x) => x.id !== id),
        })),
      setAutomationConfig: (patch) => set((s) => ({ ...s, ...patch })),
    }),
    {
      name: "wealth_flow_tax_auto_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAX_GUIDE_LESSONS: T26LessonItem[] = [
  {
    id: "tax-ptkp",
    category: "Dasar PPh Orang Pribadi",
    title: "Memahami PTKP & Tarif Progresif PPh 21",
    summary:
      "Penghasilan Tidak Kena Pajak (PTKP) menentukan batas penghasilan neto tahunan yang bebas pajak berdasarkan status perkawinan dan jumlah tanggungan (maksimal 3).",
    takeaway:
      "Tarif pajak progresif hanya berlaku atas lapisan penghasilan kena pajak (PKP) di atas PTKP, bukan atas seluruh penghasilan bruto.",
    steps: [
      "Hitung penghasilan neto setahun setelah dikurangi biaya jabatan dan iuran pensiun/JHT yang dibayar sendiri.",
      "Kurangkan PTKP sesuai status TK/0 hingga K/3 untuk memperoleh Penghasilan Kena Pajak (PKP).",
      "Terapkan lapisan tarif progresif UU HPP (5%, 15%, 25%, 30%, 35%) secara berjenjang.",
    ],
  },
  {
    id: "tax-bupot",
    category: "Kepatuhan Dokumen",
    title: "Mengarsipkan Bukti Potong & NTPN",
    summary:
      "Setiap pemotongan pajak oleh pemberi kerja (Formulir 1721-A1/A2) maupun penyetoran mandiri (kode billing & NTPN) wajib disimpan sebagai kredit pajak sah.",
    takeaway:
      "Simpan dokumen bukti potong dan BPE SPT Tahunan minimal 5–10 tahun untuk menghadapi klarifikasi atau pemeriksaan pajak.",
    steps: [
      "Minta formulir bukti potong dari pemberi kerja atau pemotong pajak setiap awal tahun.",
      "Verifikasi kesesuaian NPWP/NIK, penghasilan bruto, dan total pajak yang telah dipotong.",
      "Catat nomor referensi/NTPN pada tab Tax Records agar mudah direkonsiliasi.",
    ],
  },
  {
    id: "tax-spt",
    category: "Pelaporan Tahunan",
    title: "Checklist Pelaporan SPT Tahunan Orang Pribadi",
    summary:
      "Pelaporan SPT Tahunan OP jatuh tempo setiap tanggal 31 Maret tahun berikutnya dan mencakup laporan penghasilan, daftar harta akhir tahun, serta daftar kewajiban/utang.",
    takeaway:
      "Pastikan perubahan saldo harta dari tahun sebelumnya konsisten dengan akumulasi penghasilan neto yang dilaporkan.",
    steps: [
      "Siapkan daftar saldo rekening, properti, kendaraan, efek, dan utang per 31 Desember.",
      "Pisahkan penghasilan objek pajak progresif, penghasilan final (deposito/saham/properti), dan bukan objek pajak (hibah/waris sesuai ketentuan).",
      "Simpan Bukti Penerimaan Elektronik (BPE) setelah submit berhasil.",
    ],
  },
  {
    id: "tax-efficiency",
    category: "Perencanaan Legal",
    title: "Efisiensi Pajak Legal dalam Manajemen Kekayaan",
    summary:
      "Perencanaan pajak legal (tax planning) memanfaatkan instrumen yang diakui peraturan tanpa melanggar ketentuan perpajakan.",
    takeaway:
      "Kenali perbedaan perlakuan pajak final vs non-final pada instrumen investasi agar imbal hasil bersih (after-tax return) lebih optimal.",
    steps: [
      "Catat zakat atau sumbangan keagamaan wajib ke lembaga resmi sebagai pengurang penghasilan bruto sesuai ketentuan.",
      "Bandingkan pajak final kupon obligasi, dividen yang diinvestasikan kembali, dan reksa dana non-objek pajak.",
      "Evaluasi tarif pajak efektif setiap tahun melalui tab Tax Analysis.",
    ],
  },
];

const TAB_HEADINGS: Record<
  WealthFlowTaxAutoTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "tax-records": {
    title: "Tax Records",
    subtitle:
      "Arsip bukti potong, penyetoran pajak (NTPN), PBB, pajak kendaraan, dan Bukti Penerimaan Elektronik SPT Tahunan.",
    templateCode: "T03 Tax Master-Detail",
  },
  "tax-analysis": {
    title: "Tax Analysis",
    subtitle:
      "Hitung tarif pajak efektif (effective tax rate) dan distribusi beban pajak berdasarkan arsip pajak tercatat.",
    templateCode: "T01 Tax Burden Analytics",
  },
  "tax-guide": {
    title: "Tax Guide",
    subtitle:
      "Panduan terstruktur kepatuhan perpajakan pribadi mulai dari PTKP, bukti potong, hingga rekonsiliasi SPT Tahunan.",
    templateCode: "T26 Learning & Guide Player",
  },
  "payment-schedule": {
    title: "Payment Schedule",
    subtitle:
      "Kalender dan daftar jatuh tempo pembayaran tagihan rutin agar tidak terjadi keterlambatan atau denda.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "savings-automation": {
    title: "Savings Automation",
    subtitle:
      "Konfigurasi aturan alokasi tabungan dan investasi otomatis setiap tanggal gajian atau pemicu arus masuk.",
    templateCode: "T29 Automation Rules",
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

export interface WealthFlowTaxAutomationAppProps {
  activeTab: WealthFlowTaxAutoTab;
  onChangeTab: (tab: WealthFlowTaxAutoTab) => void;
  onBackToHub: () => void;
}

export function WealthFlowTaxAutomationApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthFlowTaxAutomationAppProps) {
  const store = useWealthFlowTaxAutoStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tax records state
  const [taxSearch, setTaxSearch] = useState("");
  const [selectedTaxId, setSelectedTaxId] = useState<string | null>(null);
  const [isCreatingTax, setIsCreatingTax] = useState(false);
  const [tYear, setTYear] = useState(String(new Date().getFullYear()));
  const [tType, setTType] = useState<TaxRecord["taxType"]>("PPh 21");
  const [tRef, setTRef] = useState("");
  const [tIncome, setTIncome] = useState("");
  const [tPaid, setTPaid] = useState("");
  const [tStatus, setTStatus] = useState<TaxRecord["status"]>("Lunas & Dilaporkan");
  const [tDate, setTDate] = useState(todayIso());
  const [tNotes, setTNotes] = useState("");

  // Schedule state
  const [calDate, setCalDate] = useState(todayIso());
  const [selectedSchedId, setSelectedSchedId] = useState<string | null>(null);
  const [sTitle, setSTitle] = useState("");
  const [sCat, setSCat] = useState("");
  const [sTime, setSTime] = useState("09:00");
  const [sAmt, setSAmt] = useState("");
  const [sRec, setSRec] = useState<PaymentScheduleItem["recurrence"]>("Bulanan");

  // Savings automation state
  const [configSection, setConfigSection] = useState("rules");
  const [rName, setRName] = useState("");
  const [rTrigger, setRTrigger] = useState<SavingsRule["trigger"]>("Tanggal Gajian");
  const [rDest, setRDest] = useState("");
  const [rType, setRType] = useState<SavingsRule["allocationType"]>("Persentase (%)");
  const [rVal, setRVal] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "tax-records",
        label: `Tax Records (${store.taxRecords.length})`,
        active: activeTab === "tax-records",
        onSelect: () => onChangeTab("tax-records"),
      },
      {
        id: "tax-analysis",
        label: "Tax Analysis",
        active: activeTab === "tax-analysis",
        onSelect: () => onChangeTab("tax-analysis"),
      },
      {
        id: "tax-guide",
        label: "Tax Guide",
        active: activeTab === "tax-guide",
        onSelect: () => onChangeTab("tax-guide"),
      },
      {
        id: "payment-schedule",
        label: `Schedule (${store.schedules.length})`,
        active: activeTab === "payment-schedule",
        onSelect: () => onChangeTab("payment-schedule"),
      },
      {
        id: "savings-automation",
        label: `Savings Rules (${store.savingsRules.length})`,
        active: activeTab === "savings-automation",
        onSelect: () => onChangeTab("savings-automation"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.taxRecords.length,
      store.schedules.length,
      store.savingsRules.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "tax-records", label: "Tax Records", count: store.taxRecords.length },
      { id: "tax-analysis", label: "Tax Analysis" },
      { id: "tax-guide", label: "Tax Guide" },
      { id: "payment-schedule", label: "Payment Schedule", count: store.schedules.length },
      { id: "savings-automation", label: "Savings Auto", count: store.savingsRules.length },
    ],
    [store.taxRecords.length, store.schedules.length, store.savingsRules.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      taxRecords: store.taxRecords,
      schedules: store.schedules,
      savingsRules: store.savingsRules,
      monthlyIncomeBasis: store.monthlyIncomeBasis,
      paydayDayOfMonth: store.paydayDayOfMonth,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-flow-tax-auto-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTax = useMemo(() => {
    const q = taxSearch.trim().toLowerCase();
    return store.taxRecords.filter((t) => {
      if (!q) return true;
      return (
        t.taxType.toLowerCase().includes(q) ||
        t.taxYear.includes(q) ||
        t.referenceNo.toLowerCase().includes(q)
      );
    });
  }, [store.taxRecords, taxSearch]);

  const taxStats = useMemo(() => {
    const totalPaid = store.taxRecords.reduce((s, t) => s + t.taxPaid, 0);
    const totalIncome = store.taxRecords.reduce((s, t) => s + t.taxableIncome, 0);
    const effectiveRate =
      totalIncome > 0 ? Math.round((totalPaid / totalIncome) * 1000) / 10 : 0;
    const unpaidCount = store.taxRecords.filter((t) => t.status === "Belum Bayar").length;
    const types: TaxRecord["taxType"][] = [
      "PPh 21",
      "PPh Final",
      "PBB",
      "PKB",
      "SPT Tahunan",
      "Lainnya",
    ];
    const bars = types
      .map((tp) => {
        const val = store.taxRecords
          .filter((t) => t.taxType === tp)
          .reduce((s, t) => s + t.taxPaid, 0);
        return { label: tp, value: val, displayValue: fmtIdr(val) };
      })
      .filter((b) => b.value > 0);
    return { totalPaid, totalIncome, effectiveRate, unpaidCount, bars };
  }, [store.taxRecords]);

  const savingsProjection = useMemo(() => {
    return store.savingsRules
      .filter((r) => r.active)
      .reduce((sum, r) => {
        if (r.allocationType === "Persentase (%)") {
          return sum + Math.round((store.monthlyIncomeBasis * r.value) / 100);
        }
        return sum + r.value;
      }, 0);
  }, [store.savingsRules, store.monthlyIncomeBasis]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthFlowTaxAutoTab)}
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
            title="Ekspor JSON Tax & Automation"
            aria-label="Ekspor JSON Tax & Automation"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Tax & Automation"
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

      {/* TAB 1: TAX RECORDS */}
      {activeTab === "tax-records" && (
        <T03MasterDetailShell
          items={filteredTax}
          selectedId={selectedTaxId}
          onSelect={(id) => {
            setIsCreatingTax(false);
            setSelectedTaxId(id);
          }}
          searchQuery={taxSearch}
          onSearchChange={setTaxSearch}
          searchPlaceholder="Cari jenis pajak, tahun, atau nomor NTPN/BPE..."
          onNewClick={() => {
            setIsCreatingTax(true);
            setSelectedTaxId(null);
          }}
          newLabel="Tambah Arsip Pajak"
          emptyTitle="Belum ada arsip pajak tercatat"
          emptyDesc="Simpan bukti potong PPh 21, NTPN, PBB, atau bukti pelaporan SPT Tahunan Anda di sini."
          renderRow={(t) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {t.taxType} · Tahun {t.taxYear}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  Ref {t.referenceNo || "-"} · {t.date} · {t.status}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(t.taxPaid)}
              </span>
            </div>
          )}
          renderInspector={(t) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {t.taxType} ({t.taxYear})
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Ref {t.referenceNo || "-"} · {t.date} · {t.status}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Dasar Pengenaan</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(t.taxableIncome)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <p className="text-muted-foreground">Pajak Dibayar</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {fmtIdr(t.taxPaid)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t.notes || "Tidak ada catatan."}</p>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteTaxRecord(t.id);
                    setSelectedTaxId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Arsip
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingTax}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const rec: TaxRecord = {
                  id: uid("tax"),
                  taxYear: tYear.trim() || String(new Date().getFullYear()),
                  taxType: tType,
                  referenceNo: tRef.trim(),
                  taxableIncome: Math.max(0, Number(tIncome) || 0),
                  taxPaid: Math.max(0, Number(tPaid) || 0),
                  status: tStatus,
                  date: tDate,
                  notes: tNotes.trim(),
                };
                store.upsertTaxRecord(rec);
                setSelectedTaxId(rec.id);
                setIsCreatingTax(false);
                setTRef("");
                setTIncome("");
                setTPaid("");
                setTNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">Arsip Pajak Baru</h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={tType}
                  onChange={(e) => setTType(e.target.value as TaxRecord["taxType"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="PPh 21">PPh 21</option>
                  <option value="PPh Final">PPh Final</option>
                  <option value="PBB">PBB</option>
                  <option value="PKB">PKB</option>
                  <option value="SPT Tahunan">SPT Tahunan</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
                <input
                  value={tYear}
                  onChange={(e) => setTYear(e.target.value)}
                  placeholder="Tahun Pajak"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={tRef}
                  onChange={(e) => setTRef(e.target.value)}
                  placeholder="No. NTPN / BPE / Bupot"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="date"
                  value={tDate}
                  onChange={(e) => setTDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={tIncome}
                  onChange={(e) => setTIncome(e.target.value)}
                  placeholder="Dasar penghasilan (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={tPaid}
                  onChange={(e) => setTPaid(e.target.value)}
                  placeholder="Nominal pajak (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <select
                value={tStatus}
                onChange={(e) => setTStatus(e.target.value as TaxRecord["status"])}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                <option value="Lunas & Dilaporkan">Lunas &amp; Dilaporkan</option>
                <option value="Sudah Bayar">Sudah Bayar</option>
                <option value="Belum Bayar">Belum Bayar</option>
              </select>
              <textarea
                rows={2}
                value={tNotes}
                onChange={(e) => setTNotes(e.target.value)}
                placeholder="Catatan tambahan"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingTax(false)}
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

      {/* TAB 2: TAX ANALYSIS */}
      {activeTab === "tax-analysis" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Total Pajak Tercatat", value: fmtIdr(taxStats.totalPaid) },
              { label: "Total Dasar Penghasilan", value: fmtIdr(taxStats.totalIncome) },
              { label: "Tarif Pajak Efektif", value: `${taxStats.effectiveRate}%` },
              {
                label: "Belum Dibayar",
                value: String(taxStats.unpaidCount),
                tone: taxStats.unpaidCount > 0 ? "warning" : "positive",
              },
            ]}
          />
          <T01SvgBarChart
            title="Distribusi Beban Pajak per Jenis"
            bars={taxStats.bars}
            emptyLabel="Belum ada arsip pajak untuk dianalisis. Tambahkan data pada tab Tax Records."
          />
        </div>
      )}

      {/* TAB 3: TAX GUIDE */}
      {activeTab === "tax-guide" && (
        <T26CoursePlayer
          lessons={TAX_GUIDE_LESSONS}
          completedIds={store.completedGuideIds}
          onToggleComplete={store.toggleGuideComplete}
        />
      )}

      {/* TAB 4: PAYMENT SCHEDULE */}
      {activeTab === "payment-schedule" && (
        <T05CalendarGrid
          selectedDate={calDate}
          onChangeDate={setCalDate}
          events={store.schedules.map((s) => ({
            id: s.id,
            date: s.dueDate,
            startHour: Math.min(21, Math.max(6, Number(s.dueTime.slice(0, 2)) || 9)),
            timeLabel: s.dueTime,
            title: `${s.title} (${fmtIdr(s.amount)})`,
            meta: `${s.recurrence} · ${s.paid ? "Lunas" : "Menunggu"}`,
            done: s.paid,
          }))}
          selectedEventId={selectedSchedId}
          onSelectEvent={(id) => setSelectedSchedId(id)}
          onSlotClick={(hour) => setSTime(`${String(hour).padStart(2, "0")}:00`)}
          rightPanel={
            <div className="space-y-4">
              <form
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!sTitle.trim()) return;
                  store.addSchedule({
                    id: uid("sched"),
                    title: sTitle.trim(),
                    category: sCat.trim() || "Tagihan",
                    dueDate: calDate,
                    dueTime: sTime,
                    amount: Math.max(0, Number(sAmt) || 0),
                    recurrence: sRec,
                    paid: false,
                  });
                  setSTitle("");
                  setSCat("");
                  setSAmt("");
                  setNotice("Jadwal pembayaran ditambahkan.");
                }}
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Pembayaran ({calDate})
                </h2>
                <input
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="Nama tagihan (mis. Listrik, Internet, Cicilan)"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={sCat}
                    onChange={(e) => setSCat(e.target.value)}
                    placeholder="Kategori"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                  />
                  <input
                    type="time"
                    value={sTime}
                    onChange={(e) => setSTime(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={sAmt}
                    onChange={(e) => setSAmt(e.target.value)}
                    placeholder="Nominal (Rp)"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                  <select
                    value={sRec}
                    onChange={(e) =>
                      setSRec(e.target.value as PaymentScheduleItem["recurrence"])
                    }
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                  >
                    <option value="Bulanan">Bulanan</option>
                    <option value="Kuartalan">Kuartalan</option>
                    <option value="Tahunan">Tahunan</option>
                    <option value="Sekali">Sekali</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" /> Tambah Jadwal
                </button>
              </form>

              {store.schedules.length > 0 && (
                <div className="rounded-2xl border border-border bg-card divide-y divide-border/70">
                  {store.schedules.map((sc) => (
                    <div key={sc.id} className="px-4 py-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => store.toggleSchedulePaid(sc.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {sc.paid ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold truncate ${
                              sc.paid ? "line-through text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {sc.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {sc.dueDate} · {fmtIdr(sc.amount)} · {sc.recurrence}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteSchedule(sc.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus jadwal"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
        />
      )}

      {/* TAB 5: SAVINGS AUTOMATION */}
      {activeTab === "savings-automation" && (
        <T29ConfigShell
          sections={[
            {
              id: "rules",
              label: "Aturan Alokasi Otomatis",
              desc: "Daftar aturan transfer tabungan & investasi",
            },
            {
              id: "basis",
              label: "Basis Pendapatan & Gajian",
              desc: "Referensi nominal bulanan & tanggal eksekusi",
            },
          ]}
          activeSectionId={configSection}
          onSelectSection={setConfigSection}
        >
          {configSection === "rules" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Aturan Tabungan Otomatis
                  </h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Estimasi alokasi aktif / bulan: {fmtIdr(savingsProjection)}
                  </p>
                </div>
              </div>

              <form
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border/80 bg-muted/20 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rName.trim()) return;
                  store.addSavingsRule({
                    id: uid("sav"),
                    name: rName.trim(),
                    trigger: rTrigger,
                    destination: rDest.trim() || "Rekening Tabungan",
                    allocationType: rType,
                    value: Math.max(0, Number(rVal) || 0),
                    active: true,
                  });
                  setRName("");
                  setRDest("");
                  setRVal("");
                }}
              >
                <input
                  value={rName}
                  onChange={(e) => setRName(e.target.value)}
                  placeholder="Nama aturan (mis. Sisihkan Dana Darurat)"
                  required
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  value={rDest}
                  onChange={(e) => setRDest(e.target.value)}
                  placeholder="Rekening / Kantong tujuan"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={rTrigger}
                  onChange={(e) => setRTrigger(e.target.value as SavingsRule["trigger"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Tanggal Gajian">Tanggal Gajian</option>
                  <option value="Setiap Awal Bulan">Setiap Awal Bulan</option>
                  <option value="Mingguan">Mingguan</option>
                  <option value="Setiap Bonus Masuk">Setiap Bonus Masuk</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={rType}
                    onChange={(e) =>
                      setRType(e.target.value as SavingsRule["allocationType"])
                    }
                    className="px-2.5 py-2 rounded-xl border border-border bg-background text-xs"
                  >
                    <option value="Persentase (%)">Persentase (%)</option>
                    <option value="Nominal Tetap (Rp)">Nominal (Rp)</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={rVal}
                    onChange={(e) => setRVal(e.target.value)}
                    placeholder="Nilai"
                    className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Tambah Aturan
                  </button>
                </div>
              </form>

              {store.savingsRules.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Belum ada aturan tabungan otomatis. Tambahkan aturan pertama Anda di atas.
                </p>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                  {store.savingsRules.map((r) => (
                    <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{r.name}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {r.trigger} → {r.destination} ·{" "}
                          {r.allocationType === "Persentase (%)"
                            ? `${r.value}%`
                            : fmtIdr(r.value)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => store.toggleSavingsRule(r.id)}
                          className={`px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                            r.active
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {r.active ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteSavingsRule(r.id)}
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
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Basis Otomatisasi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Basis Pendapatan Bulanan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={store.monthlyIncomeBasis || ""}
                    onChange={(e) =>
                      store.setAutomationConfig({
                        monthlyIncomeBasis: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="Digunakan untuk hitung aturan berbasis %"
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Tanggal Gajian Rutin (1–31)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={store.paydayDayOfMonth}
                    onChange={(e) =>
                      store.setAutomationConfig({
                        paydayDayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 25)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Aturan ini berfungsi sebagai cetak biru pengingat dan perhitungan nominal transfer otomatis (auto-debit / standing instruction) pada bank Anda.
              </p>
            </div>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}
