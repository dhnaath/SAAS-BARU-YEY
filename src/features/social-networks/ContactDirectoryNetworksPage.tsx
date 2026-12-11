import React, { useState, useMemo } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useFavorites } from "@/hooks/useFavorites";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import {
  OrgNetworkDirectoryApp,
  type OrgNetworkDirectoryTab,
} from "@/features/social-network-modules/OrgNetworkDirectoryApp";
import {
  RelationshipIntelligenceApp,
  type RelationshipIntelligenceTab,
} from "@/features/social-network-modules/RelationshipIntelligenceApp";
import {
  CommunityHubSuiteApp,
  type CommunityHubTab,
} from "@/features/social-network-modules/CommunityHubSuiteApp";
import {
  PartnershipsEventsSuiteApp,
  type PartnershipsEventsTab,
} from "@/features/social-network-modules/PartnershipsEventsSuiteApp";
import {
  MBACard,
  buildModuleCategoryGroups,
  type ModuleComponentCategory,
} from "@/components/common/MBACard";
import { MovedCardsGridItems } from "@/components/common/MovedCardsGridItems";
import {
  LauncherPageProvider,
  adjustCategoryTabsCount,
  syncLauncherPageBadge,
  useCardPageMover,
  useCurrentLauncherPage,
} from "@/hooks/useCardPageMover";
import { usePinnedCards, sortCardsWithPinned } from "@/hooks/usePinnedCards";
import {
  consolidateSubMenuApps,
  remapAppCategories,
  SOCIAL_MERGE_RULES,
  SOCIAL_CATEGORY_REMAP,
} from "@/core/moduleConsolidation";
import {
  UserCheck,
  PhoneCall,
  Building2,
  MessagesSquare,
  HeartHandshake,
  BarChart3,
  Network,
  CalendarDays,
  ShieldCheck,
  Award,
  Compass,
  Handshake,
  Gift,
  Sparkles,
  Trophy,
  Radio,
  CalendarClock,
  GitBranch,
  Search,
} from "lucide-react";

export type SocialCategory =
  | "all"
  | "directory"
  | "relationships"
  | "communities";

const LEGACY_SOCIAL_CATEGORY_MAP: Record<string, SocialCategory> = {
  professional: "directory",
  engagement: "communities",
  communication: "relationships",
  direktori: "directory",
  relasi: "relationships",
  jaringan: "directory",
  "identity-directories": "directory",
  "relationship-management": "relationships",
  "groups-communities": "communities",
  "professional-networks": "directory",
  "social-engagement": "communities",
  "communication-coordination": "relationships",
};

export function normalizeSocialCategory(raw?: string | null): SocialCategory {
  if (!raw) return "all";
  const key = raw.trim().toLowerCase();
  if (
    key === "all" ||
    key === "directory" ||
    key === "relationships" ||
    key === "communities"
  ) {
    return key;
  }
  return LEGACY_SOCIAL_CATEGORY_MAP[key] ?? "all";
}

export interface SocialSubMenu {
  id: string;
  label: string;
  to: string;
  inverted?: boolean;
  componentCategory: ModuleComponentCategory;
}

export interface SocialAppItem {
  id: string;
  name: string;
  category: Exclude<SocialCategory, "all">;
  categoryLabel: string;
  shortDesc: string;
  to: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  badge: string;
  accentGradient: string;
  accentBorder: string;
  badgeBg: string;
  badgeText: string;
  subMenus: SocialSubMenu[];
}

type RawSocialAppItem = Omit<SocialAppItem, "category"> & { category: string };

