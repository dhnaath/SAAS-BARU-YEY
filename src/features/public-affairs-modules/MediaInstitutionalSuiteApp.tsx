import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  Download,
  FilePlus2,
  FileText,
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

export type MediaInstitutionalTab =
  | "media-contact-register"
  | "media-briefing-planner"
  | "stakeholder-mapping"
  | "stakeholder-engagement-tracker"
  | "government-relations-calendar"
  | "interagency-action-register";

interface MediaContact {
  id: string;
  name: string;
  outlet: string;
  mediaType: "Media Online" | "Cetak / Koran" | "TV & Radio" | "Komunitas / Podcast";
  beat: string;
  contactInfo: string;
  notes: string;
}

interface MediaBriefingDoc {
  id: string;
  date: string;
  title: string;
  spokesperson: string;
  venueOrChannel: string;
  keyMessages: string;
  anticipatedQa: string;
  invitedMedia: string;
}

type StakeholderQuadrant =
  | "Kelola Erat (Tinggi/Tinggi)"
  | "Jaga Kepuasan (Pengaruh Tinggi)"
  | "Beri Informasi (Minat Tinggi)"
  | "Pantau Rutin (Rendah/Rendah)";

interface StakeholderMapItem {
  id: string;
  name: string;
  organization: string;
  role: string;
  quadrant: StakeholderQuadrant;
  stance: "Pendukung" | "Netral" | "Kritis";
  notes: string;
}

interface StakeholderEngagementLog {
  id: string;
  date: string;
  stakeholderName: string;
  organization: string;
  channel: "Audiensi Langsung" | "Rapat Daring" | "Surat Resmi" | "Forum Bersama";
  topic: string;
  commitments: string;
  nextFollowUpDate: string;
}

interface GovRelationsEvent {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  institution: string;
  counterpart: string;
  agendaType: "Audiensi" | "Rapat Koordinasi" | "Rapat Dengar Pendapat" | "Kunjungan Kerja";
  location: string;
  done: boolean;
}

interface InteragencyActionItem {
  id: string;
  title: string;
  partnerAgency: string;
  mouReference: string;
  picName: string;
  dueDate: string;
  status: "Direncanakan" | "Berjalan" | "Menunggu Instansi" | "Selesai";
  notes: string;
}

interface MediaInstitutionalState {
  mediaContacts: MediaContact[];
  briefings: MediaBriefingDoc[];
  stakeholders: StakeholderMapItem[];
  engagements: StakeholderEngagementLog[];
  govEvents: GovRelationsEvent[];
  interagencyActions: InteragencyActionItem[];

  upsertMediaContact: (item: MediaContact) => void;
  deleteMediaContact: (id: string) => void;

  upsertBriefing: (item: MediaBriefingDoc) => void;
  deleteBriefing: (id: string) => void;

  addStakeholder: (item: StakeholderMapItem) => void;
  updateStakeholderQuadrant: (id: string, quadrant: StakeholderQuadrant) => void;
  deleteStakeholder: (id: string) => void;

  upsertEngagement: (item: StakeholderEngagementLog) => void;
  deleteEngagement: (id: string) => void;

  addGovEvent: (item: GovRelationsEvent) => void;
  toggleGovEvent: (id: string) => void;
  deleteGovEvent: (id: string) => void;

  upsertInteragencyAction: (item: InteragencyActionItem) => void;
  deleteInteragencyAction: (id: string) => void;
}

