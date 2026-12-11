import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Compass,
  Download,
  FilePlus2,
  Plane,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T03MasterDetailShell,
  T05CalendarGrid,
  T26CoursePlayer,
  TemplateHeader,
  parseStartHour,
} from "./TemplatePrimitives";

export type PersonalLifestyleTab =
  | "hobby-log"
  | "hobby-planner"
  | "hobby-guide"
  | "travel-wishlist"
  | "packing-checklist"
  | "experience-journal"
  | "belongings-registry"
  | "wardrobe-capsule"
  | "warranty-reminder";

interface HobbyLogEntry {
  id: string;
  date: string;
  hobby: string;
  durationMin: number;
  note: string;
}

interface HobbyPlanItem {
  id: string;
  hobby: string;
  cadence: string;
  nextSession: string;
  timeSlot?: string;
  goal: string;
  done: boolean;
}

interface TravelWishlistItem {
  id: string;
  destination: string;
  season: string;
  budgetEstimate: number;
  status: "Dream" | "Planning" | "Visited";
  notes: string;
}

interface PackingItem {
  id: string;
  tripName: string;
  category: string;
  item: string;
  packed: boolean;
}

interface ExperienceEntry {
  id: string;
  date: string;
  place: string;
  title: string;
  highlight: string;
}

interface BelongingItem {
  id: string;
  name: string;
  category: string;
  purchaseDate: string;
  warrantyUntil: string;
  valueIdr: number;
  serialOrNote: string;
}

interface WardrobeItem {
  id: string;
  name: string;
  slot: "Atasan" | "Bawahan" | "Luaran" | "Alas Kaki" | "Aksesori";
  color: string;
  season: "Harian" | "Formal" | "Perjalanan";
}

interface PersonalLifestyleState {
  hobbyLogs: HobbyLogEntry[];
  hobbyPlans: HobbyPlanItem[];
  travelWishlist: TravelWishlistItem[];
  packingItems: PackingItem[];
  experiences: ExperienceEntry[];
  belongings: BelongingItem[];
  wardrobe: WardrobeItem[];
  completedHobbyGuideIds: string[];

  addHobbyLog: (item: HobbyLogEntry) => void;
  deleteHobbyLog: (id: string) => void;
  addHobbyPlan: (item: HobbyPlanItem) => void;
  toggleHobbyPlan: (id: string) => void;
  deleteHobbyPlan: (id: string) => void;
  upsertTravel: (item: TravelWishlistItem) => void;
  deleteTravel: (id: string) => void;
  addPackingItem: (item: PackingItem) => void;
  togglePackingItem: (id: string) => void;
  deletePackingItem: (id: string) => void;
  addExperience: (item: ExperienceEntry) => void;
  upsertExperience: (item: ExperienceEntry) => void;
  deleteExperience: (id: string) => void;
  addBelonging: (item: BelongingItem) => void;
  deleteBelonging: (id: string) => void;
  addWardrobe: (item: WardrobeItem) => void;
  deleteWardrobe: (id: string) => void;
  toggleHobbyGuideId: (id: string) => void;
}

