import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ShariaRecordsDataMode,
  SocialContractKind,
  SocialContributionRecord,
  WaqfAssetCategory,
  WaqfImpactProgram,
} from "../types";
import {
  createRecordId,
  formatIdr,
  formatShortDate,
  nextRecordCode,
} from "../recordsData";

// ============================================================================
// 1. SOCIAL CONTRIBUTION REGISTER
// ============================================================================
const CONTRACT_KIND_LABELS: Record<SocialContractKind, string> = {
  tabarru: "Tabarru'",
  hibah: "Hibah",
  infaq: "Infaq / Sedekah",
  qardh: "Qardh Hasan",
};

interface SocialContributionPaneProps {
  records: SocialContributionRecord[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: SocialContributionRecord) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const SocialContributionPane: React.FC<SocialContributionPaneProps> = ({
  records,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<SocialContractKind | "all">("all");
  const [showForm, setShowForm] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [contractKind, setContractKind] = useState<SocialContractKind>("tabarru");
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [channel, setChannel] = useState("Transfer Bank Syariah");
  const [notes, setNotes] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchKind = kindFilter === "all" || r.contractKind === kindFilter;
      const matchQ =
        !q ||
        r.recipient.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.channel.toLowerCase().includes(q);
      return matchKind && matchQ;
    });
  }, [records, search, kindFilter]);

  const totals = useMemo(() => {
    const grandTotal = records.reduce((s, r) => s + r.amountIdr, 0);
    const verifiedCount = records.filter((r) => r.verified).length;
    const byKind: Record<SocialContractKind, number> = {
      tabarru: 0,
      hibah: 0,
      infaq: 0,
      qardh: 0,
    };
    records.forEach((r) => {
      byKind[r.contractKind] += r.amountIdr;
    });
    return { grandTotal, verifiedCount, byKind };
  }, [records]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountIdr = Number(amountStr.replace(/[^\d]/g, "")) || 0;
    if (!recipient.trim() || amountIdr <= 0) return;
    onUpsert({
      id: createRecordId("soc"),
      code: nextRecordCode("SOC", records.length),
      date,
      contractKind,
      recipient: recipient.trim(),
      purpose: purpose.trim() || "Penyaluran dana sosial syariah",
      amountIdr,
      channel: channel.trim() || "Transfer",
      verified: true,
      notes: notes.trim(),
    });
    setRecipient("");
    setPurpose("");
    setAmountStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Kontribusi Tercatat
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.grandTotal)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {records.length} catatan transaksi
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Tabarru&apos; &amp; Infaq
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.byKind.tabarru + totals.byKind.infaq)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Dana sosial non-komersial
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Pinjaman Qardh Hasan
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.byKind.qardh)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Pokok tanpa bunga (0% riba)
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Tanda Terima Terverifikasi
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {records.length === 0 ? "—" : `${totals.verifiedCount} / ${records.length}`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Status bukti penyaluran
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari penerima, tujuan, atau kode..."
              className="pl-8 pr-3 py-1.5 w-64 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            {(["all", "tabarru", "hibah", "infaq", "qardh"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  kindFilter === k
                    ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                )}
              >
                {k === "all" ? "Semua Akad" : CONTRACT_KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Kontribusi"}</span>
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Tambah Catatan Kontribusi Sosial
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Jenis Akad</span>
              <select
                value={contractKind}
                onChange={(e) => setContractKind(e.target.value as SocialContractKind)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="tabarru">Tabarru&apos; (Dana Kebajikan)</option>
                <option value="hibah">Hibah</option>
                <option value="infaq">Infaq / Sedekah</option>
                <option value="qardh">Qardh Hasan (Pinjaman 0%)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tanggal Penyaluran</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nominal (IDR)</span>
              <input
                type="number"
                min={1}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="Contoh: 2500000"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Penerima Manfaat / Lembaga</span>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Nama penerima atau lembaga"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tujuan / Peruntukan</span>
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Bantuan pendidikan / modal usaha"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Kanal Penyaluran</span>
              <input
                type="text"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                placeholder="Transfer Bank Syariah / Tunai"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="text-neutral-600 dark:text-neutral-400">Catatan Bukti / Akad</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nomor kwitansi, syarat akad, atau catatan pengembalian pokok..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </label>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              Simpan Catatan
            </button>
          </div>
        </form>
      )}

      {/* Table or Empty State */}
      {records.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan kontribusi sosial tersimpan
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            Catat penyaluran Tabarru&apos;, Hibah, Infaq/Sedekah, atau Qardh Hasan Anda agar riwayat dana sosial terdokumentasi rapi di browser ini.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Kontribusi Pertama</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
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
                <th className="py-3 px-4 font-medium">Kode &amp; Tanggal</th>
                <th className="py-3 px-4 font-medium">Penerima &amp; Peruntukan</th>
                <th className="py-3 px-4 font-medium">Akad &amp; Kanal</th>
                <th className="py-3 px-4 font-medium text-right">Nominal</th>
                <th className="py-3 px-4 font-medium">Bukti</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50 transition-colors"
                >
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <div className="font-mono text-neutral-900 dark:text-neutral-100 font-medium">
                      {item.code}
                    </div>
                    <div className="text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                      {formatShortDate(item.date)}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-neutral-900 dark:text-neutral-100">
                      {item.recipient}
                    </div>
                    <div className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {item.purpose}
                    </div>
                    {item.notes && (
                      <div className="text-neutral-400 dark:text-neutral-500 mt-1">
                        {item.notes}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 align-top whitespace-nowrap text-neutral-600 dark:text-neutral-300">
                    <span>{CONTRACT_KIND_LABELS[item.contractKind]}</span>
                    <span className="mx-1.5 text-neutral-400" aria-hidden="true">·</span>
                    <span className="text-neutral-500 dark:text-neutral-400">{item.channel}</span>
                  </td>
                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                    {formatIdr(item.amountIdr)}
                  </td>
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onUpsert({ ...item, verified: !item.verified })}
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-medium cursor-pointer",
                        item.verified
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-700 dark:text-amber-400"
                      )}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{item.verified ? "Terverifikasi" : "Belum Bukti"}</span>
                    </button>
                  </td>
                  <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Hapus ${item.code}`}
                      className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500 dark:text-neutral-400">
                    Tidak ada catatan yang cocok dengan filter pencarian saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. WAQF IMPACT ANALYTICS
// ============================================================================
const WAQF_CATEGORY_LABELS: Record<WaqfAssetCategory, string> = {
  "wakaf-uang": "Wakaf Uang",
  "wakaf-properti": "Wakaf Properti",
  "wakaf-produktif": "Wakaf Produktif",
  "wakaf-sosial": "Wakaf Sosial",
};

interface WaqfImpactPaneProps {
  programs: WaqfImpactProgram[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: WaqfImpactProgram) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const WaqfImpactPane: React.FC<WaqfImpactPaneProps> = ({
  programs,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [programName, setProgramName] = useState("");
  const [nazhir, setNazhir] = useState("");
  const [category, setCategory] = useState<WaqfAssetCategory>("wakaf-uang");
  const [principalStr, setPrincipalStr] = useState("");
  const [surplusStr, setSurplusStr] = useState("");
  const [beneficiariesStr, setBeneficiariesStr] = useState("");
  const [sector, setSector] = useState("Pendidikan & Kesehatan");
  const [notes, setNotes] = useState("");

  const metrics = useMemo(() => {
    const totalPrincipal = programs.reduce((s, p) => s + p.principalIdr, 0);
    const totalSurplus = programs.reduce((s, p) => s + p.distributedSurplusIdr, 0);
    const totalBeneficiaries = programs.reduce((s, p) => s + p.beneficiariesCount, 0);
    const effectiveYieldPct =
      totalPrincipal > 0 ? (totalSurplus / totalPrincipal) * 100 : null;
    return {
      totalPrincipal,
      totalSurplus,
      totalBeneficiaries,
      effectiveYieldPct,
    };
  }, [programs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const principalIdr = Number(principalStr.replace(/[^\d]/g, "")) || 0;
    const distributedSurplusIdr = Number(surplusStr.replace(/[^\d]/g, "")) || 0;
    const beneficiariesCount = Number(beneficiariesStr.replace(/[^\d]/g, "")) || 0;
    if (!programName.trim() || principalIdr <= 0) return;

    onUpsert({
      id: createRecordId("wqf"),
      code: nextRecordCode("WQF", programs.length),
      programName: programName.trim(),
      nazhir: nazhir.trim() || "Nazhir Internal / BWI",
      category,
      principalIdr,
      distributedSurplusIdr,
      beneficiariesCount,
      sector: sector.trim() || "Sosial Umat",
      lastAuditDate: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
    });
    setProgramName("");
    setNazhir("");
    setPrincipalStr("");
    setSurplusStr("");
    setBeneficiariesStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Pokok Aset Wakaf (Mauquf)
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(metrics.totalPrincipal)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Nilai pokok abadi yang dijaga utuh
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Manfaat Disalurkan (Mauquf &apos;Alaih)
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatIdr(metrics.totalSurplus)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Surplus / hasil pengelolaan tersalurkan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Rasio Manfaat terhadap Pokok
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {metrics.effectiveYieldPct === null
              ? "—"
              : `${metrics.effectiveYieldPct.toFixed(2)}%`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Dihitung murni dari data program
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Penerima Manfaat
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {programs.length === 0
              ? "—"
              : new Intl.NumberFormat("id-ID").format(metrics.totalBeneficiaries)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            Dari {programs.length} program wakaf
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Analisis dampak wakaf memisahkan pokok aset abadi dari hasil pengelolaan yang disalurkan kepada penerima manfaat.
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Tambah Program Wakaf"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Catat Program &amp; Dampak Wakaf
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Program Wakaf</span>
              <input
                type="text"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                placeholder="Contoh: Wakaf Uang Klinik Masyarakat"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nazhir Pengelola</span>
              <input
                type="text"
                value={nazhir}
                onChange={(e) => setNazhir(e.target.value)}
                placeholder="Nama yayasan / nazhir BWI"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Kategori Aset Wakaf</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as WaqfAssetCategory)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="wakaf-uang">Wakaf Uang</option>
                <option value="wakaf-properti">Wakaf Properti</option>
                <option value="wakaf-produktif">Wakaf Produktif</option>
                <option value="wakaf-sosial">Wakaf Sosial</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nilai Pokok Wakaf (IDR)</span>
              <input
                type="number"
                min={1}
                value={principalStr}
                onChange={(e) => setPrincipalStr(e.target.value)}
                placeholder="100000000"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Manfaat / Surplus Disalurkan (IDR)</span>
              <input
                type="number"
                min={0}
                value={surplusStr}
                onChange={(e) => setSurplusStr(e.target.value)}
                placeholder="7500000"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Jumlah Penerima Manfaat</span>
              <input
                type="number"
                min={0}
                value={beneficiariesStr}
                onChange={(e) => setBeneficiariesStr(e.target.value)}
                placeholder="250"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Sektor Dampak</span>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Kesehatan / Pendidikan / Air Bersih / Ekonomi"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Catatan Laporan Nazhir</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Instrumen penempatan pokok & bukti penyaluran manfaat"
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
              Simpan Program
            </button>
          </div>
        </form>
      )}

      {/* Program Analytics List or Empty State */}
      {programs.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada program wakaf yang tercatat
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            Tambahkan aset wakaf uang, wakaf produktif, atau wakaf sosial untuk memantau rasio hasil manfaat serta jangkauan penerima manfaat secara transparan.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Program Wakaf</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {programs.map((p) => {
            const shareOfPrincipal =
              metrics.totalPrincipal > 0
                ? (p.principalIdr / metrics.totalPrincipal) * 100
                : 0;
            const yieldPct =
              p.principalIdr > 0
                ? (p.distributedSurplusIdr / p.principalIdr) * 100
                : 0;
            return (
              <div
                key={p.id}
                className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono text-neutral-700 dark:text-neutral-300">
                        {p.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{WAQF_CATEGORY_LABELS[p.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.sector}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Audit {formatShortDate(p.lastAuditDate)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {p.programName}
                    </h3>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Nazhir: {p.nazhir}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    aria-label={`Hapus ${p.programName}`}
                    className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 self-start cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-900 text-xs">
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">Pokok Wakaf</div>
                    <div className="mt-0.5 font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatIdr(p.principalIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">
                      Manfaat Tersalurkan ({yieldPct.toFixed(2)}%)
                    </div>
                    <div className="mt-0.5 font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatIdr(p.distributedSurplusIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500 dark:text-neutral-400">Penerima Manfaat</div>
                    <div className="mt-0.5 font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                      {new Intl.NumberFormat("id-ID").format(p.beneficiariesCount)} jiwa
                    </div>
                  </div>
                </div>

                {/* Proportional Portfolio Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    <span>Porsi dari total portofolio wakaf</span>
                    <span>{shareOfPrincipal.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(2, shareOfPrincipal))}%` }}
                    />
                  </div>
                </div>

                {p.notes && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {p.notes}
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
