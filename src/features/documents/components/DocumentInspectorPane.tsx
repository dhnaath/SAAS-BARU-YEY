import React, { useEffect, useState } from "react";
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  History,
  MessageSquare,
  RotateCcw,
  Save,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Activity,
  Category,
  Comment,
  ConfidentialityLevel,
  DocumentItem,
  DocumentVersion,
  Folder,
  ReviewAssignment,
} from "../types";
import {
  CONFIDENTIALITY_OPTIONS,
  STATUS_LABEL_ID,
  STATUS_TONE_CLASS,
  buildDocumentMarkdownExport,
  formatDocDate,
  formatDocDateTime,
} from "../documentManagerUtils";

type InspectorTab = "content" | "versions" | "activity";
type InlineActionMode = null | "submit_review" | "reject" | "revise" | "confirm_delete";

interface DocumentInspectorPaneProps {
  doc: DocumentItem;
  currentVersion: DocumentVersion | null;
  docVersions: DocumentVersion[];
  docAssignments: ReviewAssignment[];
  docComments: Comment[];
  docActivities: Activity[];
  categories: Category[];
  folders: Folder[];
  onClose: () => void;
  onUpdateDocument: (
    id: string,
    updates: Partial<DocumentItem>,
    content?: string
  ) => void;
  onSubmitForReview: (
    docId: string,
    reviewerName: string,
    role: "reviewer" | "approver"
  ) => void;
  onApprove: (docId: string, approverName: string, comment?: string) => void;
  onReject: (
    docId: string,
    reviewerName: string,
    reason: string
  ) => { success: boolean; message?: string };
  onPublish: (docId: string) => void;
  onRevise: (docId: string, isMajor: boolean, summary: string) => void;
  onDuplicate: (docId: string) => void;
  onArchive: (docId: string) => void;
  onRestore: (docId: string) => void;
  onDelete: (docId: string) => { success: boolean; message?: string };
  onAddComment: (docId: string, content: string, versionId?: string) => void;
  onNotify: (msg: string) => void;
}

