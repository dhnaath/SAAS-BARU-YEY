import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Users2, ShieldAlert, BadgeCheck, Plus, Trash2 } from "lucide-react";
import { useScrollRestore } from "../hooks/useScrollRestore";

interface GovernanceProgress {
  id: string;
  ageGroup: "13-17" | "18+";
  note: string;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function GovernanceView({ onBack }: { onBack: () => void }) {
  const { ref, onScroll } = useScrollRestore("GovernanceView_scroll");
  const [progressItems, setProgressItems] = useState<GovernanceProgress[]>(() =>
    readLocal("aio_fin_governance_progress_v1", []),
  );
  const [mediator, setMediator] = useState<string>(() =>
    readLocal("aio_fin_governance_mediator_v1", ""),
  );
  const [ageGroup, setAgeGroup] = useState<"13-17" | "18+">("13-17");
  const [note, setNote] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("aio_fin_governance_progress_v1", JSON.stringify(progressItems));
      localStorage.setItem("aio_fin_governance_mediator_v1", JSON.stringify(mediator));
    } catch {}
  }, [progressItems, mediator]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setProgressItems((prev) => [{ id: `gov-${Date.now()}`, ageGroup, note: note.trim() }, ...prev]);
    setNote("");
  };

  const teenItems = progressItems.filter((p) => p.ageGroup === "13-17");
  const adultItems = progressItems.filter((p) => p.ageGroup === "18+");

  return (
    <div className="flex flex-col min-h-screen bg-background relative overflow-hidden">
      <div className="p-4 flex items-center gap-3 pt-6 shrink-0 bg-background">
        <button
          onClick={onBack}
          className="text-foreground p-1 hover:text-foreground transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-medium text-foreground tracking-wide">Tata Kelola</h1>
      </div>

      <div ref={ref} onScroll={onScroll} className="flex-1 overflow-y-auto p-6 pb-20 space-y-6">
        <div className="bg-gradient-to-br from-indigo-900/40 to-border border border-indigo-800/30 rounded-2xl p-6 text-center text-foreground">
          <Users2 size={32} className="text-indigo-400 mx-auto mb-3" />
          <div className="text-lg font-bold tracking-tight mb-2">Konstitusi Keluarga</div>
          <p className="text-indigo-200/70 text-sm leading-relaxed max-w-xs mx-auto">
            Kesepakatan nilai-nilai inti keluarga dan kerangka kerja untuk pengambilan keputusan
            lintas generasi.
          </p>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Catatan literasi generasi penerus dan penengah eksternal disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
        </p>

        <form onSubmit={handleAdd} className="bg-card p-4 rounded-2xl border border-border space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Catat Progres Literasi Generasi Penerus
          </h4>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as "13-17" | "18+")}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
            >
              <option value="13-17">Usia 13-17</option>
              <option value="18+">Usia 18+</option>
            </select>
            <input
              type="text"
              placeholder="Catatan capaian modul literasi..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
            >
              <Plus size={14} /> Catat
            </button>
          </div>
        </form>

        <div>
          <h3 className="text-muted-foreground text-sm font-medium mb-4 uppercase tracking-wider">
            Literasi Finansial Generasi Penerus
          </h3>
          <div className="space-y-4">
            <div className="bg-card p-5 rounded-2xl border border-border space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400">
                  <BadgeCheck size={20} />
                </div>
                <div>
                  <h4 className="text-foreground font-medium">Kurikulum Usia 13-17</h4>
                  <p className="text-muted-foreground/70 text-xs mt-0.5">
                    Pengenalan budgeting & menabung
                  </p>
                </div>
              </div>
              {teenItems.length === 0 ? (
                <div className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg">
                  Belum ada catatan progres untuk kategori usia 13-17.
                </div>
              ) : (
                <div className="space-y-2">
                  {teenItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs text-foreground bg-muted/40 p-3 rounded-lg">
                      <span>{item.note}</span>
                      <button
                        type="button"
                        onClick={() => setProgressItems((prev) => prev.filter((p) => p.id !== item.id))}
                        className="text-muted-foreground hover:text-rose-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-card p-5 rounded-2xl border border-border space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h4 className="text-foreground font-medium">Kurikulum Usia 18+</h4>
                  <p className="text-muted-foreground/70 text-xs mt-0.5">
                    Pemahaman kredit & investasi dasar
                  </p>
                </div>
              </div>
              {adultItems.length === 0 ? (
                <div className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg">
                  Belum ada catatan progres untuk kategori usia 18+.
                </div>
              ) : (
                <div className="space-y-2">
                  {adultItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs text-foreground bg-muted/40 p-3 rounded-lg">
                      <span>{item.note}</span>
                      <button
                        type="button"
                        onClick={() => setProgressItems((prev) => prev.filter((p) => p.id !== item.id))}
                        className="text-muted-foreground hover:text-rose-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-muted-foreground text-sm font-medium mb-4 uppercase tracking-wider">
            Mekanisme Resolusi Konflik
          </h3>
          <div className="bg-card p-5 rounded-2xl border border-border flex items-start gap-4">
            <div className="pt-1">
              <ShieldAlert className="text-orange-400" size={24} />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <h4 className="text-foreground font-medium text-sm mb-1">Dewan Keluarga Tetap</h4>
                <p className="text-muted-foreground/70 text-xs leading-relaxed">
                  Dibentuk untuk menengahi perbedaan pendapat dalam pengelolaan harta waris atau bisnis
                  keluarga.
                </p>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground block mb-1">
                  Penengah Eksternal (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Belum ditetapkan — masukkan nama penasihat/notaris keluarga"
                  value={mediator}
                  onChange={(e) => setMediator(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-background text-foreground border border-border"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
