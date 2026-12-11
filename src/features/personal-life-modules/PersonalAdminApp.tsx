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
  HeartPulse,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T03MasterDetailShell,
  T05CalendarGrid,
  T26CoursePlayer,
  T29ConfigShell,
  TemplateHeader,
  parseStartHour,
} from "./TemplatePrimitives";

export type PersonalAdminTab =
  | "id-registry"
  | "renewal-reminder"
  | "admin-checklist"
  | "personal-schedule"
  | "time-blocking"
  | "appointment-reminder"
  | "milestone-log"
  | "medical-card"
  | "archive-settings";

interface PersonalDoc {
  id: string;
  docType: string;
  title: string;
  referenceNo: string;
  issuer: string;
  expiryDate: string;
  leadDays: number;
  notes: string;
}

interface ScheduleItem {
  id: string;
  date: string;
  timeRange: string;
  title: string;
  category: string;
  location: string;
  remindMinutesBefore: number;
  done: boolean;
}

interface MilestoneRecord {
  id: string;
  date: string;
  category: string;
  title: string;
  details: string;
}

interface EmergencyMedicalCard {
  fullName: string;
  bloodType: string;
  allergies: string;
  medicalConditions: string;
  medications: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  preferredHospital: string;
  insuranceNote: string;
}

interface ArchiveSettings {
  retentionYears: number;
  defaultLeadDays: number;
  defaultReminderMin: number;
  autoSortByDate: boolean;
}

interface PersonalAdminState {
  documents: PersonalDoc[];
  schedules: ScheduleItem[];
  milestones: MilestoneRecord[];
  completedAdminSteps: string[];
  medicalCard: EmergencyMedicalCard;
  archiveSettings: ArchiveSettings;

  addDocument: (item: PersonalDoc) => void;
  deleteDocument: (id: string) => void;
  addSchedule: (item: ScheduleItem) => void;
  toggleSchedule: (id: string) => void;
  deleteSchedule: (id: string) => void;
  addMilestone: (item: MilestoneRecord) => void;
  deleteMilestone: (id: string) => void;
  toggleAdminStep: (key: string) => void;
  updateMedicalCard: (card: EmergencyMedicalCard) => void;
  updateArchiveSettings: (settings: ArchiveSettings) => void;
  clearAllAdminData: () => void;
}

const EMPTY_MEDICAL_CARD: EmergencyMedicalCard = {
  fullName: "",
  bloodType: "",
  allergies: "",
  medicalConditions: "",
  medications: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  preferredHospital: "",
  insuranceNote: "",
};

const DEFAULT_ARCHIVE_SETTINGS: ArchiveSettings = {
  retentionYears: 5,
  defaultLeadDays: 60,
  defaultReminderMin: 30,
  autoSortByDate: true,
};

