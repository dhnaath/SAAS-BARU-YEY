import React, { useMemo, useState } from "react";
import { CheckCircle2, Circle, Eye, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  MealBalanceTag,
  MealSlot,
  NutritionLogEntry,
  SelfCareGuideItem,
  WellbeingDataMode,
} from "../types";
import {
  SELF_CARE_GUIDE_CATALOG,
  createWellbeingId,
  formatWellbeingDate,
} from "../wellbeingData";

const SLOT_LABELS: Record<MealSlot, string> = {
  sarapan: "Sarapan",
  "makan-siang": "Makan Siang",
  "makan-malam": "Makan Malam",
  camilan: "Camilan",
};

const BALANCE_LABELS: Record<MealBalanceTag, string> = {
  seimbang: "Gizi Seimbang",
  "tinggi-protein": "Tinggi Protein",
  ringan: "Ringan / Segar",
  "kurang-sayur": "Perlu Tambah Serat",
};

// ============================================================================
// 4. PERSONAL NUTRITION LOG PANE
// ============================================================================
interface NutritionLogPaneProps {
  logs: NutritionLogEntry[];
  dataMode: WellbeingDataMode;
  onUpsert: (item: NutritionLogEntry) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const NutritionLogPane: React.FC<NutritionLogPaneProps> = ({
  logs,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState<MealSlot>("makan-siang");
  const [mealSummary, setMealSummary] = useState("");
  const [balanceTag, setBalanceTag] = useState<MealBalanceTag>("seimbang");
  const [caloriesStr, setCaloriesStr] = useState("");
  const [waterStr, setWaterStr] = useState("2");
  const [notes, setNotes] = useState("");

  const stats = useMemo(() => {
    const totalWater = logs.reduce((s, l) => s + l.waterGlasses, 0);
    const balancedCount = logs.filter(
      (l) => l.balanceTag === "seimbang" || l.balanceTag === "tinggi-protein"
    ).length;
    const totalCalories = logs.reduce((s, l) => s + l.caloriesEst, 0);
    return { totalWater, balancedCount, totalCalories };
  }, [logs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealSummary.trim()) return;
    onUpsert({
      id: createWellbeingId("nut"),
      date,
      slot,
      mealSummary: mealSummary.trim(),
      balanceTag,
      caloriesEst: Number(caloriesStr) || 0,
      waterGlasses: Number(waterStr) || 0,
      notes: notes.trim(),
    });
    setMealSummary("");
    setCaloriesStr("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Catatan Asupan Tersimpan
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {logs.length} makan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Porsi Seimbang / Tinggi Protein
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {logs.length === 0 ? "—" : `${stats.balancedCount} / ${logs.length}`}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Hidrasi Tercatat
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {logs.length === 0 ? "—" : `${stats.totalWater} gelas`}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Log makanan harian sederhana untuk menjaga keseimbangan nutrisi, protein, dan kecukupan minum.
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Asupan"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tanggal</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Waktu Makan</span>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as MealSlot)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {(Object.keys(SLOT_LABELS) as MealSlot[]).map((k) => (
                  <option key={k} value={k}>
                    {SLOT_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Kualitas Porsi</span>
              <select
                value={balanceTag}
                onChange={(e) => setBalanceTag(e.target.value as MealBalanceTag)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {(Object.keys(BALANCE_LABELS) as MealBalanceTag[]).map((k) => (
                  <option key={k} value={k}>
                    {BALANCE_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Ringkasan Menu</span>
              <input
                type="text"
                value={mealSummary}
                onChange={(e) => setMealSummary(e.target.value)}
                placeholder="Contoh: Nasi merah, ikan panggang, sayur bayam, tempe"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Kalori (ops.)</span>
                <input
                  type="number"
                  min={0}
                  value={caloriesStr}
                  onChange={(e) => setCaloriesStr(e.target.value)}
                  placeholder="kkal"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-neutral-600 dark:text-neutral-400">Air (gelas)</span>
                <input
                  type="number"
                  min={0}
                  value={waterStr}
                  onChange={(e) => setWaterStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
                />
              </label>
            </div>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="text-neutral-600 dark:text-neutral-400">Catatan Energi / Pencernaan</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bagaimana rasa kenyang dan fokus setelah makan?"
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              Simpan Asupan
            </button>
          </div>
        </form>
      )}

      {logs.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan nutrisi harian
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Catat menu makan utama dan jumlah gelas air agar pola makan serta energi harian lebih terpantau.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Makanan Pertama</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 divide-y divide-neutral-200 dark:divide-neutral-800">
          {logs.map((item) => (
            <div
              key={item.id}
              className="p-4 flex items-start justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>{formatWellbeingDate(item.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {SLOT_LABELS[item.slot]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {BALANCE_LABELS[item.balanceTag]}
                  </span>
                  {item.caloriesEst > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.caloriesEst} kkal</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{item.waterGlasses} gelas air</span>
                </div>
                <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  {item.mealSummary}
                </div>
                {item.notes && (
                  <p className="text-neutral-500 dark:text-neutral-400">
                    {item.notes}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label="Hapus catatan nutrisi"
                className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. SELF-CARE ROUTINE GUIDE (PUBLIC GUIDE + INTERACTIVE CHECKLIST)
// ============================================================================
interface SelfCareGuidePaneProps {
  completedIds: string[];
  onToggleId: (id: string) => void;
  onResetChecklist: () => void;
}

export const SelfCareGuidePane: React.FC<SelfCareGuidePaneProps> = ({
  completedIds,
  onToggleId,
  onResetChecklist,
}) => {
  const [windowFilter, setWindowFilter] = useState<SelfCareGuideItem["window"] | "all">("all");

  const filtered = useMemo(
    () =>
      windowFilter === "all"
        ? SELF_CARE_GUIDE_CATALOG
        : SELF_CARE_GUIDE_CATALOG.filter((g) => g.window === windowFilter),
    [windowFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
          {(["all", "Pagi", "Siang", "Malam", "Mingguan"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowFilter(w)}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                windowFilter === w
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              {w === "all" ? "Semua Waktu" : w}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400 tabular-nums">
            Selesai hari ini: {completedIds.length} / {SELF_CARE_GUIDE_CATALOG.length}
          </span>
          {completedIds.length > 0 && (
            <button
              type="button"
              onClick={onResetChecklist}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Ceklis</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const checked = completedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleId(item.id)}
              className={cn(
                "p-4 rounded-xl border text-left transition-colors flex items-start gap-3 cursor-pointer",
                checked
                  ? "border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/15"
                  : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:bg-neutral-50/60 dark:hover:bg-neutral-900/60"
              )}
            >
              <span className="mt-0.5 shrink-0">
                {checked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="w-4 h-4 text-neutral-300 dark:text-neutral-700" />
                )}
              </span>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {item.window}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.focusArea}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.durationLabel}</span>
                </div>
                <div
                  className={cn(
                    "text-sm font-semibold",
                    checked
                      ? "line-through text-neutral-500 dark:text-neutral-400"
                      : "text-neutral-900 dark:text-neutral-100"
                  )}
                >
                  {item.title}
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
