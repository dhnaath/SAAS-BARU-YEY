import React, { useState, useEffect } from "react";
import {
  Activity,
  Check,
  CheckSquare,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  CheckIn,
  Contributor,
  ContributorSourceType,
  Goal,
  GoalMilestone,
  GoalStatus,
} from "../types";
import {
  CONTRIBUTOR_SOURCE_LABELS,
  GOAL_STAGE_COLUMNS,
  METRIC_TYPE_LABELS,
  STAGE_BY_STATUS,
  formatShortDateId,
} from "../goalPipelineUtils";

interface GoalInspectorPanelProps {
  goal: Goal;
  progress: number;
  contributors: Contributor[];
  milestones: GoalMilestone[];
  checkIns: CheckIn[];
  subgoals: Goal[];
  onClose: () => void;
  onMoveStage: (goalId: string, status: GoalStatus) => void;
  onUpdateGoal: (goalId: string, patch: Partial<Goal>) => void;
  onDeleteGoal: (goalId: string) => void;
  onSelectGoal: (goalId: string) => void;
  onAddContributor: (data: Omit<Contributor, "id">) => void;
  onUpdateContributorProgress: (id: string, progress: number) => void;
  onRemoveContributor: (id: string) => void;
  onAddMilestone: (data: Omit<GoalMilestone, "id">) => void;
  onToggleMilestone: (id: string) => void;
  onAddCheckIn: (goalId: string, note: string, numericValue?: number) => void;
}