const useMediaInstitutionalStore = create<MediaInstitutionalState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      mediaContacts: [],
      briefings: [],
      stakeholders: [],
      engagements: [],
      govEvents: [],
      interagencyActions: [],

      upsertMediaContact: (item) =>
        set((s) => ({
          mediaContacts: s.mediaContacts.some((m) => m.id === item.id)
            ? s.mediaContacts.map((m) => (m.id === item.id ? item : m))
            : [item, ...s.mediaContacts],
        })),
      deleteMediaContact: (id) =>
        set((s) => ({
          mediaContacts: s.mediaContacts.filter((m) => m.id !== id),
        })),

      upsertBriefing: (item) =>
        set((s) => ({
          briefings: s.briefings.some((b) => b.id === item.id)
            ? s.briefings.map((b) => (b.id === item.id ? item : b))
            : [item, ...s.briefings],
        })),
      deleteBriefing: (id) =>
        set((s) => ({ briefings: s.briefings.filter((b) => b.id !== id) })),

      addStakeholder: (item) =>
        set((s) => ({ stakeholders: [item, ...s.stakeholders] })),
      updateStakeholderQuadrant: (id, quadrant) =>
        set((s) => ({
          stakeholders: s.stakeholders.map((st) =>
            st.id === id ? { ...st, quadrant } : st
          ),
        })),
      deleteStakeholder: (id) =>
        set((s) => ({
          stakeholders: s.stakeholders.filter((st) => st.id !== id),
        })),

      upsertEngagement: (item) =>
        set((s) => ({
          engagements: s.engagements.some((e) => e.id === item.id)
            ? s.engagements.map((e) => (e.id === item.id ? item : e))
            : [item, ...s.engagements],
        })),
      deleteEngagement: (id) =>
        set((s) => ({
          engagements: s.engagements.filter((e) => e.id !== id),
        })),

      addGovEvent: (item) =>
        set((s) => ({ govEvents: [item, ...s.govEvents] })),
      toggleGovEvent: (id) =>
        set((s) => ({
          govEvents: s.govEvents.map((g) =>
            g.id === id ? { ...g, done: !g.done } : g
          ),
        })),
      deleteGovEvent: (id) =>
        set((s) => ({ govEvents: s.govEvents.filter((g) => g.id !== id) })),

      upsertInteragencyAction: (item) =>
        set((s) => ({
          interagencyActions: s.interagencyActions.some((a) => a.id === item.id)
            ? s.interagencyActions.map((a) => (a.id === item.id ? item : a))
            : [item, ...s.interagencyActions],
        })),
      deleteInteragencyAction: (id) =>
        set((s) => ({
          interagencyActions: s.interagencyActions.filter((a) => a.id !== id),
        })),
    }),
    {
      name: "public_affairs_media_institutions_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const QUADRANTS: Array<{ id: StakeholderQuadrant; subtitle: string }> = [
  {
    id: "Kelola Erat (Tinggi/Tinggi)",
    subtitle: "Pengaruh tinggi · Minat tinggi — libatkan secara intensif",
  },
  {
    id: "Jaga Kepuasan (Pengaruh Tinggi)",
    subtitle: "Pengaruh tinggi · Minat rendah — sampaikan ringkasan eksekutif",
  },
  {
    id: "Beri Informasi (Minat Tinggi)",
    subtitle: "Pengaruh rendah · Minat tinggi — jaga transparansi berkala",
  },
  {
    id: "Pantau Rutin (Rendah/Rendah)",
    subtitle: "Pengaruh rendah · Minat rendah — pantau perkembangan umum",
  },
];

const TAB_META: Record<
  MediaInstitutionalTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "media-contact-register": {
    title: "Media Contact Register",
    subtitle:
      "Direktori jurnalis, redaktur, dan mitra media massa lintas desk pemberitaan beserta catatan komunikasi.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "media-briefing-planner": {
    title: "Media Briefing Planner",
    subtitle:
      "Susun panduan konferensi pers dan media briefing: juru bicara, pesan kunci, antisipasi pertanyaan (Q&A), dan daftar undangan.",
    templateCode: "T02 Document & Briefing Editor",
  },
  "stakeholder-mapping": {
    title: "Stakeholder Mapping",
    subtitle:
      "Petakan pengaruh dan tingkat kepentingan pemangku kepentingan eksternal ke dalam matriks 4 kuadran strategi komunikasi.",
    templateCode: "T01 Power-Interest Matrix Tool",
  },
  "stakeholder-engagement-tracker": {
    title: "Stakeholder Engagement Tracker",
    subtitle:
      "Catat riwayat audiensi, komitmen tindak lanjut, dan jadwal komunikasi berikutnya dengan setiap pemangku kepentingan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "government-relations-calendar": {
    title: "Government Relations Calendar",
    subtitle:
      "Jadwalkan agenda audiensi kelembagaan, rapat koordinasi kementerian/daerah, dan pertemuan resmi protokol pemerintahan.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "interagency-action-register": {
    title: "Interagency Action Register",
    subtitle:
      "Pantau tindak lanjut nota kesepahaman (MoU), program kerja bersama, serta penanggung jawab aksi koordinasi antarinstansi.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface MediaInstitutionalSuiteAppProps {
  activeTab: MediaInstitutionalTab;
  onChangeTab: (tab: MediaInstitutionalTab) => void;
  onBackToHub: () => void;
}

