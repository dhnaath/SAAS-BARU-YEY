import React from "react";
import { LayoutTemplate, X } from "lucide-react";
import { Category, DocumentTemplate } from "../types";

interface DocumentTemplatesModalProps {
  open: boolean;
  templates: DocumentTemplate[];
  categories: Category[];
  onClose: () => void;
  onApplyTemplate: (template: DocumentTemplate) => void;
}

export function DocumentTemplatesModal({
  open,
  templates,
  categories,
  onClose,
  onApplyTemplate,
}: DocumentTemplatesModalProps) {
  if (!open) return null;

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-templates-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
          <div>
            <h2
              id="doc-templates-title"
              className="text-base font-semibold text-foreground flex items-center gap-2"
            >
              <LayoutTemplate className="w-4 h-4 text-muted-foreground" />
              Katalog Template Dokumen
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Pilih template untuk membuat dokumen Draft baru (v0.1) lengkap dengan struktur bagian baku.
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
          {templates.map((tpl) => {
            const catName =
              categories.find((c) => c.id === tpl.documentType)?.name || "Umum";
            return (
              <div
                key={tpl.id}
                className="rounded-xl border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    {catName} · {tpl.suggestedConfidentiality} ·{" "}
                    {tpl.defaultSections.length} bagian struktur
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {tpl.title}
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
                  Buat dari Template
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
