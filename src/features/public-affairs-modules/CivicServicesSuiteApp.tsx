import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01KpiStrip,
  T01SvgBarChart,
  T01SvgDonutChart,
  T03MasterDetailShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type CivicServicesTab =
  | "community-needs-assessment"
  | "civic-case-management"
  | "civic-document-workflow"
  | "service-delivery-dashboard";

interface CommunityNeed {
  id: string;
  title: string;
  sector:
    | "Infrastruktur & Jalan"
    | "Kesehatan & Sanitasi"
    | "Pendidikan & Pemuda"
    | "Ekonomi Lokal & UMKM"
    | "Keamanan & Lingkungan";
  area: string;
  affectedHouseholds: number;
  urgencyScore: number; // 1-10
  feasibilityScore: number; // 1-10
  status: "Identifikasi" | "Prioritas" | "Berjalan" | "Terpenuhi";
  notes: string;
}

interface CivicCase {
  id: string;
  caseNumber: string;
  applicantName: string;
  serviceCategory:
    | "Kependudukan & Sipil"
    | "Perizinan Usaha"
    | "Surat Pengantar & Domisili"
    | "Bantuan Sosial"
    | "Pengaduan Layanan";
  submittedDate: string;
  slaDays: number;
  actualDays: number;
  stage: "Diterima" | "Verifikasi" | "Persetujuan" | "Selesai";
  handlerName: string;
  notes: string;
}

interface ServiceSatisfactionLog {
  id: string;
  period: string;
  serviceCategory: CivicCase["serviceCategory"];
  satisfactionPct: number; // 0-100
  respondents: number;
  notes: string;
}

interface CivicServicesState {
  needs: CommunityNeed[];
  cases: CivicCase[];
  satisfactionLogs: ServiceSatisfactionLog[];

  addNeed: (item: CommunityNeed) => void;
  updateNeedStatus: (id: string, status: CommunityNeed["status"]) => void;
  deleteNeed: (id: string) => void;

  upsertCase: (item: CivicCase) => void;
  advanceCaseStage: (id: string, stage: CivicCase["stage"]) => void;
  deleteCase: (id: string) => void;

  addSatisfactionLog: (item: ServiceSatisfactionLog) => void;
  deleteSatisfactionLog: (id: string) => void;
}

const useCivicServicesStore = create<CivicServicesState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      needs: [],
      cases: [],
      satisfactionLogs: [],

      addNeed: (item) => set((s) => ({ needs: [item, ...s.needs] })),
      updateNeedStatus: (id, status) =>
        set((s) => ({
          needs: s.needs.map((n) => (n.id === id ? { ...n, status } : n)),
        })),
      deleteNeed: (id) =>
        set((s) => ({ needs: s.needs.filter((n) => n.id !== id) })),

      upsertCase: (item) =>
        set((s) => ({
          cases: s.cases.some((c) => c.id === item.id)
            ? s.cases.map((c) => (c.id === item.id ? item : c))
            : [item, ...s.cases],
        })),
      advanceCaseStage: (id, stage) =>
        set((s) => ({
          cases: s.cases.map((c) => (c.id === id ? { ...c, stage } : c)),
        })),
      deleteCase: (id) =>
        set((s) => ({ cases: s.cases.filter((c) => c.id !== id) })),

      addSatisfactionLog: (item) =>
        set((s) => ({ satisfactionLogs: [item, ...s.satisfactionLogs] })),
      deleteSatisfactionLog: (id) =>
        set((s) => ({
          satisfactionLogs: s.satisfactionLogs.filter((l) => l.id !== id),
        })),
    }),
    {
      name: "public_affairs_civic_services_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  CivicServicesTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "community-needs-assessment": {
    title: "Community Needs Assessment",
    subtitle:
      "Petakan kebutuhan sosial masyarakat, ukur tingkat urgensi dan kelayakan, serta tentukan prioritas program pemberdayaan komunitas.",
    templateCode: "T01 Analytics & Priority Matrix",
  },
  "civic-case-management": {
    title: "Civic Case Register",
    subtitle:
      "Registri terpadu berkas administrasi sipil dan pelayanan masyarakat dari tahap pendaftaran hingga penyelesaian.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "civic-document-workflow": {
    title: "Civic Document Workflow",
    subtitle:
      "Kelola alur pemrosesan dokumen layanan publik lintas tahapan verifikasi, persetujuan pejabat, dan penerbitan.",
    templateCode: "T04 Kanban Workflow Board",
  },
  "service-delivery-dashboard": {
    title: "Service Delivery Dashboard",
    subtitle:
      "Pantau kinerja penyelenggaraan layanan publik, kepatuhan waktu penyelesaian (SLA), dan indeks kepuasan warga secara nyata.",
    templateCode: "T01 Dashboard & SLA Analytics",
  },
};