const RAW_SOCIAL_NETWORKS_APPS: RawSocialAppItem[] = [
  // 1. Identity and Directories (3)
  {
    id: "people-manager-identity",
    name: "People Directory",
    category: "directory",
    categoryLabel: "Directory",
    shortDesc:
      "Identity Layer rujukan identitas tunggal seluruh ekosistem: profil person, pemetaan peran, keanggotaan organisasi, dan riwayat asosiasi.",
    to: "/people-manager",
    icon: UserCheck,
    badge: "Directory",
    accentGradient: "from-blue-500 to-indigo-600",
    accentBorder: "border-blue-500/30 hover:border-blue-500/60",
    badgeBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
    badgeText: "Directory",
    subMenus: [
      { id: "identity-profiles", label: "People Manager", to: "/people-manager", inverted: false, componentCategory: "Records" },
      { id: "roles-mapping", label: "Role Mapping", to: "", inverted: true, componentCategory: "Tools" },
      { id: "org-members", label: "Organization Membership", to: "", inverted: true, componentCategory: "Records" },
    ],
  },
  {
    id: "executive-contacts-book",
    name: "Contact Directory",
    category: "directory",
    categoryLabel: "Directory",
    shortDesc:
      "Buku alamat kontak profesional dan personal, daftar mitra strategis, sinkronisasi nomor telepon, serta pengelolaan kartu nama digital.",
    to: "/contacts",
    icon: PhoneCall,
    badge: "Directory",
    accentGradient: "from-teal-500 to-cyan-600",
    accentBorder: "border-teal-500/30 hover:border-teal-500/60",
    badgeBg: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
    badgeText: "Directory",
    subMenus: [
      { id: "all-contacts", label: "Contact List", to: "", inverted: true, componentCategory: "Records" },
      { id: "vip-partners", label: "Contact Directory", to: "/contacts", inverted: false, componentCategory: "Records" },
      { id: "import-export", label: "Client Directory", to: "/klien", inverted: false, componentCategory: "Records" },
    ],
  },
  {
    id: "organization-directory",
    name: "Organization Directory",
    category: "directory",
    categoryLabel: "Directory",
    shortDesc:
      "Direktori organisasi eksternal, asosiasi, institusi mitra, serta peta keterhubungan antarorganisasi dalam jejaring relasi dan komunitas.",
    to: "/contact-directory-and-social-networks?module=organization-directory",
    icon: Building2,
    badge: "Directory",
    accentGradient: "from-indigo-500 to-violet-600",
    accentBorder: "border-indigo-500/30 hover:border-indigo-500/60",
    badgeBg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
    badgeText: "Directory",
    subMenus: [
      { id: "organization-profiles", label: "Organization Profiles", to: "/contact-directory-and-social-networks?module=organization-directory&tab=organization-profiles", componentCategory: "Records" },
      { id: "organization-relationship-map", label: "Organization Relationship Map", to: "/contact-directory-and-social-networks?module=organization-directory&tab=organization-relationship-map", componentCategory: "Tools" },
    ],
  },

  // 2. Relationship Management (3)
  {
    id: "interaction-timeline-relations",
    name: "Relationship Management",
    category: "relationships",
    categoryLabel: "Relationships",
    shortDesc:
      "Histori lini masa komunikasi terpadu, log catatan panggilan dan diskusi penting, serta otomatisasi pengingat tindak lanjut relasi.",
    to: "/interaction-manager",
    icon: MessagesSquare,
    badge: "Relationships",
    accentGradient: "from-emerald-500 to-teal-600",
    accentBorder: "border-emerald-500/30 hover:border-emerald-500/60",
    badgeBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    badgeText: "Relationships",
    subMenus: [
      { id: "follow-up-schedule", label: "Interaction Manager", to: "/interaction-manager", inverted: false, componentCategory: "Features" },
      { id: "meeting-history", label: "Meeting Manager", to: "/meeting-manager", inverted: false, componentCategory: "Workflows" },
    ],
  },
  {
    id: "personal-connections",
    name: "Personal Connections",
    category: "relationships",
    categoryLabel: "Relationships",
    shortDesc:
      "Perencanaan pemeliharaan hubungan pribadi dan pencatatan tanggal penting orang-orang terdekat agar silaturahmi tetap terjaga.",
    to: "/contact-directory-and-social-networks?module=personal-connections",
    icon: HeartHandshake,
    badge: "Relationships",
    accentGradient: "from-rose-500 to-pink-600",
    accentBorder: "border-rose-500/30 hover:border-rose-500/60",
    badgeBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
    badgeText: "Relationships",
    subMenus: [
      { id: "personal-relationship-planner", label: "Personal Relationship Planner", to: "/contact-directory-and-social-networks?module=personal-connections&tab=personal-relationship-planner", componentCategory: "Workflows" },
      { id: "important-dates-register", label: "Important Dates Register", to: "/contact-directory-and-social-networks?module=personal-connections&tab=important-dates-register", componentCategory: "Records" },
    ],
  },
  {
    id: "relationship-insights",
    name: "Relationship Intelligence",
    category: "relationships",
    categoryLabel: "Relationships",
    shortDesc:
      "Analitik kesehatan relasi, frekuensi interaksi berkala, serta ringkasan kondisi dan jangkauan jejaring kontak secara menyeluruh.",
    to: "/contact-directory-and-social-networks?module=relationship-insights",
    icon: BarChart3,
    badge: "Relationships",
    accentGradient: "from-cyan-500 to-blue-600",
    accentBorder: "border-cyan-500/30 hover:border-cyan-500/60",
    badgeBg: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
    badgeText: "Relationships",
    subMenus: [
      { id: "relationship-health-analytics", label: "Relationship Health Analytics", to: "/contact-directory-and-social-networks?module=relationship-insights&tab=relationship-health-analytics", componentCategory: "Analytics" },
      { id: "network-overview-dashboard", label: "Network Overview Dashboard", to: "/contact-directory-and-social-networks?module=relationship-insights&tab=network-overview-dashboard", componentCategory: "Dashboards" },
    ],
  },

  // 3. Groups and Communities (3)
  {
    id: "circle-groups-communities",
    name: "Groups Communities",
    category: "communities",
    categoryLabel: "Communities",
    shortDesc:
      "Klaster lingkaran pertemanan, komunitas alumni, paguyuban hobi, dan pengelolaan kelompok kolaborasi berbasis minat bersama.",
    to: "/collaboration",
    icon: Network,
    badge: "Communities",
    accentGradient: "from-purple-500 to-violet-600",
    accentBorder: "border-purple-500/30 hover:border-purple-500/60",
    badgeBg: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
    badgeText: "Communities",
    subMenus: [
      { id: "circles-list", label: "Relation Circles", to: "", inverted: true, componentCategory: "Records" },
      { id: "alumni-community", label: "Alumni Communities", to: "", inverted: true, componentCategory: "Records" },
      { id: "group-projects", label: "Collaboration Hub", to: "/collaboration", inverted: false, componentCategory: "Workflows" },
    ],
  },
  {
    id: "community-engagement",
    name: "Community Engagement",
    category: "communities",
    categoryLabel: "Communities",
    shortDesc:
      "Kalender aktivitas komunitas serta pelacakan tingkat partisipasi dan keterlibatan anggota dalam berbagai program kelompok sosial.",
    to: "/contact-directory-and-social-networks?module=community-engagement",
    icon: CalendarDays,
    badge: "Communities",
    accentGradient: "from-fuchsia-500 to-purple-600",
    accentBorder: "border-fuchsia-500/30 hover:border-fuchsia-500/60",
    badgeBg: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/30",
    badgeText: "Communities",
    subMenus: [
      { id: "community-activity-calendar", label: "Community Activity Calendar", to: "/contact-directory-and-social-networks?module=community-engagement&tab=community-activity-calendar", componentCategory: "Workflows" },
      { id: "community-participation-tracker", label: "Community Participation Tracker", to: "/contact-directory-and-social-networks?module=community-engagement&tab=community-participation-tracker", componentCategory: "Analytics" },
    ],
  },
  {
    id: "community-administration",
    name: "Community Affairs",
    category: "communities",
    categoryLabel: "Communities",
    shortDesc:
      "Administrasi keanggotaan grup sosial, pencatatan peran anggota komunitas, dan dokumentasi pedoman tata tertib kelompok.",
    to: "/contact-directory-and-social-networks?module=community-administration",
    icon: ShieldCheck,
    badge: "Communities",
    accentGradient: "from-slate-500 to-zinc-600",
    accentBorder: "border-slate-500/30 hover:border-slate-500/60",
    badgeBg: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30",
    badgeText: "Communities",
    subMenus: [
      { id: "group-membership-register", label: "Group Membership Register", to: "/contact-directory-and-social-networks?module=community-administration&tab=group-membership-register", componentCategory: "Records" },
      { id: "community-guidelines", label: "Community Guidelines", to: "/contact-directory-and-social-networks?module=community-administration&tab=community-guidelines", componentCategory: "Guides" },
    ],
  },

  // 4. Professional Networks (3)
  {
    id: "mentorship-introductions",
    name: "Professional Networks",
    category: "professional",
    categoryLabel: "Professional",
    shortDesc:
      "Pencatatan sesi bimbingan karir dan bisnis, riwayat perkenalan mitra strategis, serta pemetaan interaktif jejaring profesional.",
    to: "/contact-directory-and-social-networks?module=mentorship-introductions&tab=career-network-map",
    icon: Award,
    badge: "Professional",
    accentGradient: "from-amber-500 to-orange-600",
    accentBorder: "border-amber-500/30 hover:border-amber-500/60",
    badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
    badgeText: "Professional",
    subMenus: [
      { id: "mentorship-log", label: "Mentorship Sessions", to: "", inverted: true, componentCategory: "Workflows" },
      { id: "warm-intros", label: "Professional Introductions", to: "", inverted: true, componentCategory: "Records" },
      { id: "career-network-map", label: "Career Network Map", to: "/contact-directory-and-social-networks?module=mentorship-introductions&tab=career-network-map", componentCategory: "Tools" },
    ],
  },
  {
    id: "mentorship-and-advisory",
    name: "Advisory Networks",
    category: "professional",
    categoryLabel: "Professional",
    shortDesc:
      "Pengelolaan dewan penasihat, perencanaan program mentorship terstruktur, dan registri mentor serta penasihat profesional.",
    to: "/contact-directory-and-social-networks?module=mentorship-and-advisory",
    icon: Compass,
    badge: "Professional",
    accentGradient: "from-sky-500 to-indigo-600",
    accentBorder: "border-sky-500/30 hover:border-sky-500/60",
    badgeBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
    badgeText: "Professional",
    subMenus: [
      { id: "advisory-board", label: "Partner Directory", to: "/klien", inverted: false, componentCategory: "Records" },
      { id: "mentorship-program-planner", label: "Mentorship Program Planner", to: "/contact-directory-and-social-networks?module=mentorship-and-advisory&tab=mentorship-program-planner", componentCategory: "Workflows" },
      { id: "advisory-board-register", label: "Advisory Board Register", to: "/contact-directory-and-social-networks?module=mentorship-and-advisory&tab=advisory-board-register", componentCategory: "Records" },
    ],
  },
  {
    id: "partnership-networks",
    name: "Partnership Networks",
    category: "professional",
    categoryLabel: "Professional",
    shortDesc:
      "Pengelolaan pipeline pengembangan kemitraan profesional serta direktori mitra kolaborasi lintas organisasi dan ekosistem.",
    to: "/contact-directory-and-social-networks?module=partnership-networks",
    icon: Handshake,
    badge: "Professional",
    accentGradient: "from-emerald-500 to-green-600",
    accentBorder: "border-emerald-500/30 hover:border-emerald-500/60",
    badgeBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    badgeText: "Professional",
    subMenus: [
      { id: "partnership-pipeline", label: "Partnership Pipeline", to: "/contact-directory-and-social-networks?module=partnership-networks&tab=partnership-pipeline", componentCategory: "Workflows" },
      { id: "partnership-directory", label: "Partnership Register", to: "/contact-directory-and-social-networks?module=partnership-networks&tab=partnership-directory", componentCategory: "Records" },
    ],
  },

  // 5. Social Engagement (3)
  {
    id: "celebrations-gift-tracker",
    name: "Social Occasions",
    category: "engagement",
    categoryLabel: "Engagement",
    shortDesc:
      "Pengingat hari ulang tahun, kalender perayaan hari jadi mitra, log riwayat bingkisan apresiasi, dan templat kartu ucapan selamat.",
    to: "",
    icon: Gift,
    badge: "Engagement",
    accentGradient: "from-rose-500 to-red-600",
    accentBorder: "border-rose-500/30 hover:border-rose-500/60",
    badgeBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
    badgeText: "Engagement",
    subMenus: [
      { id: "gift-tracker", label: "Gift Tracker", to: "", inverted: true, componentCategory: "Records" },
      { id: "anniversaries", label: "Anniversary Calendar", to: "", inverted: true, componentCategory: "Automations" },
      { id: "greeting-cards", label: "Greeting Cards", to: "", inverted: true, componentCategory: "Templates" },
    ],
  },
  {
    id: "social-events",
    name: "Social Events",
    category: "engagement",
    categoryLabel: "Engagement",
    shortDesc:
      "Perencanaan acara sosial, pertemuan komunitas atau keluarga besar, serta penyusunan templat undangan kegiatan silaturahmi.",
    to: "/contact-directory-and-social-networks?module=social-events",
    icon: Sparkles,
    badge: "Engagement",
    accentGradient: "from-pink-500 to-rose-600",
    accentBorder: "border-pink-500/30 hover:border-pink-500/60",
    badgeBg: "bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30",
    badgeText: "Engagement",
    subMenus: [
      { id: "social-event-planner", label: "Social Event Planner", to: "/contact-directory-and-social-networks?module=social-events&tab=social-event-planner", componentCategory: "Workflows" },
      { id: "event-invitations", label: "Event Invitations", to: "/contact-directory-and-social-networks?module=social-events&tab=event-invitations", componentCategory: "Templates" },
    ],
  },
  {
    id: "recognition-and-appreciation",
    name: "Recognition Programs",
    category: "engagement",
    categoryLabel: "Engagement",
    shortDesc:
      "Pelacakan momen penghargaan, catatan apresiasi personal maupun profesional, dan rekaman ucapan terima kasih kepada jejaring.",
    to: "/contact-directory-and-social-networks?module=recognition-and-appreciation",
    icon: Trophy,
    badge: "Engagement",
    accentGradient: "from-yellow-500 to-amber-600",
    accentBorder: "border-yellow-500/30 hover:border-yellow-500/60",
    badgeBg: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
    badgeText: "Engagement",
    subMenus: [
      { id: "recognition-tracker", label: "Recognition Tracker", to: "/contact-directory-and-social-networks?module=recognition-and-appreciation&tab=recognition-tracker", componentCategory: "Records" },
    ],
  },

  // 6. Communication and Coordination (3)
  {
    id: "communication-channels",
    name: "Communication Channels",
    category: "communication",
    categoryLabel: "Communication",
    shortDesc:
      "Pengelolaan preferensi saluran komunikasi setiap kontak, kanal prioritas, dan panduan etika waktu menghubungi relasi.",
    to: "/contact-directory-and-social-networks?module=communication-channels",
    icon: Radio,
    badge: "Communication",
    accentGradient: "from-blue-600 to-cyan-600",
    accentBorder: "border-blue-500/30 hover:border-blue-500/60",
    badgeBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
    badgeText: "Communication",
    subMenus: [
      { id: "communication-preference-profiles", label: "Channel Preferences", to: "/contact-directory-and-social-networks?module=communication-channels&tab=communication-preference-profiles", componentCategory: "Settings" },
    ],
  },
  {
    id: "interaction-planning",
    name: "Interaction Management",
    category: "communication",
    categoryLabel: "Communication",
    shortDesc:
      "Perencanaan jadwal pertemuan, agenda check-in berkala, dan prioritas komunikasi relasi agar interaksi strategis berjalan teratur.",
    to: "/contact-directory-and-social-networks?module=interaction-planning",
    icon: CalendarClock,
    badge: "Communication",
    accentGradient: "from-violet-500 to-indigo-600",
    accentBorder: "border-violet-500/30 hover:border-violet-500/60",
    badgeBg: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30",
    badgeText: "Communication",
    subMenus: [
      { id: "interaction-log", label: "Interaction Log", to: "/interaction-manager", inverted: false, componentCategory: "Records" },
    ],
  },
  {
    id: "network-coordination",
    name: "Network Management",
    category: "communication",
    categoryLabel: "Communication",
    shortDesc:
      "Koordinasi tindak lanjut jejaring lintas lingkaran relasi dan otomatisasi pengingat sapaan maupun tindak lanjut komunikasi.",
    to: "/contact-directory-and-social-networks?module=network-coordination",
    icon: GitBranch,
    badge: "Communication",
    accentGradient: "from-teal-500 to-emerald-600",
    accentBorder: "border-teal-500/30 hover:border-teal-500/60",
    badgeBg: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
    badgeText: "Communication",
    subMenus: [
      { id: "relationship-follow-up-automations", label: "Follow-Up Automations", to: "/contact-directory-and-social-networks?module=network-coordination&tab=relationship-follow-up-automations", componentCategory: "Automations" },
    ],
  },
];

