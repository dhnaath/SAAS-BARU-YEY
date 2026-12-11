import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  RibaCategory,
  RibaExposureItem,
  RibaRemediationStatus,
  ShariaRecordsDataMode,
  ShariaScreeningEntry,
  UserWealthAssetItem,
  ZakatAssetRuleStatus,
} from "../types";
import {
  ZAKAT_CLASSIFICATION_GUIDE,
  createRecordId,
  formatIdr,
  formatShortDate,
  nextRecordCode,
} from "../recordsData";

// ============================================================================
// 6. WEALTH CLASSIFICATION GUIDE + LOCAL ASSET WORKSHEET
// ============================================================================
const ZAKAT_RULE_LABELS: Record<ZakatAssetRuleStatus, string> = {
  "wajib-zakat": "Wajib Zakat",
  "wajib-jika-produktif": "Wajib atas Hasil Bersih",
  "tidak-wajib": "Dikecualikan (Konsumsi)",
  "pengurang-utang": "Pengurang Utang Lancar",
};

interface ZakatClassificationPaneProps {
  assets: UserWealthAssetItem[];
  goldPricePerGramIdr: number;
  dataMode: ShariaRecordsDataMode;
  onUpsertAsset: (item: UserWealthAssetItem) => void;
  onDeleteAsset: (id: string) => void;
  onChangeGoldPrice: (price: number) => void;
  onSwitchToSimulation: () => void;
}