export function MediaInstitutionalSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: MediaInstitutionalSuiteAppProps) {
  const store = useMediaInstitutionalStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T03 Media Contact Register
  const [mcSearch, setMcSearch] = useState("");
  const [mcFilterType, setMcFilterType] = useState("ALL");
  const [selectedMcId, setSelectedMcId] = useState<string | null>(null);
  const [isCreatingMc, setIsCreatingMc] = useState(false);
  const [mcName, setMcName] = useState("");
  const [mcOutlet, setMcOutlet] = useState("");
  const [mcType, setMcType] = useState<MediaContact["mediaType"]>("Media Online");
  const [mcBeat, setMcBeat] = useState("");
  const [mcContact, setMcContact] = useState("");
  const [mcNotes, setMcNotes] = useState("");

  // Tab 2: T02 Media Briefing Planner
  const [editingBrId, setEditingBrId] = useState<string | null>(null);
  const [brDate, setBrDate] = useState(todayIso());
  const [brTitle, setBrTitle] = useState("");
  const [brSpokes, setBrSpokes] = useState("");
  const [brVenue, setBrVenue] = useState("");
  const [brMessages, setBrMessages] = useState("");
  const [brQa, setBrQa] = useState("");
  const [brInvited, setBrInvited] = useState("");

  // Tab 3: Stakeholder Mapping
  const [stName, setStName] = useState("");
  const [stOrg, setStOrg] = useState("");
  const [stRole, setStRole] = useState("");
  const [stQuad, setStQuad] = useState<StakeholderQuadrant>(
    "Kelola Erat (Tinggi/Tinggi)"
  );
  const [stStance, setStStance] =
    useState<StakeholderMapItem["stance"]>("Netral");
  const [stNotes, setStNotes] = useState("");

  // Tab 4: T03 Stakeholder Engagement Tracker
  const [engSearch, setEngSearch] = useState("");
  const [engFilterCh, setEngFilterCh] = useState("ALL");
  const [selectedEngId, setSelectedEngId] = useState<string | null>(null);
  const [isCreatingEng, setIsCreatingEng] = useState(false);
  const [engDate, setEngDate] = useState(todayIso());
  const [engName, setEngName] = useState("");
  const [engOrg, setEngOrg] = useState("");
  const [engChannel, setEngChannel] =
    useState<StakeholderEngagementLog["channel"]>("Audiensi Langsung");
  const [engTopic, setEngTopic] = useState("");
  const [engCommit, setEngCommit] = useState("");
  const [engNextDate, setEngNextDate] = useState("");

  // Tab 5: T05 Government Relations Calendar
  const [govDate, setGovDate] = useState(todayIso());
  const [selectedGovId, setSelectedGovId] = useState<string | null>(null);
  const [govTime, setGovTime] = useState("09:00");
  const [govTitle, setGovTitle] = useState("");
  const [govInst, setGovInst] = useState("");
  const [govCounterpart, setGovCounterpart] = useState("");
  const [govType, setGovType] =
    useState<GovRelationsEvent["agendaType"]>("Audiensi");
  const [govLoc, setGovLoc] = useState("");

  // Tab 6: T03 Interagency Action Register
  const [iaSearch, setIaSearch] = useState("");
  const [iaFilterStatus, setIaFilterStatus] = useState("ALL");
  const [selectedIaId, setSelectedIaId] = useState<string | null>(null);
  const [isCreatingIa, setIsCreatingIa] = useState(false);
  const [iaTitle, setIaTitle] = useState("");
  const [iaPartner, setIaPartner] = useState("");
  const [iaMou, setIaMou] = useState("");
  const [iaPic, setIaPic] = useState("");
  const [iaDue, setIaDue] = useState(todayIso());
  const [iaNotes, setIaNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "media-contact-register",
        label: `Media Contacts (${store.mediaContacts.length})`,
        active: activeTab === "media-contact-register",
        onSelect: () => onChangeTab("media-contact-register"),
      },
      {
        id: "media-briefing-planner",
        label: `Media Briefings (${store.briefings.length})`,
        active: activeTab === "media-briefing-planner",
        onSelect: () => onChangeTab("media-briefing-planner"),
      },
      {
        id: "stakeholder-mapping",
        label: `Stakeholder Map (${store.stakeholders.length})`,
        active: activeTab === "stakeholder-mapping",
        onSelect: () => onChangeTab("stakeholder-mapping"),
      },
      {
        id: "stakeholder-engagement-tracker",
        label: `Engagements (${store.engagements.length})`,
        active: activeTab === "stakeholder-engagement-tracker",
        onSelect: () => onChangeTab("stakeholder-engagement-tracker"),
      },
      {
        id: "government-relations-calendar",
        label: `Gov Calendar (${store.govEvents.length})`,
        active: activeTab === "government-relations-calendar",
        onSelect: () => onChangeTab("government-relations-calendar"),
      },
      {
        id: "interagency-action-register",
        label: `Interagency Actions (${store.interagencyActions.length})`,
        active: activeTab === "interagency-action-register",
        onSelect: () => onChangeTab("interagency-action-register"),
      },
    ],
    [
      activeTab,
      store.mediaContacts.length,
      store.briefings.length,
      store.stakeholders.length,
      store.engagements.length,
      store.govEvents.length,
      store.interagencyActions.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "media-contact-register",
        label: "Media Contacts",
        count: store.mediaContacts.length,
      },
      {
        id: "media-briefing-planner",
        label: "Briefings",
        count: store.briefings.length,
      },
      {
        id: "stakeholder-mapping",
        label: "Stakeholder Map",
        count: store.stakeholders.length,
      },
      {
        id: "stakeholder-engagement-tracker",
        label: "Engagements",
        count: store.engagements.length,
      },
      {
        id: "government-relations-calendar",
        label: "Gov Calendar",
        count: store.govEvents.length,
      },
      {
        id: "interagency-action-register",
        label: "Interagency",
        count: store.interagencyActions.length,
      },
    ],
    [
      store.mediaContacts.length,
      store.briefings.length,
      store.stakeholders.length,
      store.engagements.length,
      store.govEvents.length,
      store.interagencyActions.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mediaContacts: store.mediaContacts,
      briefings: store.briefings,
      stakeholders: store.stakeholders,
      engagements: store.engagements,
      govEvents: store.govEvents,
      interagencyActions: store.interagencyActions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `media-institutional-relations-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetBriefingEditor = () => {
    setEditingBrId(null);
    setBrDate(todayIso());
    setBrTitle("");
    setBrSpokes("");
    setBrVenue("");
    setBrMessages("");
    setBrQa("");
    setBrInvited("");
  };

  const filteredContacts = useMemo(() => {
    const q = mcSearch.trim().toLowerCase();
    return store.mediaContacts.filter((m) => {
      if (mcFilterType !== "ALL" && m.mediaType !== mcFilterType) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.outlet.toLowerCase().includes(q) ||
        m.beat.toLowerCase().includes(q)
      );
    });
  }, [store.mediaContacts, mcSearch, mcFilterType]);

  const filteredEngagements = useMemo(() => {
    const q = engSearch.trim().toLowerCase();
    return store.engagements
      .filter((e) => {
        if (engFilterCh !== "ALL" && e.channel !== engFilterCh) return false;
        if (!q) return true;
        return (
          e.stakeholderName.toLowerCase().includes(q) ||
          e.organization.toLowerCase().includes(q) ||
          e.topic.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.engagements, engSearch, engFilterCh]);

  const filteredActions = useMemo(() => {
    const q = iaSearch.trim().toLowerCase();
    return store.interagencyActions.filter((a) => {
      if (iaFilterStatus !== "ALL" && a.status !== iaFilterStatus) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.partnerAgency.toLowerCase().includes(q) ||
        a.mouReference.toLowerCase().includes(q) ||
        a.picName.toLowerCase().includes(q)
      );
    });
  }, [store.interagencyActions, iaSearch, iaFilterStatus]);

  const selectedGov =
    store.govEvents.find((g) => g.id === selectedGovId) ?? null;

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as MediaInstitutionalTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke MPA: Master of Public Administration"
            aria-label="Kembali ke MPA: Master of Public Administration"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Media, Stakeholder & Kelembagaan"
            aria-label="Ekspor JSON Media, Stakeholder & Kelembagaan"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="MPA: Master of Public Administration"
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
      {/* TAB 1: MEDIA CONTACT REGISTER (T03 Master-Detail)                 */}
      {/* ================================================================= */}
      {activeTab === "media-contact-register" && (
        <T03MasterDetailShell
          items={filteredContacts}
          selectedId={selectedMcId}
          onSelect={(id) => {
            setIsCreatingMc(false);
            setSelectedMcId(id);
          }}
          searchQuery={mcSearch}
          onSearchChange={setMcSearch}
          searchPlaceholder="Cari nama jurnalis, redaksi media, atau desk liputan..."
          filterSlot={
            <select
              value={mcFilterType}
              onChange={(e) => setMcFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Jenis Media</option>
              <option value="Media Online">Media Online</option>
              <option value="Cetak / Koran">Cetak / Koran</option>
              <option value="TV & Radio">TV &amp; Radio</option>
              <option value="Komunitas / Podcast">Komunitas / Podcast</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingMc(true);
            setSelectedMcId(null);
          }}
          newLabel="Tambah Kontak Media"
          emptyTitle="Belum ada kontak jurnalis atau media tercatat"
          emptyDesc="Bangun direktori kontak redaksi, wartawan, dan media lokal/nasional agar koordinasi publikasi berjalan rapi."
          renderRow={(m) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {m.name} · {m.outlet}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {m.mediaType} · Desk {m.beat}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {m.contactInfo}
              </span>
            </div>
          )}
          renderInspector={(m) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {m.mediaType} · Desk {m.beat}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {m.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.outlet}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Kontak Redaksi / HP / Email</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {m.contactInfo || "—"}
                  </p>
                </div>
                {m.notes && (
                  <div>
                    <p className="text-muted-foreground">Catatan Interaksi</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {m.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteMediaContact(m.id);
                  setSelectedMcId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Kontak Media
              </button>
            </div>
          )}
          isCreating={isCreatingMc}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!mcName.trim() || !mcOutlet.trim()) return;
                const item: MediaContact = {
                  id: uid("mc"),
                  name: mcName.trim(),
                  outlet: mcOutlet.trim(),
                  mediaType: mcType,
                  beat: mcBeat.trim() || "Umum",
                  contactInfo: mcContact.trim() || "—",
                  notes: mcNotes.trim(),
                };
                store.upsertMediaContact(item);
                setMcName("");
                setMcOutlet("");
                setMcBeat("");
                setMcContact("");
                setMcNotes("");
                setIsCreatingMc(false);
                setSelectedMcId(item.id);
                setNotice("Kontak jurnalis/media berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Kontak Media &amp; Jurnalis
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Jurnalis / Redaktur
                  </label>
                  <input
                    type="text"
                    value={mcName}
                    onChange={(e) => setMcName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Media / Redaksi
                  </label>
                  <input
                    type="text"
                    value={mcOutlet}
                    onChange={(e) => setMcOutlet(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jenis Media
                  </label>
                  <select
                    value={mcType}
                    onChange={(e) =>
                      setMcType(e.target.value as MediaContact["mediaType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Media Online">Media Online</option>
                    <option value="Cetak / Koran">Cetak / Koran</option>
                    <option value="TV & Radio">TV &amp; Radio</option>
                    <option value="Komunitas / Podcast">
                      Komunitas / Podcast
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Desk / Fokus Liputan
                  </label>
                  <input
                    type="text"
                    value={mcBeat}
                    onChange={(e) => setMcBeat(e.target.value)}
                    placeholder="Pemerintahan / Ekonomi / Kota"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Email / Nomor Kontak
                </label>
                <input
                  type="text"
                  value={mcContact}
                  onChange={(e) => setMcContact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Relasi Media
                </label>
                <textarea
                  rows={2}
                  value={mcNotes}
                  onChange={(e) => setMcNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Kontak
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingMc(false)}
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
      {/* TAB 2: MEDIA BRIEFING PLANNER (T02 Document Editor)               */}
      {/* ================================================================= */}
      {activeTab === "media-briefing-planner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!brTitle.trim()) return;
              const doc: MediaBriefingDoc = {
                id: editingBrId ?? uid("brf"),
                date: brDate,
                title: brTitle.trim(),
                spokesperson: brSpokes.trim() || "Juru Bicara",
                venueOrChannel: brVenue.trim() || "Ruang Pers / Daring",
                keyMessages: brMessages.trim(),
                anticipatedQa: brQa.trim(),
                invitedMedia: brInvited.trim(),
              };
              store.upsertBriefing(doc);
              setEditingBrId(doc.id);
              setNotice("Rencana Media Briefing berhasil disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border/70 bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="size-4" />
                <span>
                  {editingBrId
                    ? "Menyunting Panduan Briefing"
                    : "Briefing Pers Baru"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetBriefingEditor}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Briefing
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <input
                type="text"
                value={brTitle}
                onChange={(e) => setBrTitle(e.target.value)}
                placeholder="Judul Konferensi Pers / Media Briefing..."
                className="w-full text-xl font-bold bg-transparent border-b border-border/70 pb-2 focus:outline-none focus:border-primary"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={brDate}
                    onChange={(e) => setBrDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Juru Bicara
                  </label>
                  <input
                    type="text"
                    value={brSpokes}
                    onChange={(e) => setBrSpokes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Kanal
                  </label>
                  <input
                    type="text"
                    value={brVenue}
                    onChange={(e) => setBrVenue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Pesan Kunci (Key Messages)
                </label>
                <textarea
                  rows={4}
                  value={brMessages}
                  onChange={(e) => setBrMessages(e.target.value)}
                  placeholder="3 poin pesan utama yang harus tersampaikan secara konsisten..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Antisipasi Pertanyaan &amp; Jawaban (Q&amp;A)
                </label>
                <textarea
                  rows={4}
                  value={brQa}
                  onChange={(e) => setBrQa(e.target.value)}
                  placeholder="Daftar pertanyaan kritis wartawan beserta panduan jawaban faktual..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Media yang Diundang
                </label>
                <input
                  type="text"
                  value={brInvited}
                  onChange={(e) => setBrInvited(e.target.value)}
                  placeholder="Daftar redaksi atau jurnalis terundang"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Arsip Media Briefing ({store.briefings.length})
            </h2>
            {store.briefings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Belum ada panduan media briefing tersimpan.
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.briefings.map((b) => (
                  <div
                    key={b.id}
                    className={`py-3 px-2 flex items-start justify-between gap-2 ${
                      editingBrId === b.id ? "bg-primary/8 rounded-lg" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBrId(b.id);
                        setBrDate(b.date);
                        setBrTitle(b.title);
                        setBrSpokes(b.spokesperson);
                        setBrVenue(b.venueOrChannel);
                        setBrMessages(b.keyMessages);
                        setBrQa(b.anticipatedQa);
                        setBrInvited(b.invitedMedia);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-foreground truncate">
                        {b.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {b.date} · {b.spokesperson}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteBriefing(b.id);
                        if (editingBrId === b.id) resetBriefingEditor();
                      }}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus briefing"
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

      {/* ================================================================= */}
      {/* TAB 3: STAKEHOLDER MAPPING (2x2 Power-Interest Matrix)            */}
      {/* ================================================================= */}
      {activeTab === "stakeholder-mapping" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={QUADRANTS.map((q) => ({
              label: q.id.split(" (")[0],
              value: `${store.stakeholders.filter((s) => s.quadrant === q.id).length}`,
              sublabel: q.id.split(" (")[1]?.replace(")", "") ?? "",
            }))}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              {QUADRANTS.map((q) => {
                const members = store.stakeholders.filter(
                  (s) => s.quadrant === q.id
                );
                return (
                  <section
                    key={q.id}
                    className="rounded-2xl border border-border bg-card p-4 space-y-3"
                  >
                    <div className="border-b border-border/60 pb-2">
                      <h2 className="text-xs font-bold text-foreground">
                        {q.id}
                      </h2>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {q.subtitle}
                      </p>
                    </div>
                    {members.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground py-5 text-center">
                        Belum ada pemangku kepentingan di kuadran ini
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {members.map((st) => (
                          <div
                            key={st.id}
                            className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground">
                                  {st.name}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {st.organization} · {st.role} · {st.stance}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => store.deleteStakeholder(st.id)}
                                className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                                aria-label="Hapus stakeholder"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                            {st.notes && (
                              <p className="text-[11px] text-muted-foreground">
                                {st.notes}
                              </p>
                            )}
                            <select
                              value={st.quadrant}
                              onChange={(e) =>
                                store.updateStakeholderQuadrant(
                                  st.id,
                                  e.target.value as StakeholderQuadrant
                                )
                              }
                              className="w-full px-2 py-1 rounded-lg border border-border bg-background text-[11px]"
                            >
                              {QUADRANTS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.id}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            <aside className="lg:col-span-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!stName.trim()) return;
                  store.addStakeholder({
                    id: uid("stk"),
                    name: stName.trim(),
                    organization: stOrg.trim() || "Institusi Eksternal",
                    role: stRole.trim() || "Perwakilan",
                    quadrant: stQuad,
                    stance: stStance,
                    notes: stNotes.trim(),
                  });
                  setStName("");
                  setStOrg("");
                  setStRole("");
                  setStNotes("");
                  setNotice("Pemangku kepentingan ditambahkan ke matriks.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Petakan Pemangku Kepentingan
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Tokoh / Lembaga
                  </label>
                  <input
                    type="text"
                    value={stName}
                    onChange={(e) => setStName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Organisasi
                    </label>
                    <input
                      type="text"
                      value={stOrg}
                      onChange={(e) => setStOrg(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Peran / Jabatan
                    </label>
                    <input
                      type="text"
                      value={stRole}
                      onChange={(e) => setStRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kuadran Pengaruh &amp; Minat
                  </label>
                  <select
                    value={stQuad}
                    onChange={(e) =>
                      setStQuad(e.target.value as StakeholderQuadrant)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {QUADRANTS.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Posisi Sikap
                  </label>
                  <select
                    value={stStance}
                    onChange={(e) =>
                      setStStance(
                        e.target.value as StakeholderMapItem["stance"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Pendukung">Pendukung</option>
                    <option value="Netral">Netral</option>
                    <option value="Kritis">Kritis</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Strategi Pendekatan
                  </label>
                  <textarea
                    rows={2}
                    value={stNotes}
                    onChange={(e) => setStNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Tambah ke Matriks
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: STAKEHOLDER ENGAGEMENT TRACKER (T03 Master-Detail)         */}
      {/* ================================================================= */}
      {activeTab === "stakeholder-engagement-tracker" && (
        <T03MasterDetailShell
          items={filteredEngagements}
          selectedId={selectedEngId}
          onSelect={(id) => {
            setIsCreatingEng(false);
            setSelectedEngId(id);
          }}
          searchQuery={engSearch}
          onSearchChange={setEngSearch}
          searchPlaceholder="Cari nama stakeholder, lembaga, atau topik pertemuan..."
          filterSlot={
            <select
              value={engFilterCh}
              onChange={(e) => setEngFilterCh(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Kanal</option>
              <option value="Audiensi Langsung">Audiensi Langsung</option>
              <option value="Rapat Daring">Rapat Daring</option>
              <option value="Surat Resmi">Surat Resmi</option>
              <option value="Forum Bersama">Forum Bersama</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingEng(true);
            setSelectedEngId(null);
          }}
          newLabel="Catat Interaksi Stakeholder"
          emptyTitle="Belum ada riwayat keterlibatan stakeholder tercatat"
          emptyDesc="Dokumentasikan hasil audiensi, komitmen bersama, dan tanggal tindak lanjut agar relasi eksternal terjaga."
          renderRow={(e) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {e.stakeholderName} · {e.topic}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {e.date} · {e.organization} · {e.channel}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {e.nextFollowUpDate ? `Lanjut ${e.nextFollowUpDate}` : "Tercatat"}
              </span>
            </div>
          )}
          renderInspector={(e) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {e.date} · {e.channel}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {e.stakeholderName}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {e.organization}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Topik Bahasan</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {e.topic}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">
                    Komitmen &amp; Hasil Kesepakatan
                  </p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                    {e.commitments || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Jadwal Tindak Lanjut</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {e.nextFollowUpDate || "Belum ditetapkan"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteEngagement(e.id);
                  setSelectedEngId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Log Interaksi
              </button>
            </div>
          )}
          isCreating={isCreatingEng}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!engName.trim() || !engTopic.trim()) return;
                const item: StakeholderEngagementLog = {
                  id: uid("eng"),
                  date: engDate,
                  stakeholderName: engName.trim(),
                  organization: engOrg.trim() || "Eksternal",
                  channel: engChannel,
                  topic: engTopic.trim(),
                  commitments: engCommit.trim(),
                  nextFollowUpDate: engNextDate,
                };
                store.upsertEngagement(item);
                setEngName("");
                setEngOrg("");
                setEngTopic("");
                setEngCommit("");
                setEngNextDate("");
                setIsCreatingEng(false);
                setSelectedEngId(item.id);
                setNotice("Riwayat keterlibatan stakeholder berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Interaksi Stakeholder
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={engDate}
                    onChange={(e) => setEngDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kanal Pertemuan
                  </label>
                  <select
                    value={engChannel}
                    onChange={(e) =>
                      setEngChannel(
                        e.target.value as StakeholderEngagementLog["channel"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Audiensi Langsung">Audiensi Langsung</option>
                    <option value="Rapat Daring">Rapat Daring</option>
                    <option value="Surat Resmi">Surat Resmi</option>
                    <option value="Forum Bersama">Forum Bersama</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Pihak Stakeholder
                  </label>
                  <input
                    type="text"
                    value={engName}
                    onChange={(e) => setEngName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Organisasi
                  </label>
                  <input
                    type="text"
                    value={engOrg}
                    onChange={(e) => setEngOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Topik Pembahasan
                </label>
                <input
                  type="text"
                  value={engTopic}
                  onChange={(e) => setEngTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Kesepakatan / Komitmen Tindak Lanjut
                </label>
                <textarea
                  rows={2}
                  value={engCommit}
                  onChange={(e) => setEngCommit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tanggal Follow-Up Berikutnya (opsional)
                </label>
                <input
                  type="date"
                  value={engNextDate}
                  onChange={(e) => setEngNextDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Log
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingEng(false)}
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
      {/* TAB 5: GOVERNMENT RELATIONS CALENDAR (T05 Calendar)               */}
      {/* ================================================================= */}
      {activeTab === "government-relations-calendar" && (
        <T05CalendarGrid
          selectedDate={govDate}
          onChangeDate={setGovDate}
          events={store.govEvents.map((g) => ({
            id: g.id,
            date: g.date,
            startHour: parseStartHour(g.timeSlot),
            timeLabel: g.timeSlot,
            title: g.title,
            meta: `${g.institution} · ${g.agendaType}`,
            done: g.done,
          }))}
          selectedEventId={selectedGovId}
          onSelectEvent={setSelectedGovId}
          onSlotClick={(hour) => {
            setGovTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedGovId(null);
          }}
          rightPanel={
            <>
              {selectedGov && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedGov.date} · {selectedGov.timeSlot} ·{" "}
                        {selectedGov.agendaType}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedGov.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteGovEvent(selectedGov.id);
                        setSelectedGovId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus agenda"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="text-xs space-y-1.5 border-t border-border/60 pt-3">
                    <p className="text-muted-foreground">
                      Instansi:{" "}
                      <span className="font-semibold text-foreground">
                        {selectedGov.institution}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Pejabat / Counterpart:{" "}
                      <span className="text-foreground">
                        {selectedGov.counterpart || "—"}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Lokasi:{" "}
                      <span className="text-foreground">
                        {selectedGov.location || "—"}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleGovEvent(selectedGov.id)}
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedGov.done
                      ? "Tandai Belum Terlaksana"
                      : "Tandai Agenda Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!govTitle.trim()) return;
                  const item: GovRelationsEvent = {
                    id: uid("gov"),
                    date: govDate,
                    timeSlot: govTime,
                    title: govTitle.trim(),
                    institution: govInst.trim() || "Instansi Pemerintah",
                    counterpart: govCounterpart.trim(),
                    agendaType: govType,
                    location: govLoc.trim(),
                    done: false,
                  };
                  store.addGovEvent(item);
                  setSelectedGovId(item.id);
                  setGovTitle("");
                  setGovInst("");
                  setGovCounterpart("");
                  setGovLoc("");
                  setNotice("Agenda hubungan kelembagaan berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Agenda Pemerintahan ({govDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Judul Pertemuan / Audiensi
                  </label>
                  <input
                    type="text"
                    value={govTitle}
                    onChange={(e) => setGovTitle(e.target.value)}
                    placeholder="Contoh: Audiensi Dinas Perhubungan Terkait Jalur Sepeda"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jam
                    </label>
                    <input
                      type="time"
                      value={govTime}
                      onChange={(e) => setGovTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jenis Agenda
                    </label>
                    <select
                      value={govType}
                      onChange={(e) =>
                        setGovType(
                          e.target.value as GovRelationsEvent["agendaType"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Audiensi">Audiensi</option>
                      <option value="Rapat Koordinasi">Rapat Koordinasi</option>
                      <option value="Rapat Dengar Pendapat">
                        Rapat Dengar Pendapat
                      </option>
                      <option value="Kunjungan Kerja">Kunjungan Kerja</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kementerian / Dinas / Lembaga
                    </label>
                    <input
                      type="text"
                      value={govInst}
                      onChange={(e) => setGovInst(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Pejabat / Counterpart
                    </label>
                    <input
                      type="text"
                      value={govCounterpart}
                      onChange={(e) => setGovCounterpart(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Ruang Protokol
                  </label>
                  <input
                    type="text"
                    value={govLoc}
                    onChange={(e) => setGovLoc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Agenda Kelembagaan
                </button>
              </form>
            </>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 6: INTERAGENCY ACTION REGISTER (T03 Master-Detail)            */}
      {/* ================================================================= */}
      {activeTab === "interagency-action-register" && (
        <T03MasterDetailShell
          items={filteredActions}
          selectedId={selectedIaId}
          onSelect={(id) => {
            setIsCreatingIa(false);
            setSelectedIaId(id);
          }}
          searchQuery={iaSearch}
          onSearchChange={setIaSearch}
          searchPlaceholder="Cari aksi koordinasi, instansi mitra, nomor MoU, atau PIC..."
          filterSlot={
            <select
              value={iaFilterStatus}
              onChange={(e) => setIaFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Status</option>
              <option value="Direncanakan">Direncanakan</option>
              <option value="Berjalan">Berjalan</option>
              <option value="Menunggu Instansi">Menunggu Instansi</option>
              <option value="Selesai">Selesai</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingIa(true);
            setSelectedIaId(null);
          }}
          newLabel="Tambah Aksi Antarinstansi"
          emptyTitle="Belum ada aksi koordinasi antarinstansi tercatat"
          emptyDesc="Catat tindak lanjut MoU, kerja sama lintas dinas, penanggung jawab masing-masing lembaga, dan tenggat penyelesaian."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {a.title}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {a.partnerAgency} · MoU {a.mouReference} · PIC {a.picName}
                </p>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="text-xs font-semibold text-foreground">
                  {a.status}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Target {a.dueDate}
                </p>
              </div>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {a.partnerAgency} · Ref. {a.mouReference}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {a.title}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">PIC Koordinasi</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {a.picName}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Tenggat Waktu</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {a.dueDate}
                  </p>
                </div>
                <div className="col-span-2">
                  <label className="block text-muted-foreground mb-1">
                    Status Tindak Lanjut
                  </label>
                  <select
                    value={a.status}
                    onChange={(e) =>
                      store.upsertInteragencyAction({
                        ...a,
                        status: e.target
                          .value as InteragencyActionItem["status"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    <option value="Direncanakan">Direncanakan</option>
                    <option value="Berjalan">Berjalan</option>
                    <option value="Menunggu Instansi">Menunggu Instansi</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
                {a.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Catatan Progres</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {a.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteInteragencyAction(a.id);
                  setSelectedIaId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Aksi Koordinasi
              </button>
            </div>
          )}
          isCreating={isCreatingIa}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!iaTitle.trim()) return;
                const item: InteragencyActionItem = {
                  id: uid("ia"),
                  title: iaTitle.trim(),
                  partnerAgency: iaPartner.trim() || "Instansi Mitra",
                  mouReference: iaMou.trim() || "—",
                  picName: iaPic.trim() || "PIC Koordinasi",
                  dueDate: iaDue,
                  status: "Direncanakan",
                  notes: iaNotes.trim(),
                };
                store.upsertInteragencyAction(item);
                setIaTitle("");
                setIaPartner("");
                setIaMou("");
                setIaPic("");
                setIaNotes("");
                setIsCreatingIa(false);
                setSelectedIaId(item.id);
                setNotice("Aksi koordinasi antarinstansi berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Aksi Koordinasi Antarinstansi
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Judul Program / Aksi Tindak Lanjut
                </label>
                <input
                  type="text"
                  value={iaTitle}
                  onChange={(e) => setIaTitle(e.target.value)}
                  placeholder="Contoh: Integrasi Data Layanan Terpadu"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Instansi Mitra
                  </label>
                  <input
                    type="text"
                    value={iaPartner}
                    onChange={(e) => setIaPartner(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nomor MoU / PKS
                  </label>
                  <input
                    type="text"
                    value={iaMou}
                    onChange={(e) => setIaMou(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    PIC Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={iaPic}
                    onChange={(e) => setIaPic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Target Tenggat
                  </label>
                  <input
                    type="date"
                    value={iaDue}
                    onChange={(e) => setIaDue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Progres / Hambatan
                </label>
                <textarea
                  rows={2}
                  value={iaNotes}
                  onChange={(e) => setIaNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Aksi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingIa(false)}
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

export default MediaInstitutionalSuiteApp;
