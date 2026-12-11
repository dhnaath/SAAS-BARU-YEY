import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  T03MasterDetailShell,
  T26CoursePlayer,
  T29ConfigShell,
  TemplateHeader,
} from "./TemplatePrimitives";

export type PersonalDigitalTechTab =
  | "security-audit"
  | "recovery-guide"
  | "privacy-audit"
  | "footprint-cleanup"
  | "data-protection-guide"
  | "quick-converters"
  | "utility-shortcuts";

interface PrivacyAuditItem {
  id: string;
  service: string;
  permissionScope: string;
  lastReviewed: string;
  actionTaken: string;
  status: "Needs Review" | "Hardened" | "Revoked";
}

interface FootprintItem {
  id: string;
  platform: string;
  accountHandle: string;
  targetAction:
    | "Hapus Akun"
    | "Nonaktifkan"
    | "Bersihkan Riwayat"
    | "Berhenti Langganan";
  done: boolean;
  notes: string;
}

interface UtilityPrefs {
  defaultCurrency: "IDR" | "USD" | "SGD" | "EUR";
  tempUnit: "C" | "F";
  defaultTimezone: "WIB (UTC+7)" | "WITA (UTC+8)" | "WIT (UTC+9)" | "UTC";
  decimalPlaces: number;
  favoriteConverter: "length" | "weight" | "temp" | "data" | "timezone";
}

interface PersonalDigitalTechState {
  completedSecurityIds: string[];
  completedRecoveryGuideIds: string[];
  completedDataGuideIds: string[];
  privacyAudits: PrivacyAuditItem[];
  footprintItems: FootprintItem[];
  utilityPrefs: UtilityPrefs;

  toggleSecurityCheck: (id: string) => void;
  resetSecurityChecks: () => void;
  toggleRecoveryGuideId: (id: string) => void;
  toggleDataGuideId: (id: string) => void;
  upsertPrivacyAudit: (item: PrivacyAuditItem) => void;
  deletePrivacyAudit: (id: string) => void;
  addFootprint: (item: FootprintItem) => void;
  toggleFootprint: (id: string) => void;
  deleteFootprint: (id: string) => void;
  updateUtilityPrefs: (prefs: UtilityPrefs) => void;
}

const DEFAULT_UTILITY_PREFS: UtilityPrefs = {
  defaultCurrency: "IDR",
  tempUnit: "C",
  defaultTimezone: "WIB (UTC+7)",
  decimalPlaces: 2,
  favoriteConverter: "length",
};

const usePersonalDigitalTechStore = create<PersonalDigitalTechState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      completedSecurityIds: [],
      completedRecoveryGuideIds: [],
      completedDataGuideIds: [],
      privacyAudits: [],
      footprintItems: [],
      utilityPrefs: DEFAULT_UTILITY_PREFS,

      toggleSecurityCheck: (id) =>
        set((s) => ({
          completedSecurityIds: s.completedSecurityIds.includes(id)
            ? s.completedSecurityIds.filter((x) => x !== id)
            : [...s.completedSecurityIds, id],
        })),
      resetSecurityChecks: () => set({ completedSecurityIds: [] }),
      toggleRecoveryGuideId: (id) =>
        set((s) => {
          const cur = s.completedRecoveryGuideIds ?? [];
          return {
            completedRecoveryGuideIds: cur.includes(id)
              ? cur.filter((x) => x !== id)
              : [...cur, id],
          };
        }),
      toggleDataGuideId: (id) =>
        set((s) => {
          const cur = s.completedDataGuideIds ?? [];
          return {
            completedDataGuideIds: cur.includes(id)
              ? cur.filter((x) => x !== id)
              : [...cur, id],
          };
        }),
      upsertPrivacyAudit: (item) =>
        set((s) => ({
          privacyAudits: s.privacyAudits.some((x) => x.id === item.id)
            ? s.privacyAudits.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.privacyAudits],
        })),
      deletePrivacyAudit: (id) =>
        set((s) => ({
          privacyAudits: s.privacyAudits.filter((x) => x.id !== id),
        })),
      addFootprint: (item) =>
        set((s) => ({ footprintItems: [item, ...s.footprintItems] })),
      toggleFootprint: (id) =>
        set((s) => ({
          footprintItems: s.footprintItems.map((f) =>
            f.id === id ? { ...f, done: !f.done } : f
          ),
        })),
      deleteFootprint: (id) =>
        set((s) => ({
          footprintItems: s.footprintItems.filter((x) => x.id !== id),
        })),
      updateUtilityPrefs: (utilityPrefs) => set({ utilityPrefs }),
    }),
    {
      name: "personal_digital_tech_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const SECURITY_CHECKLIST_ITEMS = [
  {
    id: "sec-1",
    group: "Autentikasi",
    title: "Aktifkan 2FA berbasis aplikasi autentikator / Passkey di email utama",
    detail: "Hindari SMS OTP sebagai metode utama bila aplikasi autentikator tersedia.",
  },
  {
    id: "sec-2",
    group: "Autentikasi",
    title: "Gunakan kata sandi unik (minimal 16 karakter) untuk akun perbankan & cloud",
    detail: "Pastikan tidak ada kata sandi yang dipakai ulang antar layanan.",
  },
  {
    id: "sec-3",
    group: "Perangkat",
    title: "Enkripsi penyimpanan penuh aktif pada laptop dan ponsel",
    detail: "FileVault / BitLocker / enkripsi bawaan perangkat dengan kunci layar kuat.",
  },
  {
    id: "sec-4",
    group: "Pemulihan",
    title: "Simpan kode pemulihan (recovery codes) secara luring di tempat aman",
    detail: "Jangan hanya menyimpannya di dalam akun email yang sama.",
  },
  {
    id: "sec-5",
    group: "Perangkat",
    title: "Perbarui sistem operasi, browser, dan aplikasi perbankan ke versi terbaru",
    detail: "Tambalan keamanan rutin menutup celah eksploitasi aktif.",
  },
  {
    id: "sec-6",
    group: "Pemulihan",
    title: "Tinjau perangkat masuk aktif dan cabut sesi yang tidak dikenali",
    detail: "Lakukan minimal setiap kuartal pada akun utama.",
  },
];

