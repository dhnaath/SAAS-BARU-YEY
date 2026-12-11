import React, { useState } from "react";
import { AlertCircle, X } from "lucide-react";
import {
  Category,
  ConfidentialityLevel,
  DocumentTemplate,
  Folder,
} from "../types";
import { buildTemplateContent } from "../store";
import { CONFIDENTIALITY_OPTIONS } from "../documentManagerUtils";

interface CreateDocumentModalProps {
  open: boolean;
  categories: Category[];
  folders: Folder[];
  templates: DocumentTemplate[];
  onClose: () => void;
  onCreate: (input: {
    title: string;
    description?: string;
    documentType?: string;
    folderId?: string;
    tags?: string[];
    confidentiality?: ConfidentialityLevel;
    documentNumber?: string;
    department?: string;
    content?: string;
    effectiveDate?: string;
    expiryDate?: string;
  }) => void;
}

export function CreateDocumentModal({
  open,
  categories,
  folders,
  templates,
  onClose,
  onCreate,
}: CreateDocumentModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [documentType, setDocumentType] = useState(
    categories[0]?.id || "cat-sop"
  );
  const [folderId, setFolderId] = useState(folders[0]?.id || "fld-ops");
  const [department, setDepartment] = useState("Operasional");
  const [documentNumber, setDocumentNumber] = useState("");
  const [confidentiality, setConfidentiality] =
    useState<ConfidentialityLevel>("Internal");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDocumentType(categories[0]?.id || "cat-sop");
    setFolderId(folders[0]?.id || "fld-ops");
    setDepartment("Operasional");
    setDocumentNumber("");
    setConfidentiality("Internal");
    setEffectiveDate("");
    setExpiryDate("");
    setTagsText("");
    setContent("");
    setError(null);
  };

  const applyTemplateToForm = (tpl: DocumentTemplate) => {
    setTitle(tpl.title);
    setDescription(tpl.description);
    setDocumentType(tpl.documentType);
    setConfidentiality(tpl.suggestedConfidentiality);
    setTagsText(tpl.tags.join(", "));
    setContent(buildTemplateContent(tpl.defaultSections));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError("Judul dokumen wajib diisi (minimal 3 karakter).");
      return;
    }
    const tags = Array.from(
      new Set(
        tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
    onCreate({
      title: title.trim(),
      description: description.trim() || undefined,
      documentType,
      folderId,
      department: department.trim() || "Operasional",
      documentNumber: documentNumber.trim() || undefined,
      confidentiality,
      effectiveDate: effectiveDate || undefined,
      expiryDate: expiryDate || undefined,
      tags: tags.length > 0 ? tags : ["Internal"],
      content: content.trim() || undefined,
    });
    resetForm();
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-doc-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-doc-title"
              className="text-base font-semibold text-foreground"
            >
              Tambah Dokumen Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dokumen baru dimulai dalam status Draft (v0.1).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick Template Prefill */}
          {templates.length > 0 && (
            <div className="pb-3 border-b border-border space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Isi cepat dari template (opsional):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplateToForm(tpl)}
                    className="h-7 px-2.5 rounded-md border border-border bg-background text-xs text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="new-doc-title"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Judul Dokumen <span className="text-destructive">*</span>
              </label>
              <input
                id="new-doc-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Mis. Pedoman Produksi Editorial Q4"
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="new-doc-cat"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Kategori
              </label>
              <select
                id="new-doc-cat"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-doc-folder"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Folder
              </label>
              <select
                id="new-doc-folder"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-doc-num"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Nomor Dokumen (opsional)
              </label>
              <input
                id="new-doc-num"
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder="Otomatis jika dikosongkan"
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-mono text-foreground"
              />
            </div>

            <div>
              <label
                htmlFor="new-doc-dept"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Departemen / Divisi
              </label>
              <input
                id="new-doc-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label
                htmlFor="new-doc-conf"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Tingkat Kerahasiaan
              </label>
              <select
                id="new-doc-conf"
                value={confidentiality}
                onChange={(e) =>
                  setConfidentiality(e.target.value as ConfidentialityLevel)
                }
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
              >
                {CONFIDENTIALITY_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-doc-tags"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Tag (pisah koma)
              </label>
              <input
                id="new-doc-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Mis. Editorial, SOP, Audit"
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label
                htmlFor="new-doc-eff"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Tanggal Berlaku
              </label>
              <input
                id="new-doc-eff"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-doc-exp"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Tanggal Kedaluwarsa
              </label>
              <input
                id="new-doc-exp"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-doc-desc"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Ringkasan Singkat
              </label>
              <input
                id="new-doc-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tujuan atau ruang lingkup dokumen dalam 1 kalimat"
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-doc-content"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Isi Awal Dokumen
              </label>
              <textarea
                id="new-doc-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="## 1. Tujuan&#10;Tuliskan isi draf dokumen di sini..."
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-mono leading-relaxed text-foreground resize-y"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90"
            >
              Simpan Draft Dokumen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
