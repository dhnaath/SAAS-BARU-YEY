import React from "react";
import { LayoutTemplate, X } from "lucide-react";
import { IdeaBriefTemplate } from "../types";
import { IDEA_BRIEF_TEMPLATES, formatIDR, parseOptionalNumber } from "../creativeIdeasUtils";

interface IdeaTemplatesDrawerProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (template: IdeaBriefTemplate) => void;
}

export function IdeaTemplatesDrawer({
  open,
  onClose,
  onApplyTemplate,
}: IdeaTemplatesDrawerProps) {
  if (!open) return null;

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idea-templates-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
          <div>
            <h2
              id="idea-templates-title"
              className="text-base font-semibold text-foreground flex items-center gap-2"
            >
              <LayoutTemplate className="w-4 h-4 text-muted-foreground" />
              Katalog Template Brief Ide
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Template mengisi struktur awal formulir di draft aktif. Data baru akan tersimpan hanya setelah Anda menekan Simpan Ide.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup katalog template"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {IDEA_BRIEF_TEMPLATES.map((tpl) => {
            const totalBudget =
              (parseOptionalNumber(tpl.draft.baseBudget) ?? 0) +
              tpl.draft.experiments.reduce(
                (sum, row) => sum + (parseOptionalNumber(row.cost) ?? 0),
                0
              );
            const totalHours =
              (parseOptionalNumber(tpl.draft.baseHours) ?? 0) +
              tpl.draft.experiments.reduce(
                (sum, row) => sum + (parseOptionalNumber(row.hours) ?? 0),
                0
              );

            return (
              <div
                key={tpl.id}
                className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground">
                    {tpl.category} · {tpl.draft.stage} ·{" "}
                    <span className="tabular-nums">
                      {tpl.draft.experiments.length} baris eksperimen
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tpl.description}
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums pt-0.5">
                    Estimasi bawaan: {totalHours} jam · {formatIDR(totalBudget)} ·{" "}
                    {tpl.draft.validationDays} hari
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(tpl);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  Gunakan Template
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