const RECOVERY_GUIDES = [
  {
    id: "rec-1",
    category: "Arsitektur Cadangan",
    title: "Prinsip Cadangan 3-2-1",
    summary:
      "Simpan 3 salinan data penting pada 2 media berbeda (mis. SSD terenkripsi + cloud terenkripsi), dengan minimal 1 salinan di luar lokasi rumah.",
    takeaway: "3 salinan · 2 media berbeda · 1 di luar lokasi (off-site)",
    steps: [
      "Identifikasi folder dokumen vital (identitas, akta, arsip keuangan).",
      "Jadwalkan sinkronisasi ke SSD eksternal terenkripsi dan penyimpanan awan terpisah.",
    ],
  },
  {
    id: "rec-2",
    category: "Akses Darurat",
    title: "Lembar Darurat Kode Pemulihan (Emergency Sheet)",
    summary:
      "Cetak kode pemulihan akun email utama & password manager di kertas tahan air, lalu simpan dalam map terkunci di rumah.",
    takeaway: "Jika perangkat hilang sekaligus, kode luring adalah satu-satunya jalan kembali",
    steps: [
      "Unduh 8–10 backup codes dari pengaturan keamanan email utama.",
      "Simpan di map fisik terkunci bersama dokumen pribadi utama.",
    ],
  },
  {
    id: "rec-3",
    category: "Verifikasi",
    title: "Uji Pemulihan Secara Berkala",
    summary:
      "Cadangan yang tidak pernah diuji tidak terjamin bisa dipulihkan. Lakukan simulasi buka arsip cadangan setidaknya 2 kali setahun.",
    takeaway: "Backup baru dianggap valid setelah pernah berhasil dibuka kembali",
    steps: [
      "Pilih satu berkas arsip acak setiap 6 bulan dan uji proses dekripsi/ekstraksi.",
      "Perbarui kata sandi arsip jika sudah usang atau sulit diingat.",
    ],
  },
  {
    id: "rec-4",
    category: "Kontinuitas",
    title: "Kontak Pemulihan Tepercaya",
    summary:
      "Tetapkan kontak waris/pemulihan resmi pada akun ekosistem utama agar akses tidak hilang permanen saat kondisi darurat.",
    takeaway: "Gunakan fitur resmi Inactive Account / Legacy Contact dari penyedia layanan",
    steps: [
      "Daftarkan 1 anggota keluarga inti sebagai kontak pemulihan resmi.",
      "Pastikan kontak tersebut memahami lokasi dokumen panduan darurat Anda.",
    ],
  },
];

const DATA_PROTECTION_GUIDES = [
  {
    id: "dp-1",
    category: "Minimalisasi",
    title: "Minimalisasi Data Pribadi",
    summary:
      "Hanya berikan NIK, nomor telepon, dan alamat lengkap pada layanan teregulasi yang benar-benar membutuhkannya.",
    takeaway: "Data yang tidak pernah dibagikan tidak akan pernah bocor",
    steps: [
      "Tolak pengisian kolom opsional saat mendaftar layanan baru.",
      "Gunakan nama tampilan umum untuk forum atau komunitas publik.",
    ],
  },
  {
    id: "dp-2",
    category: "Segmentasi",
    title: "Alias Email & Pemisahan Akun",
    summary:
      "Pisahkan email untuk perbankan/pemerintahan dengan email pendaftaran situs umum guna meredam risiko kebocoran data.",
    takeaway: "Pisahkan email finansial dari email belanja dan buletin",
    steps: [
      "Tentukan satu alamat email khusus layanan keuangan & identitas resmi.",
      "Gunakan alamat terpisah atau alias untuk pendaftaran situs umum.",
    ],
  },
  {
    id: "dp-3",
    category: "Izin Perangkat",
    title: "Audit Izin Lokasi, Kamera & Mikrofon",
    summary:
      "Setel izin lokasi ke 'Hanya saat aplikasi digunakan' dan matikan akses latar belakang untuk aplikasi yang tidak relevan.",
    takeaway: "Terapkan prinsip hak akses minimum (least privilege) pada ponsel Anda",
    steps: [
      "Buka pengaturan privasi ponsel dan periksa daftar aplikasi berizin 'Selalu' pada lokasi.",
      "Catat hasil tinjauan di Privacy Audit Workflow.",
    ],
  },
  {
    id: "dp-4",
    category: "Koneksi Pihak Ketiga",
    title: "Pembersihan Koneksi OAuth Pihak Ketiga",
    summary:
      "Cabut akses 'Masuk dengan Google/Apple/Sosial Media' pada aplikasi lama yang sudah tidak lagi dipakai.",
    takeaway: "Kurangi rantai ketergantungan akses antar aplikasi setiap kuartal",
    steps: [
      "Buka halaman Third-Party Connections pada akun utama Anda.",
      "Cabut token aplikasi yang sudah lebih dari 6 bulan tidak digunakan.",
    ],
  },
];

