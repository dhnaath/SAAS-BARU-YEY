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
  Download,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  T26CoursePlayer,
  TemplateHeader,
  parseStartHour,
  type T26LessonItem,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type FamilyCareMobilityTab =
  | "family-care-timeline"
  | "emergency-response-plan"
  | "vehicle-service-tracker"
  | "family-mobility-planner";

interface FamilyCareEntry {
  id: string;
  memberName: string;
  careType:
    | "Imunisasi"
    | "Pemeriksaan Dokter"
    | "Perawatan Gigi"
    | "Laboratorium & Cek Rutin"
    | "Obat & Terapi";
  visitDate: string;
  facilityDoctor: string;
  diagnosisSummary: string;
  nextFollowUpDate: string;
  notes: string;
}

interface EmergencyGoBagItem {
  id: string;
  label: string;
  packed: boolean;
}

interface EmergencyPlanDoc {
  primaryAssemblyPoint: string;
  backupAssemblyPoint: string;
  familyCoordinator: string;
  outOfAreaContact: string;
  utilityShutoffNotes: string;
  evacuationRouteNotes: string;
  goBagItems: EmergencyGoBagItem[];
}

interface VehicleServiceRecord {
  id: string;
  vehicleName: string;
  serviceDate: string;
  odometerKm: number;
  serviceType:
    | "Servis Berkala"
    | "Ganti Oli & Filter"
    | "Ban & Rem"
    | "Aki & Kelistrikan"
    | "Perbaikan & Bodi";
  workshopName: string;
  costIdr: number;
  nextServiceKm: number;
  partsReplaced: string;
}

interface FamilyMobilityBooking {
  id: string;
  date: string;
  timeSlot: string;
  tripTitle: string;
  vehicleName: string;
  driverName: string;
  passengers: string;
  tripType:
    | "Antar-Jemput Sekolah"
    | "Kerja & Komuter"
    | "Belanja & Urusan Rumah"
    | "Perjalanan Keluarga";
  done: boolean;
}

interface FamilyCareMobilityState {
  careTimeline: FamilyCareEntry[];
  emergencyPlan: EmergencyPlanDoc;
  completedEmergencyGuides: string[];
  vehicleServices: VehicleServiceRecord[];
  mobilityBookings: FamilyMobilityBooking[];

  upsertCareEntry: (item: FamilyCareEntry) => void;
  deleteCareEntry: (id: string) => void;

  updateEmergencyPlan: (patch: Partial<EmergencyPlanDoc>) => void;
  addGoBagItem: (label: string) => void;
  toggleGoBagItem: (id: string) => void;
  deleteGoBagItem: (id: string) => void;
  toggleEmergencyGuide: (id: string) => void;

  addVehicleService: (item: VehicleServiceRecord) => void;
  deleteVehicleService: (id: string) => void;

  addMobilityBooking: (item: FamilyMobilityBooking) => void;
  toggleMobilityBooking: (id: string) => void;
  deleteMobilityBooking: (id: string) => void;
}

const EMPTY_EMERGENCY_PLAN: EmergencyPlanDoc = {
  primaryAssemblyPoint: "",
  backupAssemblyPoint: "",
  familyCoordinator: "",
  outOfAreaContact: "",
  utilityShutoffNotes: "",
  evacuationRouteNotes: "",
  goBagItems: [],
};

