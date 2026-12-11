import { useState, useEffect } from "react";
import {
  ShieldCheck,
  Filter,
  Plus,
  Trash2,
} from "lucide-react";
import { useShellSections } from "@/app/shell-sections";

interface RelianceItem {
  id: string;
  category: "Operasional" | "Finansial" | "Vendor & Mitra" | "Sumber Daya";
  name: string;
  dependenceLevel: "Tinggi" | "Sedang" | "Rendah";
  mitigationStatus: "Terlindungi" | "Dalam Proses" | "Perlu Perhatian";
  contingencyPlan: string;
}

interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

const ITEMS_STORAGE_KEY = "aio_society_reliance_items_v1";
const CHECKLIST_STORAGE_KEY = "aio_society_reliance_checklist_v1";

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "c1", label: "Audit seluruh titik ketergantungan kritis (SPOF)", done: false },
  { id: "c2", label: "Menyusun SOP kontinjensi darurat per divisi", done: false },
  { id: "c3", label: "Menetapkan batas rasio dependensi klien maksimal 25%", done: false },
  { id: "c4", label: "Simulasi uji pemulihan bencana sistem (DRP)", done: false },
];

function loadItems(): RelianceItem[] {
  try {
    const raw = localStorage.getItem(ITEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadChecklist(): ChecklistItem[] {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return DEFAULT_CHECKLIST;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CHECKLIST;
  } catch {
    return DEFAULT_CHECKLIST;
  }
}

export function RelianceView() {
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [items, setItems] = useState<RelianceItem[]>(loadItems);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(loadChecklist);

  const [showAddModal, setShowAddModal] = useState(false);
  const [category, setCategory] = useState<RelianceItem["category"]>("Operasional");
  const [name, setName] = useState("");
  const [dependenceLevel, setDependenceLevel] = useState<RelianceItem["dependenceLevel"]>("Sedang");
  const [mitigationStatus, setMitigationStatus] = useState<RelianceItem["mitigationStatus"]>("Dalam Proses");
  const [contingencyPlan, setContingencyPlan] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checklist));
    } catch {
      // ignore storage quota errors
    }
  }, [checklist]);

  const toggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    );
  };

  const handleAddItem = () => {
    if (!name.trim()) return;
    const newItem: RelianceItem = {
      id: `rel-${Date.now()}`,
      category,
      name: name.trim(),
      dependenceLevel,
      mitigationStatus,
      contingencyPlan: contingencyPlan.trim() || "Rencana kontinjensi belum diisi",
    };
    setItems((prev) => [newItem, ...prev]);
    setName("");
    setContingencyPlan("");
    setShowAddModal(false);
  };

  const cycleMitigation = (id: string) => {
    const order: RelianceItem["mitigationStatus"][] = [
      "Perlu Perhatian",
      "Dalam Proses",
      "Terlindungi",
    ];
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = order[(order.indexOf(item.mitigationStatus) + 1) % order.length];
        return { ...item, mitigationStatus: next };
      }),
    );
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const filteredItems =
    activeCategory === "Semua"
      ? items
      : items.filter((item) => item.category === activeCategory);

  const highDepCount = items.filter((i) => i.dependenceLevel === "Tinggi").length;
  const inProgressCount = items.filter((i) => i.mitigationStatus === "Dalam Proses").length;
  const protectedCount = items.filter((i) => i.mitigationStatus === "Terlindungi").length;
  const protectedPct = items.length > 0 ? Math.round((protectedCount / items.length) * 100) : 0;
  const checklistDone = checklist.filter((c) => c.done).length;
  const checklistPct = checklist.length > 0 ? Math.round((checklistDone / checklist.length) * 100) : 0;
  const reliabilityIndex =
    items.length === 0 && checklistDone === 0
      ? 0
      : items.length === 0
        ? checklistPct
        : Math.round((protectedPct + checklistPct) / 2);

  const readinessLabel =
    items.length === 0 && checklistDone === 0
      ? "Belum Dievaluasi"
      : reliabilityIndex >= 80
        ? "Stabil"
        : reliabilityIndex >= 40
          ? "Berkembang"
          : "Perlu Mitigasi";

  const [activeSection, setActiveSection] = useState<string>("ringkasan");
  const goSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`soc-rel-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useShellSections([
    { id: "ringkasan", label: "Ringkasan", active: activeSection === "ringkasan", onSelect: () => goSection("ringkasan") },
    { id: "metrik", label: "Metrik", active: activeSection === "metrik", onSelect: () => goSection("metrik") },
    { id: "daftar", label: "Daftar Risiko", active: activeSection === "daftar", onSelect: () => goSection("daftar") },
    { id: "checklist", label: "Checklist", active: activeSection === "checklist", onSelect: () => goSection("checklist") },
  ]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div id="soc-rel-ringkasan" className="scroll-mt-24 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-[20px] bg-card border border-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
            <ShieldCheck className="size-4 text-foreground" />
            <span>Fase 1 · Pondasi & Keandalan</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Reliance Framework
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Menganalisis dan mengamankan titik ketergantungan kritis agar organisasi memiliki fondasi yang kokoh, tangguh terhadap risiko, dan tidak mudah goyah.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-[20px] bg-muted/60 border border-border text-center">
            <span className="text-xs text-muted-foreground block">Indeks Keandalan</span>
            <span className="text-xl font-bold text-foreground">{reliabilityIndex}%</span>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div id="soc-rel-metrik" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Ketergantungan Kritis</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{highDepCount} Posisi</span>
            <span className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full">
              {highDepCount > 0 ? "Dipantau" : "Kosong"}
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">{inProgressCount} dalam mitigasi aktif</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Checklist Kesiapan</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">
              {checklistDone} / {checklist.length}
            </span>
            <span className="text-xs text-foreground bg-muted px-2.5 py-1 rounded-full">
              {checklistPct}%
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Langkah evaluasi selesai</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Status Perlindungan</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{protectedPct}%</span>
            <span className="text-xs text-foreground bg-muted px-2.5 py-1 rounded-full">
              {protectedCount}/{items.length} Tercover
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Dari titik risiko yang dicatat</span>
        </div>

        <div className="p-5 rounded-[20px] bg-card border border-border flex flex-col justify-between">
          <span className="text-xs font-medium text-muted-foreground">Tingkat Kemandirian</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-foreground">{readinessLabel}</span>
            <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              Fase 1
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2">Dihitung dari risiko & checklist</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table / List (2 cols) */}
        <div id="soc-rel-daftar" className="scroll-mt-24 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Filter Kategori:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {["Semua", "Operasional", "Finansial", "Vendor & Mitra", "Sumber Daya"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                      activeCategory === cat
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="ml-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                <span>Tambah Risiko</span>
              </button>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="p-8 rounded-[20px] border border-dashed border-border bg-card text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                {items.length === 0
                  ? "Belum ada titik ketergantungan yang dicatat."
                  : "Tidak ada data risiko pada kategori yang dipilih."}
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Identifikasi ketergantungan operasional, finansial, vendor, atau SDM beserta rencana kontinjensinya. Data disimpan secara lokal di browser ini dan belum tersinkron ke server.
              </p>
              {items.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
                >
                  <Plus className="size-3.5" />
                  <span>Catat Ketergantungan Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-[20px] bg-card border border-border flex flex-col gap-2 hover:border-foreground/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-muted text-foreground">
                        {item.category}
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full ${
                          item.dependenceLevel === "Tinggi"
                            ? "bg-red-500/10 text-red-600 dark:text-red-400 font-medium"
                            : item.dependenceLevel === "Sedang"
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium"
                        }`}
                      >
                        Tingkat: {item.dependenceLevel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                        title="Hapus risiko"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                    <span className="font-medium text-foreground/80">Rencana Kontinjensi:</span>
                    <span>{item.contingencyPlan}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                    <span className="text-muted-foreground">Status Mitigasi (klik untuk ubah):</span>
                    <button
                      type="button"
                      onClick={() => cycleMitigation(item.id)}
                      className={`font-medium cursor-pointer ${
                        item.mitigationStatus === "Terlindungi"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : item.mitigationStatus === "Dalam Proses"
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      ● {item.mitigationStatus}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-muted-foreground">
            Data risiko dan status checklist disimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server.
          </p>
        </div>

        {/* Action / Checklist Sidebar (1 col) */}
        <div id="soc-rel-checklist" className="scroll-mt-24 space-y-4">
          <div className="p-5 rounded-[20px] bg-card border border-border">
            <h3 className="text-sm font-semibold text-foreground mb-3">
              Checklist Kesiapan Reliance
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Centang langkah evaluasi yang telah tuntas dilaksanakan.
            </p>
            <div className="space-y-3">
              {checklist.map((c) => (
                <label
                  key={c.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted/70 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={c.done}
                    onChange={() => toggleChecklist(c.id)}
                    className="mt-0.5 size-4 rounded text-foreground accent-foreground cursor-pointer"
                  />
                  <span
                    className={`text-xs leading-relaxed ${
                      c.done
                        ? "text-muted-foreground line-through"
                        : "text-foreground font-medium"
                    }`}
                  >
                    {c.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-[20px] bg-muted/30 border border-border">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Langkah Berikutnya
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Setelah seluruh fondasi ketergantungan terlindungi, lanjutkan ke tahap berikutnya:{" "}
              <strong className="text-foreground">Sufficient</strong> untuk memastikan ambang kecukupan arus kas dan kemandirian operasional tercapai.
            </p>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Catat Titik Ketergantungan Baru</h3>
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
                <label className="block text-muted-foreground mb-1 font-medium">Nama Risiko / Ketergantungan</label>
                <input
                  type="text"
                  placeholder="Contoh: Ketergantungan pada satu pemasok utama"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RelianceItem["category"])}
                    className="w-full px-2 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Operasional">Operasional</option>
                    <option value="Finansial">Finansial</option>
                    <option value="Vendor & Mitra">Vendor & Mitra</option>
                    <option value="Sumber Daya">Sumber Daya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Tingkat</label>
                  <select
                    value={dependenceLevel}
                    onChange={(e) => setDependenceLevel(e.target.value as RelianceItem["dependenceLevel"])}
                    className="w-full px-2 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1 font-medium">Mitigasi</label>
                  <select
                    value={mitigationStatus}
                    onChange={(e) => setMitigationStatus(e.target.value as RelianceItem["mitigationStatus"])}
                    className="w-full px-2 py-1.5 rounded-lg border border-border bg-card text-foreground"
                  >
                    <option value="Perlu Perhatian">Perlu Perhatian</option>
                    <option value="Dalam Proses">Dalam Proses</option>
                    <option value="Terlindungi">Terlindungi</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-muted-foreground mb-1 font-medium">Rencana Kontinjensi</label>
                <textarea
                  rows={2}
                  placeholder="Langkah cadangan apabila titik ketergantungan terganggu..."
                  value={contingencyPlan}
                  onChange={(e) => setContingencyPlan(e.target.value)}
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
                onClick={handleAddItem}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Simpan Risiko
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
