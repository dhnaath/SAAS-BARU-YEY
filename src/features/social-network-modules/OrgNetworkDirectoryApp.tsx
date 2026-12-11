import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type OrgNetworkDirectoryTab =
  | "organization-profiles"
  | "organization-relationship-map"
  | "career-network-map"
  | "mentorship-program-planner"
  | "advisory-board-register";

interface OrganizationProfile {
  id: string;
  name: string;
  orgType:
    | "Perusahaan / Korporasi"
    | "Asosiasi & Komunitas"
    | "Instansi / Lembaga Publik"
    | "Kampus & Riset"
    | "Yayasan & Sosial";
  city: string;
  keyContact: string;
  websiteOrEmail: string;
  tier: "Mitra Utama" | "Jejaring Aktif" | "Prospek";
  notes: string;
}

interface OrgLinkEdge {
  id: string;
  fromOrg: string;
  toOrg: string;
  relationType:
    | "Mitra Strategis"
    | "Anggota Asosiasi"
    | "Kolaborasi Proyek"
    | "Sponsor / Pendukung"
    | "Rujukan Relasi";
  strength: "Kuat" | "Sedang" | "Baru";
  notes: string;
}

type CareerTier =
  | "Mentor & Sponsor"
  | "Rekan Industri"
  | "Klien & Mitra"
  | "Jejaring Masa Depan";

interface CareerNetworkNode {
  id: string;
  personName: string;
  roleCompany: string;
  tier: CareerTier;
  expertise: string;
  lastTouchDate: string;
  notes: string;
}

interface MentorshipSessionPlan {
  id: string;
  date: string;
  timeSlot: string;
  topic: string;
  mentorOrMentee: string;
  roleMode: "Sebagai Mentee" | "Sebagai Mentor" | "Peer Advisory";
  goalSummary: string;
  done: boolean;
}

interface AdvisorProfile {
  id: string;
  name: string;
  expertiseDomain: string;
  organization: string;
  cadence: "Bulanan" | "Kuartalan" | "Sesuai Kebutuhan";
  contactInfo: string;
  lastSyncDate: string;
  notes: string;
}

interface OrgNetworkDirectoryState {
  organizations: OrganizationProfile[];
  orgLinks: OrgLinkEdge[];
  careerNodes: CareerNetworkNode[];
  mentorshipPlans: MentorshipSessionPlan[];
  advisors: AdvisorProfile[];

  upsertOrg: (item: OrganizationProfile) => void;
  deleteOrg: (id: string) => void;

  addOrgLink: (item: OrgLinkEdge) => void;
  deleteOrgLink: (id: string) => void;

  addCareerNode: (item: CareerNetworkNode) => void;
  updateCareerTier: (id: string, tier: CareerTier) => void;
  deleteCareerNode: (id: string) => void;

  addMentorshipPlan: (item: MentorshipSessionPlan) => void;
  toggleMentorshipPlan: (id: string) => void;
  deleteMentorshipPlan: (id: string) => void;

  upsertAdvisor: (item: AdvisorProfile) => void;
  deleteAdvisor: (id: string) => void;
}

