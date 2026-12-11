import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  MilestoneStatus,
  MilestoneUpdate,
  Prerequisite,
  PrerequisiteSourceType,
  PrerequisiteStatus,
  ReadinessStatus,
  StrategicMilestone,
} from "../types";
import {
  MILESTONE_STATUS_META,
  PREREQ_STATUS_META,
  SOURCE_TYPE_LABELS,
  addDaysIso,
  diffDaysIso,
  formatFullDateId,
  formatShortDateId,
  getScheduleConflicts,
  resolvePrerequisiteRange,
} from "../timelineUtils";

interface MilestoneInspectorPanelProps {
  milestone: StrategicMilestone;
  prerequisites: Prerequisite[];
  updates: MilestoneUpdate[];
  readiness: ReadinessStatus;
  onClose: () => void;
  onUpdateMilestone: (id: string, patch: Partial<StrategicMilestone>) => void;
  onSetStatus: (id: string, status: MilestoneStatus) => void;
  onDeleteMilestone: (id: string) => void;
  onAddPrerequisite: (data: Omit<Prerequisite, "id">) => void;
  onUpdatePrerequisiteStatus: (id: string, status: PrerequisiteStatus) => void;
  onTogglePrerequisiteCritical: (id: string) => void;
  onRemovePrerequisite: (id: string) => void;
  onAddUpdate: (milestoneId: string, content: string) => void;
}

const STATUS_OPTIONS: MilestoneStatus[] = [
  "on_track",
  "at_risk",
  "delayed",
  "achieved",
];

