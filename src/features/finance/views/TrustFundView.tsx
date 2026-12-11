import { useEffect, useState } from "react";
import { ArrowLeft, Building, LockIcon, Users, ScrollText, Plus, Trash2 } from "lucide-react";
import { useScrollRestore } from "../hooks/useScrollRestore";

interface BoardMember {
  id: string;
  name: string;
  role: string;
  sharePct: number;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function TrustFundView({ onBack }: { onBack: () => void }) {
  const { ref, onScroll } = useScrollRestore("TrustFundView_scroll");
  const [members, setMembers] = useState<BoardMember[]>(() =>
    readLocal("aio_fin_trust_members_v1", []),
  );
  const [mandate, setMandate] = useState<string>(() =>
    readLocal("aio_fin_trust_mandate_v1", ""),
  );
  const [legalStatus, setLegalStatus] = useState<string>(() =>
    readLocal("aio_fin_trust_status_v1", "Belum Dikonfigurasi"),
  );

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [sharePct, setSharePct] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_trust_members_v1", JSON.stringify(members));
      localStorage.setItem("aio_fin_trust_mandate_v1", JSON.stringify(mandate));
      localStorage.setItem("aio_fin_trust_status_v1", JSON.stringify(legalStatus));
    } catch {}
  }, [members, mandate, legalStatus]);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setMembers((prev) => [
      ...prev,
      {
        id: `tf-${Date.now()}`,
        name: name.trim(),
        role: role.trim() || "Pemegang Saham",
        sharePct: Math.max(0, Number(sharePct) || 0),
      },
    ]);
    setName("");
    setRole("");
    setSharePct("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center gap-3 pt-6 shrink-0 bg-background">
        <button
          onClick={onBack}
          className="text-foreground p-1 hover:text-foreground transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-medium text-foreground tracking-wide">Trust Fund Keluarga</h1>
      </div>

      <div ref={ref} onScroll={onScroll} className="flex-1 overflow-y-auto p-6 pb-20 space-y-6">
        <div className="bg-gradient-to-br from-blue-900/40 to-border border border-blue-800/30 rounded-2xl p-6 text-center text-foreground relative">
          <Building size={32} className="text-blue-400 mx-auto mb-3" />
          <div className="text-lg font-bold tracking-tight mb-2">Struktur Entitas Keluarga (Holdco)</div>
          <p className="text-blue-200/70 text-xs leading-relaxed max-w-xs mx-auto mb-4">
            Catat struktur kepemilikan, pengurus, dan mandat pencairan aset produktif keluarga untuk
            kemudahan tata kelola dan suksesi.
          </p>
          <div className="bg-background/50 rounded-lg p-3 inline-flex flex-col items-center gap-1">
            <div className="text-muted-foreground text-xs uppercase tracking-wider">Status Legal</div>
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <LockIcon size={14} />
              <select
                value={legalStatus}
                onChange={(e) => setLegalStatus(e.target.value)}
                className="bg-transparent text-xs font-semibold focus:outline-none"
              >
                <option value="Belum Dikonfigurasi">Belum Dikonfigurasi</option>
                <option value="Dalam Pendirian">Dalam Pendirian</option>
                <option value="Aktif & Terdaftar">Aktif & Terdaftar</option>
              </select>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Struktur direksi, porsi saham, dan mandat trust fund disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
        </p>

        <form onSubmit={handleAddMember} className="bg-card p-4 rounded-xl border border-border space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Tambah Direksi / Komisaris / Pemegang Saham
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Nama pengurus / pemegang saham"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="px-3 py-2 rounded-lg border border-border bg-background text-xs"
            />
            <input
              type="text"
              placeholder="Jabatan (mis. Direktur Utama)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border bg-background text-xs"
            />
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Porsi saham (%)"
              value={sharePct}
              onChange={(e) => setSharePct(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border bg-background text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
          >
            <Plus size={14} /> Tambah Pengurus
          </button>
        </form>

        <div>
          <h3 className="text-muted-foreground text-sm font-medium mb-4 uppercase tracking-wider">
            Dewan Direksi & Komisaris
          </h3>
          {members.length === 0 ? (
            <div className="bg-card rounded-xl border border-dashed border-border p-6 text-center space-y-1">
              <p className="text-sm font-medium text-foreground">Belum ada anggota direksi atau pemegang saham</p>
              <p className="text-xs text-muted-foreground">
                Tambahkan pengurus dan porsi kepemilikan saham melalui formulir di atas.
              </p>
            </div>
          ) : (
            <div className="bg-card rounded-xl border border-border divide-y divide-border overflow-hidden">
              {members.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                      <Users size={16} />
                    </div>
                    <div>
                      <div className="text-foreground text-sm font-medium">{m.name}</div>
                      <div className="text-muted-foreground/70 text-xs">{m.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-400 font-medium text-sm">{m.sharePct}% Saham</span>
                    <button
                      type="button"
                      onClick={() => setMembers((prev) => prev.filter((item) => item.id !== m.id))}
                      className="text-muted-foreground hover:text-rose-500"
                      title="Hapus pengurus"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-muted-foreground text-sm font-medium mb-4 uppercase tracking-wider">
            Aturan Pencairan (Trust Mandate)
          </h3>
          <div className="bg-card p-5 rounded-xl border border-border flex items-start gap-4">
            <div className="pt-1">
              <ScrollText className="text-orange-400" size={24} />
            </div>
            <div className="flex-1 space-y-2">
              <h4 className="text-foreground font-medium text-sm">Mandat Pencairan Keluarga</h4>
              <textarea
                rows={3}
                placeholder="Belum ada mandat pencairan. Tuliskan aturan distribusi dividen atau peruntukan khusus keluarga Anda..."
                value={mandate}
                onChange={(e) => setMandate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs text-foreground leading-relaxed"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
