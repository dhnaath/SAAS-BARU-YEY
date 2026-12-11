import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  Archive,
  ArrowLeft,
  Download,
  FilePlus2,
  FileText,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type FamilyCoordinationTab =
  | "family-directory"
  | "shared-responsibilities-board"
  | "family-meeting-planner"
  | "family-document-vault"
  | "shared-family-calendar"
  | "family-archive-library";

interface FamilyMember {
  id: string;
  name: string;
  relation: "Orang Tua" | "Pasangan" | "Anak" | "Keluarga Besar" | "Asisten Rumah";
  birthDate: string;
  domesticRole: string;
  bloodType: string;
  phone: string;
  notes: string;
}

interface SharedResponsibility {
  id: string;
  title: string;
  owner: string;
  cadence: "Harian" | "Mingguan" | "Bulanan" | "Insidental";
  status: "Belum" | "Berjalan" | "Selesai";
  notes: string;
}

interface FamilyMeetingDoc {
  id: string;
  date: string;
  title: string;
  attendees: string;
  agenda: string;
  decisions: string;
  actionItems: string;
}

interface FamilyVaultDoc {
  id: string;
  title: string;
  category: "Identitas & Kependudukan" | "Pernikahan & Akta" | "Pendidikan" | "Asuransi & Hukum" | "Lainnya";
  docNumber: string;
  ownerName: string;
  validUntil: string;
  storageLocation: string;
  notes: string;
}

interface FamilyCalendarEvent {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  category: "Sekolah & Anak" | "Keluarga Besar" | "Liburan" | "Hari Penting" | "Agenda Rumah";
  participants: string;
  location: string;
  done: boolean;
}

interface FamilyArchiveDoc {
  id: string;
  date: string;
  title: string;
  category: "Peristiwa Penting" | "Pencapaian" | "Perjalanan Keluarga" | "Tradisi & Kisah";
  location: string;
  story: string;
}

interface FamilyCoordinationState {
  members: FamilyMember[];
  responsibilities: SharedResponsibility[];
  meetings: FamilyMeetingDoc[];
  documents: FamilyVaultDoc[];
  calendarEvents: FamilyCalendarEvent[];
  archives: FamilyArchiveDoc[];

  upsertMember: (item: FamilyMember) => void;
  deleteMember: (id: string) => void;
  upsertResponsibility: (item: SharedResponsibility) => void;
  deleteResponsibility: (id: string) => void;
  upsertMeeting: (item: FamilyMeetingDoc) => void;
  deleteMeeting: (id: string) => void;
  upsertDocument: (item: FamilyVaultDoc) => void;
  deleteDocument: (id: string) => void;
  addCalendarEvent: (item: FamilyCalendarEvent) => void;
  toggleCalendarEvent: (id: string) => void;
  deleteCalendarEvent: (id: string) => void;
  upsertArchive: (item: FamilyArchiveDoc) => void;
  deleteArchive: (id: string) => void;
}

