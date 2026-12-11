import { useEffect, useState } from "react";
import { ArrowLeft, Lock, FileCheck, Plus, Trash2 } from "lucide-react";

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
// 1. Document Vault & Compliance Checklist
// ==========================================
interface VaultDoc {
  id: string;
  name: string;
  category: string;
  expiry: string;
  status: string;
}

export function DocumentVaultView({ onBack }: { onBack: () => void }) {
  const [docs, setDocs] = useState<VaultDoc[]>(() => readLocalJson("aio_fin_doc_vault_v1", []));
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Kependudukan");
  const [expiry, setExpiry] = useState("");
  const [status, setStatus] = useState("Aktif");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_doc_vault_v1", JSON.stringify(docs));
    } catch {}
  }, [docs]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setDocs((prev) => [
      {
        id: `doc-${Date.now()}`,
        name: name.trim(),
        category,
        expiry: expiry.trim() || "Tidak dibatasi",
        status,
      },
      ...prev,
    ]);
    setName("");
    setExpiry("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Document Vault & Kepatuhan</h1>
            <p className="text-xs text-muted-foreground">Arsip Metadata Dokumen Legal, Polis & Reminder Masa Berlaku</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="p-4 rounded-2xl border border-border bg-primary/5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="size-6 text-primary" />
            <div>
              <h4 className="text-sm font-bold text-foreground">Penyimpanan Lokal Perangkat</h4>
              <p className="text-xs text-muted-foreground">
                Metadata dokumen disimpan secara lokal di browser ini dan belum tersinkron ke server. Hindari menyimpan nomor sensitif mentah.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 shrink-0">
            {docs.length} Dokumen
          </span>
        </div>

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Catat Metadata Dokumen
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Nama dokumen"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            >
              <option value="Kependudukan">Kependudukan</option>
              <option value="Perpajakan">Perpajakan</option>
              <option value="Asuransi">Asuransi</option>
              <option value="Properti">Properti</option>
              <option value="Perjalanan">Perjalanan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
            <input
              type="text"
              placeholder="Masa berlaku / kadaluarsa"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            >
              <option value="Aktif">Aktif</option>
              <option value="Valid">Valid</option>
              <option value="Perlu Perpanjangan">Perlu Perpanjangan</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Plus size={14} /> Simpan Dokumen
          </button>
        </form>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileCheck size={18} className="text-primary" /> Daftar Dokumen Hukum & Identitas
            </h3>
          </div>
          {docs.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada dokumen tercatat</p>
              <p className="text-xs text-muted-foreground">
                Tambahkan catatan dokumen penting Anda untuk memantau status dan masa berlakunya.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {docs.map((d) => (
                <div key={d.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <h4 className="font-semibold text-foreground">{d.name}</h4>
                    <span className="text-xs text-muted-foreground">{d.category} · Kadaluarsa: {d.expiry}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                      {d.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDocs((prev) => prev.filter((item) => item.id !== d.id))}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                      title="Hapus dokumen"
                    >
                      <Trash2 size={14} />
                    </button>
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
// 2. Asuransi Kendaraan & Properti Tracker
// ==========================================
interface PhysicalPolicy {
  id: string;
  asset: string;
  type: string;
  insurer: string;
  period: string;
  premium: number;
  value: number;
}

export function VehiclePropertyInsuranceTrackerView({ onBack }: { onBack: () => void }) {
  const [policies, setPolicies] = useState<PhysicalPolicy[]>(() =>
    readLocalJson("aio_fin_physical_policies_v1", []),
  );
  const [asset, setAsset] = useState("");
  const [type, setType] = useState("");
  const [insurer, setInsurer] = useState("");
  const [period, setPeriod] = useState("");
  const [premium, setPremium] = useState("");
  const [value, setValue] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_physical_policies_v1", JSON.stringify(policies));
    } catch {}
  }, [policies]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset.trim()) return;
    setPolicies((prev) => [
      {
        id: `pol-${Date.now()}`,
        asset: asset.trim(),
        type: type.trim() || "Proteksi Aset",
        insurer: insurer.trim() || "Penyedia Asuransi",
        period: period.trim() || "Belum ditentukan",
        premium: Math.max(0, Number(premium) || 0),
        value: Math.max(0, Number(value) || 0),
      },
      ...prev,
    ]);
    setAsset("");
    setType("");
    setInsurer("");
    setPeriod("");
    setPremium("");
    setValue("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Asuransi Kendaraan & Properti</h1>
            <p className="text-xs text-muted-foreground">Monitoring Masa Aktif, Premi & Uang Pertanggungan Aset Fisik</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Polis Aset Fisik
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" placeholder="Nama aset (kendaraan / properti)" value={asset} onChange={(e) => setAsset(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Penyedia asuransi" value={insurer} onChange={(e) => setInsurer(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Jenis pertanggungan" value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Masa perlindungan" value={period} onChange={(e) => setPeriod(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={0} placeholder="Nilai pertanggungan (Rp)" value={value} onChange={(e) => setValue(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={0} placeholder="Premi tahunan (Rp)" value={premium} onChange={(e) => setPremium(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Tambah Polis
          </button>
        </form>

        {policies.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada polis asuransi aset fisik</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan polis kendaraan atau properti Anda untuk memantau masa berlaku dan nilai pertanggungan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {policies.map((p) => (
              <div key={p.id} className="p-5 rounded-2xl border border-border bg-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-foreground">{p.asset}</h4>
                    <p className="text-xs text-muted-foreground">{p.insurer} · {p.type}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                      Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => setPolicies((prev) => prev.filter((item) => item.id !== p.id))}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                      title="Hapus polis"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="border-t border-border pt-3 space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Masa Perlindungan:</span>
                    <span className="font-medium text-foreground">{p.period}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Nilai Pertanggungan:</span>
                    <span className="font-bold text-foreground">{formatRupiah(p.value)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Premi Tahunan:</span>
                    <span className="font-bold text-primary">{formatRupiah(p.premium)}</span>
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
// 3. Sinking Fund Manager
// ==========================================
interface SinkingFundEntry {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline: string;
}

export function SinkingFundView({ onBack }: { onBack: () => void }) {
  const [funds, setFunds] = useState<SinkingFundEntry[]>(() =>
    readLocalJson("aio_fin_sinking_funds_v1", []),
  );
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("");
  const [deadline, setDeadline] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_sinking_funds_v1", JSON.stringify(funds));
    } catch {}
  }, [funds]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(target);
    if (!name.trim() || !(targetNum > 0)) return;
    setFunds((prev) => [
      {
        id: `sf-${Date.now()}`,
        name: name.trim(),
        target: targetNum,
        current: Math.max(0, Number(current) || 0),
        deadline: deadline.trim() || "Belum ditentukan",
      },
      ...prev,
    ]);
    setName("");
    setTarget("");
    setCurrent("");
    setDeadline("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Sinking Fund Manager</h1>
            <p className="text-xs text-muted-foreground">Pos Dana Pengeluaran Besar Terjadwal Tanpa Mengganggu Kas Rutin</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Pos Sinking Fund
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" placeholder="Nama pos dana" value={name} onChange={(e) => setName(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={1} placeholder="Target dana (Rp)" value={target} onChange={(e) => setTarget(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={0} placeholder="Terkumpul saat ini (Rp)" value={current} onChange={(e) => setCurrent(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Target waktu" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Tambah Pos Dana
          </button>
        </form>

        {funds.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada pos sinking fund</p>
            <p className="text-xs text-muted-foreground">
              Buat pos dana terjadwal untuk pengeluaran besar agar tidak mengganggu arus kas rutin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {funds.map((f) => {
              const pct = f.target > 0 ? Math.min(100, Math.round((f.current / f.target) * 100)) : 0;
              return (
                <div key={f.id} className="p-5 rounded-2xl border border-border bg-card space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-foreground">{f.name}</h4>
                      <span className="text-xs text-muted-foreground">Target: {f.deadline}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary">{pct}%</span>
                      <button
                        type="button"
                        onClick={() => setFunds((prev) => prev.filter((item) => item.id !== f.id))}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                        title="Hapus pos dana"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Terkumpul: <strong className="text-foreground">{formatRupiah(f.current)}</strong></span>
                    <span>Target: <strong className="text-foreground">{formatRupiah(f.target)}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 4. Tax-Loss Harvesting Simulator
// ==========================================
export function TaxLossHarvestingView({ onBack }: { onBack: () => void }) {
  const [capitalGains, setCapitalGains] = useState(0);
  const [unrealizedLosses, setUnrealizedLosses] = useState(0);
  const [effectiveTaxRate, setEffectiveTaxRate] = useState(10);

  const originalTax = (capitalGains * effectiveTaxRate) / 100;
  const netGainsAfterHarvest = Math.max(0, capitalGains - unrealizedLosses);
  const newTax = (netGainsAfterHarvest * effectiveTaxRate) / 100;
  const taxSavings = originalTax - newTax;

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Tax-Loss Harvesting Simulator</h1>
            <p className="text-xs text-muted-foreground">Optimasi Beban Pajak Keuntungan Modal dengan Mengimbangi Posisi Merugi</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Potensi Penghematan Pajak</span>
            <div className="text-2xl font-black text-emerald-500 mt-1">{formatRupiah(taxSavings)}</div>
            <span className="text-[11px] text-muted-foreground">Efisiensi kas yang dipertahankan</span>
          </div>
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Pajak Awal (Tanpa Harvesting)</span>
            <div className="text-xl font-bold text-rose-500 mt-1">{formatRupiah(originalTax)}</div>
          </div>
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Pajak Setelah Harvesting</span>
            <div className="text-xl font-bold text-primary mt-1">{formatRupiah(newTax)}</div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-foreground text-sm">Parameter Portofolio</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Keuntungan Terealisasi (Rp)</label>
              <input
                type="number"
                min={0}
                value={capitalGains}
                onChange={(e) => setCapitalGains(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Kerugian Belum Terealisasi (Rp)</label>
              <input
                type="number"
                min={0}
                value={unrealizedLosses}
                onChange={(e) => setUnrealizedLosses(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold text-rose-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Tarif Pajak Efektif (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={effectiveTaxRate}
                onChange={(e) => setEffectiveTaxRate(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-bold"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. Cap Table Pribadi & Kepemilikan Usaha
// ==========================================
interface EquityHolding {
  id: string;
  company: string;
  role: string;
  shares: number;
  totalShares: number;
  valuation: number;
}

export function PersonalCapTableView({ onBack }: { onBack: () => void }) {
  const [holdings, setHoldings] = useState<EquityHolding[]>(() =>
    readLocalJson("aio_fin_cap_table_v1", []),
  );
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [shares, setShares] = useState("");
  const [totalShares, setTotalShares] = useState("");
  const [valuation, setValuation] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_cap_table_v1", JSON.stringify(holdings));
    } catch {}
  }, [holdings]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const totalNum = Number(totalShares);
    if (!company.trim() || !(totalNum > 0)) return;
    setHoldings((prev) => [
      {
        id: `eq-${Date.now()}`,
        company: company.trim(),
        role: role.trim() || "Pemegang Saham",
        shares: Math.max(0, Number(shares) || 0),
        totalShares: totalNum,
        valuation: Math.max(0, Number(valuation) || 0),
      },
      ...prev,
    ]);
    setCompany("");
    setRole("");
    setShares("");
    setTotalShares("");
    setValuation("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Cap Table Pribadi (Equity Holdings)</h1>
            <p className="text-xs text-muted-foreground">Pencatatan Kepemilikan Saham Startup & Entitas Bisnis Keluarga</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Kepemilikan Ekuitas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input type="text" placeholder="Nama entitas / perusahaan" value={company} onChange={(e) => setCompany(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Peran (Founder / Investor)" value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={0} placeholder="Jumlah lembar Anda" value={shares} onChange={(e) => setShares(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={1} placeholder="Total lembar beredar" value={totalShares} onChange={(e) => setTotalShares(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="number" min={0} placeholder="Valuasi entitas (Rp)" value={valuation} onChange={(e) => setValuation(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Tambah Ekuitas
          </button>
        </form>

        {holdings.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada catatan kepemilikan ekuitas</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan entitas usaha atau investasi privat Anda untuk menghitung porsi dan estimasi nilai ekuitas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {holdings.map((h) => {
              const pctNum = h.totalShares > 0 ? (h.shares / h.totalShares) * 100 : 0;
              const holdingValue = (h.valuation * pctNum) / 100;
              return (
                <div key={h.id} className="p-5 rounded-2xl border border-border bg-card space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-foreground">{h.company}</h4>
                      <span className="text-xs text-muted-foreground">{h.role}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-primary px-2.5 py-1 rounded-xl bg-primary/10">
                        {pctNum.toFixed(1)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setHoldings((prev) => prev.filter((item) => item.id !== h.id))}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                        title="Hapus ekuitas"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="border-t border-border pt-3 space-y-1 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Valuasi Perusahaan:</span>
                      <span className="font-semibold text-foreground">{formatRupiah(h.valuation)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Nilai Ekuitas Pribadi:</span>
                      <span className="font-black text-emerald-600">{formatRupiah(holdingValue)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 6. Benchmark Net Worth Demografi
// ==========================================
export function DemographicBenchmarkView({ onBack }: { onBack: () => void }) {
  const [ageGroup, setAgeGroup] = useState("30-39");
  const [currentNetWorth, setCurrentNetWorth] = useState<number>(() =>
    readLocalJson("aio_fin_demo_networth_v1", 0),
  );

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_demo_networth_v1", JSON.stringify(currentNetWorth));
    } catch {}
  }, [currentNetWorth]);

  // Acuan ilustratif kelompok usia (referensi pembanding)
  const benchmarks: Record<string, { median: number; top10: number }> = {
    "20-29": { median: 150000000, top10: 750000000 },
    "30-39": { median: 650000000, top10: 2800000000 },
    "40-49": { median: 1800000000, top10: 7500000000 },
    "50+": { median: 3200000000, top10: 15000000000 },
  };

  const currentMedian = benchmarks[ageGroup].median;
  const currentTop10 = benchmarks[ageGroup].top10;

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Benchmark Net Worth vs Demografi</h1>
            <p className="text-xs text-muted-foreground">Bandingkan Kekayaan Bersih Anda terhadap Acuan Kelompok Usia</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border p-4 rounded-2xl">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-muted-foreground font-semibold">Pilih Rentang Usia:</span>
            <div className="flex gap-2">
              {["20-29", "30-39", "40-49", "50+"].map((grp) => (
                <button
                  key={grp}
                  onClick={() => setAgeGroup(grp)}
                  className={"px-3 py-1.5 rounded-xl text-xs font-bold transition-all " + (ageGroup === grp ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
                >
                  {grp} Tahun
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground font-semibold">Net Worth Anda (Rp):</label>
            <input
              type="number"
              min={0}
              value={currentNetWorth}
              onChange={(e) => setCurrentNetWorth(Math.max(0, Number(e.target.value) || 0))}
              className="w-44 px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Net Worth Anda Saat Ini</span>
            <div className="text-2xl font-black text-primary mt-1">{formatRupiah(currentNetWorth)}</div>
            <span className="text-[11px] text-muted-foreground font-semibold">
              {currentNetWorth === 0
                ? "Masukkan nilai kekayaan bersih Anda di atas"
                : currentNetWorth >= currentTop10
                  ? "Berada di atas acuan Top 10%"
                  : currentNetWorth >= currentMedian
                    ? "Berada di atas acuan median"
                    : "Di bawah acuan median kelompok usia"}
            </span>
          </div>
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Acuan Median Usia {ageGroup}</span>
            <div className="text-xl font-bold text-foreground mt-1">{formatRupiah(currentMedian)}</div>
            <span className="text-[11px] text-muted-foreground">Angka acuan pembanding ilustratif</span>
          </div>
          <div className="p-5 rounded-2xl border border-border bg-card">
            <span className="text-xs text-muted-foreground">Acuan Top 10% Usia {ageGroup}</span>
            <div className="text-xl font-bold text-amber-500 mt-1">{formatRupiah(currentTop10)}</div>
            <span className="text-[11px] text-muted-foreground">Acuan tier kekayaan tinggi</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. Family Constitution & Charter Builder
// ==========================================
interface CharterSection {
  id: string;
  title: string;
  desc: string;
}

const CHARTER_TEMPLATES: Omit<CharterSection, "id">[] = [
  {
    title: "Nilai Inti & Filosofi Keluarga",
    desc: "Prinsip integritas, etos kerja, tanggung jawab sosial, dan keterbukaan komunikasi antar generasi.",
  },
  {
    title: "Aturan Kepemilikan Bisnis & Saham",
    desc: "Pedoman pengalihan saham bisnis keluarga, hak suara, dan mekanisme buyback antar anggota.",
  },
  {
    title: "Pendidikan & Pengembangan Generasi",
    desc: "Kerangka dukungan pendidikan dan kesiapan karier untuk generasi penerus keluarga.",
  },
];

export function FamilyConstitutionBuilderView({ onBack }: { onBack: () => void }) {
  const [sections, setSections] = useState<CharterSection[]>(() =>
    readLocalJson("aio_fin_family_charter_v1", []),
  );
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_family_charter_v1", JSON.stringify(sections));
    } catch {}
  }, [sections]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSections((prev) => [
      ...prev,
      { id: `ch-${Date.now()}`, title: title.trim(), desc: desc.trim() || "Belum ada rincian pasal." },
    ]);
    setTitle("");
    setDesc("");
  };

  const applyTemplate = (tpl: Omit<CharterSection, "id">) => {
    setSections((prev) => [...prev, { id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...tpl }]);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Family Constitution & Charter Builder</h1>
            <p className="text-xs text-muted-foreground">Pedoman Tata Kelola Aset Keluarga & Suksesi Antar Generasi</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <LocalStorageNotice />

        <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Katalog Template Pasal (Opsional — klik untuk memakai)
          </h3>
          <div className="flex flex-wrap gap-2">
            {CHARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-xs font-medium text-foreground transition-colors"
              >
                + {tpl.title}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Pasal Konstitusi Keluarga
          </h3>
          <input
            type="text"
            placeholder="Judul pasal / bab"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
          />
          <textarea
            rows={2}
            placeholder="Uraian kesepakatan keluarga..."
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Simpan Pasal
          </button>
        </form>

        {sections.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada pasal konstitusi keluarga</p>
            <p className="text-xs text-muted-foreground">
              Tulis pasal Anda sendiri di atas atau pilih salah satu template pasal sebagai titik awal.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sections.map((s, idx) => (
              <div key={s.id} className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                      {idx + 1}
                    </span>
                    <h4 className="font-bold text-foreground text-sm">{s.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSections((prev) => prev.filter((item) => item.id !== s.id))}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                    title="Hapus pasal"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pl-8">{s.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 8. Digital Asset Inheritance (Akses Akun/Kripto)
// ==========================================
interface DigitalLegacyEntry {
  id: string;
  label: string;
  type: string;
  custodian: string;
  status: string;
}

export function DigitalInheritanceManagerView({ onBack }: { onBack: () => void }) {
  const [keys, setKeys] = useState<DigitalLegacyEntry[]>(() =>
    readLocalJson("aio_fin_digital_legacy_v1", []),
  );
  const [label, setLabel] = useState("");
  const [type, setType] = useState("");
  const [custodian, setCustodian] = useState("");
  const [status, setStatus] = useState("Terdokumentasi");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_digital_legacy_v1", JSON.stringify(keys));
    } catch {}
  }, [keys]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setKeys((prev) => [
      {
        id: `key-${Date.now()}`,
        label: label.trim(),
        type: type.trim() || "Aset Digital",
        custodian: custodian.trim() || "Belum ditentukan",
        status,
      },
      ...prev,
    ]);
    setLabel("");
    setType("");
    setCustodian("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center justify-between border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-accent rounded-xl text-foreground transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-foreground">Digital Asset Inheritance</h1>
            <p className="text-xs text-muted-foreground">Protokol Penyerahan Kunci Aset Digital Kepada Ahli Waris</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 text-xs text-muted-foreground space-y-1">
          <p>
            <strong>Catatan Keamanan:</strong> Jangan pernah menyimpan seed phrase atau password mentah di aplikasi ini. Simpan hanya instruksi lokasi fisik (mis. brankas/notaris).
          </p>
          <LocalStorageNotice />
        </div>

        <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Tambah Instruksi Aset Digital
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" placeholder="Label aset digital" value={label} onChange={(e) => setLabel(e.target.value)} required className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Tipe (Hardware Wallet / Cloud)" value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <input type="text" placeholder="Lokasi kustodian fisik" value={custodian} onChange={(e) => setCustodian(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs" />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-border bg-background text-xs">
              <option value="Terdokumentasi">Terdokumentasi</option>
              <option value="Terkunci Wasiat">Terkunci Wasiat</option>
              <option value="Perlu Pembaruan">Perlu Pembaruan</option>
            </select>
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">
            <Plus size={14} /> Simpan Instruksi
          </button>
        </form>

        {keys.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border bg-card/50 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">Belum ada protokol aset digital</p>
            <p className="text-xs text-muted-foreground">
              Catat lokasi kustodian fisik untuk akun penting atau perangkat penyimpanan Anda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {keys.map((k) => (
              <div key={k.id} className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-foreground text-sm">{k.label}</h4>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                      {k.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setKeys((prev) => prev.filter((item) => item.id !== k.id))}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                      title="Hapus instruksi"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Tipe: {k.type}</p>
                <div className="text-xs font-semibold text-primary pt-2 border-t border-border">
                  Penyimpanan: {k.custodian}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
