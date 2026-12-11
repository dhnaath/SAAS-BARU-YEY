import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Goal, GoalStatus, ProgressMetricType } from "../types";
import {
  DEFAULT_GOAL_CATEGORIES,
  GOAL_STAGE_COLUMNS,
  addDaysFromToday,
} from "../goalPipelineUtils";

interface CreateGoalModalProps {
  isOpen: boolean;
  initialStatus: GoalStatus;
  existingGoals: Goal[];
  onClose: () => void;
  onCreate: (payload: Omit<Goal, "id" | "createdAt" | "updatedAt">) => void;
}

export function CreateGoalModal({
  isOpen,
  initialStatus,
  existingGoals,
  onClose,
  onCreate,
}: CreateGoalModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(DEFAULT_GOAL_CATEGORIES[0]);
  const [status, setStatus] = useState<GoalStatus>(initialStatus);
  const [targetDate, setTargetDate] = useState(() => addDaysFromToday(30));
  const [parentGoalId, setParentGoalId] = useState("");
  const [metricType, setMetricType] =
    useState<ProgressMetricType>("task_completion");
  const [targetValue, setTargetValue] = useState("100");
  const [unit, setUnit] = useState("%");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStatus(initialStatus);
      setErrorMsg(null);
    }
  }, [isOpen, initialStatus]);

  if (!isOpen) return null;

  const rootGoals = existingGoals.filter((g) => !g.parentGoalId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Nama sasaran (Goal) wajib diisi.");
      return;
    }

    const parsedTarget = Number(targetValue);
    if (
      metricType === "numeric_target" &&
      (Number.isNaN(parsedTarget) || parsedTarget <= 0)
    ) {
      setErrorMsg("Nilai target numerik harus lebih besar dari 0.");
      return;
    }

    onCreate({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      targetDate: targetDate || undefined,
      status,
      parentGoalId: parentGoalId || null,
      progressMetric: {
        goalId: "",
        type: metricType,
        config:
          metricType === "numeric_target"
            ? {
                startValue: 0,
                targetValue: parsedTarget,
                currentValue: 0,
                unit: unit.trim() || "%",
              }
            : {},
      },
    });

    setTitle("");
    setDescription("");
    setParentGoalId("");
    setMetricType("task_completion");
    setTargetValue("100");
    setUnit("%");
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-goal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-goal-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Sasaran Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Kartu sasaran akan muncul langsung pada kolom tahap yang dipilih.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="goal-title-input"
              className="block text-xs font-medium text-foreground"
            >
              Nama Sasaran <span className="text-rose-600">*</span>
            </label>
            <input
              id="goal-title-input"
              type="text"
              autoFocus
              placeholder="mis. Adopsi modul perencanaan oleh 20 tim"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="goal-stage-select"
                className="block text-xs font-medium text-foreground"
              >
                Tahap Awal
              </label>
              <select
                id="goal-stage-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as GoalStatus)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {GOAL_STAGE_COLUMNS.map((col) => (
                  <option key={col.status} value={col.status}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="goal-cat-select"
                className="block text-xs font-medium text-foreground"
              >
                Kategori
              </label>
              <select
                id="goal-cat-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {DEFAULT_GOAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="goal-date-input"
                className="block text-xs font-medium text-foreground"
              >
                Tenggat Target
              </label>
              <input
                id="goal-date-input"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="goal-metric-select"
                className="block text-xs font-medium text-foreground"
              >
                Pengukuran Progres
              </label>
              <select
                id="goal-metric-select"
                value={metricType}
                onChange={(e) =>
                  setMetricType(e.target.value as ProgressMetricType)
                }
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="task_completion">Kontributor</option>
                <option value="numeric_target">Target Numerik</option>
                <option value="milestone_based">Checkpoint</option>
                <option value="habit_consistency">Konsistensi Habit</option>
              </select>
            </div>
          </div>

          {metricType === "numeric_target" && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/40 border border-border/60">
              <div className="space-y-1">
                <label
                  htmlFor="goal-target-val"
                  className="block text-[11px] font-medium text-foreground"
                >
                  Nilai Target
                </label>
                <input
                  id="goal-target-val"
                  type="number"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md bg-background border border-border text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="goal-unit-input"
                  className="block text-[11px] font-medium text-foreground"
                >
                  Satuan
                </label>
                <input
                  id="goal-unit-input"
                  type="text"
                  placeholder="tim / klien / %"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          )}

          {rootGoals.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="goal-parent-select"
                className="block text-xs font-medium text-foreground"
              >
                Induk Sasaran (opsional)
              </label>
              <select
                id="goal-parent-select"
                value={parentGoalId}
                onChange={(e) => setParentGoalId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Sasaran Utama (tanpa induk)</option>
                {rootGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="goal-desc-input"
              className="block text-xs font-medium text-foreground"
            >
              Deskripsi Singkat (opsional)
            </label>
            <textarea
              id="goal-desc-input"
              rows={2}
              placeholder="Hasil terukur atau dampak yang ingin dicapai..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              Simpan Goal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