const SOCIAL_CATEGORY_KEYS: readonly Exclude<SocialCategory, "all">[] = [
  "directory",
  "relationships",
  "communities",
];

export const SOCIAL_NETWORKS_APPS: SocialAppItem[] = remapAppCategories(
  consolidateSubMenuApps(RAW_SOCIAL_NETWORKS_APPS, SOCIAL_MERGE_RULES),
  SOCIAL_CATEGORY_REMAP,
  SOCIAL_CATEGORY_KEYS
);

export const SOCIAL_CATEGORY_TABS: {
  id: SocialCategory;
  label: string;
  count: number;
}[] = [
  { id: "all", label: "Semua", count: SOCIAL_NETWORKS_APPS.length },
  {
    id: "directory",
    label: "Directory",
    count: SOCIAL_NETWORKS_APPS.filter((a) => a.category === "directory").length,
  },
  {
    id: "relationships",
    label: "Relationships",
    count: SOCIAL_NETWORKS_APPS.filter((a) => a.category === "relationships").length,
  },
  {
    id: "communities",
    label: "Communities",
    count: SOCIAL_NETWORKS_APPS.filter((a) => a.category === "communities").length,
  },
];

export const SOCIAL_TOTAL_MODULES = SOCIAL_NETWORKS_APPS.length;
export const SOCIAL_TOOLS_COUNT = SOCIAL_NETWORKS_APPS.reduce(
  (sum, app) => sum + app.subMenus.filter((s) => s.componentCategory === "Tools").length,
  0
);
export const SOCIAL_FEATURES_COUNT = SOCIAL_NETWORKS_APPS.reduce(
  (sum, app) => sum + app.subMenus.filter((s) => s.componentCategory !== "Tools").length,
  0
);
export const SOCIAL_TOTAL_BADGE = `${SOCIAL_TOTAL_MODULES} Modul • ${SOCIAL_FEATURES_COUNT} Features • ${SOCIAL_TOOLS_COUNT} Tools`;
syncLauncherPageBadge("mode_networks", SOCIAL_TOTAL_BADGE);
export const SOCIAL_SUMMARY_DESC = SOCIAL_CATEGORY_TABS.filter((t) => t.id !== "all")
  .map((t) => `${t.label} (${t.count})`)
  .join(" · ");