const usePersonalAdminStore = create<PersonalAdminState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      documents: [],
      schedules: [],
      milestones: [],
      completedAdminSteps: [],
      medicalCard: EMPTY_MEDICAL_CARD,
      archiveSettings: DEFAULT_ARCHIVE_SETTINGS,

      addDocument: (item) => set((s) => ({ documents: [item, ...s.documents] })),
      deleteDocument: (id) =>
        set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),
      addSchedule: (item) => set((s) => ({ schedules: [item, ...s.schedules] })),
      toggleSchedule: (id) =>
        set((s) => ({
          schedules: s.schedules.map((sc) =>
            sc.id === id ? { ...sc, done: !sc.done } : sc
          ),
        })),
      deleteSchedule: (id) =>
        set((s) => ({ schedules: s.schedules.filter((sc) => sc.id !== id) })),
      addMilestone: (item) => set((s) => ({ milestones: [item, ...s.milestones] })),
      deleteMilestone: (id) =>
        set((s) => ({ milestones: s.milestones.filter((m) => m.id !== id) })),
      toggleAdminStep: (key) =>
        set((s) => ({
          completedAdminSteps: s.completedAdminSteps.includes(key)
            ? s.completedAdminSteps.filter((k) => k !== key)
            : [...s.completedAdminSteps, key],
        })),
      updateMedicalCard: (medicalCard) => set({ medicalCard }),
      updateArchiveSettings: (archiveSettings) => set({ archiveSettings }),
      clearAllAdminData: () =>
        set({
          documents: [],
          schedules: [],
          milestones: [],
          completedAdminSteps: [],
          medicalCard: EMPTY_MEDICAL_CARD,
        }),
    }),
    {
      name: "personal_admin_records_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const ADMIN_CHECKLISTS = [
  {
    id: "chk-passport",
    category: "Identitas & Perjalanan",
    title: "Perpanjangan Paspor Pribadi",
    summary:
      "Alur standar persiapan berkas hingga penyimpanan bukti layanan perpanjangan paspor.",
    takeaway: "Ajukan perpanjangan minimal 6 bulan sebelum tanggal kedaluwarsa.",
    steps: [
      "Siapkan e-KTP asli dan salinan",
      "Siapkan Kartu Keluarga & akta kelahiran / ijazah",
      "Siapkan paspor lama asli",
      "Daftar antrean online pada aplikasi resmi imigrasi",
      "Simpan bukti bayar PNBP dan jadwal wawancara",
    ],
  },
  {
    id: "chk-tax",
    category: "Administrasi Fiskal",
    title: "Pelaporan Pajak Tahunan Orang Pribadi",
    summary:
      "Daftar persiapan dokumen penghasilan, harta, dan bukti potong untuk pelaporan SPT Tahunan.",
    takeaway: "Simpan Bukti Penerimaan Elektronik (BPE) di arsip pribadi minimal 5 tahun.",
    steps: [
      "Kumpulkan bukti potong penghasilan (1721-A1/A2 atau catatan usaha)",
      "Rekap daftar aset akhir tahun dan kewajiban berjalan",
      "Periksa EFIN / akses portal pelaporan aktif",
      "Isi dan verifikasi formulir SPT Tahunan",
      "Unduh dan arsipkan Bukti Penerimaan Elektronik (BPE)",
    ],
  },
  {
    id: "chk-sim",
    category: "Mobilitas",
    title: "Perpanjangan SIM & STNK Pribadi",
    summary:
      "Checklist kelengkapan perpanjangan izin mengemudi dan pajak kendaraan sebelum jatuh tempo.",
    takeaway: "Jangan melewati tanggal masa berlaku SIM agar tidak perlu ujian ulang dari awal.",
    steps: [
      "Periksa masa berlaku minimal 30 hari sebelum jatuh tempo",
      "Siapkan KTP, SIM/STNK asli, serta hasil tes kesehatan & psikologi",
      "Lakukan pengajuan layanan online atau gerai terdekat",
      "Perbarui tanggal masa berlaku pada ID Certificate Registry",
    ],
  },
];

const TIME_BLOCK_TEMPLATES = [
  {
    id: "tb-maker",
    title: "Maker Deep Work Day",
    desc: "Blok fokus panjang pagi hari, koordinasi siang, evaluasi sore.",
    blocks: [
      { timeRange: "08:00 - 10:30", title: "Deep Work Blok 1 (Prioritas Utama)", category: "Fokus" },
      { timeRange: "11:00 - 12:00", title: "Komunikasi & Administrasi Ringan", category: "Admin" },
      { timeRange: "13:30 - 15:30", title: "Deep Work Blok 2 (Eksekusi)", category: "Fokus" },
      { timeRange: "16:00 - 16:30", title: "Tutup Hari & Rencana Esok", category: "Refleksi" },
    ],
  },
  {
    id: "tb-balanced",
    title: "Balanced Personal Rhythm",
    desc: "Keseimbangan kerja, kesehatan fisik, dan waktu pribadi.",
    blocks: [
      { timeRange: "06:30 - 07:30", title: "Olahraga Ringan & Persiapan Pagi", category: "Kesehatan" },
      { timeRange: "09:00 - 12:00", title: "Blok Pekerjaan Inti", category: "Komitmen" },
      { timeRange: "13:30 - 16:30", title: "Kolaborasi & Tindak Lanjut", category: "Komitmen" },
      { timeRange: "19:30 - 20:30", title: "Belajar Mandiri / Membaca", category: "Pribadi" },
    ],
  },
  {
    id: "tb-weekend",
    title: "Weekend Reset & Admin",
    desc: "Penataan rumah, keuangan, dan persiapan pekan baru.",
    blocks: [
      { timeRange: "08:30 - 10:00", title: "Rekap Keuangan & Tagihan Pribadi", category: "Admin" },
      { timeRange: "10:30 - 12:00", title: "Belanja Kebutuhan & Penataan Ruang", category: "Pribadi" },
      { timeRange: "16:00 - 17:00", title: "Perencanaan Agenda Pekan Depan", category: "Refleksi" },
    ],
  },
];