export function GoalInspectorPanel({
  goal,
  progress,
  contributors,
  milestones,
  checkIns,
  subgoals,
  onClose,
  onMoveStage,
  onUpdateGoal,
  onDeleteGoal,
  onSelectGoal,
  onAddContributor,
  onUpdateContributorProgress,
  onRemoveContributor,
  onAddMilestone,
  onToggleMilestone,
  onAddCheckIn,
}: GoalInspectorPanelProps) {
  const [newConTitle, setNewConTitle] = useState("");
  const [newConType, setNewConType] = useState<ContributorSourceType>("task");
  const [conError, setConError] = useState<string | null>(null);

  const [newMsTitle, setNewMsTitle] = useState("");
  const [newMsDate, setNewMsDate] = useState("");

  const [checkInNote, setCheckInNote] = useState("");
  const [checkInNumeric, setCheckInNumeric] = useState("");
  const [checkInError, setCheckInError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConError(null);
    setCheckInError(null);
    setConfirmDelete(false);
    setCheckInNumeric(
      goal.progressMetric?.type === "numeric_target" &&
        goal.progressMetric.config.currentValue !== undefined
        ? String(goal.progressMetric.config.currentValue)
        : ""
    );
  }, [goal.id, goal.progressMetric]);

  const stageMeta = STAGE_BY_STATUS[goal.status];
  const metricType = goal.progressMetric?.type || "task_completion";

  const handleAddContributorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConTitle.trim()) {
      setConError("Nama kontributor wajib diisi.");
      return;
    }
    setConError(null);
    onAddContributor({
      goalId: goal.id,
      title: newConTitle.trim(),
      sourceType: newConType,
      sourceId: `src-${Date.now()}`,
      weight: 0.5,
      currentProgress: 0,
    });
    setNewConTitle("");
  };

  const handleAddMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsTitle.trim()) return;
    onAddMilestone({
      goalId: goal.id,
      title: newMsTitle.trim(),
      targetDate: newMsDate || new Date().toISOString().split("T")[0],
      status: "upcoming",
    });
    setNewMsTitle("");
    setNewMsDate("");
  };

  const handleAddCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInNote.trim()) {
      setCheckInError("Tulis catatan singkat check-in terlebih dahulu.");
      return;
    }
    setCheckInError(null);
    const parsedNum =
      checkInNumeric.trim() !== "" && !Number.isNaN(Number(checkInNumeric))
        ? Number(checkInNumeric)
        : undefined;
    onAddCheckIn(goal.id, checkInNote.trim(), parsedNum);
    setCheckInNote("");
  };

  const handleDirectNumericChange = (raw: string) => {
    setCheckInNumeric(raw);
    if (goal.progressMetric?.type !== "numeric_target") return;
    const val = Number(raw);
    if (raw.trim() === "" || Number.isNaN(val)) return;
    onUpdateGoal(goal.id, {
      progressMetric: {
        ...goal.progressMetric,
        config: {
          ...goal.progressMetric.config,
          currentValue: val,
        },
      },
    });
  };

  return (
    <aside
      aria-label="Detail sasaran terpilih"
      className="w-full xl:w-[380px] shrink-0 bg-card border border-border rounded-xl flex flex-col overflow-hidden max-h-[calc(100vh-220px)]"
    >
      {/* Inspector Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-border bg-muted/20">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            <span
              aria-hidden="true"
              className={`size-2 rounded-xs shrink-0 ${stageMeta.markerClass}`}
            />
            <span className={`font-medium ${stageMeta.accentText}`}>
              {stageMeta.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{goal.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDateId(goal.targetDate)}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground mt-1 leading-snug">
            {goal.title}
          </h2>
          {goal.description && (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {goal.description}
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

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto divide-y divide-border">
        {/* Section 1: Stage Transition Control (T04 Core Flow) */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              Pindah Tahap Sasaran
            </span>
            <span className="text-[11px] text-muted-foreground">
              Sinkron ke kolom papan
            </span>
          </div>

          <div
            role="group"
            aria-label="Pilih tahap tujuan sasaran"
            className="grid grid-cols-2 gap-1.5"
          >
            {GOAL_STAGE_COLUMNS.map((col) => {
              const active = goal.status === col.status;
              return (
                <button
                  key={col.status}
                  type="button"
                  onClick={() => onMoveStage(goal.id, col.status)}
                  aria-pressed={active}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors text-left cursor-pointer ${
                    active
                      ? "border-primary bg-primary/[0.08] text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-xs shrink-0 ${col.markerClass}`}
                  />
                  <span className="truncate">{col.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Calculated Progress & Numeric Target */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Progres Terhitung
              </div>
              <div className="text-[11px] text-muted-foreground">
                {METRIC_TYPE_LABELS[metricType]}
              </div>
            </div>
            <div className={`text-xl font-bold tabular-nums ${stageMeta.accentText}`}>
              {progress}%
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${stageMeta.barFill}`}
              style={{ width: `${progress}%` }}
            />
          </div>

          {goal.progressMetric?.type === "numeric_target" && (
            <div className="pt-2 flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="goal-numeric-current"
                className="text-muted-foreground whitespace-nowrap"
              >
                Capaian saat ini:
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="goal-numeric-current"
                  type="number"
                  value={checkInNumeric}
                  onChange={(e) => handleDirectNumericChange(e.target.value)}
                  className="w-24 px-2 py-1 rounded-md bg-background border border-border text-xs text-foreground text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <span className="text-muted-foreground tabular-nums whitespace-nowrap">
                  / {goal.progressMetric.config.targetValue ?? 100}{" "}
                  {goal.progressMetric.config.unit || ""}
                </span>
              </div>
            </div>
          )}

          {subgoals.length > 0 && (
            <div className="pt-2 border-t border-border/60 space-y-1.5">
              <div className="text-[11px] font-medium text-muted-foreground">
                Sub-Sasaran Terkait ({subgoals.length})
              </div>
              {subgoals.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectGoal(sub.id)}
                  className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-muted/40 hover:bg-muted text-xs transition-colors cursor-pointer"
                >
                  <span className="truncate text-foreground">{sub.title}</span>
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {STAGE_BY_STATUS[sub.status].shortLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Contributors */}
        <section className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
              <Activity className="size-3.5 text-muted-foreground" />
              <span>Kontributor ({contributors.length})</span>
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Geser untuk hitung ulang %
            </span>
          </div>

          {contributors.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada kontributor. Tautkan task, proyek, atau rutinitas di bawah.
            </p>
          ) : (
            <div className="space-y-2">
              {contributors.map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-lg border border-border bg-background/60 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground leading-snug">
                        {c.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {CONTRIBUTOR_SOURCE_LABELS[c.sourceType]} · Bobot{" "}
                        {Math.round(c.weight * 100)}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveContributor(c.id)}
                      aria-label={`Hapus kontributor ${c.title}`}
                      className="size-6 rounded flex items-center justify-center text-muted-foreground hover:text-rose-600 hover:bg-muted transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label={`Progres ${c.title}`}
                      value={c.currentProgress}
                      onChange={(e) =>
                        onUpdateContributorProgress(c.id, Number(e.target.value))
                      }
                      className="flex-1 accent-primary cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-foreground tabular-nums w-9 text-right">
                      {c.currentProgress}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleAddContributorSubmit}
            className="pt-2 border-t border-border/60 space-y-2"
          >
            <input
              type="text"
              placeholder="Tambah kontributor (task / proyek / habit)..."
              value={newConTitle}
              onChange={(e) => {
                setNewConTitle(e.target.value);
                if (conError) setConError(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center gap-2">
              <select
                aria-label="Jenis kontributor"
                value={newConType}
                onChange={(e) =>
                  setNewConType(e.target.value as ContributorSourceType)
                }
                className="flex-1 px-2 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="task">Task</option>
                <option value="project">Project</option>
                <option value="habit">Habit</option>
                <option value="manual_metric">Metrik Manual</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Tambah</span>
              </button>
            </div>
            {conError && (
              <p role="alert" className="text-[11px] text-rose-700 dark:text-rose-400">
                {conError}
              </p>
            )}
          </form>
        </section>

        {/* Section 4: Checkpoints / Milestones */}
        <section className="p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
            <CheckSquare className="size-3.5 text-muted-foreground" />
            <span>Checkpoint ({milestones.length})</span>
          </h3>

          {milestones.length > 0 && (
            <div className="space-y-1.5">
              {milestones.map((m) => {
                const done = m.status === "achieved";
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onToggleMilestone(m.id)}
                    className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-border bg-background/60 hover:bg-muted/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`size-4 rounded border flex items-center justify-center shrink-0 ${
                          done
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-border bg-card"
                        }`}
                      >
                        {done && <Check className="size-3 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          done
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {m.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                      {formatShortDateId(m.targetDate)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <form onSubmit={handleAddMilestoneSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Checkpoint baru..."
              value={newMsTitle}
              onChange={(e) => setNewMsTitle(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <input
              type="date"
              aria-label="Tanggal checkpoint"
              value={newMsDate}
              onChange={(e) => setNewMsDate(e.target.value)}
              className="w-28 px-2 py-1.5 rounded-lg bg-background border border-border text-[11px] text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newMsTitle.trim()}
              aria-label="Tambah checkpoint"
              className="size-8 rounded-lg border border-border bg-background flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="size-3.5" />
            </button>
          </form>
        </section>

        {/* Section 5: Check-In Log */}
        <section className="p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
            <MessageSquare className="size-3.5 text-muted-foreground" />
            <span>Check-In Berkala ({checkIns.length})</span>
          </h3>

          {checkIns.length > 0 && (
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {checkIns.map((ci) => (
                <div
                  key={ci.id}
                  className="p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span className="font-semibold text-foreground/85">
                      Snapshot {ci.progressSnapshot}%
                    </span>
                    <span>
                      {new Date(ci.checkedAt).toLocaleDateString("id-ID")}
                    </span>
                  </div>
                  <p className="text-foreground/90 leading-relaxed">{ci.note}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddCheckInSubmit} className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Catat refleksi atau hambatan pekan ini..."
                value={checkInNote}
                onChange={(e) => {
                  setCheckInNote(e.target.value);
                  if (checkInError) setCheckInError(null);
                }}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap cursor-pointer"
              >
                Check-In
              </button>
            </div>
            {checkInError && (
              <p role="alert" className="text-[11px] text-rose-700 dark:text-rose-400">
                {checkInError}
              </p>
            )}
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
            <span>Hapus Goal</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-medium">
              Yakin hapus?
            </span>
            <button
              type="button"
              onClick={() => onDeleteGoal(goal.id)}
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