export function MilestoneInspectorPanel({
  milestone,
  prerequisites,
  updates,
  readiness,
  onClose,
  onUpdateMilestone,
  onSetStatus,
  onDeleteMilestone,
  onAddPrerequisite,
  onUpdatePrerequisiteStatus,
  onTogglePrerequisiteCritical,
  onRemovePrerequisite,
  onAddUpdate,
}: MilestoneInspectorPanelProps) {
  const [newPreTitle, setNewPreTitle] = useState("");
  const [newPreSource, setNewPreSource] = useState<PrerequisiteSourceType>("task");
  const [newPreStart, setNewPreStart] = useState(() =>
    addDaysIso(milestone.targetDate, -14)
  );
  const [newPreEnd, setNewPreEnd] = useState(() =>
    addDaysIso(milestone.targetDate, -2)
  );
  const [newPreCritical, setNewPreCritical] = useState(true);
  const [preError, setPreError] = useState<string | null>(null);

  const [newNarrative, setNewNarrative] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Keep default prerequisite date suggestions synced when switching selected milestone
  useEffect(() => {
    setNewPreStart(addDaysIso(milestone.targetDate, -14));
    setNewPreEnd(addDaysIso(milestone.targetDate, -2));
    setPreError(null);
    setConfirmDelete(false);
  }, [milestone.id, milestone.targetDate]);

  const conflicts = getScheduleConflicts(milestone, prerequisites);
  const totalCritical = prerequisites.filter((p) => p.isCritical).length;
  const completedCritical = prerequisites.filter(
    (p) => p.isCritical && p.currentStatus === "completed"
  ).length;
  const criticalPct =
    totalCritical > 0 ? Math.round((completedCritical / totalCritical) * 100) : 100;

  const statusMeta = MILESTONE_STATUS_META[milestone.status];

  const handleShiftDate = (days: number) => {
    const nextDate = addDaysIso(milestone.targetDate, days);
    onUpdateMilestone(milestone.id, { targetDate: nextDate });
  };

  const handleSubmitPrerequisite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPreTitle.trim()) {
      setPreError("Nama aktivitas pendahulu wajib diisi.");
      return;
    }
    if (newPreStart && newPreEnd && diffDaysIso(newPreStart, newPreEnd) < 0) {
      setPreError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    setPreError(null);
    onAddPrerequisite({
      strategicMilestoneId: milestone.id,
      title: newPreTitle.trim(),
      sourceType: newPreSource,
      sourceId: `src-${Date.now()}`,
      isCritical: newPreCritical,
      currentStatus: "on_track",
      startDate: newPreStart || undefined,
      endDate: newPreEnd || undefined,
    });
    setNewPreTitle("");
  };

  const handleSubmitUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNarrative.trim()) return;
    onAddUpdate(milestone.id, newNarrative.trim());
    setNewNarrative("");
  };

  return (
    <aside
      aria-label="Detail tonggak terpilih"
      className="w-full xl:w-[376px] shrink-0 bg-card border border-border rounded-xl flex flex-col overflow-hidden max-h-[calc(100vh-220px)]"
    >
      {/* Inspector Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-border bg-muted/20">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
            <span
              aria-hidden="true"
              className={`size-2.5 rotate-45 shrink-0 ${statusMeta.diamondBg}`}
            />
            <span className={`font-medium ${statusMeta.textClass}`}>
              {statusMeta.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{milestone.ownerName}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground mt-1 leading-snug">
            {milestone.title}
          </h2>
          {milestone.description && (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {milestone.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail"
          className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto divide-y divide-border">
        {/* Section 1: Target Date & Live Timeline Shift */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Tanggal Tonggak pada Sumbu Waktu
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatFullDateId(milestone.targetDate)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Calendar className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                aria-label="Tanggal target tonggak"
                value={milestone.targetDate}
                onChange={(e) => {
                  if (e.target.value) {
                    onUpdateMilestone(milestone.id, { targetDate: e.target.value });
                  }
                }}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {[
                { label: "-7h", days: -7 },
                { label: "-1h", days: -1 },
                { label: "+1h", days: 1 },
                { label: "+7h", days: 7 },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => handleShiftDate(step.days)}
                  title={`Geser tanggal ${step.days > 0 ? `+${step.days}` : step.days} hari`}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-[11px] font-medium text-foreground hover:bg-muted transition-colors tabular-nums cursor-pointer whitespace-nowrap"
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>

          {/* Schedule Conflict Alert */}
          {conflicts.length > 0 && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="size-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  Konflik urutan jadwal ({conflicts.length} pendahulu)
                </div>
                <p className="text-[11px] opacity-90">
                  Aktivitas pendahulu berakhir setelah tanggal target tonggak. Geser tanggal tonggak lebih maju atau percepat tugas pendahulu.
                </p>
              </div>
            </div>
          )}

          {/* Status Segmented Selector */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-medium text-muted-foreground">
              Status Pencapaian
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-muted/60 border border-border/60">
              {STATUS_OPTIONS.map((st) => {
                const active = milestone.status === st;
                const meta = MILESTONE_STATUS_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onSetStatus(milestone.id, st)}
                    className={`px-1.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-card text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Readiness & Critical Blockers */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              Kesiapan Prasyarat Kritis
            </span>
            <span className="tabular-nums font-semibold text-foreground">
              {completedCritical}/{totalCritical} ({criticalPct}%)
            </span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                readiness.overallStatus === "on_track"
                  ? "bg-emerald-600 dark:bg-emerald-500"
                  : readiness.overallStatus === "at_risk"
                  ? "bg-amber-500"
                  : "bg-rose-600 dark:bg-rose-500"
              }`}
              style={{ width: `${criticalPct}%` }}
            />
          </div>

          {readiness.criticalBlockers.length > 0 ? (
            <div className="text-xs space-y-1 pt-0.5">
              <div className="font-medium text-rose-700 dark:text-rose-400">
                Penghambat kritis aktif:
              </div>
              <ul className="space-y-0.5 text-[11px] text-muted-foreground list-disc list-inside">
                {readiness.criticalBlockers.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-3.5 shrink-0" />
              <span>Tidak ada penghambat kritis pada tonggak ini.</span>
            </div>
          )}
        </section>

        {/* Section 3: Tugas Pendahulu (Prerequisites) */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-foreground">
              Tugas Pendahulu ({prerequisites.length})
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Ditampilkan sebagai batang durasi
            </span>
          </div>

          {prerequisites.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Belum ada aktivitas pendahulu. Tambahkan tugas di bawah untuk melihat batang durasi dan garis ketergantungan pada sumbu waktu.
            </p>
          ) : (
            <div className="space-y-2">
              {prerequisites.map((p, idx) => {
                const { startDate, endDate } = resolvePrerequisiteRange(
                  p,
                  milestone.targetDate,
                  idx
                );
                const isConflict =
                  p.currentStatus !== "completed" &&
                  diffDaysIso(milestone.targetDate, endDate) > 0;
                const pMeta = PREREQ_STATUS_META[p.currentStatus];

                return (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-lg border border-border bg-background/60 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-foreground leading-snug">
                          {p.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          <span>{SOURCE_TYPE_LABELS[p.sourceType]}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatShortDateId(startDate)} – {formatShortDateId(endDate)}
                          </span>
                          {isConflict && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-rose-700 dark:text-rose-400 font-medium">
                                Melewati target
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemovePrerequisite(p.id)}
                        aria-label={`Hapus pendahulu ${p.title}`}
                        className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-rose-600 hover:bg-muted transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <select
                        aria-label={`Status ${p.title}`}
                        value={p.currentStatus}
                        onChange={(e) =>
                          onUpdatePrerequisiteStatus(
                            p.id,
                            e.target.value as PrerequisiteStatus
                          )
                        }
                        className={`px-2 py-1 rounded-md bg-card border border-border text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-ring ${pMeta.textClass}`}
                      >
                        <option value="completed">Selesai</option>
                        <option value="on_track">On Track</option>
                        <option value="at_risk">At Risk</option>
                        <option value="delayed">Delayed</option>
                        <option value="needs_revision">Perlu Revisi</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => onTogglePrerequisiteCritical(p.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          p.isCritical
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {p.isCritical ? "Jalur Kritis" : "Opsional"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Prerequisite Form */}
          <form
            onSubmit={handleSubmitPrerequisite}
            className="pt-2 border-t border-border/60 space-y-2"
          >
            <div className="text-[11px] font-medium text-muted-foreground">
              Tambah aktivitas pendahulu
            </div>
            <input
              type="text"
              placeholder="Nama tugas / deliverable pendahulu..."
              value={newPreTitle}
              onChange={(e) => {
                setNewPreTitle(e.target.value);
                if (preError) setPreError(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-muted-foreground mb-0.5">
                  Mulai
                </label>
                <input
                  type="date"
                  value={newPreStart}
                  onChange={(e) => {
                    setNewPreStart(e.target.value);
                    if (preError) setPreError(null);
                  }}
                  className="w-full px-2 py-1 rounded-md bg-background border border-border text-[11px] text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-[10px] text-muted-foreground mb-0.5">
                  Selesai
                </label>
                <input
                  type="date"
                  value={newPreEnd}
                  onChange={(e) => {
                    setNewPreEnd(e.target.value);
                    if (preError) setPreError(null);
                  }}
                  className="w-full px-2 py-1 rounded-md bg-background border border-border text-[11px] text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Sumber aktivitas"
                value={newPreSource}
                onChange={(e) =>
                  setNewPreSource(e.target.value as PrerequisiteSourceType)
                }
                className="flex-1 px-2 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="task">Task</option>
                <option value="deliverable">Deliverable</option>
                <option value="project">Project</option>
                <option value="goal">Goal</option>
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={newPreCritical}
                  onChange={(e) => setNewPreCritical(e.target.checked)}
                  className="rounded border-border"
                />
                <span>Kritis</span>
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah</span>
              </button>
            </div>

            {preError && (
              <p role="alert" className="text-[11px] text-rose-700 dark:text-rose-400">
                {preError}
              </p>
            )}
          </form>
        </section>

        {/* Section 4: Narrative Updates */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <MessageSquare className="size-3.5 text-muted-foreground" />
            <span>Catatan Pembaruan ({updates.length})</span>
          </div>

          {updates.length > 0 && (
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {updates.map((u) => (
                <div
                  key={u.id}
                  className="p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span className="font-medium text-foreground/80">
                      {u.authorName}
                    </span>
                    <span>{new Date(u.createdAt).toLocaleDateString("id-ID")}</span>
                  </div>
                  <p className="text-foreground/90 leading-relaxed">{u.content}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitUpdate} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Tulis catatan singkat pembaruan..."
              value={newNarrative}
              onChange={(e) => setNewNarrative(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newNarrative.trim()}
              className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              Catat
            </button>
          </form>
        </section>
      </div>

      {/* Inspector Footer */}
      <div className="px-4 py-3 border-t border-border bg-muted/20 flex items-center justify-between gap-2">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="size-3.5" />
            <span>Hapus Tonggak</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-medium">
              Yakin hapus?
            </span>
            <button
              type="button"
              onClick={() => onDeleteMilestone(milestone.id)}
              className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-2 py-1 rounded-md border border-border bg-background text-[11px] text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </aside>
  );
}
