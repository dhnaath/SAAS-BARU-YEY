import { useEffect, useState } from "react";
import { Eye, Filter, Plus, Trash2 } from "lucide-react";
import { useShellSections } from "@/app/shell-sections";

interface InsiderReport {
  id: string;
  category: "Tata Kelola" | "Kepatuhan" | "Stakeholder" | "Audit";
  title: string;
  status: "Selesai" | "Aktif Dimonitor" | "Tinjauan";
  urgency: "Tinggi" | "Normal" | "Rendah";
  date: string;
  summary: string;
}

const STORAGE_KEY = "aio_society_insider_reports_v1";

function loadReports(): InsiderReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as InsiderReport[]) : [];
  } catch {
    return [];
  }
}

export function InsiderView() {
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [reports, setReports] = useState<InsiderReport[]>(loadReports);
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<InsiderReport["category"]>("Tata Kelola");
  const [status, setStatus] = useState<InsiderReport["status"]>("Aktif Dimonitor");
  const [urgency, setUrgency] = useState<InsiderReport["urgency"]>("Normal");
  const [summary, setSummary] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch {}
  }, [reports]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const today = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
    setReports((prev) => [
      {
        id: `ins-${Date.now()}`,
        category,
        title: title.trim(),
        status,
        urgency,
        date: today,
        summary: summary.trim() || "Belum ada ringkasan tambahan.",
      },
      ...prev,
    ]);
    setTitle("");
    setSummary("");
    setShowAdd(false);
  };

  const filtered =
    activeCategory === "Semua"
      ? reports
      : reports.filter((r) => r.category === activeCategory);

  const completedCount = reports.filter((r) => r.status === "Selesai").length;
  const activeCount = reports.filter((r) => r.status === "Aktif Dimonitor").length;
  const highUrgencyCount = reports.filter((r) => r.urgency === "Tinggi").length;
  const completionPct = reports.length > 0 ? Math.round((completedCount / reports.length) * 100) : 0;

  const [activeSection, setActiveSection] = useState<string>("ringkasan");
  const goSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`soc-ins-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useShellSections([
    { id: "ringkasan", label: "Ringkasan", active: activeSection === "ringkasan", onSelect: () => goSection("ringkasan") },
    { id: "metrik", label: "Metrik", active: activeSection === "metrik", onSelect: () => goSection("metrik") },
    { id: "laporan", label: "Laporan", active: activeSection === "laporan", onSelect: () => goSection("laporan") },
  ]);

  return (
    <div className="space-y-6">
      <div id="soc-ins-ringkasan" className="scroll-mt-24 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-[20px] bg-card border border-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            <Eye className="size-4 text-foreground" />
            <span>Organization-Optimizing · Intelijen & Tata Kelola Internal</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Insider Intelligence</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Pemantauan internal, kepatuhan tata kelola organisasi, audit hak akses, dan mitigasi benturan kepentingan. Data disimpan lokal di browser/perangkat ini dan belum tersinkron ke server.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-[20px] bg-muted/60 border border-border text-center">
            <span className="text-xs text-muted-foreground block">Rasio Selesai</span>
            <span className="text-xl font-bold text-foreground">
              {reports.length > 0 ? `${completionPct}%` : "—"}
            </span>
          </div>
        </div>
      </div>

      <div id="soc-ins-metrik" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Total Laporan Internal</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{reports.length}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Tercatat di perangkat ini</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Selesai Ditindaklanjuti</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{completedCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Status selesai</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Aktif Dimonitor</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{activeCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Dalam pengawasan aktif</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Urgensi Tinggi</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{highUrgencyCount}</span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Memerlukan perhatian prioritas</span>
        </div>
      </div>

      <div id="soc-ins-laporan" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Kategori:</span>
            {["Semua", "Tata Kelola", "Kepatuhan", "Stakeholder", "Audit"].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  activeCategory === cat
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
          >
            <Plus className="size-3.5" />
            <span>Tambah Laporan</span>
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleAdd} className="p-4 rounded-[20px] bg-card border border-border space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Judul laporan / temuan audit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="sm:col-span-3 px-3 py-2 rounded-lg border border-border bg-background"
              />
              <select value={category} onChange={(e) => setCategory(e.target.value as InsiderReport["category"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Tata Kelola">Tata Kelola</option>
                <option value="Kepatuhan">Kepatuhan</option>
                <option value="Stakeholder">Stakeholder</option>
                <option value="Audit">Audit</option>
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as InsiderReport["status"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Aktif Dimonitor">Aktif Dimonitor</option>
                <option value="Tinjauan">Tinjauan</option>
                <option value="Selesai">Selesai</option>
              </select>
              <select value={urgency} onChange={(e) => setUrgency(e.target.value as InsiderReport["urgency"])} className="px-3 py-2 rounded-lg border border-border bg-background">
                <option value="Tinggi">Urgensi Tinggi</option>
                <option value="Normal">Urgensi Normal</option>
                <option value="Rendah">Urgensi Rendah</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Ringkasan temuan dan tindak lanjut..."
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
            <p className="text-sm font-semibold text-foreground">Belum ada laporan intelijen internal</p>
            <p className="text-xs text-muted-foreground">
              Tambahkan catatan audit, kepatuhan, atau tata kelola organisasi melalui tombol "Tambah Laporan".
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/20 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-muted text-foreground">
                      {r.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          r.status === "Selesai"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : r.status === "Aktif Dimonitor"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {r.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReports((prev) => prev.filter((item) => item.id !== r.id))}
                        className="p-1 rounded-md text-muted-foreground hover:text-rose-500"
                        title="Hapus laporan"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">{r.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{r.summary}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs text-muted-foreground">
                  <span>Tanggal: {r.date}</span>
                  <span className={r.urgency === "Tinggi" ? "text-amber-600 font-medium" : ""}>
                    Urgensi: {r.urgency}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
