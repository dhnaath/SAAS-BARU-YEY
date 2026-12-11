import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CreativeIdeaDraft,
  IdeaCalculationSummary,
  IdeaCategory,
  IdeaExperimentRow,
  IdeaStage,
  IdeaValidationErrors,
} from "../types";
import {
  IDEA_CATEGORIES,
  IDEA_STAGES,
  createEmptyExperimentRow,
  formatIDR,
} from "../creativeIdeasUtils";

interface IdeaStructuredFormProps {
  draft: CreativeIdeaDraft;
  errors: IdeaValidationErrors;
  showValidation: boolean;
  calc: IdeaCalculationSummary;
  isEditing: boolean;
  onChangeDraft: (updater: (prev: CreativeIdeaDraft) => CreativeIdeaDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  onResetDraft: () => void;
  onOpenPreviewMobile: () => void;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs text-destructive"
    >
      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function IdeaStructuredForm({
  draft,
  errors,
  showValidation,
  calc,
  isEditing,
  onChangeDraft,
  onSubmit,
  onResetDraft,
  onOpenPreviewMobile,
  titleInputRef,
}: IdeaStructuredFormProps) {
  const updateField = <K extends keyof CreativeIdeaDraft>(
    key: K,
    value: CreativeIdeaDraft[K]
  ) => {
    onChangeDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateExperiment = (
    rowId: string,
    patch: Partial<IdeaExperimentRow>
  ) => {
    onChangeDraft((prev) => ({
      ...prev,
      experiments: prev.experiments.map((row) =>
        row.id === rowId ? { ...row, ...patch } : row
      ),
    }));
  };

  const addExperimentRow = () => {
    onChangeDraft((prev) => ({
      ...prev,
      experiments: [...prev.experiments, createEmptyExperimentRow()],
    }));
  };

  const removeExperimentRow = (rowId: string) => {
    onChangeDraft((prev) => {
      const remaining = prev.experiments.filter((r) => r.id !== rowId);
      return {
        ...prev,
        experiments:
          remaining.length > 0 ? remaining : [createEmptyExperimentRow()],
      };
    });
  };

  const inputBase =
    "w-full h-10 rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors";

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col h-full min-h-0 bg-background"
    >
      {/* Scrollable form body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        {/* Section 1: Identitas & Konsep Ide */}
        <section aria-labelledby="section-identity">
          <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-border">
            <div>
              <h2
                id="section-identity"
                className="text-sm font-semibold text-foreground"
              >
                01. Identitas & Konsep Ide
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tulis judul singkat, konteks audiens, dan rumusan masalah secara terstruktur.
              </p>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
              {isEditing ? "Mode sunting ide" : "Draft ide baru"}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Judul Ide (full width) */}
            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-title"
                  className="text-xs font-medium text-foreground"
                >
                  Judul Ide <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  teks · min. 4 karakter
                </span>
              </div>
              <input
                ref={titleInputRef}
                id="idea-title"
                type="text"
                value={draft.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Contoh: Sistem Panduan Desain Modular Berbasis Token"
                className={cn(
                  inputBase,
                  showValidation && errors.title
                    ? "border-destructive"
                    : "border-input"
                )}
              />
              {showValidation && <FieldError message={errors.title} />}
            </div>

            {/* Kategori Kreatif */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-category"
                  className="text-xs font-medium text-foreground"
                >
                  Kategori Kreatif
                </label>
                <span className="text-[11px] text-muted-foreground">pilihan</span>
              </div>
              <select
                id="idea-category"
                value={draft.category}
                onChange={(e) =>
                  updateField("category", e.target.value as IdeaCategory)
                }
                className={cn(inputBase, "border-input")}
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Tahap Kematangan */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-stage"
                  className="text-xs font-medium text-foreground"
                >
                  Tahap Kematangan
                </label>
                <span className="text-[11px] text-muted-foreground">status</span>
              </div>
              <select
                id="idea-stage"
                value={draft.stage}
                onChange={(e) =>
                  updateField("stage", e.target.value as IdeaStage)
                }
                className={cn(inputBase, "border-input")}
              >
                {IDEA_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Target Audiens */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-audience"
                  className="text-xs font-medium text-foreground"
                >
                  Target Audiens
                </label>
                <span className="text-[11px] text-muted-foreground">segmen</span>
              </div>
              <input
                id="idea-audience"
                type="text"
                value={draft.targetAudience}
                onChange={(e) => updateField("targetAudience", e.target.value)}
                placeholder="Mis. Tim produk, studio desain, klien B2B"
                className={cn(inputBase, "border-input")}
              />
            </div>

            {/* Tag Kata Kunci */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-tags"
                  className="text-xs font-medium text-foreground"
                >
                  Tag Kata Kunci
                </label>
                <span className="text-[11px] text-muted-foreground">
                  pisah koma
                </span>
              </div>
              <input
                id="idea-tags"
                type="text"
                value={draft.tagsText}
                onChange={(e) => updateField("tagsText", e.target.value)}
                placeholder="Mis. branding, kampanye, prototipe"
                className={cn(inputBase, "border-input")}
              />
            </div>

            {/* Ringkasan Masalah & Konsep */}
            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-summary"
                  className="text-xs font-medium text-foreground"
                >
                  Ringkasan Masalah & Konsep{" "}
                  <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {draft.summary.trim().length} karakter · min. 12
                </span>
              </div>
              <textarea
                id="idea-summary"
                rows={3}
                value={draft.summary}
                onChange={(e) => updateField("summary", e.target.value)}
                placeholder="Jelaskan masalah yang ingin diselesaikan, pendekatan kreatif utama, dan hasil yang diharapkan..."
                className={cn(
                  "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors resize-y",
                  showValidation && errors.summary
                    ? "border-destructive"
                    : "border-input"
                )}
              />
              {showValidation && <FieldError message={errors.summary} />}
            </div>
          </div>
        </section>

        {/* Section 2: Parameter Evaluasi & Sumber Daya */}
        <section aria-labelledby="section-scoring">
          <div className="pb-3 border-b border-border">
            <h2
              id="section-scoring"
              className="text-sm font-semibold text-foreground"
            >
              02. Parameter Evaluasi & Estimasi Sumber Daya
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Nilai tiga dimensi evaluasi (1–10) serta estimasi awal untuk menghitung indeks prioritas secara otomatis.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Dampak Potensial */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-impact"
                  className="text-xs font-medium text-foreground"
                >
                  Dampak Potensial <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  skala 1–10
                </span>
              </div>
              <div className="relative">
                <input
                  id="idea-impact"
                  type="number"
                  min={1}
                  max={10}
                  step="1"
                  inputMode="numeric"
                  value={draft.impactScore}
                  onChange={(e) => updateField("impactScore", e.target.value)}
                  placeholder="1–10"
                  className={cn(
                    inputBase,
                    "pr-16 tabular-nums",
                    showValidation && errors.impactScore
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
                  poin / 10
                </span>
              </div>
              {showValidation && <FieldError message={errors.impactScore} />}
            </div>

            {/* Tingkat Kebaruan */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-novelty"
                  className="text-xs font-medium text-foreground"
                >
                  Tingkat Kebaruan <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  skala 1–10
                </span>
              </div>
              <div className="relative">
                <input
                  id="idea-novelty"
                  type="number"
                  min={1}
                  max={10}
                  step="1"
                  inputMode="numeric"
                  value={draft.noveltyScore}
                  onChange={(e) => updateField("noveltyScore", e.target.value)}
                  placeholder="1–10"
                  className={cn(
                    inputBase,
                    "pr-16 tabular-nums",
                    showValidation && errors.noveltyScore
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
                  poin / 10
                </span>
              </div>
              {showValidation && <FieldError message={errors.noveltyScore} />}
            </div>

            {/* Kelayakan Eksekusi */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-feasibility"
                  className="text-xs font-medium text-foreground"
                >
                  Kelayakan Eksekusi <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  skala 1–10
                </span>
              </div>
              <div className="relative">
                <input
                  id="idea-feasibility"
                  type="number"
                  min={1}
                  max={10}
                  step="1"
                  inputMode="numeric"
                  value={draft.feasibilityScore}
                  onChange={(e) =>
                    updateField("feasibilityScore", e.target.value)
                  }
                  placeholder="1–10"
                  className={cn(
                    inputBase,
                    "pr-16 tabular-nums",
                    showValidation && errors.feasibilityScore
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
                  poin / 10
                </span>
              </div>
              {showValidation && (
                <FieldError message={errors.feasibilityScore} />
              )}
            </div>

            {/* Durasi Kerja Dasar */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-base-hours"
                  className="text-xs font-medium text-foreground"
                >
                  Estimasi Durasi Dasar
                </label>
                <span className="text-[11px] text-muted-foreground">
                  di luar eksperimen
                </span>
              </div>
              <div className="relative">
                <input
                  id="idea-base-hours"
                  type="number"
                  min={0}
                  step="0.5"
                  inputMode="decimal"
                  value={draft.baseHours}
                  onChange={(e) => updateField("baseHours", e.target.value)}
                  placeholder="0"
                  className={cn(
                    inputBase,
                    "pr-12 tabular-nums",
                    showValidation && errors.baseHours
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  jam
                </span>
              </div>
              {showValidation && <FieldError message={errors.baseHours} />}
            </div>

            {/* Estimasi Anggaran Awal */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-base-budget"
                  className="text-xs font-medium text-foreground"
                >
                  Estimasi Anggaran Awal
                </label>
                <span className="text-[11px] text-muted-foreground">
                  Rupiah (IDR)
                </span>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  Rp
                </span>
                <input
                  id="idea-base-budget"
                  type="number"
                  min={0}
                  step="50000"
                  inputMode="numeric"
                  value={draft.baseBudget}
                  onChange={(e) => updateField("baseBudget", e.target.value)}
                  placeholder="0"
                  className={cn(
                    inputBase,
                    "pl-9 tabular-nums",
                    showValidation && errors.baseBudget
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
              </div>
              {showValidation && <FieldError message={errors.baseBudget} />}
            </div>

            {/* Target Waktu Validasi */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="idea-validation-days"
                  className="text-xs font-medium text-foreground"
                >
                  Target Waktu Validasi
                </label>
                <span className="text-[11px] text-muted-foreground">
                  siklus uji
                </span>
              </div>
              <div className="relative">
                <input
                  id="idea-validation-days"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="numeric"
                  value={draft.validationDays}
                  onChange={(e) => updateField("validationDays", e.target.value)}
                  placeholder="14"
                  className={cn(
                    inputBase,
                    "pr-12 tabular-nums",
                    showValidation && errors.validationDays
                      ? "border-destructive"
                      : "border-input"
                  )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  hari
                </span>
              </div>
              {showValidation && <FieldError message={errors.validationDays} />}
            </div>
          </div>
        </section>

        {/* Section 3: Repeating Rows — Rincian Eksperimen Validasi */}
        <section aria-labelledby="section-experiments">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h2
                id="section-experiments"
                className="text-sm font-semibold text-foreground"
              >
                03. Rincian Eksperimen & Validasi
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tambahkan langkah uji coba; durasi dan biaya setiap baris otomatis dijumlahkan ke kalkulasi pratinjau.
              </p>
            </div>
            <button
              type="button"
              onClick={addExperimentRow}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Baris
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {/* Column labels on desktop */}
            <div className="hidden sm:grid sm:grid-cols-[24px_1fr_92px_124px_32px] gap-2 px-1 text-[11px] font-medium text-muted-foreground">
              <span className="sr-only">Selesai</span>
              <span>Aktivitas Eksperimen</span>
              <span className="text-right">Durasi (jam)</span>
              <span className="text-right">Biaya (Rp)</span>
              <span className="sr-only">Hapus</span>
            </div>

            {draft.experiments.map((row, idx) => {
              const rowErr = showValidation
                ? errors.experiments?.[row.id]
                : undefined;
              return (
                <div
                  key={row.id}
                  className="rounded-lg border border-border bg-card/50 p-2.5 sm:p-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[24px_1fr_92px_124px_32px] gap-2 items-center">
                    <label className="inline-flex items-center gap-2 sm:justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.done}
                        onChange={(e) =>
                          updateExperiment(row.id, { done: e.target.checked })
                        }
                        aria-label={`Tandai eksperimen ${idx + 1} selesai`}
                        className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                      />
                      <span className="text-xs text-muted-foreground sm:hidden">
                        Selesai
                      </span>
                    </label>

                    <input
                      type="text"
                      value={row.activity}
                      onChange={(e) =>
                        updateExperiment(row.id, { activity: e.target.value })
                      }
                      placeholder={`Langkah validasi #${idx + 1} (mis. Uji prototipe 5 pengguna)`}
                      aria-label={`Aktivitas eksperimen ${idx + 1}`}
                      className={cn(
                        "w-full h-9 rounded-md border bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        rowErr?.activity ? "border-destructive" : "border-input"
                      )}
                    />

                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        inputMode="decimal"
                        value={row.hours}
                        onChange={(e) =>
                          updateExperiment(row.id, { hours: e.target.value })
                        }
                        placeholder="0"
                        aria-label={`Durasi jam eksperimen ${idx + 1}`}
                        className={cn(
                          "w-full h-9 rounded-md border bg-background pl-2.5 pr-9 text-sm text-right tabular-nums text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          rowErr?.hours ? "border-destructive" : "border-input"
                        )}
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">
                        jam
                      </span>
                    </div>

                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">
                        Rp
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="50000"
                        inputMode="numeric"
                        value={row.cost}
                        onChange={(e) =>
                          updateExperiment(row.id, { cost: e.target.value })
                        }
                        placeholder="0"
                        aria-label={`Biaya eksperimen ${idx + 1}`}
                        className={cn(
                          "w-full h-9 rounded-md border bg-background pl-8 pr-2 text-sm text-right tabular-nums text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          rowErr?.cost ? "border-destructive" : "border-input"
                        )}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeExperimentRow(row.id)}
                      title="Hapus baris eksperimen"
                      aria-label={`Hapus baris eksperimen ${idx + 1}`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors justify-self-end sm:justify-self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {rowErr && (
                    <div className="mt-1.5 sm:pl-8 space-y-0.5">
                      <FieldError message={rowErr.activity} />
                      <FieldError message={rowErr.hours} />
                      <FieldError message={rowErr.cost} />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Repeating rows subtotal bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-1 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {calc.experimentCount} baris eksperimen aktif ·{" "}
                {calc.completedExperiments} selesai
              </span>
              <span className="tabular-nums font-medium text-foreground">
                Subtotal eksperimen: {calc.experimentHours} jam ·{" "}
                {formatIDR(calc.experimentCost)}
              </span>
            </div>
          </div>
        </section>

        {/* Section 4: Catatan & Asumsi */}
        <section aria-labelledby="section-notes">
          <div className="pb-2.5 border-b border-border">
            <h2
              id="section-notes"
              className="text-sm font-semibold text-foreground"
            >
              04. Catatan Asumsi & Referensi
            </h2>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label
                htmlFor="idea-notes"
                className="text-xs font-medium text-foreground"
              >
                Catatan Tambahan
              </label>
              <span className="text-[11px] text-muted-foreground">opsional</span>
            </div>
            <textarea
              id="idea-notes"
              rows={2}
              value={draft.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Catat risiko awal, kendala teknis, atau referensi visual yang perlu diperiksa..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors resize-y"
            />
          </div>
        </section>
      </div>

      {/* Sticky Bottom Submit & Validation Bar */}
      <div className="shrink-0 border-t border-border bg-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
          <CheckCircle2
            className={cn(
              "w-4 h-4 shrink-0",
              calc.requiredFieldsFilled === calc.requiredFieldsTotal
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground/60"
            )}
          />
          <span>
            {calc.requiredFieldsFilled} dari {calc.requiredFieldsTotal} kolom wajib terisi
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPreviewMobile}
            className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            Pratinjau
          </button>

          <button
            type="button"
            onClick={onResetDraft}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Draft
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {isEditing ? "Perbarui Ide" : "Simpan Ide"}
          </button>
        </div>
      </div>
    </form>
  );
}