export function DocumentInspectorPane({
  doc,
  currentVersion,
  docVersions,
  docAssignments,
  docComments,
  docActivities,
  categories,
  folders,
  onClose,
  onUpdateDocument,
  onSubmitForReview,
  onApprove,
  onReject,
  onPublish,
  onRevise,
  onDuplicate,
  onArchive,
  onRestore,
  onDelete,
  onAddComment,
  onNotify,
}: DocumentInspectorPaneProps) {
  const [tab, setTab] = useState<InspectorTab>("content");
  const [isEditing, setIsEditing] = useState(false);
  const [actionMode, setActionMode] = useState<InlineActionMode>(null);

  // Inline edit state
  const [editTitle, setEditTitle] = useState(doc.title);
  const [editDesc, setEditDesc] = useState(doc.description || "");
  const [editDept, setEditDept] = useState(doc.metadata.department || "");
  const [editDocNum, setEditDocNum] = useState(doc.metadata.documentNumber || "");
  const [editCategory, setEditCategory] = useState(doc.documentType || "");
  const [editFolder, setEditFolder] = useState(doc.folderId || "");
  const [editConfidentiality, setEditConfidentiality] =
    useState<ConfidentialityLevel>(doc.confidentiality);
  const [editEffectiveDate, setEditEffectiveDate] = useState(doc.effectiveDate || "");
  const [editExpiryDate, setEditExpiryDate] = useState(doc.expiryDate || "");
  const [editTagsText, setEditTagsText] = useState(doc.tags.join(", "));
  const [editContent, setEditContent] = useState(currentVersion?.content || "");

  // Inline lifecycle form state
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRole, setReviewerRole] = useState<"reviewer" | "approver">("approver");
  const [rejectReason, setRejectReason] = useState("");
  const [reviseSummary, setReviseSummary] = useState("");
  const [reviseMajor, setReviseMajor] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    setIsEditing(false);
    setActionMode(null);
    setInlineError(null);
    setEditTitle(doc.title);
    setEditDesc(doc.description || "");
    setEditDept(doc.metadata.department || "");
    setEditDocNum(doc.metadata.documentNumber || "");
    setEditCategory(doc.documentType || categories[0]?.id || "");
    setEditFolder(doc.folderId || folders[0]?.id || "");
    setEditConfidentiality(doc.confidentiality);
    setEditEffectiveDate(doc.effectiveDate || "");
    setEditExpiryDate(doc.expiryDate || "");
    setEditTagsText(doc.tags.join(", "));
    setEditContent(currentVersion?.content || "");
  }, [doc, currentVersion, categories, folders]);

  const canEdit = doc.status === "Draft" || doc.status === "Rejected";
  const categoryName =
    categories.find((c) => c.id === doc.documentType)?.name || "Umum";
  const folderName =
    folders.find((f) => f.id === doc.folderId)?.name || "Tanpa folder";

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editTitle.trim().length < 3) {
      setInlineError("Judul dokumen minimal 3 karakter.");
      return;
    }
    const tags = Array.from(
      new Set(
        editTagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
    onUpdateDocument(
      doc.id,
      {
        title: editTitle.trim(),
        description: editDesc.trim(),
        documentType: editCategory,
        folderId: editFolder,
        confidentiality: editConfidentiality,
        effectiveDate: editEffectiveDate || undefined,
        expiryDate: editExpiryDate || undefined,
        tags,
        metadata: {
          ...doc.metadata,
          department: editDept.trim() || doc.metadata.department,
          documentNumber: editDocNum.trim() || doc.metadata.documentNumber,
          confidentiality: editConfidentiality,
          effectiveDate: editEffectiveDate || undefined,
          expiryDate: editExpiryDate || undefined,
        },
      },
      editContent
    );
    setIsEditing(false);
    setInlineError(null);
    onNotify("Perubahan dokumen tersimpan.");
  };

  const handleExportMarkdown = () => {
    const md = buildDocumentMarkdownExport(
      doc,
      currentVersion,
      categoryName,
      folderName
    );
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = doc.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "dokumen"}-v${currentVersion?.versionNumber || "0.1"}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Dokumen diunduh dalam format Markdown (.md).");
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(doc.id, commentText.trim(), currentVersion?.id);
    setCommentText("");
    onNotify("Catatan ditambahkan ke dokumen.");
  };

  return (
    <aside
      aria-label="Inspector rincian dokumen"
      className="flex flex-col h-full min-h-0 bg-card border-l border-border"
    >
      {/* Inspector Header */}
      <div className="shrink-0 px-4 py-3 border-b border-border space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
              <button
                type="button"
                onClick={onClose}
                className="lg:hidden inline-flex items-center gap-1 font-medium text-foreground mr-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Daftar
              </button>
              <span className="font-mono">
                {doc.metadata.documentNumber || "Tanpa nomor"}
              </span>
              <span aria-hidden="true">·</span>
              <span className={cn("font-medium", STATUS_TONE_CLASS[doc.status])}>
                {STATUS_LABEL_ID[doc.status]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                v{currentVersion?.versionNumber || "0.1"}
              </span>
            </div>
            <h2 className="mt-1 text-sm font-semibold text-foreground leading-snug">
              {doc.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Tutup panel rincian"
            aria-label="Tutup panel rincian"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lifecycle Action Row */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {canEdit && !isEditing && (
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setTab("content");
                setActionMode(null);
              }}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3 h-3" />
              Sunting
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setActionMode(actionMode === "submit_review" ? null : "submit_review");
                setInlineError(null);
              }}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Send className="w-3 h-3" />
              Ajukan Review
            </button>
          )}

          {doc.status === "In Review" && (
            <>
              <button
                type="button"
                onClick={() => {
                  const pending = docAssignments.find((a) => a.status === "pending");
                  onApprove(doc.id, pending?.reviewerName || doc.ownerName);
                  setActionMode(null);
                  onNotify("Dokumen disetujui (Approved).");
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3" />
                Setujui
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMode(actionMode === "reject" ? null : "reject");
                  setInlineError(null);
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-muted transition-colors whitespace-nowrap"
              >
                <XCircle className="w-3 h-3" />
                Tolak
              </button>
            </>
          )}

          {(doc.status === "Approved" || doc.status === "Draft") && (
            <button
              type="button"
              onClick={() => {
                onPublish(doc.id);
                setActionMode(null);
                onNotify("Dokumen dipublikasikan secara resmi.");
              }}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-muted transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-3 h-3" />
              Publikasikan
            </button>
          )}

          {doc.status === "Published" && (
            <button
              type="button"
              onClick={() => {
                setActionMode(actionMode === "revise" ? null : "revise");
                setInlineError(null);
              }}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-3 h-3" />
              Buat Revisi
            </button>
          )}

          <button
            type="button"
            onClick={handleExportMarkdown}
            title="Unduh Markdown (.md)"
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            .md
          </button>

          <button
            type="button"
            onClick={() => {
              onDuplicate(doc.id);
              onNotify("Salinan dokumen dibuat sebagai Draft baru.");
            }}
            title="Duplikat sebagai Draft"
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
          >
            <Copy className="w-3 h-3" />
          </button>

          {doc.status === "Archived" ? (
            <button
              type="button"
              onClick={() => {
                onRestore(doc.id);
                onNotify("Dokumen dipulihkan dari arsip.");
              }}
              title="Pulihkan dari arsip"
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Pulihkan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onArchive(doc.id);
                onNotify("Dokumen dipindahkan ke arsip.");
              }}
              title="Arsipkan dokumen"
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <Archive className="w-3 h-3" />
            </button>
          )}

          {doc.status === "Draft" && !doc.publishedAt && (
            <button
              type="button"
              onClick={() =>
                setActionMode(
                  actionMode === "confirm_delete" ? null : "confirm_delete"
                )
              }
              title="Hapus permanen draft"
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Inline Action Forms (Zero modals / zero window.confirm) */}
        {actionMode === "submit_review" && (
          <div className="mt-2 rounded-lg border border-border bg-background p-3 space-y-2">
            <p className="text-xs font-medium text-foreground">
              Ajukan Peninjauan Dokumen
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2">
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Nama peninjau / penyetuju"
                className="h-8 rounded-md border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <select
                value={reviewerRole}
                onChange={(e) =>
                  setReviewerRole(e.target.value as "reviewer" | "approver")
                }
                className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground"
              >
                <option value="approver">Approver</option>
                <option value="reviewer">Reviewer</option>
              </select>
            </div>
            {inlineError && (
              <p className="text-xs text-destructive">{inlineError}</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionMode(null)}
                className="h-7 px-2.5 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (reviewerName.trim().length < 2) {
                    setInlineError("Masukkan nama peninjau terlebih dahulu.");
                    return;
                  }
                  onSubmitForReview(doc.id, reviewerName.trim(), reviewerRole);
                  setReviewerName("");
                  setActionMode(null);
                  setInlineError(null);
                  onNotify("Dokumen diajukan untuk peninjauan.");
                }}
                className="h-7 px-3 rounded-md bg-foreground text-background text-xs font-medium"
              >
                Kirim Pengajuan
              </button>
            </div>
          </div>
        )}

        {actionMode === "reject" && (
          <div className="mt-2 rounded-lg border border-border bg-background p-3 space-y-2">
            <p className="text-xs font-medium text-foreground">
              Kembalikan ke Draft dengan Catatan Revisi
            </p>
            <textarea
              rows={2}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Tuliskan alasan revisi yang harus diperbaiki..."
              className="w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {inlineError && (
              <p className="text-xs text-destructive">{inlineError}</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionMode(null)}
                className="h-7 px-2.5 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const pending = docAssignments.find(
                    (a) => a.status === "pending"
                  );
                  const res = onReject(
                    doc.id,
                    pending?.reviewerName || doc.ownerName,
                    rejectReason
                  );
                  if (!res.success) {
                    setInlineError(res.message || "Alasan penolakan wajib diisi.");
                    return;
                  }
                  setRejectReason("");
                  setActionMode(null);
                  setInlineError(null);
                  onNotify("Dokumen dikembalikan ke Draft beserta alasan revisi.");
                }}
                className="h-7 px-3 rounded-md bg-destructive text-destructive-foreground text-xs font-medium"
              >
                Tolak & Kembalikan
              </button>
            </div>
          </div>
        )}

        {actionMode === "revise" && (
          <div className="mt-2 rounded-lg border border-border bg-background p-3 space-y-2">
            <p className="text-xs font-medium text-foreground">
              Mulai Draf Revisi Versi Baru
            </p>
            <input
              type="text"
              value={reviseSummary}
              onChange={(e) => setReviseSummary(e.target.value)}
              placeholder="Ringkasan perubahan revisi (mis. Pembaruan pasal 3)"
              className="w-full h-8 rounded-md border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={reviseMajor}
                onChange={(e) => setReviseMajor(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              Revisi mayor (naikkan versi utama, mis. v2.0)
            </label>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionMode(null)}
                className="h-7 px-2.5 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onRevise(
                    doc.id,
                    reviseMajor,
                    reviseSummary.trim() || "Pembaruan berkala dokumen"
                  );
                  setReviseSummary("");
                  setReviseMajor(false);
                  setActionMode(null);
                  onNotify("Versi revisi baru dibuat dalam status Draft.");
                }}
                className="h-7 px-3 rounded-md bg-foreground text-background text-xs font-medium"
              >
                Buat Versi Baru
              </button>
            </div>
          </div>
        )}

        {actionMode === "confirm_delete" && (
          <div className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 flex items-center justify-between gap-2 text-xs">
            <span className="text-foreground">
              Hapus permanen draft dokumen ini?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActionMode(null)}
                className="h-7 px-2.5 rounded-md border border-border bg-card text-foreground"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = onDelete(doc.id);
                  if (!res.success && res.message) {
                    onNotify(res.message);
                  } else {
                    onNotify("Draft dokumen dihapus permanen.");
                  }
                }}
                className="h-7 px-2.5 rounded-md bg-destructive text-destructive-foreground font-medium"
              >
                Hapus
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inspector Tabs */}
      <div className="shrink-0 px-4 border-b border-border flex items-center gap-4 text-xs">
        <button
          type="button"
          onClick={() => setTab("content")}
          className={cn(
            "py-2.5 font-medium border-b-2 transition-colors whitespace-nowrap",
            tab === "content"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Ringkasan & Isi
        </button>
        <button
          type="button"
          onClick={() => setTab("versions")}
          className={cn(
            "py-2.5 font-medium border-b-2 transition-colors whitespace-nowrap tabular-nums",
            tab === "versions"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Versi ({docVersions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("activity")}
          className={cn(
            "py-2.5 font-medium border-b-2 transition-colors whitespace-nowrap tabular-nums",
            tab === "activity"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          Catatan & Riwayat ({docComments.length + docActivities.length})
        </button>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === "content" && isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            {inlineError && (
              <p className="text-xs text-destructive">{inlineError}</p>
            )}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Judul Dokumen
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Nomor Dokumen
                </label>
                <input
                  type="text"
                  value={editDocNum}
                  onChange={(e) => setEditDocNum(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs font-mono text-foreground"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Departemen
                </label>
                <input
                  type="text"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Kategori
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Kerahasiaan
                </label>
                <select
                  value={editConfidentiality}
                  onChange={(e) =>
                    setEditConfidentiality(
                      e.target.value as ConfidentialityLevel
                    )
                  }
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
                >
                  {CONFIDENTIALITY_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Tanggal Berlaku
                </label>
                <input
                  type="date"
                  value={editEffectiveDate}
                  onChange={(e) => setEditEffectiveDate(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Tanggal Kedaluwarsa
                </label>
                <input
                  type="date"
                  value={editExpiryDate}
                  onChange={(e) => setEditExpiryDate(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Ringkasan Singkat
              </label>
              <input
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Tag (pisah koma)
              </label>
              <input
                type="text"
                value={editTagsText}
                onChange={(e) => setEditTagsText(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Konten Dokumen (v{currentVersion?.versionNumber || "0.1"})
              </label>
              <textarea
                rows={9}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono leading-relaxed text-foreground resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setInlineError(null);
                }}
                className="h-8 px-3 rounded-md border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-foreground text-background text-xs font-medium"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Perubahan
              </button>
            </div>
          </form>
        ) : tab === "content" ? (
          <>
            {/* Metadata Definition Grid */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-border">
              <div>
                <dt className="text-muted-foreground">Kategori</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {categoryName}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Folder</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {folderName}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Departemen</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {doc.metadata.department || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Kerahasiaan</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {doc.confidentiality}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Pemilik</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {doc.ownerName}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Diperbarui</dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatDocDate(doc.updatedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Berlaku</dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatDocDate(doc.effectiveDate)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Kedaluwarsa</dt>
                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                  {formatDocDate(doc.expiryDate)}
                </dd>
              </div>
            </dl>

            {doc.description && (
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Ringkasan
                </p>
                <p className="text-xs text-foreground/90 leading-relaxed">
                  {doc.description}
                </p>
              </div>
            )}

            {doc.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                {doc.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            )}

            {/* Document Body Content */}
            <div className="pt-3 border-t border-border space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold text-foreground">
                  Isi Dokumen (v{currentVersion?.versionNumber || "0.1"})
                </h3>
                {!canEdit && (
                  <span className="text-[11px] text-muted-foreground">
                    Terkunci pada status {STATUS_LABEL_ID[doc.status]}
                  </span>
                )}
              </div>
              <div className="rounded-lg border border-border bg-background p-3.5 text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap font-sans">
                {currentVersion?.content || "Belum ada isi konten pada versi ini."}
              </div>
            </div>
          </>
        ) : tab === "versions" ? (
          <div className="space-y-3">
            {docVersions.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum ada riwayat versi tercatat.
              </p>
            ) : (
              docVersions.map((ver) => {
                const isCurrent = ver.id === doc.currentVersionId;
                return (
                  <div
                    key={ver.id}
                    className="rounded-lg border border-border bg-background p-3 space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold font-mono text-foreground tabular-nums">
                        v{ver.versionNumber}{" "}
                        {isCurrent && (
                          <span className="font-sans font-normal text-muted-foreground">
                            · Versi aktif
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDocDateTime(ver.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-foreground/90">
                      {ver.changeSummary}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Oleh {ver.createdBy} · Status: {ver.status}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Review Assignments */}
            {docAssignments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-foreground">
                  Peninjauan & Persetujuan
                </h3>
                <div className="space-y-2">
                  {docAssignments.map((asg) => (
                    <div
                      key={asg.id}
                      className="rounded-lg border border-border bg-background p-3 text-xs space-y-1"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {asg.reviewerName}
                        </span>
                        <span className="text-[11px] text-muted-foreground capitalize">
                          {asg.role} · {asg.status}
                        </span>
                      </div>
                      {asg.comment && (
                        <p className="text-muted-foreground">{asg.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                Catatan Diskusi ({docComments.length})
              </h3>
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Tulis catatan untuk dokumen ini..."
                  className="flex-1 h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-md bg-foreground text-background text-xs font-medium whitespace-nowrap"
                >
                  Kirim
                </button>
              </form>
              {docComments.length > 0 && (
                <div className="space-y-2">
                  {docComments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className="rounded-lg border border-border bg-background p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {cmt.userName}
                        </span>
                        <span className="tabular-nums">
                          {formatDocDateTime(cmt.createdAt)}
                        </span>
                      </div>
                      <p className="text-foreground/90">{cmt.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity Log */}
            <div className="space-y-2 pt-3 border-t border-border">
              <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-muted-foreground" />
                Jejak Aktivitas
              </h3>
              {docActivities.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada aktivitas tercatat.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {docActivities.map((act) => (
                    <li key={act.id} className="py-2 text-xs space-y-0.5">
                      <p className="text-foreground/90">{act.description}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDocDateTime(act.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