const usePersonalLifestyleStore = create<PersonalLifestyleState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      hobbyLogs: [],
      hobbyPlans: [],
      travelWishlist: [],
      packingItems: [],
      experiences: [],
      belongings: [],
      wardrobe: [],
      completedHobbyGuideIds: [],

      addHobbyLog: (item) =>
        set((s) => ({ hobbyLogs: [item, ...s.hobbyLogs] })),
      deleteHobbyLog: (id) =>
        set((s) => ({ hobbyLogs: s.hobbyLogs.filter((x) => x.id !== id) })),
      addHobbyPlan: (item) =>
        set((s) => ({ hobbyPlans: [item, ...s.hobbyPlans] })),
      toggleHobbyPlan: (id) =>
        set((s) => ({
          hobbyPlans: s.hobbyPlans.map((p) =>
            p.id === id ? { ...p, done: !p.done } : p
          ),
        })),
      deleteHobbyPlan: (id) =>
        set((s) => ({ hobbyPlans: s.hobbyPlans.filter((x) => x.id !== id) })),
      upsertTravel: (item) =>
        set((s) => ({
          travelWishlist: s.travelWishlist.some((x) => x.id === item.id)
            ? s.travelWishlist.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.travelWishlist],
        })),
      deleteTravel: (id) =>
        set((s) => ({
          travelWishlist: s.travelWishlist.filter((x) => x.id !== id),
        })),
      addPackingItem: (item) =>
        set((s) => ({ packingItems: [item, ...s.packingItems] })),
      togglePackingItem: (id) =>
        set((s) => ({
          packingItems: s.packingItems.map((p) =>
            p.id === id ? { ...p, packed: !p.packed } : p
          ),
        })),
      deletePackingItem: (id) =>
        set((s) => ({
          packingItems: s.packingItems.filter((x) => x.id !== id),
        })),
      addExperience: (item) =>
        set((s) => ({ experiences: [item, ...s.experiences] })),
      upsertExperience: (item) =>
        set((s) => ({
          experiences: s.experiences.some((x) => x.id === item.id)
            ? s.experiences.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.experiences],
        })),
      deleteExperience: (id) =>
        set((s) => ({
          experiences: s.experiences.filter((x) => x.id !== id),
        })),
      addBelonging: (item) =>
        set((s) => ({ belongings: [item, ...s.belongings] })),
      deleteBelonging: (id) =>
        set((s) => ({ belongings: s.belongings.filter((x) => x.id !== id) })),
      addWardrobe: (item) => set((s) => ({ wardrobe: [item, ...s.wardrobe] })),
      deleteWardrobe: (id) =>
        set((s) => ({ wardrobe: s.wardrobe.filter((x) => x.id !== id) })),
      toggleHobbyGuideId: (id) =>
        set((s) => {
          const cur = s.completedHobbyGuideIds ?? [];
          return {
            completedHobbyGuideIds: cur.includes(id)
              ? cur.filter((x) => x !== id)
              : [...cur, id],
          };
        }),
    }),
    {
      name: "personal_lifestyle_assets_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const HOBBY_GEAR_GUIDES = [
  {
    id: "hg-photo",
    category: "Fotografi & Visual",
    title: "Mulai dari Satu Lensa Serbaguna",
    summary:
      "Fokus kuasai komposisi, cahaya alami, dan satu focal length (35mm/50mm) sebelum membeli aksesori tambahan.",
    takeaway: "Keterbatasan satu lensa justru melatih mata visual lebih cepat",
    steps: [
      "Gunakan satu lensa prime atau kit selama 30 hari pertama.",
      "Catat 10 sesi memotret di Hobby Activity Log sebelum mempertimbangkan upgrade.",
    ],
  },
  {
    id: "hg-outdoor",
    category: "Lari & Alam Terbuka",
    title: "Prioritaskan Sepatu & Hidrasi",
    summary:
      "Pilih alas kaki sesuai bentuk telapak kaki dan botol minum ringan; perlengkapan lain menyusul setelah konsisten 4 minggu.",
    takeaway: "Kenyamanan sendi dan hidrasi lebih menentukan daripada jam tangan mahal",
    steps: [
      "Uji sepatu dengan berjalan/jogging ringan minimal 15 menit.",
      "Baru tambah aksesori pendukung setelah rutin 12 sesi dalam sebulan.",
    ],
  },
  {
    id: "hg-craft",
    category: "Kriya, Musik & Menulis",
    title: "Aturan 30 Hari Sebelum Upgrade Gear",
    summary:
      "Catat di Hobby Activity Log minimal 10 sesi terlebih dahulu sebelum berinvestasi pada peralatan kelas lanjutan.",
    takeaway: "Beli peralatan baru sebagai hadiah konsistensi, bukan pemicu awal",
    steps: [
      "Tulis daftar gear incaran dan tunggu 30 hari.",
      "Evaluasi apakah keterbatasan saat ini berasal dari alat atau jam latihan.",
    ],
  },
  {
    id: "hg-coffee",
    category: "Kuliner & Seduh Manual",
    title: "Timbangan Digital Lebih Penting dari Alat Mahal",
    summary:
      "Konsistensi rasio bahan dan suhu jauh lebih menentukan kualitas hasil dibanding mengganti perangkat secara berulang.",
    takeaway: "Variabel terukur (gram & detik) menghasilkan seduhan yang selalu konsisten",
    steps: [
      "Catat rasio dasar (mis. 1:15) dan waktu ekstraksi setiap sesi.",
      "Ubah satu variabel saja setiap kali mencoba resep baru.",
    ],
  },
];

const PACKING_TEMPLATES = [
  {
    id: "pk-city",
    name: "City Weekend (3 Hari)",
    items: [
      { category: "Dokumen", item: "KTP / Paspor & Kartu Pembayaran" },
      { category: "Elektronik", item: "Charger ponsel, kabel & power bank" },
      { category: "Pakaian", item: "3 set pakaian nyaman & 1 jaket ringan" },
      { category: "Perawatan", item: "Obat pribadi, sikat gigi & tabir surya" },
    ],
  },
  {
    id: "pk-workation",
    name: "Solo Workation",
    items: [
      { category: "Kerja", item: "Laptop, charger, adaptor universal & earphone" },
      { category: "Dokumen", item: "Salinan identitas & asuransi perjalanan" },
      { category: "Pakaian", item: "Pakaian santai + 1 set semi-formal" },
      { category: "Kesehatan", item: "Botol minum lipat & kotak P3K ringkas" },
    ],
  },
];

const BELONGING_CATEGORIES = [
  "Elektronik & Gadget",
  "Peralatan Hobi",
  "Aksesori & Jam",
  "Koleksi",
  "Lainnya",
];

const WARDROBE_SLOTS: WardrobeItem["slot"][] = [
  "Atasan",
  "Bawahan",
  "Luaran",
  "Alas Kaki",
  "Aksesori",
];

