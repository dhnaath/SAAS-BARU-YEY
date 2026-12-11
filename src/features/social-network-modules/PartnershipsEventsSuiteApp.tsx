import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type PartnershipsEventsTab =
  | "partnership-pipeline"
  | "partnership-directory"
  | "social-event-planner"
  | "event-invitations"
  | "recognition-tracker";

type PartnershipStage =
  | "Penjajakan"
  | "Diskusi Lingkup"
  | "Penandatanganan"
  | "Kemitraan Aktif";

interface PartnershipRecord {
  id: string;
  partnerName: string;
  picName: string;
  contactInfo: string;
  scopeSummary: string;
  stage: PartnershipStage;
  targetDate: string;
  notes: string;
}

interface SocialEventItem {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  category: "Silaturahmi" | "Reuni" | "Makan Bersama" | "Syukuran" | "Gathering";
  venue: string;
  guestCount: number;
  hostNotes: string;
  done: boolean;
}

interface EventInvitationDoc {
  id: string;
  title: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  hostName: string;
  bodyText: string;
  updatedAt: string;
}

type RecognitionDirection = "Diberikan" | "Diterima";
type RecognitionGesture =
  | "Ucapan Terima Kasih"
  | "Piagam & Penghargaan"
  | "Bingkisan Apresiasi"
  | "Rekomendasi Publik"
  | "Dukungan Khusus";

interface RecognitionRecord {
  id: string;
  personOrOrg: string;
  direction: RecognitionDirection;
  occasion: string;
  date: string;
  gestureType: RecognitionGesture;
  notes: string;
}

interface PartnershipsEventsState {
  partnerships: PartnershipRecord[];
  socialEvents: SocialEventItem[];
  invitations: EventInvitationDoc[];
  recognitions: RecognitionRecord[];

  upsertPartnership: (item: PartnershipRecord) => void;
  updatePartnershipStage: (id: string, stage: PartnershipStage) => void;
  deletePartnership: (id: string) => void;

  addSocialEvent: (item: SocialEventItem) => void;
  toggleSocialEventDone: (id: string) => void;
  deleteSocialEvent: (id: string) => void;

  upsertInvitation: (doc: EventInvitationDoc) => void;
  deleteInvitation: (id: string) => void;

  upsertRecognition: (item: RecognitionRecord) => void;
  deleteRecognition: (id: string) => void;
}

const usePartnershipsEventsStore = create<PartnershipsEventsState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      partnerships: [],
      socialEvents: [],
      invitations: [],
      recognitions: [],

      upsertPartnership: (item) =>
        set((s) => ({
          partnerships: s.partnerships.some((p) => p.id === item.id)
            ? s.partnerships.map((p) => (p.id === item.id ? item : p))
            : [item, ...s.partnerships],
        })),
      updatePartnershipStage: (id, stage) =>
        set((s) => ({
          partnerships: s.partnerships.map((p) =>
            p.id === id ? { ...p, stage } : p
          ),
        })),
      deletePartnership: (id) =>
        set((s) => ({
          partnerships: s.partnerships.filter((p) => p.id !== id),
        })),

      addSocialEvent: (item) =>
        set((s) => ({ socialEvents: [item, ...s.socialEvents] })),
      toggleSocialEventDone: (id) =>
        set((s) => ({
          socialEvents: s.socialEvents.map((e) =>
            e.id === id ? { ...e, done: !e.done } : e
          ),
        })),
      deleteSocialEvent: (id) =>
        set((s) => ({
          socialEvents: s.socialEvents.filter((e) => e.id !== id),
        })),

      upsertInvitation: (doc) =>
        set((s) => ({
          invitations: s.invitations.some((d) => d.id === doc.id)
            ? s.invitations.map((d) => (d.id === doc.id ? doc : d))
            : [doc, ...s.invitations],
        })),
      deleteInvitation: (id) =>
        set((s) => ({
          invitations: s.invitations.filter((d) => d.id !== id),
        })),

      upsertRecognition: (item) =>
        set((s) => ({
          recognitions: s.recognitions.some((r) => r.id === item.id)
            ? s.recognitions.map((r) => (r.id === item.id ? item : r))
            : [item, ...s.recognitions],
        })),
      deleteRecognition: (id) =>
        set((s) => ({
          recognitions: s.recognitions.filter((r) => r.id !== id),
        })),
    }),
    {
      name: "social_net_partnerships_events_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const PARTNERSHIP_STAGES: PartnershipStage[] = [
  "Penjajakan",
  "Diskusi Lingkup",
  "Penandatanganan",
  "Kemitraan Aktif",
];

