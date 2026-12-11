import React, { useState, useMemo, useEffect } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import {
  STANDALONE_MBA_APPS,
  ToolsFlipCard,
  getToolsGradient,
} from "@/features/launcher/Tools100Section";
import { MBACard } from "@/components/common/MBACard";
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
  consolidateBizOpsApps,
  remapAppCategories,
  BIZ_OPS_MERGE_RULES,
  BIZ_CATEGORY_REMAP,
} from "@/core/moduleConsolidation";
import {
  Truck,
  Package,
  Briefcase,
  MessagesSquare,
  Clock,
  Receipt,
  LineChart,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Store,
  FileCheck,
  Award,
  UserCheck,
  Grid2X2,
  CalendarDays,
  Layers,
  Building,
  Building2,
} from "lucide-react";

export type BizOpsCategory =
  | "all"
  | "strategy"
  | "operations"
  | "commercial"
  | "finance"
  | "people"
  | "governance";

const LEGACY_BIZ_OPS_CATEGORY_MAP: Record<string, BizOpsCategory> = {
  supply: "operations",
  customers: "commercial",
  "back-office": "operations",
  administration: "operations",
  resources: "finance",
  analytics: "finance",
  innovation: "strategy",
  organization: "people",
};

export function normalizeBizOpsCategory(raw?: string | null): BizOpsCategory {
  if (!raw) return "all";
  const key = raw.trim().toLowerCase();
  if (
    key === "all" ||
    key === "strategy" ||
    key === "operations" ||
    key === "commercial" ||
    key === "finance" ||
    key === "people" ||
    key === "governance"
  ) {
    return key;
  }
  return LEGACY_BIZ_OPS_CATEGORY_MAP[key] ?? "all";
}

export interface BizOpsSubMenu {
  id: string;
  label: string;
  to: string;
  inverted?: boolean;
}

export type ModuleComponentCategory =
  | "Features"
  | "Tools"
  | "Dashboards"
  | "Workflows"
  | "Automations"
  | "Templates"
  | "Analytics"
  | "Records"
  | "Settings"
  | "Guides";

export interface BizOpsComponentGroup {
  category: ModuleComponentCategory;
  items: BizOpsSubMenu[];
}

export interface BizOpsAppItem {
  id: string;
  name: string;
  category: Exclude<BizOpsCategory, "all">;
  categoryLabel: string;
  shortDesc: string;
  to: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  badge: string;
  accentGradient: string;
  accentBorder: string;
  badgeBg: string;
  badgeText: string;
  features: BizOpsSubMenu[];
  tools: BizOpsSubMenu[];
  componentGroups: BizOpsComponentGroup[];
  subMenus: BizOpsSubMenu[];
}

type RawBizOpsAppItem = Omit<BizOpsAppItem, "category"> & { category: string };

