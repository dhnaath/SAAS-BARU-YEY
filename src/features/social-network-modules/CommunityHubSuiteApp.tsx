import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type CommunityHubTab =
  | "community-activity-calendar"
  | "community-participation-tracker"
  | "group-membership-register"
  | "community-guidelines";

interface CommunityActivity {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  communityName: string;
  format: "Tatap Muka" | "Daring / Online" | "Hybrid";
  locationOrLink: string;
  pic: string;
  notes: string;
  done: boolean;
}

type ParticipationRole = "Peserta" | "Pembicara" | "Panitia" | "Relawan";

interface ParticipationRecord {
  id: string;
  date: string;
  communityName: string;
  activityTitle: string;
  role: ParticipationRole;
  hours: number;
  notes: string;
}

type MembershipStatus = "Aktif" | "Pengurus" | "Alumni" | "Nonaktif";

interface GroupMembershipRecord {
  id: string;
  groupName: string;
  memberName: string;
  roleTitle: string;
  status: MembershipStatus;
  joinDate: string;
  contactInfo: string;
  notes: string;
}

interface CommunityGuidelineDoc {
  id: string;
  title: string;
  communityScope: string;
  version: string;
  updatedAt: string;
  content: string;
}

interface CommunityHubState {
  activities: CommunityActivity[];
  participations: ParticipationRecord[];
  memberships: GroupMembershipRecord[];
  guidelineDocs: CommunityGuidelineDoc[];
  completedGuideIds: string[];

  addActivity: (item: CommunityActivity) => void;
  toggleActivityDone: (id: string) => void;
  deleteActivity: (id: string) => void;

  addParticipation: (item: ParticipationRecord) => void;
  deleteParticipation: (id: string) => void;

  upsertMembership: (item: GroupMembershipRecord) => void;
  deleteMembership: (id: string) => void;

  upsertGuidelineDoc: (doc: CommunityGuidelineDoc) => void;
  deleteGuidelineDoc: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
}

