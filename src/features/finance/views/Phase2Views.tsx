import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ShieldAlert,
  TrendingDown,
  Calculator,
  Calendar,
  PieChart,
  Printer,
  Users,
  AlertCircle,
  Sparkles,
  Plus,
  Trash2,
} from "lucide-react";

const formatRupiah = (val: number) => "Rp " + Math.round(val).toLocaleString("id-ID");

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function LocalStorageNotice() {
  return (
    <p className="text-[11px] text-muted-foreground">
      Data disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
    </p>
  );
}

// ==========================================
// 1. Insurance Gap Analysis Dashboard
// ==========================================
export function InsuranceGapAnalysisView({ onBack }: { onBack: () => void }) {
  const [annualExpense, setAnnualExpense] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).annualExpense,
  );
  const [currentLifeCover, setCurrentLifeCover] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).currentLifeCover,
  );
  const [currentHealthCover, setCurrentHealthCover] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).currentHealthCover,
  );
  const [debtAmount, setDebtAmount] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).debtAmount,
  );
  const [dependents, setDependents] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).dependents,
  );
  const [supportYears, setSupportYears] = useState(() =>
    readLocalJson("aio_fin_ins_gap_v1", { annualExpense: 0, currentLifeCover: 0, currentHealthCover: 0, debtAmount: 0, dependents: 0, supportYears: 10 }).supportYears,
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        "aio_fin_ins_gap_v1",
        JSON.stringify({ annualExpense, currentLifeCover, currentHealthCover, debtAmount, dependents, supportYears }),
      );
    } catch {}
  }, [annualExpense, currentLifeCover, currentHealthCover, debtAmount, dependents, supportYears]);

  const idealLifeCover = annualExpense * supportYears + debtAmount;
  const lifeGap = Math.max(0, idealLifeCover - currentLifeCover);
  const lifeCoverageRatio =
    idealLifeCover > 0 ? Math.min(100, Math.round((currentLifeCover / idealLifeCover) * 100)) : 0;

  // Acuan batas tahunan kesehatan rawat inap / sakit kritis
  const idealHealthCover = 1000000000;
  const healthGap = Math.max(0, idealHealthCover - currentHealthCover);
  const healthCoverageRatio =
    currentHealthCover > 0 ? Math.min(100, Math.round((currentHealthCover / idealHealthCover) * 100)) : 0;

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Insurance Gap Analysis</h1>
            <p className="text-xs text-muted-foreground">Kalkulasi Kesenjangan Proteksi Jiwa & Kesehatan Riil</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-border bg-card shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  Proteksi Jiwa (Income Replacement)
                </span>
                <h3 className="text-2xl font-black mt-2 text-foreground">{formatRupiah(lifeGap)}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {idealLifeCover === 0
                    ? "Masukkan pengeluaran tahunan & utang untuk menghitung kebutuhan proteksi"
                    : lifeGap > 0
                      ? "Kekurangan uang pertanggungan jiwa keluarga"
                      : "Proteksi jiwa mencukupi target yang dimasukkan"}
                </p>
              </div>
              <div className="size-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600">
                <ShieldAlert size={24} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Rasio Cakupan</span>
                <span className="font-semibold text-foreground">{lifeCoverageRatio}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={"h-full transition-all " + (lifeCoverageRatio >= 80 ? "bg-emerald-500" : lifeCoverageRatio >= 50 ? "bg-amber-500" : "bg-rose-500")}
                  style={{ width: `${lifeCoverageRatio}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  Proteksi Sakit Kritis & Rawat Inap
                </span>
                <h3 className="text-2xl font-black mt-2 text-foreground">
                  {currentHealthCover > 0 ? formatRupiah(healthGap) : "Rp 0"}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {currentHealthCover === 0
                    ? "Masukkan limit tahunan polis kesehatan Anda saat ini"
                    : healthGap > 0
                      ? "Selisih terhadap acuan batas tahunan Rp 1 Miliar"
                      : "Limit kesehatan memenuhi acuan Rp 1 Miliar"}
                </p>
              </div>
              <div className="size-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-600">
                <AlertCircle size={24} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Rasio Cakupan</span>
                <span className="font-semibold text-foreground">{healthCoverageRatio}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={"h-full transition-all " + (healthCoverageRatio >= 80 ? "bg-emerald-500" : healthCoverageRatio >= 50 ? "bg-amber-500" : "bg-rose-500")}
                  style={{ width: `${healthCoverageRatio}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Calculator size={18} className="text-primary" /> Parameter Keluarga & Polis Saat Ini
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Pengeluaran Rumah Tangga per Tahun (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={annualExpense}
                onChange={(e) => setAnnualExpense(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <span className="text-[11px] text-muted-foreground mt-1 block">
                Setara {formatRupiah(Math.round(annualExpense / 12))} / bulan
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Lama Dukungan Tanggungan (Tahun)
              </label>
              <input
                type="number"
                min={0}
                value={supportYears}
                onChange={(e) => setSupportYears(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <span className="text-[11px] text-muted-foreground mt-1 block">Hingga tanggungan mandiri secara finansial</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Sisa Total Liabilitas / Utang (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={debtAmount}
                onChange={(e) => setDebtAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Jumlah Tanggungan (Orang)
              </label>
              <input
                type="number"
                min={0}
                value={dependents}
                onChange={(e) => setDependents(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Uang Pertanggungan Jiwa Saat Ini (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={currentLifeCover}
                onChange={(e) => setCurrentLifeCover(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Limit Tahunan Asuransi Kesehatan Saat Ini (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={currentHealthCover}
                onChange={(e) => setCurrentHealthCover(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Sparkles size={16} className="text-primary" /> Panduan Evaluasi Polis
          </h4>
          <ul className="text-xs text-muted-foreground space-y-2 list-disc list-inside">
            <li>
              Jika <strong>Life Gap</strong> masih besar, pertimbangkan polis <strong>Term Life murni</strong> tanpa unsur investasi agar uang pertanggungan optimal.
            </li>
            <li>
              Pastikan asuransi kesehatan memiliki klausul <strong>as charged (sesuai tagihan)</strong> untuk meminimalisir risiko biaya mandiri (out-of-pocket).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. Simulator Debt Snowball vs Avalanche
// ==========================================
interface DebtEntry {
  id: string;
  name: string;
  balance: number;
  interestRate: number;
  minPay: number;
}

export function DebtSnowballAvalancheView({ onBack }: { onBack: () => void }) {
  const [debts, setDebts] = useState<DebtEntry[]>(() => readLocalJson("aio_fin_debts_sim_v1", []));
  const [extraPayment, setExtraPayment] = useState<number>(() => readLocalJson("aio_fin_debts_extra_v1", 0));
  const [strategy, setStrategy] = useState<"snowball" | "avalanche">("snowball");

  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [minPay, setMinPay] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_debts_sim_v1", JSON.stringify(debts));
      localStorage.setItem("aio_fin_debts_extra_v1", JSON.stringify(extraPayment));
    } catch {}
  }, [debts, extraPayment]);

  const handleAddDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const balNum = Number(balance);
    const rateNum = Number(interestRate);
    const minNum = Number(minPay);
    if (!name.trim() || !(balNum > 0)) return;
    setDebts((prev) => [
      ...prev,
      {
        id: `debt-${Date.now()}`,
        name: name.trim(),
        balance: balNum,
        interestRate: Math.max(0, rateNum || 0),
        minPay: Math.max(0, minNum || 0),
      },
    ]);
    setName("");
    setBalance("");
    setInterestRate("");
    setMinPay("");
  };

  const sortedDebts = [...debts].sort((a, b) =>
    strategy === "snowball" ? a.balance - b.balance : b.interestRate - a.interestRate,
  );

  const totalDebt = debts.reduce((sum, d) => sum + d.balance, 0);
  const totalMinPay = debts.reduce((sum, d) => sum + d.minPay, 0);

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Simulator Debt Snowball vs Avalanche</h1>
            <p className="text-xs text-muted-foreground">Strategi Pelunasan Utang Tercepat & Hemat Bunga</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border p-4 rounded-2xl">
          <div>
            <div className="text-xs text-muted-foreground">Pilih Filosofi Pelunasan:</div>
            <div className="text-base font-bold text-foreground mt-0.5">
              {strategy === "snowball" ? "Debt Snowball (Saldo Terkecil Dulu)" : "Debt Avalanche (Bunga Tertinggi Dulu)"}
            </div>
          </div>
          <div className="flex p-1 bg-muted rounded-xl">
            <button
              onClick={() => setStrategy("snowball")}
              className={"px-4 py-2 text-xs font-semibold rounded-lg transition-all " + (strategy === "snowball" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
            >
              Snowball (Saldo Kecil Dulu)
            </button>
            <button
              onClick={() => setStrategy("avalanche")}
              className={"px-4 py-2 text-xs font-semibold rounded-lg transition-all " + (strategy === "avalanche" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
            >
              Avalanche (Bunga Tinggi Dulu)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Total Saldo Liabilitas</span>
            <div className="text-xl font-black text-rose-500 mt-1">{formatRupiah(totalDebt)}</div>
            <span className="text-[11px] text-muted-foreground">{debts.length} akun kewajiban aktif</span>
          </div>
          <div className="p-4 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Pembayaran Minimum Bulanan</span>
            <div className="text-xl font-bold text-foreground mt-1">{formatRupiah(totalMinPay)}</div>
            <span className="text-[11px] text-muted-foreground">Total kewajiban cicilan minimum</span>
          </div>
          <div className="p-4 rounded-2xl border border-border bg-card">
            <label className="text-xs text-muted-foreground block">Ekstra Budget Percepatan (Rp/bln)</label>
            <input
              type="number"
              min={0}
              value={extraPayment}
              onChange={(e) => setExtraPayment(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full px-3 py-1.5 rounded-xl border border-border bg-background text-base font-bold text-emerald-600"
            />
          </div>
        </div>

        <form onSubmit={handleAddDebt} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Kewajiban / Utang
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Nama fasilitas / utang"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={1}
              placeholder="Saldo sisa (Rp)"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              step="0.1"
              min={0}
              placeholder="Bunga (% p.a.)"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Cicilan min/bln (Rp)"
              value={minPay}
              onChange={(e) => setMinPay(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Plus size={14} /> Tambah ke Daftar Utang
          </button>
        </form>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingDown size={18} className="text-primary" /> Prioritas Urutan Pelunasan Utang
          </h3>
          {sortedDebts.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada daftar kewajiban yang dicatat</p>
              <p className="text-xs text-muted-foreground">
                Tambahkan kewajiban melalui formulir di atas untuk melihat urutan prioritas pelunasan Snowball atau Avalanche.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedDebts.map((item, idx) => (
                <div
                  key={item.id}
                  className={"p-4 rounded-2xl border transition-all " + (idx === 0 ? "border-primary/50 bg-primary/5 shadow-xs" : "border-border bg-card")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className={"size-7 rounded-full flex items-center justify-center text-xs font-bold " + (idx === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        #{idx + 1}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-foreground">{item.name}</h4>
                        <p className="text-xs text-muted-foreground">
                          Bunga: <span className="font-semibold text-rose-500">{item.interestRate}% p.a.</span> · Min Pay: {formatRupiah(item.minPay)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-black text-foreground">{formatRupiah(item.balance)}</div>
                        {idx === 0 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            Target Utama: Bayar {formatRupiah(item.minPay + extraPayment)} / bln
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">
                            Bayar minimum ({formatRupiah(item.minPay)})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDebts((prev) => prev.filter((d) => d.id !== item.id))}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                        title="Hapus kewajiban"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. Cash Flow Forecasting 3-6 Bulan
// ==========================================
export function CashflowForecastView({ onBack }: { onBack: () => void }) {
  const [initialBalance, setInitialBalance] = useState(0);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlyExpense, setMonthlyExpense] = useState(0);

  const months = ["Bulan Depan", "+2 Bulan", "+3 Bulan", "+4 Bulan", "+5 Bulan", "+6 Bulan"];
  let runningBalance = initialBalance;
  const projections = months.map((name) => {
    const netFlow = monthlyIncome - monthlyExpense;
    runningBalance += netFlow;
    return {
      name,
      income: monthlyIncome,
      expense: monthlyExpense,
      netFlow,
      balance: runningBalance,
    };
  });

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Cash Flow Forecasting (6 Bulan)</h1>
            <p className="text-xs text-muted-foreground">Proyeksi Saldo Likuiditas & Arus Kas Masa Depan</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-card border border-border p-5 rounded-2xl">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Saldo Kas Saat Ini</label>
            <input
              type="number"
              min={0}
              value={initialBalance}
              onChange={(e) => setInitialBalance(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Pemasukan Rutin Rata-rata</label>
            <input
              type="number"
              min={0}
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold text-emerald-600"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Pengeluaran Rutin Rata-rata</label>
            <input
              type="number"
              min={0}
              value={monthlyExpense}
              onChange={(e) => setMonthlyExpense(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold text-rose-500"
            />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Calendar size={18} className="text-primary" /> Proyeksi Arus Kas & Saldo Akhir
            </h3>
            <span className="text-xs text-muted-foreground">Surplus bulanan: {formatRupiah(monthlyIncome - monthlyExpense)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-accent/40 text-muted-foreground border-b border-border">
                <tr>
                  <th className="p-3.5 font-semibold">Periode</th>
                  <th className="p-3.5 font-semibold">Inflow (Pemasukan)</th>
                  <th className="p-3.5 font-semibold">Outflow (Pengeluaran)</th>
                  <th className="p-3.5 font-semibold">Net Cashflow</th>
                  <th className="p-3.5 font-semibold text-right">Saldo Kas Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projections.map((p, i) => (
                  <tr key={i} className="hover:bg-accent/20 transition-colors">
                    <td className="p-3.5 font-medium text-foreground">{p.name}</td>
                    <td className="p-3.5 text-emerald-600 font-semibold">{formatRupiah(p.income)}</td>
                    <td className="p-3.5 text-rose-500 font-medium">{formatRupiah(p.expense)}</td>
                    <td className="p-3.5">
                      <span className={"font-semibold px-2 py-0.5 rounded text-xs " + (p.netFlow >= 0 ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                        {p.netFlow >= 0 ? "+" : ""}{formatRupiah(p.netFlow)}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-black text-foreground">{formatRupiah(p.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. Laporan Keuangan Otomatis & Rasio
// ==========================================
interface PersonalReportState {
  asetLancar: number;
  asetInvestasi: number;
  asetFisik: number;
  utangJangkaPendek: number;
  utangJangkaPanjang: number;
  monthlyIncome: number;
  monthlySavings: number;
  monthlyDebtPayment: number;
  monthlyExpense: number;
}

const EMPTY_REPORT: PersonalReportState = {
  asetLancar: 0,
  asetInvestasi: 0,
  asetFisik: 0,
  utangJangkaPendek: 0,
  utangJangkaPanjang: 0,
  monthlyIncome: 0,
  monthlySavings: 0,
  monthlyDebtPayment: 0,
  monthlyExpense: 0,
};

export function FinancialReportsView({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<"neraca" | "labarugi" | "rasio">("rasio");
  const [report, setReport] = useState<PersonalReportState>(() =>
    readLocalJson("aio_fin_personal_report_v1", EMPTY_REPORT),
  );

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_personal_report_v1", JSON.stringify(report));
    } catch {}
  }, [report]);

  const updateField = (key: keyof PersonalReportState, value: number) => {
    setReport((prev) => ({ ...prev, [key]: Math.max(0, value || 0) }));
  };

  const totalAset = report.asetLancar + report.asetInvestasi + report.asetFisik;
  const totalLiabilitas = report.utangJangkaPendek + report.utangJangkaPanjang;
  const netWorth = totalAset - totalLiabilitas;

  const savingsRate = report.monthlyIncome > 0 ? Math.round((report.monthlySavings / report.monthlyIncome) * 100) : 0;
  const dti = report.monthlyIncome > 0 ? Math.round((report.monthlyDebtPayment / report.monthlyIncome) * 100) : 0;
  const liquidityMonths = report.monthlyExpense > 0 ? (report.asetLancar / report.monthlyExpense).toFixed(1) : "0.0";

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Laporan Keuangan & Rasio Personal</h1>
            <p className="text-xs text-muted-foreground">Standardized Personal Financial Statements & Metrics</p>
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-accent text-xs font-semibold text-foreground transition-colors"
        >
          <Printer size={14} /> Cetak / Export PDF
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        {/* Input Data Keuangan Personal */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-foreground">Input Data Neraca & Arus Kas Anda (Rp)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-muted-foreground mb-1">Kas & Setara Kas</label>
              <input type="number" min={0} value={report.asetLancar} onChange={(e) => updateField("asetLancar", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Portofolio Investasi</label>
              <input type="number" min={0} value={report.asetInvestasi} onChange={(e) => updateField("asetInvestasi", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Aset Riil / Properti</label>
              <input type="number" min={0} value={report.asetFisik} onChange={(e) => updateField("asetFisik", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Utang Jangka Pendek</label>
              <input type="number" min={0} value={report.utangJangkaPendek} onChange={(e) => updateField("utangJangkaPendek", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Utang Jangka Panjang</label>
              <input type="number" min={0} value={report.utangJangkaPanjang} onChange={(e) => updateField("utangJangkaPanjang", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Pemasukan Bulanan</label>
              <input type="number" min={0} value={report.monthlyIncome} onChange={(e) => updateField("monthlyIncome", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Pengeluaran Rutin Bulanan</label>
              <input type="number" min={0} value={report.monthlyExpense} onChange={(e) => updateField("monthlyExpense", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Cicilan Utang Bulanan</label>
              <input type="number" min={0} value={report.monthlyDebtPayment} onChange={(e) => updateField("monthlyDebtPayment", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Tabungan/Investasi Bulanan</label>
              <input type="number" min={0} value={report.monthlySavings} onChange={(e) => updateField("monthlySavings", Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-border bg-background font-semibold" />
            </div>
          </div>
        </div>

        <div className="flex p-1 bg-muted rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("rasio")}
            className={"px-4 py-2 text-xs font-semibold rounded-lg transition-all " + (activeTab === "rasio" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
          >
            Rasio Keuangan Utama
          </button>
          <button
            onClick={() => setActiveTab("neraca")}
            className={"px-4 py-2 text-xs font-semibold rounded-lg transition-all " + (activeTab === "neraca" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
          >
            Neraca Pribadi (Balance Sheet)
          </button>
          <button
            onClick={() => setActiveTab("labarugi")}
            className={"px-4 py-2 text-xs font-semibold rounded-lg transition-all " + (activeTab === "labarugi" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
          >
            Arus Kas & Laba Rugi
          </button>
        </div>

        {activeTab === "rasio" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <span className="text-xs font-semibold text-muted-foreground">Savings Rate</span>
              <div className="text-3xl font-black text-emerald-500">{savingsRate}%</div>
              <div className="text-xs text-muted-foreground">
                Acuan: <span className="font-semibold text-foreground">&ge; 20%</span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {report.monthlyIncome === 0 ? "Belum ada data pemasukan" : savingsRate >= 20 ? "Memenuhi acuan sehat" : "Di bawah acuan 20%"}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <span className="text-xs font-semibold text-muted-foreground">Debt-to-Income (DTI)</span>
              <div className="text-3xl font-black text-foreground">{dti}%</div>
              <div className="text-xs text-muted-foreground">
                Batas Aman: <span className="font-semibold text-foreground">&le; 30% - 35%</span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {report.monthlyIncome === 0 ? "Belum ada data pemasukan" : dti <= 35 ? "Beban cicilan terkendali" : "Beban utang di atas batas aman"}
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <span className="text-xs font-semibold text-muted-foreground">Liquidity Ratio (Dana Darurat)</span>
              <div className="text-3xl font-black text-primary">{liquidityMonths} Bulan</div>
              <div className="text-xs text-muted-foreground">
                Rekomendasi: <span className="font-semibold text-foreground">3 - 6 Bulan Pengeluaran</span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {report.monthlyExpense === 0 ? "Masukkan kas & pengeluaran bulanan" : "Dihitung dari kas / pengeluaran bulanan"}
              </p>
            </div>
          </div>
        )}

        {activeTab === "neraca" && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-border pb-4">
              <h3 className="font-bold text-foreground">Neraca Bersih</h3>
              <span className="text-sm font-black text-primary">Kekayaan Bersih: {formatRupiah(netWorth)}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Aset (Harta)</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between p-2.5 rounded-xl bg-accent/30">
                    <span>Kas & Setara Kas (Likuid)</span>
                    <span className="font-semibold">{formatRupiah(report.asetLancar)}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-accent/30">
                    <span>Portofolio Investasi & Saham</span>
                    <span className="font-semibold">{formatRupiah(report.asetInvestasi)}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-accent/30">
                    <span>Aset Riil / Properti / Kendaraan</span>
                    <span className="font-semibold">{formatRupiah(report.asetFisik)}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl border border-border font-bold">
                    <span>Total Aset</span>
                    <span className="text-emerald-600">{formatRupiah(totalAset)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Liabilitas (Kewajiban)</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between p-2.5 rounded-xl bg-accent/30">
                    <span>Utang Jangka Pendek</span>
                    <span className="font-semibold text-rose-500">{formatRupiah(report.utangJangkaPendek)}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-accent/30">
                    <span>Utang Jangka Panjang</span>
                    <span className="font-semibold text-rose-500">{formatRupiah(report.utangJangkaPanjang)}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl border border-border font-bold">
                    <span>Total Liabilitas</span>
                    <span className="text-rose-500">{formatRupiah(totalLiabilitas)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "labarugi" && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-foreground">Laporan Arus Kas Bulanan</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between p-3 rounded-xl bg-emerald-500/10 text-emerald-600 font-semibold">
                <span>Total Pemasukan</span>
                <span>{formatRupiah(report.monthlyIncome)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-rose-500/10 text-rose-600 font-semibold">
                <span>Total Pengeluaran Rutin</span>
                <span>-{formatRupiah(report.monthlyExpense)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-amber-500/10 text-amber-600 font-semibold">
                <span>Cicilan & Pembayaran Utang</span>
                <span>-{formatRupiah(report.monthlyDebtPayment)}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl border-t border-border font-black text-base text-foreground pt-4">
                <span>Sisa Kas / Surplus Bersih</span>
                <span className="text-primary">
                  {formatRupiah(report.monthlyIncome - report.monthlyExpense - report.monthlyDebtPayment)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 5. Asset Allocation Visualizer & Pie Chart
// ==========================================
interface AllocationEntry {
  id: string;
  name: string;
  pct: number;
  actualPct: number;
  color: string;
}

const ALLOCATION_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-400",
  "bg-teal-500",
  "bg-purple-500",
  "bg-rose-500",
];

export function AssetAllocationVisualizerView({ onBack }: { onBack: () => void }) {
  const [allocations, setAllocations] = useState<AllocationEntry[]>(() =>
    readLocalJson("aio_fin_allocations_v1", []),
  );
  const [name, setName] = useState("");
  const [targetPct, setTargetPct] = useState("");
  const [actualPct, setActualPct] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_allocations_v1", JSON.stringify(allocations));
    } catch {}
  }, [allocations]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAllocations((prev) => [
      ...prev,
      {
        id: `alloc-${Date.now()}`,
        name: name.trim(),
        pct: Math.max(0, Number(targetPct) || 0),
        actualPct: Math.max(0, Number(actualPct) || 0),
        color: ALLOCATION_COLORS[prev.length % ALLOCATION_COLORS.length],
      },
    ]);
    setName("");
    setTargetPct("");
    setActualPct("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Alokasi Aset Visual & Rebalancing</h1>
            <p className="text-xs text-muted-foreground">Monitoring Bobot Kelas Aset vs Target Profil Risiko</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Kelas Aset
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Nama kelas aset (mis. Saham / Obligasi / Kas)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Target (%)"
              value={targetPct}
              onChange={(e) => setTargetPct(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Aktual (%)"
              value={actualPct}
              onChange={(e) => setActualPct(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Plus size={14} /> Tambah Kelas Aset
          </button>
        </form>

        {allocations.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada alokasi aset yang dicatat</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan kelas aset beserta persentase target dan aktual Anda untuk memantau deviasi rebalancing.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <PieChart size={18} className="text-primary" /> Visualisasi Portofolio Aktual
              </h3>
              <div className="h-6 rounded-xl overflow-hidden flex bg-muted">
                {allocations.map((item) => (
                  <div
                    key={item.id}
                    className={item.color + " h-full transition-all flex items-center justify-center text-[10px] text-white font-bold"}
                    style={{ width: `${item.actualPct}%` }}
                    title={`${item.name}: ${item.actualPct}%`}
                  >
                    {item.actualPct >= 10 ? `${item.actualPct}%` : ""}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {allocations.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-xs">
                    <span className={"size-3 rounded-full shrink-0 " + item.color} />
                    <span className="text-muted-foreground truncate">{item.name}</span>
                    <span className="font-bold text-foreground ml-auto">{item.actualPct}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-border">
                <h4 className="text-sm font-bold text-foreground">Perbandingan Target vs Aktual Portofolio</h4>
              </div>
              <div className="divide-y divide-border">
                {allocations.map((item) => {
                  const diff = item.actualPct - item.pct;
                  return (
                    <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3">
                        <span className={"size-3.5 rounded-full " + item.color} />
                        <span className="font-medium text-foreground">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-xs text-muted-foreground">
                          Target: <span className="font-semibold text-foreground">{item.pct}%</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Aktual: <span className="font-semibold text-foreground">{item.actualPct}%</span>
                        </div>
                        <div className="w-28 text-right">
                          {diff === 0 ? (
                            <span className="text-xs font-semibold text-muted-foreground">Sesuai Target</span>
                          ) : diff > 0 ? (
                            <span className="text-xs font-bold text-rose-500">Overweight (+{diff}%)</span>
                          ) : (
                            <span className="text-xs font-bold text-emerald-500">Underweight ({diff}%)</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setAllocations((prev) => prev.filter((a) => a.id !== item.id))}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                          title="Hapus kelas aset"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 6. Kalkulator Bunga Majemuk & DCA
// ==========================================
export function CompoundingDcaCalculatorView({ onBack }: { onBack: () => void }) {
  const [initialCapital, setInitialCapital] = useState(0);
  const [monthlyDca, setMonthlyDca] = useState(0);
  const [annualRate, setAnnualRate] = useState(0);
  const [years, setYears] = useState(10);

  const r = annualRate / 100;
  let futureValue = initialCapital;
  let totalDeposited = initialCapital;

  for (let yr = 1; yr <= years; yr++) {
    for (let m = 1; m <= 12; m++) {
      futureValue = (futureValue + monthlyDca) * (1 + r / 12);
      totalDeposited += monthlyDca;
    }
  }

  const growthPct = totalDeposited > 0 ? Math.round(((futureValue - totalDeposited) / totalDeposited) * 100) : 0;

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Kalkulator Bunga Majemuk & DCA</h1>
            <p className="text-xs text-muted-foreground">Simulasi Efek Bola Salju (Compounding) Tabungan Investasi Rutin</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-card border border-border p-5 rounded-2xl">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Modal Awal (Rp)</label>
            <input
              type="number"
              min={0}
              value={initialCapital}
              onChange={(e) => setInitialCapital(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">DCA Bulanan (Rp)</label>
            <input
              type="number"
              min={0}
              value={monthlyDca}
              onChange={(e) => setMonthlyDca(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold text-primary"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Ekspektasi Return (% p.a.)</label>
            <input
              type="number"
              min={0}
              value={annualRate}
              onChange={(e) => setAnnualRate(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Durasi Waktu (Tahun)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={years}
              onChange={(e) => setYears(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <span className="text-xs text-muted-foreground">Total Nilai Akumulasi Akhir</span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-500 mt-1">
                {formatRupiah(Math.round(futureValue))}
              </div>
              <span className="text-xs text-muted-foreground">Setelah {years} tahun berinvestasi konsisten</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Total Uang Pokok Disetor</span>
              <div className="text-xl font-bold text-foreground mt-1">{formatRupiah(totalDeposited)}</div>
              <span className="text-xs text-muted-foreground">Modal tabungan riil Anda</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Total Bunga Berbunga (Gain)</span>
              <div className="text-xl font-black text-primary mt-1">
                {formatRupiah(Math.round(futureValue - totalDeposited))}
              </div>
              <span className="text-xs text-muted-foreground">
                Pertumbuhan {growthPct}% dari modal
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. Peta Ahli Waris & Alokasi Aset Lintas-Pilar
// ==========================================
interface HeirEntry {
  id: string;
  name: string;
  role: string;
  sharePct: number;
  assets: string;
}

export function HeirAllocationMapView({ onBack }: { onBack: () => void }) {
  const [totalEstate, setTotalEstate] = useState<number>(() => readLocalJson("aio_fin_estate_total_v1", 0));
  const [heirs, setHeirs] = useState<HeirEntry[]>(() => readLocalJson("aio_fin_heirs_v1", []));

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [sharePct, setSharePct] = useState("");
  const [assets, setAssets] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_estate_total_v1", JSON.stringify(totalEstate));
      localStorage.setItem("aio_fin_heirs_v1", JSON.stringify(heirs));
    } catch {}
  }, [totalEstate, heirs]);

  const totalPct = heirs.reduce((sum, h) => sum + h.sharePct, 0);

  const handleAddHeir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setHeirs((prev) => [
      ...prev,
      {
        id: `heir-${Date.now()}`,
        name: name.trim(),
        role: role.trim() || "Penerima Waris",
        sharePct: Math.max(0, Number(sharePct) || 0),
        assets: assets.trim() || "Belum ditentukan",
      },
    ]);
    setName("");
    setRole("");
    setSharePct("");
    setAssets("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Peta Ahli Waris & Alokasi Aset</h1>
            <p className="text-xs text-muted-foreground">Distribusi Transparan & Struktur Pembagian Harta Warisan</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <div className="bg-card border border-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground block">Estimasi Total Kekayaan Bersih Diwariskan (Rp)</label>
            <input
              type="number"
              min={0}
              value={totalEstate}
              onChange={(e) => setTotalEstate(Math.max(0, Number(e.target.value) || 0))}
              className="px-3 py-2 rounded-xl border border-border bg-background text-lg font-black text-foreground"
            />
          </div>
          <span
            className={
              "px-3 py-1 rounded-full text-xs font-semibold " +
              (totalPct === 100
                ? "bg-emerald-500/10 text-emerald-600"
                : totalPct > 100
                  ? "bg-rose-500/10 text-rose-600"
                  : "bg-muted text-muted-foreground")
            }
          >
            Total Alokasi Tercatat: {totalPct}%
          </span>
        </div>

        <form onSubmit={handleAddHeir} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Penerima Waris / Alokasi
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Nama / pihak penerima"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="text"
              placeholder="Hubungan / peran"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              step="0.25"
              min={0}
              max={100}
              placeholder="Porsi (%)"
              value={sharePct}
              onChange={(e) => setSharePct(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="text"
              placeholder="Aset yang ditunjuk"
              value={assets}
              onChange={(e) => setAssets(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Plus size={14} /> Tambah Penerima
          </button>
        </form>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Users size={18} className="text-primary" /> Daftar Penerima Waris & Hak Alokasi
          </h3>
          {heirs.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada data penerima waris</p>
              <p className="text-xs text-muted-foreground">
                Tambahkan daftar ahli waris dan persentase hak alokasi untuk menyusun peta distribusi aset Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {heirs.map((h) => {
                const nominal = (totalEstate * h.sharePct) / 100;
                return (
                  <div key={h.id} className="p-5 rounded-2xl border border-border bg-card space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-foreground">{h.name}</h4>
                        <span className="text-xs text-muted-foreground">{h.role}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-primary px-2.5 py-1 rounded-xl bg-primary/10">
                          {h.sharePct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setHeirs((prev) => prev.filter((item) => item.id !== h.id))}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                          title="Hapus penerima"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="border-t border-border pt-3 flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Estimasi Nilai Hak:</span>
                      <span className="font-black text-foreground">{formatRupiah(nominal)}</span>
                    </div>
                    <div className="text-xs text-muted-foreground bg-accent/40 p-2.5 rounded-xl">
                      Aset Ditunjuk: <span className="font-medium text-foreground">{h.assets}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