const RAW_BIZ_OPS_APPS: RawBizOpsAppItem[] = [
  // ============================================================================
  // 1. Operations (5 Apps)
  // ============================================================================
  {
    id: "vendor-management",
    name: "Vendor Management",
    category: "operations",
    categoryLabel: "Operations",
    shortDesc:
      "Direktori menyeluruh vendor dan mitra bisnis eksternal serta evaluasi SLA kinerja kontrak kerja sama.",
    to: "/resource-manager",
    icon: Building2,
    badge: "Operations",
    accentGradient: "from-amber-500 to-orange-600",
    accentBorder: "border-amber-500/30 hover:border-amber-500/60",
    badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
    badgeText: "Operations",
    features: [
      { id: "vendor-directory", label: "Vendor Directory", to: "", inverted: true },
      { id: "sla-evaluation", label: "SLA Evaluation", to: "/resource-manager" },
    ],
    tools: [],
    componentGroups: [
      {
        category: "Analytics",
        items: [
          { id: "sla-evaluation", label: "SLA Evaluation", to: "/resource-manager" },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "vendor-directory", label: "Vendor Directory", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "vendor-directory", label: "Vendor Directory", to: "", inverted: true },
      { id: "sla-evaluation", label: "SLA Evaluation", to: "/resource-manager" },
    ],
  },
  {
    id: "vendors-and-procurement",
    name: "Procurement Management",
    category: "operations",
    categoryLabel: "Operations",
    shortDesc:
      "Katalog penawaran produk terstruktur, persetujuan pengadaan purchase orders (PO), dan alur approval permintaan belanja.",
    to: "/katalog-produk",
    icon: Truck,
    badge: "Operations",
    accentGradient: "from-amber-500 to-orange-600",
    accentBorder: "border-amber-500/30 hover:border-amber-500/60",
    badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
    badgeText: "Operations",
    features: [
      { id: "product-catalog", label: "Product Catalog", to: "/katalog-produk" },
    ],
    tools: [
      { id: "procurement", label: "Purchase Orders", to: "", inverted: true },
      { id: "approval-requests", label: "Approval Requests", to: "/approval-manager" },
    ],
    componentGroups: [
      {
        category: "Workflows",
        items: [
          { id: "procurement", label: "Purchase Orders", to: "", inverted: true },
          { id: "approval-requests", label: "Approval Requests", to: "/approval-manager" },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "product-catalog", label: "Product Catalog", to: "/katalog-produk" },
        ],
      },
    ],
    subMenus: [
      { id: "product-catalog", label: "Product Catalog", to: "/katalog-produk" },
      { id: "procurement", label: "Purchase Orders", to: "", inverted: true },
      { id: "approval-requests", label: "Approval Requests", to: "/approval-manager" },
    ],
  },
  {
    id: "products-and-stock",
    name: "Inventory Management",
    category: "operations",
    categoryLabel: "Operations",
    shortDesc:
      "Pengendalian inventaris stok pergudangan, pelacakan lot batch, dan pemantauan rantai dingin (cold chain).",
    to: "",
    icon: Package,
    badge: "Operations",
    accentGradient: "from-cyan-500 to-blue-600",
    accentBorder: "border-cyan-500/30 hover:border-cyan-500/60",
    badgeBg: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
    badgeText: "Operations",
    features: [
      { id: "inventory", label: "Inventory Records", to: "", inverted: true },
    ],
    tools: [
      { id: "batch-track", label: "Batch Track", to: "", inverted: true },
      { id: "cold-chain", label: "Cold Chain", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Dashboards",
        items: [
          { id: "cold-chain", label: "Cold Chain", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "inventory", label: "Inventory Records", to: "", inverted: true },
          { id: "batch-track", label: "Batch Track", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "inventory", label: "Inventory Records", to: "", inverted: true },
      { id: "batch-track", label: "Batch Track", to: "", inverted: true },
      { id: "cold-chain", label: "Cold Chain", to: "", inverted: true },
    ],
  },
  {
    id: "quality-control",
    name: "Quality Control",
    category: "operations",
    categoryLabel: "Operations",
    shortDesc:
      "Pemeriksaan standar mutu operasional harian dan pengelolaan meja tiket penyelesaian masalah.",
    to: "/lainnya?app=ticket-desk",
    icon: ShieldCheck,
    badge: "Operations",
    accentGradient: "from-orange-500 to-red-600",
    accentBorder: "border-orange-500/30 hover:border-orange-500/60",
    badgeBg: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
    badgeText: "Operations",
    features: [],
    tools: [
      { id: "quality-check", label: "Quality Check", to: "", inverted: true },
      { id: "ticket-desk", label: "Ticket Desk", to: "/lainnya?app=ticket-desk" },
    ],
    componentGroups: [
      {
        category: "Tools",
        items: [
          { id: "quality-check", label: "Quality Check", to: "", inverted: true },
        ],
      },
      {
        category: "Workflows",
        items: [
          { id: "ticket-desk", label: "Ticket Desk", to: "/lainnya?app=ticket-desk" },
        ],
      },
    ],
    subMenus: [
      { id: "quality-check", label: "Quality Check", to: "", inverted: true },
      { id: "ticket-desk", label: "Ticket Desk", to: "/lainnya?app=ticket-desk" },
    ],
  },
  {
    id: "workplace-safety",
    name: "Workplace Safety",
    category: "operations",
    categoryLabel: "Operations",
    shortDesc:
      "Pemantauan keselamatan dan kesehatan kerja tim operasional serta pencatatan log insiden lapangan.",
    to: "/lainnya?app=incident-log",
    icon: ShieldAlert,
    badge: "Operations",
    accentGradient: "from-red-500 to-rose-600",
    accentBorder: "border-red-500/30 hover:border-red-500/60",
    badgeBg: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
    badgeText: "Operations",
    features: [
      { id: "keselamatan-kerja", label: "Safety Compliance", to: "", inverted: true },
      { id: "incident-log", label: "Incident Log", to: "/lainnya?app=incident-log" },
    ],
    tools: [],
    componentGroups: [
      {
        category: "Features",
        items: [
          { id: "keselamatan-kerja", label: "Safety Compliance", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "incident-log", label: "Incident Log", to: "/lainnya?app=incident-log" },
        ],
      },
    ],
    subMenus: [
      { id: "keselamatan-kerja", label: "Safety Compliance", to: "", inverted: true },
      { id: "incident-log", label: "Incident Log", to: "/lainnya?app=incident-log" },
    ],
  },

  // ============================================================================
  // 3. Commercial (2 Apps)
  // ============================================================================
  {
    id: "client-records",
    name: "Client Management",
    category: "commercial",
    categoryLabel: "Commercial",
    shortDesc:
      "Direktori profil klien korporasi, relasi klien dan mitra usaha (partner), serta pengelolaan kontak relasi (CRM).",
    to: "/klien",
    icon: Briefcase,
    badge: "Commercial",
    accentGradient: "from-blue-500 to-indigo-600",
    accentBorder: "border-blue-500/30 hover:border-blue-500/60",
    badgeBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
    badgeText: "Commercial",
    features: [
      { id: "clients-directory", label: "Client Directory", to: "/klien" },
      { id: "klien-dan-partner", label: "Partner Accounts", to: "", inverted: true },
    ],
    tools: [
      { id: "contacts-crm", label: "Contact Directory", to: "/contacts" },
    ],
    componentGroups: [
      {
        category: "Records",
        items: [
          { id: "clients-directory", label: "Client Directory", to: "/klien" },
          { id: "klien-dan-partner", label: "Partner Accounts", to: "", inverted: true },
          { id: "contacts-crm", label: "Contact Directory", to: "/contacts" },
        ],
      },
    ],
    subMenus: [
      { id: "clients-directory", label: "Client Directory", to: "/klien" },
      { id: "klien-dan-partner", label: "Partner Accounts", to: "", inverted: true },
      { id: "contacts-crm", label: "Contact Directory", to: "/contacts" },
    ],
  },
  {
    id: "client-communications",
    name: "Client Communications",
    category: "commercial",
    categoryLabel: "Commercial",
    shortDesc:
      "Portal kolaborasi klien, saluran pesan terintegrasi, riwayat log interaksi, dan pengumpulan umpan balik kepuasan.",
    to: "/portal",
    icon: MessagesSquare,
    badge: "Commercial",
    accentGradient: "from-violet-500 to-purple-600",
    accentBorder: "border-violet-500/30 hover:border-violet-500/60",
    badgeBg: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30",
    badgeText: "Commercial",
    features: [
      { id: "collab-portal", label: "Client Portal", to: "/portal" },
      { id: "client-messages", label: "Client Messaging", to: "/portal/pesan" },
    ],
    tools: [
      { id: "interaction-manager", label: "Interaction Log", to: "/interaction-manager" },
      { id: "feedback-loop", label: "Client Feedback", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Features",
        items: [
          { id: "collab-portal", label: "Client Portal", to: "/portal" },
          { id: "client-messages", label: "Client Messaging", to: "/portal/pesan" },
        ],
      },
      {
        category: "Analytics",
        items: [
          { id: "feedback-loop", label: "Client Feedback", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "interaction-manager", label: "Interaction Log", to: "/interaction-manager" },
        ],
      },
    ],
    subMenus: [
      { id: "collab-portal", label: "Client Portal", to: "/portal" },
      { id: "client-messages", label: "Client Messaging", to: "/portal/pesan" },
      { id: "interaction-manager", label: "Interaction Log", to: "/interaction-manager" },
      { id: "feedback-loop", label: "Client Feedback", to: "", inverted: true },
    ],
  },
  {
    id: "service-scheduling",
    name: "Service Scheduling",
    category: "commercial",
    categoryLabel: "Commercial",
    shortDesc:
      "Pengaturan antrean layanan pelanggan, reservasi jadwal konsultasi, serta pencatatan buku tamu kunjungan.",
    to: "",
    icon: CalendarDays,
    badge: "Commercial",
    accentGradient: "from-sky-500 to-indigo-600",
    accentBorder: "border-sky-500/30 hover:border-sky-500/60",
    badgeBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
    badgeText: "Commercial",
    features: [
      { id: "visitor-log", label: "Visitor Records", to: "", inverted: true },
    ],
    tools: [
      { id: "queue-line", label: "Queue Management", to: "", inverted: true },
      { id: "book-slot", label: "Appointment Booking", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Workflows",
        items: [
          { id: "queue-line", label: "Queue Management", to: "", inverted: true },
          { id: "book-slot", label: "Appointment Booking", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "visitor-log", label: "Visitor Records", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "queue-line", label: "Queue Management", to: "", inverted: true },
      { id: "book-slot", label: "Appointment Booking", to: "", inverted: true },
      { id: "visitor-log", label: "Visitor Records", to: "", inverted: true },
    ],
  },
  {
    id: "commercial-services",
    name: "Commercial Services",
    category: "commercial",
    categoryLabel: "Commercial",
    shortDesc:
      "Administrasi pesanan klien, daftar tarif layanan baku, program poin loyalitas, dan pengelolaan keanggotaan.",
    to: "",
    icon: Store,
    badge: "Commercial",
    accentGradient: "from-emerald-500 to-teal-600",
    accentBorder: "border-emerald-500/30 hover:border-emerald-500/60",
    badgeBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    badgeText: "Commercial",
    features: [
      { id: "loyalty-point", label: "Loyalty Program", to: "", inverted: true },
      { id: "membership-card", label: "Membership Cards", to: "", inverted: true },
      { id: "client-orders", label: "Client Orders", to: "", inverted: true },
    ],
    tools: [
      { id: "service-rates", label: "Service Rates", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Features",
        items: [
          { id: "loyalty-point", label: "Loyalty Program", to: "", inverted: true },
        ],
      },
      {
        category: "Templates",
        items: [
          { id: "service-rates", label: "Service Rates", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "client-orders", label: "Client Orders", to: "", inverted: true },
          { id: "membership-card", label: "Membership Cards", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "client-orders", label: "Client Orders", to: "", inverted: true },
      { id: "service-rates", label: "Service Rates", to: "", inverted: true },
      { id: "loyalty-point", label: "Loyalty Program", to: "", inverted: true },
      { id: "membership-card", label: "Membership Cards", to: "", inverted: true },
    ],
  },

  // ============================================================================
  // 4. Resources (3 Apps)
  // ============================================================================
  {
    id: "expense-control",
    name: "Expense Control",
    category: "resources",
    categoryLabel: "Resources",
    shortDesc:
      "Pelacakan pos pengeluaran operasional usaha, pengelolaan PPN dan pajak usaha, serta pemantauan langganan layanan berkala.",
    to: "/expense-tracker",
    icon: Receipt,
    badge: "Resources",
    accentGradient: "from-rose-500 to-pink-600",
    accentBorder: "border-rose-500/30 hover:border-rose-500/60",
    badgeBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
    badgeText: "Resources",
    features: [],
    tools: [
      { id: "expense-tracker", label: "Expense Tracker", to: "/expense-tracker" },
      { id: "subscription-manager", label: "Subscription Manager", to: "/subscription-manager" },
      { id: "vat-and-other-taxes", label: "VAT and Other Taxes", to: "/pajak?app=ppn" },
    ],
    componentGroups: [
      {
        category: "Tools",
        items: [
          { id: "expense-tracker", label: "Expense Tracker", to: "/expense-tracker" },
          { id: "vat-and-other-taxes", label: "VAT and Other Taxes", to: "/pajak?app=ppn" },
        ],
      },
      {
        category: "Automations",
        items: [
          { id: "subscription-manager", label: "Subscription Manager", to: "/subscription-manager" },
        ],
      },
    ],
    subMenus: [
      { id: "expense-tracker", label: "Expense Tracker", to: "/expense-tracker" },
      { id: "vat-and-other-taxes", label: "VAT and Other Taxes", to: "/pajak?app=ppn" },
      { id: "subscription-manager", label: "Subscription Manager", to: "/subscription-manager" },
    ],
  },
  {
    id: "asset-management",
    name: "Asset Management",
    category: "resources",
    categoryLabel: "Resources",
    shortDesc:
      "Inventarisasi aset fasilitas kantor, peralatan kerja, serta alokasi kapasitas sumber daya operasional.",
    to: "/asset-manager",
    icon: Layers,
    badge: "Resources",
    accentGradient: "from-amber-500 to-rose-600",
    accentBorder: "border-amber-500/30 hover:border-amber-500/60",
    badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
    badgeText: "Resources",
    features: [
      { id: "asset-manager", label: "Asset Manager", to: "/asset-manager" },
      { id: "resource-manager", label: "Resource Manager", to: "/resource-manager" },
    ],
    tools: [],
    componentGroups: [
      {
        category: "Features",
        items: [
          { id: "resource-manager", label: "Resource Manager", to: "/resource-manager" },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "asset-manager", label: "Asset Manager", to: "/asset-manager" },
        ],
      },
    ],
    subMenus: [
      { id: "asset-manager", label: "Asset Manager", to: "/asset-manager" },
      { id: "resource-manager", label: "Resource Manager", to: "/resource-manager" },
    ],
  },
  {
    id: "business-valuation-mappi",
    name: "Business Valuation",
    category: "resources",
    categoryLabel: "Resources",
    shortDesc:
      "Instrumen valuasi perusahaan terstandar MAPPI: Discounted Cash Flow (DCF), Multiples (PBV, PER, EV/EBITDA), dan Asset-Based Approach.",
    to: "/valuasi",
    icon: Building,
    badge: "Resources",
    accentGradient: "from-emerald-500 to-teal-600",
    accentBorder: "border-emerald-500/30 hover:border-emerald-500/60",
    badgeBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    badgeText: "Resources",
    features: [],
    tools: [
      { id: "valuasi-dcf", label: "Valuation Calculator", to: "/valuasi" },
      { id: "valuasi-multiples", label: "Market Multiples", to: "", inverted: true },
      { id: "valuasi-asset", label: "Asset-Based Valuation", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Tools",
        items: [
          { id: "valuasi-dcf", label: "Valuation Calculator", to: "/valuasi" },
          { id: "valuasi-asset", label: "Asset-Based Valuation", to: "", inverted: true },
        ],
      },
      {
        category: "Analytics",
        items: [
          { id: "valuasi-multiples", label: "Market Multiples", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "valuasi-dcf", label: "Valuation Calculator", to: "/valuasi" },
      { id: "valuasi-multiples", label: "Market Multiples", to: "", inverted: true },
      { id: "valuasi-asset", label: "Asset-Based Valuation", to: "", inverted: true },
    ],
  },
  // ============================================================================
  // 5. Administration (1 App)
  // ============================================================================
  {
    id: "documents-and-correspondence",
    name: "Document Management",
    category: "administration",
    categoryLabel: "Administration",
    shortDesc:
      "Buku agenda surat-menyurat korporat, pustaka template dokumen kerja, manajemen format baku, formulir administrasi digital, serta panduan SOP Guidelines.",
    to: "/template-manager",
    icon: FileCheck,
    badge: "Administration",
    accentGradient: "from-sky-500 to-teal-600",
    accentBorder: "border-sky-500/30 hover:border-sky-500/60",
    badgeBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
    badgeText: "Administration",
    features: [
      { id: "letter-log", label: "Correspondence Log", to: "", inverted: true },
      { id: "template-dokumen-kerja", label: "Document Templates", to: "", inverted: true },
      { id: "sop", label: "SOP Guidelines", to: "", inverted: true },
    ],
    tools: [
      { id: "template-manager", label: "Template Manager", to: "/template-manager" },
      { id: "forms", label: "Form Builder", to: "/forms" },
    ],
    componentGroups: [
      {
        category: "Tools",
        items: [
          { id: "forms", label: "Form Builder", to: "/forms" },
        ],
      },
      {
        category: "Templates",
        items: [
          { id: "template-dokumen-kerja", label: "Document Templates", to: "", inverted: true },
          { id: "template-manager", label: "Template Manager", to: "/template-manager" },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "letter-log", label: "Correspondence Log", to: "", inverted: true },
        ],
      },
      {
        category: "Guides",
        items: [
          { id: "sop", label: "SOP Guidelines", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "letter-log", label: "Correspondence Log", to: "", inverted: true },
      { id: "template-dokumen-kerja", label: "Document Templates", to: "", inverted: true },
      { id: "template-manager", label: "Template Manager", to: "/template-manager" },
      { id: "forms", label: "Form Builder", to: "/forms" },
      { id: "sop", label: "SOP Guidelines", to: "", inverted: true },
    ],
  },

  // ============================================================================
  // 4. Strategy (2 Apps)
  // ============================================================================
  {
    id: "goals-and-performance",
    name: "Performance Management",
    category: "strategy",
    categoryLabel: "Strategy",
    shortDesc:
      "Penyelarasan sasaran strategis perusahaan (OKR/KPI), evaluasi retrospektif tim, statistik kinerja operasional, pencarian arsip terpadu, direktori matriks hak akses pengguna, dan penyusunan laporan kustom.",
    to: "/goal-manager",
    icon: Award,
    badge: "Strategy",
    accentGradient: "from-yellow-500 to-amber-600",
    accentBorder: "border-yellow-500/30 hover:border-yellow-500/60",
    badgeBg: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
    badgeText: "Strategy",
    features: [
      { id: "goal-manager", label: "Goal Manager", to: "/goal-manager" },
      { id: "access-directory", label: "Access Directory", to: "", inverted: true },
      { id: "custom-reports", label: "Custom Reports", to: "", inverted: true },
    ],
    tools: [
      { id: "review-retrospective", label: "Retrospective Review", to: "/lainnya?app=retro" },
      { id: "statistics", label: "Statistics", to: "/statistics" },
      { id: "search-manager", label: "Search Manager", to: "/search-manager" },
    ],
    componentGroups: [
      {
        category: "Features",
        items: [
          { id: "goal-manager", label: "Goal Manager", to: "/goal-manager" },
        ],
      },
      {
        category: "Tools",
        items: [
          { id: "search-manager", label: "Search Manager", to: "/search-manager" },
        ],
      },
      {
        category: "Dashboards",
        items: [
          { id: "statistics", label: "Statistics", to: "/statistics" },
        ],
      },
      {
        category: "Workflows",
        items: [
          { id: "review-retrospective", label: "Retrospective Review", to: "/lainnya?app=retro" },
        ],
      },
      {
        category: "Analytics",
        items: [
          { id: "custom-reports", label: "Custom Reports", to: "", inverted: true },
        ],
      },
      {
        category: "Settings",
        items: [
          { id: "access-directory", label: "Access Directory", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "goal-manager", label: "Goal Manager", to: "/goal-manager" },
      { id: "review-retrospective", label: "Retrospective Review", to: "/lainnya?app=retro" },
      { id: "statistics", label: "Statistics", to: "/statistics" },
      { id: "search-manager", label: "Search Manager", to: "/search-manager" },
      { id: "access-directory", label: "Access Directory", to: "", inverted: true },
      { id: "custom-reports", label: "Custom Reports", to: "", inverted: true },
    ],
  },

  // ============================================================================
  // 6. People (1 App)
  // ============================================================================
  {
    id: "people-and-attendance",
    name: "Workforce Management",
    category: "people",
    categoryLabel: "People",
    shortDesc:
      "Pencatatan kehadiran jam kerja tim, serah terima tugas pergantian shift, pelacakan pelatihan SDM, dan pemantauan kapasitas beban kerja.",
    to: "",
    icon: UserCheck,
    badge: "People",
    accentGradient: "from-teal-500 to-cyan-600",
    accentBorder: "border-teal-500/30 hover:border-teal-500/60",
    badgeBg: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
    badgeText: "People",
    features: [
      { id: "handover-notes", label: "Handover Notes", to: "", inverted: true },
      { id: "training-track", label: "Training Track", to: "", inverted: true },
    ],
    tools: [
      { id: "time-clock", label: "Time Clock", to: "", inverted: true },
      { id: "workload-capacity", label: "Workload Planning", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Workflows",
        items: [
          { id: "workload-capacity", label: "Workload Planning", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "time-clock", label: "Time Clock", to: "", inverted: true },
          { id: "handover-notes", label: "Handover Notes", to: "", inverted: true },
          { id: "training-track", label: "Training Track", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "time-clock", label: "Time Clock", to: "", inverted: true },
      { id: "handover-notes", label: "Handover Notes", to: "", inverted: true },
      { id: "training-track", label: "Training Track", to: "", inverted: true },
      { id: "workload-capacity", label: "Workload Planning", to: "", inverted: true },
    ],
  },
  // ============================================================================
  // 7. Governance (1 App)
  // ============================================================================
  {
    id: "compliance-and-governance-records",
    name: "Corporate Governance",
    category: "governance",
    categoryLabel: "Governance",
    shortDesc:
      "Pemantauan kepatuhan regulasi hukum, compliance check, jejak audit trail, administrasi struktur saham pemegang saham (cap table matrix), serta pencatatan hak cipta dan lisensi IP.",
    to: "",
    icon: Shield,
    badge: "Governance",
    accentGradient: "from-fuchsia-500 to-purple-600",
    accentBorder: "border-fuchsia-500/30 hover:border-fuchsia-500/60",
    badgeBg: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/30",
    badgeText: "Governance",
    features: [
      { id: "cap-table", label: "Shareholder Structure", to: "", inverted: true },
      { id: "ip-licenses", label: "IP License Registry", to: "", inverted: true },
      { id: "audit-trail", label: "Audit Trail", to: "", inverted: true },
      { id: "cap-table-matrix", label: "Cap Table Matrix", to: "", inverted: true },
      { id: "shareholders", label: "Shareholder Registry", to: "", inverted: true },
    ],
    tools: [
      { id: "kepatuhan-regulasi", label: "Regulatory Compliance", to: "", inverted: true },
      { id: "compliance-check", label: "Compliance Check", to: "", inverted: true },
    ],
    componentGroups: [
      {
        category: "Tools",
        items: [
          { id: "cap-table-matrix", label: "Cap Table Matrix", to: "", inverted: true },
        ],
      },
      {
        category: "Analytics",
        items: [
          { id: "compliance-check", label: "Compliance Check", to: "", inverted: true },
        ],
      },
      {
        category: "Records",
        items: [
          { id: "cap-table", label: "Shareholder Structure", to: "", inverted: true },
          { id: "ip-licenses", label: "IP License Registry", to: "", inverted: true },
          { id: "audit-trail", label: "Audit Trail", to: "", inverted: true },
          { id: "shareholders", label: "Shareholder Registry", to: "", inverted: true },
        ],
      },
      {
        category: "Settings",
        items: [
          { id: "kepatuhan-regulasi", label: "Regulatory Compliance", to: "", inverted: true },
        ],
      },
    ],
    subMenus: [
      { id: "kepatuhan-regulasi", label: "Regulatory Compliance", to: "", inverted: true },
      { id: "compliance-check", label: "Compliance Check", to: "", inverted: true },
      { id: "audit-trail", label: "Audit Trail", to: "", inverted: true },
      { id: "cap-table", label: "Shareholder Structure", to: "", inverted: true },
      { id: "cap-table-matrix", label: "Cap Table Matrix", to: "", inverted: true },
      { id: "shareholders", label: "Shareholder Registry", to: "", inverted: true },
      { id: "ip-licenses", label: "IP License Registry", to: "", inverted: true },
    ],
  },
];

const BIZ_CATEGORY_KEYS: readonly Exclude<BizOpsCategory, "all">[] = [
  "strategy",
  "operations",
  "commercial",
  "finance",
  "people",
  "governance",
];

export const BIZ_OPS_APPS: BizOpsAppItem[] = remapAppCategories(
  consolidateBizOpsApps(RAW_BIZ_OPS_APPS, BIZ_OPS_MERGE_RULES),
  BIZ_CATEGORY_REMAP,
  BIZ_CATEGORY_KEYS
);

const MBA_PILLARS_BY_CATEGORY: Record<
  Exclude<BizOpsCategory, "all">,
  readonly string[]
> = {
  strategy: ["Strategy", "Innovation"],
  operations: ["Operations"],
  commercial: ["Commercial"],
  finance: ["Finance", "Analytics"],
  people: ["Organization"],
  governance: ["Governance"],
};

const countCategoryModules = (cat: Exclude<BizOpsCategory, "all">): number => {
  const opsCount = BIZ_OPS_APPS.filter((a) => a.category === cat).length;
  const pillars = MBA_PILLARS_BY_CATEGORY[cat];
  const mbaCount = STANDALONE_MBA_APPS.filter((a) =>
    pillars.includes(a.pillar)
  ).length;
  return opsCount + mbaCount;
};

export const BIZ_OPS_CATEGORY_TABS: {
  id: BizOpsCategory;
  label: string;
  title?: string;
  count: number;
}[] = [
  {
    id: "all",
    label: "Semua",
    count: BIZ_OPS_APPS.length + STANDALONE_MBA_APPS.length,
  },
  {
    id: "strategy",
    label: "Strategy",
    title: "Strategy",
    count: countCategoryModules("strategy"),
  },
  {
    id: "operations",
    label: "Operations",
    title: "Operations",
    count: countCategoryModules("operations"),
  },
  {
    id: "commercial",
    label: "Commercial",
    title: "Commercial",
    count: countCategoryModules("commercial"),
  },
  {
    id: "finance",
    label: "Finance",
    title: "Finance",
    count: countCategoryModules("finance"),
  },
  {
    id: "people",
    label: "People",
    title: "People",
    count: countCategoryModules("people"),
  },
  {
    id: "governance",
    label: "Governance",
    title: "Governance",
    count: countCategoryModules("governance"),
  },
];

const getMbaCategoryLabel = (pillar: string): string => {
  const matched = BIZ_OPS_CATEGORY_TABS.find(
    (tab) =>
      tab.id !== "all" && MBA_PILLARS_BY_CATEGORY[tab.id].includes(pillar)
  );
  return matched?.label || pillar;
};

export const BIZ_OPS_TOTAL_MODULES =
  BIZ_OPS_APPS.length + STANDALONE_MBA_APPS.length;
const BIZ_OPS_TOTAL_ITEMS = BIZ_OPS_APPS.reduce(
  (acc, app) => acc + app.subMenus.length,
  0
);
const MBA_TOTAL_TOOLS = STANDALONE_MBA_APPS.reduce(
  (acc, app) => acc + app.features.length,
  0
);
export const BIZ_OPS_TOTAL_BADGE = `${BIZ_OPS_TOTAL_MODULES} Modul • ${BIZ_OPS_TOTAL_ITEMS} Features • ${MBA_TOTAL_TOOLS} Tools`;
syncLauncherPageBadge("mode_business", BIZ_OPS_TOTAL_BADGE);
export const BIZ_OPS_SUMMARY_DESC = BIZ_OPS_CATEGORY_TABS.filter((t) => t.id !== "all")
  .map((t) => `${t.label} (${t.count})`)
  .join(" · ");

export const CATEGORY_SUBTITLES: Record<BizOpsCategory, string> = {
  all: "Ruang kendali terpadu yang menyatukan modul administrasi bisnis bersama 8 Pilar Strategis dan 100 MBA Tools dalam satu halaman kerja.",
  strategy:
    "Penyelarasan sasaran kinerja (OKR/KPI), evaluasi retrospektif, serta kerangka kerja strategis yang dipadukan dengan instrumen MBA pilar Strategy dan Innovation.",
  operations:
    "Pengelolaan pengadaan vendor, inventaris stok pergudangan, kendali mutu, keselamatan kerja, dan administrasi dokumen terpadu bersama instrumen MBA pilar Operations.",
  commercial:
    "Manajemen profil klien, portal komunikasi, serta alur layanan dan loyalitas pelanggan yang diselaraskan dengan instrumen MBA pilar Commercial.",
  finance:
    "Pengendalian biaya usaha, aset fasilitas, valuasi perusahaan, analisis keuangan, dan pemodelan kuantitatif yang terpadu dengan instrumen MBA pilar Finance dan Analytics.",
  people:
    "Pengaturan kehadiran, serah terima shift, pelatihan, dan kapasitas beban kerja SDM yang menyatu dengan instrumen MBA pilar Organization.",
  governance:
    "Pencatatan kepatuhan regulasi, struktur ekuitas pemegang saham, dan lisensi hak cipta yang selaras dengan instrumen MBA pilar Governance.",
};

export function BusinessOperationsCustomersPage({
  isEmbedded = false,
}: {
  isEmbedded?: boolean;
} = {}) {
  const [selectedCategory, setSelectedCategory] = useState<BizOpsCategory>(
    () => {
      if (typeof window !== "undefined") {
        try {
          const params = new URLSearchParams(window.location.search);
          const cat = params.get("category") || params.get("pill");
          if (cat) return normalizeBizOpsCategory(cat);
        } catch {}
      }
      return "all";
    }
  );
  const [searchQuery, setSearchQuery] = useState("");
  const { isFavorite, toggleFavorite } = useFavorites();
  const pageId = useCurrentLauncherPage("mode_business") || "mode_business";
  const { getPageCountDelta, getCardsMovedIntoPage } = useCardPageMover();
  const { pinnedList } = usePinnedCards(pageId);

  const activeCategory = normalizeBizOpsCategory(selectedCategory);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BIZ_OPS_APPS.filter((app) => {
      const matchCategory =
        activeCategory === "all" || app.category === activeCategory;

      const matchSearch =
        q === "" ||
        app.name.toLowerCase().includes(q) ||
        app.shortDesc.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q) ||
        app.subMenus.some((sub) => sub.label.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [activeCategory, searchQuery]);

  const filteredMbaApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STANDALONE_MBA_APPS.filter((app) => {
      const matchCategory =
        activeCategory === "all" ||
        MBA_PILLARS_BY_CATEGORY[activeCategory].includes(app.pillar);

      const matchSearch =
        q === "" ||
        app.title.toLowerCase().includes(q) ||
        app.subtitle.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q) ||
        app.pillar.toLowerCase().includes(q) ||
        app.features.some(
          (feat) =>
            feat.title.toLowerCase().includes(q) ||
            (feat.desc && feat.desc.toLowerCase().includes(q))
        );

      return matchCategory && matchSearch;
    });
  }, [activeCategory, searchQuery]);

  const displayCards = useMemo(() => {
    const bizOpsCards = filteredApps.map((app) => ({
      id: app.to || app.name,
      key: app.id,
      element: (
        <MBACard
          key={app.id}
          title={app.name}
          to={app.to}
          icon={app.icon}
          badge={app.badgeText}
          shortDesc={app.shortDesc}
          accentGradient={app.accentGradient}
          features={app.features.map((sub) => ({
            title: sub.label,
            to: sub.inverted ? "" : sub.to || app.to,
            inverted: sub.inverted,
          }))}
          tools={app.tools.map((sub) => ({
            title: sub.label,
            to: sub.inverted ? "" : sub.to || app.to,
            inverted: sub.inverted,
          }))}
          categoryGroups={app.componentGroups.map((group, idx) => ({
            id: idx + 1,
            categoryNumber: idx + 1,
            name: group.category,
            items: group.items.map((sub) => ({
              title: sub.label,
              to: sub.inverted ? "" : sub.to || app.to,
              inverted: sub.inverted,
            })),
          }))}
          isFav={isFavorite(app.to)}
          toggleFavorite={toggleFavorite}
        />
      ),
    }));

    const mbaCards = filteredMbaApps.map((app) => ({
      id: app.to || app.title,
      key: app.id,
      element: (
        <ToolsFlipCard
          key={app.id}
          app={app}
          badge={getMbaCategoryLabel(app.pillar)}
          isFav={isFavorite(app.to)}
          toggleFavorite={toggleFavorite}
          gradient={getToolsGradient(app.title)}
        />
      ),
    }));

    return sortCardsWithPinned(
      [...bizOpsCards, ...mbaCards],
      (c) => c.id,
      pinnedList
    );
  }, [filteredApps, filteredMbaApps, pinnedList, isFavorite, toggleFavorite]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
    return () => cancelAnimationFrame(raf);
  }, [activeCategory, filteredApps.length, filteredMbaApps.length]);

  return (
    <LauncherPageProvider pageId={pageId}>
      <div className="w-full flex-1 flex flex-col font-sans pb-16">
        {/* Portaled ShellHeader Filter Pills (6 Single-Word Functional Axis Pills) */}
        <ShellHeader>
          <HeaderNavPills
            items={adjustCategoryTabsCount(
              BIZ_OPS_CATEGORY_TABS,
              getPageCountDelta(pageId)
            )}
            activeId={activeCategory}
            onSelect={(id) => setSelectedCategory(normalizeBizOpsCategory(id))}
          />
        </ShellHeader>

        {/* Main Page Container */}
        <div className="w-full mx-auto pt-3 sm:pt-4 space-y-3 sm:space-y-4">
          {/* Title */}
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground/90 tracking-tight flex items-center justify-center gap-2.5">
              <span>MBA<span className="font-normal">:</span> Master <span className="font-normal">of</span> Business Administration</span>
            </h1>
          </div>

          {/* Applications Grid: Unified sorted with pinned cards at the 1st position */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5 sm:gap-5">
            {displayCards.map((c) => c.element)}
            {activeCategory === "all" && (
              <MovedCardsGridItems pageId={pageId} searchQuery={searchQuery} />
            )}
          </div>

          {/* Empty Search Result Fallback */}
          {filteredApps.length === 0 &&
            filteredMbaApps.length === 0 &&
            (activeCategory !== "all" ||
              getCardsMovedIntoPage(pageId).length === 0) && (
              <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-dashed border-border bg-card/40 my-6">
                <div className="size-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <Search className="size-6" />
                </div>
                <h3 className="text-base font-bold text-foreground">
                  Tidak ada modul ditemukan
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mt-1">
                  Tidak ada aplikasi yang cocok dengan kata kunci &quot;{searchQuery}&quot; pada kategori {activeCategory}.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="mt-4 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Reset Filter dan Pencarian
                </button>
              </div>
            )}
        </div>
      </div>
    </LauncherPageProvider>
  );
}

export default BusinessOperationsCustomersPage;
