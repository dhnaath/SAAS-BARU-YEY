import { useEffect, useState } from "react";
import {
  Workflow,
  Link2,
  RefreshCw,
  Plus,
  Search,
  CheckCircle2,
  ArrowRightLeft,
  Boxes,
  Trash2,
} from "lucide-react";
import { useShellSections } from "@/app/shell-sections";

interface InterdependenceItem {
  id: string;
  systemName: string;
  type: "Simbiosis Mutualisme" | "Aliran Nilai Ekosistem" | "Penopang Finansial" | "Ketahanan Operasional";
  entityA: string;
  providesToB: string;
  entityB: string;
  providesToA: string;
  interdependenceScore: "Kritis" | "Kuat" | "Moderat";
  resilienceMechanism: string;
  stabilityStatus: "Stabil & Harmonis" | "Perlu Penyeimbangan" | "Fluktuatif";
}

const STORAGE_KEY = "aio_society_interdependence_items_v1";

function loadItems(): InterdependenceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as InterdependenceItem[]) : [];
  } catch {
    return [];
  }
}

export function InterdependenceView() {
  const [activeType, setActiveType] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [items, setItems] = useState<InterdependenceItem[]>(loadItems);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [systemName, setSystemName] = useState("");
  const [type, setType] = useState<InterdependenceItem["type"]>("Simbiosis Mutualisme");
  const [entityA, setEntityA] = useState("");
  const [providesToB, setProvidesToB] = useState("");
  const [entityB, setEntityB] = useState("");
  const [providesToA, setProvidesToA] = useState("");
  const [interdependenceScore, setInterdependenceScore] = useState<InterdependenceItem["interdependenceScore"]>("Kuat");
  const [resilienceMechanism, setResilienceMechanism] = useState("");
  const [stabilityStatus, setStabilityStatus] = useState<InterdependenceItem["stabilityStatus"]>("Stabil & Harmonis");

  const handleAddItem = () => {
    if (!systemName.trim() || !entityA.trim() || !entityB.trim()) return;
    const newItem: InterdependenceItem = {
      id: `dep-${Date.now()}`,
      systemName: systemName.trim(),
      type,
      entityA: entityA.trim(),
      providesToB: providesToB.trim() || "Kontribusi timbal balik",
      entityB: entityB.trim(),
      providesToA: providesToA.trim() || "Dukungan timbal balik",
      interdependenceScore,
      resilienceMechanism: resilienceMechanism.trim() || "Prosedur operasional bersama",
      stabilityStatus,
    };

    setItems([newItem, ...items]);
    setSystemName("");
    setEntityA("");
    setProvidesToB("");
    setEntityB("");
    setProvidesToA("");
    setResilienceMechanism("");
    setShowAddModal(false);
  };

  const types = ["Semua", "Simbiosis Mutualisme", "Aliran Nilai Ekosistem", "Penopang Finansial", "Ketahanan Operasional"];

  const filteredItems = items.filter((item) => {
    const matchType = activeType === "Semua" || item.type === activeType;
    const matchSearch =
      item.systemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.entityA.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.entityB.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.providesToA.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.providesToB.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchSearch;
  });

  const getScoreBadge = (score: InterdependenceItem["interdependenceScore"]) => {
    switch (score) {
      case "Kritis":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
      case "Kuat":
        return "bg-primary/10 text-primary border-primary/20";
      case "Moderat":
        return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20";
    }
  };

  const getStabilityBadge = (status: InterdependenceItem["stabilityStatus"]) => {
    switch (status) {
      case "Stabil & Harmonis":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
      case "Perlu Penyeimbangan":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
      case "Fluktuatif":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
    }
  };

  const criticalCount = items.filter((i) => i.interdependenceScore === "Kritis").length;
  const harmoniousCount = items.filter((i) => i.stabilityStatus === "Stabil & Harmonis").length;
  const harmoniousPct = items.length > 0 ? Math.round((harmoniousCount / items.length) * 100) : 0;
  const rebalancingCount = items.filter((i) => i.stabilityStatus !== "Stabil & Harmonis").length;

  const [activeSection, setActiveSection] = useState<string>("metrik");
  const goSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`soc-idep-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useShellSections([
    { id: "metrik", label: "Metrik", active: activeSection === "metrik", onSelect: () => goSection("metrik") },
    { id: "filter", label: "Filter & Cari", active: activeSection === "filter", onSelect: () => goSection("filter") },
    { id: "peta", label: "Peta Relasi", active: activeSection === "peta", onSelect: () => goSection("peta") },
  ]);

  return (
    <div className="space-y-6">
      <p className="text-[11px] text-muted-foreground">
        Pemetaan interdependensi disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
      </p>

      <div id="soc-idep-metrik" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Sistem Interdependensi</span>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Workflow className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{items.length}</span>
            <span className="text-xs text-muted-foreground">Jaringan tercatat</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Simbiosis Kritis</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Link2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600 dark:text-rose-400">{criticalCount}</span>
            <span className="text-xs text-muted-foreground">Prioritas stabilitas</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Status Harmonis</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{harmoniousPct}%</span>
            <span className="text-xs text-muted-foreground">({harmoniousCount} dari {items.length})</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Perlu Penyeimbangan</span>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <RefreshCw className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{rebalancingCount}</span>
            <span className="text-xs text-muted-foreground">Relasi non-stabil</span>
          </div>
        </div>
      </div>

      <div id="soc-idep-filter" className="scroll-mt-24 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activeType === t
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari ketergantungan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium shadow-xs hover:bg-primary/90 transition-colors shrink-0"
          >
            <Plus className="size-3.5" />
            <span>Petakan Interdependensi</span>
          </button>
        </div>
      </div>

      <div id="soc-idep-peta" className="scroll-mt-24 grid grid-cols-1 gap-4">
        {filteredItems.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-border bg-card/50 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              {items.length === 0 ? "Belum ada peta interdependensi" : "Tidak ada data yang cocok dengan filter"}
            </p>
            <p className="text-xs text-muted-foreground">
              Klik "Petakan Interdependensi" untuk mencatat relasi timbal balik antara entitas kunci Anda.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div key={item.id} className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-foreground">{item.systemName}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border/50">
                    {item.type}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getScoreBadge(item.interdependenceScore)}`}>
                    Interdependensi {item.interdependenceScore}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getStabilityBadge(item.stabilityStatus)}`}>
                    {item.stabilityStatus}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  className="p-1 rounded-md text-muted-foreground hover:text-rose-500 self-end sm:self-start"
                  title="Hapus pemetaan"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground min-w-[120px]">
                    <Boxes className="size-3.5 text-primary" />
                    <span>{item.entityA}</span>
                  </div>
                  <div className="flex-1 flex items-center gap-2 text-muted-foreground px-2">
                    <span className="text-[11px] truncate flex-1 text-right">memberikan: {item.providesToB}</span>
                    <ArrowRightLeft className="size-3.5 text-primary shrink-0" />
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground min-w-[120px] justify-end">
                    <span>{item.entityB}</span>
                    <Boxes className="size-3.5 text-secondary-foreground" />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex-1 text-[11px] text-muted-foreground">
                    <strong className="text-foreground">Resiprositas Balik:</strong> {item.entityB} menyediakan: {item.providesToA}
                  </div>
                </div>
              </div>

              <div className="bg-primary/5 border border-primary/20 p-2.5 rounded-lg text-xs">
                <span className="text-[11px] font-semibold text-primary block mb-0.5">
                  Mekanisme Ketahanan & Jaring Pengaman:
                </span>
                <p className="text-foreground/90">{item.resilienceMechanism}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Petakan Ketergantungan Timbal Balik</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground text-xs">
                Tutup
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Nama Sistem / Relasi Timbal Balik</label>
                <input type="text" placeholder="Nama relasi sistem" value={systemName} onChange={(e) => setSystemName(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Tipe Relasi</label>
                  <select value={type} onChange={(e) => setType(e.target.value as InterdependenceItem["type"])} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground">
                    <option value="Simbiosis Mutualisme">Simbiosis Mutualisme</option>
                    <option value="Aliran Nilai Ekosistem">Aliran Nilai Ekosistem</option>
                    <option value="Penopang Finansial">Penopang Finansial</option>
                    <option value="Ketahanan Operasional">Ketahanan Operasional</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Kekuatan Ketergantungan</label>
                  <select value={interdependenceScore} onChange={(e) => setInterdependenceScore(e.target.value as InterdependenceItem["interdependenceScore"])} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground">
                    <option value="Kritis">Kritis</option>
                    <option value="Kuat">Kuat</option>
                    <option value="Moderat">Moderat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Pihak A</label>
                  <input type="text" placeholder="Nama pihak A" value={entityA} onChange={(e) => setEntityA(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Kontribusi A ke B</label>
                  <input type="text" placeholder="Nilai yang diberikan A" value={providesToB} onChange={(e) => setProvidesToB(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Pihak B</label>
                  <input type="text" placeholder="Nama pihak B" value={entityB} onChange={(e) => setEntityB(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Kontribusi B ke A</label>
                  <input type="text" placeholder="Nilai yang diberikan B" value={providesToA} onChange={(e) => setProvidesToA(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
                </div>
              </div>

              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Mekanisme Ketahanan</label>
                <input type="text" placeholder="Aturan main, SLA, cadangan kontinjensi..." value={resilienceMechanism} onChange={(e) => setResilienceMechanism(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground" />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Status Kestabilan</label>
                <select value={stabilityStatus} onChange={(e) => setStabilityStatus(e.target.value as InterdependenceItem["stabilityStatus"])} className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground">
                  <option value="Stabil & Harmonis">Stabil & Harmonis</option>
                  <option value="Perlu Penyeimbangan">Perlu Penyeimbangan</option>
                  <option value="Fluktuatif">Fluktuatif</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border hover:bg-muted text-muted-foreground">Batal</button>
              <button type="button" onClick={handleAddItem} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90">Simpan Interdependensi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