const useCommunityHubStore = create<CommunityHubState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      activities: [],
      participations: [],
      memberships: [],
      guidelineDocs: [],
      completedGuideIds: [],

      addActivity: (item) =>
        set((s) => ({ activities: [item, ...s.activities] })),
      toggleActivityDone: (id) =>
        set((s) => ({
          activities: s.activities.map((a) =>
            a.id === id ? { ...a, done: !a.done } : a
          ),
        })),
      deleteActivity: (id) =>
        set((s) => ({
          activities: s.activities.filter((a) => a.id !== id),
        })),

      addParticipation: (item) =>
        set((s) => ({ participations: [item, ...s.participations] })),
      deleteParticipation: (id) =>
        set((s) => ({
          participations: s.participations.filter((p) => p.id !== id),
        })),

      upsertMembership: (item) =>
        set((s) => ({
          memberships: s.memberships.some((m) => m.id === item.id)
            ? s.memberships.map((m) => (m.id === item.id ? item : m))
            : [item, ...s.memberships],
        })),
      deleteMembership: (id) =>
        set((s) => ({
          memberships: s.memberships.filter((m) => m.id !== id),
        })),

      upsertGuidelineDoc: (doc) =>
        set((s) => ({
          guidelineDocs: s.guidelineDocs.some((d) => d.id === doc.id)
            ? s.guidelineDocs.map((d) => (d.id === doc.id ? doc : d))
            : [doc, ...s.guidelineDocs],
        })),
      deleteGuidelineDoc: (id) =>
        set((s) => ({
          guidelineDocs: s.guidelineDocs.filter((d) => d.id !== id),
        })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
    }),
    {
      name: "social_net_community_hub_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

// Public guideline starter templates (applied ONLY upon explicit user click per AGENTS.md)
const GUIDELINE_TEMPLATES: Array<{
  key: string;
  label: string;
  title: string;
  communityScope: string;
  content: string;
}> = [
  {
    key: "tata-tertib",
    label: "Tata Tertib Grup Komunitas",
    title: "Tata Tertib & Etika Grup Komunitas",
    communityScope: "Seluruh Anggota Grup",
    content: [
      "1. Tujuan Bersama",
      "Grup ini hadir sebagai ruang silaturahmi, berbagi pengetahuan, dan kolaborasi konstruktif antaranggota.",
      "",
      "2. Etika Komunikasi",
      "- Sampaikan pendapat secara santun, objektif, dan menghargai perbedaan sudut pandang.",
      "- Hindari penyebaran informasi yang belum terverifikasi, spam promosi berulang, atau serangan personal.",
      "",
      "3. Privasi & Keamanan",
      "- Jaga kerahasiaan data pribadi maupun diskusi internal anggota di luar izin yang bersangkutan.",
      "",
      "4. Penyelesaian Perselisihan",
      "- Bila terjadi kesalahpahaman, utamakan klarifikasi pribadi secara dewasa dengan pendampingan pengurus.",
    ].join("\n"),
  },
  {
    key: "kode-etik-diskusi",
    label: "Kode Etik Forum & Diskusi",
    title: "Kode Etik Diskusi & Berbagi Wawasan",
    communityScope: "Forum Diskusi & Acara",
    content: [
      "1. Fokus pada Gagasan, Bukan Individu",
      "Kritik diarahkan pada argumen atau data, bukan pada karakter pribadi peserta.",
      "",
      "2. Kesempatan Berbicara yang Setara",
      "Beri ruang bagi anggota baru untuk bertanya, menyampaikan ide, dan terlibat aktif.",
      "",
      "3. Atribusi & Kejujuran Referensi",
      "Cantumkan sumber apabila membagikan materi, riset, atau karya milik pihak lain.",
    ].join("\n"),
  },
  {
    key: "protokol-moderasi",
    label: "Protokol Moderasi Pengurus",
    title: "Protokol Moderasi & Penanganan Pelanggaran",
    communityScope: "Pengurus & Moderator",
    content: [
      "1. Teguran Persuasif (Tahap 1)",
      "Moderator menyampaikan pengingat secara pribadi dengan merujuk pasal pedoman yang relevan.",
      "",
      "2. Pembatasan Sementara (Tahap 2)",
      "Apabila pelanggaran berulang, pengurus dapat menonaktifkan izin kirim sementara selama 7 hari.",
      "",
      "3. Evaluasi Keanggotaan (Tahap 3)",
      "Keputusan pencabutan keanggotaan ditetapkan melalui musyawarah minimal dua pengurus aktif.",
    ].join("\n"),
  },
];

// Public reference guide chapters for T26 Course Player (not user data)
const HEALTHY_COMMUNITY_LESSONS: T26LessonItem[] = [
  {
    id: "comm-1",
    category: "Fondasi Komunitas",
    title: "Menetapkan Tujuan dan Batas Ruang Lingkup Komunitas",
    summary:
      "Komunitas yang langgeng selalu memiliki alasan keberadaan yang jelas: siapa anggotanya, nilai apa yang dibagikan, dan topik apa yang menjadi fokus utama.",
    takeaway:
      "Tuliskan pernyataan tujuan dalam 2 kalimat ringkas dan tampilkan di deskripsi grup agar anggota baru langsung memahami konteksnya.",
    steps: [
      "Identifikasi manfaat utama yang dirasakan anggota saat bergabung.",
      "Tentukan 3 topik inti yang dianjurkan serta topik yang berada di luar fokus grup.",
      "Tinjau ulang tujuan komunitas setiap 6–12 bulan bersama pengurus.",
    ],
  },
  {
    id: "comm-2",
    category: "Onboarding Anggota",
    title: "Ritual Penyambutan Anggota Baru yang Hangat",
    summary:
      "Kesan pertama dalam 7 hari pertama menentukan apakah anggota baru akan aktif berkontribusi atau hanya menjadi pembaca pasif.",
    takeaway:
      "Sediakan format perkenalan singkat (nama, minat, kontribusi yang ingin dibagikan) setiap kali anggota baru bergabung.",
    steps: [
      "Sambut anggota baru secara personal dalam 24 jam pertama.",
      "Bagikan tautan dokumen pedoman komunitas dan jadwal agenda rutin terdekat.",
      "Ajak anggota baru memperkenalkan diri dalam utas khusus perkenalan.",
    ],
  },
  {
    id: "comm-3",
    category: "Ritme Aktivitas",
    title: "Menjaga Konsistensi Agenda Tanpa Membebani Pengurus",
    summary:
      "Agenda sederhana yang berjalan rutin setiap bulan jauh lebih efektif membangun kedekatan dibandingkan acara besar yang hanya terjadi sekali setahun.",
    takeaway:
      "Kombinasikan pertemuan ringan berkala (diskusi tematik 45 menit) dengan 1–2 pertemuan tatap muka besar per tahun.",
    steps: [
      "Tetapkan pola hari tetap, misalnya Sabtu pekan pertama setiap bulan.",
      "Bagikan peran fasilitator dan notulen secara bergilir di antara anggota aktif.",
      "Dokumentasikan rangkuman hasil pertemuan agar anggota yang berhalangan tetap terhubung.",
    ],
  },
  {
    id: "comm-4",
    category: "Tata Kelola & Moderasi",
    title: "Moderasi yang Adil, Transparan, dan Menjaga Rasa Aman",
    summary:
      "Aturan tertulis yang ditegakkan secara konsisten melindungi suasana diskusi yang sehat tanpa menimbulkan kesan otoriter.",
    takeaway:
      "Selalu dahulukan komunikasi pribadi yang empatik sebelum mengambil tindakan moderasi terbuka.",
    steps: [
      "Sepakati pedoman tertulis yang mudah diakses seluruh anggota.",
      "Terapkan eskalasi bertahap: pengingat ramah, peringatan resmi, lalu evaluasi keanggotaan.",
      "Catat keputusan penting pengurus secara rapi di arsip administrasi komunitas.",
    ],
  },
  {
    id: "comm-5",
    category: "Regenerasi & Apresiasi",
    title: "Mendorong Kepemimpinan Kolektif dan Apresiasi Kontributor",
    summary:
      "Komunitas sehat tidak bergantung pada satu figur tunggal; apresiasi yang tulus menumbuhkan rasa memiliki dan memudahkan regenerasi pengurus.",
    takeaway:
      "Akui kontribusi kecil seperti relawan dokumentasi, penjawab pertanyaan aktif, maupun tuan rumah pertemuan.",
    steps: [
      "Catat keterlibatan anggota di Community Participation Tracker secara berkala.",
      "Beri peran proyek kecil berjangka pendek sebagai latihan kepemimpinan anggota aktif.",
      "Adakan momen apresiasi tahunan untuk merayakan kontribusi bersama.",
    ],
  },
];

const TAB_META: Record<
  CommunityHubTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "community-activity-calendar": {
    title: "Community Activity Calendar",
    subtitle:
      "Jadwalkan pertemuan rutin, diskusi tematik, bakti sosial, dan agenda lintas komunitas dalam satu kalender terpadu.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "community-participation-tracker": {
    title: "Community Participation Tracker",
    subtitle:
      "Pantau riwayat keikutsertaan, peran kontribusi, dan distribusi aktivitas Anda di berbagai grup maupun komunitas.",
    templateCode: "T01 Dashboard & Analytics",
  },
  "group-membership-register": {
    title: "Group Membership Register",
    subtitle:
      "Registri keanggotaan komunitas, peran pengurus, tanggal bergabung, dan catatan administrasi setiap grup sosial.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "community-guidelines": {
    title: "Community Guidelines",
    subtitle:
      "Susun dokumen pedoman tata tertib kelompok Anda serta pelajari panduan tata kelola komunitas yang sehat.",
    templateCode: "T02 Document Editor · T26 Guide Player",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CommunityHubSuiteAppProps {
  activeTab: CommunityHubTab;
  onChangeTab: (tab: CommunityHubTab) => void;
  onBackToHub: () => void;
}

export function CommunityHubSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: CommunityHubSuiteAppProps) {
  const store = useCommunityHubStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T05 Community Activity Calendar
  const [calDate, setCalDate] = useState(todayIso());
  const [selectedActId, setSelectedActId] = useState<string | null>(null);
  const [actTime, setActTime] = useState("10:00");
  const [actTitle, setActTitle] = useState("");
  const [actCommunity, setActCommunity] = useState("");
  const [actFormat, setActFormat] =
    useState<CommunityActivity["format"]>("Tatap Muka");
  const [actLocation, setActLocation] = useState("");
  const [actPic, setActPic] = useState("");
  const [actNotes, setActNotes] = useState("");

  // Tab 2: T01 Participation Tracker
  const [partDate, setPartDate] = useState(todayIso());
  const [partCommunity, setPartCommunity] = useState("");
  const [partTitle, setPartTitle] = useState("");
  const [partRole, setPartRole] = useState<ParticipationRole>("Peserta");
  const [partHours, setPartHours] = useState("2");
  const [partNotes, setPartNotes] = useState("");

  // Tab 3: T03 Group Membership Register
  const [memSearch, setMemSearch] = useState("");
  const [memFilterStatus, setMemFilterStatus] = useState("ALL");
  const [selectedMemId, setSelectedMemId] = useState<string | null>(null);
  const [isCreatingMem, setIsCreatingMem] = useState(false);
  const [memGroup, setMemGroup] = useState("");
  const [memName, setMemName] = useState("");
  const [memRole, setMemRole] = useState("");
  const [memStatus, setMemStatus] = useState<MembershipStatus>("Aktif");
  const [memJoinDate, setMemJoinDate] = useState(todayIso());
  const [memContact, setMemContact] = useState("");
  const [memNotes, setMemNotes] = useState("");

  // Tab 4: T02 Document Editor + T26 Guide Player
  const [guideMode, setGuideMode] = useState<"editor" | "course">("editor");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState("");
  const [docScope, setDocScope] = useState("");
  const [docVersion, setDocVersion] = useState("v1.0");
  const [docContent, setDocContent] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "community-activity-calendar",
        label: `Activity Calendar (${store.activities.length})`,
        active: activeTab === "community-activity-calendar",
        onSelect: () => onChangeTab("community-activity-calendar"),
      },
      {
        id: "community-participation-tracker",
        label: `Participation (${store.participations.length})`,
        active: activeTab === "community-participation-tracker",
        onSelect: () => onChangeTab("community-participation-tracker"),
      },
      {
        id: "group-membership-register",
        label: `Membership (${store.memberships.length})`,
        active: activeTab === "group-membership-register",
        onSelect: () => onChangeTab("group-membership-register"),
      },
      {
        id: "community-guidelines",
        label: `Guidelines (${store.guidelineDocs.length})`,
        active: activeTab === "community-guidelines",
        onSelect: () => onChangeTab("community-guidelines"),
      },
    ],
    [
      activeTab,
      store.activities.length,
      store.participations.length,
      store.memberships.length,
      store.guidelineDocs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "community-activity-calendar",
        label: "Activity Calendar",
        count: store.activities.length,
      },
      {
        id: "community-participation-tracker",
        label: "Participation",
        count: store.participations.length,
      },
      {
        id: "group-membership-register",
        label: "Membership",
        count: store.memberships.length,
      },
      {
        id: "community-guidelines",
        label: "Guidelines",
        count: store.guidelineDocs.length,
      },
    ],
    [
      store.activities.length,
      store.participations.length,
      store.memberships.length,
      store.guidelineDocs.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      activities: store.activities,
      participations: store.participations,
      memberships: store.memberships,
      guidelineDocs: store.guidelineDocs,
      completedGuideIds: store.completedGuideIds,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `community-hub-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Derived analytics for Tab 2
  const participationStats = useMemo(() => {
    const total = store.participations.length;
    const totalHours = store.participations.reduce((s, p) => s + p.hours, 0);
    const activeRoles = store.participations.filter(
      (p) => p.role !== "Peserta"
    ).length;
    const uniqueCommunities = new Set(
      store.participations.map((p) => p.communityName.trim().toLowerCase())
    ).size;

    const byCommunity = new Map<string, number>();
    for (const p of store.participations) {
      byCommunity.set(
        p.communityName,
        (byCommunity.get(p.communityName) ?? 0) + 1
      );
    }
    const bars = Array.from(byCommunity.entries())
      .slice(0, 6)
      .map(([label, value]) => ({
        label: label.length > 14 ? `${label.slice(0, 12)}…` : label,
        value,
      }));

    const contributorPct =
      total > 0 ? Math.round((activeRoles / total) * 100) : 0;

    return {
      total,
      totalHours,
      activeRoles,
      uniqueCommunities,
      bars,
      contributorPct,
    };
  }, [store.participations]);

  // Filtered memberships for Tab 3
  const filteredMemberships = useMemo(() => {
    const q = memSearch.trim().toLowerCase();
    return store.memberships.filter((m) => {
      if (memFilterStatus !== "ALL" && m.status !== memFilterStatus) {
        return false;
      }
      if (!q) return true;
      return (
        m.groupName.toLowerCase().includes(q) ||
        m.memberName.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q)
      );
    });
  }, [store.memberships, memSearch, memFilterStatus]);

  const selectedAct =
    store.activities.find((a) => a.id === selectedActId) ?? null;

  const heading = TAB_META[activeTab];

  const loadDocIntoEditor = (doc: CommunityGuidelineDoc) => {
    setSelectedDocId(doc.id);
    setDocTitle(doc.title);
    setDocScope(doc.communityScope);
    setDocVersion(doc.version);
    setDocContent(doc.content);
  };

  const resetDocEditor = () => {
    setSelectedDocId(null);
    setDocTitle("");
    setDocScope("");
    setDocVersion("v1.0");
    setDocContent("");
  };

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as CommunityHubTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Contact Directory and Social Networks"
            aria-label="Kembali ke Contact Directory and Social Networks"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Community Hub"
            aria-label="Ekspor JSON Community Hub"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Contact Directory & Social Networks"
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
      {/* TAB 1: COMMUNITY ACTIVITY CALENDAR (T05 Calendar & Scheduling)    */}
      {/* ================================================================= */}
      {activeTab === "community-activity-calendar" && (
        <T05CalendarGrid
          selectedDate={calDate}
          onChangeDate={setCalDate}
          events={store.activities.map((a) => ({
            id: a.id,
            date: a.date,
            startHour: parseStartHour(a.timeSlot),
            timeLabel: a.timeSlot,
            title: a.title,
            meta: `${a.communityName} · ${a.format}`,
            done: a.done,
          }))}
          selectedEventId={selectedActId}
          onSelectEvent={setSelectedActId}
          onSlotClick={(hour) => {
            setSelectedActId(null);
            setActTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <div className="space-y-4">
              {selectedAct && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {selectedAct.date} · {selectedAct.timeSlot} ·{" "}
                        {selectedAct.format}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedAct.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {selectedAct.communityName} · PIC {selectedAct.pic}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs space-y-1.5 border-t border-border/60 pt-3">
                    <p className="text-muted-foreground">
                      Lokasi / Tautan:{" "}
                      <span className="text-foreground font-medium">
                        {selectedAct.locationOrLink || "—"}
                      </span>
                    </p>
                    {selectedAct.notes && (
                      <p className="text-foreground whitespace-pre-wrap">
                        {selectedAct.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleActivityDone(selectedAct.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      {selectedAct.done
                        ? "Tandai Belum Selesai"
                        : "Tandai Terlaksana"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteActivity(selectedAct.id);
                        setSelectedActId(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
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
                  if (!actTitle.trim()) return;
                  const item: CommunityActivity = {
                    id: uid("act"),
                    date: calDate,
                    timeSlot: actTime || "10:00",
                    title: actTitle.trim(),
                    communityName: actCommunity.trim() || "Komunitas Umum",
                    format: actFormat,
                    locationOrLink: actLocation.trim(),
                    pic: actPic.trim() || "Pengurus",
                    notes: actNotes.trim(),
                    done: false,
                  };
                  store.addActivity(item);
                  setActTitle("");
                  setActLocation("");
                  setActNotes("");
                  setSelectedActId(item.id);
                  setNotice("Agenda komunitas berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Aktivitas Komunitas
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Kegiatan
                  </label>
                  <input
                    type="text"
                    value={actTitle}
                    onChange={(e) => setActTitle(e.target.value)}
                    placeholder="Contoh: Diskusi Bulanan / Kopdar Alumni"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Nama Komunitas
                    </label>
                    <input
                      type="text"
                      value={actCommunity}
                      onChange={(e) => setActCommunity(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={actTime}
                      onChange={(e) => setActTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Format Acara
                    </label>
                    <select
                      value={actFormat}
                      onChange={(e) =>
                        setActFormat(
                          e.target.value as CommunityActivity["format"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Tatap Muka">Tatap Muka</option>
                      <option value="Daring / Online">Daring / Online</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Penanggung Jawab (PIC)
                    </label>
                    <input
                      type="text"
                      value={actPic}
                      onChange={(e) => setActPic(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Tautan Rapat
                  </label>
                  <input
                    type="text"
                    value={actLocation}
                    onChange={(e) => setActLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Agenda
                  </label>
                  <textarea
                    rows={2}
                    value={actNotes}
                    onChange={(e) => setActNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan ke Kalender
                </button>
              </form>
            </div>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 2: COMMUNITY PARTICIPATION TRACKER (T01 Analytics & Log)      */}
      {/* ================================================================= */}
      {activeTab === "community-participation-tracker" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Partisipasi",
                value: `${participationStats.total}`,
                sublabel: "Kehadiran tercatat",
              },
              {
                label: "Total Jam Kontribusi",
                value: `${participationStats.totalHours} jam`,
                sublabel: "Akumulasi keterlibatan",
              },
              {
                label: "Peran Aktif (Panitia/Relawan)",
                value: `${participationStats.activeRoles}`,
                sublabel: "Selain peserta reguler",
                tone: participationStats.activeRoles > 0 ? "positive" : "default",
              },
              {
                label: "Komunitas Terlibat",
                value: `${participationStats.uniqueCommunities}`,
                sublabel: "Grup unik tercatat",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Partisipasi per Komunitas"
                  subtitle="Jumlah kehadiran yang Anda catat pada tiap grup."
                  bars={participationStats.bars}
                  emptyLabel="Catat partisipasi pertama Anda pada formulir di kanan untuk melihat grafik distribusi."
                />
                <T01SvgDonutChart
                  title="Rasio Peran Kontributor"
                  pct={participationStats.contributorPct}
                  centerLabel="Kontributor"
                  legend={[
                    {
                      label: "Pembicara / Panitia / Relawan",
                      value: `${participationStats.activeRoles}`,
                    },
                    {
                      label: "Peserta Reguler",
                      value: `${participationStats.total - participationStats.activeRoles}`,
                    },
                    {
                      label: "Total Jam",
                      value: `${participationStats.totalHours} j`,
                    },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Log Riwayat Partisipasi ({store.participations.length})
                  </h2>
                </div>
                {store.participations.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada riwayat partisipasi komunitas yang dicatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.participations.map((p) => (
                      <div
                        key={p.id}
                        className="px-4 py-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {p.activityTitle}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                            {p.date} · {p.communityName} · {p.role} · {p.hours}{" "}
                            jam
                          </p>
                          {p.notes && (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              {p.notes}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteParticipation(p.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus catatan partisipasi"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!partTitle.trim() || !partCommunity.trim()) return;
                  const parsedHours = Math.max(
                    0.5,
                    Number.parseFloat(partHours) || 1
                  );
                  store.addParticipation({
                    id: uid("part"),
                    date: partDate,
                    communityName: partCommunity.trim(),
                    activityTitle: partTitle.trim(),
                    role: partRole,
                    hours: parsedHours,
                    notes: partNotes.trim(),
                  });
                  setPartTitle("");
                  setPartNotes("");
                  setNotice("Partisipasi komunitas berhasil dicatat.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Partisipasi Kegiatan
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Komunitas / Grup
                  </label>
                  <input
                    type="text"
                    value={partCommunity}
                    onChange={(e) => setPartCommunity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Kegiatan / Program
                  </label>
                  <input
                    type="text"
                    value={partTitle}
                    onChange={(e) => setPartTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={partDate}
                      onChange={(e) => setPartDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Peran
                    </label>
                    <select
                      value={partRole}
                      onChange={(e) =>
                        setPartRole(e.target.value as ParticipationRole)
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                    >
                      <option value="Peserta">Peserta</option>
                      <option value="Pembicara">Pembicara</option>
                      <option value="Panitia">Panitia</option>
                      <option value="Relawan">Relawan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Durasi (jam)
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={partHours}
                      onChange={(e) => setPartHours(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan / Hasil Kontribusi
                  </label>
                  <textarea
                    rows={2}
                    value={partNotes}
                    onChange={(e) => setPartNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Partisipasi
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GROUP MEMBERSHIP REGISTER (T03 Master-Detail)              */}
      {/* ================================================================= */}
      {activeTab === "group-membership-register" && (
        <T03MasterDetailShell
          items={filteredMemberships}
          selectedId={selectedMemId}
          onSelect={(id) => {
            setIsCreatingMem(false);
            setSelectedMemId(id);
          }}
          searchQuery={memSearch}
          onSearchChange={setMemSearch}
          searchPlaceholder="Cari nama grup, anggota, atau jabatan..."
          filterSlot={
            <select
              value={memFilterStatus}
              onChange={(e) => setMemFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Pengurus">Pengurus</option>
              <option value="Alumni">Alumni</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingMem(true);
            setSelectedMemId(null);
          }}
          newLabel="Tambah Keanggotaan"
          emptyTitle="Belum ada data keanggotaan grup"
          emptyDesc="Catat daftar komunitas yang Anda ikuti atau kelola beserta peran anggota dan tanggal bergabung."
          renderRow={(m) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {m.groupName}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {m.memberName} · {m.roleTitle} · Sejak {m.joinDate}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {m.status}
              </span>
            </div>
          )}
          renderInspector={(m) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {m.status} · Bergabung {m.joinDate}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {m.groupName}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.memberName} — {m.roleTitle}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Kontak / Kanal Grup</p>
                  <p className="font-semibold text-foreground mt-0.5 break-all">
                    {m.contactInfo || "—"}
                  </p>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">
                    Perbarui Status Keanggotaan
                  </label>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      store.upsertMembership({
                        ...m,
                        status: e.target.value as MembershipStatus,
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pengurus">Pengurus</option>
                    <option value="Alumni">Alumni</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
                {m.notes && (
                  <div>
                    <p className="text-muted-foreground">Catatan Administrasi</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {m.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteMembership(m.id);
                  setSelectedMemId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Keanggotaan
              </button>
            </div>
          )}
          isCreating={isCreatingMem}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memGroup.trim() || !memName.trim()) return;
                const item: GroupMembershipRecord = {
                  id: uid("mem"),
                  groupName: memGroup.trim(),
                  memberName: memName.trim(),
                  roleTitle: memRole.trim() || "Anggota",
                  status: memStatus,
                  joinDate: memJoinDate,
                  contactInfo: memContact.trim(),
                  notes: memNotes.trim(),
                };
                store.upsertMembership(item);
                setMemGroup("");
                setMemName("");
                setMemRole("");
                setMemContact("");
                setMemNotes("");
                setIsCreatingMem(false);
                setSelectedMemId(item.id);
                setNotice("Data keanggotaan grup berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Catatan Keanggotaan
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Komunitas / Grup
                </label>
                <input
                  type="text"
                  value={memGroup}
                  onChange={(e) => setMemGroup(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Anggota / Diri Sendiri
                  </label>
                  <input
                    type="text"
                    value={memName}
                    onChange={(e) => setMemName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Peran / Jabatan
                  </label>
                  <input
                    type="text"
                    value={memRole}
                    onChange={(e) => setMemRole(e.target.value)}
                    placeholder="Anggota / Sekretaris"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Status
                  </label>
                  <select
                    value={memStatus}
                    onChange={(e) =>
                      setMemStatus(e.target.value as MembershipStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pengurus">Pengurus</option>
                    <option value="Alumni">Alumni</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Bergabung
                  </label>
                  <input
                    type="date"
                    value={memJoinDate}
                    onChange={(e) => setMemJoinDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Kontak / Tautan Grup
                </label>
                <input
                  type="text"
                  value={memContact}
                  onChange={(e) => setMemContact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={memNotes}
                  onChange={(e) => setMemNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Keanggotaan
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingMem(false)}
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
      {/* TAB 4: COMMUNITY GUIDELINES (T02 Document Editor + T26 Player)    */}
      {/* ================================================================= */}
      {activeTab === "community-guidelines" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-xl border border-border p-1 bg-muted/40">
              <button
                type="button"
                onClick={() => setGuideMode("editor")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  guideMode === "editor"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <FileText className="size-3.5" />
                Dokumen Pedoman ({store.guidelineDocs.length})
              </button>
              <button
                type="button"
                onClick={() => setGuideMode("course")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  guideMode === "course"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <BookOpen className="size-3.5" />
                Panduan Komunitas Sehat ({store.completedGuideIds.length}/
                {HEALTHY_COMMUNITY_LESSONS.length})
              </button>
            </div>
          </div>

          {guideMode === "course" ? (
            <T26CoursePlayer
              lessons={HEALTHY_COMMUNITY_LESSONS}
              completedIds={store.completedGuideIds}
              onToggleComplete={store.toggleGuideComplete}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Saved Guidelines + Public Template Catalog */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-border bg-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-foreground">
                      Dokumen Tersimpan ({store.guidelineDocs.length})
                    </h2>
                    <button
                      type="button"
                      onClick={resetDocEditor}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      + Baru
                    </button>
                  </div>
                  {store.guidelineDocs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      Belum ada dokumen pedoman. Tulis di editor sebelah kanan atau pilih kerangka templat publik di bawah.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/70">
                      {store.guidelineDocs.map((doc) => (
                        <div
                          key={doc.id}
                          onClick={() => loadDocIntoEditor(doc)}
                          className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                            selectedDocId === doc.id
                              ? "bg-primary/8"
                              : "hover:bg-muted/30"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                              {doc.communityScope} · {doc.version} ·{" "}
                              {doc.updatedAt}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              store.deleteGuidelineDoc(doc.id);
                              if (selectedDocId === doc.id) resetDocEditor();
                            }}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                            aria-label="Hapus dokumen"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Public Template Catalog (applied only on explicit click) */}
                <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">
                      Katalog Templat Pedoman Publik
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Klik salah satu templat untuk mengisi draf editor; dokumen baru tersimpan setelah Anda menekan Simpan.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {GUIDELINE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => {
                          setSelectedDocId(null);
                          setDocTitle(tpl.title);
                          setDocScope(tpl.communityScope);
                          setDocVersion("v1.0");
                          setDocContent(tpl.content);
                          setNotice(
                            `Templat "${tpl.label}" dimuat ke editor. Sesuaikan lalu klik Simpan Dokumen.`
                          );
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl border border-border/80 hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-medium text-foreground">
                          {tpl.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {tpl.communityScope}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: T02 Structured Document Editor */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!docTitle.trim() || !docContent.trim()) return;
                  const id = selectedDocId ?? uid("guide");
                  store.upsertGuidelineDoc({
                    id,
                    title: docTitle.trim(),
                    communityScope: docScope.trim() || "Komunitas Umum",
                    version: docVersion.trim() || "v1.0",
                    updatedAt: todayIso(),
                    content: docContent.trim(),
                  });
                  setSelectedDocId(id);
                  setNotice("Dokumen pedoman komunitas berhasil disimpan.");
                }}
                className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {selectedDocId
                      ? "Sunting Dokumen Pedoman"
                      : "Buat Dokumen Pedoman Baru"}
                  </h2>
                  {selectedDocId && (
                    <button
                      type="button"
                      onClick={resetDocEditor}
                      className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Buat Draf Baru
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Judul Pedoman / Tata Tertib
                  </label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Contoh: Pedoman Tata Tertib Forum Alumni"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Lingkup Komunitas
                    </label>
                    <input
                      type="text"
                      value={docScope}
                      onChange={(e) => setDocScope(e.target.value)}
                      placeholder="Contoh: Seluruh Anggota & Pengurus"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Versi Dokumen
                    </label>
                    <input
                      type="text"
                      value={docVersion}
                      onChange={(e) => setDocVersion(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Isi Pedoman
                  </label>
                  <textarea
                    rows={12}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    placeholder="Tuliskan prinsip, etika komunikasi, hak dan kewajiban anggota, serta mekanisme moderasi..."
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed font-sans"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Simpan Dokumen
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CommunityHubSuiteApp;