const TAB_META: Record<
  PersonalLifestyleTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "hobby-log": {
    title: "Hobby Activity Log",
    subtitle:
      "Koleksi sesi hobi dengan pencarian, daftar riwayat di kiri, dan inspector rincian di kanan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "hobby-planner": {
    title: "Hobby Interest Planner",
    subtitle:
      "Jadwalkan eksplorasi hobi pada grid kalender harian/agenda agar waktu luang terjaga.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "hobby-guide": {
    title: "Hobby Gear Guide",
    subtitle:
      "Panduan terstruktur memilih perlengkapan hobi secara bijak lengkap dengan pelacakan progres bacaan.",
    templateCode: "T26 Learning & Course Player",
  },
  "travel-wishlist": {
    title: "Travel Wishlist",
    subtitle:
      "Daftar destinasi dan pengalaman impian dengan filter status (Dream/Planning/Visited) dan inspector detail.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "packing-checklist": {
    title: "Solo Packing Checklist",
    subtitle:
      "Form input & katalog template di kiri dengan pratinjau kesiapan packing dan daftar centang real-time di kanan.",
    templateCode: "T07 Structured Form & Preview",
  },
  "experience-journal": {
    title: "Experience Journal Workflow",
    subtitle:
      "Editor jurnal pengalaman pribadi lengkap dengan metadata lokasi/tanggal dan outline kronologis di samping.",
    templateCode: "T02 Document & Content Editor",
  },
  "belongings-registry": {
    title: "Personal Belongings Registry",
    subtitle:
      "Inventarisasi barang kepemilikan pribadi dengan filter kategori, pencarian, dan inspector nilai/garansi.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "wardrobe-capsule": {
    title: "Wardrobe Capsule Planner",
    subtitle:
      "Kurasi lemari kapsul minimalis per slot pakaian dengan filter jenis dan inspector detail.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "warranty-reminder": {
    title: "Warranty Service Reminder",
    subtitle:
      "Pantauan masa berlaku garansi yang dihitung otomatis dari Personal Belongings Registry dengan inspector rincian.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatIDR(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

interface PersonalLifestyleAppProps {
  activeTab: PersonalLifestyleTab;
  onChangeTab: (tab: PersonalLifestyleTab) => void;
  onBackToHub: () => void;
}

export function PersonalLifestyleApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PersonalLifestyleAppProps) {
  const store = usePersonalLifestyleStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T03 Hobby Log state
  const [hlSearch, setHlSearch] = useState("");
  const [selectedHlId, setSelectedHlId] = useState<string | null>(null);
  const [isCreatingHl, setIsCreatingHl] = useState(false);
  const [hlDate, setHlDate] = useState(todayIso());
  const [hlHobby, setHlHobby] = useState("");
  const [hlMin, setHlMin] = useState(45);
  const [hlNote, setHlNote] = useState("");

  // T05 Hobby Planner state
  const [plannerDate, setPlannerDate] = useState(todayIso());
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [hpHobby, setHpHobby] = useState("");
  const [hpCadence, setHpCadence] = useState("Akhir pekan");
  const [hpTime, setHpTime] = useState("09:00");
  const [hpGoal, setHpGoal] = useState("");

  // T03 Travel Wishlist state
  const [twSearch, setTwSearch] = useState("");
  const [twFilterStatus, setTwFilterStatus] = useState("ALL");
  const [selectedTwId, setSelectedTwId] = useState<string | null>(null);
  const [isCreatingTw, setIsCreatingTw] = useState(false);
  const [twDest, setTwDest] = useState("");
  const [twSeason, setTwSeason] = useState("");
  const [twBudget, setTwBudget] = useState("");
  const [twNotes, setTwNotes] = useState("");

  // T07 Packing state
  const [pkTrip, setPkTrip] = useState("Perjalanan Berikutnya");
  const [pkCat, setPkCat] = useState("Pakaian");
  const [pkItem, setPkItem] = useState("");

  // T02 Experience Journal state
  const [editingExId, setEditingExId] = useState<string | null>(null);
  const [exDate, setExDate] = useState(todayIso());
  const [exPlace, setExPlace] = useState("");
  const [exTitle, setExTitle] = useState("");
  const [exHighlight, setExHighlight] = useState("");

  // T03 Belongings state
  const [blSearch, setBlSearch] = useState("");
  const [blFilterCat, setBlFilterCat] = useState("ALL");
  const [selectedBlId, setSelectedBlId] = useState<string | null>(null);
  const [isCreatingBl, setIsCreatingBl] = useState(false);
  const [blName, setBlName] = useState("");
  const [blCat, setBlCat] = useState(BELONGING_CATEGORIES[0]);
  const [blBuy, setBlBuy] = useState(todayIso());
  const [blWarranty, setBlWarranty] = useState("");
  const [blValue, setBlValue] = useState("");
  const [blNote, setBlNote] = useState("");

  // T03 Wardrobe state
  const [wdSearch, setWdSearch] = useState("");
  const [wdFilterSlot, setWdFilterSlot] = useState("ALL");
  const [selectedWdId, setSelectedWdId] = useState<string | null>(null);
  const [isCreatingWd, setIsCreatingWd] = useState(false);
  const [wdName, setWdName] = useState("");
  const [wdSlot, setWdSlot] = useState<WardrobeItem["slot"]>("Atasan");
  const [wdColor, setWdColor] = useState("");
  const [wdSeason, setWdSeason] = useState<WardrobeItem["season"]>("Harian");

  // T03 Warranty state
  const [warSearch, setWarSearch] = useState("");
  const [warFilter, setWarFilter] = useState<"ALL" | "SOON" | "EXPIRED">("ALL");
  const [selectedWarId, setSelectedWarId] = useState<string | null>(null);

  const shellSections = useMemo(
    () => [
      {
        id: "hobby-log",
        label: `Hobby Log (${store.hobbyLogs.length})`,
        active: activeTab === "hobby-log",
        onSelect: () => onChangeTab("hobby-log"),
      },
      {
        id: "hobby-planner",
        label: `Hobby Planner (${store.hobbyPlans.length})`,
        active: activeTab === "hobby-planner",
        onSelect: () => onChangeTab("hobby-planner"),
      },
      {
        id: "hobby-guide",
        label: `Gear Guide (${HOBBY_GEAR_GUIDES.length})`,
        active: activeTab === "hobby-guide",
        onSelect: () => onChangeTab("hobby-guide"),
      },
      {
        id: "travel-wishlist",
        label: `Travel Wishlist (${store.travelWishlist.length})`,
        active: activeTab === "travel-wishlist",
        onSelect: () => onChangeTab("travel-wishlist"),
      },
      {
        id: "packing-checklist",
        label: `Packing Checklist (${store.packingItems.length})`,
        active: activeTab === "packing-checklist",
        onSelect: () => onChangeTab("packing-checklist"),
      },
      {
        id: "experience-journal",
        label: `Experience Journal (${store.experiences.length})`,
        active: activeTab === "experience-journal",
        onSelect: () => onChangeTab("experience-journal"),
      },
      {
        id: "belongings-registry",
        label: `Belongings (${store.belongings.length})`,
        active: activeTab === "belongings-registry",
        onSelect: () => onChangeTab("belongings-registry"),
      },
      {
        id: "wardrobe-capsule",
        label: `Wardrobe (${store.wardrobe.length})`,
        active: activeTab === "wardrobe-capsule",
        onSelect: () => onChangeTab("wardrobe-capsule"),
      },
      {
        id: "warranty-reminder",
        label: "Warranty Reminder",
        active: activeTab === "warranty-reminder",
        onSelect: () => onChangeTab("warranty-reminder"),
      },
    ],
    [
      activeTab,
      store.hobbyLogs.length,
      store.hobbyPlans.length,
      store.travelWishlist.length,
      store.packingItems.length,
      store.experiences.length,
      store.belongings.length,
      store.wardrobe.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "hobby-log", label: "Hobby Log", count: store.hobbyLogs.length },
      { id: "hobby-planner", label: "Hobby Plan", count: store.hobbyPlans.length },
      { id: "hobby-guide", label: "Gear Guide" },
      { id: "travel-wishlist", label: "Wishlist", count: store.travelWishlist.length },
      { id: "packing-checklist", label: "Packing", count: store.packingItems.length },
      { id: "experience-journal", label: "Journal", count: store.experiences.length },
      { id: "belongings-registry", label: "Belongings", count: store.belongings.length },
      { id: "wardrobe-capsule", label: "Wardrobe", count: store.wardrobe.length },
      { id: "warranty-reminder", label: "Warranty" },
    ],
    [
      store.hobbyLogs.length,
      store.hobbyPlans.length,
      store.travelWishlist.length,
      store.packingItems.length,
      store.experiences.length,
      store.belongings.length,
      store.wardrobe.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      hobbyLogs: store.hobbyLogs,
      hobbyPlans: store.hobbyPlans,
      travelWishlist: store.travelWishlist,
      packingItems: store.packingItems,
      experiences: store.experiences,
      belongings: store.belongings,
      wardrobe: store.wardrobe,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-lifestyle-assets-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredHobbyLogs = useMemo(() => {
    const q = hlSearch.trim().toLowerCase();
    if (!q) return store.hobbyLogs;
    return store.hobbyLogs.filter(
      (h) =>
        h.hobby.toLowerCase().includes(q) || h.note.toLowerCase().includes(q)
    );
  }, [store.hobbyLogs, hlSearch]);

  const filteredTravel = useMemo(() => {
    const q = twSearch.trim().toLowerCase();
    return store.travelWishlist.filter((t) => {
      if (twFilterStatus !== "ALL" && t.status !== twFilterStatus) return false;
      if (!q) return true;
      return (
        t.destination.toLowerCase().includes(q) ||
        t.season.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [store.travelWishlist, twSearch, twFilterStatus]);

  const filteredBelongings = useMemo(() => {
    const q = blSearch.trim().toLowerCase();
    return store.belongings.filter((b) => {
      if (blFilterCat !== "ALL" && b.category !== blFilterCat) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.serialOrNote.toLowerCase().includes(q)
      );
    });
  }, [store.belongings, blSearch, blFilterCat]);

  const filteredWardrobe = useMemo(() => {
    const q = wdSearch.trim().toLowerCase();
    return store.wardrobe.filter((w) => {
      if (wdFilterSlot !== "ALL" && w.slot !== wdFilterSlot) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.color.toLowerCase().includes(q) ||
        w.season.toLowerCase().includes(q)
      );
    });
  }, [store.wardrobe, wdSearch, wdFilterSlot]);

  const warrantyItems = useMemo(() => {
    const q = warSearch.trim().toLowerCase();
    return store.belongings
      .filter((b) => b.warrantyUntil)
      .map((b) => ({ ...b, daysLeft: daysUntil(b.warrantyUntil) }))
      .filter((b) => {
        if (warFilter === "SOON" && (b.daysLeft === null || b.daysLeft < 0 || b.daysLeft > 60))
          return false;
        if (warFilter === "EXPIRED" && (b.daysLeft === null || b.daysLeft >= 0))
          return false;
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.daysLeft ?? 99999) - (b.daysLeft ?? 99999));
  }, [store.belongings, warSearch, warFilter]);

  const packedCount = store.packingItems.filter((x) => x.packed).length;
  const packingPct =
    store.packingItems.length > 0
      ? Math.round((packedCount / store.packingItems.length) * 100)
      : 0;

  const selectedPlan =
    store.hobbyPlans.find((p) => p.id === selectedPlanId) ?? null;

  const journalWordCount = useMemo(() => {
    const t = exHighlight.trim();
    return t ? t.split(/\s+/).length : 0;
  }, [exHighlight]);

  const resetJournalEditor = () => {
    setEditingExId(null);
    setExDate(todayIso());
    setExPlace("");
    setExTitle("");
    setExHighlight("");
  };

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PersonalLifestyleTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Sync: Living and Lifestyle"
            aria-label="Kembali ke Sync: Living and Lifestyle"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Lifestyle & Assets"
            aria-label="Ekspor JSON Lifestyle & Assets"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Lifestyle, Travel & Assets"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-border bg-muted/40 text-xs text-foreground">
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

      {/* TAB 1: HOBBY ACTIVITY LOG (T03 Collection & Master-Detail) */}
      {activeTab === "hobby-log" && (
        <T03MasterDetailShell
          items={filteredHobbyLogs}
          selectedId={selectedHlId}
          onSelect={(id) => {
            setIsCreatingHl(false);
            setSelectedHlId(id);
          }}
          searchQuery={hlSearch}
          onSearchChange={setHlSearch}
          searchPlaceholder="Cari nama hobi atau catatan sesi..."
          onNewClick={() => {
            setIsCreatingHl(true);
            setSelectedHlId(null);
          }}
          newLabel="Catat Sesi Hobi"
          emptyTitle="Belum ada sesi hobi tercatat"
          emptyDesc="Catat waktu luang berkualitas Anda agar konsistensi minat pribadi terlihat jelas."
          isCreating={isCreatingHl}
          renderRow={(h) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {h.hobby}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {h.date} · {h.durationMin} menit
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                {h.durationMin}m
              </span>
            </div>
          )}
          renderInspector={(h) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{h.hobby}</h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {h.date} · Durasi {h.durationMin} menit
                </p>
              </div>
              {h.note && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3.5 text-xs text-foreground leading-relaxed">
                  {h.note}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteHobbyLog(h.id);
                  setSelectedHlId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Sesi
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!hlHobby.trim()) return;
                const nextId = `hl-${Date.now()}`;
                store.addHobbyLog({
                  id: nextId,
                  date: hlDate || todayIso(),
                  hobby: hlHobby.trim(),
                  durationMin: Math.max(5, Number(hlMin) || 30),
                  note: hlNote.trim(),
                });
                setHlHobby("");
                setHlNote("");
                setIsCreatingHl(false);
                setSelectedHlId(nextId);
                setNotice("Sesi hobi dicatat.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Sesi Hobi
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={hlDate}
                    onChange={(e) => setHlDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Durasi (menit)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={hlMin}
                    onChange={(e) => setHlMin(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Aktivitas / Hobi
                </label>
                <input
                  type="text"
                  value={hlHobby}
                  onChange={(e) => setHlHobby(e.target.value)}
                  placeholder="Contoh: Fotografi jalanan / berkebun / bermain gitar"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={hlNote}
                  onChange={(e) => setHlNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Sesi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingHl(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: HOBBY PLANNER (T05 Calendar & Scheduling) */}
      {activeTab === "hobby-planner" && (
        <T05CalendarGrid
          selectedDate={plannerDate}
          onChangeDate={setPlannerDate}
          events={store.hobbyPlans.map((p) => ({
            id: p.id,
            date: p.nextSession || todayIso(),
            startHour: parseStartHour(p.timeSlot || "09:00"),
            timeLabel: p.timeSlot || "09:00",
            title: p.hobby,
            meta: `${p.cadence}${p.goal ? ` · ${p.goal}` : ""}`,
            done: p.done,
          }))}
          selectedEventId={selectedPlanId}
          onSelectEvent={(id) => setSelectedPlanId(id)}
          onSlotClick={(hour) => {
            setSelectedPlanId(null);
            setHpTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <>
              {selectedPlan && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedPlan.nextSession} ·{" "}
                        {selectedPlan.timeSlot || "09:00"} ·{" "}
                        {selectedPlan.cadence}
                      </p>
                      <h3 className="text-sm font-bold text-foreground mt-0.5">
                        {selectedPlan.hobby}
                      </h3>
                      {selectedPlan.goal && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Fokus: {selectedPlan.goal}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleHobbyPlan(selectedPlan.id)}
                      className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                    >
                      {selectedPlan.done ? "Tandai Belum" : "Tandai Selesai"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteHobbyPlan(selectedPlan.id);
                        setSelectedPlanId(null);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!hpHobby.trim()) return;
                  const nextId = `hp-${Date.now()}`;
                  store.addHobbyPlan({
                    id: nextId,
                    hobby: hpHobby.trim(),
                    cadence: hpCadence.trim() || "Mingguan",
                    nextSession: plannerDate,
                    timeSlot: hpTime,
                    goal: hpGoal.trim(),
                    done: false,
                  });
                  setHpHobby("");
                  setHpGoal("");
                  setSelectedPlanId(nextId);
                  setNotice("Jadwal waktu hobi disimpan ke kalender.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Hobi ({plannerDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Minat / Hobi
                  </label>
                  <input
                    type="text"
                    value={hpHobby}
                    onChange={(e) => setHpHobby(e.target.value)}
                    placeholder="Contoh: Sketsa cat air / lari pagi"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={hpTime}
                      onChange={(e) => setHpTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Ritme
                    </label>
                    <input
                      type="text"
                      value={hpCadence}
                      onChange={(e) => setHpCadence(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Fokus Eksplorasi
                  </label>
                  <input
                    type="text"
                    value={hpGoal}
                    onChange={(e) => setHpGoal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Slot Jadwal
                </button>
              </form>
            </>
          }
        />
      )}

      {/* TAB 3: HOBBY GEAR GUIDE (T26 Learning & Course Player) */}
      {activeTab === "hobby-guide" && (
        <T26CoursePlayer
          lessons={HOBBY_GEAR_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Catat Sesi di Hobby Log",
            onAction: () => {
              setIsCreatingHl(true);
              onChangeTab("hobby-log");
            },
          }))}
          completedIds={store.completedHobbyGuideIds ?? []}
          onToggleComplete={store.toggleHobbyGuideId}
        />
      )}

      {/* TAB 4: TRAVEL WISHLIST (T03 Collection & Master-Detail) */}
      {activeTab === "travel-wishlist" && (
        <T03MasterDetailShell
          items={filteredTravel}
          selectedId={selectedTwId}
          onSelect={(id) => {
            setIsCreatingTw(false);
            setSelectedTwId(id);
          }}
          searchQuery={twSearch}
          onSearchChange={setTwSearch}
          searchPlaceholder="Cari destinasi atau catatan..."
          filterSlot={
            <select
              value={twFilterStatus}
              onChange={(e) => setTwFilterStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Status</option>
              <option value="Dream">Dream</option>
              <option value="Planning">Planning</option>
              <option value="Visited">Visited</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingTw(true);
            setSelectedTwId(null);
          }}
          newLabel="Tambah Destinasi"
          emptyTitle="Belum ada destinasi di wishlist"
          emptyDesc="Simpan destinasi impian beserta estimasi anggaran dan waktu terbaik berkunjung."
          isCreating={isCreatingTw}
          renderRow={(t) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {t.destination}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t.season} ·{" "}
                  {t.budgetEstimate > 0
                    ? formatIDR(t.budgetEstimate)
                    : "Anggaran belum diisi"}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground shrink-0">
                {t.status}
              </span>
            </div>
          )}
          renderInspector={(t) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {t.destination}
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  Waktu ideal: {t.season} · Estimasi{" "}
                  {t.budgetEstimate > 0 ? formatIDR(t.budgetEstimate) : "—"}
                </p>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Status Rencana
                </label>
                <select
                  value={t.status}
                  onChange={(e) =>
                    store.upsertTravel({
                      ...t,
                      status: e.target.value as TravelWishlistItem["status"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Dream">Dream</option>
                  <option value="Planning">Planning</option>
                  <option value="Visited">Visited</option>
                </select>
              </div>
              {t.notes && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3.5 text-xs text-foreground leading-relaxed">
                  {t.notes}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteTravel(t.id);
                  setSelectedTwId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Destinasi
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!twDest.trim()) return;
                const nextId = `tw-${Date.now()}`;
                store.upsertTravel({
                  id: nextId,
                  destination: twDest.trim(),
                  season: twSeason.trim() || "Fleksibel",
                  budgetEstimate: Math.max(0, Number(twBudget) || 0),
                  status: "Dream",
                  notes: twNotes.trim(),
                });
                setTwDest("");
                setTwSeason("");
                setTwBudget("");
                setTwNotes("");
                setIsCreatingTw(false);
                setSelectedTwId(nextId);
                setNotice("Destinasi ditambahkan ke Travel Wishlist.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Destinasi Impian
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Destinasi / Pengalaman
                </label>
                <input
                  type="text"
                  value={twDest}
                  onChange={(e) => setTwDest(e.target.value)}
                  placeholder="Contoh: Banda Neira / Kyoto musim gugur"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Waktu Ideal
                  </label>
                  <input
                    type="text"
                    value={twSeason}
                    onChange={(e) => setTwSeason(e.target.value)}
                    placeholder="Okt–Nov"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Estimasi Biaya (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={twBudget}
                    onChange={(e) => setTwBudget(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={twNotes}
                  onChange={(e) => setTwNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Wishlist
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingTw(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: SOLO PACKING CHECKLIST (T07 Structured Form & Preview) */}
      {activeTab === "packing-checklist" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Structured Form + Template Catalog */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pkItem.trim()) return;
                store.addPackingItem({
                  id: `pk-${Date.now()}`,
                  tripName: pkTrip.trim() || "Perjalanan",
                  category: pkCat,
                  item: pkItem.trim(),
                  packed: false,
                });
                setPkItem("");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Item Bawaan
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Trip
                  </label>
                  <input
                    type="text"
                    value={pkTrip}
                    onChange={(e) => setPkTrip(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kategori
                  </label>
                  <select
                    value={pkCat}
                    onChange={(e) => setPkCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option>Dokumen</option>
                    <option>Pakaian</option>
                    <option>Elektronik</option>
                    <option>Perawatan</option>
                    <option>Kerja</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  value={pkItem}
                  onChange={(e) => setPkItem(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambah ke Checklist
              </button>
            </form>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h3 className="text-xs font-semibold text-foreground">
                Katalog Template Packing
              </h3>
              <div className="space-y-2.5">
                {PACKING_TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-xl border border-border/80 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tpl.items.length} item esensial
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        tpl.items.forEach((it, idx) => {
                          store.addPackingItem({
                            id: `pk-${Date.now()}-${idx}`,
                            tripName: tpl.name,
                            category: it.category,
                            item: it.item,
                            packed: false,
                          });
                        });
                        setNotice(
                          `Template "${tpl.name}" ditambahkan ke daftar bawaan.`
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                    >
                      Terapkan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Readiness Preview */}
          <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="space-y-2 border-b border-border/60 pb-3.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-semibold text-foreground">
                  Pratinjau Kesiapan Bawaan
                </span>
                <span className="font-bold text-foreground">
                  {packedCount}/{store.packingItems.length} ({packingPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${packingPct}%` }}
                />
              </div>
            </div>

            {store.packingItems.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Plane className="size-7 text-muted-foreground/60 mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Checklist bawaan masih kosong
                </p>
                <p className="text-xs text-muted-foreground">
                  Tambah item sendiri atau terapkan templat perjalanan di sebelah kiri.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {store.packingItems.map((p) => (
                  <div
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => store.togglePackingItem(p.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      {p.packed ? (
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground shrink-0" />
                      )}
                      <div>
                        <p
                          className={`text-sm ${
                            p.packed
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {p.item}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.tripName} · {p.category}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deletePackingItem(p.id)}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 6: EXPERIENCE JOURNAL (T02 Document & Content Editor) */}
      {activeTab === "experience-journal" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!exTitle.trim()) return;
              const nextId = editingExId || `ex-${Date.now()}`;
              store.upsertExperience({
                id: nextId,
                date: exDate || todayIso(),
                place: exPlace.trim(),
                title: exTitle.trim(),
                highlight: exHighlight.trim(),
              });
              setEditingExId(nextId);
              setNotice("Catatan pengalaman disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Compass className="size-3.5" />
                <span>
                  {editingExId ? "Menyunting Jurnal" : "Entri Jurnal Baru"} ·{" "}
                  <span className="tabular-nums">{journalWordCount} kata</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetJournalEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Entri Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Jurnal
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <input
                type="text"
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                placeholder="Judul Pengalaman..."
                className="w-full text-xl font-bold tracking-tight bg-transparent border-b border-border/60 pb-2 focus:outline-none focus:border-primary"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={exDate}
                    onChange={(e) => setExDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Tempat
                  </label>
                  <input
                    type="text"
                    value={exPlace}
                    onChange={(e) => setExPlace(e.target.value)}
                    placeholder="Contoh: Yogyakarta / Gunung Prau"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  Kisah &amp; Momen Paling Berkesan
                </label>
                <textarea
                  rows={8}
                  value={exHighlight}
                  onChange={(e) => setExHighlight(e.target.value)}
                  placeholder="Tuliskan cerita, pelajaran, dan hal yang ingin Anda ingat dari pengalaman ini..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Arsip Kronologis ({store.experiences.length})
            </h2>
            {store.experiences.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-1.5">
                <Compass className="size-6 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-medium text-foreground">
                  Belum ada catatan perjalanan
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.experiences.map((ex) => {
                  const active = editingExId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      className={`py-3 px-2 flex items-start justify-between gap-2 ${
                        active ? "bg-primary/8 rounded-lg" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExId(ex.id);
                          setExDate(ex.date);
                          setExPlace(ex.place);
                          setExTitle(ex.title);
                          setExHighlight(ex.highlight);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-foreground truncate">
                          {ex.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          {ex.date}
                          {ex.place ? ` · ${ex.place}` : ""}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          store.deleteExperience(ex.id);
                          if (editingExId === ex.id) resetJournalEditor();
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 7: PERSONAL BELONGINGS REGISTRY (T03 Collection & Master-Detail) */}
      {activeTab === "belongings-registry" && (
        <T03MasterDetailShell
          items={filteredBelongings}
          selectedId={selectedBlId}
          onSelect={(id) => {
            setIsCreatingBl(false);
            setSelectedBlId(id);
          }}
          searchQuery={blSearch}
          onSearchChange={setBlSearch}
          searchPlaceholder="Cari barang, nomor seri, atau catatan..."
          filterSlot={
            <select
              value={blFilterCat}
              onChange={(e) => setBlFilterCat(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Kategori</option>
              {BELONGING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingBl(true);
            setSelectedBlId(null);
          }}
          newLabel="Catat Barang"
          emptyTitle="Belum ada barang kepemilikan tercatat"
          emptyDesc="Catat barang penting beserta nilai beli dan masa garansinya agar mudah dipantau."
          isCreating={isCreatingBl}
          renderRow={(b) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {b.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {b.category} · Beli {b.purchaseDate}
                  {b.warrantyUntil ? ` · Garansi s/d ${b.warrantyUntil}` : ""}
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-foreground shrink-0">
                {b.valueIdr > 0 ? formatIDR(b.valueIdr) : "—"}
              </span>
            </div>
          )}
          renderInspector={(b) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{b.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {b.category}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Tanggal Beli</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {b.purchaseDate || "—"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Garansi Hingga</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {b.warrantyUntil || "Tanpa garansi"}
                  </dd>
                </div>
                <div className="col-span-2 rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Estimasi Nilai</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {b.valueIdr > 0 ? formatIDR(b.valueIdr) : "Belum diisi"}
                  </dd>
                </div>
              </dl>
              {b.serialOrNote && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3 text-xs text-foreground">
                  <p className="text-[11px] text-muted-foreground mb-0.5">
                    Nomor Seri / Catatan
                  </p>
                  {b.serialOrNote}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteBelonging(b.id);
                  setSelectedBlId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Barang
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!blName.trim()) return;
                const nextId = `bl-${Date.now()}`;
                store.addBelonging({
                  id: nextId,
                  name: blName.trim(),
                  category: blCat,
                  purchaseDate: blBuy,
                  warrantyUntil: blWarranty,
                  valueIdr: Math.max(0, Number(blValue) || 0),
                  serialOrNote: blNote.trim(),
                });
                setBlName("");
                setBlWarranty("");
                setBlValue("");
                setBlNote("");
                setIsCreatingBl(false);
                setSelectedBlId(nextId);
                setNotice(
                  "Barang pribadi dicatat ke Personal Belongings Registry."
                );
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Barang Kepemilikan
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  value={blName}
                  onChange={(e) => setBlName(e.target.value)}
                  placeholder="Contoh: Laptop kerja / Kamera mirrorless"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kategori
                  </label>
                  <select
                    value={blCat}
                    onChange={(e) => setBlCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {BELONGING_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Estimasi Nilai (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={blValue}
                    onChange={(e) => setBlValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Beli
                  </label>
                  <input
                    type="date"
                    value={blBuy}
                    onChange={(e) => setBlBuy(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Garansi Hingga
                  </label>
                  <input
                    type="date"
                    value={blWarranty}
                    onChange={(e) => setBlWarranty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nomor Seri / Catatan
                </label>
                <input
                  type="text"
                  value={blNote}
                  onChange={(e) => setBlNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Barang
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingBl(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 8: WARDROBE CAPSULE PLANNER (T03 Collection & Master-Detail) */}
      {activeTab === "wardrobe-capsule" && (
        <T03MasterDetailShell
          items={filteredWardrobe}
          selectedId={selectedWdId}
          onSelect={(id) => {
            setIsCreatingWd(false);
            setSelectedWdId(id);
          }}
          searchQuery={wdSearch}
          onSearchChange={setWdSearch}
          searchPlaceholder="Cari pakaian, warna, atau konteks..."
          filterSlot={
            <select
              value={wdFilterSlot}
              onChange={(e) => setWdFilterSlot(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Slot</option>
              {WARDROBE_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingWd(true);
            setSelectedWdId(null);
          }}
          newLabel="Tambah Item Lemari"
          emptyTitle="Lemari kapsul masih kosong"
          emptyDesc="Kurasi item pakaian inti Anda agar kombinasi harian lebih ringkas dan terencana."
          isCreating={isCreatingWd}
          renderRow={(w) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {w.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {w.slot} · {w.color || "Warna belum diisi"} · {w.season}
                </p>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">
                {w.slot}
              </span>
            </div>
          )}
          renderInspector={(w) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{w.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {w.slot} · {w.season}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 text-xs flex items-center justify-between">
                <span className="text-muted-foreground">Warna Utama</span>
                <span className="font-semibold text-foreground">
                  {w.color || "Belum diisi"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteWardrobe(w.id);
                  setSelectedWdId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Item
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!wdName.trim()) return;
                const nextId = `wd-${Date.now()}`;
                store.addWardrobe({
                  id: nextId,
                  name: wdName.trim(),
                  slot: wdSlot,
                  color: wdColor.trim(),
                  season: wdSeason,
                });
                setWdName("");
                setWdColor("");
                setIsCreatingWd(false);
                setSelectedWdId(nextId);
                setNotice("Item pakaian ditambahkan ke Wardrobe Capsule.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Item Lemari Kapsul
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Pakaian
                </label>
                <input
                  type="text"
                  value={wdName}
                  onChange={(e) => setWdName(e.target.value)}
                  placeholder="Contoh: Kemeja katun Oxford putih"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Slot
                  </label>
                  <select
                    value={wdSlot}
                    onChange={(e) =>
                      setWdSlot(e.target.value as WardrobeItem["slot"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {WARDROBE_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Konteks
                  </label>
                  <select
                    value={wdSeason}
                    onChange={(e) =>
                      setWdSeason(e.target.value as WardrobeItem["season"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Harian">Harian</option>
                    <option value="Formal">Formal</option>
                    <option value="Perjalanan">Perjalanan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Warna
                </label>
                <input
                  type="text"
                  value={wdColor}
                  onChange={(e) => setWdColor(e.target.value)}
                  placeholder="Navy / Putih / Olive"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Item
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingWd(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 9: WARRANTY SERVICE REMINDER (T03 Collection & Master-Detail) */}
      {activeTab === "warranty-reminder" && (
        <T03MasterDetailShell
          items={warrantyItems}
          selectedId={selectedWarId}
          onSelect={(id) => setSelectedWarId(id)}
          searchQuery={warSearch}
          onSearchChange={setWarSearch}
          searchPlaceholder="Cari barang bergaransi..."
          filterSlot={
            <select
              value={warFilter}
              onChange={(e) =>
                setWarFilter(e.target.value as "ALL" | "SOON" | "EXPIRED")
              }
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Garansi</option>
              <option value="SOON">Berakhir ≤ 60 Hari</option>
              <option value="EXPIRED">Sudah Kedaluwarsa</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingBl(true);
            onChangeTab("belongings-registry");
          }}
          newLabel="Catat Barang di Registry"
          emptyTitle="Belum ada jadwal garansi aktif"
          emptyDesc="Tambahkan barang beserta tanggal berakhir garansi di Personal Belongings Registry untuk memantau servis & klaim."
          isCreating={false}
          renderRow={(item) => {
            const d = item.daysLeft ?? 0;
            const statusText =
              d < 0 ? `Berakhir ${Math.abs(d)} hari lalu` : `${d} hari lagi`;
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {item.category} · Berlaku s/d {item.warrantyUntil}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums shrink-0 ${
                    d < 0
                      ? "text-destructive"
                      : d <= 60
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {statusText}
                </span>
              </div>
            );
          }}
          renderInspector={(item) => {
            const d = item.daysLeft ?? 0;
            return (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {item.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.category}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-1 text-xs tabular-nums">
                  <p className="text-muted-foreground">Status Masa Garansi</p>
                  <p
                    className={`text-base font-bold ${
                      d < 0
                        ? "text-destructive"
                        : d <= 60
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {d < 0
                      ? `Kedaluwarsa ${Math.abs(d)} hari lalu`
                      : `Tersisa ${d} hari`}
                  </p>
                  <p className="text-muted-foreground">
                    Beli {item.purchaseDate || "—"} · Akhir garansi{" "}
                    {item.warrantyUntil}
                  </p>
                </div>
                {item.serialOrNote && (
                  <p className="text-xs text-foreground/85">
                    Seri / Catatan: {item.serialOrNote}
                  </p>
                )}
              </div>
            );
          }}
          renderCreateForm={() => null}
        />
      )}
    </div>
  );
}

export default PersonalLifestyleApp;
