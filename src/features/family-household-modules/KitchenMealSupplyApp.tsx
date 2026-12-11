import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Minus,
  Plus,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type KitchenMealSupplyTab =
  | "weekly-meal-planner"
  | "food-stock-tracker";

interface MealPlanEntry {
  id: string;
  date: string;
  mealSlot: "Sarapan" | "Makan Siang" | "Camilan" | "Makan Malam";
  timeLabel: string;
  dishTitle: string;
  servings: number;
  keyIngredients: string;
  cooked: boolean;
}

interface FoodStockItem {
  id: string;
  name: string;
  storageZone: "Pantry Kering" | "Kulkas (Chiller)" | "Freezer" | "Bumbu & Saus";
  quantity: number;
  unit: string;
  minThreshold: number;
  expiryDate: string;
  notes: string;
}

interface KitchenMealSupplyState {
  mealPlans: MealPlanEntry[];
  foodStock: FoodStockItem[];

  addMealPlan: (item: MealPlanEntry) => void;
  toggleMealCooked: (id: string) => void;
  deleteMealPlan: (id: string) => void;

  upsertFoodStock: (item: FoodStockItem) => void;
  adjustStockQty: (id: string, delta: number) => void;
  deleteFoodStock: (id: string) => void;
}

const useKitchenMealSupplyStore = create<KitchenMealSupplyState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      mealPlans: [],
      foodStock: [],

      addMealPlan: (item) =>
        set((s) => ({ mealPlans: [item, ...s.mealPlans] })),
      toggleMealCooked: (id) =>
        set((s) => ({
          mealPlans: s.mealPlans.map((m) =>
            m.id === id ? { ...m, cooked: !m.cooked } : m
          ),
        })),
      deleteMealPlan: (id) =>
        set((s) => ({
          mealPlans: s.mealPlans.filter((m) => m.id !== id),
        })),

      upsertFoodStock: (item) =>
        set((s) => ({
          foodStock: s.foodStock.some((f) => f.id === item.id)
            ? s.foodStock.map((f) => (f.id === item.id ? item : f))
            : [item, ...s.foodStock],
        })),
      adjustStockQty: (id, delta) =>
        set((s) => ({
          foodStock: s.foodStock.map((f) =>
            f.id === id
              ? { ...f, quantity: Math.max(0, Number((f.quantity + delta).toFixed(2))) }
              : f
          ),
        })),
      deleteFoodStock: (id) =>
        set((s) => ({
          foodStock: s.foodStock.filter((f) => f.id !== id),
        })),
    }),
    {
      name: "kitchen_meal_supply_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

// Public balanced meal catalog (applied ONLY when user clicks "Terapkan ke Tanggal Ini")
const MEAL_PLAN_TEMPLATES: Array<{
  id: string;
  label: string;
  desc: string;
  meals: Array<{
    mealSlot: MealPlanEntry["mealSlot"];
    timeLabel: string;
    dishTitle: string;
    keyIngredients: string;
  }>;
}> = [
  {
    id: "nusantara-seimbang",
    label: "Pola Harian Nusantara Seimbang",
    desc: "3 waktu makan utama + camilan buah dengan bahan dapur standar.",
    meals: [
      {
        mealSlot: "Sarapan",
        timeLabel: "07:00",
        dishTitle: "Nasi Uduk / Telur Dadar & Lalapan",
        keyIngredients: "Beras, telur, timun, tomat",
      },
      {
        mealSlot: "Makan Siang",
        timeLabel: "12:00",
        dishTitle: "Sayur Sop Ayam, Tempe Goreng & Sambal",
        keyIngredients: "Ayam, wortel, kentang, tempe",
      },
      {
        mealSlot: "Camilan",
        timeLabel: "16:00",
        dishTitle: "Buah Potong Musiman & Teh Hangat",
        keyIngredients: "Pepaya / pisang / apel",
      },
      {
        mealSlot: "Makan Malam",
        timeLabel: "19:00",
        dishTitle: "Ikan Panggang & Tumis Kangkung",
        keyIngredients: "Ikan kembung, kangkung, bawang putih",
      },
    ],
  },
  {
    id: "praktis-hari-kerja",
    label: "Menu Praktis Hari Kerja (30 Menit)",
    desc: "Fokus persiapan cepat untuk hari kerja sibuk.",
    meals: [
      {
        mealSlot: "Sarapan",
        timeLabel: "07:00",
        dishTitle: "Oatmeal / Roti Gandum Telur Rebus",
        keyIngredients: "Oat / roti gandum, telur, susu",
      },
      {
        mealSlot: "Makan Siang",
        timeLabel: "12:00",
        dishTitle: "Tumis Brokoli Daging Sapi & Nasi Hangat",
        keyIngredients: "Brokoli, daging iris, saus tiram",
      },
      {
        mealSlot: "Makan Malam",
        timeLabel: "19:00",
        dishTitle: "Sup Tahu Telur & Sayur Bening",
        keyIngredients: "Tahu putih, bayam, jagung manis",
      },
    ],
  },
];

const TAB_META: Record<
  KitchenMealSupplyTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "weekly-meal-planner": {
    title: "Weekly Meal Planner",
    subtitle:
      "Jadwalkan menu sarapan, makan siang, camilan, dan makan malam keluarga agar kebutuhan bahan dapur terencana rapi.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "food-stock-tracker": {
    title: "Food Stock Tracker",
    subtitle:
      "Pantau ketersediaan bahan pangan di pantry, kulkas, dan freezer lengkap dengan kontrol cepat stok dan tanggal kedaluwarsa.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysUntil(iso: string): number | null {
  if (!iso) return null;
  const target = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date(`${todayIso()}T00:00:00`);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function slotDefaultTime(slot: MealPlanEntry["mealSlot"]): string {
  if (slot === "Sarapan") return "07:00";
  if (slot === "Makan Siang") return "12:00";
  if (slot === "Camilan") return "16:00";
  return "19:00";
}

function hourToSlot(hour: number): MealPlanEntry["mealSlot"] {
  if (hour < 10) return "Sarapan";
  if (hour < 15) return "Makan Siang";
  if (hour < 18) return "Camilan";
  return "Makan Malam";
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface KitchenMealSupplyAppProps {
  activeTab: KitchenMealSupplyTab;
  onChangeTab: (tab: KitchenMealSupplyTab) => void;
  onBackToHub: () => void;
}

export function KitchenMealSupplyApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: KitchenMealSupplyAppProps) {
  const store = useKitchenMealSupplyStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T05 Weekly Meal Planner state
  const [mealDate, setMealDate] = useState(todayIso());
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [mealSlot, setMealSlot] = useState<MealPlanEntry["mealSlot"]>("Sarapan");
  const [mealTime, setMealTime] = useState("07:00");
  const [dishTitle, setDishTitle] = useState("");
  const [servings, setServings] = useState(4);
  const [keyIngredients, setKeyIngredients] = useState("");

  // T03 Food Stock Tracker state
  const [stockSearch, setStockSearch] = useState("");
  const [stockZoneFilter, setStockZoneFilter] = useState("ALL");
  const [stockAlertFilter, setStockAlertFilter] = useState<
    "ALL" | "LOW" | "EXPIRING"
  >("ALL");
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [isCreatingStock, setIsCreatingStock] = useState(false);

  const [itemName, setItemName] = useState("");
  const [itemZone, setItemZone] =
    useState<FoodStockItem["storageZone"]>("Pantry Kering");
  const [itemQty, setItemQty] = useState("1");
  const [itemUnit, setItemUnit] = useState("kg");
  const [itemMin, setItemMin] = useState("1");
  const [itemExpiry, setItemExpiry] = useState("");
  const [itemNotes, setItemNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "weekly-meal-planner",
        label: `Weekly Meal Planner (${store.mealPlans.length})`,
        active: activeTab === "weekly-meal-planner",
        onSelect: () => onChangeTab("weekly-meal-planner"),
      },
      {
        id: "food-stock-tracker",
        label: `Food Stock Tracker (${store.foodStock.length})`,
        active: activeTab === "food-stock-tracker",
        onSelect: () => onChangeTab("food-stock-tracker"),
      },
    ],
    [activeTab, store.mealPlans.length, store.foodStock.length, onChangeTab]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "weekly-meal-planner",
        label: "Weekly Meal Planner",
        count: store.mealPlans.length,
      },
      {
        id: "food-stock-tracker",
        label: "Food Stock Tracker",
        count: store.foodStock.length,
      },
    ],
    [store.mealPlans.length, store.foodStock.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mealPlans: store.mealPlans,
      foodStock: store.foodStock,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kitchen-meal-supply-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedMeal =
    store.mealPlans.find((m) => m.id === selectedMealId) ?? null;

  const filteredStock = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return store.foodStock
      .filter((f) => {
        if (stockZoneFilter !== "ALL" && f.storageZone !== stockZoneFilter)
          return false;
        if (stockAlertFilter === "LOW" && f.quantity > f.minThreshold)
          return false;
        if (stockAlertFilter === "EXPIRING") {
          const rem = daysUntil(f.expiryDate);
          if (rem === null || rem > 7) return false;
        }
        if (!q) return true;
        return (
          f.name.toLowerCase().includes(q) ||
          f.storageZone.toLowerCase().includes(q) ||
          f.notes.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          (daysUntil(a.expiryDate) ?? 99999) - (daysUntil(b.expiryDate) ?? 99999)
      );
  }, [store.foodStock, stockSearch, stockZoneFilter, stockAlertFilter]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as KitchenMealSupplyTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Household Planning and Family Records"
            aria-label="Kembali ke Household Planning and Family Records"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Rencana Menu & Stok Dapur"
            aria-label="Ekspor JSON Rencana Menu & Stok Dapur"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Household Planning & Family Records"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 flex items-center justify-between text-xs text-foreground">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: WEEKLY MEAL PLANNER (T05 Calendar & Scheduling)            */}
      {/* ================================================================= */}
      {activeTab === "weekly-meal-planner" && (
        <T05CalendarGrid
          selectedDate={mealDate}
          onChangeDate={setMealDate}
          events={store.mealPlans.map((m) => ({
            id: m.id,
            date: m.date,
            startHour: parseStartHour(m.timeLabel),
            timeLabel: `${m.mealSlot} (${m.timeLabel})`,
            title: m.dishTitle,
            meta: `${m.servings} porsi`,
            done: m.cooked,
          }))}
          selectedEventId={selectedMealId}
          onSelectEvent={setSelectedMealId}
          onSlotClick={(hour) => {
            const slot = hourToSlot(hour);
            setMealSlot(slot);
            setMealTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedMealId(null);
          }}
          rightPanel={
            <>
              {selectedMeal && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedMeal.date} · {selectedMeal.mealSlot} (
                        {selectedMeal.timeLabel})
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedMeal.dishTitle}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteMealPlan(selectedMeal.id);
                        setSelectedMealId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus jadwal menu"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="text-xs space-y-1.5 border-t border-border/60 pt-3">
                    <p className="text-muted-foreground">
                      Porsi:{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {selectedMeal.servings} orang
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Bahan Utama:{" "}
                      <span className="text-foreground">
                        {selectedMeal.keyIngredients || "—"}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleMealCooked(selectedMeal.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5" />
                    {selectedMeal.cooked
                      ? "Tandai Belum Dimasak"
                      : "Tandai Sudah Dimasak"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dishTitle.trim()) return;
                  const item: MealPlanEntry = {
                    id: uid("meal"),
                    date: mealDate,
                    mealSlot,
                    timeLabel: mealTime,
                    dishTitle: dishTitle.trim(),
                    servings: Math.max(1, Number(servings) || 1),
                    keyIngredients: keyIngredients.trim(),
                    cooked: false,
                  };
                  store.addMealPlan(item);
                  setSelectedMealId(item.id);
                  setDishTitle("");
                  setKeyIngredients("");
                  setNotice("Menu harian berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Menu ({mealDate})
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Waktu Makan
                    </label>
                    <select
                      value={mealSlot}
                      onChange={(e) => {
                        const s = e.target.value as MealPlanEntry["mealSlot"];
                        setMealSlot(s);
                        setMealTime(slotDefaultTime(s));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Sarapan">Sarapan</option>
                      <option value="Makan Siang">Makan Siang</option>
                      <option value="Camilan">Camilan</option>
                      <option value="Makan Malam">Makan Malam</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam &amp; Porsi
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="time"
                        value={mealTime}
                        onChange={(e) => setMealTime(e.target.value)}
                        className="px-2 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        min={1}
                        value={servings}
                        onChange={(e) => setServings(Number(e.target.value))}
                        className="px-2 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                        aria-label="Jumlah porsi"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Hidangan
                  </label>
                  <input
                    type="text"
                    value={dishTitle}
                    onChange={(e) => setDishTitle(e.target.value)}
                    placeholder="Contoh: Soto Ayam Lamongan & Perkedel"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Bahan Utama (untuk cek stok pantry)
                  </label>
                  <input
                    type="text"
                    value={keyIngredients}
                    onChange={(e) => setKeyIngredients(e.target.value)}
                    placeholder="Contoh: Ayam, kol, bihun, telur, kunyit"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Tambahkan ke Jadwal Menu
                </button>
              </form>

              {/* Public Meal Plan Templates Catalog */}
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Utensils className="size-4 text-muted-foreground" />
                  <h3 className="text-xs font-semibold text-foreground">
                    Katalog Template Menu Harian
                  </h3>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Opsional: terapkan kerangka menu ke tanggal{" "}
                  <span className="tabular-nums font-medium">{mealDate}</span>.
                </p>
                <div className="space-y-2">
                  {MEAL_PLAN_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-xl border border-border/70 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {tpl.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {tpl.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          for (const m of tpl.meals) {
                            store.addMealPlan({
                              id: uid("meal"),
                              date: mealDate,
                              mealSlot: m.mealSlot,
                              timeLabel: m.timeLabel,
                              dishTitle: m.dishTitle,
                              servings: 4,
                              keyIngredients: m.keyIngredients,
                              cooked: false,
                            });
                          }
                          setNotice(
                            `Template "${tpl.label}" diterapkan untuk ${mealDate}.`
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted shrink-0 cursor-pointer"
                      >
                        Terapkan
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 2: FOOD STOCK TRACKER (T03 Collection & Master-Detail)        */}
      {/* ================================================================= */}
      {activeTab === "food-stock-tracker" && (
        <T03MasterDetailShell
          items={filteredStock}
          selectedId={selectedStockId}
          onSelect={(id) => {
            setIsCreatingStock(false);
            setSelectedStockId(id);
          }}
          searchQuery={stockSearch}
          onSearchChange={setStockSearch}
          searchPlaceholder="Cari bahan makanan, zona penyimpanan, atau catatan..."
          filterSlot={
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={stockZoneFilter}
                onChange={(e) => setStockZoneFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
              >
                <option value="ALL">Semua Zona</option>
                <option value="Pantry Kering">Pantry Kering</option>
                <option value="Kulkas (Chiller)">Kulkas (Chiller)</option>
                <option value="Freezer">Freezer</option>
                <option value="Bumbu & Saus">Bumbu &amp; Saus</option>
              </select>
              <select
                value={stockAlertFilter}
                onChange={(e) =>
                  setStockAlertFilter(
                    e.target.value as "ALL" | "LOW" | "EXPIRING"
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
              >
                <option value="ALL">Semua Status</option>
                <option value="LOW">Stok Menipis</option>
                <option value="EXPIRING">Kedaluwarsa ≤ 7 Hari</option>
              </select>
            </div>
          }
          onNewClick={() => {
            setIsCreatingStock(true);
            setSelectedStockId(null);
          }}
          newLabel="Tambah Stok Bahan"
          emptyTitle="Belum ada stok bahan makanan tercatat"
          emptyDesc="Catat persediaan beras, telur, sayuran, daging beku, dan bumbu dapur agar Anda tahu kapan harus mengisi ulang sebelum kedaluwarsa."
          renderRow={(f) => {
            const isLow = f.quantity <= f.minThreshold;
            const rem = daysUntil(f.expiryDate);
            return (
              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {f.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                    {f.storageZone}
                    {f.expiryDate ? ` · Exp ${f.expiryDate}` : ""}
                    {rem !== null && rem <= 7
                      ? rem < 0
                        ? " · Kedaluwarsa"
                        : ` · Sisa ${rem}h`
                      : ""}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p
                    className={`text-sm font-bold ${
                      isLow
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-foreground"
                    }`}
                  >
                    {f.quantity} {f.unit}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Min {f.minThreshold} {f.unit}
                  </p>
                </div>
              </div>
            );
          }}
          renderInspector={(f) => {
            const rem = daysUntil(f.expiryDate);
            const isLow = f.quantity <= f.minThreshold;
            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {f.storageZone}
                  </p>
                  <h3 className="text-lg font-bold text-foreground mt-0.5">
                    {f.name}
                  </h3>
                </div>

                {/* Quick +/- Quantity Stepper */}
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Jumlah Tersedia
                    </p>
                    <p className="text-xl font-bold text-foreground tabular-nums">
                      {f.quantity} {f.unit}
                    </p>
                    {isLow && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        Di bawah batas minimum ({f.minThreshold} {f.unit})
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => store.adjustStockQty(f.id, -1)}
                      className="size-9 rounded-xl border border-border bg-card flex items-center justify-center hover:bg-muted cursor-pointer"
                      aria-label="Kurangi stok"
                    >
                      <Minus className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => store.adjustStockQty(f.id, 1)}
                      className="size-9 rounded-xl border border-border bg-card flex items-center justify-center hover:bg-muted cursor-pointer"
                      aria-label="Tambah stok"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                  <div>
                    <p className="text-muted-foreground">Batas Minimum</p>
                    <p className="font-semibold text-foreground tabular-nums mt-0.5">
                      {f.minThreshold} {f.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tanggal Kedaluwarsa</p>
                    <p
                      className={`font-semibold tabular-nums mt-0.5 ${
                        rem !== null && rem <= 7
                          ? "text-destructive"
                          : "text-foreground"
                      }`}
                    >
                      {f.expiryDate || "Tidak ditetapkan"}
                      {rem !== null &&
                        ` (${rem < 0 ? "lewat" : `sisa ${rem}h`})`}
                    </p>
                  </div>
                  {f.notes && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Catatan</p>
                      <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                        {f.notes}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    store.deleteFoodStock(f.id);
                    setSelectedStockId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus Item Stok
                </button>
              </div>
            );
          }}
          isCreating={isCreatingStock}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!itemName.trim()) return;
                const item: FoodStockItem = {
                  id: uid("stock"),
                  name: itemName.trim(),
                  storageZone: itemZone,
                  quantity: Math.max(0, Number(itemQty) || 0),
                  unit: itemUnit.trim() || "pcs",
                  minThreshold: Math.max(0, Number(itemMin) || 0),
                  expiryDate: itemExpiry,
                  notes: itemNotes.trim(),
                };
                store.upsertFoodStock(item);
                setItemName("");
                setItemQty("1");
                setItemExpiry("");
                setItemNotes("");
                setIsCreatingStock(false);
                setSelectedStockId(item.id);
                setNotice("Stok bahan makanan berhasil dicatat.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Bahan Makanan ke Stok
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Bahan
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Contoh: Telur Ayam Negeri / Beras Pandan Wangi"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Zona Penyimpanan
                  </label>
                  <select
                    value={itemZone}
                    onChange={(e) =>
                      setItemZone(e.target.value as FoodStockItem["storageZone"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Pantry Kering">Pantry Kering</option>
                    <option value="Kulkas (Chiller)">Kulkas (Chiller)</option>
                    <option value="Freezer">Freezer</option>
                    <option value="Bumbu & Saus">Bumbu &amp; Saus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Kedaluwarsa
                  </label>
                  <input
                    type="date"
                    value={itemExpiry}
                    onChange={(e) => setItemExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    placeholder="kg / pack / butir"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Batas Min
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={itemMin}
                    onChange={(e) => setItemMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan (opsional)
                </label>
                <input
                  type="text"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Stok
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingStock(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}
    </div>
  );
}

export default KitchenMealSupplyApp;