// Public invitation starter templates (applied ONLY upon explicit user click per AGENTS.md)
const INVITATION_TEMPLATES: Array<{
  key: string;
  label: string;
  title: string;
  bodyText: string;
}> = [
  {
    key: "silaturahmi",
    label: "Silaturahmi Keluarga / Sahabat",
    title: "Undangan Silaturahmi & Ramah Tamah",
    bodyText: [
      "Assalamu'alaikum / Salam hangat,",
      "",
      "Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Sahabat untuk hadir dalam acara silaturahmi dan ramah tamah guna mempererat tali persaudaraan.",
      "",
      "Kehadiran dan doa restu Anda akan menjadi kebahagiaan tersendiri bagi kami. Mohon konfirmasi kehadiran agar kami dapat mempersiapkan jamuan dengan sebaik-baiknya.",
      "",
      "Terima kasih banyak atas perhatian dan waktunya.",
    ].join("\n"),
  },
  {
    key: "reuni",
    label: "Reuni & Temu Kangen",
    title: "Undangan Reuni & Temu Kangen Angkatan",
    bodyText: [
      "Halo rekan-rekan sekalian,",
      "",
      "Setelah sekian lama beraktivitas di bidang masing-masing, mari luangkan waktu sejenak untuk berkumpul, bertukar kabar, dan mengenang perjalanan bersama.",
      "",
      "Acara akan diisi dengan sesi santai, makan bersama, serta foto kenangan. Ajak juga rekan seangkatan lain yang sudah terhubung dengan Anda.",
      "",
      "Sampai jumpa di lokasi!",
    ].join("\n"),
  },
  {
    key: "syukuran",
    label: "Syukuran & Makan Bersama",
    title: "Undangan Syukuran & Doa Bersama",
    bodyText: [
      "Salam sejahtera,",
      "",
      "Sebagai ungkapan rasa syukur atas pencapaian dan langkah baru yang sedang kami jalani, kami bermaksud mengundang Bapak/Ibu/Rekan untuk hadir dalam acara doa dan makan bersama.",
      "",
      "Merupakan kehormatan besar apabila Anda berkenan meluangkan waktu untuk hadir.",
    ].join("\n"),
  },
  {
    key: "gathering",
    label: "Gathering Komunitas & Mitra",
    title: "Undangan Gathering & Networking Komunitas",
    bodyText: [
      "Halo para anggota dan mitra kolaborasi,",
      "",
      "Kami mengundang Anda untuk bergabung dalam sesi Gathering & Networking sebagai ajang saling mengenal, bertukar gagasan, dan membuka peluang kolaborasi baru.",
      "",
      "Silakan membawa kartu nama atau profil singkat Anda. Ditunggu kehadirannya tepat waktu!",
    ].join("\n"),
  },
];

const TAB_META: Record<
  PartnershipsEventsTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "partnership-pipeline": {
    title: "Partnership Pipeline",
    subtitle:
      "Kelola alur penjajakan, diskusi ruang lingkup, penandatanganan, hingga kemitraan aktif secara visual dalam papan 4 tahap.",
    templateCode: "T04 Kanban Workflow Board",
  },
  "partnership-directory": {
    title: "Partnership Register",
    subtitle:
      "Direktori terstruktur seluruh mitra kolaborasi lintas organisasi lengkap dengan PIC, lingkup kerja sama, dan status terkini.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "social-event-planner": {
    title: "Social Event Planner",
    subtitle:
      "Rencanakan pertemuan silaturahmi, reuni, syukuran, dan acara sosial lengkap dengan lokasi, estimasi tamu, serta daftar cek pelaksanaan.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "event-invitations": {
    title: "Event Invitations",
    subtitle:
      "Susun dan simpan naskah undangan kegiatan sosial secara rapi, lengkap dengan templat publik siap pakai dan salin teks satu klik.",
    templateCode: "T02 Document & Invitation Editor",
  },
  "recognition-tracker": {
    title: "Recognition Tracker",
    subtitle:
      "Catat momen penghargaan, ucapan terima kasih, bingkisan apresiasi, dan pengakuan yang diberikan maupun diterima dalam jejaring.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface PartnershipsEventsSuiteAppProps {
  activeTab: PartnershipsEventsTab;
  onChangeTab: (tab: PartnershipsEventsTab) => void;
  onBackToHub: () => void;
}

