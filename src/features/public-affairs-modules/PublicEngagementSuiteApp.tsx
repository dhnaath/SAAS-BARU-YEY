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
  T01SvgDonutChart,
  T03MasterDetailShell,
  T05CalendarGrid,
  TemplateHeader,
  parseStartHour,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type PublicEngagementTab =
  | "consultation-campaign-planner"
  | "public-submission-register"
  | "public-sentiment-analytics"
  | "public-opinion-trends";

interface ConsultationSession {
  id: string;
  date: string;
  timeSlot: string;
  title: string;
  format: "Dengar Pendapat (RDP)" | "FGD Publik" | "Konsultasi Daring" | "Forum Warga";
  policyTopic: string;
  locationOrLink: string;
  targetParticipants: string;
  done: boolean;
}

interface PublicSubmission {
  id: string;
  submittedDate: string;
  senderName: string;
  organization: string;
  policyTopic: string;
  stance: "Mendukung" | "Netral / Masukan" | "Keberatan";
  summary: string;
  followUpStatus: "Diterima" | "Dikaji" | "Diakomodasi" | "Dijawab";
}

interface SentimentObservation {
  id: string;
  date: string;
  topic: string;
  channel: "Media Sosial" | "Media Massa" | "Forum Tatap Muka" | "Kanal Aduan";
  polarity: "Positif" | "Netral" | "Negatif";
  sampleCount: number;
  summary: string;
}

interface OpinionTrendPoint {
  id: string;
  period: string; // YYYY-MM
  region: string;
  topic: string;
  approvalPct: number; // 0-100
  respondents: number;
  notes: string;
}

interface PublicEngagementState {
  sessions: ConsultationSession[];
  submissions: PublicSubmission[];
  sentiments: SentimentObservation[];
  opinionTrends: OpinionTrendPoint[];

  addSession: (item: ConsultationSession) => void;
  toggleSessionDone: (id: string) => void;
  deleteSession: (id: string) => void;

  upsertSubmission: (item: PublicSubmission) => void;
  deleteSubmission: (id: string) => void;

  addSentiment: (item: SentimentObservation) => void;
  deleteSentiment: (id: string) => void;

  addOpinionTrend: (item: OpinionTrendPoint) => void;
  deleteOpinionTrend: (id: string) => void;
}