const useFamilyCareMobilityStore = create<FamilyCareMobilityState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      careTimeline: [],
      emergencyPlan: EMPTY_EMERGENCY_PLAN,
      completedEmergencyGuides: [],
      vehicleServices: [],
      mobilityBookings: [],

      upsertCareEntry: (item) =>
        set((s) => ({
          careTimeline: s.careTimeline.some((c) => c.id === item.id)
            ? s.careTimeline.map((c) => (c.id === item.id ? item : c))
            : [item, ...s.careTimeline],
        })),
      deleteCareEntry: (id) =>
        set((s) => ({
          careTimeline: s.careTimeline.filter((c) => c.id !== id),
        })),

      updateEmergencyPlan: (patch) =>
        set((s) => ({
          emergencyPlan: { ...s.emergencyPlan, ...patch },
        })),
      addGoBagItem: (label) =>
        set((s) => ({
          emergencyPlan: {
            ...s.emergencyPlan,
            goBagItems: [
              ...s.emergencyPlan.goBagItems,
              { id: uid("bag"), label, packed: false },
            ],
          },
        })),
      toggleGoBagItem: (id) =>
        set((s) => ({
          emergencyPlan: {
            ...s.emergencyPlan,
            goBagItems: s.emergencyPlan.goBagItems.map((b) =>
              b.id === id ? { ...b, packed: !b.packed } : b
            ),
          },
        })),
      deleteGoBagItem: (id) =>
        set((s) => ({
          emergencyPlan: {
            ...s.emergencyPlan,
            goBagItems: s.emergencyPlan.goBagItems.filter((b) => b.id !== id),
          },
        })),
      toggleEmergencyGuide: (id) =>
        set((s) => ({
          completedEmergencyGuides: s.completedEmergencyGuides.includes(id)
            ? s.completedEmergencyGuides.filter((x) => x !== id)
            : [...s.completedEmergencyGuides, id],
        })),

      addVehicleService: (item) =>
        set((s) => ({ vehicleServices: [item, ...s.vehicleServices] })),
      deleteVehicleService: (id) =>
        set((s) => ({
          vehicleServices: s.vehicleServices.filter((v) => v.id !== id),
        })),

      addMobilityBooking: (item) =>
        set((s) => ({ mobilityBookings: [item, ...s.mobilityBookings] })),
      toggleMobilityBooking: (id) =>
        set((s) => ({
          mobilityBookings: s.mobilityBookings.map((m) =>
            m.id === id ? { ...m, done: !m.done } : m
          ),
        })),
      deleteMobilityBooking: (id) =>
        set((s) => ({
          mobilityBookings: s.mobilityBookings.filter((m) => m.id !== id),
        })),
    }),
    {
      name: "family_care_mobility_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

// Public emergency preparedness reference curriculum (T26) & optional Go-Bag preset catalog
const EMERGENCY_GUIDES: T26LessonItem[] = [
  {
    id: "emg-titik-kumpul",
    category: "Evakuasi",
    title: "Menetapkan Dua Titik Kumpul Keluarga",
    summary:
      "Setiap rumah tangga sebaiknya memiliki satu titik kumpul dekat (halaman/lapangan terdekat) untuk evakuasi cepat, dan satu titik kumpul cadangan di luar lingkungan jika akses sekitar terputus.",
    takeaway:
      "Pastikan anak-anak dan lansia menghafal lokasi serta rute berjalan kaki paling aman menuju titik kumpul utama.",
    steps: [
      "Pilih ruang terbuka jauh dari tiang listrik, pohon tinggi, dan kaca bangunan.",
      "Tentukan kontak penghubung di luar kota agar seluruh anggota punya satu nomor rujukan saat jaringan lokal padat.",
      "Lakukan simulasi singkat selama 5 menit bersama seluruh penghuni rumah setiap 6 bulan.",
    ],
  },
  {
    id: "emg-utilitas",
    category: "Keamanan Rumah",
    title: "Prosedur Mematikan Listrik, Gas, dan Air",
    summary:
      "Saat terjadi gempa, banjir, atau kebocoran gas, mengetahui letak sakelar MCB utama, regulator tabung gas, dan keran induk air dapat mencegah risiko kebakaran atau korsleting lanjutan.",
    takeaway:
      "Tempelkan label jelas pada panel MCB dan katup gas agar siapa pun di rumah dapat bertindak cepat.",
    steps: [
      "Catat lokasi panel MCB utama dan cara menurunkannya dengan tangan kering.",
      "Periksa selang dan regulator gas secara berkala serta ketahui cara melepas regulator saat tercium bau gas.",
      "Tutup keran induk air jika rumah harus ditinggalkan lebih dari 24 jam saat evakuasi.",
    ],
  },
  {
    id: "emg-tas-siaga",
    category: "Logistik 72 Jam",
    title: "Standar Isi Tas Siaga Bencana (72 Jam)",
    summary:
      "Tas siaga dirancang agar satu keluarga dapat bertahan mandiri selama 72 jam pertama setelah bencana sembari menunggu bantuan atau pemulihan layanan dasar.",
    takeaway:
      "Simpan tas siaga di dekat pintu keluar utama dan periksa tanggal kedaluwarsa air, makanan kering, serta obat tiap 6 bulan.",
    steps: [
      "Air minum kemasan, makanan tahan lama, senter + baterai cadangan, dan peluit darurat.",
      "Kotak P3K dasar, obat rutin anggota keluarga, masker, dan tisu basah.",
      "Salinan dokumen penting dalam map kedap air serta uang tunai pecahan kecil.",
    ],
  },
];

const GO_BAG_PRESET_ITEMS = [
  "Air minum & makanan kering 72 jam",
  "Senter, baterai cadangan & powerbank",
  "Kotak P3K & obat rutin keluarga",
  "Salinan KTP, KK & polis dalam map kedap air",
  "Peluit darurat, masker & selimut tipis",
  "Uang tunai pecahan kecil",
];

const TAB_META: Record<
  FamilyCareMobilityTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "family-care-timeline": {
    title: "Family Care Timeline",
    subtitle:
      "Lini masa pemeriksaan dokter, imunisasi anak, perawatan gigi, laboratorium, dan jadwal kontrol kesehatan seluruh anggota keluarga.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "emergency-response-plan": {
    title: "Emergency Response Plan",
    subtitle:
      "Susun protokol evakuasi rumah tangga, titik kumpul keluarga, checklist tas siaga darurat, serta panduan kesiapsiagaan.",
    templateCode: "T26 Preparedness Guide & T07 Plan Builder",
  },
  "vehicle-service-tracker": {
    title: "Service History Log",
    subtitle:
      "Catat riwayat servis berkala, bengkel, pergantian suku cadang, odometer, dan total biaya perawatan kendaraan keluarga.",
    templateCode: "T08 Metrics & Transaction Ledger",
  },
  "family-mobility-planner": {
    title: "Family Mobility Planner",
    subtitle:
      "Koordinasikan jadwal pemakaian kendaraan bersama, antar-jemput sekolah, dan rencana perjalanan harian keluarga.",
    templateCode: "T05 Calendar & Scheduling",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface FamilyCareMobilityAppProps {
  activeTab: FamilyCareMobilityTab;
  onChangeTab: (tab: FamilyCareMobilityTab) => void;
  onBackToHub: () => void;
}

export function FamilyCareMobilityApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: FamilyCareMobilityAppProps) {
  const store = useFamilyCareMobilityStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T03 Family Care Timeline state
  const [careSearch, setCareSearch] = useState("");
  const [careFilterType, setCareFilterType] = useState("ALL");
  const [selectedCareId, setSelectedCareId] = useState<string | null>(null);
  const [isCreatingCare, setIsCreatingCare] = useState(false);
  const [careMember, setCareMember] = useState("");
  const [careType, setCareType] =
    useState<FamilyCareEntry["careType"]>("Pemeriksaan Dokter");
  const [careDate, setCareDate] = useState(todayIso());
  const [careFacility, setCareFacility] = useState("");
  const [careSummary, setCareSummary] = useState("");
  const [careFollowUp, setCareFollowUp] = useState("");
  const [careNotes, setCareNotes] = useState("");

  // T26 + T07 Emergency Response Plan state
  const [emgSubMode, setEmgSubMode] = useState<"plan" | "guide">("plan");
  const [newBagItem, setNewBagItem] = useState("");

  // T08 Vehicle Service History Log state
  const [svcFilterType, setSvcFilterType] = useState("ALL");
  const [selectedSvcId, setSelectedSvcId] = useState<string | null>(null);
  const [svcVehicle, setSvcVehicle] = useState("");
  const [svcDate, setSvcDate] = useState(todayIso());
  const [svcOdo, setSvcOdo] = useState("");
  const [svcType, setSvcType] =
    useState<VehicleServiceRecord["serviceType"]>("Servis Berkala");
  const [svcWorkshop, setSvcWorkshop] = useState("");
  const [svcCost, setSvcCost] = useState("");
  const [svcNextKm, setSvcNextKm] = useState("");
  const [svcParts, setSvcParts] = useState("");

  // T05 Family Mobility Planner state
  const [mobDate, setMobDate] = useState(todayIso());
  const [selectedMobId, setSelectedMobId] = useState<string | null>(null);
  const [mobTime, setMobTime] = useState("07:00");
  const [mobTitle, setMobTitle] = useState("");
  const [mobVehicle, setMobVehicle] = useState("");
  const [mobDriver, setMobDriver] = useState("");
  const [mobPassengers, setMobPassengers] = useState("");
  const [mobType, setMobType] =
    useState<FamilyMobilityBooking["tripType"]>("Antar-Jemput Sekolah");

  const shellSections = useMemo(
    () => [
      {
        id: "family-care-timeline",
        label: `Care Timeline (${store.careTimeline.length})`,
        active: activeTab === "family-care-timeline",
        onSelect: () => onChangeTab("family-care-timeline"),
      },
      {
        id: "emergency-response-plan",
        label: `Emergency Plan (${store.emergencyPlan.goBagItems.length})`,
        active: activeTab === "emergency-response-plan",
        onSelect: () => onChangeTab("emergency-response-plan"),
      },
      {
        id: "vehicle-service-tracker",
        label: `Service History (${store.vehicleServices.length})`,
        active: activeTab === "vehicle-service-tracker",
        onSelect: () => onChangeTab("vehicle-service-tracker"),
      },
      {
        id: "family-mobility-planner",
        label: `Mobility Planner (${store.mobilityBookings.length})`,
        active: activeTab === "family-mobility-planner",
        onSelect: () => onChangeTab("family-mobility-planner"),
      },
    ],
    [
      activeTab,
      store.careTimeline.length,
      store.emergencyPlan.goBagItems.length,
      store.vehicleServices.length,
      store.mobilityBookings.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "family-care-timeline",
        label: "Care Timeline",
        count: store.careTimeline.length,
      },
      {
        id: "emergency-response-plan",
        label: "Emergency Plan",
        count: store.emergencyPlan.goBagItems.length,
      },
      {
        id: "vehicle-service-tracker",
        label: "Service Log",
        count: store.vehicleServices.length,
      },
      {
        id: "family-mobility-planner",
        label: "Mobility Planner",
        count: store.mobilityBookings.length,
      },
    ],
    [
      store.careTimeline.length,
      store.emergencyPlan.goBagItems.length,
      store.vehicleServices.length,
      store.mobilityBookings.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      careTimeline: store.careTimeline,
      emergencyPlan: store.emergencyPlan,
      vehicleServices: store.vehicleServices,
      mobilityBookings: store.mobilityBookings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `family-care-mobility-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Computed data ---
  const filteredCare = useMemo(() => {
    const q = careSearch.trim().toLowerCase();
    return store.careTimeline
      .filter((c) => {
        if (careFilterType !== "ALL" && c.careType !== careFilterType)
          return false;
        if (!q) return true;
        return (
          c.memberName.toLowerCase().includes(q) ||
          c.facilityDoctor.toLowerCase().includes(q) ||
          c.diagnosisSummary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [store.careTimeline, careSearch, careFilterType]);

  const filteredServices = useMemo(() => {
    return store.vehicleServices
      .filter((v) => svcFilterType === "ALL" || v.serviceType === svcFilterType)
      .sort((a, b) => b.serviceDate.localeCompare(a.serviceDate));
  }, [store.vehicleServices, svcFilterType]);

  const serviceMetrics = useMemo(() => {
    const totalCost = store.vehicleServices.reduce(
      (s, v) => s + v.costIdr,
      0
    );
    const count = store.vehicleServices.length;
    const avgCost = count > 0 ? Math.round(totalCost / count) : 0;
    const vehiclesCount = new Set(
      store.vehicleServices.map((v) => v.vehicleName.toLowerCase())
    ).size;
    return { totalCost, count, avgCost, vehiclesCount };
  }, [store.vehicleServices]);

  const serviceBars = useMemo(() => {
    const types: VehicleServiceRecord["serviceType"][] = [
      "Servis Berkala",
      "Ganti Oli & Filter",
      "Ban & Rem",
      "Aki & Kelistrikan",
      "Perbaikan & Bodi",
    ];
    return types.map((t) => {
      const sum = store.vehicleServices
        .filter((v) => v.serviceType === t)
        .reduce((acc, v) => acc + v.costIdr, 0);
      return {
        label: t.split(" ")[0],
        value: sum,
        displayValue: sum > 0 ? `${Math.round(sum / 1000)}rb` : "0",
      };
    });
  }, [store.vehicleServices]);

  const selectedService =
    store.vehicleServices.find((v) => v.id === selectedSvcId) ?? null;

  const selectedMobility =
    store.mobilityBookings.find((m) => m.id === selectedMobId) ?? null;

  const packedCount = store.emergencyPlan.goBagItems.filter((i) => i.packed).length;
  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as FamilyCareMobilityTab)}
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
            title="Ekspor JSON Kesehatan, Darurat & Mobilitas"
            aria-label="Ekspor JSON Kesehatan, Darurat & Mobilitas"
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
      {/* TAB 1: FAMILY CARE TIMELINE (T03 Master-Detail)                   */}
      {/* ================================================================= */}
      {activeTab === "family-care-timeline" && (
        <T03MasterDetailShell
          items={filteredCare}
          selectedId={selectedCareId}
          onSelect={(id) => {
            setIsCreatingCare(false);
            setSelectedCareId(id);
          }}
          searchQuery={careSearch}
          onSearchChange={setCareSearch}
          searchPlaceholder="Cari nama anggota, dokter/klinik, atau catatan pemeriksaan..."
          filterSlot={
            <select
              value={careFilterType}
              onChange={(e) => setCareFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Layanan</option>
              <option value="Imunisasi">Imunisasi</option>
              <option value="Pemeriksaan Dokter">Pemeriksaan Dokter</option>
              <option value="Perawatan Gigi">Perawatan Gigi</option>
              <option value="Laboratorium & Cek Rutin">
                Laboratorium &amp; Cek Rutin
              </option>
              <option value="Obat & Terapi">Obat &amp; Terapi</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingCare(true);
            setSelectedCareId(null);
          }}
          newLabel="Catat Kunjungan Medis"
          emptyTitle="Belum ada riwayat lini masa perawatan keluarga"
          emptyDesc="Catat jadwal imunisasi anak, pemeriksaan kesehatan rutin, kontrol dokter gigi, atau hasil laboratorium keluarga Anda."
          renderRow={(c) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {c.memberName} · {c.careType}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {c.diagnosisSummary} · {c.facilityDoctor}
                </p>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="text-xs font-medium text-foreground">
                  {c.visitDate}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {c.nextFollowUpDate
                    ? `Kontrol ${c.nextFollowUpDate}`
                    : "Selesai"}
                </p>
              </div>
            </div>
          )}
          renderInspector={(c) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {c.visitDate} · {c.careType}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {c.memberName}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {c.facilityDoctor}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Ringkasan / Tindakan</p>
                  <p className="font-medium text-foreground mt-0.5">
                    {c.diagnosisSummary}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Jadwal Kontrol Berikutnya</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {c.nextFollowUpDate || "Tidak ada jadwal lanjutan"}
                  </p>
                </div>
                {c.notes && (
                  <div>
                    <p className="text-muted-foreground">Resep / Catatan Dokter</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {c.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteCareEntry(c.id);
                  setSelectedCareId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Catatan Perawatan
              </button>
            </div>
          )}
          isCreating={isCreatingCare}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!careMember.trim() || !careSummary.trim()) return;
                const item: FamilyCareEntry = {
                  id: uid("care"),
                  memberName: careMember.trim(),
                  careType,
                  visitDate: careDate,
                  facilityDoctor: careFacility.trim() || "—",
                  diagnosisSummary: careSummary.trim(),
                  nextFollowUpDate: careFollowUp,
                  notes: careNotes.trim(),
                };
                store.upsertCareEntry(item);
                setCareMember("");
                setCareFacility("");
                setCareSummary("");
                setCareFollowUp("");
                setCareNotes("");
                setIsCreatingCare(false);
                setSelectedCareId(item.id);
                setNotice("Catatan lini masa perawatan kesehatan berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Riwayat Perawatan Keluarga
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Anggota Keluarga
                  </label>
                  <input
                    type="text"
                    value={careMember}
                    onChange={(e) => setCareMember(e.target.value)}
                    placeholder="Contoh: Aisyah (Anak)"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jenis Layanan
                  </label>
                  <select
                    value={careType}
                    onChange={(e) =>
                      setCareType(e.target.value as FamilyCareEntry["careType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Imunisasi">Imunisasi</option>
                    <option value="Pemeriksaan Dokter">
                      Pemeriksaan Dokter
                    </option>
                    <option value="Perawatan Gigi">Perawatan Gigi</option>
                    <option value="Laboratorium & Cek Rutin">
                      Laboratorium &amp; Cek Rutin
                    </option>
                    <option value="Obat & Terapi">Obat &amp; Terapi</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Kunjungan
                  </label>
                  <input
                    type="date"
                    value={careDate}
                    onChange={(e) => setCareDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kontrol Berikutnya (opsional)
                  </label>
                  <input
                    type="date"
                    value={careFollowUp}
                    onChange={(e) => setCareFollowUp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Dokter / Rumah Sakit / Klinik
                </label>
                <input
                  type="text"
                  value={careFacility}
                  onChange={(e) => setCareFacility(e.target.value)}
                  placeholder="Contoh: dr. Budi · Klinik Pratama"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tindakan / Ringkasan Pemeriksaan
                </label>
                <input
                  type="text"
                  value={careSummary}
                  onChange={(e) => setCareSummary(e.target.value)}
                  placeholder="Contoh: Imunisasi Booster / Scaling Gigi"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan / Resep
                </label>
                <textarea
                  rows={2}
                  value={careNotes}
                  onChange={(e) => setCareNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Catatan
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingCare(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* ================================================================= */}
      {/* TAB 2: EMERGENCY RESPONSE PLAN (T07 Plan Builder + T26 Guide)     */}
      {/* ================================================================= */}
      {activeTab === "emergency-response-plan" && (
        <div className="space-y-5">
          <div className="flex items-center gap-1 rounded-xl border border-border p-1 bg-muted/40 w-fit">
            <button
              type="button"
              onClick={() => setEmgSubMode("plan")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                emgSubMode === "plan"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Rencana Evakuasi &amp; Tas Siaga
            </button>
            <button
              type="button"
              onClick={() => setEmgSubMode("guide")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                emgSubMode === "guide"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Panduan Kesiapsiagaan ({store.completedEmergencyGuides.length}/
              {EMERGENCY_GUIDES.length})
            </button>
          </div>

          {emgSubMode === "guide" ? (
            <T26CoursePlayer
              lessons={EMERGENCY_GUIDES}
              completedIds={store.completedEmergencyGuides}
              onToggleComplete={store.toggleEmergencyGuide}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Structured Emergency Plan Form (T07) */}
              <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Formulir Protokol Tanggap Darurat Keluarga
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Perubahan tersimpan otomatis di browser lokal Anda.
                    </p>
                  </div>
                  <ShieldAlert className="size-4 text-muted-foreground" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Titik Kumpul Utama (Dekat Rumah)
                    </label>
                    <input
                      type="text"
                      value={store.emergencyPlan.primaryAssemblyPoint}
                      onChange={(e) =>
                        store.updateEmergencyPlan({
                          primaryAssemblyPoint: e.target.value,
                        })
                      }
                      placeholder="Contoh: Lapangan RT / Taman Blok B"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Titik Kumpul Cadangan (Luar Area)
                    </label>
                    <input
                      type="text"
                      value={store.emergencyPlan.backupAssemblyPoint}
                      onChange={(e) =>
                        store.updateEmergencyPlan({
                          backupAssemblyPoint: e.target.value,
                        })
                      }
                      placeholder="Contoh: Rumah Orang Tua / Masjid Kecamatan"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Koordinator Keluarga &amp; Pembagian Peran
                    </label>
                    <input
                      type="text"
                      value={store.emergencyPlan.familyCoordinator}
                      onChange={(e) =>
                        store.updateEmergencyPlan({
                          familyCoordinator: e.target.value,
                        })
                      }
                      placeholder="Contoh: Ayah (MCB & Tas), Ibu (Anak & Dokumen)"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kontak Penghubung Luar Kota
                    </label>
                    <input
                      type="text"
                      value={store.emergencyPlan.outOfAreaContact}
                      onChange={(e) =>
                        store.updateEmergencyPlan({
                          outOfAreaContact: e.target.value,
                        })
                      }
                      placeholder="Nama kerabat & nomor telepon"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi Panel Listrik (MCB), Katup Gas &amp; Keran Air Induk
                  </label>
                  <textarea
                    rows={2}
                    value={store.emergencyPlan.utilityShutoffNotes}
                    onChange={(e) =>
                      store.updateEmergencyPlan({
                        utilityShutoffNotes: e.target.value,
                      })
                    }
                    placeholder="Tuliskan posisi sakelar utama dan cara mematikannya saat darurat..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Rute Evakuasi &amp; Catatan Khusus (Lansia / Anak / Hewan)
                  </label>
                  <textarea
                    rows={3}
                    value={store.emergencyPlan.evacuationRouteNotes}
                    onChange={(e) =>
                      store.updateEmergencyPlan({
                        evacuationRouteNotes: e.target.value,
                      })
                    }
                    placeholder="Pintu keluar utama, pintu cadangan, lokasi kunci gerbang..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>

              {/* Right: Live Emergency Summary + Go-Bag Checklist */}
              <aside className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">
                      Checklist Tas Siaga Darurat
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {packedCount}/{store.emergencyPlan.goBagItems.length} siap
                    </span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newBagItem.trim()) return;
                      store.addGoBagItem(newBagItem.trim());
                      setNewBagItem("");
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newBagItem}
                      onChange={(e) => setNewBagItem(e.target.value)}
                      placeholder="Tambah perlengkapan tas siaga..."
                      className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                    >
                      Tambah
                    </button>
                  </form>

                  {store.emergencyPlan.goBagItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-5 text-center space-y-2.5">
                      <p className="text-xs text-muted-foreground">
                        Checklist tas siaga masih kosong. Tambahkan item sendiri atau gunakan template standar 72 jam.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          for (const label of GO_BAG_PRESET_ITEMS) {
                            store.addGoBagItem(label);
                          }
                          setNotice(
                            "Template checklist Tas Siaga 72 Jam berhasil dimuat."
                          );
                        }}
                        className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                      >
                        Muat Template Tas Siaga 72 Jam
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-border/70 border-t border-border/70">
                      {store.emergencyPlan.goBagItems.map((item) => (
                        <div
                          key={item.id}
                          className="py-2.5 flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => store.toggleGoBagItem(item.id)}
                            className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            {item.packed ? (
                              <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="size-4 text-muted-foreground shrink-0" />
                            )}
                            <span
                              className={`text-xs ${
                                item.packed
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => store.deleteGoBagItem(item.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus item tas siaga"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Card Preview */}
                <div className="rounded-2xl border border-border bg-card p-5 space-y-2 text-xs">
                  <p className="font-semibold text-foreground">
                    Ringkasan Kartu Evakuasi Keluarga
                  </p>
                  <p className="text-muted-foreground">
                    Titik Kumpul Utama:{" "}
                    <span className="text-foreground font-medium">
                      {store.emergencyPlan.primaryAssemblyPoint || "Belum diisi"}
                    </span>
                  </p>
                  <p className="text-muted-foreground">
                    Titik Cadangan:{" "}
                    <span className="text-foreground font-medium">
                      {store.emergencyPlan.backupAssemblyPoint || "Belum diisi"}
                    </span>
                  </p>
                  <p className="text-muted-foreground">
                    Kontak Luar Kota:{" "}
                    <span className="text-foreground font-medium">
                      {store.emergencyPlan.outOfAreaContact || "Belum diisi"}
                    </span>
                  </p>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: VEHICLE SERVICE HISTORY LOG (T08 Metrics & Ledger)         */}
      {/* ================================================================= */}
      {activeTab === "vehicle-service-tracker" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Biaya Servis",
                value: formatIdr(serviceMetrics.totalCost),
                sublabel: `${serviceMetrics.count} kunjungan bengkel`,
              },
              {
                label: "Rata-rata per Servis",
                value: formatIdr(serviceMetrics.avgCost),
                sublabel: "Dihitung dari log nyata",
              },
              {
                label: "Kendaraan Terdata",
                value: `${serviceMetrics.vehiclesCount}`,
                sublabel: "Unit dengan riwayat servis",
              },
              {
                label: "Catatan Terakhir",
                value: store.vehicleServices[0]?.serviceDate ?? "—",
                sublabel: store.vehicleServices[0]?.vehicleName ?? "Belum ada",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Pengeluaran Servis per Kategori Perawatan"
                subtitle="Akumulasi biaya perawatan kendaraan keluarga."
                bars={serviceBars}
                emptyLabel="Belum ada log servis kendaraan. Catat kunjungan bengkel melalui formulir di kanan."
              />

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Riwayat Servis &amp; Suku Cadang ({filteredServices.length})
                  </h2>
                  <select
                    value={svcFilterType}
                    onChange={(e) => setSvcFilterType(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="ALL">Semua Kategori</option>
                    <option value="Servis Berkala">Servis Berkala</option>
                    <option value="Ganti Oli & Filter">
                      Ganti Oli &amp; Filter
                    </option>
                    <option value="Ban & Rem">Ban &amp; Rem</option>
                    <option value="Aki & Kelistrikan">Aki &amp; Kelistrikan</option>
                    <option value="Perbaikan & Bodi">Perbaikan &amp; Bodi</option>
                  </select>
                </div>

                {filteredServices.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada catatan servis kendaraan. Tambahkan riwayat servis bengkel di panel kanan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/35 text-muted-foreground border-b border-border/70">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Tanggal</th>
                          <th className="px-4 py-2.5 font-medium">
                            Kendaraan &amp; Layanan
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Odometer
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Biaya
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredServices.map((v) => (
                          <tr
                            key={v.id}
                            onClick={() => setSelectedSvcId(v.id)}
                            className={`cursor-pointer transition-colors ${
                              selectedSvcId === v.id
                                ? "bg-primary/8"
                                : "hover:bg-muted/30"
                            }`}
                          >
                            <td className="px-4 py-3 tabular-nums text-muted-foreground whitespace-nowrap">
                              {v.serviceDate}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-foreground">
                                {v.vehicleName} · {v.serviceType}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {v.workshopName}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                              {v.odometerKm.toLocaleString("id-ID")} km
                            </td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatIdr(v.costIdr)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/25 border-t border-border font-semibold text-xs">
                        <tr>
                          <td colSpan={3} className="px-4 py-2.5 text-muted-foreground">
                            Rekonsiliasi ({filteredServices.length} servis)
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                            {formatIdr(
                              filteredServices.reduce((s, v) => s + v.costIdr, 0)
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5 space-y-4">
              {selectedService && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedService.serviceDate} ·{" "}
                        {selectedService.serviceType}
                      </p>
                      <h3 className="text-base font-bold text-foreground">
                        {selectedService.vehicleName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteVehicleService(selectedService.id);
                        setSelectedSvcId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus riwayat servis"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                    <div>
                      <p className="text-muted-foreground">Bengkel</p>
                      <p className="font-semibold text-foreground mt-0.5">
                        {selectedService.workshopName}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Total Biaya</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {formatIdr(selectedService.costIdr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Odometer Saat Servis</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {selectedService.odometerKm.toLocaleString("id-ID")} km
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Target Servis Berikutnya</p>
                      <p className="font-semibold text-foreground tabular-nums mt-0.5">
                        {selectedService.nextServiceKm > 0
                          ? `${selectedService.nextServiceKm.toLocaleString("id-ID")} km`
                          : "—"}
                      </p>
                    </div>
                    {selectedService.partsReplaced && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground">
                          Suku Cadang / Pekerjaan
                        </p>
                        <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                          {selectedService.partsReplaced}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!svcVehicle.trim()) return;
                  const item: VehicleServiceRecord = {
                    id: uid("svc"),
                    vehicleName: svcVehicle.trim(),
                    serviceDate: svcDate,
                    odometerKm: Number(svcOdo) || 0,
                    serviceType: svcType,
                    workshopName: svcWorkshop.trim() || "—",
                    costIdr: Number(svcCost) || 0,
                    nextServiceKm: Number(svcNextKm) || 0,
                    partsReplaced: svcParts.trim(),
                  };
                  store.addVehicleService(item);
                  setSelectedSvcId(item.id);
                  setSvcOdo("");
                  setSvcCost("");
                  setSvcNextKm("");
                  setSvcParts("");
                  setNotice("Riwayat servis kendaraan berhasil disimpan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Servis Bengkel Baru
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kendaraan
                    </label>
                    <input
                      type="text"
                      value={svcVehicle}
                      onChange={(e) => setSvcVehicle(e.target.value)}
                      placeholder="Mobil Keluarga / Motor"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Tanggal Servis
                    </label>
                    <input
                      type="date"
                      value={svcDate}
                      onChange={(e) => setSvcDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori Servis
                    </label>
                    <select
                      value={svcType}
                      onChange={(e) =>
                        setSvcType(
                          e.target.value as VehicleServiceRecord["serviceType"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Servis Berkala">Servis Berkala</option>
                      <option value="Ganti Oli & Filter">
                        Ganti Oli &amp; Filter
                      </option>
                      <option value="Ban & Rem">Ban &amp; Rem</option>
                      <option value="Aki & Kelistrikan">
                        Aki &amp; Kelistrikan
                      </option>
                      <option value="Perbaikan & Bodi">Perbaikan &amp; Bodi</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Bengkel
                    </label>
                    <input
                      type="text"
                      value={svcWorkshop}
                      onChange={(e) => setSvcWorkshop(e.target.value)}
                      placeholder="Nama bengkel resmi / umum"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Odometer (km)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={svcOdo}
                      onChange={(e) => setSvcOdo(e.target.value)}
                      placeholder="45000"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Servis Berikut (km)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={svcNextKm}
                      onChange={(e) => setSvcNextKm(e.target.value)}
                      placeholder="50000"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Biaya (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={svcCost}
                      onChange={(e) => setSvcCost(e.target.value)}
                      placeholder="850000"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Rincian Suku Cadang / Catatan Mekanik
                  </label>
                  <textarea
                    rows={2}
                    value={svcParts}
                    onChange={(e) => setSvcParts(e.target.value)}
                    placeholder="Oli mesin, filter oli, kampas rem depan..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Log Servis
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: FAMILY MOBILITY PLANNER (T05 Calendar & Scheduling)        */}
      {/* ================================================================= */}
      {activeTab === "family-mobility-planner" && (
        <T05CalendarGrid
          selectedDate={mobDate}
          onChangeDate={setMobDate}
          events={store.mobilityBookings.map((m) => ({
            id: m.id,
            date: m.date,
            startHour: parseStartHour(m.timeSlot),
            timeLabel: m.timeSlot,
            title: m.tripTitle,
            meta: `${m.vehicleName} · ${m.driverName}`,
            done: m.done,
          }))}
          selectedEventId={selectedMobId}
          onSelectEvent={setSelectedMobId}
          onSlotClick={(hour) => {
            setMobTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedMobId(null);
          }}
          rightPanel={
            <>
              {selectedMobility && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedMobility.date} · {selectedMobility.timeSlot} ·{" "}
                        {selectedMobility.tripType}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedMobility.tripTitle}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteMobilityBooking(selectedMobility.id);
                        setSelectedMobId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus jadwal kendaraan"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                    <div>
                      <p className="text-muted-foreground">Kendaraan</p>
                      <p className="font-semibold text-foreground mt-0.5">
                        {selectedMobility.vehicleName}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Pengemudi</p>
                      <p className="font-semibold text-foreground mt-0.5">
                        {selectedMobility.driverName}
                      </p>
                    </div>
                    {selectedMobility.passengers && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground">Penumpang / Rute</p>
                        <p className="text-foreground mt-0.5">
                          {selectedMobility.passengers}
                        </p>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      store.toggleMobilityBooking(selectedMobility.id)
                    }
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedMobility.done
                      ? "Tandai Belum Selesai"
                      : "Tandai Perjalanan Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mobTitle.trim()) return;
                  const item: FamilyMobilityBooking = {
                    id: uid("mob"),
                    date: mobDate,
                    timeSlot: mobTime,
                    tripTitle: mobTitle.trim(),
                    vehicleName: mobVehicle.trim() || "Kendaraan Keluarga",
                    driverName: mobDriver.trim() || "Belum ditetapkan",
                    passengers: mobPassengers.trim(),
                    tripType: mobType,
                    done: false,
                  };
                  store.addMobilityBooking(item);
                  setSelectedMobId(item.id);
                  setMobTitle("");
                  setMobPassengers("");
                  setNotice("Jadwal penggunaan kendaraan berhasil ditambahkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Mobilitas &amp; Kendaraan ({mobDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Keperluan / Tujuan Perjalanan
                  </label>
                  <input
                    type="text"
                    value={mobTitle}
                    onChange={(e) => setMobTitle(e.target.value)}
                    placeholder="Contoh: Antar Sekolah & Les Sore"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam Berangkat
                    </label>
                    <input
                      type="time"
                      value={mobTime}
                      onChange={(e) => setMobTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jenis Agenda
                    </label>
                    <select
                      value={mobType}
                      onChange={(e) =>
                        setMobType(
                          e.target.value as FamilyMobilityBooking["tripType"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Antar-Jemput Sekolah">
                        Antar-Jemput Sekolah
                      </option>
                      <option value="Kerja & Komuter">Kerja &amp; Komuter</option>
                      <option value="Belanja & Urusan Rumah">
                        Belanja &amp; Urusan Rumah
                      </option>
                      <option value="Perjalanan Keluarga">
                        Perjalanan Keluarga
                      </option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kendaraan Dipakai
                    </label>
                    <input
                      type="text"
                      value={mobVehicle}
                      onChange={(e) => setMobVehicle(e.target.value)}
                      placeholder="Mobil / Motor"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Pengemudi
                    </label>
                    <input
                      type="text"
                      value={mobDriver}
                      onChange={(e) => setMobDriver(e.target.value)}
                      placeholder="Nama pengemudi"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Penumpang / Catatan Rute (opsional)
                  </label>
                  <input
                    type="text"
                    value={mobPassengers}
                    onChange={(e) => setMobPassengers(e.target.value)}
                    placeholder="Siapa yang diantar & lokasi tujuan"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal Kendaraan
                </button>
              </form>
            </>
          }
        />
      )}
    </div>
  );
}

export default FamilyCareMobilityApp;