const CASE_STAGES: CivicCase["stage"][] = [
  "Diterima",
  "Verifikasi",
  "Persetujuan",
  "Selesai",
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CivicServicesSuiteAppProps {
  activeTab: CivicServicesTab;
  onChangeTab: (tab: CivicServicesTab) => void;
  onBackToHub: () => void;
}

export function CivicServicesSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: CivicServicesSuiteAppProps) {
  const store = useCivicServicesStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: Community Needs state
  const [needFilterSector, setNeedFilterSector] = useState("ALL");
  const [needTitle, setNeedTitle] = useState("");
  const [needSector, setNeedSector] = useState<CommunityNeed["sector"]>(
    "Infrastruktur & Jalan"
  );
  const [needArea, setNeedArea] = useState("");
  const [needHouseholds, setNeedHouseholds] = useState("");
  const [needUrgency, setNeedUrgency] = useState(7);
  const [needFeasibility, setNeedFeasibility] = useState(7);
  const [needNotes, setNeedNotes] = useState("");

  // Tab 2 & 3: Civic Case Register & Workflow state
  const [caseSearch, setCaseSearch] = useState("");
  const [caseFilterStage, setCaseFilterStage] = useState("ALL");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [isCreatingCase, setIsCreatingCase] = useState(false);

  const [caseNumber, setCaseNumber] = useState("");
  const [caseApplicant, setCaseApplicant] = useState("");
  const [caseService, setCaseService] = useState<CivicCase["serviceCategory"]>(
    "Kependudukan & Sipil"
  );
  const [caseDate, setCaseDate] = useState(todayIso());
  const [caseSla, setCaseSla] = useState(3);
  const [caseActual, setCaseActual] = useState(1);
  const [caseHandler, setCaseHandler] = useState("");
  const [caseNotes, setCaseNotes] = useState("");

  // Tab 4: Service Delivery Satisfaction state
  const [satPeriod, setSatPeriod] = useState(todayIso().slice(0, 7));
  const [satService, setSatService] = useState<CivicCase["serviceCategory"]>(
    "Kependudukan & Sipil"
  );
  const [satPct, setSatPct] = useState("");
  const [satResp, setSatResp] = useState("");
  const [satNotes, setSatNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "community-needs-assessment",
        label: `Needs Assessment (${store.needs.length})`,
        active: activeTab === "community-needs-assessment",
        onSelect: () => onChangeTab("community-needs-assessment"),
      },
      {
        id: "civic-case-management",
        label: `Case Register (${store.cases.length})`,
        active: activeTab === "civic-case-management",
        onSelect: () => onChangeTab("civic-case-management"),
      },
      {
        id: "civic-document-workflow",
        label: `Document Workflow (${store.cases.filter((c) => c.stage !== "Selesai").length})`,
        active: activeTab === "civic-document-workflow",
        onSelect: () => onChangeTab("civic-document-workflow"),
      },
      {
        id: "service-delivery-dashboard",
        label: `Service SLA (${store.satisfactionLogs.length})`,
        active: activeTab === "service-delivery-dashboard",
        onSelect: () => onChangeTab("service-delivery-dashboard"),
      },
    ],
    [
      activeTab,
      store.needs.length,
      store.cases,
      store.satisfactionLogs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "community-needs-assessment",
        label: "Needs Assessment",
        count: store.needs.length,
      },
      {
        id: "civic-case-management",
        label: "Case Register",
        count: store.cases.length,
      },
      {
        id: "civic-document-workflow",
        label: "Document Workflow",
        count: store.cases.length,
      },
      {
        id: "service-delivery-dashboard",
        label: "Service SLA",
        count: store.satisfactionLogs.length,
      },
    ],
    [store.needs.length, store.cases.length, store.satisfactionLogs.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      needs: store.needs,
      cases: store.cases,
      satisfactionLogs: store.satisfactionLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `civic-services-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Computed metrics ---
  const filteredNeeds = useMemo(() => {
    return store.needs
      .filter(
        (n) => needFilterSector === "ALL" || n.sector === needFilterSector
      )
      .sort(
        (a, b) =>
          b.urgencyScore +
          b.feasibilityScore -
          (a.urgencyScore + a.feasibilityScore)
      );
  }, [store.needs, needFilterSector]);

  const needSectorBars = useMemo(() => {
    const sectors: CommunityNeed["sector"][] = [
      "Infrastruktur & Jalan",
      "Kesehatan & Sanitasi",
      "Pendidikan & Pemuda",
      "Ekonomi Lokal & UMKM",
      "Keamanan & Lingkungan",
    ];
    return sectors.map((sec) => ({
      label: sec.split(" ")[0],
      value: store.needs.filter((n) => n.sector === sec).length,
    }));
  }, [store.needs]);

  const filteredCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    return store.cases.filter((c) => {
      if (caseFilterStage !== "ALL" && c.stage !== caseFilterStage) return false;
      if (!q) return true;
      return (
        c.caseNumber.toLowerCase().includes(q) ||
        c.applicantName.toLowerCase().includes(q) ||
        c.serviceCategory.toLowerCase().includes(q) ||
        c.handlerName.toLowerCase().includes(q)
      );
    });
  }, [store.cases, caseSearch, caseFilterStage]);

  const slaStats = useMemo(() => {
    const total = store.cases.length;
    const completed = store.cases.filter((c) => c.stage === "Selesai");
    const onTime = completed.filter((c) => c.actualDays <= c.slaDays).length;
    const slaPct =
      completed.length > 0 ? Math.round((onTime / completed.length) * 100) : 0;
    const avgDays =
      completed.length > 0
        ? (
            completed.reduce((s, c) => s + c.actualDays, 0) / completed.length
          ).toFixed(1)
        : "0";
    const avgSat =
      store.satisfactionLogs.length > 0
        ? Math.round(
            store.satisfactionLogs.reduce((s, l) => s + l.satisfactionPct, 0) /
              store.satisfactionLogs.length
          )
        : 0;
    return {
      total,
      activeCount: total - completed.length,
      completedCount: completed.length,
      onTime,
      slaPct,
      avgDays,
      avgSat,
    };
  }, [store.cases, store.satisfactionLogs]);

  const serviceCategoryBars = useMemo(() => {
    const cats: CivicCase["serviceCategory"][] = [
      "Kependudukan & Sipil",
      "Perizinan Usaha",
      "Surat Pengantar & Domisili",
      "Bantuan Sosial",
      "Pengaduan Layanan",
    ];
    return cats.map((cat) => ({
      label: cat.split(" ")[0],
      value: store.cases.filter((c) => c.serviceCategory === cat).length,
    }));
  }, [store.cases]);

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseApplicant.trim()) return;
    const item: CivicCase = {
      id: uid("case"),
      caseNumber:
        caseNumber.trim() ||
        `REG-${new Date().getFullYear()}-${String(store.cases.length + 1).padStart(3, "0")}`,
      applicantName: caseApplicant.trim(),
      serviceCategory: caseService,
      submittedDate: caseDate,
      slaDays: Math.max(1, Number(caseSla) || 1),
      actualDays: Math.max(0, Number(caseActual) || 0),
      stage: "Diterima",
      handlerName: caseHandler.trim() || "Petugas Layanan",
      notes: caseNotes.trim(),
    };
    store.upsertCase(item);
    setCaseNumber("");
    setCaseApplicant("");
    setCaseNotes("");
    setIsCreatingCase(false);
    setSelectedCaseId(item.id);
    setNotice("Berkas layanan sipil berhasil didaftarkan.");
  };

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as CivicServicesTab)}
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
            title="Ekspor JSON Layanan Sipil & Komunitas"
            aria-label="Ekspor JSON Layanan Sipil & Komunitas"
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
      {/* TAB 1: COMMUNITY NEEDS ASSESSMENT (T01 Analytics & Priority)      */}
      {/* ================================================================= */}
      {activeTab === "community-needs-assessment" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Kebutuhan Terdata",
                value: `${store.needs.length}`,
                sublabel: "Usulan lintas sektor",
              },
              {
                label: "Prioritas Kritis (Urgensi ≥ 8)",
                value: `${store.needs.filter((n) => n.urgencyScore >= 8).length}`,
                tone:
                  store.needs.some((n) => n.urgencyScore >= 8)
                    ? "warning"
                    : "default",
              },
              {
                label: "Total KK Terdampak",
                value: `${store.needs
                  .reduce((s, n) => s + n.affectedHouseholds, 0)
                  .toLocaleString("id-ID")}`,
                sublabel: "Estimasi penerima manfaat",
              },
              {
                label: "Sudah Terpenuhi",
                value: `${store.needs.filter((n) => n.status === "Terpenuhi").length}`,
                tone: "positive",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Sebaran Kebutuhan Komunitas per Sektor"
                subtitle="Dihitung murni dari pemetaan kebutuhan yang Anda input."
                bars={needSectorBars}
                emptyLabel="Belum ada kebutuhan masyarakat terdata. Tambahkan hasil pemetaan lapangan di panel kanan."
              />

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Daftar Peringkat Prioritas ({filteredNeeds.length})
                  </h2>
                  <select
                    value={needFilterSector}
                    onChange={(e) => setNeedFilterSector(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="ALL">Semua Sektor</option>
                    <option value="Infrastruktur & Jalan">
                      Infrastruktur &amp; Jalan
                    </option>
                    <option value="Kesehatan & Sanitasi">
                      Kesehatan &amp; Sanitasi
                    </option>
                    <option value="Pendidikan & Pemuda">
                      Pendidikan &amp; Pemuda
                    </option>
                    <option value="Ekonomi Lokal & UMKM">
                      Ekonomi Lokal &amp; UMKM
                    </option>
                    <option value="Keamanan & Lingkungan">
                      Keamanan &amp; Lingkungan
                    </option>
                  </select>
                </div>

                {filteredNeeds.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada usulan kebutuhan komunitas tercatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {filteredNeeds.map((n) => (
                      <div
                        key={n.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-foreground">
                            {n.title}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {n.sector} · {n.area} · {n.affectedHouseholds} KK ·
                            Skor {n.urgencyScore + n.feasibilityScore}/20 (U:
                            {n.urgencyScore} / K:{n.feasibilityScore})
                          </p>
                          {n.notes && (
                            <p className="text-xs text-muted-foreground">
                              {n.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={n.status}
                            onChange={(e) =>
                              store.updateNeedStatus(
                                n.id,
                                e.target.value as CommunityNeed["status"]
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                          >
                            <option value="Identifikasi">Identifikasi</option>
                            <option value="Prioritas">Prioritas</option>
                            <option value="Berjalan">Berjalan</option>
                            <option value="Terpenuhi">Terpenuhi</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => store.deleteNeed(n.id)}
                            className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus kebutuhan"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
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
                  if (!needTitle.trim()) return;
                  store.addNeed({
                    id: uid("need"),
                    title: needTitle.trim(),
                    sector: needSector,
                    area: needArea.trim() || "Wilayah Umum",
                    affectedHouseholds: Math.max(0, Number(needHouseholds) || 0),
                    urgencyScore: needUrgency,
                    feasibilityScore: needFeasibility,
                    status: "Identifikasi",
                    notes: needNotes.trim(),
                  });
                  setNeedTitle("");
                  setNeedArea("");
                  setNeedHouseholds("");
                  setNeedNotes("");
                  setNotice("Pemetaan kebutuhan komunitas berhasil ditambahkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Tambah Pemetaan Kebutuhan Warga
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Judul Kebutuhan / Isu Komunitas
                  </label>
                  <input
                    type="text"
                    value={needTitle}
                    onChange={(e) => setNeedTitle(e.target.value)}
                    placeholder="Contoh: Perbaikan Drainase & Penerangan RW 04"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Sektor
                    </label>
                    <select
                      value={needSector}
                      onChange={(e) =>
                        setNeedSector(e.target.value as CommunityNeed["sector"])
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Infrastruktur & Jalan">
                        Infrastruktur &amp; Jalan
                      </option>
                      <option value="Kesehatan & Sanitasi">
                        Kesehatan &amp; Sanitasi
                      </option>
                      <option value="Pendidikan & Pemuda">
                        Pendidikan &amp; Pemuda
                      </option>
                      <option value="Ekonomi Lokal & UMKM">
                        Ekonomi Lokal &amp; UMKM
                      </option>
                      <option value="Keamanan & Lingkungan">
                        Keamanan &amp; Lingkungan
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Wilayah / Lokasi
                    </label>
                    <input
                      type="text"
                      value={needArea}
                      onChange={(e) => setNeedArea(e.target.value)}
                      placeholder="RT/RW atau Kelurahan"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jumlah KK
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={needHouseholds}
                      onChange={(e) => setNeedHouseholds(e.target.value)}
                      placeholder="120"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Urgensi (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={needUrgency}
                      onChange={(e) => setNeedUrgency(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kelayakan (1-10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={needFeasibility}
                      onChange={(e) =>
                        setNeedFeasibility(Number(e.target.value))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Survei Lapangan
                  </label>
                  <textarea
                    rows={2}
                    value={needNotes}
                    onChange={(e) => setNeedNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Pemetaan Kebutuhan
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: CIVIC CASE REGISTER (T03 Master-Detail)                    */}
      {/* ================================================================= */}
      {activeTab === "civic-case-management" && (
        <T03MasterDetailShell
          items={filteredCases}
          selectedId={selectedCaseId}
          onSelect={(id) => {
            setIsCreatingCase(false);
            setSelectedCaseId(id);
          }}
          searchQuery={caseSearch}
          onSearchChange={setCaseSearch}
          searchPlaceholder="Cari nomor registrasi, pemohon, layanan, atau petugas..."
          filterSlot={
            <select
              value={caseFilterStage}
              onChange={(e) => setCaseFilterStage(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Tahap</option>
              {CASE_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          }
          onNewClick={() => {
            setIsCreatingCase(true);
            setSelectedCaseId(null);
          }}
          newLabel="Daftarkan Berkas Sipil"
          emptyTitle="Belum ada berkas layanan sipil tercatat"
          emptyDesc="Catat pengajuan dokumen kependudukan, surat domisili, perizinan, atau aduan warga untuk memantau status dan target SLA."
          renderRow={(c) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {c.caseNumber} · {c.applicantName}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {c.serviceCategory} · Masuk {c.submittedDate} · PIC:{" "}
                  {c.handlerName}
                </p>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="text-xs font-semibold text-foreground">
                  {c.stage}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  SLA {c.slaDays} hari
                </p>
              </div>
            </div>
          )}
          renderInspector={(c) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {c.caseNumber} · {c.serviceCategory}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {c.applicantName}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <p className="text-muted-foreground">Tanggal Masuk</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {c.submittedDate}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Petugas PIC</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {c.handlerName}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Target SLA</p>
                  <p className="font-semibold text-foreground tabular-nums mt-0.5">
                    {c.slaDays} hari kerja
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Realisasi Hari</p>
                  <input
                    type="number"
                    min={0}
                    value={c.actualDays}
                    onChange={(e) =>
                      store.upsertCase({
                        ...c,
                        actualDays: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-0.5 w-24 px-2 py-1 rounded-lg border border-border bg-background text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-muted-foreground mb-1">
                    Tahap Pemrosesan
                  </label>
                  <select
                    value={c.stage}
                    onChange={(e) =>
                      store.advanceCaseStage(
                        c.id,
                        e.target.value as CivicCase["stage"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    {CASE_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                {c.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Catatan Berkas</p>
                    <p className="text-foreground mt-0.5 whitespace-pre-wrap">
                      {c.notes}
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteCase(c.id);
                  setSelectedCaseId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Berkas
              </button>
            </div>
          )}
          isCreating={isCreatingCase}
          renderCreateForm={() => (
            <form onSubmit={handleCreateCase} className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Daftarkan Berkas Layanan Sipil
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    No. Registrasi (opsional)
                  </label>
                  <input
                    type="text"
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="Otomatis jika kosong"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Pengajuan
                  </label>
                  <input
                    type="date"
                    value={caseDate}
                    onChange={(e) => setCaseDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Nama Pemohon / Warga
                </label>
                <input
                  type="text"
                  value={caseApplicant}
                  onChange={(e) => setCaseApplicant(e.target.value)}
                  placeholder="Nama lengkap pemohon atau lembaga"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kategori Layanan
                  </label>
                  <select
                    value={caseService}
                    onChange={(e) =>
                      setCaseService(
                        e.target.value as CivicCase["serviceCategory"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Kependudukan & Sipil">
                      Kependudukan &amp; Sipil
                    </option>
                    <option value="Perizinan Usaha">Perizinan Usaha</option>
                    <option value="Surat Pengantar & Domisili">
                      Surat Pengantar &amp; Domisili
                    </option>
                    <option value="Bantuan Sosial">Bantuan Sosial</option>
                    <option value="Pengaduan Layanan">Pengaduan Layanan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Petugas Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={caseHandler}
                    onChange={(e) => setCaseHandler(e.target.value)}
                    placeholder="Nama petugas"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Target SLA (hari)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={caseSla}
                    onChange={(e) => setCaseSla(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Hari Berjalan
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={caseActual}
                    onChange={(e) => setCaseActual(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Catatan Kelengkapan Berkas
                </label>
                <textarea
                  rows={2}
                  value={caseNotes}
                  onChange={(e) => setCaseNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Berkas
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingCase(false)}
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
      {/* TAB 3: CIVIC DOCUMENT WORKFLOW (T04 Kanban 4-Stage Pipeline)      */}
      {/* ================================================================= */}
      {activeTab === "civic-document-workflow" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={CASE_STAGES.map((stage) => ({
              label: `Tahap ${stage}`,
              value: `${store.cases.filter((c) => c.stage === stage).length}`,
              sublabel: "Berkas dokumen",
              tone: stage === "Selesai" ? "positive" : "default",
            }))}
          />

          {store.cases.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2.5 bg-card/40">
              <p className="text-sm font-semibold text-foreground">
                Belum ada dokumen layanan dalam alur pemrosesan
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Tambahkan berkas layanan di tab Civic Case Register untuk memantau pergerakan dokumen dari Diterima hingga Selesai.
              </p>
              <button
                type="button"
                onClick={() => {
                  onChangeTab("civic-case-management");
                  setIsCreatingCase(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" />
                Daftarkan Berkas Baru
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {CASE_STAGES.map((stage, stageIdx) => {
                const colItems = store.cases.filter((c) => c.stage === stage);
                const nextStage = CASE_STAGES[stageIdx + 1];
                return (
                  <section
                    key={stage}
                    className="rounded-2xl border border-border bg-card p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <h2 className="text-xs font-bold text-foreground">
                        {stage}
                      </h2>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {colItems.length}
                      </span>
                    </div>
                    {colItems.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground py-4 text-center">
                        Kosong
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {colItems.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                          >
                            <div>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {c.caseNumber} · SLA {c.slaDays}h
                              </p>
                              <p className="text-xs font-semibold text-foreground mt-0.5">
                                {c.applicantName}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {c.serviceCategory} · {c.handlerName}
                              </p>
                            </div>
                            {nextStage && (
                              <button
                                type="button"
                                onClick={() =>
                                  store.advanceCaseStage(c.id, nextStage)
                                }
                                className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-border text-[11px] font-medium hover:bg-muted cursor-pointer"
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
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SERVICE DELIVERY DASHBOARD (T01 SLA & Satisfaction)        */}
      {/* ================================================================= */}
      {activeTab === "service-delivery-dashboard" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Kepatuhan SLA",
                value: `${slaStats.slaPct}%`,
                sublabel: `${slaStats.onTime}/${slaStats.completedCount} berkas tepat waktu`,
                tone:
                  slaStats.completedCount === 0
                    ? "default"
                    : slaStats.slaPct >= 80
                      ? "positive"
                      : "warning",
              },
              {
                label: "Rata-rata Penyelesaian",
                value: `${slaStats.avgDays} hari`,
                sublabel: "Berkas berstatus Selesai",
              },
              {
                label: "Berkas Sedang Diproses",
                value: `${slaStats.activeCount}`,
                sublabel: `Dari ${slaStats.total} total registrasi`,
              },
              {
                label: "Indeks Kepuasan Warga",
                value:
                  store.satisfactionLogs.length > 0
                    ? `${slaStats.avgSat}%`
                    : "—",
                sublabel: `${store.satisfactionLogs.length} catatan survei`,
                tone: slaStats.avgSat >= 80 ? "positive" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Volume Berkas per Jenis Layanan"
                  subtitle="Dihitung otomatis dari Civic Case Register."
                  bars={serviceCategoryBars}
                  emptyLabel="Daftarkan berkas di Civic Case Register untuk menampilkan grafik volume layanan."
                />
                <T01SvgDonutChart
                  title="Tingkat Kepatuhan SLA"
                  pct={slaStats.slaPct}
                  centerLabel="Tepat SLA"
                  legend={[
                    { label: "Selesai Tepat Waktu", value: `${slaStats.onTime}` },
                    {
                      label: "Total Selesai",
                      value: `${slaStats.completedCount}`,
                    },
                    { label: "Sedang Diproses", value: `${slaStats.activeCount}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Log Evaluasi Mutu &amp; Kepuasan Publik (
                    {store.satisfactionLogs.length})
                  </h2>
                </div>
                {store.satisfactionLogs.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada catatan survei kepuasan layanan. Input hasil evaluasi periode layanan di panel kanan.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.satisfactionLogs.map((l) => (
                      <div
                        key={l.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {l.serviceCategory} · {l.period}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {l.respondents} responden
                            {l.notes ? ` · ${l.notes}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-bold text-foreground tabular-nums">
                            {l.satisfactionPct}%
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteSatisfactionLog(l.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus catatan survei"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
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
                  const pct = Math.min(100, Math.max(0, Number(satPct) || 0));
                  store.addSatisfactionLog({
                    id: uid("sat"),
                    period: satPeriod,
                    serviceCategory: satService,
                    satisfactionPct: pct,
                    respondents: Math.max(1, Number(satResp) || 1),
                    notes: satNotes.trim(),
                  });
                  setSatPct("");
                  setSatResp("");
                  setSatNotes("");
                  setNotice("Evaluasi kepuasan layanan berhasil disimpan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Evaluasi Kepuasan Layanan
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Periode Bulan
                    </label>
                    <input
                      type="month"
                      value={satPeriod}
                      onChange={(e) => setSatPeriod(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Layanan
                    </label>
                    <select
                      value={satService}
                      onChange={(e) =>
                        setSatService(
                          e.target.value as CivicCase["serviceCategory"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Kependudukan & Sipil">
                        Kependudukan &amp; Sipil
                      </option>
                      <option value="Perizinan Usaha">Perizinan Usaha</option>
                      <option value="Surat Pengantar & Domisili">
                        Surat Pengantar &amp; Domisili
                      </option>
                      <option value="Bantuan Sosial">Bantuan Sosial</option>
                      <option value="Pengaduan Layanan">
                        Pengaduan Layanan
                      </option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Skor Kepuasan (0-100%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={satPct}
                      onChange={(e) => setSatPct(e.target.value)}
                      placeholder="88"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Jumlah Responden
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={satResp}
                      onChange={(e) => setSatResp(e.target.value)}
                      placeholder="45"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Temuan / Catatan Perbaikan
                  </label>
                  <textarea
                    rows={2}
                    value={satNotes}
                    onChange={(e) => setSatNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Skor Layanan
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

export default CivicServicesSuiteApp;