const useFamilyCoordinationStore = create<FamilyCoordinationState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      members: [],
      responsibilities: [],
      meetings: [],
      documents: [],
      calendarEvents: [],
      archives: [],

      upsertMember: (item) =>
        set((s) => ({
          members: s.members.some((m) => m.id === item.id)
            ? s.members.map((m) => (m.id === item.id ? item : m))
            : [item, ...s.members],
        })),
      deleteMember: (id) =>
        set((s) => ({ members: s.members.filter((m) => m.id !== id) })),
      upsertResponsibility: (item) =>
        set((s) => ({
          responsibilities: s.responsibilities.some((r) => r.id === item.id)
            ? s.responsibilities.map((r) => (r.id === item.id ? item : r))
            : [item, ...s.responsibilities],
        })),
      deleteResponsibility: (id) =>
        set((s) => ({
          responsibilities: s.responsibilities.filter((r) => r.id !== id),
        })),
      upsertMeeting: (item) =>
        set((s) => ({
          meetings: s.meetings.some((m) => m.id === item.id)
            ? s.meetings.map((m) => (m.id === item.id ? item : m))
            : [item, ...s.meetings],
        })),
      deleteMeeting: (id) =>
        set((s) => ({ meetings: s.meetings.filter((m) => m.id !== id) })),
      upsertDocument: (item) =>
        set((s) => ({
          documents: s.documents.some((d) => d.id === item.id)
            ? s.documents.map((d) => (d.id === item.id ? item : d))
            : [item, ...s.documents],
        })),
      deleteDocument: (id) =>
        set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),
      addCalendarEvent: (item) =>
        set((s) => ({ calendarEvents: [item, ...s.calendarEvents] })),
      toggleCalendarEvent: (id) =>
        set((s) => ({
          calendarEvents: s.calendarEvents.map((ev) =>
            ev.id === id ? { ...ev, done: !ev.done } : ev
          ),
        })),
      deleteCalendarEvent: (id) =>
        set((s) => ({
          calendarEvents: s.calendarEvents.filter((ev) => ev.id !== id),
        })),
      upsertArchive: (item) =>
        set((s) => ({
          archives: s.archives.some((a) => a.id === item.id)
            ? s.archives.map((a) => (a.id === item.id ? item : a))
            : [item, ...s.archives],
        })),
      deleteArchive: (id) =>
        set((s) => ({ archives: s.archives.filter((a) => a.id !== id) })),
    }),
    {
      name: "family_coordination_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  FamilyCoordinationTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "family-directory": {
    title: "Family Member Roster",
    subtitle:
      "Direktori anggota inti dan keluarga besar beserta peran domestik, data identitas ringkas, dan kontak.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "shared-responsibilities-board": {
    title: "Shared Responsibilities Board",
    subtitle:
      "Papan pembagian tanggung jawab anggota keluarga dengan ringkasan beban tugas dan alur status.",
    templateCode: "T01 Dashboard & Board",
  },
  "family-meeting-planner": {
    title: "Family Meeting Planner",
    subtitle:
      "Editor agenda, notulen keputusan musyawarah keluarga, dan tindak lanjut lengkap dengan arsip rapat.",
    templateCode: "T02 Document & Content Editor",
  },
  "family-document-vault": {
    title: "Family Document Vault",
    subtitle:
      "Registri dokumen resmi keluarga (KK, akta nikah, akta lahir, polis asuransi) beserta lokasi penyimpanan.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "shared-family-calendar": {
    title: "Shared Family Calendar",
    subtitle:
      "Kalender bersama keluarga untuk menyelaraskan agenda sekolah, acara keluarga besar, dan liburan.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "family-archive-library": {
    title: "Family Archive Library",
    subtitle:
      "Perpustakaan arsip kenangan, momen penting lintas tahun, dan pencapaian bersejarah rumah tangga.",
    templateCode: "T02 Document & Content Editor",
  },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface FamilyCoordinationHubAppProps {
  activeTab: FamilyCoordinationTab;
  onChangeTab: (tab: FamilyCoordinationTab) => void;
  onBackToHub: () => void;
}