const TAB_META: Record<
  PersonalAdminTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "id-registry": {
    title: "ID Certificate Registry",
    subtitle:
      "Koleksi dokumen identitas dan sertifikat pribadi dengan pencarian cepat serta panel inspector rincian.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "renewal-reminder": {
    title: "Document Renewal Reminder",
    subtitle:
      "Daftar jatuh tempo perpanjangan dokumen terurut menurut urgensi beserta inspector ambang pengingat.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "admin-checklist": {
    title: "Admin Checklist Guide",
    subtitle:
      "Panduan prosedur administrasi pribadi berurutan lengkap dengan status penyelesaian tiap prosedur.",
    templateCode: "T26 Learning & Course Player",
  },
  "personal-schedule": {
    title: "Personal Schedule",
    subtitle:
      "Grid jadwal slot jam harian untuk menempatkan komitmen pribadi dan melihat rincian agenda.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "time-blocking": {
    title: "Time Blocking Template",
    subtitle:
      "Pola pembagian blok waktu harian siap pakai yang dapat langsung diterapkan ke Personal Schedule.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "appointment-reminder": {
    title: "Personal Appointment Reminder",
    subtitle:
      "Pantauan komitmen aktif yang belum selesai beserta kontrol cepat untuk menandai tuntas.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "milestone-log": {
    title: "Milestone Log",
    subtitle:
      "Editor arsip peristiwa penting pribadi dengan daftar kronologis di panel samping.",
    templateCode: "T02 Document & Content Editor",
  },
  "medical-card": {
    title: "Emergency Medical Card",
    subtitle:
      "Formulir terstruktur data medis darurat (ICE) dengan pratinjau kartu langsung di sebelah kanan.",
    templateCode: "T07 Structured Form & Preview",
  },
  "archive-settings": {
    title: "Personal Archive Settings",
    subtitle:
      "Konfigurasi retensi arsip, ambang pengingat bawaan, cadangan JSON, dan pembersihan data lokal.",
    templateCode: "T29 Administration & Configuration",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

interface PersonalAdminAppProps {
  activeTab: PersonalAdminTab;
  onChangeTab: (tab: PersonalAdminTab) => void;
  onBackToHub: () => void;
}

export function PersonalAdminApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PersonalAdminAppProps) {
  const store = usePersonalAdminStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [configSection, setConfigSection] = useState("retention");

  // T03 Document registry state
  const [docSearch, setDocSearch] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState("ALL");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [creatingDoc, setCreatingDoc] = useState(false);
  const [docType, setDocType] = useState("KTP / Identitas");
  const [docTitle, setDocTitle] = useState("");
  const [docRef, setDocRef] = useState("");
  const [docIssuer, setDocIssuer] = useState("");
  const [docExpiry, setDocExpiry] = useState("");
  const [docLeadDays, setDocLeadDays] = useState(store.archiveSettings.defaultLeadDays);
  const [docNotes, setDocNotes] = useState("");

  // T05 Schedule state
  const [schDate, setSchDate] = useState(todayIso());
  const [selectedSchId, setSelectedSchId] = useState<string | null>(null);
  const [schTime, setSchTime] = useState("09:00 - 10:00");
  const [schTitle, setSchTitle] = useState("");
  const [schCat, setSchCat] = useState("Komitmen");
  const [schLoc, setSchLoc] = useState("");
  const [schRemind, setSchRemind] = useState(store.archiveSettings.defaultReminderMin);

  // T03 Reminders search
  const [remSearch, setRemSearch] = useState("");
  const [selectedRemId, setSelectedRemId] = useState<string | null>(null);

  // T02 Milestone editor state
  const [msDate, setMsDate] = useState(todayIso());
  const [msCat, setMsCat] = useState("Pencapaian");
  const [msTitle, setMsTitle] = useState("");
  const [msDetails, setMsDetails] = useState("");

  // T07 Medical card live draft
  const [medDraft, setMedDraft] = useState<EmergencyMedicalCard>(store.medicalCard);

  const shellSections = useMemo(
    () => [
      { id: "id-registry", label: `ID Registry (${store.documents.length})`, active: activeTab === "id-registry", onSelect: () => onChangeTab("id-registry") },
      { id: "renewal-reminder", label: "Renewal Reminders", active: activeTab === "renewal-reminder", onSelect: () => onChangeTab("renewal-reminder") },
      { id: "admin-checklist", label: "Admin Guide", active: activeTab === "admin-checklist", onSelect: () => onChangeTab("admin-checklist") },
      { id: "personal-schedule", label: `Schedule (${store.schedules.length})`, active: activeTab === "personal-schedule", onSelect: () => onChangeTab("personal-schedule") },
      { id: "time-blocking", label: "Time Blocking", active: activeTab === "time-blocking", onSelect: () => onChangeTab("time-blocking") },
      { id: "appointment-reminder", label: "Appointments", active: activeTab === "appointment-reminder", onSelect: () => onChangeTab("appointment-reminder") },
      { id: "milestone-log", label: `Milestones (${store.milestones.length})`, active: activeTab === "milestone-log", onSelect: () => onChangeTab("milestone-log") },
      { id: "medical-card", label: "Emergency Medical Card", active: activeTab === "medical-card", onSelect: () => onChangeTab("medical-card") },
      { id: "archive-settings", label: "Archive Settings", active: activeTab === "archive-settings", onSelect: () => onChangeTab("archive-settings") },
    ],
    [activeTab, store.documents.length, store.schedules.length, store.milestones.length, onChangeTab]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "id-registry", label: "ID Registry", count: store.documents.length },
      { id: "renewal-reminder", label: "Renewals" },
      { id: "admin-checklist", label: "Admin Guide" },
      { id: "personal-schedule", label: "Schedule", count: store.schedules.length },
      { id: "time-blocking", label: "Time Blocks" },
      { id: "appointment-reminder", label: "Reminders" },
      { id: "milestone-log", label: "Milestones", count: store.milestones.length },
      { id: "medical-card", label: "Medical Card" },
      { id: "archive-settings", label: "Settings" },
    ],
    [store.documents.length, store.schedules.length, store.milestones.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      documents: store.documents,
      schedules: store.schedules,
      milestones: store.milestones,
      medicalCard: store.medicalCard,
      archiveSettings: store.archiveSettings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-admin-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return store.documents.filter((d) => {
      const okType = docTypeFilter === "ALL" || d.docType === docTypeFilter;
      const okQ =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.issuer.toLowerCase().includes(q);
      return okType && okQ;
    });
  }, [store.documents, docSearch, docTypeFilter]);

  const docRenewals = useMemo(
    () =>
      store.documents
        .map((d) => ({ ...d, remainingDays: daysUntil(d.expiryDate) }))
        .filter((d) => d.remainingDays !== null)
        .sort((a, b) => (a.remainingDays ?? 99999) - (b.remainingDays ?? 99999)),
    [store.documents]
  );

  const upcomingReminders = useMemo(() => {
    const q = remSearch.trim().toLowerCase();
    return store.schedules
      .filter((s) => !s.done && (!q || s.title.toLowerCase().includes(q)))
      .sort((a, b) => `${a.date} ${a.timeRange}`.localeCompare(`${b.date} ${b.timeRange}`));
  }, [store.schedules, remSearch]);

  const calendarEvents = useMemo(
    () =>
      store.schedules.map((sc) => ({
        id: sc.id,
        date: sc.date,
        startHour: parseStartHour(sc.timeRange),
        timeLabel: sc.timeRange,
        title: sc.title,
        meta: `${sc.category}${sc.location ? ` · ${sc.location}` : ""}`,
        done: sc.done,
      })),
    [store.schedules]
  );

  const selectedSchedule = useMemo(
    () => store.schedules.find((s) => s.id === selectedSchId) ?? null,
    [store.schedules, selectedSchId]
  );

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 pb-16 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PersonalAdminTab)}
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
            title="Ekspor JSON Administrasi Pribadi"
            aria-label="Ekspor JSON Administrasi Pribadi"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Sync: Living and Lifestyle · Administration & Records"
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

      {/* TAB 1: T03 MASTER-DETAIL — ID CERTIFICATE REGISTRY */}
      {activeTab === "id-registry" && (
        <T03MasterDetailShell
          items={filteredDocs}
          selectedId={selectedDocId}
          onSelect={(id) => {
            setCreatingDoc(false);
            setSelectedDocId(id);
          }}
          searchQuery={docSearch}
          onSearchChange={setDocSearch}
          searchPlaceholder="Cari nama dokumen, jenis, atau penerbit..."
          filterSlot={
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="px-2 py-1 rounded-lg border border-border bg-background text-xs text-foreground"
            >
              <option value="ALL">Semua Jenis</option>
              <option>KTP / Identitas</option>
              <option>Paspor</option>
              <option>SIM</option>
              <option>NPWP / Pajak</option>
              <option>Ijazah / Sertifikasi</option>
              <option>BPJS / Polis</option>
            </select>
          }
          onNewClick={() => setCreatingDoc(true)}
          newLabel="Tambah Dokumen"
          emptyTitle="Belum ada dokumen tersimpan"
          emptyDesc="Catat metadata identitas, paspor, atau sertifikat agar masa berlakunya otomatis terpantau."
          isCreating={creatingDoc}
          renderRow={(doc) => {
            const left = daysUntil(doc.expiryDate);
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{doc.title}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {doc.docType}
                    {doc.issuer ? ` · ${doc.issuer}` : ""}
                    {doc.expiryDate ? ` · s.d. ${doc.expiryDate}` : " · Seumur hidup"}
                  </p>
                </div>
                {left !== null && (
                  <span
                    className={`text-xs font-medium tabular-nums shrink-0 ${
                      left < 0
                        ? "text-destructive"
                        : left <= doc.leadDays
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground"
                    }`}
                  >
                    {left < 0 ? `Lewat ${Math.abs(left)} hr` : `${left} hr`}
                  </span>
                )}
              </div>
            );
          }}
          renderInspector={(doc) => (
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-base font-bold text-foreground">{doc.title}</p>
                <p className="text-muted-foreground mt-0.5">{doc.docType}</p>
              </div>
              <dl className="space-y-2 border-t border-border/60 pt-3">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Nomor Referensi</dt>
                  <dd className="font-medium tabular-nums">{doc.referenceNo || "—"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Instansi Penerbit</dt>
                  <dd className="font-medium">{doc.issuer || "—"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Masa Berlaku</dt>
                  <dd className="font-medium tabular-nums">{doc.expiryDate || "Seumur hidup"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Ambang Pengingat</dt>
                  <dd className="font-medium tabular-nums">{doc.leadDays} hari sebelum</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Lokasi Fisik</dt>
                  <dd className="font-medium">{doc.notes || "—"}</dd>
                </div>
              </dl>
              <div className="pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteDocument(doc.id);
                    setSelectedDocId(null);
                    setNotice("Dokumen dihapus dari registry.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/40 text-destructive text-xs hover:bg-destructive/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus Dokumen
                </button>
              </div>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!docTitle.trim()) return;
                const created: PersonalDoc = {
                  id: `doc-${Date.now()}`,
                  docType,
                  title: docTitle.trim(),
                  referenceNo: docRef.trim(),
                  issuer: docIssuer.trim(),
                  expiryDate: docExpiry,
                  leadDays: Math.max(1, Number(docLeadDays) || 60),
                  notes: docNotes.trim(),
                };
                store.addDocument(created);
                setCreatingDoc(false);
                setSelectedDocId(created.id);
                setDocTitle("");
                setDocRef("");
                setDocIssuer("");
                setDocExpiry("");
                setDocNotes("");
                setNotice("Dokumen ditambahkan ke ID Certificate Registry.");
              }}
              className="space-y-3"
            >
              <h3 className="text-sm font-semibold text-foreground">Tambah Dokumen Baru</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Jenis</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option>KTP / Identitas</option>
                    <option>Paspor</option>
                    <option>SIM</option>
                    <option>NPWP / Pajak</option>
                    <option>Ijazah / Sertifikasi</option>
                    <option>BPJS / Polis</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Masa Berlaku</label>
                  <input
                    type="date"
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Dokumen</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Contoh: Paspor RI"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">No. Referensi</label>
                  <input
                    type="text"
                    value={docRef}
                    onChange={(e) => setDocRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Penerbit</label>
                  <input
                    type="text"
                    value={docIssuer}
                    onChange={(e) => setDocIssuer(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pengingat (hari)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={docLeadDays}
                    onChange={(e) => setDocLeadDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Lokasi Simpan</label>
                  <input
                    type="text"
                    value={docNotes}
                    onChange={(e) => setDocNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Dokumen
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingDoc(false)}
                  className="px-3 py-2 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: T03 — DOCUMENT RENEWAL REMINDER */}
      {activeTab === "renewal-reminder" && (
        <T03MasterDetailShell
          items={docRenewals}
          selectedId={selectedDocId}
          onSelect={setSelectedDocId}
          searchQuery={docSearch}
          onSearchChange={setDocSearch}
          searchPlaceholder="Filter pengingat dokumen..."
          onNewClick={() => {
            onChangeTab("id-registry");
            setCreatingDoc(true);
          }}
          newLabel="Tambah Dokumen"
          emptyTitle="Belum ada dokumen bermasa berlaku"
          emptyDesc="Tambahkan dokumen beserta tanggal kedaluwarsanya pada ID Registry untuk mengaktifkan pantauan otomatis."
          isCreating={false}
          renderCreateForm={() => null}
          renderRow={(doc) => {
            const days = doc.remainingDays ?? 0;
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">{doc.title}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {doc.docType} · Jatuh tempo {doc.expiryDate}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    days < 0
                      ? "text-destructive"
                      : days <= doc.leadDays
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {days < 0 ? `Kedaluwarsa ${Math.abs(days)} hr lalu` : `${days} hari lagi`}
                </span>
              </div>
            );
          }}
          renderInspector={(doc) => (
            <div className="space-y-3 text-xs">
              <p className="text-base font-bold text-foreground">{doc.title}</p>
              <p className="text-muted-foreground tabular-nums">
                Jatuh tempo {doc.expiryDate} · Ambang peringatan {doc.leadDays} hari sebelumnya.
              </p>
              <button
                type="button"
                onClick={() => onChangeTab("admin-checklist")}
                className="px-3.5 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                Buka Panduan Administrasi
              </button>
            </div>
          )}
        />
      )}

      {/* TAB 3: T26 LEARNING & COURSE PLAYER — ADMIN CHECKLIST GUIDE */}
      {activeTab === "admin-checklist" && (
        <T26CoursePlayer
          lessons={ADMIN_CHECKLISTS}
          completedIds={store.completedAdminSteps}
          onToggleComplete={store.toggleAdminStep}
        />
      )}

      {/* TAB 4: T05 CALENDAR & SCHEDULING — PERSONAL SCHEDULE */}
      {activeTab === "personal-schedule" && (
        <T05CalendarGrid
          selectedDate={schDate}
          onChangeDate={setSchDate}
          events={calendarEvents}
          selectedEventId={selectedSchId}
          onSelectEvent={setSelectedSchId}
          onSlotClick={(hour) => {
            setSelectedSchId(null);
            const h1 = String(hour).padStart(2, "0");
            const h2 = String(Math.min(22, hour + 1)).padStart(2, "0");
            setSchTime(`${h1}:00 - ${h2}:00`);
          }}
          rightPanel={
            <>
              {selectedSchedule && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedSchedule.date} · {selectedSchedule.timeRange} ·{" "}
                        {selectedSchedule.category}
                      </p>
                      <h3 className="text-sm font-semibold text-foreground mt-0.5">
                        {selectedSchedule.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteSchedule(selectedSchedule.id);
                        setSelectedSchId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {selectedSchedule.location ? `Lokasi: ${selectedSchedule.location} · ` : ""}
                    Pengingat {selectedSchedule.remindMinutesBefore} menit sebelum mulai
                  </p>
                  <button
                    type="button"
                    onClick={() => store.toggleSchedule(selectedSchedule.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5" />
                    {selectedSchedule.done ? "Tandai Belum Selesai" : "Tandai Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!schTitle.trim()) return;
                  const created: ScheduleItem = {
                    id: `sch-${Date.now()}`,
                    date: schDate || todayIso(),
                    timeRange: schTime.trim() || "09:00 - 10:00",
                    title: schTitle.trim(),
                    category: schCat,
                    location: schLoc.trim(),
                    remindMinutesBefore: Math.max(0, Number(schRemind) || 30),
                    done: false,
                  };
                  store.addSchedule(created);
                  setSelectedSchId(created.id);
                  setSchTitle("");
                  setSchLoc("");
                  setNotice("Komitmen ditambahkan ke Personal Schedule.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Komitmen ({schDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Judul Agenda</label>
                  <input
                    type="text"
                    value={schTitle}
                    onChange={(e) => setSchTitle(e.target.value)}
                    placeholder="Klik slot jam di kiri atau tulis agenda..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Jam</label>
                    <input
                      type="text"
                      value={schTime}
                      onChange={(e) => setSchTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                    <select
                      value={schCat}
                      onChange={(e) => setSchCat(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option>Komitmen</option>
                      <option>Fokus</option>
                      <option>Kesehatan</option>
                      <option>Admin</option>
                      <option>Pribadi</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Lokasi</label>
                    <input
                      type="text"
                      value={schLoc}
                      onChange={(e) => setSchLoc(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">Pengingat (mnt)</label>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      value={schRemind}
                      onChange={(e) => setSchRemind(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Jadwal
                </button>
              </form>
            </>
          }
        />
      )}

      {/* TAB 5: T05 TEMPLATE — TIME BLOCKING */}
      {activeTab === "time-blocking" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TIME_BLOCK_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{tpl.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{tpl.desc}</p>
                </div>
                <div className="divide-y divide-border/70 border-t border-border/70">
                  {tpl.blocks.map((b, i) => (
                    <div key={i} className="py-2 text-xs">
                      <p className="font-medium text-foreground">{b.title}</p>
                      <p className="text-muted-foreground tabular-nums">
                        {b.timeRange} · {b.category}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const date = todayIso();
                  tpl.blocks.forEach((b, idx) => {
                    store.addSchedule({
                      id: `sch-${Date.now()}-${idx}`,
                      date,
                      timeRange: b.timeRange,
                      title: b.title,
                      category: b.category,
                      location: "",
                      remindMinutesBefore: store.archiveSettings.defaultReminderMin,
                      done: false,
                    });
                  });
                  setSchDate(date);
                  setNotice(`Template "${tpl.title}" diterapkan ke Personal Schedule (${date}).`);
                  onChangeTab("personal-schedule");
                }}
                className="w-full py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
              >
                Terapkan ke Hari Ini
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: T03 — APPOINTMENT REMINDER */}
      {activeTab === "appointment-reminder" && (
        <T03MasterDetailShell
          items={upcomingReminders}
          selectedId={selectedRemId}
          onSelect={setSelectedRemId}
          searchQuery={remSearch}
          onSearchChange={setRemSearch}
          searchPlaceholder="Cari pengingat janji aktif..."
          onNewClick={() => onChangeTab("personal-schedule")}
          newLabel="Jadwalkan Janji"
          emptyTitle="Tidak ada pengingat janji aktif"
          emptyDesc="Semua komitmen aktif yang belum selesai pada Personal Schedule otomatis muncul di sini."
          isCreating={false}
          renderCreateForm={() => null}
          renderRow={(item) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {item.date} · {item.timeRange} · Pengingat {item.remindMinutesBefore} mnt sebelum
                </p>
              </div>
              <span className="text-xs text-muted-foreground">{item.category}</span>
            </div>
          )}
          renderInspector={(item) => (
            <div className="space-y-3 text-xs">
              <p className="text-base font-bold text-foreground">{item.title}</p>
              <p className="text-muted-foreground tabular-nums">
                {item.date} · {item.timeRange} · {item.location || "Tanpa lokasi"}
              </p>
              <button
                type="button"
                onClick={() => {
                  store.toggleSchedule(item.id);
                  setSelectedRemId(null);
                  setNotice(`Agenda "${item.title}" ditandai selesai.`);
                }}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                Tandai Selesai
              </button>
            </div>
          )}
        />
      )}

      {/* TAB 7: T02 DOCUMENT & CONTENT EDITOR — MILESTONE LOG */}
      {activeTab === "milestone-log" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!msTitle.trim()) return;
              store.addMilestone({
                id: `ms-${Date.now()}`,
                date: msDate || todayIso(),
                category: msCat,
                title: msTitle.trim(),
                details: msDetails.trim(),
              });
              setMsTitle("");
              setMsDetails("");
              setNotice("Catatan peristiwa disimpan ke Milestone Log.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-border/70 bg-muted/25 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  value={msDate}
                  onChange={(e) => setMsDate(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-background tabular-nums"
                />
                <select
                  value={msCat}
                  onChange={(e) => setMsCat(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-background"
                >
                  <option>Pencapaian</option>
                  <option>Pendidikan</option>
                  <option>Karier</option>
                  <option>Keluarga</option>
                  <option>Kesehatan</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                Simpan Arsip
              </button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                placeholder="Judul Tonggak / Peristiwa Penting..."
                className="w-full text-xl font-bold bg-transparent outline-none border-b border-border/60 pb-2 text-foreground placeholder:text-muted-foreground/60"
                required
              />
              <textarea
                rows={6}
                value={msDetails}
                onChange={(e) => setMsDetails(e.target.value)}
                placeholder="Dokumentasikan konteks, hasil, dan pelajaran yang ingin disimpan untuk arsip jangka panjang..."
                className="w-full text-sm leading-relaxed bg-transparent outline-none resize-y text-foreground placeholder:text-muted-foreground/60"
              />
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Kronologi Arsip ({store.milestones.length})
            </h2>
            {store.milestones.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                Belum ada catatan milestone tersimpan.
              </p>
            ) : (
              <div className="divide-y divide-border/70">
                {store.milestones.map((m) => (
                  <div key={m.id} className="py-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {m.date} · {m.category}
                      </p>
                      <p className="text-xs font-semibold text-foreground">{m.title}</p>
                      {m.details && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {m.details}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteMilestone(m.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 8: T07 STRUCTURED FORM & PREVIEW — EMERGENCY MEDICAL CARD */}
      {activeTab === "medical-card" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              store.updateMedicalCard(medDraft);
              setNotice("Kartu Informasi Medis Darurat disimpan secara lokal.");
            }}
            className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-3.5"
          >
            <h2 className="text-sm font-semibold text-foreground">
              Formulir Data Medis Darurat (ICE)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={medDraft.fullName}
                  onChange={(e) => setMedDraft({ ...medDraft, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Golongan Darah</label>
                <input
                  type="text"
                  value={medDraft.bloodType}
                  onChange={(e) => setMedDraft({ ...medDraft, bloodType: e.target.value })}
                  placeholder="A+ / B+ / O+ / AB+"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Alergi Obat / Makanan</label>
                <input
                  type="text"
                  value={medDraft.allergies}
                  onChange={(e) => setMedDraft({ ...medDraft, allergies: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kondisi Medis Khusus</label>
                <input
                  type="text"
                  value={medDraft.medicalConditions}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, medicalConditions: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Obat Rutin</label>
                <input
                  type="text"
                  value={medDraft.medications}
                  onChange={(e) => setMedDraft({ ...medDraft, medications: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rumah Sakit Rujukan</label>
                <input
                  type="text"
                  value={medDraft.preferredHospital}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, preferredHospital: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Kontak Darurat</label>
                <input
                  type="text"
                  value={medDraft.emergencyContactName}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, emergencyContactName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Telepon Darurat</label>
                <input
                  type="text"
                  value={medDraft.emergencyContactPhone}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, emergencyContactPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Catatan Asuransi / BPJS
              </label>
              <input
                type="text"
                value={medDraft.insuranceNote}
                onChange={(e) => setMedDraft({ ...medDraft, insuranceNote: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              Simpan Kartu Medis
            </button>
          </form>

          {/* T07 Live Preview updates as user types in medDraft */}
          <aside className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <HeartPulse className="size-4 text-rose-600" />
                <h3 className="text-sm font-semibold text-foreground">
                  Pratinjau Langsung Kartu ICE
                </h3>
              </div>
              <span className="text-xs font-bold tabular-nums text-rose-600">
                {medDraft.bloodType || "Gol. Darah —"}
              </span>
            </div>
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-muted-foreground">Pemegang Kartu</dt>
                <dd className="font-semibold text-foreground">
                  {medDraft.fullName || "Belum diisi"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Alergi</dt>
                <dd className="text-foreground">{medDraft.allergies || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Kondisi &amp; Obat Rutin</dt>
                <dd className="text-foreground">
                  {medDraft.medicalConditions || "—"} · {medDraft.medications || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Kontak Darurat</dt>
                <dd className="font-medium text-foreground tabular-nums">
                  {medDraft.emergencyContactName || "—"}{" "}
                  {medDraft.emergencyContactPhone
                    ? `(${medDraft.emergencyContactPhone})`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Rumah Sakit &amp; Asuransi</dt>
                <dd className="text-foreground">
                  {medDraft.preferredHospital || "—"} · {medDraft.insuranceNote || "—"}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      )}

      {/* TAB 9: T29 ADMINISTRATION & CONFIGURATION — ARCHIVE SETTINGS */}
      {activeTab === "archive-settings" && (
        <T29ConfigShell
          sections={[
            { id: "retention", label: "Kebijakan Retensi", desc: "Lama penyimpanan & urutan arsip" },
            { id: "defaults", label: "Pengingat Bawaan", desc: "Ambang hari dokumen & menit agenda" },
            { id: "backup", label: "Cadangan & Reset", desc: "Ekspor JSON atau bersihkan data lokal" },
          ]}
          activeSectionId={configSection}
          onSelectSection={setConfigSection}
        >
          {configSection === "retention" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Kebijakan Retensi Arsip</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nilai bawaan sistem: 5 tahun · Urutan otomatis aktif.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-4">
                <div>
                  <p className="text-xs font-medium text-foreground">Durasi Retensi (tahun)</p>
                  <p className="text-[11px] text-muted-foreground">Acuan lama penyimpanan catatan administratif</p>
                </div>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={store.archiveSettings.retentionYears}
                  onChange={(e) =>
                    store.updateArchiveSettings({
                      ...store.archiveSettings,
                      retentionYears: Number(e.target.value) || 5,
                    })
                  }
                  className="w-24 px-3 py-1.5 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <label className="flex items-center justify-between gap-4 border-t border-border/60 pt-4 cursor-pointer">
                <div>
                  <p className="text-xs font-medium text-foreground">Urutkan Otomatis Menurut Tanggal</p>
                  <p className="text-[11px] text-muted-foreground">Menampilkan catatan terbaru di urutan teratas</p>
                </div>
                <input
                  type="checkbox"
                  checked={store.archiveSettings.autoSortByDate}
                  onChange={(e) =>
                    store.updateArchiveSettings({
                      ...store.archiveSettings,
                      autoSortByDate: e.target.checked,
                    })
                  }
                />
              </label>
            </div>
          )}

          {configSection === "defaults" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Ambang Pengingat Bawaan</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Berlaku otomatis untuk dokumen dan agenda baru yang Anda tambahkan.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border/60 pt-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Pengingat Dokumen (hari sebelum)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={store.archiveSettings.defaultLeadDays}
                    onChange={(e) =>
                      store.updateArchiveSettings({
                        ...store.archiveSettings,
                        defaultLeadDays: Number(e.target.value) || 60,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Pengingat Agenda (menit sebelum)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    value={store.archiveSettings.defaultReminderMin}
                    onChange={(e) =>
                      store.updateArchiveSettings({
                        ...store.archiveSettings,
                        defaultReminderMin: Number(e.target.value) || 30,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {configSection === "backup" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Cadangan &amp; Pembersihan Data Lokal</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Ekspor data ke berkas JSON sebelum membersihkan penyimpanan browser.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                >
                  <Download className="size-3.5" />
                  Unduh Cadangan JSON
                </button>
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="px-4 py-2 rounded-xl border border-destructive/40 text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    Bersihkan Semua Data Modul Ini
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-destructive">Yakin hapus arsip lokal?</span>
                    <button
                      type="button"
                      onClick={() => {
                        store.clearAllAdminData();
                        setMedDraft(EMPTY_MEDICAL_CARD);
                        setConfirmClear(false);
                        setNotice("Seluruh data lokal modul administrasi telah dibersihkan.");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-xs font-semibold cursor-pointer"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </T29ConfigShell>
      )}
    </div>
  );
}

export default PersonalAdminApp;
