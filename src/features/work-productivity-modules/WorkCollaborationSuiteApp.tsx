import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, ArrowRight, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T03MasterDetailShell,
  T29ConfigShell,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkCollaborationTab =
  | "team-responsibility-matrix"
  | "team-handover-workflow"
  | "team-activity-log"
  | "meeting-agenda-builder"
  | "meeting-reminder-automation"
  | "meeting-minutes-template"
  | "decision-matrix"
  | "decision-brief-template";

interface RaciRow {
  id: string;
  deliverable: string;
  responsible: string;
  accountable: string;
  consulted: string;
  informed: string;
}

type HandoverStage = "Persiapan" | "Briefing" | "Verifikasi Akses" | "Selesai";

interface HandoverItem {
  id: string;
  topic: string;
  fromPerson: string;
  toPerson: string;
  targetDate: string;
  stage: HandoverStage;
  notes: string;
}

interface TeamActivityRecord {
  id: string;
  date: string;
  actor: string;
  category: "Koordinasi" | "Keputusan" | "Rilis" | "Pembaruan";
  summary: string;
  details: string;
}

interface AgendaTopicItem {
  id: string;
  meetingTitle: string;
  topic: string;
  presenter: string;
  minutes: number;
  outcomeGoal: string;
}

interface MeetingReminderRule {
  id: string;
  ruleName: string;
  leadTime: "15 Menit Sebelum" | "1 Jam Sebelum" | "H-1 Pra-Baca Agenda";
  channel: "Kalender" | "Email" | "Pesan Tim";
  enabled: boolean;
}

interface CollabDocument {
  id: string;
  kind: "minutes" | "decision-brief";
  title: string;
  date: string;
  participants: string;
  body: string;
}

interface DecisionOptionRow {
  id: string;
  decisionTopic: string;
  optionName: string;
  impactScore: number; // 1-5
  feasibilityScore: number; // 1-5
  costScore: number; // 1-5 (5 = paling efisien)
  notes: string;
}

interface WorkCollaborationState {
  raciRows: RaciRow[];
  handovers: HandoverItem[];
  activities: TeamActivityRecord[];
  agendas: AgendaTopicItem[];
  meetingReminders: MeetingReminderRule[];
  documents: CollabDocument[];
  decisionOptions: DecisionOptionRow[];

  addRaci: (row: RaciRow) => void;
  deleteRaci: (id: string) => void;

  addHandover: (item: HandoverItem) => void;
  advanceHandover: (id: string, stage: HandoverStage) => void;
  deleteHandover: (id: string) => void;

  addActivity: (item: TeamActivityRecord) => void;
  deleteActivity: (id: string) => void;

  addAgenda: (item: AgendaTopicItem) => void;
  deleteAgenda: (id: string) => void;

  addMeetingReminder: (item: MeetingReminderRule) => void;
  toggleMeetingReminder: (id: string) => void;
  deleteMeetingReminder: (id: string) => void;

  upsertDocument: (doc: CollabDocument) => void;
  deleteDocument: (id: string) => void;

  addDecisionOption: (row: DecisionOptionRow) => void;
  deleteDecisionOption: (id: string) => void;
}

