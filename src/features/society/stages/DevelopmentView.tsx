import { useState, useEffect } from "react";
import {
  Sparkles,
  Calendar,
  Plus,
  Trash2,
} from "lucide-react";
import { useShellSections } from "@/app/shell-sections";

interface Milestone {
  id: string;
  horizon: "Horizon 1 (Core Extension)" | "Horizon 2 (New Ventures)" | "Horizon 3 (Transformative)";
  title: string;
  timeline: string;
  progress: number;
  status: "Berjalan" | "Direncanakan" | "Tercapai";
  keyResult: string;
}

const STORAGE_KEY = "aio_society_development_v1";

function loadMilestones(): Milestone[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DevelopmentView() {
  const [milestones, setMilestones] = useState<Milestone[]>(loadMilestones);
  const [showAddModal, setShowAddModal] = useState(false);
  const [horizon, setHorizon] = useState<Milestone["horizon"]>("Horizon 1 (Core Extension)");
  const [title, setTitle] = useState("");
  const [timeline, setTimeline] = useState("");
  const [progress, setProgress] = useState(0);
  const [keyResult, setKeyResult] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(milestones));
    } catch {
      // ignore storage quota errors
    }
  }, [milestones]);

  const handleAddMilestone = () => {
    if (!title.trim()) return;
    const clampedProgress = Math.min(100, Math.max(0, Number(progress) || 0));
    const derivedStatus: Milestone["status"] =
      clampedProgress >= 100 ? "Tercapai" : clampedProgress > 0 ? "Berjalan" : "Direncanakan";
    const newItem: Milestone = {
      id: `m-${Date.now()}`,
      horizon,
      title: title.trim(),
      timeline: timeline.trim() || "Belum dijadwalkan",
      progress: clampedProgress,
      status: derivedStatus,
      keyResult: keyResult.trim() || "Target belum diisi",
    };
    setMilestones((prev) => [newItem, ...prev]);
    setTitle("");
    setTimeline("");
    setProgress(0);
    setKeyResult("");
    setShowAddModal(false);
  };

  const handleAdvanceProgress = (id: string) => {
    setMilestones((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextProgress = m.progress >= 100 ? 0 : Math.min(100, m.progress + 20);
        const nextStatus: Milestone["status"] =
          nextProgress >= 100 ? "Tercapai" : nextProgress > 0 ? "Berjalan" : "Direncanakan";
        return { ...m, progress: nextProgress, status: nextStatus };
      }),
    );
  };

  const handleDelete = (id: string) => {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const achievedCount = milestones.filter((m) => m.status === "Tercapai").length;
  const activeCount = milestones.filter((m) => m.status === "Berjalan").length;
  const plannedCount = milestones.filter((m) => m.status === "Direncanakan").length;
  const coveredHorizons = new Set(milestones.map((m) => m.horizon)).size;
  const avgProgress =
    milestones.length > 0
      ? Math.round(milestones.reduce((sum, m) => sum + m.progress, 0) / milestones.length)
      : 0;

  const [activeSection, setActiveSection] = useState<string>("ringkasan");
  const goSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`soc-dev-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useShellSections([
    { id: "ringkasan", label: "Ringkasan", active: activeSection === "ringkasan", onSelect: () => goSection("ringkasan") },
    { id: "metrik", label: "Metrik", active: activeSection === "metrik", onSelect: () => goSection("metrik") },
    { id: "roadmap", label: "Peta Jalan", active: activeSection === "roadmap", onSelect: () => goSection("roadmap") },
  ]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div id="soc-dev-ringkasan" className="scroll-mt-24 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-[20px] bg-card border border-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            <Sparkles className="size-4 text-foreground" />
            <span>Fase 4 · Pengembangan & Ekspansi</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Development Framework
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Membangun kapabilitas masa depan, skalabilitas ekosistem, peluncuran produk/lini bisnis baru, serta transformasi jangka panjang melampaui batas saat ini.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-[20px] bg-muted/60 border border-border text-center">
            <span className="text-xs text-muted-foreground block">Rata-rata Progres</span>
            <span className="text-xl font-bold text-foreground">{avgProgress}%</span>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div id="soc-dev-metrik" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Milestone Tercapai</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">
              {achievedCount} / {milestones.length}
            </span>
            <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
              {milestones.length === 0 ? "Belum ada data" : `${Math.round((achievedCount / milestones.length) * 100)}%`}
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">{activeCount} sedang berjalan</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Cakupan Horizon</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{coveredHorizons} / 3</span>
            <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              H1, H2, H3
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Horizon dengan milestone tercatat</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Rata-rata Progres</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{avgProgress}%</span>
            <span className="text-xs text-foreground bg-muted px-2.5 py-1 rounded-full">
              {milestones.length === 0 ? "Kosong" : "Aktual"}
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Dihitung dari seluruh milestone</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Dalam Perencanaan</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{plannedCount}</span>
            <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
              Backlog
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Belum dimulai (0%)</span>
        </div>
      </div>

      {/* Development Roadmap */}
      <div id="soc-dev-roadmap" className="scroll-mt-24 p-6 rounded-[20px] bg-card border border-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Peta Jalan Pengembangan (Horizon Roadmap)</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Distribusi inisiatif jangka pendek, menengah, dan transformasi jangka panjang.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
          >
            <Plus className="size-3.5" />
            <span>Tambah Milestone</span>
          </button>
        </div>

        {milestones.length === 0 ? (
          <div className="p-8 rounded-[16px] border border-dashed border-border text-center space-y-2">
            <p className="text-sm font-medium text-foreground">Belum ada milestone pengembangan.</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Tambahkan inisiatif Horizon 1, 2, atau 3 untuk memantau progres ekspansi. Data disimpan secara lokal di browser ini dan belum tersinkron ke server.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              <span>Tambah Milestone Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-2">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-[20px] bg-muted/30 border border-border hover:border-foreground/20 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-background border border-border text-foreground">
                      {m.horizon}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="size-3" />
                      {m.timeline}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">{m.title}</h4>
                  <p className="text-xs text-muted-foreground">Target Utama: {m.keyResult}</p>
                </div>

                <div className="flex items-center gap-3 sm:w-64 shrink-0">
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="text-foreground">{m.progress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-foreground rounded-full transition-all duration-300"
                        style={{ width: `${m.progress}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdvanceProgress(m.id)}
                    title="Tambah progres +20%"
                    className={`text-xs px-2.5 py-1 rounded-full shrink-0 font-medium cursor-pointer ${
                      m.status === "Tercapai"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : m.status === "Berjalan"
                          ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {m.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    title="Hapus milestone"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground pt-1">
          Data peta jalan disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
        </p>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Tambah Milestone Pengembangan</h3>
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
                <label className="block text-muted-foreground mb-1 font-medium">Horizon</label>
                <select
                  value={horizon}
                  onChange={(e) => setHorizon(e.target.value as Milestone["horizon"])}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                >
                  <option value="Horizon 1 (Core Extension)">Horizon 1 (Core Extension)</option>
                  <option value="Horizon 2 (New Ventures)">Horizon 2 (New Ventures)</option>
                  <option value="Horizon 3 (Transformative)">Horizon 3 (Transformative)</option>
                </select>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Judul Milestone</label>
                <input
                  type="text"
                  placeholder="Contoh: Peluncuran lini layanan baru"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Jadwal / Timeline</label>
                  <input
                    type="text"
                    placeholder="Contoh: Q2 - Q3"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Progres Awal (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  />
                </div>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Target Utama (Key Result)</label>
                <textarea
                  rows={2}
                  placeholder="Indikator keberhasilan utama..."
                  value={keyResult}
                  onChange={(e) => setKeyResult(e.target.value)}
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
                onClick={handleAddMilestone}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Simpan Milestone
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