const useOrgNetworkDirectoryStore = create<OrgNetworkDirectoryState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      organizations: [],
      orgLinks: [],
      careerNodes: [],
      mentorshipPlans: [],
      advisors: [],

      upsertOrg: (item) =>
        set((s) => ({
          organizations: s.organizations.some((o) => o.id === item.id)
            ? s.organizations.map((o) => (o.id === item.id ? item : o))
            : [item, ...s.organizations],
        })),
      deleteOrg: (id) =>
        set((s) => ({
          organizations: s.organizations.filter((o) => o.id !== id),
        })),

      addOrgLink: (item) => set((s) => ({ orgLinks: [item, ...s.orgLinks] })),
      deleteOrgLink: (id) =>
        set((s) => ({ orgLinks: s.orgLinks.filter((l) => l.id !== id) })),

      addCareerNode: (item) =>
        set((s) => ({ careerNodes: [item, ...s.careerNodes] })),
      updateCareerTier: (id, tier) =>
        set((s) => ({
          careerNodes: s.careerNodes.map((n) =>
            n.id === id ? { ...n, tier } : n
          ),
        })),
      deleteCareerNode: (id) =>
        set((s) => ({
          careerNodes: s.careerNodes.filter((n) => n.id !== id),
        })),

      addMentorshipPlan: (item) =>
        set((s) => ({ mentorshipPlans: [item, ...s.mentorshipPlans] })),
      toggleMentorshipPlan: (id) =>
        set((s) => ({
          mentorshipPlans: s.mentorshipPlans.map((m) =>
            m.id === id ? { ...m, done: !m.done } : m
          ),
        })),
      deleteMentorshipPlan: (id) =>
        set((s) => ({
          mentorshipPlans: s.mentorshipPlans.filter((m) => m.id !== id),
        })),

      upsertAdvisor: (item) =>
        set((s) => ({
          advisors: s.advisors.some((a) => a.id === item.id)
            ? s.advisors.map((a) => (a.id === item.id ? item : a))
            : [item, ...s.advisors],
        })),
      deleteAdvisor: (id) =>
        set((s) => ({ advisors: s.advisors.filter((a) => a.id !== id) })),
    }),
    {
      name: "social_net_org_directory_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const CAREER_TIERS: CareerTier[] = [
  "Mentor & Sponsor",
  "Rekan Industri",
  "Klien & Mitra",
  "Jejaring Masa Depan",
];