export const ZakatClassificationPane: React.FC<ZakatClassificationPaneProps> = ({
  assets,
  goldPricePerGramIdr,
  dataMode,
  onUpsertAsset,
  onDeleteAsset,
  onChangeGoldPrice,
  onSwitchToSimulation,
}) => {
  const [guideFilter, setGuideFilter] = useState<ZakatAssetRuleStatus | "all">("all");
  const [guideSearch, setGuideSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [assetName, setAssetName] = useState("");
  const [guideCategoryId, setGuideCategoryId] = useState(ZAKAT_CLASSIFICATION_GUIDE[0].id);
  const [valueStr, setValueStr] = useState("");
  const [notes, setNotes] = useState("");

  const filteredGuide = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return ZAKAT_CLASSIFICATION_GUIDE.filter((g) => {
      const matchRule = guideFilter === "all" || g.ruleStatus === guideFilter;
      const matchQ =
        !q ||
        g.assetName.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.practicalNote.toLowerCase().includes(q);
      return matchRule && matchQ;
    });
  }, [guideFilter, guideSearch]);

  const worksheet = useMemo(() => {
    const nisabIdr = 85 * goldPricePerGramIdr;
    const zakatableTotal = assets
      .filter(
        (a) =>
          a.classification === "wajib-zakat" ||
          a.classification === "wajib-jika-produktif"
      )
      .reduce((s, a) => s + a.valueIdr, 0);
    const exemptTotal = assets
      .filter((a) => a.classification === "tidak-wajib")
      .reduce((s, a) => s + a.valueIdr, 0);
    const deductibleDebt = assets
      .filter((a) => a.classification === "pengurang-utang")
      .reduce((s, a) => s + a.valueIdr, 0);
    const netZakatable = Math.max(0, zakatableTotal - deductibleDebt);
    const meetsNisab = assets.length > 0 && nisabIdr > 0 && netZakatable >= nisabIdr;
    const estimatedZakat = meetsNisab ? netZakatable * 0.025 : 0;
    return {
      nisabIdr,
      zakatableTotal,
      exemptTotal,
      deductibleDebt,
      netZakatable,
      meetsNisab,
      estimatedZakat,
    };
  }, [assets, goldPricePerGramIdr]);

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(valueStr.replace(/[^\d]/g, "")) || 0;
    if (!assetName.trim() || val <= 0) return;
    const guide =
      ZAKAT_CLASSIFICATION_GUIDE.find((g) => g.id === guideCategoryId) ||
      ZAKAT_CLASSIFICATION_GUIDE[0];
    onUpsertAsset({
      id: createRecordId("wlt"),
      name: assetName.trim(),
      guideCategoryId: guide.id,
      classification: guide.ruleStatus,
      valueIdr: val,
      notes: notes.trim(),
    });
    setAssetName("");
    setValueStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Section A: Public Reference Guide */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Panduan Klasifikasi Aset Zakat Maal (Referensi Fikih &amp; BAZNAS)
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Rujukan klasifikasi jenis harta yang wajib dizakati, dikecualikan untuk kebutuhan pribadi, serta kewajiban yang menjadi pengurang.
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Cari jenis harta..."
              className="pl-8 pr-3 py-1.5 w-60 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-neutral-900 dark:text-neutral-100"
            />
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 overflow-x-auto max-w-full">
          {(
            [
              "all",
              "wajib-zakat",
              "wajib-jika-produktif",
              "tidak-wajib",
              "pengurang-utang",
            ] as const
          ).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setGuideFilter(r)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                guideFilter === r
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              {r === "all" ? "Semua Kategori" : ZAKAT_RULE_LABELS[r]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGuide.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={cn(
                    "font-medium",
                    item.ruleStatus === "wajib-zakat"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : item.ruleStatus === "pengurang-utang"
                        ? "text-amber-700 dark:text-amber-400"
                        : "text-neutral-700 dark:text-neutral-300"
                  )}
                >
                  {ZAKAT_RULE_LABELS[item.ruleStatus]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{item.haulRequired ? "Syarat Haul 1 Thn" : "Tanpa Haul"}</span>
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {item.assetName}
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {item.practicalNote}
              </p>
              <div className="pt-1.5 border-t border-neutral-100 dark:border-neutral-900 text-[11px] text-neutral-500 dark:text-neutral-400">
                <span>Tarif: {item.rateLabel}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>Rujukan: {item.fiqhBasis}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section B: Interactive Local Asset Classification Worksheet */}
      <section className="pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Lembar Klasifikasi Harta Pribadi &amp; Estimasi Nisab
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Masukkan daftar aset dan utang lancar Anda untuk memisahkan porsi wajib zakat terhadap nisab 85 gram emas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
              <span className="whitespace-nowrap">Harga Emas / gr (IDR):</span>
              <input
                type="number"
                min={100000}
                step={50000}
                value={goldPricePerGramIdr}
                onChange={(e) => onChangeGoldPrice(Number(e.target.value) || 0)}
                className="w-32 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-mono tabular-nums text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showForm ? "Tutup Form" : "Tambah Aset"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Ambang Nisab (85 gr Emas)
            </div>
            <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
              {formatIdr(worksheet.nisabIdr)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Harta Bersih Kena Zakat
            </div>
            <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
              {formatIdr(worksheet.netZakatable)}
            </div>
            <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
              Dikurangi utang lancar {formatIdr(worksheet.deductibleDebt)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Status Nisab
            </div>
            <div className="mt-1.5 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {assets.length === 0
                ? "Belum Ada Data"
                : worksheet.meetsNisab
                  ? "Mencapai Nisab"
                  : "Di Bawah Nisab"}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Estimasi Zakat (2,5%)
            </div>
            <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {assets.length === 0 ? "—" : formatIdr(worksheet.estimatedZakat)}
            </div>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddAsset}
            className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Nama Aset / Kewajiban</span>
                <input
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Contoh: Tabungan Syariah / Emas 25gr"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Klasifikasi Fikih</span>
                <select
                  value={guideCategoryId}
                  onChange={(e) => setGuideCategoryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                >
                  {ZAKAT_CLASSIFICATION_GUIDE.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.category} — {ZAKAT_RULE_LABELS[g.ruleStatus]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Nilai (IDR)</span>
                <input
                  type="number"
                  min={1}
                  value={valueStr}
                  onChange={(e) => setValueStr(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Catatan Haul / Keterangan</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tanggal mulai haul atau keterangan kepemilikan..."
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Simpan Aset
              </button>
            </div>
          </form>
        )}

        {assets.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-2.5">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Lembar klasifikasi aset masih kosong
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Tambahkan aset dan kewajiban lancar Anda untuk mengklasifikasikan basis harta wajib zakat secara lokal.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Aset Pertama</span>
              </button>
              {dataMode === "local" && (
                <button
                  type="button"
                  onClick={onSwitchToSimulation}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Pratinjau Simulasi</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 divide-y divide-neutral-200 dark:divide-neutral-800">
            {assets.map((a) => (
              <div
                key={a.id}
                className="p-4 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="font-medium text-neutral-900 dark:text-neutral-100">
                    {a.name}
                  </div>
                  <div className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                    <span>{ZAKAT_RULE_LABELS[a.classification]}</span>
                    {a.notes && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{a.notes}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={cn(
                      "font-mono tabular-nums font-medium",
                      a.classification === "pengurang-utang"
                        ? "text-amber-700 dark:text-amber-400"
                        : "text-neutral-900 dark:text-neutral-100"
                    )}
                  >
                    {a.classification === "pengurang-utang" ? "-" : ""}
                    {formatIdr(a.valueIdr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteAsset(a.id)}
                    aria-label={`Hapus ${a.name}`}
                    className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 7. SHARIA SCREENING HISTORY (OJK / DES QUANTITATIVE RATIOS)
// ============================================================================
interface ShariaScreeningPaneProps {
  entries: ShariaScreeningEntry[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: ShariaScreeningEntry) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

function evaluateDesScreening(e: ShariaScreeningEntry) {
  const debtRatioPct =
    e.totalAssetsIdr > 0 ? (e.interestDebtIdr / e.totalAssetsIdr) * 100 : 0;
  const nonHalalRevPct =
    e.totalRevenueIdr > 0 ? (e.nonHalalRevenueIdr / e.totalRevenueIdr) * 100 : 0;
  const passDebt = debtRatioPct <= 45;
  const passRev = nonHalalRevPct <= 10;
  const passedAll = e.coreBusinessHalal && passDebt && passRev;
  return { debtRatioPct, nonHalalRevPct, passDebt, passRev, passedAll };
}

export const ShariaScreeningPane: React.FC<ShariaScreeningPaneProps> = ({
  entries,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [ticker, setTicker] = useState("");
  const [issuerName, setIssuerName] = useState("");
  const [sector, setSector] = useState("");
  const [totalAssetsStr, setTotalAssetsStr] = useState("");
  const [interestDebtStr, setInterestDebtStr] = useState("");
  const [totalRevStr, setTotalRevStr] = useState("");
  const [nonHalalRevStr, setNonHalalRevStr] = useState("");
  const [coreBusinessHalal, setCoreBusinessHalal] = useState(true);
  const [notes, setNotes] = useState("");

  const stats = useMemo(() => {
    let passed = 0;
    let flagged = 0;
    entries.forEach((e) => {
      if (evaluateDesScreening(e).passedAll) passed += 1;
      else flagged += 1;
    });
    return { passed, flagged };
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAssetsIdr = Number(totalAssetsStr.replace(/[^\d]/g, "")) || 0;
    const interestDebtIdr = Number(interestDebtStr.replace(/[^\d]/g, "")) || 0;
    const totalRevenueIdr = Number(totalRevStr.replace(/[^\d]/g, "")) || 0;
    const nonHalalRevenueIdr = Number(nonHalalRevStr.replace(/[^\d]/g, "")) || 0;
    if (!ticker.trim() || totalAssetsIdr <= 0 || totalRevenueIdr <= 0) return;

    onUpsert({
      id: createRecordId("scr"),
      code: nextRecordCode("DES", entries.length),
      ticker: ticker.trim().toUpperCase(),
      issuerName: issuerName.trim() || ticker.trim().toUpperCase(),
      sector: sector.trim() || "Umum",
      screenDate: new Date().toISOString().slice(0, 10),
      totalAssetsIdr,
      interestDebtIdr,
      totalRevenueIdr,
      nonHalalRevenueIdr,
      coreBusinessHalal,
      notes: notes.trim(),
    });
    setTicker("");
    setIssuerName("");
    setSector("");
    setTotalAssetsStr("");
    setInterestDebtStr("");
    setTotalRevStr("");
    setNonHalalRevStr("");
    setCoreBusinessHalal(true);
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Riwayat Penapisan
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {entries.length} emiten
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Memenuhi Parameter OJK / DES
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {entries.length === 0 ? "—" : `${stats.passed} emiten`}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Utang berbunga ≤ 45% · Pendapatan non-halal ≤ 10%
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Melampaui Ambang / Perlu Tinjauan
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-rose-700 dark:text-rose-400">
            {entries.length === 0 ? "—" : `${stats.flagged} emiten`}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Alat pencatatan skrining kuantitatif mengacu pada kriteria OJK / DES (bukan penetapan fatwa resmi).
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Hasil Skrining"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Catat Penapisan Rasio Keuangan Emiten
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Kode Ticker</span>
              <input
                type="text"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                placeholder="Contoh: TLKM"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 uppercase font-mono"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Emiten</span>
              <input
                type="text"
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
                placeholder="PT ..."
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Sektor Usaha</span>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Telekomunikasi / Konsumer / Energi"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Total Aset (IDR)</span>
              <input
                type="number"
                min={1}
                value={totalAssetsStr}
                onChange={(e) => setTotalAssetsStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Total Utang Berbasis Bunga (IDR)</span>
              <input
                type="number"
                min={0}
                value={interestDebtStr}
                onChange={(e) => setInterestDebtStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Total Pendapatan Usaha (IDR)</span>
              <input
                type="number"
                min={1}
                value={totalRevStr}
                onChange={(e) => setTotalRevStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Pendapatan Non-Halal / Bunga (IDR)</span>
              <input
                type="number"
                min={0}
                value={nonHalalRevStr}
                onChange={(e) => setNonHalalRevStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 pt-5">
              <input
                type="checkbox"
                checked={coreBusinessHalal}
                onChange={(e) => setCoreBusinessHalal(e.target.checked)}
                className="rounded border-neutral-300"
              />
              <span>Kegiatan usaha utama tidak bertentangan dengan prinsip syariah</span>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Sumber Laporan Keuangan / Catatan</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="LK Tahunan / Kuartalan & catatan cleansing dividen"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              Simpan Skrining
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada riwayat penapisan saham syariah
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Catat hasil uji rasio utang berbasis bunga (≤45%) dan pendapatan non-halal (≤10%) dari laporan keuangan emiten yang Anda evaluasi.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Skrining Pertama</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                <th className="py-3 px-4 font-medium">Emiten &amp; Tanggal</th>
                <th className="py-3 px-4 font-medium text-right">Utang Bunga / Aset (≤45%)</th>
                <th className="py-3 px-4 font-medium text-right">Non-Halal / Rev (≤10%)</th>
                <th className="py-3 px-4 font-medium">Evaluasi Parameter</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {entries.map((item) => {
                const res = evaluateDesScreening(item);
                return (
                  <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50">
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        <span className="font-mono mr-1.5">{item.ticker}</span>
                        <span>{item.issuerName}</span>
                      </div>
                      <div className="text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                        {item.sector} · {formatShortDate(item.screenDate)}
                      </div>
                      {item.notes && (
                        <div className="text-neutral-400 dark:text-neutral-500 mt-1">
                          {item.notes}
                        </div>
                      )}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-4 align-top text-right font-mono tabular-nums font-medium whitespace-nowrap",
                        res.passDebt
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400"
                      )}
                    >
                      {res.debtRatioPct.toFixed(2)}%
                    </td>
                    <td
                      className={cn(
                        "py-3 px-4 align-top text-right font-mono tabular-nums font-medium whitespace-nowrap",
                        res.passRev
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400"
                      )}
                    >
                      {res.nonHalalRevPct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          res.passedAll
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        )}
                      >
                        {res.passedAll ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {res.passedAll ? "Memenuhi Parameter DES" : "Melewati Ambang / Tinjau"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 align-top text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Hapus ${item.ticker}`}
                        className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. RIBA EXPOSURE ASSESSMENT
// ============================================================================
const RIBA_CATEGORY_LABELS: Record<RibaCategory, string> = {
  "riba-qardh": "Riba Qardh (Bunga Pinjaman / Jasa Giro)",
  "riba-nasiah": "Riba Nasi'ah (Tambahan Penundaan)",
  "riba-fadhl": "Riba Fadhl (Pertukaran Barang Ribawi Tidak Setara)",
  "denda-keterlambatan": "Denda Keterlambatan Berbunga",
};

const RIBA_STATUS_LABELS: Record<RibaRemediationStatus, string> = {
  teridentifikasi: "Teridentifikasi",
  "rencana-hijrah": "Rencana Hijrah",
  "dalam-pelunasan": "Dalam Pelunasan",
  "bersih-selesai": "Bersih / Selesai",
};

interface RibaExposurePaneProps {
  items: RibaExposureItem[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: RibaExposureItem) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const RibaExposurePane: React.FC<RibaExposurePaneProps> = ({
  items,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [facilityName, setFacilityName] = useState("");
  const [institution, setInstitution] = useState("");
  const [ribaCategory, setRibaCategory] = useState<RibaCategory>("riba-qardh");
  const [principalStr, setPrincipalStr] = useState("0");
  const [interestStr, setInterestStr] = useState("");
  const [cleansingStr, setCleansingStr] = useState("0");
  const [status, setStatus] = useState<RibaRemediationStatus>("teridentifikasi");
  const [targetExitDate, setTargetExitDate] = useState("");
  const [mitigationPlan, setMitigationPlan] = useState("");

  const metrics = useMemo(() => {
    const activeItems = items.filter((i) => i.status !== "bersih-selesai");
    const totalPrincipal = activeItems.reduce((s, i) => s + i.principalIdr, 0);
    const totalInterest = items.reduce((s, i) => s + i.interestOrPenaltyIdr, 0);
    const totalCleansed = items.reduce((s, i) => s + i.cleansingAllocatedIdr, 0);
    const pendingCleansing = Math.max(0, totalInterest - totalCleansed);
    return {
      activeCount: activeItems.length,
      totalPrincipal,
      totalInterest,
      pendingCleansing,
    };
  }, [items]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const interestOrPenaltyIdr = Number(interestStr.replace(/[^\d]/g, "")) || 0;
    const principalIdr = Number(principalStr.replace(/[^\d]/g, "")) || 0;
    const cleansingAllocatedIdr = Number(cleansingStr.replace(/[^\d]/g, "")) || 0;
    if (!facilityName.trim()) return;

    onUpsert({
      id: createRecordId("rib"),
      code: nextRecordCode("RIB", items.length),
      facilityName: facilityName.trim(),
      institution: institution.trim() || "Lembaga Keuangan",
      ribaCategory,
      principalIdr,
      interestOrPenaltyIdr,
      cleansingAllocatedIdr,
      status,
      targetExitDate,
      mitigationPlan: mitigationPlan.trim(),
    });
    setFacilityName("");
    setInstitution("");
    setPrincipalStr("0");
    setInterestStr("");
    setCleansingStr("0");
    setMitigationPlan("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Eksposur Aktif Belum Selesai
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {items.length === 0 ? "—" : `${metrics.activeCount} fasilitas`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            Total {items.length} catatan asesmen
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Pokok Fasilitas Terpapar
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(metrics.totalPrincipal)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Target migrasi / pelunasan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Unsur Bunga / Denda
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-rose-700 dark:text-rose-400">
            {formatIdr(metrics.totalInterest)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Teridentifikasi perlu pemisahan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Sisa Belum Cleansing
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {formatIdr(metrics.pendingCleansing)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Disalurkan ke dana sosial non-zakat
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Inventarisasi rekening, pinjaman, atau klausa denda berbunga untuk merencanakan pembersihan (cleansing) dan hijrah akad syariah.
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Tambah Asesmen Riba"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Catat Eksposur &amp; Rencana Pembersihan Riba
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Fasilitas / Rekening</span>
              <input
                type="text"
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                placeholder="Contoh: Jasa Giro Rekening Operasional"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Institusi / Pihak</span>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Nama bank / penyedia pembiayaan"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Kategori Indikator Riba</span>
              <select
                value={ribaCategory}
                onChange={(e) => setRibaCategory(e.target.value as RibaCategory)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {(Object.keys(RIBA_CATEGORY_LABELS) as RibaCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {RIBA_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Pokok Terpapar (IDR)</span>
              <input
                type="number"
                min={0}
                value={principalStr}
                onChange={(e) => setPrincipalStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nilai Bunga / Denda (IDR)</span>
              <input
                type="number"
                min={0}
                value={interestStr}
                onChange={(e) => setInterestStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Sudah Dialokasikan Cleansing (IDR)</span>
              <input
                type="number"
                min={0}
                value={cleansingStr}
                onChange={(e) => setCleansingStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Status Remediasi</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RibaRemediationStatus)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {(Object.keys(RIBA_STATUS_LABELS) as RibaRemediationStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {RIBA_STATUS_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Target Tanggal Keluar / Bersih</span>
              <input
                type="date"
                value={targetExitDate}
                onChange={(e) => setTargetExitDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Rencana Hijrah / Mitigasi</span>
              <input
                type="text"
                value={mitigationPlan}
                onChange={(e) => setMitigationPlan(e.target.value)}
                placeholder="Langkah pelunasan, migrasi bank syariah, atau penyaluran dana cleansing"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              Simpan Asesmen
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan asesmen eksposur riba
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Catat rekening berbunga, pinjaman konvensional, atau klausa denda untuk melacak kebutuhan cleansing dana dan jadwal hijrah akad.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Mulai Asesmen Pertama</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const remaining = Math.max(
              0,
              item.interestOrPenaltyIdr - item.cleansingAllocatedIdr
            );
            return (
              <div
                key={item.id}
                className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono text-neutral-700 dark:text-neutral-300">
                        {item.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{RIBA_CATEGORY_LABELS[item.ribaCategory]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.institution}</span>
                      {item.targetExitDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Target {formatShortDate(item.targetExitDate)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {item.facilityName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpsert({
                          ...item,
                          status: e.target.value as RibaRemediationStatus,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs text-neutral-800 dark:text-neutral-200"
                    >
                      {(Object.keys(RIBA_STATUS_LABELS) as RibaRemediationStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {RIBA_STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Hapus ${item.code}`}
                      className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-900 text-xs">
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">Pokok Fasilitas</div>
                    <div className="mt-0.5 font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100">
                      {formatIdr(item.principalIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">Unsur Bunga / Denda</div>
                    <div className="mt-0.5 font-mono tabular-nums font-medium text-rose-700 dark:text-rose-400">
                      {formatIdr(item.interestOrPenaltyIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">Sisa Cleansing</div>
                    <div className="mt-0.5 font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400">
                      {formatIdr(remaining)}
                    </div>
                  </div>
                </div>

                {item.mitigationPlan && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {item.mitigationPlan}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
