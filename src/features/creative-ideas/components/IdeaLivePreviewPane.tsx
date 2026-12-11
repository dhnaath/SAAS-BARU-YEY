import React from "react";
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Copy,
  Download,
  FileText,
  Square,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CreativeIdeaDraft, IdeaCalculationSummary } from "../types";
import {
  formatIDR,
  parseOptionalNumber,
  parseTags,
} from "../creativeIdeasUtils";

interface IdeaLivePreviewPaneProps {
  draft: CreativeIdeaDraft;
  calc: IdeaCalculationSummary;
  isEditing: boolean;
  copiedSummary: boolean;
  onCopySummary: () => void;
  onDownloadTextBrief: () => void;
  onBackToFormMobile: () => void;
  onOpenTemplates: () => void;
}

export function IdeaLivePreviewPane({
  draft,
  calc,
  isEditing,
  copiedSummary,
  onCopySummary,
  onDownloadTextBrief,
  onBackToFormMobile,
  onOpenTemplates,
}: IdeaLivePreviewPaneProps) {
  const tags = parseTags(draft.tagsText);
  const activeExperiments = draft.experiments.filter(
    (row) => row.activity.trim() !== ""
  );
  const isBlankDraft =
    !draft.title.trim() &&
    !draft.summary.trim() &&
    !draft.impactScore.trim() &&
    !draft.noveltyScore.trim() &&
    !draft.feasibilityScore.trim() &&
    activeExperiments.length === 0;

  const recommendationTone =
    calc.recommendation === "Prioritas Utama"
      ? "text-emerald-700 dark:text-emerald-400"
      : calc.recommendation === "Layak Eksperimen"
        ? "text-amber-700 dark:text-amber-400"
        : calc.recommendation === "Perlu Penajaman"
          ? "text-rose-700 dark:text-rose-400"
          : "text-muted-foreground";

  return (
    <div className="flex flex-col h-full min-h-0 bg-muted/20">
      {/* Preview Pane Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3 border-b border-border bg-card">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToFormMobile}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </button>
            <h2 className="text-sm font-semibold text-foreground truncate">
              Pratinjau Brief & Kalkulasi
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {isEditing
              ? "Memperbarui brief ide tersimpan · Masukan tetap terjaga saat beralih panel"
              : "Diperbarui otomatis setiap kali kolom formulir diubah"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onCopySummary}
            disabled={isBlankDraft}
            title="Salin ringkasan teks"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap"
          >
            {copiedSummary ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {copiedSummary ? "Tersalin" : "Salin"}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadTextBrief}
            disabled={isBlankDraft}
            title="Unduh ringkasan brief (.txt)"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">.txt</span>
          </button>
        </div>
      </div>

      {/* Scrollable Preview Content */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {/* Live Brief Document Sheet */}
        <article className="rounded-xl border border-border bg-card p-5 space-y-4">
          {isBlankDraft ? (
            <div className="py-6 text-center space-y-3">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
                <FileText className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <p className="text-sm font-medium text-foreground">
                  Pratinjau brief masih kosong
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Isi judul ide, ringkasan konsep, dan skor evaluasi di formulir sebelah kiri untuk melihat hasil brief dan kalkulasi prioritas secara langsung.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                >
                  Pilih Template Brief
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span>{draft.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{draft.stage}</span>
                  {draft.targetAudience.trim() && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Audiens: {draft.targetAudience.trim()}</span>
                    </>
                  )}
                </div>

                <h3 className="text-lg font-semibold tracking-tight text-foreground leading-snug">
                  {draft.title.trim() || "Judul ide belum diisi"}
                </h3>
              </div>

              <div className="pt-3 border-t border-border">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Ringkasan Konsep
                </p>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                  {draft.summary.trim() ||
                    "Lengkapi ringkasan masalah dan konsep pada formulir."}
                </p>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                  {tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              )}

              {/* Repeating rows preview */}
              <div className="pt-3 border-t border-border space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Rencana Eksperimen Validasi
                  </p>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {calc.completedExperiments}/{calc.experimentCount} selesai
                  </span>
                </div>

                {activeExperiments.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    Belum ada langkah eksperimen yang diisi.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {activeExperiments.map((row) => {
                      const hrs = parseOptionalNumber(row.hours) ?? 0;
                      const cst = parseOptionalNumber(row.cost) ?? 0;
                      return (
                        <li
                          key={row.id}
                          className="py-2 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            {row.done ? (
                              <CheckSquare className="w-3.5 h-3.5 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 mt-0.5 text-muted-foreground shrink-0" />
                            )}
                            <span
                              className={cn(
                                "text-foreground leading-relaxed",
                                row.done && "line-through text-muted-foreground"
                              )}
                            >
                              {row.activity.trim()}
                            </span>
                          </div>
                          <span className="text-muted-foreground tabular-nums whitespace-nowrap shrink-0">
                            {hrs} jam · {formatIDR(cst)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {draft.notes.trim() && (
                <div className="pt-3 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Catatan & Asumsi
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                    {draft.notes.trim()}
                  </p>
                </div>
              )}
            </>
          )}
        </article>

        {/* Structured Calculation Table (T07 Kalkulasi) */}
        <section
          aria-labelledby="calc-table-heading"
          className="rounded-xl border border-border bg-card overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border flex items-baseline justify-between gap-2">
            <h3
              id="calc-table-heading"
              className="text-xs font-semibold text-foreground"
            >
              Kalkulasi Evaluasi & Sumber Daya
            </h3>
            <span className={cn("text-xs font-medium", recommendationTone)}>
              {calc.recommendation}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-border/70">
                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Indeks Prioritas
                    <span className="block text-[11px] text-muted-foreground/80">
                      (Dampak × Kebaruan × Kelayakan) / 10
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-foreground tabular-nums whitespace-nowrap">
                    {calc.priorityIndex !== null
                      ? `${calc.priorityIndex.toFixed(1)} / 100`
                      : "—"}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Rincian Skor (Dampak / Kebaruan / Kelayakan)
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                    {draft.impactScore || "—"} / {draft.noveltyScore || "—"} /{" "}
                    {draft.feasibilityScore || "—"}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Total Estimasi Durasi
                    <span className="block text-[11px] text-muted-foreground/80 tabular-nums">
                      Dasar {calc.baseHours} jam + Eksperimen {calc.experimentHours} jam
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                    {calc.totalHours > 0 ? `${calc.totalHours} jam` : "—"}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Total Estimasi Biaya
                    <span className="block text-[11px] text-muted-foreground/80 tabular-nums">
                      Awal {formatIDR(calc.baseBudget)} + Eksperimen{" "}
                      {formatIDR(calc.experimentCost)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                    {calc.totalBudget > 0 ? formatIDR(calc.totalBudget) : "Rp 0"}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Efisiensi Nilai per Jam
                    <span className="block text-[11px] text-muted-foreground/80">
                      Indeks Prioritas ÷ Total Jam
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                    {calc.valuePerHour !== null
                      ? `${calc.valuePerHour.toFixed(2)} poin/jam`
                      : "—"}
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    Target Waktu & Kesiapan Validasi
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                    {draft.validationDays.trim()
                      ? `${draft.validationDays.trim()} hari`
                      : "—"}{" "}
                    · {calc.validationReadinessPct}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