const TAB_META: Record<
  OrgNetworkDirectoryTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "organization-profiles": {
    title: "Organization Profiles",
    subtitle:
      "Direktori organisasi eksternal, asosiasi, institusi mitra, dan kontak utama pada masing-masing lembaga.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "organization-relationship-map": {
    title: "Organization Relationship Map",
    subtitle:
      "Petakan keterhubungan, afiliasi, dan kolaborasi antarorganisasi dalam jejaring ekosistem Anda.",
    templateCode: "T01 Network Graph & Link Register",
  },
  "career-network-map": {
    title: "Career Network Map",
    subtitle:
      "Kelompokkan jejaring profesional Anda ke dalam 4 lapisan peran strategis: mentor, rekan industri, mitra, dan jejaring masa depan.",
    templateCode: "T01 Career Network Tier Tool",
  },
  "mentorship-program-planner": {
    title: "Mentorship Program Planner",
    subtitle:
      "Jadwalkan sesi bimbingan karir, mentoring terstruktur, dan target pembelajaran bersama mentor atau mentee.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "advisory-board-register": {
    title: "Advisory Board Register",
    subtitle:
      "Registri penasihat, mentor senior, dan narasumber ahli beserta bidang keahlian serta ritme konsultasi.",
    templateCode: "T03 Collection & Master-Detail",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface OrgNetworkDirectoryAppProps {
  activeTab: OrgNetworkDirectoryTab;
  onChangeTab: (tab: OrgNetworkDirectoryTab) => void;
  onBackToHub: () => void;
}

export function OrgNetworkDirectoryApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: OrgNetworkDirectoryAppProps) {
  const store = useOrgNetworkDirectoryStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T03 Organization Profiles
  const [orgSearch, setOrgSearch] = useState("");
  const [orgFilterType, setOrgFilterType] = useState("ALL");
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [isCreatingOrg, setIsCreatingOrg] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState<OrganizationProfile["orgType"]>(
    "Perusahaan / Korporasi"
  );
  const [orgCity, setOrgCity] = useState("");
  const [orgContact, setOrgContact] = useState("");
  const [orgWeb, setOrgWeb] = useState("");
  const [orgTier, setOrgTier] =
    useState<OrganizationProfile["tier"]>("Jejaring Aktif");
  const [orgNotes, setOrgNotes] = useState("");

  // Tab 2: Org Relationship Map
  const [fromOrg, setFromOrg] = useState("");
  const [toOrg, setToOrg] = useState("");
  const [relType, setRelType] =
    useState<OrgLinkEdge["relationType"]>("Mitra Strategis");
  const [relStrength, setRelStrength] =
    useState<OrgLinkEdge["strength"]>("Kuat");
  const [relNotes, setRelNotes] = useState("");

  // Tab 3: Career Network Map
  const [cnName, setCnName] = useState("");
  const [cnRole, setCnRole] = useState("");
  const [cnTier, setCnTier] = useState<CareerTier>("Rekan Industri");
  const [cnExpertise, setCnExpertise] = useState("");
  const [cnNotes, setCnNotes] = useState("");

  // Tab 4: T05 Mentorship Program Planner
  const [msDate, setMsDate] = useState(todayIso());
  const [selectedMsId, setSelectedMsId] = useState<string | null>(null);
  const [msTime, setMsTime] = useState("10:00");
  const [msTopic, setMsTopic] = useState("");
  const [msPerson, setMsPerson] = useState("");
  const [msMode, setMsMode] =
    useState<MentorshipSessionPlan["roleMode"]>("Sebagai Mentee");
  const [msGoal, setMsGoal] = useState("");

  // Tab 5: T03 Advisory Board Register
  const [advSearch, setAdvSearch] = useState("");
  const [advFilterCad, setAdvFilterCad] = useState("ALL");
  const [selectedAdvId, setSelectedAdvId] = useState<string | null>(null);
  const [isCreatingAdv, setIsCreatingAdv] = useState(false);
  const [advName, setAdvName] = useState("");
  const [advDomain, setAdvDomain] = useState("");
  const [advOrg, setAdvOrg] = useState("");
  const [advCad, setAdvCad] = useState<AdvisorProfile["cadence"]>("Kuartalan");
  const [advContact, setAdvContact] = useState("");
  const [advNotes, setAdvNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "organization-profiles",
        label: `Organizations (${store.organizations.length})`,
        active: activeTab === "organization-profiles",
        onSelect: () => onChangeTab("organization-profiles"),
      },
      {
        id: "organization-relationship-map",
        label: `Org Rel Map (${store.orgLinks.length})`,
        active: activeTab === "organization-relationship-map",
        onSelect: () => onChangeTab("organization-relationship-map"),
      },
      {
        id: "career-network-map",
        label: `Career Map (${store.careerNodes.length})`,
        active: activeTab === "career-network-map",
        onSelect: () => onChangeTab("career-network-map"),
      },
      {
        id: "mentorship-program-planner",
        label: `Mentorship (${store.mentorshipPlans.length})`,
        active: activeTab === "mentorship-program-planner",
        onSelect: () => onChangeTab("mentorship-program-planner"),
      },
      {
        id: "advisory-board-register",
        label: `Advisory Board (${store.advisors.length})`,
        active: activeTab === "advisory-board-register",
        onSelect: () => onChangeTab("advisory-board-register"),
      },
    ],
    [
      activeTab,
      store.organizations.length,
      store.orgLinks.length,
      store.careerNodes.length,
      store.mentorshipPlans.length,
      store.advisors.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "organization-profiles",
        label: "Organizations",
        count: store.organizations.length,
      },
      {
        id: "organization-relationship-map",
        label: "Org Map",
        count: store.orgLinks.length,
      },
      {
        id: "career-network-map",
        label: "Career Map",
        count: store.careerNodes.length,
      },
      {
        id: "mentorship-program-planner",
        label: "Mentorship",
        count: store.mentorshipPlans.length,
      },
      {
        id: "advisory-board-register",
        label: "Advisory Board",
        count: store.advisors.length,
      },
    ],
    [
      store.organizations.length,
      store.orgLinks.length,
      store.careerNodes.length,
      store.mentorshipPlans.length,
      store.advisors.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      organizations: store.organizations,
      orgLinks: store.orgLinks,
      careerNodes: store.careerNodes,
      mentorshipPlans: store.mentorshipPlans,
      advisors: store.advisors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `org-professional-network-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrgs = useMemo(() => {
    const q = orgSearch.trim().toLowerCase();
    return store.organizations.filter((o) => {
      if (orgFilterType !== "ALL" && o.orgType !== orgFilterType) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.keyContact.toLowerCase().includes(q)
      );
    });
  }, [store.organizations, orgSearch, orgFilterType]);

  const filteredAdvisors = useMemo(() => {
    const q = advSearch.trim().toLowerCase();
    return store.advisors.filter((a) => {
      if (advFilterCad !== "ALL" && a.cadence !== advFilterCad) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.expertiseDomain.toLowerCase().includes(q) ||
        a.organization.toLowerCase().includes(q)
      );
    });
  }, [store.advisors, advSearch, advFilterCad]);

  // Unique nodes for SVG Organization Relationship Map
  const uniqueMapNodes = useMemo(() => {
    const set = new Set<string>();
    for (const l of store.orgLinks) {
      set.add(l.fromOrg);
      set.add(l.toOrg);
    }
    return Array.from(set).slice(0, 10);
  }, [store.orgLinks]);

  const careerTierBars = useMemo(
    () =>
      CAREER_TIERS.map((tier) => ({
        label: tier.split(" ")[0],
        value: store.careerNodes.filter((n) => n.tier === tier).length,
      })),
    [store.careerNodes]
  );

  const selectedMs =
    store.mentorshipPlans.find((m) => m.id === selectedMsId) ?? null;

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as OrgNetworkDirectoryTab)}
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
            title="Ekspor JSON Direktori Organisasi & Jejaring Profesional"
            aria-label="Ekspor JSON Direktori Organisasi & Jejaring Profesional"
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
      {/* TAB 1: ORGANIZATION PROFILES (T03 Master-Detail)                  */}
      {/* ================================================================= */}
      {activeTab === "organization-profiles" && (
        <T03MasterDetailShell
          items={filteredOrgs}
          selectedId={selectedOrgId}
          onSelect={(id) => {
            setIsCreatingOrg(false);
            setSelectedOrgId(id);
          }}
          searchQuery={orgSearch}
          onSearchChange={setOrgSearch}
          searchPlaceholder="Cari nama organisasi, kota, atau kontak utama..."
          filterSlot={
            <select
              value={orgFilterType}
              onChange={(e) => setOrgFilterType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="Perusahaan / Korporasi">
                Perusahaan / Korporasi
              </option>
              <option value="Asosiasi & Komunitas">
                Asosiasi &amp; Komunitas
              </option>
              <option value="Instansi / Lembaga Publik">
                Instansi / Lembaga Publik
              </option>
              <option value="Kampus & Riset">Kampus &amp; Riset</option>
              <option value="Yayasan & Sosial">Yayasan &amp; Sosial</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingOrg(true);
            setSelectedOrgId(null);
          }}
          newLabel="Tambah Organisasi"
          emptyTitle="Belum ada profil organisasi tersimpan"
          emptyDesc="Catat perusahaan mitra, asosiasi, kampus, atau institusi eksternal yang terhubung dengan jejaring Anda."
          renderRow={(o) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {o.name}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {o.orgType} · {o.city} · PIC {o.keyContact}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {o.tier}
              </span>
            </div>
          )}
          renderInspector={(o) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {o.orgType} · {o.tier}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {o.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">{o.city}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Kontak Utama (PIC)</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {o.keyContact}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Website / Email</p>
                  <p className="font-semibold text-foreground break-all mt-0.5">
                    {o.websiteOrEmail || "—"}
                  </p>
                </div>
                {o.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Catatan Organisasi</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {o.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteOrg(o.id);
                  setSelectedOrgId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Organisasi
              </button>
            </div>
          )}
          isCreating={isCreatingOrg}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!orgName.trim()) return;
                const item: OrganizationProfile = {
                  id: uid("org"),
                  name: orgName.trim(),
                  orgType,
                  city: orgCity.trim() || "—",
                  keyContact: orgContact.trim() || "—",
                  websiteOrEmail: orgWeb.trim(),
                  tier: orgTier,
                  notes: orgNotes.trim(),
                };
                store.upsertOrg(item);
                setOrgName("");
                setOrgCity("");
                setOrgContact("");
                setOrgWeb("");
                setOrgNotes("");
                setIsCreatingOrg(false);
                setSelectedOrgId(item.id);
                setNotice("Profil organisasi berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Profil Organisasi
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Organisasi / Institusi
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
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
                    value={orgType}
                    onChange={(e) =>
                      setOrgType(
                        e.target.value as OrganizationProfile["orgType"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Perusahaan / Korporasi">
                      Perusahaan / Korporasi
                    </option>
                    <option value="Asosiasi & Komunitas">
                      Asosiasi &amp; Komunitas
                    </option>
                    <option value="Instansi / Lembaga Publik">
                      Instansi / Lembaga Publik
                    </option>
                    <option value="Kampus & Riset">Kampus &amp; Riset</option>
                    <option value="Yayasan & Sosial">Yayasan &amp; Sosial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tingkat Relasi
                  </label>
                  <select
                    value={orgTier}
                    onChange={(e) =>
                      setOrgTier(e.target.value as OrganizationProfile["tier"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Mitra Utama">Mitra Utama</option>
                    <option value="Jejaring Aktif">Jejaring Aktif</option>
                    <option value="Prospek">Prospek</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kota / Lokasi
                  </label>
                  <input
                    type="text"
                    value={orgCity}
                    onChange={(e) => setOrgCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kontak Utama (PIC)
                  </label>
                  <input
                    type="text"
                    value={orgContact}
                    onChange={(e) => setOrgContact(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Website / Email
                </label>
                <input
                  type="text"
                  value={orgWeb}
                  onChange={(e) => setOrgWeb(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={orgNotes}
                  onChange={(e) => setOrgNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Organisasi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingOrg(false)}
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
      {/* TAB 2: ORGANIZATION RELATIONSHIP MAP (SVG Graph + Link Register)  */}
      {/* ================================================================= */}
      {activeTab === "organization-relationship-map" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Visual SVG Network Graph */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Peta Visual Keterhubungan Antarorganisasi
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Node dan garis koneksi digambar otomatis dari tautan relasi yang Anda tambahkan.
                </p>
              </div>
              {uniqueMapNodes.length === 0 ? (
                <div className="h-56 rounded-xl border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground text-center px-4">
                  Belum ada koneksi antarorganisasi. Tambahkan pasangan organisasi pada panel kanan untuk menampilkan grafik jejaring.
                </div>
              ) : (
                <svg
                  viewBox="0 0 560 280"
                  className="w-full h-64 rounded-xl bg-muted/20 border border-border/60"
                >
                  {(() => {
                    const cx = 280;
                    const cy = 140;
                    const rx = 200;
                    const ry = 98;
                    const coords = new Map<string, { x: number; y: number }>();
                    uniqueMapNodes.forEach((name, idx) => {
                      const angle =
                        (idx / Math.max(1, uniqueMapNodes.length)) *
                          Math.PI *
                          2 -
                        Math.PI / 2;
                      coords.set(name, {
                        x: cx + Math.cos(angle) * rx,
                        y: cy + Math.sin(angle) * ry,
                      });
                    });

                    return (
                      <>
                        {store.orgLinks.map((edge) => {
                          const a = coords.get(edge.fromOrg);
                          const b = coords.get(edge.toOrg);
                          if (!a || !b) return null;
                          return (
                            <line
                              key={edge.id}
                              x1={a.x}
                              y1={a.y}
                              x2={b.x}
                              y2={b.y}
                              stroke="currentColor"
                              className="text-primary/45"
                              strokeWidth={edge.strength === "Kuat" ? 2.5 : 1.5}
                            />
                          );
                        })}
                        {uniqueMapNodes.map((name) => {
                          const pt = coords.get(name)!;
                          return (
                            <g key={name}>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={14}
                                className="fill-primary/90"
                              />
                              <text
                                x={pt.x}
                                y={pt.y + 27}
                                textAnchor="middle"
                                className="fill-foreground text-[10px] font-semibold"
                              >
                                {name.length > 18
                                  ? `${name.slice(0, 16)}…`
                                  : name}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Koneksi Antarorganisasi ({store.orgLinks.length})
                </h2>
              </div>
              {store.orgLinks.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada tautan antarorganisasi tercatat.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.orgLinks.map((l) => (
                    <div
                      key={l.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {l.fromOrg} ↔ {l.toOrg}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {l.relationType} · Koneksi {l.strength}
                          {l.notes ? ` · ${l.notes}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.deleteOrgLink(l.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus koneksi"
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
                if (!fromOrg.trim() || !toOrg.trim()) return;
                store.addOrgLink({
                  id: uid("link"),
                  fromOrg: fromOrg.trim(),
                  toOrg: toOrg.trim(),
                  relationType: relType,
                  strength: relStrength,
                  notes: relNotes.trim(),
                });
                setFromOrg("");
                setToOrg("");
                setRelNotes("");
                setNotice("Koneksi antarorganisasi berhasil dipetakan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Koneksi Antarorganisasi
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Organisasi A
                </label>
                <input
                  type="text"
                  value={fromOrg}
                  onChange={(e) => setFromOrg(e.target.value)}
                  placeholder="Nama organisasi pertama"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Organisasi B
                </label>
                <input
                  type="text"
                  value={toOrg}
                  onChange={(e) => setToOrg(e.target.value)}
                  placeholder="Nama organisasi kedua"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Bentuk Hubungan
                  </label>
                  <select
                    value={relType}
                    onChange={(e) =>
                      setRelType(e.target.value as OrgLinkEdge["relationType"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Mitra Strategis">Mitra Strategis</option>
                    <option value="Anggota Asosiasi">Anggota Asosiasi</option>
                    <option value="Kolaborasi Proyek">Kolaborasi Proyek</option>
                    <option value="Sponsor / Pendukung">
                      Sponsor / Pendukung
                    </option>
                    <option value="Rujukan Relasi">Rujukan Relasi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kekuatan Relasi
                  </label>
                  <select
                    value={relStrength}
                    onChange={(e) =>
                      setRelStrength(e.target.value as OrgLinkEdge["strength"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Kuat">Kuat</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Baru">Baru</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Konteks
                </label>
                <input
                  type="text"
                  value={relNotes}
                  onChange={(e) => setRelNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Hubungkan Organisasi
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: CAREER NETWORK MAP (T01 Tier Mapping)                      */}
      {/* ================================================================= */}
      {activeTab === "career-network-map" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={CAREER_TIERS.map((tier) => ({
              label: tier,
              value: `${store.careerNodes.filter((n) => n.tier === tier).length}`,
              sublabel: "Kontak profesional",
            }))}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-5">
              <T01SvgBarChart
                title="Distribusi Jejaring Karir per Lapisan"
                subtitle="Keseimbangan koneksi mentor, rekan industri, mitra, dan jejaring baru."
                bars={careerTierBars}
                emptyLabel="Tambahkan kontak profesional di panel kanan untuk memetakan ekosistem karir Anda."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CAREER_TIERS.map((tier) => {
                  const list = store.careerNodes.filter((n) => n.tier === tier);
                  return (
                    <section
                      key={tier}
                      className="rounded-2xl border border-border bg-card p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <h3 className="text-xs font-bold text-foreground">
                          {tier}
                        </h3>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {list.length}
                        </span>
                      </div>
                      {list.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground py-4 text-center">
                          Belum ada kontak di lapisan ini
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {list.map((n) => (
                            <div
                              key={n.id}
                              className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-foreground">
                                    {n.personName}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    {n.roleCompany} · {n.expertise}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => store.deleteCareerNode(n.id)}
                                  className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                                  aria-label="Hapus kontak"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                              <select
                                value={n.tier}
                                onChange={(e) =>
                                  store.updateCareerTier(
                                    n.id,
                                    e.target.value as CareerTier
                                  )
                                }
                                className="w-full px-2 py-1 rounded-lg border border-border bg-background text-[11px]"
                              >
                                {CAREER_TIERS.map((t) => (
                                  <option key={t} value={t}>
                                    {t}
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
            </div>

            <aside className="lg:col-span-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cnName.trim()) return;
                  store.addCareerNode({
                    id: uid("cn"),
                    personName: cnName.trim(),
                    roleCompany: cnRole.trim() || "Profesional",
                    tier: cnTier,
                    expertise: cnExpertise.trim() || "Umum",
                    lastTouchDate: todayIso(),
                    notes: cnNotes.trim(),
                  });
                  setCnName("");
                  setCnRole("");
                  setCnExpertise("");
                  setCnNotes("");
                  setNotice("Kontak ditambahkan ke Career Network Map.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Petakan Kontak Profesional
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={cnName}
                    onChange={(e) => setCnName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Peran &amp; Perusahaan
                  </label>
                  <input
                    type="text"
                    value={cnRole}
                    onChange={(e) => setCnRole(e.target.value)}
                    placeholder="Contoh: Product Lead · PT Maju"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lapisan Jejaring
                  </label>
                  <select
                    value={cnTier}
                    onChange={(e) => setCnTier(e.target.value as CareerTier)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    {CAREER_TIERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Bidang Keahlian
                  </label>
                  <input
                    type="text"
                    value={cnExpertise}
                    onChange={(e) => setCnExpertise(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Kolaborasi
                  </label>
                  <textarea
                    rows={2}
                    value={cnNotes}
                    onChange={(e) => setCnNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Tambahkan ke Peta
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: MENTORSHIP PROGRAM PLANNER (T05 Calendar)                  */}
      {/* ================================================================= */}
      {activeTab === "mentorship-program-planner" && (
        <T05CalendarGrid
          selectedDate={msDate}
          onChangeDate={setMsDate}
          events={store.mentorshipPlans.map((m) => ({
            id: m.id,
            date: m.date,
            startHour: parseStartHour(m.timeSlot),
            timeLabel: m.timeSlot,
            title: m.topic,
            meta: `${m.mentorOrMentee} · ${m.roleMode}`,
            done: m.done,
          }))}
          selectedEventId={selectedMsId}
          onSelectEvent={setSelectedMsId}
          onSlotClick={(hour) => {
            setMsTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedMsId(null);
          }}
          rightPanel={
            <>
              {selectedMs && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedMs.date} · {selectedMs.timeSlot} ·{" "}
                        {selectedMs.roleMode}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedMs.topic}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteMentorshipPlan(selectedMs.id);
                        setSelectedMsId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus sesi mentorship"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="text-xs space-y-1.5 border-t border-border/60 pt-3">
                    <p className="text-muted-foreground">
                      Mentor / Mentee:{" "}
                      <span className="font-semibold text-foreground">
                        {selectedMs.mentorOrMentee}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Target Sesi:{" "}
                      <span className="text-foreground">
                        {selectedMs.goalSummary || "—"}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleMentorshipPlan(selectedMs.id)}
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedMs.done
                      ? "Tandai Belum Terlaksana"
                      : "Tandai Sesi Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!msTopic.trim() || !msPerson.trim()) return;
                  const item: MentorshipSessionPlan = {
                    id: uid("ms"),
                    date: msDate,
                    timeSlot: msTime,
                    topic: msTopic.trim(),
                    mentorOrMentee: msPerson.trim(),
                    roleMode: msMode,
                    goalSummary: msGoal.trim(),
                    done: false,
                  };
                  store.addMentorshipPlan(item);
                  setSelectedMsId(item.id);
                  setMsTopic("");
                  setMsPerson("");
                  setMsGoal("");
                  setNotice("Sesi program mentorship berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Sesi Mentorship ({msDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Topik Bimbingan / Diskusi
                  </label>
                  <input
                    type="text"
                    value={msTopic}
                    onChange={(e) => setMsTopic(e.target.value)}
                    placeholder="Contoh: Review Strategi Karir & Kepemimpinan"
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
                      value={msTime}
                      onChange={(e) => setMsTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Peran Anda
                    </label>
                    <select
                      value={msMode}
                      onChange={(e) =>
                        setMsMode(
                          e.target.value as MentorshipSessionPlan["roleMode"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Sebagai Mentee">Sebagai Mentee</option>
                      <option value="Sebagai Mentor">Sebagai Mentor</option>
                      <option value="Peer Advisory">Peer Advisory</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Mentor / Mentee
                  </label>
                  <input
                    type="text"
                    value={msPerson}
                    onChange={(e) => setMsPerson(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Target / Pertanyaan Kunci Sesi
                  </label>
                  <textarea
                    rows={2}
                    value={msGoal}
                    onChange={(e) => setMsGoal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Jadwal Mentorship
                </button>
              </form>
            </>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 5: ADVISORY BOARD REGISTER (T03 Master-Detail)                */}
      {/* ================================================================= */}
      {activeTab === "advisory-board-register" && (
        <T03MasterDetailShell
          items={filteredAdvisors}
          selectedId={selectedAdvId}
          onSelect={(id) => {
            setIsCreatingAdv(false);
            setSelectedAdvId(id);
          }}
          searchQuery={advSearch}
          onSearchChange={setAdvSearch}
          searchPlaceholder="Cari nama penasihat, keahlian, atau institusi..."
          filterSlot={
            <select
              value={advFilterCad}
              onChange={(e) => setAdvFilterCad(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Ritme</option>
              <option value="Bulanan">Bulanan</option>
              <option value="Kuartalan">Kuartalan</option>
              <option value="Sesuai Kebutuhan">Sesuai Kebutuhan</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingAdv(true);
            setSelectedAdvId(null);
          }}
          newLabel="Tambah Penasihat / Mentor"
          emptyTitle="Belum ada anggota dewan penasihat tercatat"
          emptyDesc="Catat para mentor senior, penasihat hukum/bisnis, dan pakar bidang yang menjadi tempat berkonsultasi."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {a.name} · {a.expertiseDomain}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {a.organization} · Ritme {a.cadence}
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {a.lastSyncDate ? `Sinkron ${a.lastSyncDate}` : "Baru"}
              </span>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  {a.expertiseDomain} · {a.cadence}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {a.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {a.organization}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Kontak</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {a.contactInfo || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Konsultasi Terakhir</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {a.lastSyncDate || "Belum dicatat"}
                  </p>
                </div>
                {a.notes && (
                  <div>
                    <p className="text-muted-foreground">Catatan Saran &amp; Topik</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {a.notes}
                    </p>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    store.upsertAdvisor({ ...a, lastSyncDate: todayIso() })
                  }
                  className="px-3 py-1.5 rounded-xl border border-border text-xs font-medium hover:bg-muted cursor-pointer"
                >
                  Catat Diskusi Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteAdvisor(a.id);
                    setSelectedAdvId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingAdv}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!advName.trim()) return;
                const item: AdvisorProfile = {
                  id: uid("adv"),
                  name: advName.trim(),
                  expertiseDomain: advDomain.trim() || "Strategi & Bisnis",
                  organization: advOrg.trim() || "Independen",
                  cadence: advCad,
                  contactInfo: advContact.trim(),
                  lastSyncDate: "",
                  notes: advNotes.trim(),
                };
                store.upsertAdvisor(item);
                setAdvName("");
                setAdvDomain("");
                setAdvOrg("");
                setAdvContact("");
                setAdvNotes("");
                setIsCreatingAdv(false);
                setSelectedAdvId(item.id);
                setNotice("Profil penasihat berhasil ditambahkan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Penasihat / Dewan Pakar
              </h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Penasihat
                </label>
                <input
                  type="text"
                  value={advName}
                  onChange={(e) => setAdvName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Bidang Keahlian
                  </label>
                  <input
                    type="text"
                    value={advDomain}
                    onChange={(e) => setAdvDomain(e.target.value)}
                    placeholder="Keuangan / Hukum / Teknologi"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Institusi / Afiliasi
                  </label>
                  <input
                    type="text"
                    value={advOrg}
                    onChange={(e) => setAdvOrg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Ritme Konsultasi
                  </label>
                  <select
                    value={advCad}
                    onChange={(e) =>
                      setAdvCad(e.target.value as AdvisorProfile["cadence"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Bulanan">Bulanan</option>
                    <option value="Kuartalan">Kuartalan</option>
                    <option value="Sesuai Kebutuhan">Sesuai Kebutuhan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kontak
                  </label>
                  <input
                    type="text"
                    value={advContact}
                    onChange={(e) => setAdvContact(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Topik Nasihat
                </label>
                <textarea
                  rows={2}
                  value={advNotes}
                  onChange={(e) => setAdvNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Penasihat
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingAdv(false)}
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

export default OrgNetworkDirectoryApp;
