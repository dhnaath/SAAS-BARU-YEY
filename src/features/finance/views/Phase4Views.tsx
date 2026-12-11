import { useEffect, useState } from "react";
import { ArrowLeft, Briefcase, Plus, Trash2 } from "lucide-react";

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

// ==========================================
// 1. Split Bill & Pengeluaran Bersama
// ==========================================
export function SplitBillView({ onBack }: { onBack: () => void }) {
  const [totalBill, setTotalBill] = useState(0);
  const [tipTaxPct, setTipTaxPct] = useState(0);
  const [memberCount, setMemberCount] = useState(1);

  const grandTotal = totalBill * (1 + tipTaxPct / 100);
  const perPerson = Math.round(grandTotal / Math.max(1, memberCount));

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Split Bill & Pengeluaran Bersama</h1>
            <p className="text-xs text-muted-foreground">Kalkulator Pembagian Tagihan Rombongan / Keluarga</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-card border border-border p-5 rounded-2xl">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Total Tagihan Awal (Rp)</label>
            <input
              type="number"
              min={0}
              value={totalBill}
              onChange={(e) => setTotalBill(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Pajak + Service (%)</label>
            <input
              type="number"
              min={0}
              value={tipTaxPct}
              onChange={(e) => setTipTaxPct(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Jumlah Orang</label>
            <input
              type="number"
              min={1}
              value={memberCount}
              onChange={(e) => setMemberCount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
            />
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs text-center space-y-2">
          <span className="text-xs text-muted-foreground">Bagian yang Harus Dibayar per Orang</span>
          <div className="text-3xl font-black text-primary">{formatRupiah(perPerson)}</div>
          <p className="text-xs text-muted-foreground">Total Keseluruhan: {formatRupiah(Math.round(grandTotal))}</p>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. Financial Literacy Hub (Katalog Kurikulum + Progres Pengguna dari 0%)
// ==========================================
const LITERACY_CURRICULUM = [
  { id: "lit-1", title: "Dasar Pengelolaan Arus Kas Pribadi", duration: "15 Menit", level: "Pemula", tag: "Flow" },
  { id: "lit-2", title: "Memahami Instrumen SBN & Obligasi Negara", duration: "25 Menit", level: "Menengah", tag: "Grow" },
  { id: "lit-3", title: "Struktur Hukum Waris & Wasiat di Indonesia", duration: "30 Menit", level: "Lanjutan", tag: "Legacy" },
  { id: "lit-4", title: "Strategi Proteksi Asuransi Murni vs Unit Link", duration: "20 Menit", level: "Pemula", tag: "Surety" },
];

export function FinancialLiteracyHubView({ onBack }: { onBack: () => void }) {
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() =>
    readLocalJson("aio_fin_literacy_progress_v1", {}),
  );

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_literacy_progress_v1", JSON.stringify(progressMap));
    } catch {}
  }, [progressMap]);

  const cycleProgress = (id: string) => {
    setProgressMap((prev) => {
      const curr = prev[id] ?? 0;
      const next = curr >= 100 ? 0 : Math.min(100, curr + 25);
      return { ...prev, [id]: next };
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Financial Literacy Hub</h1>
            <p className="text-xs text-muted-foreground">Katalog Kurikulum Edukasi Keuangan Personal</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-4">
        <p className="text-[11px] text-muted-foreground">
          Progres belajar dimulai dari 0% dan disimpan secara lokal di browser/perangkat ini (belum tersinkron ke server).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LITERACY_CURRICULUM.map((c) => {
            const pct = progressMap[c.id] ?? 0;
            return (
              <div key={c.id} className="p-5 rounded-2xl border border-border bg-card space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {c.tag} · {c.level}
                  </span>
                  <span className="text-xs text-muted-foreground">{c.duration}</span>
                </div>
                <h4 className="font-bold text-foreground text-sm">{c.title}</h4>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progres Belajar Anda</span>
                    <span className="font-bold text-foreground">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => cycleProgress(c.id)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {pct >= 100 ? "Reset progres (0%)" : "Catat progres (+25%)"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. Allowance & Edukasi Finansial Anak
// ==========================================
interface KidAllowanceEntry {
  id: string;
  name: string;
  allowance: number;
  spend: number;
  save: number;
  give: number;
  choresDone: number;
}

export function KidsAllowanceEduView({ onBack }: { onBack: () => void }) {
  const [kids, setKids] = useState<KidAllowanceEntry[]>(() =>
    readLocalJson("aio_fin_kids_allowance_v1", []),
  );
  const [name, setName] = useState("");
  const [allowance, setAllowance] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_kids_allowance_v1", JSON.stringify(kids));
    } catch {}
  }, [kids]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(allowance);
    if (!name.trim() || !(total > 0)) return;
    // Pembagian default 50% Spend / 40% Save / 10% Give
    const spend = Math.round(total * 0.5);
    const save = Math.round(total * 0.4);
    const give = Math.max(0, total - spend - save);
    setKids((prev) => [
      ...prev,
      { id: `kid-${Date.now()}`, name: name.trim(), allowance: total, spend, save, give, choresDone: 0 },
    ]);
    setName("");
    setAllowance("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Allowance & Edukasi Finansial Anak</h1>
            <p className="text-xs text-muted-foreground">Metode 3 Toples (Spend, Save, Give) & Tugas Mandiri Anak</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <p className="text-[11px] text-muted-foreground">
          Data profil anak & uang saku disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
        </p>

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Profil Anak
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Nama & usia anak"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={1}
              placeholder="Uang saku mingguan (Rp)"
              value={allowance}
              onChange={(e) => setAllowance(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Tambah Anak
          </button>
        </form>

        {kids.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada data anak tercatat</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan profil anak untuk mengelola pembagian uang saku 3 toples (Spend, Save, Give) dan catatan tugas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {kids.map((k) => (
              <div key={k.id} className="p-5 rounded-2xl border border-border bg-card space-y-4">
                <div className="flex justify-between items-center gap-2">
                  <h4 className="font-bold text-foreground">{k.name}</h4>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                      Uang Saku: {formatRupiah(k.allowance)}/mgg
                    </span>
                    <button
                      type="button"
                      onClick={() => setKids((prev) => prev.filter((item) => item.id !== k.id))}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                      title="Hapus profil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-accent/40">
                    <span className="text-muted-foreground block text-[10px]">Spend (Jajan)</span>
                    <span className="font-bold text-foreground mt-0.5 block">{formatRupiah(k.spend)}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-accent/40">
                    <span className="text-muted-foreground block text-[10px]">Save (Nabung)</span>
                    <span className="font-bold text-emerald-600 mt-0.5 block">{formatRupiah(k.save)}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-accent/40">
                    <span className="text-muted-foreground block text-[10px]">Give (Amal)</span>
                    <span className="font-bold text-primary mt-0.5 block">{formatRupiah(k.give)}</span>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground flex justify-between items-center border-t border-border pt-3">
                  <span>Tugas Rumah Terselesaikan:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{k.choresDone} Tugas</span>
                    <button
                      type="button"
                      onClick={() =>
                        setKids((prev) =>
                          prev.map((item) =>
                            item.id === k.id ? { ...item, choresDone: item.choresDone + 1 } : item,
                          ),
                        )
                      }
                      className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-semibold hover:bg-primary/20"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 4. Second Opinion & Konsultasi Advisor Warisan
// ==========================================
export function AdvisorConsultationGuideView({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Konsultasi Advisor & Second Opinion</h1>
            <p className="text-xs text-muted-foreground">Panduan Persiapan Diskusi dengan Certified Financial Planner (CFP) & Notaris</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-4">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Briefcase size={18} className="text-primary" /> Checklist Dokumen Pra-Konsultasi
          </h3>
          <ul className="text-xs text-muted-foreground space-y-2.5 list-disc list-inside">
            <li>Rekapitulasi Neraca Aset & Liabilitas yang telah dicatat pada menu Laporan Keuangan.</li>
            <li>Salinan polis asuransi jiwa aktif beserta nama penerima manfaat yang tercantum.</li>
            <li>Daftar seluruh ahli waris sah berdasarkan hukum perdata atau hukum syariah.</li>
            <li>Draft surat wasiat digital dan inventaris barang berharga keluarga.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