const useWorkCollaborationStore = create<WorkCollaborationState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      raciRows: [],
      handovers: [],
      activities: [],
      agendas: [],
      meetingReminders: [],
      documents: [],
      decisionOptions: [],

      addRaci: (row) => set((s) => ({ raciRows: [row, ...s.raciRows] })),
      deleteRaci: (id) =>
        set((s) => ({ raciRows: s.raciRows.filter((r) => r.id !== id) })),

      addHandover: (item) => set((s) => ({ handovers: [item, ...s.handovers] })),
      advanceHandover: (id, stage) =>
        set((s) => ({
          handovers: s.handovers.map((h) => (h.id === id ? { ...h, stage } : h)),
        })),
      deleteHandover: (id) =>
        set((s) => ({ handovers: s.handovers.filter((h) => h.id !== id) })),

      addActivity: (item) => set((s) => ({ activities: [item, ...s.activities] })),
      deleteActivity: (id) =>
        set((s) => ({ activities: s.activities.filter((a) => a.id !== id) })),

      addAgenda: (item) => set((s) => ({ agendas: [...s.agendas, item] })),
      deleteAgenda: (id) =>
        set((s) => ({ agendas: s.agendas.filter((a) => a.id !== id) })),

      addMeetingReminder: (item) =>
        set((s) => ({ meetingReminders: [item, ...s.meetingReminders] })),
      toggleMeetingReminder: (id) =>
        set((s) => ({
          meetingReminders: s.meetingReminders.map((m) =>
            m.id === id ? { ...m, enabled: !m.enabled } : m
          ),
        })),
      deleteMeetingReminder: (id) =>
        set((s) => ({
          meetingReminders: s.meetingReminders.filter((m) => m.id !== id),
        })),

      upsertDocument: (doc) =>
        set((s) => ({
          documents: s.documents.some((d) => d.id === doc.id)
            ? s.documents.map((d) => (d.id === doc.id ? doc : d))
            : [doc, ...s.documents],
        })),
      deleteDocument: (id) =>
        set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),

      addDecisionOption: (row) =>
        set((s) => ({ decisionOptions: [row, ...s.decisionOptions] })),
      deleteDecisionOption: (id) =>
        set((s) => ({
          decisionOptions: s.decisionOptions.filter((o) => o.id !== id),
        })),
    }),
    {
      name: "work_prod_collaboration_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const HANDOVER_STAGES: HandoverStage[] = [
  "Persiapan",
  "Briefing",
  "Verifikasi Akses",
  "Selesai",
];

const MINUTES_TEMPLATES = [
  {
    key: "weekly-sync",
    label: "Notulensi Rapat Mingguan Tim",
    title: "Notulensi Rapat Koordinasi Mingguan",
    body: [
      "1. Ringkasan Capaian Pekan Lalu",
      "- ...",
      "",
      "2. Prioritas Utama Pekan Ini",
      "- ...",
      "",
      "3. Kendala & Dukungan yang Dibutuhkan",
      "- ...",
      "",
      "4. Keputusan & Tindak Lanjut (Action Items)",
      "- [PIC] Tugas — Tenggat",
    ].join("\n"),
  },
  {
    key: "project-review",
    label: "Notulensi Evaluasi Proyek",
    title: "Notulensi Tinjauan Kemajuan Proyek",
    body: [
      "1. Status Milestone & Jadwal",
      "- ...",
      "",
      "2. Risiko & Perubahan Ruang Lingkup",
      "- ...",
      "",
      "3. Ketetapan Bersama & Langkah Berikutnya",
      "- ...",
    ].join("\n"),
  },
];

const DECISION_BRIEF_TEMPLATES = [
  {
    key: "exec-proposal",
    label: "Usulan Keputusan Eksekutif (1 Halaman)",
    title: "Decision Brief: Usulan Keputusan Strategis",
    body: [
      "1. Pertanyaan Keputusan",
      "Rumuskan keputusan spesifik yang memerlukan persetujuan.",
      "",
      "2. Konteks & Bukti Pendukung",
      "Ringkas data, biaya, dan latar belakang secara objektif.",
      "",
      "3. Perbandingan Opsi (Opsi A vs Opsi B)",
      "- Opsi A: Kelebihan / Risiko",
      "- Opsi B: Kelebihan / Risiko",
      "",
      "4. Rekomendasi & Langkah Eksekusi",
      "Sebutkan opsi yang direkomendasikan beserta rencana 30 hari pertama.",
    ].join("\n"),
  },
];

