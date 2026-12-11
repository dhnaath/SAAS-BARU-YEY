import React from "react";
import { LayoutTemplate, X } from "lucide-react";
import { WritingTemplate } from "../types";
import { WRITING_TEMPLATES } from "../writingWorkspaceUtils";

interface WritingTemplatesModalProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (tpl: WritingTemplate) => void;
}

export function WritingTemplatesModal({
  open,
  onClose,
  onApplyTemplate,
}: WritingTemplatesModalProps) {
  if (!open) return null;

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="writing-templates-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
          <div>
            <h2
              id="writing-templates-title"
              className="text-base font-semibold text-foreground flex items-center gap-2"
            >
              <LayoutTemplate className="w-4 h-4 text-muted-foreground" />
              Katalog Template Naskah
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Pilih kerangka tulisan untuk langsung membuka draf terstruktur lengkap dengan subjudul dan outline awal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup katalog template"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {WRITING_TEMPLATES.map((tpl) => {
            const headingCount = tpl.blocks.filter(
              (b) => b.type === "h1" || b.type === "h2" || b.type === "h3"
            ).length;
            return (
              <div
                key={tpl.id}
                className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    {tpl.category} · {headingCount} subjudul ·{" "}
                    {tpl.blocks.length} blok awal
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(tpl);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0"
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