const TAB_META: Record<
  PersonalDigitalTechTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "security-audit": {
    title: "Security Audit Checklist",
    subtitle:
      "Panel kebijakan kebersihan keamanan akun (autentikasi, perangkat, pemulihan) dengan skor kesiapan langsung.",
    templateCode: "T29 Administration & Configuration",
  },
  "recovery-guide": {
    title: "Recovery Backup Guide",
    subtitle:
      "Modul panduan pengamanan kode pemulihan dan strategi cadangan 3-2-1 dengan pelacakan progres bacaan.",
    templateCode: "T26 Learning & Course Player",
  },
  "privacy-audit": {
    title: "Privacy Audit Workflow",
    subtitle:
      "Koleksi audit izin aplikasi & koneksi OAuth dengan filter status dan inspector tindakan perbaikan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "footprint-cleanup": {
    title: "Digital Footprint Cleanup",
    subtitle:
      "Antrean penutupan akun lama dan pembersihan jejak digital dengan pencarian, filter, dan inspector status.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "data-protection-guide": {
    title: "Data Protection Guide",
    subtitle:
      "Kurikulum praktik terbaik perlindungan data diri, alias email, dan pembatasan izin perangkat.",
    templateCode: "T26 Learning & Course Player",
  },
  "quick-converters": {
    title: "Personal Quick Converters",
    subtitle:
      "Input parameter konversi di kiri dengan hasil multi-satuan dan zona waktu real-time di kanan.",
    templateCode: "T07 Structured Form & Preview",
  },
  "utility-shortcuts": {
    title: "Utility Shortcuts Preferences",
    subtitle:
      "Pengaturan satuan bawaan, format mata uang, zona waktu, dan presisi konverter lengkap dengan reset default.",
    templateCode: "T29 Administration & Configuration",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface PersonalDigitalTechAppProps {
  activeTab: PersonalDigitalTechTab;
  onChangeTab: (tab: PersonalDigitalTechTab) => void;
  onBackToHub: () => void;
}

export function PersonalDigitalTechApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PersonalDigitalTechAppProps) {
  const store = usePersonalDigitalTechStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T29 Security Audit section
  const [secSection, setSecSection] = useState("ALL");

  // T03 Privacy audit state
  const [paSearch, setPaSearch] = useState("");
  const [paFilterStatus, setPaFilterStatus] = useState("ALL");
  const [selectedPaId, setSelectedPaId] = useState<string | null>(null);
  const [isCreatingPa, setIsCreatingPa] = useState(false);
  const [paService, setPaService] = useState("");
  const [paScope, setPaScope] = useState("");
  const [paAction, setPaAction] = useState("");

  // T03 Footprint cleanup state
  const [fpSearch, setFpSearch] = useState("");
  const [fpFilterDone, setFpFilterDone] = useState<"ALL" | "OPEN" | "DONE">("ALL");
  const [selectedFpId, setSelectedFpId] = useState<string | null>(null);
  const [isCreatingFp, setIsCreatingFp] = useState(false);
  const [fpPlatform, setFpPlatform] = useState("");
  const [fpHandle, setFpHandle] = useState("");
  const [fpAction, setFpAction] =
    useState<FootprintItem["targetAction"]>("Hapus Akun");
  const [fpNotes, setFpNotes] = useState("");

  // T07 Quick converter state
  const [convKind, setConvKind] = useState<UtilityPrefs["favoriteConverter"]>(
    store.utilityPrefs.favoriteConverter
  );
  const [convInput, setConvInput] = useState("100");
  const [convFromUnit, setConvFromUnit] = useState("km");
  const [tzHour, setTzHour] = useState("09:00");
  const [tzSourceOffset, setTzSourceOffset] = useState(7);

  // T29 Utility Shortcuts section
  const [prefSection, setPrefSection] = useState("units");

  const shellSections = useMemo(
    () => [
      {
        id: "security-audit",
        label: "Security Audit",
        active: activeTab === "security-audit",
        onSelect: () => onChangeTab("security-audit"),
      },
      {
        id: "recovery-guide",
        label: `Recovery Guide (${RECOVERY_GUIDES.length})`,
        active: activeTab === "recovery-guide",
        onSelect: () => onChangeTab("recovery-guide"),
      },
      {
        id: "privacy-audit",
        label: `Privacy Audit (${store.privacyAudits.length})`,
        active: activeTab === "privacy-audit",
        onSelect: () => onChangeTab("privacy-audit"),
      },
      {
        id: "footprint-cleanup",
        label: `Footprint Cleanup (${store.footprintItems.length})`,
        active: activeTab === "footprint-cleanup",
        onSelect: () => onChangeTab("footprint-cleanup"),
      },
      {
        id: "data-protection-guide",
        label: `Data Protection (${DATA_PROTECTION_GUIDES.length})`,
        active: activeTab === "data-protection-guide",
        onSelect: () => onChangeTab("data-protection-guide"),
      },
      {
        id: "quick-converters",
        label: "Quick Converters",
        active: activeTab === "quick-converters",
        onSelect: () => onChangeTab("quick-converters"),
      },
      {
        id: "utility-shortcuts",
        label: "Utility Preferences",
        active: activeTab === "utility-shortcuts",
        onSelect: () => onChangeTab("utility-shortcuts"),
      },
    ],
    [
      activeTab,
      store.privacyAudits.length,
      store.footprintItems.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "security-audit", label: "Security Audit" },
      { id: "recovery-guide", label: "Recovery Guide" },
      { id: "privacy-audit", label: "Privacy Audit", count: store.privacyAudits.length },
      { id: "footprint-cleanup", label: "Footprint", count: store.footprintItems.length },
      { id: "data-protection-guide", label: "Data Guide" },
      { id: "quick-converters", label: "Converters" },
      { id: "utility-shortcuts", label: "Preferences" },
    ],
    [store.privacyAudits.length, store.footprintItems.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      completedSecurityIds: store.completedSecurityIds,
      privacyAudits: store.privacyAudits,
      footprintItems: store.footprintItems,
      utilityPrefs: store.utilityPrefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-digital-tech-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const decimals = store.utilityPrefs.decimalPlaces;
  const numVal = Number(convInput) || 0;

  const converterOutputs = useMemo(() => {
    const fmt = (v: number) =>
      Number.isFinite(v)
        ? v.toLocaleString("id-ID", { maximumFractionDigits: decimals })
        : "0";

    if (convKind === "length") {
      const meters =
        convFromUnit === "km"
          ? numVal * 1000
          : convFromUnit === "mi"
            ? numVal * 1609.344
            : convFromUnit === "ft"
              ? numVal * 0.3048
              : convFromUnit === "cm"
                ? numVal / 100
                : numVal;
      return [
        { label: "Meter (m)", value: fmt(meters) },
        { label: "Kilometer (km)", value: fmt(meters / 1000) },
        { label: "Sentimeter (cm)", value: fmt(meters * 100) },
        { label: "Mil (mi)", value: fmt(meters / 1609.344) },
        { label: "Kaki (ft)", value: fmt(meters / 0.3048) },
      ];
    }

    if (convKind === "weight") {
      const kg =
        convFromUnit === "g"
          ? numVal / 1000
          : convFromUnit === "lb"
            ? numVal * 0.45359237
            : convFromUnit === "oz"
              ? numVal * 0.0283495
              : numVal;
      return [
        { label: "Kilogram (kg)", value: fmt(kg) },
        { label: "Gram (g)", value: fmt(kg * 1000) },
        { label: "Pound (lb)", value: fmt(kg / 0.45359237) },
        { label: "Ounce (oz)", value: fmt(kg / 0.0283495) },
      ];
    }

    if (convKind === "temp") {
      const c =
        convFromUnit === "F"
          ? ((numVal - 32) * 5) / 9
          : convFromUnit === "K"
            ? numVal - 273.15
            : numVal;
      return [
        { label: "Celsius (°C)", value: fmt(c) },
        { label: "Fahrenheit (°F)", value: fmt((c * 9) / 5 + 32) },
        { label: "Kelvin (K)", value: fmt(c + 273.15) },
      ];
    }

    if (convKind === "data") {
      const mb =
        convFromUnit === "GB"
          ? numVal * 1024
          : convFromUnit === "TB"
            ? numVal * 1024 * 1024
            : convFromUnit === "KB"
              ? numVal / 1024
              : numVal;
      return [
        { label: "Kilobyte (KB)", value: fmt(mb * 1024) },
        { label: "Megabyte (MB)", value: fmt(mb) },
        { label: "Gigabyte (GB)", value: fmt(mb / 1024) },
        { label: "Terabyte (TB)", value: fmt(mb / (1024 * 1024)) },
      ];
    }

    const [hhRaw, mmRaw] = tzHour.split(":");
    const baseMin = (Number(hhRaw) || 0) * 60 + (Number(mmRaw) || 0);
    const utcMin = baseMin - tzSourceOffset * 60;
    const zones = [
      { label: "WIB (UTC+7)", offset: 7 },
      { label: "WITA / SGT (UTC+8)", offset: 8 },
      { label: "WIT / JST (UTC+9)", offset: 9 },
      { label: "UTC / GMT (UTC+0)", offset: 0 },
      { label: "US Eastern (UTC-5)", offset: -5 },
    ];
    return zones.map((z) => {
      const total = (((utcMin + z.offset * 60) % 1440) + 1440) % 1440;
      const h = String(Math.floor(total / 60)).padStart(2, "0");
      const m = String(total % 60).padStart(2, "0");
      return { label: z.label, value: `${h}:${m}` };
    });
  }, [convKind, convFromUnit, numVal, decimals, tzHour, tzSourceOffset]);

  const filteredPrivacy = useMemo(() => {
    const q = paSearch.trim().toLowerCase();
    return store.privacyAudits.filter((p) => {
      if (paFilterStatus !== "ALL" && p.status !== paFilterStatus) return false;
      if (!q) return true;
      return (
        p.service.toLowerCase().includes(q) ||
        p.permissionScope.toLowerCase().includes(q) ||
        p.actionTaken.toLowerCase().includes(q)
      );
    });
  }, [store.privacyAudits, paSearch, paFilterStatus]);

  const filteredFootprint = useMemo(() => {
    const q = fpSearch.trim().toLowerCase();
    return store.footprintItems.filter((f) => {
      if (fpFilterDone === "OPEN" && f.done) return false;
      if (fpFilterDone === "DONE" && !f.done) return false;
      if (!q) return true;
      return (
        f.platform.toLowerCase().includes(q) ||
        f.accountHandle.toLowerCase().includes(q) ||
        f.targetAction.toLowerCase().includes(q)
      );
    });
  }, [store.footprintItems, fpSearch, fpFilterDone]);

  const visibleSecurityItems = useMemo(
    () =>
      secSection === "ALL"
        ? SECURITY_CHECKLIST_ITEMS
        : SECURITY_CHECKLIST_ITEMS.filter((i) => i.group === secSection),
    [secSection]
  );

  const heading = TAB_META[activeTab];
  const secScore = Math.round(
    (store.completedSecurityIds.length / SECURITY_CHECKLIST_ITEMS.length) * 100
  );

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PersonalDigitalTechTab)}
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
            title="Ekspor JSON Security & Utilities"
            aria-label="Ekspor JSON Security & Utilities"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Security, Privacy & Utilities"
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

      {/* TAB 1: SECURITY AUDIT CHECKLIST (T29 Administration & Configuration) */}
      {activeTab === "security-audit" && (
        <T29ConfigShell
          sections={[
            {
              id: "ALL",
              label: "Semua Kontrol Keamanan",
              desc: `${store.completedSecurityIds.length}/${SECURITY_CHECKLIST_ITEMS.length} terverifikasi (${secScore}%)`,
            },
            {
              id: "Autentikasi",
              label: "Autentikasi & Sandi",
              desc: "2FA, Passkey, dan kata sandi unik",
            },
            {
              id: "Perangkat",
              label: "Enkripsi & Pembaruan Perangkat",
              desc: "FileVault/BitLocker & patch OS",
            },
            {
              id: "Pemulihan",
              label: "Pemulihan & Sesi Aktif",
              desc: "Recovery codes luring & audit sesi",
            },
          ]}
          activeSectionId={secSection}
          onSelectSection={setSecSection}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="size-7 text-primary shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">
                  Skor Kebersihan Keamanan Akun
                </p>
                <p className="text-xl font-bold tabular-nums text-foreground">
                  {secScore}% ({store.completedSecurityIds.length}/
                  {SECURITY_CHECKLIST_ITEMS.length})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                store.resetSecurityChecks();
                setNotice("Status audit keamanan direset ke nilai awal (0%).");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              Reset Audit
            </button>
          </div>

          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${secScore}%` }}
            />
          </div>

          <div className="divide-y divide-border">
            {visibleSecurityItems.map((item) => {
              const checked = store.completedSecurityIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => store.toggleSecurityCheck(item.id)}
                  className="w-full text-left py-4 first:pt-1 last:pb-0 flex items-start gap-3 hover:bg-muted/20 transition-colors cursor-pointer"
                >
                  {checked ? (
                    <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        checked
                          ? "line-through text-muted-foreground"
                          : "text-foreground"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.group} · {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </T29ConfigShell>
      )}

      {/* TAB 2: RECOVERY BACKUP GUIDE (T26 Learning & Course Player) */}
      {activeTab === "recovery-guide" && (
        <T26CoursePlayer
          lessons={RECOVERY_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Cek Security Audit",
            onAction: () => onChangeTab("security-audit"),
          }))}
          completedIds={store.completedRecoveryGuideIds ?? []}
          onToggleComplete={store.toggleRecoveryGuideId}
        />
      )}

      {/* TAB 3: PRIVACY AUDIT WORKFLOW (T03 Collection & Master-Detail) */}
      {activeTab === "privacy-audit" && (
        <T03MasterDetailShell
          items={filteredPrivacy}
          selectedId={selectedPaId}
          onSelect={(id) => {
            setIsCreatingPa(false);
            setSelectedPaId(id);
          }}
          searchQuery={paSearch}
          onSearchChange={setPaSearch}
          searchPlaceholder="Cari aplikasi, cakupan izin, atau tindakan..."
          filterSlot={
            <select
              value={paFilterStatus}
              onChange={(e) => setPaFilterStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Status</option>
              <option value="Needs Review">Needs Review</option>
              <option value="Hardened">Hardened</option>
              <option value="Revoked">Revoked</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingPa(true);
            setSelectedPaId(null);
          }}
          newLabel="Catat Audit Privasi"
          emptyTitle="Belum ada catatan audit privasi"
          emptyDesc="Catat aplikasi atau layanan pihak ketiga yang ingin Anda tinjau izin lokasinya, kontak, atau akses OAuth-nya."
          isCreating={isCreatingPa}
          renderRow={(p) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {p.service}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums truncate">
                  {p.permissionScope} · Ditinjau {p.lastReviewed}
                </p>
              </div>
              <span
                className={`text-xs font-semibold shrink-0 ${
                  p.status === "Hardened" || p.status === "Revoked"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {p.status}
              </span>
            </div>
          )}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {p.service}
                </h3>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  Terakhir ditinjau {p.lastReviewed}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3 text-xs">
                <p className="text-[11px] text-muted-foreground">
                  Cakupan Izin / Data
                </p>
                <p className="font-medium text-foreground mt-0.5">
                  {p.permissionScope}
                </p>
              </div>
              {p.actionTaken && (
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3 text-xs">
                  <p className="text-[11px] text-muted-foreground">
                    Tindakan Perbaikan
                  </p>
                  <p className="text-foreground mt-0.5">{p.actionTaken}</p>
                </div>
              )}
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Perbarui Status
                </label>
                <select
                  value={p.status}
                  onChange={(e) =>
                    store.upsertPrivacyAudit({
                      ...p,
                      status: e.target.value as PrivacyAuditItem["status"],
                      lastReviewed: todayIso(),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Needs Review">Needs Review</option>
                  <option value="Hardened">Hardened</option>
                  <option value="Revoked">Revoked</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deletePrivacyAudit(p.id);
                  setSelectedPaId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Catatan
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!paService.trim()) return;
                const nextId = `pa-${Date.now()}`;
                store.upsertPrivacyAudit({
                  id: nextId,
                  service: paService.trim(),
                  permissionScope: paScope.trim() || "Izin umum & lokasi",
                  lastReviewed: todayIso(),
                  actionTaken: paAction.trim(),
                  status: "Needs Review",
                });
                setPaService("");
                setPaScope("");
                setPaAction("");
                setIsCreatingPa(false);
                setSelectedPaId(nextId);
                setNotice("Layanan ditambahkan ke Privacy Audit Workflow.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Audit Privasi Aplikasi
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Aplikasi / Layanan
                </label>
                <input
                  type="text"
                  value={paService}
                  onChange={(e) => setPaService(e.target.value)}
                  placeholder="Contoh: Aplikasi e-commerce / media sosial"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Cakupan Izin / Data
                </label>
                <input
                  type="text"
                  value={paScope}
                  onChange={(e) => setPaScope(e.target.value)}
                  placeholder="Lokasi, kontak, iklan personalisasi"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tindakan Perbaikan
                </label>
                <input
                  type="text"
                  value={paAction}
                  onChange={(e) => setPaAction(e.target.value)}
                  placeholder="Matikan pelacakan iklan & akses kontak"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Audit
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingPa(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: DIGITAL FOOTPRINT CLEANUP (T03 Collection & Master-Detail) */}
      {activeTab === "footprint-cleanup" && (
        <T03MasterDetailShell
          items={filteredFootprint}
          selectedId={selectedFpId}
          onSelect={(id) => {
            setIsCreatingFp(false);
            setSelectedFpId(id);
          }}
          searchQuery={fpSearch}
          onSearchChange={setFpSearch}
          searchPlaceholder="Cari platform, akun, atau aksi..."
          filterSlot={
            <select
              value={fpFilterDone}
              onChange={(e) =>
                setFpFilterDone(e.target.value as "ALL" | "OPEN" | "DONE")
              }
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Antrean</option>
              <option value="OPEN">Belum Dibersihkan</option>
              <option value="DONE">Selesai</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingFp(true);
            setSelectedFpId(null);
          }}
          newLabel="Tambah Antrean"
          emptyTitle="Belum ada target pembersihan"
          emptyDesc="Masukkan akun lama, forum tidak terpakai, atau buletin yang ingin Anda bersihkan."
          isCreating={isCreatingFp}
          renderRow={(f) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {f.done ? (
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="size-4 text-muted-foreground shrink-0" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium truncate ${
                      f.done
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
                    }`}
                  >
                    {f.platform}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {f.targetAction}
                    {f.accountHandle ? ` · ${f.accountHandle}` : ""}
                  </p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">
                {f.done ? "Selesai" : "Antre"}
              </span>
            </div>
          )}
          renderInspector={(f) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {f.platform}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {f.targetAction}
                  {f.accountHandle ? ` · ${f.accountHandle}` : ""}
                </p>
              </div>
              {f.notes && (
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3 text-xs text-foreground">
                  {f.notes}
                </div>
              )}
              <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => store.toggleFootprint(f.id)}
                  className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  {f.done ? "Tandai Belum Selesai" : "Tandai Selesai"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteFootprint(f.id);
                    setSelectedFpId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fpPlatform.trim()) return;
                const nextId = `fp-${Date.now()}`;
                store.addFootprint({
                  id: nextId,
                  platform: fpPlatform.trim(),
                  accountHandle: fpHandle.trim(),
                  targetAction: fpAction,
                  done: false,
                  notes: fpNotes.trim(),
                });
                setFpPlatform("");
                setFpHandle("");
                setFpNotes("");
                setIsCreatingFp(false);
                setSelectedFpId(nextId);
                setNotice("Target pembersihan jejak digital ditambahkan.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Antrean Pembersihan Jejak Digital
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Situs / Platform
                </label>
                <input
                  type="text"
                  value={fpPlatform}
                  onChange={(e) => setFpPlatform(e.target.value)}
                  placeholder="Contoh: Forum lama / buletin tidak dibaca"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Email / Username
                  </label>
                  <input
                    type="text"
                    value={fpHandle}
                    onChange={(e) => setFpHandle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Aksi
                  </label>
                  <select
                    value={fpAction}
                    onChange={(e) =>
                      setFpAction(
                        e.target.value as FootprintItem["targetAction"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Hapus Akun">Hapus Akun</option>
                    <option value="Nonaktifkan">Nonaktifkan</option>
                    <option value="Bersihkan Riwayat">Bersihkan Riwayat</option>
                    <option value="Berhenti Langganan">
                      Berhenti Langganan
                    </option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <input
                  type="text"
                  value={fpNotes}
                  onChange={(e) => setFpNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Tambah ke Antrean
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingFp(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: DATA PROTECTION GUIDE (T26 Learning & Course Player) */}
      {activeTab === "data-protection-guide" && (
        <T26CoursePlayer
          lessons={DATA_PROTECTION_GUIDES.map((g) => ({
            ...g,
            actionLabel: "Buka Privacy Audit",
            onAction: () => onChangeTab("privacy-audit"),
          }))}
          completedIds={store.completedDataGuideIds ?? []}
          onToggleComplete={store.toggleDataGuideId}
        />
      )}

      {/* TAB 6: PERSONAL QUICK CONVERTERS (T07 Structured Form & Preview) */}
      {activeTab === "quick-converters" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-border/60 pb-3">
              <Calculator className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Konversi Cepat
              </h2>
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Jenis Konversi
              </label>
              <select
                value={convKind}
                onChange={(e) => {
                  const next = e.target
                    .value as UtilityPrefs["favoriteConverter"];
                  setConvKind(next);
                  if (next === "length") setConvFromUnit("km");
                  if (next === "weight") setConvFromUnit("kg");
                  if (next === "temp")
                    setConvFromUnit(store.utilityPrefs.tempUnit);
                  if (next === "data") setConvFromUnit("GB");
                }}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              >
                <option value="length">Panjang (m / km / mil / ft)</option>
                <option value="weight">Berat (kg / g / lb / oz)</option>
                <option value="temp">Suhu (°C / °F / K)</option>
                <option value="data">Ukuran Data (KB / MB / GB / TB)</option>
                <option value="timezone">
                  Zona Waktu (WIB / WITA / WIT / UTC / EST)
                </option>
              </select>
            </div>

            {convKind === "timezone" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jam Sumber
                  </label>
                  <input
                    type="time"
                    value={tzHour}
                    onChange={(e) => setTzHour(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Zona Sumber
                  </label>
                  <select
                    value={tzSourceOffset}
                    onChange={(e) => setTzSourceOffset(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value={7}>WIB (UTC+7)</option>
                    <option value={8}>WITA / SGT (UTC+8)</option>
                    <option value={9}>WIT / JST (UTC+9)</option>
                    <option value={0}>UTC / GMT</option>
                    <option value={-5}>US Eastern (UTC-5)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nilai Input
                  </label>
                  <input
                    type="number"
                    value={convInput}
                    onChange={(e) => setConvInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Satuan Asal
                  </label>
                  <select
                    value={convFromUnit}
                    onChange={(e) => setConvFromUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {convKind === "length" && (
                      <>
                        <option value="km">km</option>
                        <option value="m">m</option>
                        <option value="cm">cm</option>
                        <option value="mi">mi</option>
                        <option value="ft">ft</option>
                      </>
                    )}
                    {convKind === "weight" && (
                      <>
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="lb">lb</option>
                        <option value="oz">oz</option>
                      </>
                    )}
                    {convKind === "temp" && (
                      <>
                        <option value="C">°C</option>
                        <option value="F">°F</option>
                        <option value="K">K</option>
                      </>
                    )}
                    {convKind === "data" && (
                      <>
                        <option value="KB">KB</option>
                        <option value="MB">MB</option>
                        <option value="GB">GB</option>
                        <option value="TB">TB</option>
                      </>
                    )}
                  </select>
                </div>
              </div>
            )}

            <p className="text-[11px] text-muted-foreground pt-2 border-t border-border/60 tabular-nums">
              Presisi aktif: {decimals} desimal · Ubah di tab Utility Preferences
            </p>
          </div>

          <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-sm font-semibold text-foreground">
                Pratinjau Hasil Konversi Real-Time
              </h3>
              <span className="text-xs text-muted-foreground tabular-nums">
                {convKind === "timezone"
                  ? `${tzHour} (UTC${tzSourceOffset >= 0 ? "+" : ""}${tzSourceOffset})`
                  : `${convInput || 0} ${convFromUnit}`}
              </span>
            </div>
            <div className="divide-y divide-border">
              {converterOutputs.map((row) => (
                <div
                  key={row.label}
                  className="py-3.5 flex items-center justify-between text-sm"
                >
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 7: UTILITY SHORTCUTS PREFERENCES (T29 Administration & Configuration) */}
      {activeTab === "utility-shortcuts" && (
        <T29ConfigShell
          sections={[
            {
              id: "units",
              label: "Regional & Satuan Bawaan",
              desc: "Mata uang acuan, suhu, dan zona waktu",
            },
            {
              id: "converter",
              label: "Konverter & Presisi",
              desc: "Desimal hasil, pintasan default, dan reset bawaan",
            },
          ]}
          activeSectionId={prefSection}
          onSelectSection={setPrefSection}
        >
          {prefSection === "units" ? (
            <div className="space-y-4">
              <div className="border-b border-border/60 pb-3">
                <h2 className="text-base font-semibold text-foreground">
                  Regional &amp; Satuan Bawaan
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nilai default sistem: IDR · Celsius (°C) · WIB (UTC+7).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Mata Uang Acuan
                  </label>
                  <select
                    value={store.utilityPrefs.defaultCurrency}
                    onChange={(e) =>
                      store.updateUtilityPrefs({
                        ...store.utilityPrefs,
                        defaultCurrency: e.target
                          .value as UtilityPrefs["defaultCurrency"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="IDR">IDR (Rupiah)</option>
                    <option value="USD">USD</option>
                    <option value="SGD">SGD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Satuan Suhu Bawaan
                  </label>
                  <select
                    value={store.utilityPrefs.tempUnit}
                    onChange={(e) =>
                      store.updateUtilityPrefs({
                        ...store.utilityPrefs,
                        tempUnit: e.target.value as UtilityPrefs["tempUnit"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="C">Celsius (°C)</option>
                    <option value="F">Fahrenheit (°F)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-muted-foreground mb-1">
                    Zona Waktu Acuan
                  </label>
                  <select
                    value={store.utilityPrefs.defaultTimezone}
                    onChange={(e) =>
                      store.updateUtilityPrefs({
                        ...store.utilityPrefs,
                        defaultTimezone: e.target
                          .value as UtilityPrefs["defaultTimezone"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="WIB (UTC+7)">WIB (UTC+7)</option>
                    <option value="WITA (UTC+8)">WITA (UTC+8)</option>
                    <option value="WIT (UTC+9)">WIT (UTC+9)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-border/60 pb-3">
                <h2 className="text-base font-semibold text-foreground">
                  Konverter &amp; Presisi
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nilai default sistem: 2 angka desimal · Konverter Panjang.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Presisi Desimal Konverter (0–6)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={store.utilityPrefs.decimalPlaces}
                    onChange={(e) =>
                      store.updateUtilityPrefs({
                        ...store.utilityPrefs,
                        decimalPlaces: Math.min(
                          6,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Konverter Default
                  </label>
                  <select
                    value={store.utilityPrefs.favoriteConverter}
                    onChange={(e) => {
                      const next = e.target
                        .value as UtilityPrefs["favoriteConverter"];
                      store.updateUtilityPrefs({
                        ...store.utilityPrefs,
                        favoriteConverter: next,
                      });
                      setConvKind(next);
                      setNotice("Preferensi utilitas pribadi disimpan secara lokal.");
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="length">Panjang</option>
                    <option value="weight">Berat</option>
                    <option value="temp">Suhu</option>
                    <option value="data">Ukuran Data</option>
                    <option value="timezone">Zona Waktu</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.updateUtilityPrefs(DEFAULT_UTILITY_PREFS);
                    setConvKind(DEFAULT_UTILITY_PREFS.favoriteConverter);
                    setNotice("Preferensi utilitas dikembalikan ke nilai bawaan.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  Pulihkan Nilai Bawaan
                </button>
              </div>
            </div>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}

export default PersonalDigitalTechApp;