export function PartnershipsEventsSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PartnershipsEventsSuiteAppProps) {
  const store = usePartnershipsEventsStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1 & 2: Partnership Pipeline (T04) & Partnership Register (T03)
  const [pName, setPName] = useState("");
  const [pPic, setPPic] = useState("");
  const [pContact, setPContact] = useState("");
  const [pScope, setPScope] = useState("");
  const [pStage, setPStage] = useState<PartnershipStage>("Penjajakan");
  const [pTargetDate, setPTargetDate] = useState(todayIso());
  const [pNotes, setPNotes] = useState("");

  const [dirSearch, setDirSearch] = useState("");
  const [dirFilterStage, setDirFilterStage] = useState("ALL");
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(
    null
  );
  const [isCreatingPartner, setIsCreatingPartner] = useState(false);

  // Tab 3: T05 Social Event Planner
  const [evDate, setEvDate] = useState(todayIso());
  const [selectedEvId, setSelectedEvId] = useState<string | null>(null);
  const [evTime, setEvTime] = useState("18:00");
  const [evTitle, setEvTitle] = useState("");
  const [evCategory, setEvCategory] =
    useState<SocialEventItem["category"]>("Silaturahmi");
  const [evVenue, setEvVenue] = useState("");
  const [evGuests, setEvGuests] = useState("10");
  const [evHostNotes, setEvHostNotes] = useState("");

  // Tab 4: T02 Event Invitations
  const [selectedInvId, setSelectedInvId] = useState<string | null>(null);
  const [invTitle, setInvTitle] = useState("");
  const [invDate, setInvDate] = useState(todayIso());
  const [invTime, setInvTime] = useState("19:00 WIB");
  const [invVenue, setInvVenue] = useState("");
  const [invHost, setInvHost] = useState("");
  const [invBody, setInvBody] = useState("");
  const [copiedInv, setCopiedInv] = useState(false);

  // Tab 5: T03 Recognition Tracker
  const [recSearch, setRecSearch] = useState("");
  const [recFilterDir, setRecFilterDir] = useState("ALL");
  const [selectedRecId, setSelectedRecId] = useState<string | null>(null);
  const [isCreatingRec, setIsCreatingRec] = useState(false);
  const [recPerson, setRecPerson] = useState("");
  const [recDir, setRecDir] = useState<RecognitionDirection>("Diberikan");
  const [recOccasion, setRecOccasion] = useState("");
  const [recDate, setRecDate] = useState(todayIso());
  const [recGesture, setRecGesture] = useState<RecognitionGesture>(
    "Ucapan Terima Kasih"
  );
  const [recNotes, setRecNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "partnership-pipeline",
        label: `Pipeline (${store.partnerships.length})`,
        active: activeTab === "partnership-pipeline",
        onSelect: () => onChangeTab("partnership-pipeline"),
      },
      {
        id: "partnership-directory",
        label: `Register (${store.partnerships.length})`,
        active: activeTab === "partnership-directory",
        onSelect: () => onChangeTab("partnership-directory"),
      },
      {
        id: "social-event-planner",
        label: `Social Events (${store.socialEvents.length})`,
        active: activeTab === "social-event-planner",
        onSelect: () => onChangeTab("social-event-planner"),
      },
      {
        id: "event-invitations",
        label: `Invitations (${store.invitations.length})`,
        active: activeTab === "event-invitations",
        onSelect: () => onChangeTab("event-invitations"),
      },
      {
        id: "recognition-tracker",
        label: `Recognition (${store.recognitions.length})`,
        active: activeTab === "recognition-tracker",
        onSelect: () => onChangeTab("recognition-tracker"),
      },
    ],
    [
      activeTab,
      store.partnerships.length,
      store.socialEvents.length,
      store.invitations.length,
      store.recognitions.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "partnership-pipeline",
        label: "Pipeline",
        count: store.partnerships.length,
      },
      {
        id: "partnership-directory",
        label: "Partner Register",
        count: store.partnerships.length,
      },
      {
        id: "social-event-planner",
        label: "Social Events",
        count: store.socialEvents.length,
      },
      {
        id: "event-invitations",
        label: "Invitations",
        count: store.invitations.length,
      },
      {
        id: "recognition-tracker",
        label: "Recognition",
        count: store.recognitions.length,
      },
    ],
    [
      store.partnerships.length,
      store.socialEvents.length,
      store.invitations.length,
      store.recognitions.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      partnerships: store.partnerships,
      socialEvents: store.socialEvents,
      invitations: store.invitations,
      recognitions: store.recognitions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `partnerships-events-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredPartners = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return store.partnerships.filter((p) => {
      if (dirFilterStage !== "ALL" && p.stage !== dirFilterStage) return false;
      if (!q) return true;
      return (
        p.partnerName.toLowerCase().includes(q) ||
        p.picName.toLowerCase().includes(q) ||
        p.scopeSummary.toLowerCase().includes(q)
      );
    });
  }, [store.partnerships, dirSearch, dirFilterStage]);

  const filteredRecognitions = useMemo(() => {
    const q = recSearch.trim().toLowerCase();
    return store.recognitions.filter((r) => {
      if (recFilterDir !== "ALL" && r.direction !== recFilterDir) return false;
      if (!q) return true;
      return (
        r.personOrOrg.toLowerCase().includes(q) ||
        r.occasion.toLowerCase().includes(q) ||
        r.gestureType.toLowerCase().includes(q)
      );
    });
  }, [store.recognitions, recSearch, recFilterDir]);

  const selectedEv =
    store.socialEvents.find((e) => e.id === selectedEvId) ?? null;

  const formattedInvitationPreview = useMemo(() => {
    const lines = [
      invTitle.trim() || "(Judul Undangan)",
      "",
      `Tanggal : ${invDate || "—"}`,
      `Waktu   : ${invTime.trim() || "—"}`,
      `Lokasi  : ${invVenue.trim() || "—"}`,
      `Pengundang : ${invHost.trim() || "—"}`,
      "",
      invBody.trim() || "(Tulis isi pesan undangan di editor)",
    ];
    return lines.join("\n");
  }, [invTitle, invDate, invTime, invVenue, invHost, invBody]);

  const handleCopyInvitation = async () => {
    try {
      await navigator.clipboard.writeText(formattedInvitationPreview);
      setCopiedInv(true);
      setNotice("Teks undangan berhasil disalin ke clipboard.");
      setTimeout(() => setCopiedInv(false), 2000);
    } catch {
      setNotice("Gagal menyalin otomatis. Anda dapat menyalin langsung dari kotak pratinjau.");
    }
  };

  const loadInvitation = (doc: EventInvitationDoc) => {
    setSelectedInvId(doc.id);
    setInvTitle(doc.title);
    setInvDate(doc.eventDate);
    setInvTime(doc.eventTime);
    setInvVenue(doc.venue);
    setInvHost(doc.hostName);
    setInvBody(doc.bodyText);
  };

  const resetInvitationEditor = () => {
    setSelectedInvId(null);
    setInvTitle("");
    setInvDate(todayIso());
    setInvTime("19:00 WIB");
    setInvVenue("");
    setInvHost("");
    setInvBody("");
  };

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PartnershipsEventsTab)}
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
            title="Ekspor JSON Partnerships & Events"
            aria-label="Ekspor JSON Partnerships & Events"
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
      {/* TAB 1: PARTNERSHIP PIPELINE (T04 4-Stage Kanban Workflow Board)   */}
      {/* ================================================================= */}
      {activeTab === "partnership-pipeline" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={PARTNERSHIP_STAGES.map((st) => ({
              label: st,
              value: `${store.partnerships.filter((p) => p.stage === st).length}`,
              sublabel: "Inisiatif kemitraan",
              tone: st === "Kemitraan Aktif" ? "positive" : "default",
            }))}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PARTNERSHIP_STAGES.map((stage, stageIdx) => {
                const list = store.partnerships.filter(
                  (p) => p.stage === stage
                );
                const nextStage = PARTNERSHIP_STAGES[stageIdx + 1];
                return (
                  <section
                    key={stage}
                    className="rounded-2xl border border-border bg-card p-3.5 space-y-3 min-h-[260px]"
                  >
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <h2 className="text-xs font-bold text-foreground">
                        {stage}
                      </h2>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {list.length}
                      </span>
                    </div>

                    {list.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground py-8 text-center">
                        Belum ada mitra di tahap ini
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {list.map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground">
                                  {p.partnerName}
                                </p>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  PIC {p.picName} · Target {p.targetDate}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => store.deletePartnership(p.id)}
                                className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                                aria-label="Hapus mitra"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                            {p.scopeSummary && (
                              <p className="text-[11px] text-muted-foreground line-clamp-2">
                                {p.scopeSummary}
                              </p>
                            )}
                            {nextStage && (
                              <button
                                type="button"
                                onClick={() =>
                                  store.updatePartnershipStage(p.id, nextStage)
                                }
                                className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                              >
                                Lanjut ke {nextStage}
                                <ArrowRight className="size-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            <aside className="xl:col-span-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pName.trim()) return;
                  store.upsertPartnership({
                    id: uid("prt"),
                    partnerName: pName.trim(),
                    picName: pPic.trim() || "—",
                    contactInfo: pContact.trim(),
                    scopeSummary: pScope.trim(),
                    stage: pStage,
                    targetDate: pTargetDate,
                    notes: pNotes.trim(),
                  });
                  setPName("");
                  setPPic("");
                  setPContact("");
                  setPScope("");
                  setPNotes("");
                  setNotice("Inisiatif kemitraan ditambahkan ke pipeline.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Calon Mitra
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Organisasi / Mitra
                  </label>
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kontak Utama (PIC)
                  </label>
                  <input
                    type="text"
                    value={pPic}
                    onChange={(e) => setPPic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tahap Awal
                  </label>
                  <select
                    value={pStage}
                    onChange={(e) =>
                      setPStage(e.target.value as PartnershipStage)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {PARTNERSHIP_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lingkup Kerja Sama
                  </label>
                  <input
                    type="text"
                    value={pScope}
                    onChange={(e) => setPScope(e.target.value)}
                    placeholder="Contoh: Program bersama / Sponsor"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Target Tanggal
                  </label>
                  <input
                    type="date"
                    value={pTargetDate}
                    onChange={(e) => setPTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Tambah ke Pipeline
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PARTNERSHIP REGISTER (T03 Master-Detail, shared store)     */}
      {/* ================================================================= */}
      {activeTab === "partnership-directory" && (
        <T03MasterDetailShell
          items={filteredPartners}
          selectedId={selectedPartnerId}
          onSelect={(id) => {
            setIsCreatingPartner(false);
            setSelectedPartnerId(id);
          }}
          searchQuery={dirSearch}
          onSearchChange={setDirSearch}
          searchPlaceholder="Cari nama mitra, PIC, atau lingkup kolaborasi..."
          filterSlot={
            <select
              value={dirFilterStage}
              onChange={(e) => setDirFilterStage(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Tahap</option>
              {PARTNERSHIP_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingPartner(true);
            setSelectedPartnerId(null);
          }}
          newLabel="Tambah Mitra"
          emptyTitle="Belum ada mitra tercatat di registri"
          emptyDesc="Tambahkan mitra kolaborasi di sini atau melalui Partnership Pipeline; kedua tampilan berbagi data yang sama."
          renderRow={(p) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {p.partnerName}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  PIC {p.picName} · {p.scopeSummary || "Lingkup umum"} · Target{" "}
                  {p.targetDate}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {p.stage}
              </span>
            </div>
          )}
          renderInspector={(p) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {p.stage} · Target {p.targetDate}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {p.partnerName}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  PIC {p.picName}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Kontak / Email</p>
                  <p className="font-semibold text-foreground mt-0.5 break-all">
                    {p.contactInfo || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Lingkup Kerja Sama</p>
                  <p className="text-foreground mt-0.5">
                    {p.scopeSummary || "—"}
                  </p>
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">
                    Tahap Kemitraan
                  </label>
                  <select
                    value={p.stage}
                    onChange={(e) =>
                      store.updatePartnershipStage(
                        p.id,
                        e.target.value as PartnershipStage
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                  >
                    {PARTNERSHIP_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                {p.notes && (
                  <div>
                    <p className="text-muted-foreground">Catatan Kemitraan</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {p.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deletePartnership(p.id);
                  setSelectedPartnerId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Mitra
              </button>
            </div>
          )}
          isCreating={isCreatingPartner}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pName.trim()) return;
                const item: PartnershipRecord = {
                  id: uid("prt"),
                  partnerName: pName.trim(),
                  picName: pPic.trim() || "—",
                  contactInfo: pContact.trim(),
                  scopeSummary: pScope.trim(),
                  stage: pStage,
                  targetDate: pTargetDate,
                  notes: pNotes.trim(),
                };
                store.upsertPartnership(item);
                setPName("");
                setPPic("");
                setPContact("");
                setPScope("");
                setPNotes("");
                setIsCreatingPartner(false);
                setSelectedPartnerId(item.id);
                setNotice("Data mitra berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Mitra Baru
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Mitra / Organisasi
                </label>
                <input
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    PIC
                  </label>
                  <input
                    type="text"
                    value={pPic}
                    onChange={(e) => setPPic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kontak
                  </label>
                  <input
                    type="text"
                    value={pContact}
                    onChange={(e) => setPContact(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tahap
                  </label>
                  <select
                    value={pStage}
                    onChange={(e) =>
                      setPStage(e.target.value as PartnershipStage)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {PARTNERSHIP_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Target Tanggal
                  </label>
                  <input
                    type="date"
                    value={pTargetDate}
                    onChange={(e) => setPTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Lingkup Kerja Sama
                </label>
                <input
                  type="text"
                  value={pScope}
                  onChange={(e) => setPScope(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={pNotes}
                  onChange={(e) => setPNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Mitra
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingPartner(false)}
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
      {/* TAB 3: SOCIAL EVENT PLANNER (T05 Calendar & Scheduling)           */}
      {/* ================================================================= */}
      {activeTab === "social-event-planner" && (
        <T05CalendarGrid
          selectedDate={evDate}
          onChangeDate={setEvDate}
          events={store.socialEvents.map((e) => ({
            id: e.id,
            date: e.date,
            startHour: parseStartHour(e.timeSlot),
            timeLabel: e.timeSlot,
            title: e.title,
            meta: `${e.category} · ${e.guestCount} tamu · ${e.venue}`,
            done: e.done,
          }))}
          selectedEventId={selectedEvId}
          onSelectEvent={setSelectedEvId}
          onSlotClick={(hour) => {
            setSelectedEvId(null);
            setEvTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <div className="space-y-4">
              {selectedEv && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {selectedEv.date} · {selectedEv.timeSlot} ·{" "}
                      {selectedEv.category}
                    </p>
                    <h3 className="text-base font-bold text-foreground mt-0.5">
                      {selectedEv.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                      Lokasi {selectedEv.venue} · Estimasi{" "}
                      {selectedEv.guestCount} tamu
                    </p>
                  </div>
                  {selectedEv.hostNotes && (
                    <p className="text-xs text-foreground border-t border-border/60 pt-3 whitespace-pre-wrap">
                      {selectedEv.hostNotes}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleSocialEventDone(selectedEv.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      {selectedEv.done
                        ? "Tandai Belum Terlaksana"
                        : "Tandai Terlaksana"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteSocialEvent(selectedEv.id);
                        setSelectedEvId(null);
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
                  if (!evTitle.trim()) return;
                  const item: SocialEventItem = {
                    id: uid("sev"),
                    date: evDate,
                    timeSlot: evTime || "18:00",
                    title: evTitle.trim(),
                    category: evCategory,
                    venue: evVenue.trim() || "—",
                    guestCount: Math.max(1, Number.parseInt(evGuests, 10) || 1),
                    hostNotes: evHostNotes.trim(),
                    done: false,
                  };
                  store.addSocialEvent(item);
                  setEvTitle("");
                  setEvVenue("");
                  setEvHostNotes("");
                  setSelectedEvId(item.id);
                  setNotice("Acara sosial berhasil ditambahkan ke jadwal.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Rencanakan Acara Sosial
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Acara
                  </label>
                  <input
                    type="text"
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="Contoh: Makan Malam Silaturahmi / Reuni"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori
                    </label>
                    <select
                      value={evCategory}
                      onChange={(e) =>
                        setEvCategory(
                          e.target.value as SocialEventItem["category"]
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                    >
                      <option value="Silaturahmi">Silaturahmi</option>
                      <option value="Reuni">Reuni</option>
                      <option value="Makan Bersama">Makan Bersama</option>
                      <option value="Syukuran">Syukuran</option>
                      <option value="Gathering">Gathering</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={evTime}
                      onChange={(e) => setEvTime(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Est. Tamu
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={evGuests}
                      onChange={(e) => setEvGuests(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Tempat
                  </label>
                  <input
                    type="text"
                    value={evVenue}
                    onChange={(e) => setEvVenue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Tuan Rumah / Persiapan
                  </label>
                  <textarea
                    rows={2}
                    value={evHostNotes}
                    onChange={(e) => setEvHostNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal Acara
                </button>
              </form>
            </div>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 4: EVENT INVITATIONS (T02 Document & Invitation Editor)       */}
      {/* ================================================================= */}
      {activeTab === "event-invitations" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Saved Invitations & Public Template Catalog */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Undangan Tersimpan ({store.invitations.length})
                </h2>
                <button
                  type="button"
                  onClick={resetInvitationEditor}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  + Baru
                </button>
              </div>
              {store.invitations.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada naskah undangan tersimpan. Mulai tulis di editor kanan atau pilih templat publik di bawah.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.invitations.map((inv) => (
                    <div
                      key={inv.id}
                      onClick={() => loadInvitation(inv)}
                      className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                        selectedInvId === inv.id
                          ? "bg-primary/8"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {inv.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          {inv.eventDate} · {inv.venue || "Lokasi belum diisi"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteInvitation(inv.id);
                          if (selectedInvId === inv.id) resetInvitationEditor();
                        }}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus undangan"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
              <div>
                <h3 className="text-xs font-semibold text-foreground">
                  Katalog Templat Undangan Publik
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Pilih templat untuk mengisi editor secara cepat; tersimpan hanya saat Anda menekan Simpan Undangan.
                </p>
              </div>
              <div className="space-y-1.5">
                {INVITATION_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => {
                      setSelectedInvId(null);
                      setInvTitle(tpl.title);
                      setInvBody(tpl.bodyText);
                      setNotice(
                        `Templat "${tpl.label}" dimuat ke editor undangan.`
                      );
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl border border-border/80 hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-foreground">
                      {tpl.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Structured Editor + Live Copyable Preview */}
          <div className="lg:col-span-8 space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!invTitle.trim() || !invBody.trim()) return;
                const id = selectedInvId ?? uid("inv");
                store.upsertInvitation({
                  id,
                  title: invTitle.trim(),
                  eventDate: invDate,
                  eventTime: invTime.trim(),
                  venue: invVenue.trim(),
                  hostName: invHost.trim(),
                  bodyText: invBody.trim(),
                  updatedAt: todayIso(),
                });
                setSelectedInvId(id);
                setNotice("Naskah undangan berhasil disimpan.");
              }}
              className="rounded-2xl border border-border bg-card p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
                <h2 className="text-sm font-semibold text-foreground">
                  Editor Naskah Undangan
                </h2>
                <button
                  type="button"
                  onClick={handleCopyInvitation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  {copiedInv ? (
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {copiedInv ? "Tersalin" : "Salin Teks Siap Kirim"}
                </button>
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Judul Undangan
                </label>
                <input
                  type="text"
                  value={invTitle}
                  onChange={(e) => setInvTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Acara
                  </label>
                  <input
                    type="date"
                    value={invDate}
                    onChange={(e) => setInvDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Waktu
                  </label>
                  <input
                    type="text"
                    value={invTime}
                    onChange={(e) => setInvTime(e.target.value)}
                    placeholder="19:00 WIB - selesai"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Alamat
                  </label>
                  <input
                    type="text"
                    value={invVenue}
                    onChange={(e) => setInvVenue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Pengundang / Tuan Rumah
                  </label>
                  <input
                    type="text"
                    value={invHost}
                    onChange={(e) => setInvHost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Isi Pesan Undangan
                </label>
                <textarea
                  rows={7}
                  value={invBody}
                  onChange={(e) => setInvBody(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                  required
                />
              </div>

              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Undangan
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground">
                Pratinjau Teks Siap Kirim (WhatsApp / Email)
              </h3>
              <pre className="whitespace-pre-wrap font-sans text-xs text-foreground bg-muted/30 rounded-xl p-4 border border-border/60 leading-relaxed">
                {formattedInvitationPreview}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: RECOGNITION TRACKER (T03 Master-Detail)                    */}
      {/* ================================================================= */}
      {activeTab === "recognition-tracker" && (
        <T03MasterDetailShell
          items={filteredRecognitions}
          selectedId={selectedRecId}
          onSelect={(id) => {
            setIsCreatingRec(false);
            setSelectedRecId(id);
          }}
          searchQuery={recSearch}
          onSearchChange={setRecSearch}
          searchPlaceholder="Cari nama penerima/pemberi, momen, atau bentuk apresiasi..."
          filterSlot={
            <select
              value={recFilterDir}
              onChange={(e) => setRecFilterDir(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Arah</option>
              <option value="Diberikan">Diberikan</option>
              <option value="Diterima">Diterima</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingRec(true);
            setSelectedRecId(null);
          }}
          newLabel="Catat Apresiasi"
          emptyTitle="Belum ada catatan penghargaan atau apresiasi"
          emptyDesc="Rekam ucapan terima kasih, penghargaan, atau bentuk apresiasi yang Anda berikan maupun terima dari jejaring."
          renderRow={(r) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {r.personOrOrg}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {r.date} · {r.gestureType} · {r.occasion}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {r.direction}
              </span>
            </div>
          )}
          renderInspector={(r) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {r.direction} · {r.date} · {r.gestureType}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {r.personOrOrg}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Momen: {r.occasion}
                </p>
              </div>
              {r.notes && (
                <div className="text-xs border-t border-border/60 pt-3">
                  <p className="text-muted-foreground">Catatan Apresiasi</p>
                  <p className="text-foreground mt-1 whitespace-pre-wrap">
                    {r.notes}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteRecognition(r.id);
                  setSelectedRecId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Catatan
              </button>
            </div>
          )}
          isCreating={isCreatingRec}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!recPerson.trim() || !recOccasion.trim()) return;
                const item: RecognitionRecord = {
                  id: uid("rec"),
                  personOrOrg: recPerson.trim(),
                  direction: recDir,
                  occasion: recOccasion.trim(),
                  date: recDate,
                  gestureType: recGesture,
                  notes: recNotes.trim(),
                };
                store.upsertRecognition(item);
                setRecPerson("");
                setRecOccasion("");
                setRecNotes("");
                setIsCreatingRec(false);
                setSelectedRecId(item.id);
                setNotice("Catatan apresiasi berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Apresiasi / Penghargaan
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Orang / Organisasi
                </label>
                <input
                  type="text"
                  value={recPerson}
                  onChange={(e) => setRecPerson(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Arah Apresiasi
                  </label>
                  <select
                    value={recDir}
                    onChange={(e) =>
                      setRecDir(e.target.value as RecognitionDirection)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Diberikan">Diberikan</option>
                    <option value="Diterima">Diterima</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={recDate}
                    onChange={(e) => setRecDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Bentuk Apresiasi
                </label>
                <select
                  value={recGesture}
                  onChange={(e) =>
                    setRecGesture(e.target.value as RecognitionGesture)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Ucapan Terima Kasih">Ucapan Terima Kasih</option>
                  <option value="Piagam & Penghargaan">
                    Piagam &amp; Penghargaan
                  </option>
                  <option value="Bingkisan Apresiasi">Bingkisan Apresiasi</option>
                  <option value="Rekomendasi Publik">Rekomendasi Publik</option>
                  <option value="Dukungan Khusus">Dukungan Khusus</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Momen / Alasan
                </label>
                <input
                  type="text"
                  value={recOccasion}
                  onChange={(e) => setRecOccasion(e.target.value)}
                  placeholder="Contoh: Bantuan proyek / Kontribusi komunitas"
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
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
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
                  onClick={() => setIsCreatingRec(false)}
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

export default PartnershipsEventsSuiteApp;