const usePublicEngagementStore = create<PublicEngagementState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      sessions: [],
      submissions: [],
      sentiments: [],
      opinionTrends: [],

      addSession: (item) => set((s) => ({ sessions: [item, ...s.sessions] })),
      toggleSessionDone: (id) =>
        set((s) => ({
          sessions: s.sessions.map((x) =>
            x.id === id ? { ...x, done: !x.done } : x
          ),
        })),
      deleteSession: (id) =>
        set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),

      upsertSubmission: (item) =>
        set((s) => ({
          submissions: s.submissions.some((x) => x.id === item.id)
            ? s.submissions.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.submissions],
        })),
      deleteSubmission: (id) =>
        set((s) => ({
          submissions: s.submissions.filter((x) => x.id !== id),
        })),

      addSentiment: (item) =>
        set((s) => ({ sentiments: [item, ...s.sentiments] })),
      deleteSentiment: (id) =>
        set((s) => ({ sentiments: s.sentiments.filter((x) => x.id !== id) })),

      addOpinionTrend: (item) =>
        set((s) => ({ opinionTrends: [item, ...s.opinionTrends] })),
      deleteOpinionTrend: (id) =>
        set((s) => ({
          opinionTrends: s.opinionTrends.filter((x) => x.id !== id),
        })),
    }),
    {
      name: "public_affairs_engagement_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const TAB_META: Record<
  PublicEngagementTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "consultation-campaign-planner": {
    title: "Consultation Campaign Planner",
    subtitle:
      "Jadwalkan sesi dengar pendapat, FGD pemangku kepentingan, dan kampanye konsultasi publik resmi atas rancangan kebijakan.",
    templateCode: "T05 Calendar & Scheduling",
  },
  "public-submission-register": {
    title: "Public Submission Register",
    subtitle:
      "Catat seluruh masukan tertulis, usulan revisi, dan tanggapan masyarakat terhadap kebijakan publik beserta status tindak lanjutnya.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "public-sentiment-analytics": {
    title: "Public Sentiment Analytics",
    subtitle:
      "Analisis polaritas opini publik (positif, netral, negatif) dari observasi kanal komunikasi dan masukan warga yang Anda catat.",
    templateCode: "T01 Sentiment Dashboard",
  },
  "public-opinion-trends": {
    title: "Public Opinion Trends",
    subtitle:
      "Lacak tren persetujuan dan persepsi masyarakat lintas periode, wilayah, serta topik kebijakan utama.",
    templateCode: "T01 & T08 Opinion Trend Ledger",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface PublicEngagementSuiteAppProps {
  activeTab: PublicEngagementTab;
  onChangeTab: (tab: PublicEngagementTab) => void;
  onBackToHub: () => void;
}

export function PublicEngagementSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: PublicEngagementSuiteAppProps) {
  const store = usePublicEngagementStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Tab 1: T05 Consultation Campaign Planner
  const [sessDate, setSessDate] = useState(todayIso());
  const [selectedSessId, setSelectedSessId] = useState<string | null>(null);
  const [sessTime, setSessTime] = useState("10:00");
  const [sessTitle, setSessTitle] = useState("");
  const [sessFormat, setSessFormat] =
    useState<ConsultationSession["format"]>("FGD Publik");
  const [sessTopic, setSessTopic] = useState("");
  const [sessLoc, setSessLoc] = useState("");
  const [sessParticipants, setSessParticipants] = useState("");

  // Tab 2: T03 Public Submission Register
  const [subSearch, setSubSearch] = useState("");
  const [subFilterStance, setSubFilterStance] = useState("ALL");
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [isCreatingSub, setIsCreatingSub] = useState(false);
  const [subDate, setSubDate] = useState(todayIso());
  const [subSender, setSubSender] = useState("");
  const [subOrg, setSubOrg] = useState("");
  const [subTopic, setSubTopic] = useState("");
  const [subStance, setSubStance] =
    useState<PublicSubmission["stance"]>("Netral / Masukan");
  const [subSummary, setSubSummary] = useState("");

  // Tab 3: T01 Sentiment Analytics
  const [sentTopic, setSentTopic] = useState("");
  const [sentChannel, setSentChannel] =
    useState<SentimentObservation["channel"]>("Media Sosial");
  const [sentPolarity, setSentPolarity] =
    useState<SentimentObservation["polarity"]>("Netral");
  const [sentCount, setSentCount] = useState("1");
  const [sentSummary, setSentSummary] = useState("");

  // Tab 4: T01 + T08 Opinion Trends
  const [trendFilterRegion, setTrendFilterRegion] = useState("ALL");
  const [trendPeriod, setTrendPeriod] = useState(todayIso().slice(0, 7));
  const [trendRegion, setTrendRegion] = useState("");
  const [trendTopic, setTrendTopic] = useState("");
  const [trendApproval, setTrendApproval] = useState("");
  const [trendRespondents, setTrendRespondents] = useState("");
  const [trendNotes, setTrendNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "consultation-campaign-planner",
        label: `Consultations (${store.sessions.length})`,
        active: activeTab === "consultation-campaign-planner",
        onSelect: () => onChangeTab("consultation-campaign-planner"),
      },
      {
        id: "public-submission-register",
        label: `Submissions (${store.submissions.length})`,
        active: activeTab === "public-submission-register",
        onSelect: () => onChangeTab("public-submission-register"),
      },
      {
        id: "public-sentiment-analytics",
        label: `Sentiment (${store.sentiments.length})`,
        active: activeTab === "public-sentiment-analytics",
        onSelect: () => onChangeTab("public-sentiment-analytics"),
      },
      {
        id: "public-opinion-trends",
        label: `Opinion Trends (${store.opinionTrends.length})`,
        active: activeTab === "public-opinion-trends",
        onSelect: () => onChangeTab("public-opinion-trends"),
      },
    ],
    [
      activeTab,
      store.sessions.length,
      store.submissions.length,
      store.sentiments.length,
      store.opinionTrends.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      {
        id: "consultation-campaign-planner",
        label: "Consultation Planner",
        count: store.sessions.length,
      },
      {
        id: "public-submission-register",
        label: "Submissions",
        count: store.submissions.length,
      },
      {
        id: "public-sentiment-analytics",
        label: "Sentiment",
        count: store.sentiments.length,
      },
      {
        id: "public-opinion-trends",
        label: "Opinion Trends",
        count: store.opinionTrends.length,
      },
    ],
    [
      store.sessions.length,
      store.submissions.length,
      store.sentiments.length,
      store.opinionTrends.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sessions: store.sessions,
      submissions: store.submissions,
      sentiments: store.sentiments,
      opinionTrends: store.opinionTrends,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `public-engagement-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedSession =
    store.sessions.find((s) => s.id === selectedSessId) ?? null;

  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return store.submissions.filter((s) => {
      if (subFilterStance !== "ALL" && s.stance !== subFilterStance) return false;
      if (!q) return true;
      return (
        s.senderName.toLowerCase().includes(q) ||
        s.organization.toLowerCase().includes(q) ||
        s.policyTopic.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q)
      );
    });
  }, [store.submissions, subSearch, subFilterStance]);

  const sentimentMetrics = useMemo(() => {
    const pos = store.sentiments
      .filter((s) => s.polarity === "Positif")
      .reduce((acc, s) => acc + s.sampleCount, 0);
    const neu = store.sentiments
      .filter((s) => s.polarity === "Netral")
      .reduce((acc, s) => acc + s.sampleCount, 0);
    const neg = store.sentiments
      .filter((s) => s.polarity === "Negatif")
      .reduce((acc, s) => acc + s.sampleCount, 0);
    const total = pos + neu + neg;
    const posPct = total > 0 ? Math.round((pos / total) * 100) : 0;
    return { pos, neu, neg, total, posPct };
  }, [store.sentiments]);

  const sentimentChannelBars = useMemo(() => {
    const channels: SentimentObservation["channel"][] = [
      "Media Sosial",
      "Media Massa",
      "Forum Tatap Muka",
      "Kanal Aduan",
    ];
    return channels.map((ch) => ({
      label: ch.split(" ")[0],
      value: store.sentiments
        .filter((s) => s.channel === ch)
        .reduce((acc, s) => acc + s.sampleCount, 0),
    }));
  }, [store.sentiments]);

  const uniqueRegions = useMemo(
    () => Array.from(new Set(store.opinionTrends.map((t) => t.region))).sort(),
    [store.opinionTrends]
  );

  const filteredTrends = useMemo(() => {
    return store.opinionTrends
      .filter(
        (t) => trendFilterRegion === "ALL" || t.region === trendFilterRegion
      )
      .sort((a, b) => b.period.localeCompare(a.period));
  }, [store.opinionTrends, trendFilterRegion]);

  const trendPeriodBars = useMemo(() => {
    const grouped = new Map<string, { sum: number; count: number }>();
    for (const t of filteredTrends) {
      const curr = grouped.get(t.period) ?? { sum: 0, count: 0 };
      grouped.set(t.period, {
        sum: curr.sum + t.approvalPct,
        count: curr.count + 1,
      });
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([period, val]) => {
        const avg = Math.round(val.sum / val.count);
        return { label: period, value: avg, displayValue: `${avg}%` };
      });
  }, [filteredTrends]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as PublicEngagementTab)}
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
            title="Ekspor JSON Konsultasi & Sentimen Publik"
            aria-label="Ekspor JSON Konsultasi & Sentimen Publik"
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
      {/* TAB 1: CONSULTATION CAMPAIGN PLANNER (T05 Calendar)               */}
      {/* ================================================================= */}
      {activeTab === "consultation-campaign-planner" && (
        <T05CalendarGrid
          selectedDate={sessDate}
          onChangeDate={setSessDate}
          events={store.sessions.map((s) => ({
            id: s.id,
            date: s.date,
            startHour: parseStartHour(s.timeSlot),
            timeLabel: s.timeSlot,
            title: s.title,
            meta: `${s.format} · ${s.policyTopic}`,
            done: s.done,
          }))}
          selectedEventId={selectedSessId}
          onSelectEvent={setSelectedSessId}
          onSlotClick={(hour) => {
            setSessTime(`${String(hour).padStart(2, "0")}:00`);
            setSelectedSessId(null);
          }}
          rightPanel={
            <>
              {selectedSession && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {selectedSession.date} · {selectedSession.timeSlot} ·{" "}
                        {selectedSession.format}
                      </p>
                      <h3 className="text-base font-bold text-foreground mt-0.5">
                        {selectedSession.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.deleteSession(selectedSession.id);
                        setSelectedSessId(null);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus sesi"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="text-xs space-y-1.5 border-t border-border/60 pt-3">
                    <p className="text-muted-foreground">
                      Topik Kebijakan:{" "}
                      <span className="text-foreground font-medium">
                        {selectedSession.policyTopic}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Lokasi / Tautan:{" "}
                      <span className="text-foreground font-medium">
                        {selectedSession.locationOrLink || "—"}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Peserta Sasaran:{" "}
                      <span className="text-foreground">
                        {selectedSession.targetParticipants || "—"}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.toggleSessionDone(selectedSession.id)}
                    className="w-full py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                  >
                    {selectedSession.done
                      ? "Tandai Belum Terlaksana"
                      : "Tandai Sesi Selesai"}
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!sessTitle.trim()) return;
                  const item: ConsultationSession = {
                    id: uid("cons"),
                    date: sessDate,
                    timeSlot: sessTime,
                    title: sessTitle.trim(),
                    format: sessFormat,
                    policyTopic: sessTopic.trim() || "Kebijakan Umum",
                    locationOrLink: sessLoc.trim(),
                    targetParticipants: sessParticipants.trim(),
                    done: false,
                  };
                  store.addSession(item);
                  setSelectedSessId(item.id);
                  setSessTitle("");
                  setSessTopic("");
                  setSessLoc("");
                  setSessParticipants("");
                  setNotice("Agenda konsultasi publik berhasil dijadwalkan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Jadwalkan Sesi Konsultasi Publik ({sessDate})
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Sesi / Kampanye
                  </label>
                  <input
                    type="text"
                    value={sessTitle}
                    onChange={(e) => setSessTitle(e.target.value)}
                    placeholder="Contoh: Uji Publik Rancangan Perda Ruang Terbuka"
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
                      value={sessTime}
                      onChange={(e) => setSessTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Format Sesi
                    </label>
                    <select
                      value={sessFormat}
                      onChange={(e) =>
                        setSessFormat(
                          e.target.value as ConsultationSession["format"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Dengar Pendapat (RDP)">
                        Dengar Pendapat (RDP)
                      </option>
                      <option value="FGD Publik">FGD Publik</option>
                      <option value="Konsultasi Daring">
                        Konsultasi Daring
                      </option>
                      <option value="Forum Warga">Forum Warga</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Topik Kebijakan
                  </label>
                  <input
                    type="text"
                    value={sessTopic}
                    onChange={(e) => setSessTopic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Lokasi / Tautan Rapat
                  </label>
                  <input
                    type="text"
                    value={sessLoc}
                    onChange={(e) => setSessLoc(e.target.value)}
                    placeholder="Balai Warga / Tautan Video Conference"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Kelompok Peserta Sasaran
                  </label>
                  <input
                    type="text"
                    value={sessParticipants}
                    onChange={(e) => setSessParticipants(e.target.value)}
                    placeholder="Perwakilan warga, akademisi, asosiasi UMKM"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Sesi Konsultasi
                </button>
              </form>
            </>
          }
        />
      )}

      {/* ================================================================= */}
      {/* TAB 2: PUBLIC SUBMISSION REGISTER (T03 Master-Detail)             */}
      {/* ================================================================= */}
      {activeTab === "public-submission-register" && (
        <T03MasterDetailShell
          items={filteredSubmissions}
          selectedId={selectedSubId}
          onSelect={(id) => {
            setIsCreatingSub(false);
            setSelectedSubId(id);
          }}
          searchQuery={subSearch}
          onSearchChange={setSubSearch}
          searchPlaceholder="Cari nama pengusul, organisasi, topik kebijakan, atau ringkasan..."
          filterSlot={
            <select
              value={subFilterStance}
              onChange={(e) => setSubFilterStance(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Sikap</option>
              <option value="Mendukung">Mendukung</option>
              <option value="Netral / Masukan">Netral / Masukan</option>
              <option value="Keberatan">Keberatan</option>
            </select>
          }
          onNewClick={() => {
            setIsCreatingSub(true);
            setSelectedSubId(null);
          }}
          newLabel="Catat Masukan Publik"
          emptyTitle="Belum ada masukan tertulis publik tercatat"
          emptyDesc="Dokumentasikan aspirasi, surat tanggapan, dan usulan perubahan dari warga atau organisasi masyarakat."
          renderRow={(s) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {s.senderName} · {s.policyTopic}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {s.submittedDate} · {s.organization} · {s.stance}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {s.followUpStatus}
              </span>
            </div>
          )}
          renderInspector={(s) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {s.submittedDate} · {s.stance}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {s.senderName}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {s.organization} · Topik: {s.policyTopic}
                </p>
              </div>
              <div className="space-y-3 text-xs border-t border-border/60 pt-3">
                <div>
                  <label className="block text-muted-foreground mb-1">
                    Status Tindak Lanjut
                  </label>
                  <select
                    value={s.followUpStatus}
                    onChange={(e) =>
                      store.upsertSubmission({
                        ...s,
                        followUpStatus: e.target
                          .value as PublicSubmission["followUpStatus"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    <option value="Diterima">Diterima</option>
                    <option value="Dikaji">Dikaji</option>
                    <option value="Diakomodasi">Diakomodasi</option>
                    <option value="Dijawab">Dijawab</option>
                  </select>
                </div>
                <div>
                  <p className="text-muted-foreground">Ringkasan Masukan</p>
                  <p className="text-foreground mt-0.5 whitespace-pre-wrap leading-relaxed">
                    {s.summary}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  store.deleteSubmission(s.id);
                  setSelectedSubId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Masukan
              </button>
            </div>
          )}
          isCreating={isCreatingSub}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subSender.trim() || !subSummary.trim()) return;
                const item: PublicSubmission = {
                  id: uid("sub"),
                  submittedDate: subDate,
                  senderName: subSender.trim(),
                  organization: subOrg.trim() || "Perorangan / Warga",
                  policyTopic: subTopic.trim() || "Kebijakan Umum",
                  stance: subStance,
                  summary: subSummary.trim(),
                  followUpStatus: "Diterima",
                };
                store.upsertSubmission(item);
                setSubSender("");
                setSubOrg("");
                setSubTopic("");
                setSubSummary("");
                setIsCreatingSub(false);
                setSelectedSubId(item.id);
                setNotice("Masukan publik berhasil dicatat ke registri.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Masukan Tertulis Publik
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Tanggal Masuk
                  </label>
                  <input
                    type="date"
                    value={subDate}
                    onChange={(e) => setSubDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Sikap Masukan
                  </label>
                  <select
                    value={subStance}
                    onChange={(e) =>
                      setSubStance(e.target.value as PublicSubmission["stance"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Mendukung">Mendukung</option>
                    <option value="Netral / Masukan">Netral / Masukan</option>
                    <option value="Keberatan">Keberatan</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Nama Pengusul
                  </label>
                  <input
                    type="text"
                    value={subSender}
                    onChange={(e) => setSubSender(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Organisasi / Komunitas
                  </label>
                  <input
                    type="text"
                    value={subOrg}
                    onChange={(e) => setSubOrg(e.target.value)}
                    placeholder="Perorangan / Asosiasi"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Topik Rancangan Kebijakan
                </label>
                <input
                  type="text"
                  value={subTopic}
                  onChange={(e) => setSubTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  Substansi Masukan / Usulan Revisi
                </label>
                <textarea
                  rows={3}
                  value={subSummary}
                  onChange={(e) => setSubSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Masukan
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingSub(false)}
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
      {/* TAB 3: PUBLIC SENTIMENT ANALYTICS (T01 Sentiment Dashboard)       */}
      {/* ================================================================= */}
      {activeTab === "public-sentiment-analytics" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Total Sampel Opini",
                value: `${sentimentMetrics.total.toLocaleString("id-ID")}`,
                sublabel: `${store.sentiments.length} catatan observasi`,
              },
              {
                label: "Sentimen Positif",
                value: `${sentimentMetrics.pos.toLocaleString("id-ID")}`,
                tone: sentimentMetrics.pos > 0 ? "positive" : "default",
              },
              {
                label: "Sentimen Netral",
                value: `${sentimentMetrics.neu.toLocaleString("id-ID")}`,
              },
              {
                label: "Sentimen Negatif",
                value: `${sentimentMetrics.neg.toLocaleString("id-ID")}`,
                tone: sentimentMetrics.neg > 0 ? "danger" : "default",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <T01SvgBarChart
                  title="Volume Observasi per Kanal"
                  subtitle="Berdasarkan sampel sentimen yang Anda catat."
                  bars={sentimentChannelBars}
                  emptyLabel="Catat observasi sentimen media atau forum publik di panel kanan."
                />
                <T01SvgDonutChart
                  title="Rasio Sentimen Positif"
                  pct={sentimentMetrics.posPct}
                  centerLabel="Positif"
                  legend={[
                    { label: "Positif", value: `${sentimentMetrics.pos}` },
                    { label: "Netral", value: `${sentimentMetrics.neu}` },
                    { label: "Negatif", value: `${sentimentMetrics.neg}` },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Log Observasi Sentimen ({store.sentiments.length})
                  </h2>
                </div>
                {store.sentiments.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada observasi sentimen tercatat.
                  </div>
                ) : (
                  <div className="divide-y divide-border/70">
                    {store.sentiments.map((s) => (
                      <div
                        key={s.id}
                        className="p-4 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-foreground">
                            {s.topic} · {s.polarity}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {s.date} · {s.channel} · {s.sampleCount} sampel
                          </p>
                          {s.summary && (
                            <p className="text-xs text-muted-foreground pt-1">
                              {s.summary}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => store.deleteSentiment(s.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          aria-label="Hapus observasi"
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
                  if (!sentTopic.trim()) return;
                  store.addSentiment({
                    id: uid("sent"),
                    date: todayIso(),
                    topic: sentTopic.trim(),
                    channel: sentChannel,
                    polarity: sentPolarity,
                    sampleCount: Math.max(1, Number(sentCount) || 1),
                    summary: sentSummary.trim(),
                  });
                  setSentTopic("");
                  setSentCount("1");
                  setSentSummary("");
                  setNotice("Observasi sentimen publik berhasil dicatat.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Observasi Sentimen Publik
                </h2>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Isu / Topik Kebijakan
                  </label>
                  <input
                    type="text"
                    value={sentTopic}
                    onChange={(e) => setSentTopic(e.target.value)}
                    placeholder="Contoh: Layanan Parkir Digital Wilayah"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Kanal Sumber
                    </label>
                    <select
                      value={sentChannel}
                      onChange={(e) =>
                        setSentChannel(
                          e.target.value as SentimentObservation["channel"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Media Sosial">Media Sosial</option>
                      <option value="Media Massa">Media Massa</option>
                      <option value="Forum Tatap Muka">Forum Tatap Muka</option>
                      <option value="Kanal Aduan">Kanal Aduan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Polaritas
                    </label>
                    <select
                      value={sentPolarity}
                      onChange={(e) =>
                        setSentPolarity(
                          e.target.value as SentimentObservation["polarity"]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    >
                      <option value="Positif">Positif</option>
                      <option value="Netral">Netral</option>
                      <option value="Negatif">Negatif</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Jumlah Sampel / Mention
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={sentCount}
                    onChange={(e) => setSentCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Ringkasan Narasi Utama
                  </label>
                  <textarea
                    rows={3}
                    value={sentSummary}
                    onChange={(e) => setSentSummary(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Observasi
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: PUBLIC OPINION TRENDS (T01 + T08 Trend Ledger)             */}
      {/* ================================================================= */}
      {activeTab === "public-opinion-trends" && (
        <div className="space-y-6">
          <T01KpiStrip
            items={[
              {
                label: "Periode Survei Tercatat",
                value: `${store.opinionTrends.length}`,
                sublabel: `${uniqueRegions.length} wilayah terdata`,
              },
              {
                label: "Rata-rata Dukungan",
                value:
                  filteredTrends.length > 0
                    ? `${Math.round(
                        filteredTrends.reduce(
                          (s, t) => s + t.approvalPct,
                          0
                        ) / filteredTrends.length
                      )}%`
                    : "—",
                tone: "positive",
              },
              {
                label: "Total Responden",
                value: `${filteredTrends
                  .reduce((s, t) => s + t.respondents, 0)
                  .toLocaleString("id-ID")}`,
              },
              {
                label: "Pengukuran Terbaru",
                value: filteredTrends[0]?.period ?? "—",
                sublabel: filteredTrends[0]?.region ?? "Belum ada data",
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <T01SvgBarChart
                title="Tren Tingkat Persetujuan Publik (%)"
                subtitle="6 periode terakhir dihitung murni dari input survei Anda."
                bars={trendPeriodBars}
                emptyLabel="Catat hasil jajak pendapat bulanan di panel kanan untuk menampilkan grafik tren persepsi."
              />

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border/70">
                  <h2 className="text-sm font-semibold text-foreground">
                    Buku Besar Tren Persepsi ({filteredTrends.length})
                  </h2>
                  <select
                    value={trendFilterRegion}
                    onChange={(e) => setTrendFilterRegion(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="ALL">Semua Wilayah</option>
                    {uniqueRegions.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredTrends.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Belum ada catatan tren opini publik.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/35 text-muted-foreground border-b border-border/70">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Periode</th>
                          <th className="px-4 py-2.5 font-medium">
                            Wilayah &amp; Topik
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Responden
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Dukungan
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredTrends.map((t) => (
                          <tr key={t.id} className="hover:bg-muted/25">
                            <td className="px-4 py-3 tabular-nums text-muted-foreground">
                              {t.period}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-foreground">
                                {t.region} · {t.topic}
                              </p>
                              {t.notes && (
                                <p className="text-[11px] text-muted-foreground">
                                  {t.notes}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {t.respondents.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">
                              {t.approvalPct}%
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => store.deleteOpinionTrend(t.id)}
                                className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                                aria-label="Hapus tren"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/25 border-t border-border font-semibold text-xs">
                        <tr>
                          <td colSpan={2} className="px-4 py-2.5 text-muted-foreground">
                            Rata-rata Terfilter ({filteredTrends.length} periode)
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">
                            {filteredTrends
                              .reduce((s, t) => s + t.respondents, 0)
                              .toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">
                            {Math.round(
                              filteredTrends.reduce(
                                (s, t) => s + t.approvalPct,
                                0
                              ) / filteredTrends.length
                            )}
                            %
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!trendTopic.trim()) return;
                  store.addOpinionTrend({
                    id: uid("trend"),
                    period: trendPeriod,
                    region: trendRegion.trim() || "Nasional / Umum",
                    topic: trendTopic.trim(),
                    approvalPct: Math.min(
                      100,
                      Math.max(0, Number(trendApproval) || 0)
                    ),
                    respondents: Math.max(1, Number(trendRespondents) || 1),
                    notes: trendNotes.trim(),
                  });
                  setTrendTopic("");
                  setTrendApproval("");
                  setTrendRespondents("");
                  setTrendNotes("");
                  setNotice("Data tren opini publik berhasil disimpan.");
                }}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold text-foreground">
                  Catat Pengukuran Tren Opini Publik
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Periode Bulan
                    </label>
                    <input
                      type="month"
                      value={trendPeriod}
                      onChange={(e) => setTrendPeriod(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Wilayah
                    </label>
                    <input
                      type="text"
                      value={trendRegion}
                      onChange={(e) => setTrendRegion(e.target.value)}
                      placeholder="Kota / Kecamatan"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Topik Kebijakan
                  </label>
                  <input
                    type="text"
                    value={trendTopic}
                    onChange={(e) => setTrendTopic(e.target.value)}
                    placeholder="Contoh: Kualitas Transportasi Publik"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Tingkat Dukungan (0-100%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={trendApproval}
                      onChange={(e) => setTrendApproval(e.target.value)}
                      placeholder="74"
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
                      value={trendRespondents}
                      onChange={(e) => setTrendRespondents(e.target.value)}
                      placeholder="250"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">
                    Catatan Metodologi / Konteks
                  </label>
                  <input
                    type="text"
                    value={trendNotes}
                    onChange={(e) => setTrendNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Titik Tren
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

export default PublicEngagementSuiteApp;