const TAB_META: Record<
  WorkCollaborationTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "team-responsibility-matrix": {
    title: "Team Responsibility Matrix",
    subtitle:
      "Tetapkan peran Responsible, Accountable, Consulted, dan Informed (RACI) pada setiap keluaran tim.",
    templateCode: "T03 RACI Matrix Table",
  },
  "team-handover-workflow": {
    title: "Team Handover Workflow",
    subtitle:
      "Kelola alur serah terima tanggung jawab pekerjaan antaranggota tim dari persiapan hingga akses terverifikasi.",
    templateCode: "T04 4-Stage Handover Board",
  },
  "team-activity-log": {
    title: "Team Activity Log",
    subtitle:
      "Rekam kronologi koordinasi, keputusan penting, dan pembaruan lintas tim yang mudah ditelusuri.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "meeting-agenda-builder": {
    title: "Meeting Agenda Builder",
    subtitle:
      "Susun topik rapat lengkap dengan pembawa materi, alokasi durasi menit, dan target hasil pembahasan.",
    templateCode: "T02 Structured Agenda Builder",
  },
  "meeting-reminder-automation": {
    title: "Meeting Reminder Automation",
    subtitle:
      "Atur pengingat otomatis sebelum rapat serta distribusi materi pra-baca bagi peserta.",
    templateCode: "T29 Automation Configuration",
  },
  "meeting-minutes-template": {
    title: "Meeting Minutes Template",
    subtitle:
      "Catat notulensi rapat dengan cepat menggunakan struktur baku yang dapat disalin atau diarsipkan.",
    templateCode: "T02 Document Editor",
  },
  "decision-matrix": {
    title: "Decision Matrix",
    subtitle:
      "Bandingkan opsi keputusan secara objektif berdasarkan skor Dampak, Kelayakan, dan Efisiensi Biaya.",
    templateCode: "T01 Weighted Scoring Tool",
  },
  "decision-brief-template": {
    title: "Decision Brief Template",
    subtitle:
      "Susun ringkasan usulan keputusan eksekutif yang padat, terstruktur, dan siap dibahas dalam forum.",
    templateCode: "T02 Document Editor",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkCollaborationSuiteAppProps {
  activeTab: WorkCollaborationTab;
  onChangeTab: (tab: WorkCollaborationTab) => void;
  onBackToHub: () => void;
}

export function WorkCollaborationSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkCollaborationSuiteAppProps) {
  const store = useWorkCollaborationStore();
  const [notice, setNotice] = useState<string | null>(null);

  // RACI
  const [raciDeliv, setRaciDeliv] = useState("");
  const [raciR, setRaciR] = useState("");
  const [raciA, setRaciA] = useState("");
  const [raciC, setRaciC] = useState("");
  const [raciI, setRaciI] = useState("");

  // Handover
  const [hoTopic, setHoTopic] = useState("");
  const [hoFrom, setHoFrom] = useState("");
  const [hoTo, setHoTo] = useState("");
  const [hoDate, setHoDate] = useState(todayIso());
  const [hoNotes, setHoNotes] = useState("");

  // Activity Log (T03)
  const [actSearch, setActSearch] = useState("");
  const [actCatFilter, setActCatFilter] = useState("ALL");
  const [selActId, setSelActId] = useState<string | null>(null);
  const [creatingAct, setCreatingAct] = useState(false);
  const [actActor, setActActor] = useState("");
  const [actCat, setActCat] = useState<TeamActivityRecord["category"]>("Koordinasi");
  const [actSum, setActSum] = useState("");
  const [actDet, setActDet] = useState("");

  // Agenda Builder
  const [agMeeting, setAgMeeting] = useState("");
  const [agTopic, setAgTopic] = useState("");
  const [agPres, setAgPres] = useState("");
  const [agMins, setAgMins] = useState("15");
  const [agGoal, setAgGoal] = useState("");

  // Meeting Reminders (T29)
  const [remSec, setRemSec] = useState("list");
  const [mrName, setMrName] = useState("");
  const [mrLead, setMrLead] =
    useState<MeetingReminderRule["leadTime"]>("15 Menit Sebelum");
  const [mrChan, setMrChan] =
    useState<MeetingReminderRule["channel"]>("Kalender");

  // Documents (Minutes + Decision Brief)
  const [selDocId, setSelDocId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState("");
  const [docDate, setDocDate] = useState(todayIso());
  const [docPart, setDocPart] = useState("");
  const [docBody, setDocBody] = useState("");
  const [copiedDoc, setCopiedDoc] = useState(false);

  // Decision Matrix
  const [dmTopic, setDmTopic] = useState("");
  const [dmOpt, setDmOpt] = useState("");
  const [dmImpact, setDmImpact] = useState(4);
  const [dmFeas, setDmFeas] = useState(4);
  const [dmCost, setDmCost] = useState(3);
  const [dmNotes, setDmNotes] = useState("");

  const minutesDocs = useMemo(
    () => store.documents.filter((d) => d.kind === "minutes"),
    [store.documents]
  );
  const briefDocs = useMemo(
    () => store.documents.filter((d) => d.kind === "decision-brief"),
    [store.documents]
  );

  const shellSections = useMemo(
    () => [
      {
        id: "team-responsibility-matrix",
        label: `RACI (${store.raciRows.length})`,
        active: activeTab === "team-responsibility-matrix",
        onSelect: () => onChangeTab("team-responsibility-matrix"),
      },
      {
        id: "team-handover-workflow",
        label: `Handover (${store.handovers.length})`,
        active: activeTab === "team-handover-workflow",
        onSelect: () => onChangeTab("team-handover-workflow"),
      },
      {
        id: "team-activity-log",
        label: `Activity (${store.activities.length})`,
        active: activeTab === "team-activity-log",
        onSelect: () => onChangeTab("team-activity-log"),
      },
      {
        id: "meeting-agenda-builder",
        label: `Agenda (${store.agendas.length})`,
        active: activeTab === "meeting-agenda-builder",
        onSelect: () => onChangeTab("meeting-agenda-builder"),
      },
      {
        id: "meeting-reminder-automation",
        label: `Reminders (${store.meetingReminders.length})`,
        active: activeTab === "meeting-reminder-automation",
        onSelect: () => onChangeTab("meeting-reminder-automation"),
      },
      {
        id: "meeting-minutes-template",
        label: `Minutes (${minutesDocs.length})`,
        active: activeTab === "meeting-minutes-template",
        onSelect: () => onChangeTab("meeting-minutes-template"),
      },
      {
        id: "decision-matrix",
        label: `Matrix (${store.decisionOptions.length})`,
        active: activeTab === "decision-matrix",
        onSelect: () => onChangeTab("decision-matrix"),
      },
      {
        id: "decision-brief-template",
        label: `Brief (${briefDocs.length})`,
        active: activeTab === "decision-brief-template",
        onSelect: () => onChangeTab("decision-brief-template"),
      },
    ],
    [
      activeTab,
      store.raciRows.length,
      store.handovers.length,
      store.activities.length,
      store.agendas.length,
      store.meetingReminders.length,
      minutesDocs.length,
      store.decisionOptions.length,
      briefDocs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "team-responsibility-matrix", label: "RACI", count: store.raciRows.length },
      { id: "team-handover-workflow", label: "Handover", count: store.handovers.length },
      { id: "team-activity-log", label: "Activity", count: store.activities.length },
      { id: "meeting-agenda-builder", label: "Agenda", count: store.agendas.length },
      { id: "meeting-reminder-automation", label: "Reminders" },
      { id: "meeting-minutes-template", label: "Minutes", count: minutesDocs.length },
      { id: "decision-matrix", label: "Decisions", count: store.decisionOptions.length },
      { id: "decision-brief-template", label: "Brief", count: briefDocs.length },
    ],
    [
      store.raciRows.length,
      store.handovers.length,
      store.activities.length,
      store.agendas.length,
      minutesDocs.length,
      store.decisionOptions.length,
      briefDocs.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      raciRows: store.raciRows,
      handovers: store.handovers,
      activities: store.activities,
      agendas: store.agendas,
      meetingReminders: store.meetingReminders,
      documents: store.documents,
      decisionOptions: store.decisionOptions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-collaboration-suite-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredActivities = useMemo(() => {
    const q = actSearch.trim().toLowerCase();
    return store.activities.filter((a) => {
      if (actCatFilter !== "ALL" && a.category !== actCatFilter) return false;
      if (!q) return true;
      return (
        a.summary.toLowerCase().includes(q) ||
        a.actor.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q)
      );
    });
  }, [store.activities, actSearch, actCatFilter]);

  const rankedOptions = useMemo(() => {
    return [...store.decisionOptions]
      .map((o) => ({
        ...o,
        weightedScore: Number(
          (o.impactScore * 0.45 + o.feasibilityScore * 0.35 + o.costScore * 0.2).toFixed(2)
        ),
      }))
      .sort((a, b) => b.weightedScore - a.weightedScore);
  }, [store.decisionOptions]);

  const totalAgendaMins = useMemo(
    () => store.agendas.reduce((s, a) => s + a.minutes, 0),
    [store.agendas]
  );

  const heading = TAB_META[activeTab];

  const renderDocEditor = (kind: "minutes" | "decision-brief") => {
    const list = kind === "minutes" ? minutesDocs : briefDocs;
    const templates =
      kind === "minutes" ? MINUTES_TEMPLATES : DECISION_BRIEF_TEMPLATES;
    const labelName = kind === "minutes" ? "Notulensi" : "Decision Brief";

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                {labelName} Tersimpan ({list.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelDocId(null);
                  setDocTitle("");
                  setDocDate(todayIso());
                  setDocPart("");
                  setDocBody("");
                }}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                + Baru
              </button>
            </div>
            {list.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Belum ada {labelName.toLowerCase()} tersimpan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {list.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => {
                      setSelDocId(d.id);
                      setDocTitle(d.title);
                      setDocDate(d.date);
                      setDocPart(d.participants);
                      setDocBody(d.body);
                    }}
                    className={`px-4 py-3 flex items-start justify-between gap-2 cursor-pointer ${
                      selDocId === d.id ? "bg-primary/8" : "hover:bg-muted/30"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {d.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {d.date} · {d.participants || "Tim"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        store.deleteDocument(d.id);
                        if (selDocId === d.id) setSelDocId(null);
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

          <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
            <h3 className="text-xs font-semibold text-foreground">Katalog Templat Publik</h3>
            {templates.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => {
                  setSelDocId(null);
                  setDocTitle(tpl.title);
                  setDocBody(tpl.body);
                  setNotice(`Templat "${tpl.label}" dimuat ke editor.`);
                }}
                className="w-full text-left px-3 py-2 rounded-xl border border-border/80 hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!docTitle.trim() || !docBody.trim()) return;
            const id = selDocId ?? uid("cdoc");
            store.upsertDocument({
              id,
              kind,
              title: docTitle.trim(),
              date: docDate,
              participants: docPart.trim() || "Tim",
              body: docBody.trim(),
            });
            setSelDocId(id);
            setNotice(`${labelName} berhasil disimpan.`);
          }}
          className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h2 className="text-sm font-semibold text-foreground">Editor {labelName}</h2>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`${docTitle}\n${docDate}\n\n${docBody}`);
                  setCopiedDoc(true);
                  setTimeout(() => setCopiedDoc(false), 1800);
                } catch {}
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted cursor-pointer"
            >
              {copiedDoc ? (
                <Check className="size-3.5 text-emerald-600" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copiedDoc ? "Tersalin" : "Salin Teks"}
            </button>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Judul Dokumen</label>
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Tanggal</label>
              <input
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Peserta / Pemangku Kepentingan
              </label>
              <input
                type="text"
                value={docPart}
                onChange={(e) => setDocPart(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Isi Dokumen</label>
            <textarea
              rows={11}
              value={docBody}
              onChange={(e) => setDocBody(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm leading-relaxed"
              required
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Simpan {labelName}
            </button>
          </div>
        </form>
      </div>
    );
  };

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkCollaborationTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Productivity Workspace and Workflow Systems"
            aria-label="Kembali ke Productivity Workspace and Workflow Systems"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Collaboration Suite"
            aria-label="Ekspor JSON Collaboration Suite"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Collaboration"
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

      {/* TAB 1: RACI MATRIX */}
      {activeTab === "team-responsibility-matrix" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70">
              <h2 className="text-sm font-semibold text-foreground">
                Matriks Tanggung Jawab RACI ({store.raciRows.length})
              </h2>
            </div>
            {store.raciRows.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada baris RACI tercatat. Tambahkan peran untuk tiap deliverable di panel kanan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/30 border-b border-border/70 text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Deliverable / Aktivitas</th>
                      <th className="px-3 py-2.5 font-semibold">R (Responsible)</th>
                      <th className="px-3 py-2.5 font-semibold">A (Accountable)</th>
                      <th className="px-3 py-2.5 font-semibold">C (Consulted)</th>
                      <th className="px-3 py-2.5 font-semibold">I (Informed)</th>
                      <th className="px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {store.raciRows.map((r) => (
                      <tr key={r.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-semibold text-foreground">{r.deliverable}</td>
                        <td className="px-3 py-3 text-foreground">{r.responsible || "—"}</td>
                        <td className="px-3 py-3 text-foreground">{r.accountable || "—"}</td>
                        <td className="px-3 py-3 text-muted-foreground">{r.consulted || "—"}</td>
                        <td className="px-3 py-3 text-muted-foreground">{r.informed || "—"}</td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => store.deleteRaci(r.id)}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Hapus baris RACI"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!raciDeliv.trim()) return;
                store.addRaci({
                  id: uid("raci"),
                  deliverable: raciDeliv.trim(),
                  responsible: raciR.trim(),
                  accountable: raciA.trim(),
                  consulted: raciC.trim(),
                  informed: raciI.trim(),
                });
                setRaciDeliv("");
                setRaciR("");
                setRaciA("");
                setRaciC("");
                setRaciI("");
                setNotice("Baris RACI ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Baris RACI</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Deliverable / Tugas</label>
                <input
                  type="text"
                  value={raciDeliv}
                  onChange={(e) => setRaciDeliv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Responsible (R)</label>
                  <input
                    type="text"
                    value={raciR}
                    onChange={(e) => setRaciR(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Accountable (A)</label>
                  <input
                    type="text"
                    value={raciA}
                    onChange={(e) => setRaciA(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Consulted (C)</label>
                  <input
                    type="text"
                    value={raciC}
                    onChange={(e) => setRaciC(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Informed (I)</label>
                  <input
                    type="text"
                    value={raciI}
                    onChange={(e) => setRaciI(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan RACI
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 2: TEAM HANDOVER WORKFLOW */}
      {activeTab === "team-handover-workflow" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HANDOVER_STAGES.map((stage, idx) => {
              const list = store.handovers.filter((h) => h.stage === stage);
              const nextStage = HANDOVER_STAGES[idx + 1];
              return (
                <section
                  key={stage}
                  className="rounded-2xl border border-border bg-card p-3.5 space-y-3 min-h-[250px]"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-bold text-foreground">{stage}</h2>
                    <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-8 text-center">Kosong</p>
                  ) : (
                    <div className="space-y-2.5">
                      {list.map((h) => (
                        <div
                          key={h.id}
                          className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">{h.topic}</p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {h.fromPerson} → {h.toPerson} · {h.targetDate}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => store.deleteHandover(h.id)}
                              className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                              aria-label="Hapus handover"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => store.advanceHandover(h.id, nextStage)}
                              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-border text-[11px] font-medium hover:bg-muted cursor-pointer"
                            >
                              Lanjut: {nextStage}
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
                if (!hoTopic.trim()) return;
                store.addHandover({
                  id: uid("ho"),
                  topic: hoTopic.trim(),
                  fromPerson: hoFrom.trim() || "PIC Lama",
                  toPerson: hoTo.trim() || "PIC Baru",
                  targetDate: hoDate,
                  stage: "Persiapan",
                  notes: hoNotes.trim(),
                });
                setHoTopic("");
                setHoFrom("");
                setHoTo("");
                setHoNotes("");
                setNotice("Item serah terima ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Buat Serah Terima</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Lingkup Pekerjaan</label>
                <input
                  type="text"
                  value={hoTopic}
                  onChange={(e) => setHoTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Dari</label>
                  <input
                    type="text"
                    value={hoFrom}
                    onChange={(e) => setHoFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kepada</label>
                  <input
                    type="text"
                    value={hoTo}
                    onChange={(e) => setHoTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Target Tanggal</label>
                <input
                  type="date"
                  value={hoDate}
                  onChange={(e) => setHoDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Handover
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 3: TEAM ACTIVITY LOG (T03) */}
      {activeTab === "team-activity-log" && (
        <T03MasterDetailShell
          items={filteredActivities}
          selectedId={selActId}
          onSelect={(id) => {
            setCreatingAct(false);
            setSelActId(id);
          }}
          searchQuery={actSearch}
          onSearchChange={setActSearch}
          searchPlaceholder="Cari aktivitas, pelaksana, atau catatan..."
          filterSlot={
            <select
              value={actCatFilter}
              onChange={(e) => setActCatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="Koordinasi">Koordinasi</option>
              <option value="Keputusan">Keputusan</option>
              <option value="Rilis">Rilis</option>
              <option value="Pembaruan">Pembaruan</option>
            </select>
          }
          onNewClick={() => {
            setCreatingAct(true);
            setSelActId(null);
          }}
          newLabel="Catat Aktivitas"
          emptyTitle="Belum ada catatan aktivitas tim"
          emptyDesc="Rekam koordinasi lintas anggota, keputusan cepat, dan pembaruan progres tim."
          renderRow={(a) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{a.summary}</p>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {a.date} · {a.actor} · {a.category}
                </p>
              </div>
            </div>
          )}
          renderInspector={(a) => (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {a.date} · {a.category} · {a.actor}
                </p>
                <h3 className="text-lg font-bold text-foreground mt-0.5">{a.summary}</h3>
              </div>
              {a.details && (
                <p className="text-xs text-foreground border-t border-border/60 pt-3 whitespace-pre-wrap">
                  {a.details}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  store.deleteActivity(a.id);
                  setSelActId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Hapus Log
              </button>
            </div>
          )}
          isCreating={creatingAct}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!actSum.trim()) return;
                const item: TeamActivityRecord = {
                  id: uid("act"),
                  date: todayIso(),
                  actor: actActor.trim() || "Tim",
                  category: actCat,
                  summary: actSum.trim(),
                  details: actDet.trim(),
                };
                store.addActivity(item);
                setActSum("");
                setActDet("");
                setCreatingAct(false);
                setSelActId(item.id);
                setNotice("Log aktivitas tim dicatat.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Catat Aktivitas Tim</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Ringkasan Aktivitas</label>
                <input
                  type="text"
                  value={actSum}
                  onChange={(e) => setActSum(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pelaksana</label>
                  <input
                    type="text"
                    value={actActor}
                    onChange={(e) => setActActor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kategori</label>
                  <select
                    value={actCat}
                    onChange={(e) =>
                      setActCat(e.target.value as TeamActivityRecord["category"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Koordinasi">Koordinasi</option>
                    <option value="Keputusan">Keputusan</option>
                    <option value="Rilis">Rilis</option>
                    <option value="Pembaruan">Pembaruan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Rincian</label>
                <textarea
                  rows={3}
                  value={actDet}
                  onChange={(e) => setActDet(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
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
                  onClick={() => setCreatingAct(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: MEETING AGENDA BUILDER */}
      {activeTab === "meeting-agenda-builder" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Susunan Agenda Rapat ({store.agendas.length} topik)
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                Total Durasi: {totalAgendaMins} menit
              </span>
            </div>
            {store.agendas.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada topik agenda tersusun. Tambahkan topik rapat di panel kanan.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.agendas.map((ag, idx) => (
                  <div
                    key={ag.id}
                    className="p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground tabular-nums">
                        {idx + 1}. {ag.topic} · {ag.minutes} menit
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {ag.meetingTitle} · Pembawa: {ag.presenter}
                        {ag.outcomeGoal ? ` · Target: ${ag.outcomeGoal}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteAgenda(ag.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus topik"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!agTopic.trim()) return;
                store.addAgenda({
                  id: uid("ag"),
                  meetingTitle: agMeeting.trim() || "Rapat Koordinasi",
                  topic: agTopic.trim(),
                  presenter: agPres.trim() || "Fasilitator",
                  minutes: Math.max(5, Number(agMins) || 15),
                  outcomeGoal: agGoal.trim(),
                });
                setAgTopic("");
                setAgGoal("");
                setNotice("Topik agenda ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Topik Agenda</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Rapat</label>
                <input
                  type="text"
                  value={agMeeting}
                  onChange={(e) => setAgMeeting(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Topik Bahasan</label>
                <input
                  type="text"
                  value={agTopic}
                  onChange={(e) => setAgTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Pembawa Materi</label>
                  <input
                    type="text"
                    value={agPres}
                    onChange={(e) => setAgPres(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Durasi (menit)</label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={agMins}
                    onChange={(e) => setAgMins(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Target Hasil</label>
                <input
                  type="text"
                  value={agGoal}
                  onChange={(e) => setAgGoal(e.target.value)}
                  placeholder="Keputusan / Informasi / Diskusi"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Tambah Topik
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 5: MEETING REMINDER AUTOMATION (T29) */}
      {activeTab === "meeting-reminder-automation" && (
        <T29ConfigShell
          sections={[
            {
              id: "list",
              label: "Aturan Pengingat Rapat",
              desc: `${store.meetingReminders.filter((m) => m.enabled).length} aktif`,
            },
            {
              id: "new",
              label: "Tambah Aturan",
              desc: "Jadwalkan notifikasi & pra-baca",
            },
          ]}
          activeSectionId={remSec}
          onSelectSection={setRemSec}
        >
          {remSec === "list" ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-foreground">
                Aturan Pengingat Rapat ({store.meetingReminders.length})
              </h2>
              {store.meetingReminders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  Belum ada aturan pengingat rapat. Tambahkan aturan baru melalui panel kiri.
                </div>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                  {store.meetingReminders.map((m) => (
                    <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-foreground">{m.ruleName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {m.leadTime} · Kanal {m.channel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => store.toggleMeetingReminder(m.id)}
                          className={`px-3 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            m.enabled
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {m.enabled ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteMeetingReminder(m.id)}
                          className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                          aria-label="Hapus aturan"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!mrName.trim()) return;
                store.addMeetingReminder({
                  id: uid("mrem"),
                  ruleName: mrName.trim(),
                  leadTime: mrLead,
                  channel: mrChan,
                  enabled: true,
                });
                setMrName("");
                setRemSec("list");
                setNotice("Aturan pengingat rapat disimpan.");
              }}
              className="space-y-4"
            >
              <h2 className="text-sm font-semibold text-foreground">Buat Pengingat Rapat</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Aturan</label>
                <input
                  type="text"
                  value={mrName}
                  onChange={(e) => setMrName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Waktu Kirim</label>
                  <select
                    value={mrLead}
                    onChange={(e) =>
                      setMrLead(e.target.value as MeetingReminderRule["leadTime"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="15 Menit Sebelum">15 Menit Sebelum</option>
                    <option value="1 Jam Sebelum">1 Jam Sebelum</option>
                    <option value="H-1 Pra-Baca Agenda">H-1 Pra-Baca Agenda</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Kanal</label>
                  <select
                    value={mrChan}
                    onChange={(e) =>
                      setMrChan(e.target.value as MeetingReminderRule["channel"])
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Kalender">Kalender</option>
                    <option value="Email">Email</option>
                    <option value="Pesan Tim">Pesan Tim</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Aturan
              </button>
            </form>
          )}
        </T29ConfigShell>
      )}

      {/* TAB 6: MEETING MINUTES TEMPLATE */}
      {activeTab === "meeting-minutes-template" && renderDocEditor("minutes")}

      {/* TAB 7: DECISION MATRIX */}
      {activeTab === "decision-matrix" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Peringkat Opsi Keputusan ({rankedOptions.length})
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Bobot: Dampak 45% · Kelayakan 35% · Efisiensi 20%
              </span>
            </div>
            {rankedOptions.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada opsi keputusan dievaluasi. Tambahkan opsi pada panel kanan untuk menghitung peringkat terbobot.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {rankedOptions.map((o, idx) => (
                  <div
                    key={o.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        #{idx + 1} · {o.optionName}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        Topik {o.decisionTopic} · Dampak {o.impactScore}/5 · Kelayakan{" "}
                        {o.feasibilityScore}/5 · Efisiensi {o.costScore}/5
                      </p>
                      {o.notes && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">{o.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold text-primary tabular-nums">
                        {o.weightedScore.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => store.deleteDecisionOption(o.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus opsi"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dmOpt.trim()) return;
                store.addDecisionOption({
                  id: uid("opt"),
                  decisionTopic: dmTopic.trim() || "Keputusan Umum",
                  optionName: dmOpt.trim(),
                  impactScore: dmImpact,
                  feasibilityScore: dmFeas,
                  costScore: dmCost,
                  notes: dmNotes.trim(),
                });
                setDmOpt("");
                setDmNotes("");
                setNotice("Opsi ditambahkan ke matriks keputusan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Evaluasi Opsi Keputusan</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Topik Keputusan</label>
                <input
                  type="text"
                  value={dmTopic}
                  onChange={(e) => setDmTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Nama Opsi</label>
                <input
                  type="text"
                  value={dmOpt}
                  onChange={(e) => setDmOpt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                  Dampak Strategis ({dmImpact}/5)
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={dmImpact}
                  onChange={(e) => setDmImpact(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                  Kelayakan Eksekusi ({dmFeas}/5)
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={dmFeas}
                  onChange={(e) => setDmFeas(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1 tabular-nums">
                  Efisiensi Biaya ({dmCost}/5)
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={dmCost}
                  onChange={(e) => setDmCost(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan</label>
                <input
                  type="text"
                  value={dmNotes}
                  onChange={(e) => setDmNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Hitung &amp; Simpan Opsi
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 8: DECISION BRIEF TEMPLATE */}
      {activeTab === "decision-brief-template" && renderDocEditor("decision-brief")}
    </div>
  );
}

export default WorkCollaborationSuiteApp;
