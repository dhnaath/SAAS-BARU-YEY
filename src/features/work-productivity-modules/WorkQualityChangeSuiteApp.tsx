import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import {
  T01SvgDonutChart,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WorkQualityChangeTab =
  | "quality-inspection-checklist"
  | "quality-standards-guide"
  | "change-request-form"
  | "change-approval-workflow";

interface QualityInspectionItem {
  id: string;
  area: string;
  checkpoint: string;
  inspector: string;
  checkedDate: string;
  passed: boolean;
  notes: string;
}

type ChangeStage =
  | "Diajukan"
  | "Tinjauan Dampak"
  | "Disetujui CAB"
  | "Diimplementasikan";

interface ChangeRequestRecord {
  id: string;
  title: string;
  requester: string;
  changeType: "Lingkup Proyek" | "Sistem / Teknis" | "SOP / Proses" | "Jadwal / Biaya";
  impactLevel: "Tinggi" | "Sedang" | "Rendah";
  justification: string;
  rollbackPlan: string;
  submittedDate: string;
  stage: ChangeStage;
}

interface WorkQualityChangeState {
  inspections: QualityInspectionItem[];
  completedStandardIds: string[];
  changeRequests: ChangeRequestRecord[];

  addInspection: (item: QualityInspectionItem) => void;
  toggleInspection: (id: string) => void;
  deleteInspection: (id: string) => void;

  toggleStandardComplete: (id: string) => void;

  addChangeRequest: (item: ChangeRequestRecord) => void;
  advanceChangeRequest: (id: string, stage: ChangeStage) => void;
  deleteChangeRequest: (id: string) => void;
}

const useWorkQualityChangeStore = create<WorkQualityChangeState>()(
  persist(
    (set) => ({
      // Strictly empty user defaults per AGENTS.md
      inspections: [],
      completedStandardIds: [],
      changeRequests: [],

      addInspection: (item) =>
        set((s) => ({ inspections: [item, ...s.inspections] })),
      toggleInspection: (id) =>
        set((s) => ({
          inspections: s.inspections.map((i) =>
            i.id === id ? { ...i, passed: !i.passed } : i
          ),
        })),
      deleteInspection: (id) =>
        set((s) => ({
          inspections: s.inspections.filter((i) => i.id !== id),
        })),

      toggleStandardComplete: (id) =>
        set((s) => ({
          completedStandardIds: s.completedStandardIds.includes(id)
            ? s.completedStandardIds.filter((x) => x !== id)
            : [...s.completedStandardIds, id],
        })),

      addChangeRequest: (item) =>
        set((s) => ({ changeRequests: [item, ...s.changeRequests] })),
      advanceChangeRequest: (id, stage) =>
        set((s) => ({
          changeRequests: s.changeRequests.map((c) =>
            c.id === id ? { ...c, stage } : c
          ),
        })),
      deleteChangeRequest: (id) =>
        set((s) => ({
          changeRequests: s.changeRequests.filter((c) => c.id !== id),
        })),
    }),
    {
      name: "work_prod_quality_change_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const CHANGE_STAGES: ChangeStage[] = [
  "Diajukan",
  "Tinjauan Dampak",
  "Disetujui CAB",
  "Diimplementasikan",
];

// Public reference guide lessons for Quality Standards (not user data)
const QUALITY_LESSONS: T26LessonItem[] = [
  {
    id: "qa-1",
    category: "Prinsip Mutu",
    title: "Definisi Kelayakan Hasil Kerja (Definition of Done)",
    summary:
      "Standar kualitas yang efektif dimulai dari kesepakatan tertulis mengenai syarat minimum sebelum sebuah tugas atau deliverable dinyatakan selesai.",
    takeaway:
      "Pastikan setiap proyek memiliki minimal 4 kriteria verifikasi objektif yang dapat diperiksa oleh orang selain pembuatnya.",
    steps: [
      "Tuliskan kriteria hasil secara spesifik dan dapat diuji (ya/tidak).",
      "Sertakan verifikasi kelengkapan dokumentasi dan uji fungsi dasar.",
      "Gunakan tab Quality Inspection Checklist untuk mendokumentasikan pemeriksaan.",
    ],
  },
  {
    id: "qa-2",
    category: "Pencegahan Cacat",
    title: "Inspeksi Dini (Shift-Left Quality Control)",
    summary:
      "Menemukan ketidaksesuaian pada tahap desain atau draf awal jauh lebih murah daripada memperbaikinya setelah rilis ke pengguna akhir.",
    takeaway:
      "Lakukan tinjauan sejawat (peer review) singkat sebelum pekerjaan masuk tahap finalisasi.",
    steps: [
      "Periksa kesesuaian spesifikasi sebelum eksekusi penuh dimulai.",
      "Terapkan daftar periksa singkat pada titik tengah pengerjaan.",
      "Catat temuan berulang untuk memperbaiki templat kerja tim.",
    ],
  },
  {
    id: "qa-3",
    category: "Pengendalian Perubahan",
    title: "Disiplin Manajemen Perubahan Tanpa Mengorbankan Mutu",
    summary:
      "Perubahan lingkup atau teknis yang tidak tercatat adalah penyebab paling umum dari penurunan kualitas dan keterlambatan jadwal.",
    takeaway:
      "Setiap perubahan berdampak sedang atau tinggi wajib disertai rencana pemulihan (rollback plan) sebelum disetujui.",
    steps: [
      "Ajukan setiap perubahan melalui Change Request Form.",
      "Evaluasi dampak terhadap jadwal, biaya, dan risiko operasional.",
      "Verifikasi ulang hasil pasca-implementasi menggunakan daftar inspeksi mutu.",
    ],
  },
  {
    id: "qa-4",
    category: "Perbaikan Berkelanjutan",
    title: "Siklus PDCA (Plan-Do-Check-Act) dalam Operasional Tim",
    summary:
      "Kualitas bukan audit satu kali, melainkan kebiasaan perbaikan kecil yang terukur pada setiap akhir siklus kerja.",
    takeaway:
      "Pilih maksimal 1–2 perbaikan proses paling berdampak di setiap retrospektif agar benar-benar terlaksana.",
    steps: [
      "Plan: tetapkan target mutu yang terukur.",
      "Do: jalankan proses standar secara konsisten.",
      "Check: ukur tingkat kepatuhan inspeksi dan jumlah cacat.",
      "Act: perbarui SOP atau checklist berdasarkan data aktual.",
    ],
  },
];

const TAB_META: Record<
  WorkQualityChangeTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "quality-inspection-checklist": {
    title: "Quality Inspection Checklist",
    subtitle:
      "Periksa kepatuhan standar mutu operasional per area kerja dan pantau persentase kelulusan inspeksi.",
    templateCode: "T03 Inspection Checklist",
  },
  "quality-standards-guide": {
    title: "Quality Standards Guide",
    subtitle:
      "Panduan standar kualitas kerja, inspeksi dini, dan disiplin pengendalian perubahan berbasis siklus PDCA.",
    templateCode: "T26 Guide & Course Player",
  },
  "change-request-form": {
    title: "Change Request Form",
    subtitle:
      "Ajukan permintaan perubahan lingkup, sistem, atau proses lengkap dengan justifikasi dan rencana rollback.",
    templateCode: "T02 Structured Request Form",
  },
  "change-approval-workflow": {
    title: "Change Approval Workflow",
    subtitle:
      "Kendalikan setiap pengajuan perubahan dari tinjauan dampak hingga persetujuan CAB dan implementasi.",
    templateCode: "T04 4-Stage Change Board",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface WorkQualityChangeSuiteAppProps {
  activeTab: WorkQualityChangeTab;
  onChangeTab: (tab: WorkQualityChangeTab) => void;
  onBackToHub: () => void;
}

export function WorkQualityChangeSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WorkQualityChangeSuiteAppProps) {
  const store = useWorkQualityChangeStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Inspection form
  const [qiArea, setQiArea] = useState("");
  const [qiPoint, setQiPoint] = useState("");
  const [qiInsp, setQiInsp] = useState("");
  const [qiNotes, setQiNotes] = useState("");

  // Change Request form
  const [crTitle, setCrTitle] = useState("");
  const [crReq, setCrReq] = useState("");
  const [crType, setCrType] =
    useState<ChangeRequestRecord["changeType"]>("Lingkup Proyek");
  const [crImpact, setCrImpact] =
    useState<ChangeRequestRecord["impactLevel"]>("Sedang");
  const [crJust, setCrJust] = useState("");
  const [crRollback, setCrRollback] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "quality-inspection-checklist",
        label: `Inspection (${store.inspections.length})`,
        active: activeTab === "quality-inspection-checklist",
        onSelect: () => onChangeTab("quality-inspection-checklist"),
      },
      {
        id: "quality-standards-guide",
        label: `Standards (${store.completedStandardIds.length}/${QUALITY_LESSONS.length})`,
        active: activeTab === "quality-standards-guide",
        onSelect: () => onChangeTab("quality-standards-guide"),
      },
      {
        id: "change-request-form",
        label: `Change Request (${store.changeRequests.length})`,
        active: activeTab === "change-request-form",
        onSelect: () => onChangeTab("change-request-form"),
      },
      {
        id: "change-approval-workflow",
        label: "Change Approval",
        active: activeTab === "change-approval-workflow",
        onSelect: () => onChangeTab("change-approval-workflow"),
      },
    ],
    [
      activeTab,
      store.inspections.length,
      store.completedStandardIds.length,
      store.changeRequests.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "quality-inspection-checklist", label: "Inspection", count: store.inspections.length },
      { id: "quality-standards-guide", label: "Standards Guide" },
      { id: "change-request-form", label: "Change Form", count: store.changeRequests.length },
      { id: "change-approval-workflow", label: "Change Board" },
    ],
    [store.inspections.length, store.changeRequests.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      inspections: store.inspections,
      completedStandardIds: store.completedStandardIds,
      changeRequests: store.changeRequests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `work-quality-change-control-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inspectionPct = useMemo(() => {
    if (store.inspections.length === 0) return 0;
    const passed = store.inspections.filter((i) => i.passed).length;
    return Math.round((passed / store.inspections.length) * 100);
  }, [store.inspections]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WorkQualityChangeTab)}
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
            title="Ekspor JSON Quality & Change Control"
            aria-label="Ekspor JSON Quality & Change Control"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Work & Productivity · Control"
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

      {/* TAB 1: QUALITY INSPECTION CHECKLIST */}
      {activeTab === "quality-inspection-checklist" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <T01SvgDonutChart
              title="Tingkat Kepatuhan Mutu"
              pct={inspectionPct}
              centerLabel="Memenuhi"
              legend={[
                {
                  label: "Memenuhi Standar",
                  value: `${store.inspections.filter((i) => i.passed).length}`,
                },
                {
                  label: "Perlu Perbaikan",
                  value: `${store.inspections.filter((i) => !i.passed).length}`,
                },
                { label: "Total Poin", value: `${store.inspections.length}` },
              ]}
            />
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border/70">
                <h2 className="text-sm font-semibold text-foreground">
                  Daftar Inspeksi Mutu ({store.inspections.length})
                </h2>
              </div>
              {store.inspections.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada poin inspeksi mutu. Tambahkan poin pemeriksaan di panel kanan.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.inspections.map((i) => (
                    <div
                      key={i.id}
                      className="px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => store.toggleInspection(i.id)}
                        className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                      >
                        {i.passed ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              i.passed ? "line-through text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {i.checkpoint}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            Area {i.area} · Pemeriksa {i.inspector} · {i.checkedDate}
                          </p>
                          {i.notes && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">{i.notes}</p>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteInspection(i.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        aria-label="Hapus inspeksi"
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
                if (!qiPoint.trim()) return;
                store.addInspection({
                  id: uid("qi"),
                  area: qiArea.trim() || "Operasional",
                  checkpoint: qiPoint.trim(),
                  inspector: qiInsp.trim() || "QA",
                  checkedDate: todayIso(),
                  passed: false,
                  notes: qiNotes.trim(),
                });
                setQiPoint("");
                setQiNotes("");
                setNotice("Poin inspeksi mutu ditambahkan.");
              }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Poin Inspeksi</h2>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Area / Produk</label>
                <input
                  type="text"
                  value={qiArea}
                  onChange={(e) => setQiArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Poin Pemeriksaan</label>
                <input
                  type="text"
                  value={qiPoint}
                  onChange={(e) => setQiPoint(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemeriksa</label>
                <input
                  type="text"
                  value={qiInsp}
                  onChange={(e) => setQiInsp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Catatan Temuan</label>
                <textarea
                  rows={2}
                  value={qiNotes}
                  onChange={(e) => setQiNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-4" />
                Simpan Poin Inspeksi
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* TAB 2: QUALITY STANDARDS GUIDE (T26) */}
      {activeTab === "quality-standards-guide" && (
        <T26CoursePlayer
          lessons={QUALITY_LESSONS}
          completedIds={store.completedStandardIds}
          onToggleComplete={store.toggleStandardComplete}
        />
      )}

      {/* TAB 3: CHANGE REQUEST FORM */}
      {activeTab === "change-request-form" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!crTitle.trim()) return;
              store.addChangeRequest({
                id: uid("cr"),
                title: crTitle.trim(),
                requester: crReq.trim() || "Pemohon",
                changeType: crType,
                impactLevel: crImpact,
                justification: crJust.trim(),
                rollbackPlan: crRollback.trim(),
                submittedDate: todayIso(),
                stage: "Diajukan",
              });
              setCrTitle("");
              setCrJust("");
              setCrRollback("");
              setNotice("Permintaan perubahan dikirim ke Change Approval Workflow.");
            }}
            className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 space-y-4"
          >
            <h2 className="text-sm font-semibold text-foreground">
              Formulir Pengajuan Perubahan (Change Request)
            </h2>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Judul Perubahan</label>
              <input
                type="text"
                value={crTitle}
                onChange={(e) => setCrTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Pemohon</label>
                <input
                  type="text"
                  value={crReq}
                  onChange={(e) => setCrReq(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Jenis Perubahan</label>
                <select
                  value={crType}
                  onChange={(e) =>
                    setCrType(e.target.value as ChangeRequestRecord["changeType"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Lingkup Proyek">Lingkup Proyek</option>
                  <option value="Sistem / Teknis">Sistem / Teknis</option>
                  <option value="SOP / Proses">SOP / Proses</option>
                  <option value="Jadwal / Biaya">Jadwal / Biaya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Tingkat Dampak</label>
                <select
                  value={crImpact}
                  onChange={(e) =>
                    setCrImpact(e.target.value as ChangeRequestRecord["impactLevel"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="Tinggi">Tinggi</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Rendah">Rendah</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Alasan &amp; Analisis Dampak
              </label>
              <textarea
                rows={3}
                value={crJust}
                onChange={(e) => setCrJust(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Rencana Pemulihan (Rollback Plan)
              </label>
              <textarea
                rows={2}
                value={crRollback}
                onChange={(e) => setCrRollback(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4" />
              Ajukan Perubahan
            </button>
          </form>

          <aside className="lg:col-span-5 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70">
              <h3 className="text-sm font-semibold text-foreground">
                Riwayat Pengajuan ({store.changeRequests.length})
              </h3>
            </div>
            {store.changeRequests.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada pengajuan perubahan tercatat.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.changeRequests.map((c) => (
                  <div key={c.id} className="p-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{c.title}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {c.changeType} · Dampak {c.impactLevel} · {c.stage} · {c.submittedDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteChangeRequest(c.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Hapus pengajuan"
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

      {/* TAB 4: CHANGE APPROVAL WORKFLOW */}
      {activeTab === "change-approval-workflow" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CHANGE_STAGES.map((stage, idx) => {
            const list = store.changeRequests.filter((c) => c.stage === stage);
            const nextStage = CHANGE_STAGES[idx + 1];
            return (
              <section
                key={stage}
                className="rounded-2xl border border-border bg-card p-4 space-y-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <h2 className="text-xs font-bold text-foreground">{stage}</h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground py-8 text-center">
                    Belum ada pengajuan di tahap ini
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {list.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-border/80 bg-background/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground">{c.title}</p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              {c.requester} · Dampak {c.impactLevel} · {c.submittedDate}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => store.deleteChangeRequest(c.id)}
                            className="p-0.5 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                            aria-label="Hapus pengajuan"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        {nextStage && (
                          <button
                            type="button"
                            onClick={() => store.advanceChangeRequest(c.id, nextStage)}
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
      )}
    </div>
  );
}

export default WorkQualityChangeSuiteApp;