export function FamilyCoordinationHubApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: FamilyCoordinationHubAppProps) {
  const store = useFamilyCoordinationStore();
  const [notice, setNotice] = useState<string | null>(null);

  // T03 Family Member Roster state
  const [memSearch, setMemSearch] = useState("");
  const [memFilterRel, setMemFilterRel] = useState("ALL");
  const [selectedMemId, setSelectedMemId] = useState<string | null>(null);
  const [isCreatingMem, setIsCreatingMem] = useState(false);
  const [memName, setMemName] = useState("");
  const [memRel, setMemRel] = useState<FamilyMember["relation"]>("Pasangan");
  const [memBirth, setMemBirth] = useState("");
  const [memRole, setMemRole] = useState("");
  const [memBlood, setMemBlood] = useState("");
  const [memPhone, setMemPhone] = useState("");
  const [memNotes, setMemNotes] = useState("");

  // Board Responsibilities state
  const [respTitle, setRespTitle] = useState("");
  const [respOwner, setRespOwner] = useState("");
  const [respCadence, setRespCadence] =
    useState<SharedResponsibility["cadence"]>("Mingguan");
  const [respNotes, setRespNotes] = useState("");

  // T02 Meeting Planner state
  const [editingMeetId, setEditingMeetId] = useState<string | null>(null);
  const [meetDate, setMeetDate] = useState(todayIso());
  const [meetTitle, setMeetTitle] = useState("");
  const [meetAttendees, setMeetAttendees] = useState("");
  const [meetAgenda, setMeetAgenda] = useState("");
  const [meetDecisions, setMeetDecisions] = useState("");
  const [meetActions, setMeetActions] = useState("");

  // T03 Document Vault state
  const [docSearch, setDocSearch] = useState("");
  const [docFilterCat, setDocFilterCat] = useState("ALL");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docCat, setDocCat] =
    useState<FamilyVaultDoc["category"]>("Identitas & Kependudukan");
  const [docNumber, setDocNumber] = useState("");
  const [docOwner, setDocOwner] = useState("");
  const [docValid, setDocValid] = useState("");
  const [docLoc, setDocLoc] = useState("");
  const [docNotes, setDocNotes] = useState("");

  // T05 Shared Calendar state
  const [calDate, setCalDate] = useState(todayIso());
  const [selectedCalId, setSelectedCalId] = useState<string | null>(null);
  const [calTime, setCalTime] = useState("09:00");
  const [calTitle, setCalTitle] = useState("");
  const [calCat, setCalCat] =
    useState<FamilyCalendarEvent["category"]>("Agenda Rumah");
  const [calPeople, setCalPeople] = useState("");
  const [calLoc, setCalLoc] = useState("");

  // T02 Archive Library state
  const [editingArchId, setEditingArchId] = useState<string | null>(null);
  const [archDate, setArchDate] = useState(todayIso());
  const [archTitle, setArchTitle] = useState("");
  const [archCat, setArchCat] =
    useState<FamilyArchiveDoc["category"]>("Peristiwa Penting");
  const [archLoc, setArchLoc] = useState("");
  const [archStory, setArchStory] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "family-directory",
        label: `Member Roster (${store.members.length})`,
        active: activeTab === "family-directory",
        onSelect: () => onChangeTab("family-directory"),
      },
      {
        id: "shared-responsibilities-board",
        label: `Responsibilities (${store.responsibilities.length})`,
        active: activeTab === "shared-responsibilities-board",
        onSelect: () => onChangeTab("shared-responsibilities-board"),
      },
      {
        id: "family-meeting-planner",
        label: `Meeting Planner (${store.meetings.length})`,
        active: activeTab === "family-meeting-planner",
        onSelect: () => onChangeTab("family-meeting-planner"),
      },
      {
        id: "family-document-vault",
        label: `Document Vault (${store.documents.length})`,
        active: activeTab === "family-document-vault",
        onSelect: () => onChangeTab("family-document-vault"),
      },
      {
        id: "shared-family-calendar",
        label: `Family Calendar (${store.calendarEvents.length})`,
        active: activeTab === "shared-family-calendar",
        onSelect: () => onChangeTab("shared-family-calendar"),
      },
      {
        id: "family-archive-library",
        label: `Archive Library (${store.archives.length})`,
        active: activeTab === "family-archive-library",
        onSelect: () => onChangeTab("family-archive-library"),
      },
    ],
    [
      activeTab,
      store.members.length,
      store.responsibilities.length,
      store.meetings.length,
      store.documents.length,
      store.calendarEvents.length,
      store.archives.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "family-directory", label: "Roster", count: store.members.length },
      {
        id: "shared-responsibilities-board",
        label: "Responsibilities",
        count: store.responsibilities.length,
      },
      {
        id: "family-meeting-planner",
        label: "Meetings",
        count: store.meetings.length,
      },
      {
        id: "family-document-vault",
        label: "Doc Vault",
        count: store.documents.length,
      },
      {
        id: "shared-family-calendar",
        label: "Calendar",
        count: store.calendarEvents.length,
      },
      {
        id: "family-archive-library",
        label: "Archives",
        count: store.archives.length,
      },
    ],
    [
      store.members.length,
      store.responsibilities.length,
      store.meetings.length,
      store.documents.length,
      store.calendarEvents.length,
      store.archives.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      members: store.members,
      responsibilities: store.responsibilities,
      meetings: store.meetings,
      documents: store.documents,
      calendarEvents: store.calendarEvents,
      archives: store.archives,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `family-coordination-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredMembers = useMemo(() => {
    const q = memSearch.trim().toLowerCase();
    return store.members.filter((m) => {
      if (memFilterRel !== "ALL" && m.relation !== memFilterRel) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.domesticRole.toLowerCase().includes(q) ||
        m.relation.toLowerCase().includes(q)
      );
    });
  }, [store.members, memSearch, memFilterRel]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return store.documents.filter((d) => {
      if (docFilterCat !== "ALL" && d.category !== docFilterCat) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.docNumber.toLowerCase().includes(q) ||
        d.ownerName.toLowerCase().includes(q)
      );
    });
  }, [store.documents, docSearch, docFilterCat]);

  const respOwnerBars = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of store.responsibilities) {
      const key = r.owner.trim() || "Bersama";
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries()).map(([label, value]) => ({
      label: label.slice(0, 12),
      value,
      displayValue: `${value} tugas`,
    }));
  }, [store.responsibilities]);

  const selectedCal =
    store.calendarEvents.find((e) => e.id === selectedCalId) ?? null;

  const resetMeetingEditor = () => {
    setEditingMeetId(null);
    setMeetDate(todayIso());
    setMeetTitle("");
    setMeetAttendees("");
    setMeetAgenda("");
    setMeetDecisions("");
    setMeetActions("");
  };

  const resetArchiveEditor = () => {
    setEditingArchId(null);
    setArchDate(todayIso());
    setArchTitle("");
    setArchCat("Peristiwa Penting");
    setArchLoc("");
    setArchStory("");
  };

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as FamilyCoordinationTab)}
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
            title="Ekspor JSON Koordinasi & Administrasi Keluarga"
            aria-label="Ekspor JSON Koordinasi & Administrasi Keluarga"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Household Planning and Family Records · Family & Administration"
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

      {/* TAB 1: FAMILY MEMBER ROSTER (T03) */}
      {activeTab === "family-directory" && (
        <T03MasterDetailShell
          items={filteredMembers}
          selectedId={selectedMemId}
          onSelect={(id) => {
            setIsCreatingMem(false);
            setSelectedMemId(id);
          }}
          searchQuery={memSearch}
          onSearchChange={setMemSearch}
          searchPlaceholder="Cari nama anggota, relasi, atau peran domestik..."
          filterSlot={
            <select
              value={memFilterRel}
              onChange={(e) => setMemFilterRel(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Relasi</option>
              <option value="Orang Tua">Orang Tua</option>
              <option value="Pasangan">Pasangan</option>
              <option value="Anak">Anak</option>
              <option value="Keluarga Besar">Keluarga Besar</option>
              <option value="Asisten Rumah">Asisten Rumah</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingMem(true);
            setSelectedMemId(null);
          }}
          newLabel="Tambah Anggota"
          emptyTitle="Direktori anggota keluarga masih kosong"
          emptyDesc="Tambahkan anggota keluarga inti maupun kerabat beserta peran domestik dan informasi kontaknya."
          isCreating={isCreatingMem}
          renderRow={(m) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {m.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {m.relation}
                  {m.domesticRole ? ` · ${m.domesticRole}` : ""}
                  {m.birthDate ? ` · Lahir ${m.birthDate}` : ""}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {m.bloodType || "—"}
              </span>
            </div>
          )}
          renderInspector={(m) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{m.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.relation}
                  {m.domesticRole ? ` · ${m.domesticRole}` : ""}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Tanggal Lahir</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {m.birthDate || "—"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Golongan Darah</dt>
                  <dd className="font-semibold mt-0.5">{m.bloodType || "—"}</dd>
                </div>
                <div className="col-span-2 rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Nomor Kontak</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {m.phone || "—"}
                  </dd>
                </div>
              </dl>
              {m.notes && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3 text-xs text-foreground">
                  {m.notes}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteMember(m.id);
                  setSelectedMemId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Anggota
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!memName.trim()) return;
                const nextId = `mem-${Date.now()}`;
                store.upsertMember({
                  id: nextId,
                  name: memName.trim(),
                  relation: memRel,
                  birthDate: memBirth,
                  domesticRole: memRole.trim(),
                  bloodType: memBlood.trim(),
                  phone: memPhone.trim(),
                  notes: memNotes.trim(),
                });
                setMemName("");
                setMemBirth("");
                setMemRole("");
                setMemBlood("");
                setMemPhone("");
                setMemNotes("");
                setIsCreatingMem(false);
                setSelectedMemId(nextId);
                setNotice("Anggota keluarga ditambahkan ke Family Member Roster.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Anggota Keluarga
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={memName}
                  onChange={(e) => setMemName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Relasi
                  </label>
                  <select
                    value={memRel}
                    onChange={(e) =>
                      setMemRel(e.target.value as FamilyMember["relation"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Orang Tua">Orang Tua</option>
                    <option value="Pasangan">Pasangan</option>
                    <option value="Anak">Anak</option>
                    <option value="Keluarga Besar">Keluarga Besar</option>
                    <option value="Asisten Rumah">Asisten Rumah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={memBirth}
                    onChange={(e) => setMemBirth(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Peran Domestik
                  </label>
                  <input
                    type="text"
                    value={memRole}
                    onChange={(e) => setMemRole(e.target.value)}
                    placeholder="Contoh: Keuangan / Logistik"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Golongan Darah
                  </label>
                  <input
                    type="text"
                    value={memBlood}
                    onChange={(e) => setMemBlood(e.target.value)}
                    placeholder="O+ / A / B / AB"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nomor Telepon / Kontak
                </label>
                <input
                  type="text"
                  value={memPhone}
                  onChange={(e) => setMemPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Tambahan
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
                  Simpan Anggota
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

      {/* TAB 2: SHARED RESPONSIBILITIES BOARD (T01 + Board) */}
      {activeTab === "shared-responsibilities-board" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Tanggung Jawab",
                value:
                  store.responsibilities.length > 0
                    ? String(store.responsibilities.length)
                    : "—",
              },
              {
                label: "Belum Dikerjakan",
                value:
                  store.responsibilities.length > 0
                    ? String(
                        store.responsibilities.filter((r) => r.status === "Belum")
                          .length
                      )
                    : "—",
              },
              {
                label: "Sedang Berjalan",
                value:
                  store.responsibilities.length > 0
                    ? String(
                        store.responsibilities.filter(
                          (r) => r.status === "Berjalan"
                        ).length
                      )
                    : "—",
              },
              {
                label: "Selesai",
                value:
                  store.responsibilities.length > 0
                    ? String(
                        store.responsibilities.filter((r) => r.status === "Selesai")
                          .length
                      )
                    : "—",
                tone: store.responsibilities.some((r) => r.status === "Selesai")
                  ? "positive"
                  : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!respTitle.trim()) return;
                store.upsertResponsibility({
                  id: `resp-${Date.now()}`,
                  title: respTitle.trim(),
                  owner: respOwner.trim() || "Bersama",
                  cadence: respCadence,
                  status: "Belum",
                  notes: respNotes.trim(),
                });
                setRespTitle("");
                setRespNotes("");
                setNotice("Tanggung jawab keluarga ditambahkan ke papan.");
              }}
              className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tetapkan Pembagian Tanggung Jawab
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Tanggung Jawab / Peran
                </label>
                <input
                  type="text"
                  value={respTitle}
                  onChange={(e) => setRespTitle(e.target.value)}
                  placeholder="Contoh: Antar jemput sekolah / Belanja mingguan"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={respOwner}
                    onChange={(e) => setRespOwner(e.target.value)}
                    list="family-members-datalist"
                    placeholder="Nama anggota"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                  <datalist id="family-members-datalist">
                    {store.members.map((m) => (
                      <option key={m.id} value={m.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Frekuensi
                  </label>
                  <select
                    value={respCadence}
                    onChange={(e) =>
                      setRespCadence(
                        e.target.value as SharedResponsibility["cadence"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Harian">Harian</option>
                    <option value="Mingguan">Mingguan</option>
                    <option value="Bulanan">Bulanan</option>
                    <option value="Insidental">Insidental</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan (opsional)
                </label>
                <input
                  type="text"
                  value={respNotes}
                  onChange={(e) => setRespNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambah ke Papan
              </button>
            </form>

            <div className="lg:col-span-7">
              <T01SvgBarChart
                title="Distribusi Beban Tanggung Jawab per Anggota"
                bars={respOwnerBars}
                emptyLabel="Tambahkan pembagian tanggung jawab di sebelah kiri untuk memantau pemerataan tugas."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["Belum", "Berjalan", "Selesai"] as const).map((col) => {
              const list = store.responsibilities.filter((r) => r.status === col);
              return (
                <section
                  key={col}
                  className="rounded-2xl border border-border bg-card p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h3 className="text-xs font-semibold text-foreground">
                      {col}
                    </h3>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {list.length}
                    </span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">
                      Tidak ada item di kolom {col.toLowerCase()}.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">
                                {item.owner} · {item.cadence}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteResponsibility(item.id)}
                              className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          {item.notes && (
                            <p className="text-[11px] text-muted-foreground">
                              {item.notes}
                            </p>
                          )}
                          <select
                            value={item.status}
                            onChange={(e) =>
                              store.upsertResponsibility({
                                ...item,
                                status: e.target
                                  .value as SharedResponsibility["status"],
                              })
                            }
                            className="w-full text-[11px] px-2 py-1 rounded-lg border border-border bg-background"
                          >
                            <option value="Belum">Belum</option>
                            <option value="Berjalan">Berjalan</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: FAMILY MEETING PLANNER (T02) */}
      {activeTab === "family-meeting-planner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!meetTitle.trim()) return;
              const nextId = editingMeetId || `meet-${Date.now()}`;
              store.upsertMeeting({
                id: nextId,
                date: meetDate || todayIso(),
                title: meetTitle.trim(),
                attendees: meetAttendees.trim(),
                agenda: meetAgenda.trim(),
                decisions: meetDecisions.trim(),
                actionItems: meetActions.trim(),
              });
              setEditingMeetId(nextId);
              setNotice("Notulen musyawarah keluarga disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="size-3.5" />
                <span>
                  {editingMeetId ? "Menyunting Notulen" : "Notulen Rapat Baru"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetMeetingEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Rapat Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Notulen
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <input
                type="text"
                value={meetTitle}
                onChange={(e) => setMeetTitle(e.target.value)}
                placeholder="Judul Musyawarah / Rapat Keluarga..."
                className="w-full text-xl font-bold tracking-tight bg-transparent border-b border-border/60 pb-2 focus:outline-none focus:border-primary"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Rapat
                  </label>
                  <input
                    type="date"
                    value={meetDate}
                    onChange={(e) => setMeetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Peserta Hadir
                  </label>
                  <input
                    type="text"
                    value={meetAttendees}
                    onChange={(e) => setMeetAttendees(e.target.value)}
                    placeholder="Contoh: Ayah, Ibu, Kakak, Adik"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  1. Agenda Pembahasan
                </label>
                <textarea
                  rows={3}
                  value={meetAgenda}
                  onChange={(e) => setMeetAgenda(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  2. Keputusan Bersama
                </label>
                <textarea
                  rows={3}
                  value={meetDecisions}
                  onChange={(e) => setMeetDecisions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  3. Tindak Lanjut &amp; PIC
                </label>
                <textarea
                  rows={3}
                  value={meetActions}
                  onChange={(e) => setMeetActions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Arsip Musyawarah ({store.meetings.length})
            </h2>
            {store.meetings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-1.5">
                <FileText className="size-6 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-medium text-foreground">
                  Belum ada catatan rapat keluarga
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.meetings.map((m) => (
                  <div
                    key={m.id}
                    className={`py-3 px-2 flex items-start justify-between gap-2 ${
                      editingMeetId === m.id ? "bg-primary/8 rounded-lg" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMeetId(m.id);
                        setMeetDate(m.date);
                        setMeetTitle(m.title);
                        setMeetAttendees(m.attendees);
                        setMeetAgenda(m.agenda);
                        setMeetDecisions(m.decisions);
                        setMeetActions(m.actionItems);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-foreground truncate">
                        {m.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {m.date}
                        {m.attendees ? ` · ${m.attendees}` : ""}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteMeeting(m.id);
                        if (editingMeetId === m.id) resetMeetingEditor();
                      }}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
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

      {/* TAB 4: FAMILY DOCUMENT VAULT (T03) */}
      {activeTab === "family-document-vault" && (
        <T03MasterDetailShell
          items={filteredDocs}
          selectedId={selectedDocId}
          onSelect={(id) => {
            setIsCreatingDoc(false);
            setSelectedDocId(id);
          }}
          searchQuery={docSearch}
          onSearchChange={setDocSearch}
          searchPlaceholder="Cari nama dokumen, nomor, atau pemilik..."
          filterSlot={
            <select
              value={docFilterCat}
              onChange={(e) => setDocFilterCat(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="Identitas & Kependudukan">
                Identitas &amp; Kependudukan
              </option>
              <option value="Pernikahan & Akta">Pernikahan &amp; Akta</option>
              <option value="Pendidikan">Pendidikan</option>
              <option value="Asuransi & Hukum">Asuransi &amp; Hukum</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingDoc(true);
            setSelectedDocId(null);
          }}
          newLabel="Catat Dokumen"
          emptyTitle="Brankas dokumen keluarga masih kosong"
          emptyDesc="Catat indeks Kartu Keluarga, Akta Nikah, Akta Kelahiran, dan polis asuransi beserta lokasi penyimpanannya."
          isCreating={isCreatingDoc}
          renderRow={(d) => (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {d.title}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {d.category}
                  {d.ownerName ? ` · ${d.ownerName}` : ""}
                  {d.storageLocation ? ` · ${d.storageLocation}` : ""}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {d.validUntil || "Permanen"}
              </span>
            </div>
          )}
          renderInspector={(d) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{d.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {d.category}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Nomor / Ref</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {d.docNumber || "—"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Berlaku Hingga</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {d.validUntil || "Seumur hidup"}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Atas Nama</dt>
                  <dd className="font-semibold mt-0.5">{d.ownerName || "Keluarga"}</dd>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
                  <dt className="text-muted-foreground">Lokasi Simpan</dt>
                  <dd className="font-semibold mt-0.5">
                    {d.storageLocation || "—"}
                  </dd>
                </div>
              </dl>
              {d.notes && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-3 text-xs text-foreground">
                  {d.notes}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteDocument(d.id);
                  setSelectedDocId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Dokumen
              </button>
            </div>
          )}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!docTitle.trim()) return;
                const nextId = `fdoc-${Date.now()}`;
                store.upsertDocument({
                  id: nextId,
                  title: docTitle.trim(),
                  category: docCat,
                  docNumber: docNumber.trim(),
                  ownerName: docOwner.trim(),
                  validUntil: docValid,
                  storageLocation: docLoc.trim(),
                  notes: docNotes.trim(),
                });
                setDocTitle("");
                setDocNumber("");
                setDocOwner("");
                setDocValid("");
                setDocLoc("");
                setDocNotes("");
                setIsCreatingDoc(false);
                setSelectedDocId(nextId);
                setNotice("Dokumen keluarga dicatat ke Family Document Vault.");
              }}
              className="space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Catat Dokumen Resmi Keluarga
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Dokumen
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Contoh: Kartu Keluarga / Akta Nikah / Polis Kesehatan"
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
                    value={docCat}
                    onChange={(e) =>
                      setDocCat(e.target.value as FamilyVaultDoc["category"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Identitas & Kependudukan">
                      Identitas &amp; Kependudukan
                    </option>
                    <option value="Pernikahan & Akta">Pernikahan &amp; Akta</option>
                    <option value="Pendidikan">Pendidikan</option>
                    <option value="Asuransi & Hukum">Asuransi &amp; Hukum</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Atas Nama
                  </label>
                  <input
                    type="text"
                    value={docOwner}
                    onChange={(e) => setDocOwner(e.target.value)}
                    placeholder="Keluarga / Nama"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nomor / Referensi
                  </label>
                  <input
                    type="text"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Berlaku s/d (opsional)
                  </label>
                  <input
                    type="date"
                    value={docValid}
                    onChange={(e) => setDocValid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Lokasi Penyimpanan (Fisik / Digital)
                </label>
                <input
                  type="text"
                  value={docLoc}
                  onChange={(e) => setDocLoc(e.target.value)}
                  placeholder="Contoh: Map Biru Lemari Utama + Scan Drive"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Dokumen
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingDoc(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 5: SHARED FAMILY CALENDAR (T05) */}
      {activeTab === "shared-family-calendar" && (
        <T05CalendarGrid
          selectedDate={calDate}
          onChangeDate={setCalDate}
          events={store.calendarEvents.map((ev) => ({
            id: ev.id,
            date: ev.date,
            startHour: parseStartHour(ev.timeSlot),
            timeLabel: ev.timeSlot,
            title: ev.title,
            meta: `${ev.category}${ev.participants ? ` · ${ev.participants}` : ""}`,
            done: ev.done,
          }))}
          selectedEventId={selectedCalId}
          onSelectEvent={setSelectedCalId}
          onSlotClick={(hour) => {
            setSelectedCalId(null);
            setCalTime(`${String(hour).padStart(2, "0")}:00`);
          }}
          rightPanel={
            <>
              {selectedCal && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {selectedCal.date} · {selectedCal.timeSlot} ·{" "}
                      {selectedCal.category}
                    </p>
                    <h3 className="text-sm font-bold text-foreground mt-0.5">
                      {selectedCal.title}
                    </h3>
                    {(selectedCal.participants || selectedCal.location) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedCal.participants}
                        {selectedCal.location ? ` · ${selectedCal.location}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => store.toggleCalendarEvent(selectedCal.id)}
                      className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                    >
                      {selectedCal.done ? "Tandai Belum" : "Tandai Selesai"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteCalendarEvent(selectedCal.id);
                        setSelectedCalId(null);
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
                  if (!calTitle.trim()) return;
                  const nextId = `fcal-${Date.now()}`;
                  store.addCalendarEvent({
                    id: nextId,
                    date: calDate,
                    timeSlot: calTime,
                    title: calTitle.trim(),
                    category: calCat,
                    participants: calPeople.trim(),
                    location: calLoc.trim(),
                    done: false,
                  });
                  setCalTitle("");
                  setCalPeople("");
                  setCalLoc("");
                  setSelectedCalId(nextId);
                  setNotice("Agenda bersama ditambahkan ke Shared Family Calendar.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3.5"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Agenda Keluarga ({calDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Kegiatan
                  </label>
                  <input
                    type="text"
                    value={calTitle}
                    onChange={(e) => setCalTitle(e.target.value)}
                    placeholder="Contoh: Pembagian rapor / Kunjungan nenek"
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
                      value={calTime}
                      onChange={(e) => setCalTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kategori
                    </label>
                    <select
                      value={calCat}
                      onChange={(e) =>
                        setCalCat(
                          e.target.value as FamilyCalendarEvent["category"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Agenda Rumah">Agenda Rumah</option>
                      <option value="Sekolah & Anak">Sekolah &amp; Anak</option>
                      <option value="Keluarga Besar">Keluarga Besar</option>
                      <option value="Liburan">Liburan</option>
                      <option value="Hari Penting">Hari Penting</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Anggota Terlibat
                    </label>
                    <input
                      type="text"
                      value={calPeople}
                      onChange={(e) => setCalPeople(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Lokasi
                    </label>
                    <input
                      type="text"
                      value={calLoc}
                      onChange={(e) => setCalLoc(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Agenda
                </button>
              </form>
            </>
          }
        />
      )}

      {/* TAB 6: FAMILY ARCHIVE LIBRARY (T02) */}
      {activeTab === "family-archive-library" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!archTitle.trim()) return;
              const nextId = editingArchId || `farch-${Date.now()}`;
              store.upsertArchive({
                id: nextId,
                date: archDate || todayIso(),
                title: archTitle.trim(),
                category: archCat,
                location: archLoc.trim(),
                story: archStory.trim(),
              });
              setEditingArchId(nextId);
              setNotice("Catatan arsip kenangan keluarga disimpan.");
            }}
            className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Archive className="size-3.5" />
                <span>
                  {editingArchId ? "Menyunting Arsip" : "Arsip Kenangan Baru"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetArchiveEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-xs hover:bg-muted cursor-pointer"
                >
                  <FilePlus2 className="size-3.5" />
                  Arsip Baru
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan Arsip
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <input
                type="text"
                value={archTitle}
                onChange={(e) => setArchTitle(e.target.value)}
                placeholder="Judul Momen / Pencapaian Keluarga..."
                className="w-full text-xl font-bold tracking-tight bg-transparent border-b border-border/60 pb-2 focus:outline-none focus:border-primary"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal / Tahun
                  </label>
                  <input
                    type="date"
                    value={archDate}
                    onChange={(e) => setArchDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kategori
                  </label>
                  <select
                    value={archCat}
                    onChange={(e) =>
                      setArchCat(
                        e.target.value as FamilyArchiveDoc["category"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Peristiwa Penting">Peristiwa Penting</option>
                    <option value="Pencapaian">Pencapaian</option>
                    <option value="Perjalanan Keluarga">
                      Perjalanan Keluarga
                    </option>
                    <option value="Tradisi & Kisah">Tradisi &amp; Kisah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={archLoc}
                    onChange={(e) => setArchLoc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                  Dokumentasi Kisah &amp; Referensi Album
                </label>
                <textarea
                  rows={8}
                  value={archStory}
                  onChange={(e) => setArchStory(e.target.value)}
                  placeholder="Tuliskan cerita momen penting, orang-orang yang hadir, serta lokasi folder foto/video terkait..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
                />
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold text-foreground">
              Perpustakaan Arsip ({store.archives.length})
            </h2>
            {store.archives.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-1.5">
                <Archive className="size-6 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-medium text-foreground">
                  Belum ada arsip kenangan tercatat
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border/70">
                {store.archives.map((a) => (
                  <div
                    key={a.id}
                    className={`py-3 px-2 flex items-start justify-between gap-2 ${
                      editingArchId === a.id ? "bg-primary/8 rounded-lg" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingArchId(a.id);
                        setArchDate(a.date);
                        setArchTitle(a.title);
                        setArchCat(a.category);
                        setArchLoc(a.location);
                        setArchStory(a.story);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-foreground truncate">
                        {a.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {a.date} · {a.category}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteArchive(a.id);
                        if (editingArchId === a.id) resetArchiveEditor();
                      }}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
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
    </div>
  );
}

export default FamilyCoordinationHubApp;
