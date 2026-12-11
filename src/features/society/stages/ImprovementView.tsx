import { useState, useEffect } from "react";
import {
  TrendingUp,
  Zap,
  Filter,
  Plus,
  Trash2,
} from "lucide-react";
import { useShellSections } from "@/app/shell-sections";

interface Initiative {
  id: string;
  title: string;
  area: "Efisiensi" | "Kualitas" | "Otomasi" | "Biaya";
  impact: "Tinggi" | "Sedang" | "Rendah";
  effort: "Rendah" | "Sedang" | "Tinggi";
  status: "In Progress" | "Planned" | "Completed";
  metricGain: string;
}

const STORAGE_KEY = "aio_society_improvement_v1";

function loadInitiatives(): Initiative[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ImprovementView() {
  const [filterArea, setFilterArea] = useState<string>("Semua");
  const [initiatives, setInitiatives] = useState<Initiative[]>(loadInitiatives);
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [area, setArea] = useState<Initiative["area"]>("Efisiensi");
  const [impact, setImpact] = useState<Initiative["impact"]>("Tinggi");
  const [effort, setEffort] = useState<Initiative["effort"]>("Rendah");
  const [status, setStatus] = useState<Initiative["status"]>("Planned");
  const [metricGain, setMetricGain] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initiatives));
    } catch {
      // ignore storage quota errors
    }
  }, [initiatives]);

  const handleAdd = () => {
    if (!title.trim()) return;
    const item: Initiative = {
      id: `imp-${Date.now()}`,
      title: title.trim(),
      area,
      impact,
      effort,
      status,
      metricGain: metricGain.trim() || "Target dampak belum diisi",
    };
    setInitiatives((prev) => [item, ...prev]);
    setTitle("");
    setMetricGain("");
    setShowAddModal(false);
  };

  const cycleStatus = (id: string) => {
    const order: Initiative["status"][] = ["Planned", "In Progress", "Completed"];
    setInitiatives((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = order[(order.indexOf(item.status) + 1) % order.length];
        return { ...item, status: next };
      }),
    );
  };

  const handleDelete = (id: string) => {
    setInitiatives((prev) => prev.filter((item) => item.id !== id));
  };

  const filteredInitiatives =
    filterArea === "Semua"
      ? initiatives
      : initiatives.filter((i) => i.area === filterArea);

  const completedCount = initiatives.filter((i) => i.status === "Completed").length;
  const inProgressCount = initiatives.filter((i) => i.status === "In Progress").length;
  const plannedCount = initiatives.filter((i) => i.status === "Planned").length;
  const highImpactCount = initiatives.filter((i) => i.impact === "Tinggi").length;
  const quickWinsCount = initiatives.filter((i) => i.impact === "Tinggi" && i.effort === "Rendah").length;
  const completionPct =
    initiatives.length > 0 ? Math.round((completedCount / initiatives.length) * 100) : 0;

  const [activeSection, setActiveSection] = useState<string>("ringkasan");
  const goSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`soc-imp-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useShellSections([
    { id: "ringkasan", label: "Ringkasan", active: activeSection === "ringkasan", onSelect: () => goSection("ringkasan") },
    { id: "metrik", label: "Metrik", active: activeSection === "metrik", onSelect: () => goSection("metrik") },
    { id: "inisiatif", label: "Inisiatif", active: activeSection === "inisiatif", onSelect: () => goSection("inisiatif") },
  ]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div id="soc-imp-ringkasan" className="scroll-mt-24 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-[20px] bg-card border border-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            <TrendingUp className="size-4 text-foreground" />
            <span>Fase 3 · Optimalisasi & Kaizen</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Improvement Framework
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Fokus pada continuous improvement (Kaizen), eliminasi bottleneck, pemangkasan biaya tidak efisien, dan percepatan kecepatan eksekusi proses yang sudah berjalan.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-[20px] bg-muted/60 border border-border text-center">
            <span className="text-xs text-muted-foreground block">Rasio Selesai</span>
            <span className="text-xl font-bold text-foreground">{completionPct}%</span>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div id="soc-imp-metrik" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Total Inisiatif</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{initiatives.length} Inisiatif</span>
            <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              {completedCount} Selesai
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">
            {inProgressCount} In Progress, {plannedCount} Planned
          </span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Dampak Tinggi</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{highImpactCount}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              Prioritas
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Inisiatif dengan impact tinggi</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Quick Wins</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{quickWinsCount}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              High / Low
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Impact tinggi, effort rendah</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Tingkat Penyelesaian</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{completionPct}%</span>
            <span className="text-xs text-foreground bg-muted px-2.5 py-1 rounded-full">
              {initiatives.length === 0 ? "Belum ada data" : `${completedCount}/${initiatives.length}`}
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Persentase inisiatif tuntas</span>
        </div>
      </div>

      {/* Main Backlog & Prioritization */}
      <div id="soc-imp-inisiatif" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Filter Area Perbaikan:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {["Semua", "Efisiensi", "Kualitas", "Otomasi", "Biaya"].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setFilterArea(a)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  filterArea === a
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {a}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="ml-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>Inisiatif Baru</span>
            </button>
          </div>
        </div>

        {filteredInitiatives.length === 0 ? (
          <div className="p-8 rounded-[20px] border border-dashed border-border bg-card text-center space-y-2">
            <p className="text-sm font-medium text-foreground">
              {initiatives.length === 0
                ? "Belum ada inisiatif perbaikan yang dicatat."
                : "Tidak ada inisiatif pada area filter yang dipilih."}
            </p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Catat backlog perbaikan proses, kualitas, otomasi, atau efisiensi biaya Anda. Data disimpan secara lokal di browser ini dan belum tersinkron ke server.
            </p>
            {initiatives.length === 0 && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                <span>Tambah Inisiatif Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredInitiatives.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between gap-4 hover:border-foreground/20 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-muted text-foreground">
                      {item.area}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => cycleStatus(item.id)}
                        title="Klik untuk ubah status"
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium cursor-pointer ${
                          item.status === "Completed"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : item.status === "In Progress"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {item.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                        title="Hapus inisiatif"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-sm font-semibold text-foreground leading-snug">
                    {item.title}
                  </h4>
                </div>

                <div className="space-y-2 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Impact: <strong className="text-foreground">{item.impact}</strong></span>
                    <span>Effort: <strong className="text-foreground">{item.effort}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <Zap className="size-3.5 shrink-0" />
                    <span>{item.metricGain}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          Data inisiatif perbaikan disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
        </p>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Tambah Inisiatif Perbaikan</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Judul Inisiatif</label>
                <input
                  type="text"
                  placeholder="Contoh: Otomasi rekonsiliasi laporan bulanan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Area</label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value as Initiative["area"])}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Efisiensi">Efisiensi</option>
                    <option value="Kualitas">Kualitas</option>
                    <option value="Otomasi">Otomasi</option>
                    <option value="Biaya">Biaya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Initiative["status"])}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Planned">Planned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Impact</label>
                  <select
                    value={impact}
                    onChange={(e) => setImpact(e.target.value as Initiative["impact"])}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Effort</label>
                  <select
                    value={effort}
                    onChange={(e) => setEffort(e.target.value as Initiative["effort"])}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Rendah">Rendah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Tinggi">Tinggi</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Target Dampak / Metrik</label>
                <input
                  type="text"
                  placeholder="Contoh: Kurangi waktu proses manual 50%"
                  value={metricGain}
                  onChange={(e) => setMetricGain(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border hover:bg-muted text-muted-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAdd}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Simpan Inisiatif
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