export function ContactDirectoryNetworksPage({
  isEmbedded: _isEmbedded = false,
}: {
  isEmbedded?: boolean;
} = {}) {
  const navigate = useNavigate();
  const searchStr = useRouterState({ select: (s) => s.location.searchStr });

  const { activeModule, activeTabParam } = useMemo(() => {
    const params = new URLSearchParams(searchStr || "");
    return {
      activeModule: (params.get("module") || "").trim().toLowerCase(),
      activeTabParam: (params.get("tab") || "").trim().toLowerCase(),
    };
  }, [searchStr]);

  const goBackToNetworksHub = () => {
    navigate({ to: "/contact-directory-and-social-networks" } as any);
  };

  const [selectedCategory, setSelectedCategory] = useState<SocialCategory>(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        const cat = params.get("category") || params.get("pill");
        if (cat) return normalizeSocialCategory(cat);
      } catch {}
    }
    return "all";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const { isFavorite, toggleFavorite } = useFavorites();
  const pageId = useCurrentLauncherPage("mode_networks") || "mode_networks";
  const { getPageCountDelta, getCardsMovedIntoPage } = useCardPageMover();
  const { pinnedList } = usePinnedCards(pageId);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SOCIAL_NETWORKS_APPS.filter((app) => {
      const matchCategory =
        selectedCategory === "all" || app.category === selectedCategory;
      const matchSearch =
        q === "" ||
        app.name.toLowerCase().includes(q) ||
        app.shortDesc.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q) ||
        app.badge.toLowerCase().includes(q) ||
        app.subMenus.some((sub) =>
          sub.label.toLowerCase().includes(q)
        );
      return matchCategory && matchSearch;
    });
    return sortCardsWithPinned(list, (app) => app.to || app.name, pinnedList);
  }, [selectedCategory, searchQuery, pinnedList]);

  // Suite 1: Organization Directory & Professional Networks (5 tabs)
  if (
    activeModule === "organization-directory" ||
    activeModule === "mentorship-introductions" ||
    activeModule === "mentorship-and-advisory"
  ) {
    const validTabs: OrgNetworkDirectoryTab[] = [
      "organization-profiles",
      "organization-relationship-map",
      "career-network-map",
      "mentorship-program-planner",
      "advisory-board-register",
    ];
    const defaultByModule: Record<string, OrgNetworkDirectoryTab> = {
      "organization-directory": "organization-profiles",
      "mentorship-introductions": "career-network-map",
      "mentorship-and-advisory": "mentorship-program-planner",
    };
    const resolvedTab: OrgNetworkDirectoryTab = validTabs.includes(
      activeTabParam as OrgNetworkDirectoryTab
    )
      ? (activeTabParam as OrgNetworkDirectoryTab)
      : (defaultByModule[activeModule] ?? "organization-profiles");

    return (
      <OrgNetworkDirectoryApp
        activeTab={resolvedTab}
        onChangeTab={(nextTab) => {
          const nextMod =
            nextTab === "career-network-map"
              ? "mentorship-introductions"
              : nextTab === "mentorship-program-planner" ||
                  nextTab === "advisory-board-register"
                ? "mentorship-and-advisory"
                : "organization-directory";
          navigate({
            to: "",
            search: { module: nextMod, tab: nextTab } as any,
          } as any);
        }}
        onBackToHub={goBackToNetworksHub}
      />
    );
  }

  // Suite 2: Relationship Intelligence & Communication (6 tabs)
  if (
    activeModule === "personal-connections" ||
    activeModule === "relationship-insights" ||
    activeModule === "communication-channels" ||
    activeModule === "interaction-planning" ||
    activeModule === "network-coordination"
  ) {
    const validTabs: RelationshipIntelligenceTab[] = [
      "personal-relationship-planner",
      "important-dates-register",
      "relationship-health-analytics",
      "network-overview-dashboard",
      "communication-preference-profiles",
      "relationship-follow-up-automations",
    ];
    const defaultByModule: Record<string, RelationshipIntelligenceTab> = {
      "personal-connections": "personal-relationship-planner",
      "relationship-insights": "relationship-health-analytics",
      "communication-channels": "communication-preference-profiles",
      "interaction-planning": "relationship-follow-up-automations",
      "network-coordination": "relationship-follow-up-automations",
    };
    const resolvedTab: RelationshipIntelligenceTab = validTabs.includes(
      activeTabParam as RelationshipIntelligenceTab
    )
      ? (activeTabParam as RelationshipIntelligenceTab)
      : (defaultByModule[activeModule] ?? "personal-relationship-planner");

    return (
      <RelationshipIntelligenceApp
        activeTab={resolvedTab}
        onChangeTab={(nextTab) => {
          const nextMod =
            nextTab === "personal-relationship-planner" ||
            nextTab === "important-dates-register"
              ? "personal-connections"
              : nextTab === "relationship-health-analytics" ||
                  nextTab === "network-overview-dashboard"
                ? "relationship-insights"
                : nextTab === "communication-preference-profiles"
                  ? "communication-channels"
                  : "network-coordination";
          navigate({
            to: "",
            search: { module: nextMod, tab: nextTab } as any,
          } as any);
        }}
        onBackToHub={goBackToNetworksHub}
      />
    );
  }

  // Suite 3: Community Engagement & Affairs Hub (4 tabs)
  if (
    activeModule === "community-engagement" ||
    activeModule === "community-administration"
  ) {
    const validTabs: CommunityHubTab[] = [
      "community-activity-calendar",
      "community-participation-tracker",
      "group-membership-register",
      "community-guidelines",
    ];
    const defaultByModule: Record<string, CommunityHubTab> = {
      "community-engagement": "community-activity-calendar",
      "community-administration": "group-membership-register",
    };
    const resolvedTab: CommunityHubTab = validTabs.includes(
      activeTabParam as CommunityHubTab
    )
      ? (activeTabParam as CommunityHubTab)
      : (defaultByModule[activeModule] ?? "community-activity-calendar");

    return (
      <CommunityHubSuiteApp
        activeTab={resolvedTab}
        onChangeTab={(nextTab) => {
          const nextMod =
            nextTab === "group-membership-register" ||
            nextTab === "community-guidelines"
              ? "community-administration"
              : "community-engagement";
          navigate({
            to: "",
            search: { module: nextMod, tab: nextTab } as any,
          } as any);
        }}
        onBackToHub={goBackToNetworksHub}
      />
    );
  }

  // Suite 4: Partnerships, Social Events & Recognition (5 tabs)
  if (
    activeModule === "partnership-networks" ||
    activeModule === "social-events" ||
    activeModule === "recognition-and-appreciation"
  ) {
    const validTabs: PartnershipsEventsTab[] = [
      "partnership-pipeline",
      "partnership-directory",
      "social-event-planner",
      "event-invitations",
      "recognition-tracker",
    ];
    const defaultByModule: Record<string, PartnershipsEventsTab> = {
      "partnership-networks": "partnership-pipeline",
      "social-events": "social-event-planner",
      "recognition-and-appreciation": "recognition-tracker",
    };
    const resolvedTab: PartnershipsEventsTab = validTabs.includes(
      activeTabParam as PartnershipsEventsTab
    )
      ? (activeTabParam as PartnershipsEventsTab)
      : (defaultByModule[activeModule] ?? "partnership-pipeline");

    return (
      <PartnershipsEventsSuiteApp
        activeTab={resolvedTab}
        onChangeTab={(nextTab) => {
          const nextMod =
            nextTab === "partnership-pipeline" ||
            nextTab === "partnership-directory"
              ? "partnership-networks"
              : nextTab === "recognition-tracker"
                ? "recognition-and-appreciation"
                : "social-events";
          navigate({
            to: "",
            search: { module: nextMod, tab: nextTab } as any,
          } as any);
        }}
        onBackToHub={goBackToNetworksHub}
      />
    );
  }

  return (
    <LauncherPageProvider pageId={pageId}>
    <div className="w-full flex-1 flex flex-col font-sans pb-16">
      <ShellHeader>
        <HeaderNavPills
          items={adjustCategoryTabsCount(SOCIAL_CATEGORY_TABS, getPageCountDelta(pageId))}
          activeId={selectedCategory}
          onSelect={(id) => setSelectedCategory(id as SocialCategory)}
        />
      </ShellHeader>

      <div className="w-full mx-auto pt-3 sm:pt-4 space-y-3 sm:space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground/90 tracking-tight flex items-center justify-center gap-2.5">
            <span>Contact Directory <span className="font-normal">and</span> Social Networks</span>
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5 sm:gap-5">
          {filteredApps.map((app) => (
            <MBACard
              key={app.id}
              title={app.name}
              to={app.to}
              icon={app.icon}
              badge={app.badgeText}
              shortDesc={app.shortDesc}
              accentGradient={app.accentGradient}
              categoryGroups={buildModuleCategoryGroups(app.subMenus, app.to)}
              features={app.subMenus.map((sub) => ({
                title: sub.label,
                to: sub.to ?? app.to,
                inverted: sub.inverted,
              }))}
              isFav={isFavorite(app.to)}
              toggleFavorite={toggleFavorite}
            />
          ))}
          {selectedCategory === "all" && (
            <MovedCardsGridItems pageId={pageId} searchQuery={searchQuery} />
          )}
        </div>

        {filteredApps.length === 0 &&
          (selectedCategory !== "all" || getCardsMovedIntoPage(pageId).length === 0) && (
          <div className="text-center py-16 rounded-3xl border border-dashed border-border p-8 bg-card/40">
            <Search className="size-8 text-muted-foreground mx-auto mb-3 opacity-60" />
            <h3 className="text-base font-semibold text-foreground">
              Tidak ada modul relasi ditemukan
            </h3>
            <button
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="mt-4 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold transition-colors"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>
    </div>
    </LauncherPageProvider>
  );
}
