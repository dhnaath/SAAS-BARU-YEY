import React, { useMemo, useState } from "react";
import { Eye, Plus, Trash2, X } from "lucide-react";
import type {
  DistributionStatus,
  PartnershipCapitalEntry,
  PartnershipScheme,
  ProfitSharingRecord,
  ShariaRecordsDataMode,
  TakafulClaimStatus,
  TakafulContributionEntry,
} from "../types";
import {
  createRecordId,
  formatIdr,
  formatShortDate,
  nextRecordCode,
} from "../recordsData";

// ============================================================================
// 3. MUDHARABAH PROFIT-SHARING DISTRIBUTION RECORD
// ============================================================================
const DISTRIBUTION_STATUS_LABELS: Record<DistributionStatus, string> = {
  terjadwal: "Terjadwal",
  dibagikan: "Sudah Dibagikan",
  "ditahan-audit": "Ditahan (Audit)",
};

interface ProfitSharingPaneProps {
  records: ProfitSharingRecord[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: ProfitSharingRecord) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const ProfitSharingPane: React.FC<ProfitSharingPaneProps> = ({
  records,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [period, setPeriod] = useState("Q1 2026");
  const [ventureName, setVentureName] = useState("");
  const [shahibulMaal, setShahibulMaal] = useState("");
  const [mudharib, setMudharib] = useState("");
  const [netProfitStr, setNetProfitStr] = useState("");
  const [nisbahStr, setNisbahStr] = useState("40");
  const [status, setStatus] = useState<DistributionStatus>("dibagikan");
  const [distributionDate, setDistributionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");

  const summary = useMemo(() => {
    let totalProfit = 0;
    let totalShahibulShare = 0;
    let totalMudharibShare = 0;
    let lossCount = 0;
    records.forEach((r) => {
      if (r.netProfitLossIdr >= 0) {
        totalProfit += r.netProfitLossIdr;
        const sm = (r.netProfitLossIdr * r.shahibulNisbahPct) / 100;
        totalShahibulShare += sm;
        totalMudharibShare += r.netProfitLossIdr - sm;
      } else {
        lossCount += 1;
        totalShahibulShare += r.netProfitLossIdr;
      }
    });
    return { totalProfit, totalShahibulShare, totalMudharibShare, lossCount };
  }, [records]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const netProfitLossIdr = Number(netProfitStr);
    const shahibulNisbahPct = Math.min(100, Math.max(0, Number(nisbahStr) || 0));
    if (!ventureName.trim() || Number.isNaN(netProfitLossIdr)) return;
    onUpsert({
      id: createRecordId("mud"),
      code: nextRecordCode("MUD", records.length),
      period: period.trim() || "Periode Berjalan",
      ventureName: ventureName.trim(),
      shahibulMaal: shahibulMaal.trim() || "Shahibul Maal",
      mudharib: mudharib.trim() || "Mudharib",
      netProfitLossIdr,
      shahibulNisbahPct,
      status,
      distributionDate,
      notes: notes.trim(),
    });
    setVentureName("");
    setShahibulMaal("");
    setMudharib("");
    setNetProfitStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Akumulasi Laba Bersih
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(summary.totalProfit)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {records.length} periode distribusi
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Porsi Bersih Shahibul Maal
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(summary.totalShahibulShare)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Termasuk tanggung jawab kerugian non-kelalaian
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Porsi Bersih Mudharib
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatIdr(summary.totalMudharibShare)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Bagian pengelola atas hasil usaha
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Periode Rugi / Audit
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {records.length === 0 ? "—" : `${summary.lossCount} periode`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Kaidah Mudharabah (DSN-MUI No. 07)
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Laba dibagi sesuai nisbah; bila terjadi kerugian usaha tanpa kelalaian mudharib, kerugian finansial ditanggung modal (Shahibul Maal).
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Distribusi Bagi Hasil"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Catat Periode Bagi Hasil Mudharabah
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Usaha / Proyek</span>
              <input
                type="text"
                value={ventureName}
                onChange={(e) => setVentureName(e.target.value)}
                placeholder="Contoh: Kemitraan Pengolahan Kopi"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Periode Laporan</span>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="Q1 2026 / Mar 2026"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tanggal Distribusi</span>
              <input
                type="date"
                value={distributionDate}
                onChange={(e) => setDistributionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Shahibul Maal (Pemodal)</span>
              <input
                type="text"
                value={shahibulMaal}
                onChange={(e) => setShahibulMaal(e.target.value)}
                placeholder="Nama pemodal"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Mudharib (Pengelola)</span>
              <input
                type="text"
                value={mudharib}
                onChange={(e) => setMudharib(e.target.value)}
                placeholder="Nama pengelola usaha"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">
                Laba / Rugi Bersih (IDR, negatif jika rugi)
              </span>
              <input
                type="number"
                value={netProfitStr}
                onChange={(e) => setNetProfitStr(e.target.value)}
                placeholder="Contoh: 25000000 atau -5000000"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">
                Nisbah Shahibul Maal (%) — Mudharib otomatis {100 - (Number(nisbahStr) || 0)}%
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={nisbahStr}
                onChange={(e) => setNisbahStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Status Distribusi</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DistributionStatus)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="terjadwal">Terjadwal</option>
                <option value="dibagikan">Sudah Dibagikan</option>
                <option value="ditahan-audit">Ditahan (Audit)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Catatan Audit / Bukti</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Referensi laporan laba-rugi"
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
              Simpan Distribusi
            </button>
          </div>
        </form>
      )}

      {records.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan distribusi bagi hasil Mudharabah
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Catat realisasi laba atau rugi per periode agar porsi Shahibul Maal dan Mudharib terhitung otomatis sesuai nisbah akad.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Distribusi Pertama</span>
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
                <th className="py-3 px-4 font-medium">Periode &amp; Usaha</th>
                <th className="py-3 px-4 font-medium">Nisbah</th>
                <th className="py-3 px-4 font-medium text-right">Laba / Rugi</th>
                <th className="py-3 px-4 font-medium text-right">Shahibul Maal</th>
                <th className="py-3 px-4 font-medium text-right">Mudharib</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {records.map((r) => {
                const isLoss = r.netProfitLossIdr < 0;
                const smShare = isLoss
                  ? r.netProfitLossIdr
                  : (r.netProfitLossIdr * r.shahibulNisbahPct) / 100;
                const mdShare = isLoss ? 0 : r.netProfitLossIdr - smShare;
                return (
                  <tr key={r.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50">
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {r.ventureName}
                      </div>
                      <div className="text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                        {r.code} · {r.period} · {formatShortDate(r.distributionDate)}
                      </div>
                      <div className="text-neutral-400 dark:text-neutral-500 mt-0.5">
                        {r.shahibulMaal} / {r.mudharib}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top tabular-nums whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                      {r.shahibulNisbahPct}% : {100 - r.shahibulNisbahPct}%
                    </td>
                    <td
                      className={`py-3 px-4 align-top text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                        isLoss
                          ? "text-rose-700 dark:text-rose-400"
                          : "text-neutral-900 dark:text-neutral-100"
                      }`}
                    >
                      {formatIdr(r.netProfitLossIdr)}
                    </td>
                    <td className="py-3 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-neutral-800 dark:text-neutral-200">
                      {formatIdr(smShare)}
                    </td>
                    <td className="py-3 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap text-emerald-700 dark:text-emerald-400">
                      {formatIdr(mdShare)}
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <select
                        value={r.status}
                        onChange={(e) =>
                          onUpsert({
                            ...r,
                            status: e.target.value as DistributionStatus,
                          })
                        }
                        className="px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs text-neutral-800 dark:text-neutral-200"
                      >
                        {(
                          Object.keys(DISTRIBUTION_STATUS_LABELS) as DistributionStatus[]
                        ).map((st) => (
                          <option key={st} value={st}>
                            {DISTRIBUTION_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 align-top text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(r.id)}
                        aria-label={`Hapus ${r.code}`}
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
// 4. MUSHARAKAH PARTNERSHIP CAPITAL TRACKER
// ============================================================================
const SCHEME_LABELS: Record<PartnershipScheme, string> = {
  "syirkah-inan": "Syirkah 'Inan",
  "musyarakah-mutanaqisah": "Musyarakah Mutanaqisah (MMQ)",
  "syirkah-amwal": "Syirkah Amwal",
};

interface PartnershipCapitalPaneProps {
  partnerships: PartnershipCapitalEntry[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: PartnershipCapitalEntry) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const PartnershipCapitalPane: React.FC<PartnershipCapitalPaneProps> = ({
  partnerships,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [partnershipName, setPartnershipName] = useState("");
  const [scheme, setScheme] = useState<PartnershipScheme>("musyarakah-mutanaqisah");
  const [partnerAName, setPartnerAName] = useState("Mitra Pengelola");
  const [partnerACapStr, setPartnerACapStr] = useState("");
  const [partnerBName, setPartnerBName] = useState("Mitra Pemodal");
  const [partnerBCapStr, setPartnerBCapStr] = useState("");
  const [targetBuyoutStr, setTargetBuyoutStr] = useState("");
  const [notes, setNotes] = useState("");

  const totalCombinedCapital = useMemo(
    () =>
      partnerships.reduce(
        (s, p) => s + p.partnerACapitalIdr + p.partnerBCapitalIdr,
        0
      ),
    [partnerships]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const capA = Number(partnerACapStr.replace(/[^\d]/g, "")) || 0;
    const capB = Number(partnerBCapStr.replace(/[^\d]/g, "")) || 0;
    if (!partnershipName.trim() || capA + capB <= 0) return;

    onUpsert({
      id: createRecordId("mus"),
      code: nextRecordCode("MUS", partnerships.length),
      partnershipName: partnershipName.trim(),
      scheme,
      partnerAName: partnerAName.trim() || "Mitra A",
      partnerACapitalIdr: capA,
      partnerBName: partnerBName.trim() || "Mitra B",
      partnerBCapitalIdr: capB,
      targetBuyoutIdr: Number(targetBuyoutStr.replace(/[^\d]/g, "")) || 0,
      startDate: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
    });
    setPartnershipName("");
    setPartnerACapStr("");
    setPartnerBCapStr("");
    setTargetBuyoutStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
        <div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Modal Syirkah Aktif ({partnerships.length} kemitraan)
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totalCombinedCapital)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Tambah Kemitraan Syirkah"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Catat Penyertaan Modal Musyarakah
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Kemitraan / Aset</span>
              <input
                type="text"
                value={partnershipName}
                onChange={(e) => setPartnershipName(e.target.value)}
                placeholder="Contoh: Syirkah Ruko Usaha"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Skema Musyarakah</span>
              <select
                value={scheme}
                onChange={(e) => setScheme(e.target.value as PartnershipScheme)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="musyarakah-mutanaqisah">Musyarakah Mutanaqisah (MMQ)</option>
                <option value="syirkah-inan">Syirkah &apos;Inan</option>
                <option value="syirkah-amwal">Syirkah Amwal</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">
                Target Buyout Total (IDR, opsional untuk MMQ)
              </span>
              <input
                type="number"
                min={0}
                value={targetBuyoutStr}
                onChange={(e) => setTargetBuyoutStr(e.target.value)}
                placeholder="0 jika non-MMQ"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Mitra A</span>
              <input
                type="text"
                value={partnerAName}
                onChange={(e) => setPartnerAName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Modal Mitra A (IDR)</span>
              <input
                type="number"
                min={0}
                value={partnerACapStr}
                onChange={(e) => setPartnerACapStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Mitra B</span>
              <input
                type="text"
                value={partnerBName}
                onChange={(e) => setPartnerBName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Modal Mitra B (IDR)</span>
              <input
                type="number"
                min={0}
                value={partnerBCapStr}
                onChange={(e) => setPartnerBCapStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Catatan Akad &amp; Ketentuan Proporsi Rugi</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ketentuan porsi kepemilikan, jadwal pembelian porsi, atau aturan bagi rugi..."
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
              Simpan Kemitraan
            </button>
          </div>
        </form>
      )}

      {partnerships.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada kemitraan modal Musyarakah tercatat
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Pantau proporsi modal para mitra, porsi kepemilikan syirkah, dan progres pembelian bertahap Musyarakah Mutanaqisah (MMQ).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kemitraan Pertama</span>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {partnerships.map((p) => {
            const total = p.partnerACapitalIdr + p.partnerBCapitalIdr;
            const pctA = total > 0 ? (p.partnerACapitalIdr / total) * 100 : 0;
            const pctB = 100 - pctA;
            return (
              <div
                key={p.id}
                className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono text-neutral-700 dark:text-neutral-300">
                        {p.code}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{SCHEME_LABELS[p.scheme]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">Mulai {formatShortDate(p.startDate)}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {p.partnershipName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    aria-label={`Hapus ${p.partnershipName}`}
                    className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Capital Split Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                      {p.partnerAName} ({pctA.toFixed(1)}%)
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {p.partnerBName} ({pctB.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500"
                      style={{ width: `${pctA}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    <span>{formatIdr(p.partnerACapitalIdr)}</span>
                    <span>Total {formatIdr(total)}</span>
                    <span>{formatIdr(p.partnerBCapitalIdr)}</span>
                  </div>
                </div>

                {p.targetBuyoutIdr > 0 && (
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Progres Buyout MMQ ({p.partnerAName})
                    </span>
                    <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                      {Math.min(100, (p.partnerACapitalIdr / p.targetBuyoutIdr) * 100).toFixed(1)}% dari{" "}
                      {formatIdr(p.targetBuyoutIdr)}
                    </span>
                  </div>
                )}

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

// ============================================================================
// 5. TAKAFUL CONTRIBUTION TRACKER
// ============================================================================
const TAKAFUL_STATUS_LABELS: Record<TakafulClaimStatus, string> = {
  "aktif-tanpa-klaim": "Aktif · Tanpa Klaim",
  "klaim-diproses": "Klaim Diproses",
  "klaim-cair": "Klaim Cair",
  "surplus-dibagikan": "Surplus Underwriting Dibagikan",
};

interface TakafulContributionPaneProps {
  entries: TakafulContributionEntry[];
  dataMode: ShariaRecordsDataMode;
  onUpsert: (item: TakafulContributionEntry) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const TakafulContributionPane: React.FC<TakafulContributionPaneProps> = ({
  entries,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [policyName, setPolicyName] = useState("");
  const [operator, setOperator] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tabarruStr, setTabarruStr] = useState("");
  const [ujrahStr, setUjrahStr] = useState("");
  const [investmentStr, setInvestmentStr] = useState("0");
  const [claimStatus, setClaimStatus] = useState<TakafulClaimStatus>("aktif-tanpa-klaim");
  const [notes, setNotes] = useState("");

  const totals = useMemo(() => {
    const total = entries.reduce((s, e) => s + e.totalContributionIdr, 0);
    const tabarru = entries.reduce((s, e) => s + e.tabarruPoolIdr, 0);
    const ujrah = entries.reduce((s, e) => s + e.ujrahFeeIdr, 0);
    const invest = entries.reduce((s, e) => s + e.investmentPoolIdr, 0);
    return { total, tabarru, ujrah, invest };
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tabarruPoolIdr = Number(tabarruStr.replace(/[^\d]/g, "")) || 0;
    const ujrahFeeIdr = Number(ujrahStr.replace(/[^\d]/g, "")) || 0;
    const investmentPoolIdr = Number(investmentStr.replace(/[^\d]/g, "")) || 0;
    const totalContributionIdr = tabarruPoolIdr + ujrahFeeIdr + investmentPoolIdr;
    if (!policyName.trim() || totalContributionIdr <= 0) return;

    onUpsert({
      id: createRecordId("tak"),
      code: nextRecordCode("TAK", entries.length),
      policyName: policyName.trim(),
      operator: operator.trim() || "Operator Takaful Syariah",
      date,
      totalContributionIdr,
      tabarruPoolIdr,
      ujrahFeeIdr,
      investmentPoolIdr,
      claimStatus,
      notes: notes.trim(),
    });
    setPolicyName("");
    setOperator("");
    setTabarruStr("");
    setUjrahStr("");
    setInvestmentStr("0");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Kontribusi Takaful
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.total)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {entries.length} setoran polis
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Porsi Dana Tabarru&apos; (Ta&apos;awun)
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatIdr(totals.tabarru)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {totals.total > 0
              ? `${((totals.tabarru / totals.total) * 100).toFixed(1)}% dari kontribusi`
              : "Belum ada setoran"}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Ujrah / Fee Wakalah Pengelola
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.ujrah)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Transparansi biaya pengelolaan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Dana Investasi Peserta
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatIdr(totals.invest)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Terpisah dari dana tabarru&apos;
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Memisahkan dana tolong-menolong (Tabarru&apos;), biaya Wakalah (Ujrah), dan porsi investasi peserta secara transparan.
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Kontribusi Takaful"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Tambah Catatan Kontribusi Takaful
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Nama Polis / Program</span>
              <input
                type="text"
                value={policyName}
                onChange={(e) => setPolicyName(e.target.value)}
                placeholder="Contoh: Takaful Kesehatan Keluarga"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Pengelola (Operator Takaful)</span>
              <input
                type="text"
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
                placeholder="Nama perusahaan asuransi syariah"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tanggal Setoran</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Alokasi Dana Tabarru&apos; (IDR)</span>
              <input
                type="number"
                min={0}
                value={tabarruStr}
                onChange={(e) => setTabarruStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Ujrah / Fee Wakalah (IDR)</span>
              <input
                type="number"
                min={0}
                value={ujrahStr}
                onChange={(e) => setUjrahStr(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Dana Investasi Peserta (IDR)</span>
              <input
                type="number"
                min={0}
                value={investmentStr}
                onChange={(e) => setInvestmentStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Status Klaim / Surplus</span>
              <select
                value={claimStatus}
                onChange={(e) => setClaimStatus(e.target.value as TakafulClaimStatus)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {(Object.keys(TAKAFUL_STATUS_LABELS) as TakafulClaimStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {TAKAFUL_STATUS_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Catatan Polis / Akad</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Nomor polis, rasio tabarru', atau keterangan surplus underwriting..."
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
              Simpan Kontribusi
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan kontribusi Takaful
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Catat setoran kontribusi polis takaful Anda beserta rincian alokasi dana Tabarru&apos;, Ujrah Wakalah, dan dana investasi peserta.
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
                <th className="py-3 px-4 font-medium">Polis &amp; Tanggal</th>
                <th className="py-3 px-4 font-medium text-right">Total</th>
                <th className="py-3 px-4 font-medium text-right">Dana Tabarru&apos;</th>
                <th className="py-3 px-4 font-medium text-right">Ujrah</th>
                <th className="py-3 px-4 font-medium text-right">Investasi</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {entries.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50">
                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-neutral-900 dark:text-neutral-100">
                      {item.policyName}
                    </div>
                    <div className="text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                      {item.code} · {item.operator} · {formatShortDate(item.date)}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                    {formatIdr(item.totalContributionIdr)}
                  </td>
                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {formatIdr(item.tabarruPoolIdr)}
                  </td>
                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                    {formatIdr(item.ujrahFeeIdr)}
                  </td>
                  <td className="py-3 px-4 align-top text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                    {formatIdr(item.investmentPoolIdr)}
                  </td>
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <select
                      value={item.claimStatus}
                      onChange={(e) =>
                        onUpsert({
                          ...item,
                          claimStatus: e.target.value as TakafulClaimStatus,
                        })
                      }
                      className="px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs text-neutral-800 dark:text-neutral-200"
                    >
                      {(Object.keys(TAKAFUL_STATUS_LABELS) as TakafulClaimStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {TAKAFUL_STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                  </td>
                  <td className="py-3 px-4 align-top text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Hapus ${item.code}`}
                      className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
