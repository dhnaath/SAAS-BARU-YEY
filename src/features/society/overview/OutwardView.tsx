import { useEffect, useState } from "react";
import { Compass, Filter, Plus, Trash2 } from "lucide-react";

interface OutwardSignal {
  id: string;
  domain: "Makro Ekonomi" | "Industri & Regulasi" | "Kompetisi" | "Sentimen Pasar";
  title: string;
  impactLevel: "Signifikan" | "Moderat" | "Rendah";
  sentiment: "Positif" | "Netral" | "Waspada";
  source: string;
  summary: string;
}

const STORAGE_KEY = "aio_society_outward_signals_v1";

function loadSignals(): OutwardSignal[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OutwardSignal[]) : [];
  } catch {
    return [];
  }
}

export function OutwardView() {
  const [selectedDomain, setSelectedDomain] = useState<string>("Semua");
  const [signals, setSignals] = useState<OutwardSignal[]>(loadSignals);
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<OutwardSignal["domain"]>("Makro Ekonomi");
  const [impactLevel, setImpactLevel] = useState<OutwardSignal["impactLevel"]>("Moderat");
  const [sentiment, setSentiment] = useState<OutwardSignal["sentiment"]>("Netral");
  const [source, setSource] = useState("");
  const [summary, setSummary] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(signals));
    } catch {}
  }, [signals]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSignals((prev) => [
      {
        id: `out-${Date.now()}`,
        domain,
        title: title.trim(),
        impactLevel,
        sentiment,
        source: source.trim() || "Catatan Internal",
        summary: summary.trim() || "Belum ada ringkasan sinyal.",
      },
      ...prev,
    ]);
    setTitle("");
    setSource("");
    setSummary("");
    setShowAdd(false);
  };

  const filtered =
    selectedDomain === "Semua"
      ? signals
      : signals.filter((s) => s.domain === selectedDomain);

  const positiveCount = signals.filter((s) => s.sentiment === "Positif").length;
  const cautionCount = signals.filter((s) => s.sentiment === "Waspada").length;
  const significantCount = signals.filter((s) => s.impactLevel === "Signifikan").length;
  const positivePct = signals.length > 0 ? Math.round((positiveCount / signals.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-[20px] bg-card border border-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            <Compass className="size-4 text-foreground" />
            <span>Organization-Optimizing · Pemantauan Dinamika Eksternal</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Outward Radar</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Catat sinyal pasar eksternal, perubahan regulasi industri, iklim ekonomi makro, serta dinamika kompetitif. Data tersimpan lokal di browser/perangkat ini dan belum tersinkron ke server.
          </p>
        </div>
        <div className="px-4 py-2 rounded-[20px] bg-muted/60 border border-border text-center">
          <span className="text-xs text-muted-foreground block">Sentimen Positif</span>
          <span className="text-xl font-bold text-foreground">
            {signals.length > 0 ? `${positivePct}%` : "—"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Total Sinyal Radar</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{signals.length}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Tercatat di perangkat ini</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Dampak Signifikan</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{significantCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Sinyal prioritas utama</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Sentimen Positif</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{positiveCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Peluang pasar teridentifikasi</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Perlu Kewaspadaan</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{cautionCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Sinyal bersentimen waspada</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Domain:</span>
            {["Semua", "Makro Ekonomi", "Industri & Regulasi", "Kompetisi", "Sentimen Pasar"].map((dom) => (
              <button
                key={dom}
                onClick={() => setSelectedDomain(dom)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  selectedDomain === dom
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
          >
            <Plus className="size-3.5" />
            <span>Tambah Sinyal</span>
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleAdd} className="p-4 rounded-[20px] bg-card border border-border space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Judul sinyal eksternal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-border bg-background"
              />
              <select value={domain} onChange={(e) => setDomain(e.target.value as OutwardSignal["domain"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Makro Ekonomi">Makro Ekonomi</option>
                <option value="Industri & Regulasi">Industri & Regulasi</option>
                <option value="Kompetisi">Kompetisi</option>
                <option value="Sentimen Pasar">Sentimen Pasar</option>
              </select>
              <input
                type="text"
                placeholder="Sumber informasi"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border bg-background"
              />
              <select value={impactLevel} onChange={(e) => setImpactLevel(e.target.value as OutwardSignal["impactLevel"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Signifikan">Dampak Signifikan</option>
                <option value="Moderat">Dampak Moderat</option>
                <option value="Rendah">Dampak Rendah</option>
              </select>
              <select value={sentiment} onChange={(e) => setSentiment(e.target.value as OutwardSignal["sentiment"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Positif">Sentimen Positif</option>
                <option value="Netral">Sentimen Netral</option>
                <option value="Waspada">Sentimen Waspada</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Ringkasan implikasi sinyal terhadap organisasi..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 rounded-lg border border-border text-muted-foreground">Batal</button>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-medium">Simpan</button>
            </div>
          </form>
        )}

        {filtered.length === 0 ? (
          <div className="p-8 rounded-[20px] border border-dashed border-border bg-card/50 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">Belum ada sinyal radar eksternal</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan sinyal makro, regulasi, kompetisi, atau sentimen pasar yang relevan melalui tombol "Tambah Sinyal".
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/20 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-muted text-foreground">
                      {s.domain}
                    </span>
                    <span className="text-xs text-muted-foreground">Sumber: {s.source}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">{s.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{s.summary}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60">
                  <div className="text-right hidden sm:block">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">Dampak</span>
                    <span className="text-xs font-semibold text-foreground">{s.impactLevel}</span>
                  </div>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      s.sentiment === "Positif"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : s.sentiment === "Waspada"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    Sentimen: {s.sentiment}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSignals((prev) => prev.filter((item) => item.id !== s.id))}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-rose-500"
                    title="Hapus sinyal"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
