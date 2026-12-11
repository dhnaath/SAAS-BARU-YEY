import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  Square,
  Plus,
  Trash2,
  Copy,
  UploadCloud,
  PackageCheck,
  Users,
  FileCheck2,
  GitBranch,
  AlertCircle,
  Play,
} from "lucide-react";
import {
  ApprovalDecision,
  Deliverable,
  DeliverableStatus,
  StakeholderRole,
} from "../types";
import {
  APPROVAL_DECISION_LABEL,
  DELIVERABLE_STATUS_LIST,
  DELIVERABLE_STATUS_META,
  STAKEHOLDER_ROLE_LABEL,
  SUBMISSION_STATUS_LABEL,
  formatShortDate,
  getDodProgress,
  isDeliverableOverdue,
} from "../deliverableCollectionUtils";

type InspectorTab = "overview" | "versions" | "stakeholders";

interface DeliverableInspectorPaneProps {
  deliverable: Deliverable;
  currentUserName: string;
  onClose: () => void;
  onUpdate: (updates: Partial<Deliverable>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMarkDelivered: () => void;
  onAddRequirement: (description: string, isMandatory: boolean) => void;
  onToggleRequirement: (reqId: string) => void;
  onDeleteRequirement: (reqId: string) => void;
  onCreateSubmission: (fileName: string, fileSize: string, note: string) => void;
  onRecordApproval: (
    submissionId: string,
    decision: ApprovalDecision,
    comments: string
  ) => void;
  onAddStakeholder: (name: string, role: StakeholderRole, email?: string) => void;
  onRemoveStakeholder: (stakeholderId: string) => void;
}

export function DeliverableInspectorPane({
  deliverable,
  currentUserName,
  onClose,
  onUpdate,
  onDuplicate,
  onDelete,
  onMarkDelivered,
  onAddRequirement,
  onToggleRequirement,
  onDeleteRequirement,
  onCreateSubmission,
  onRecordApproval,
  onAddStakeholder,
  onRemoveStakeholder,
}: DeliverableInspectorPaneProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("overview");

  // Controlled editable overview fields synced with active deliverable
  const [titleDraft, setTitleDraft] = useState(deliverable.title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [projectDraft, setProjectDraft] = useState(deliverable.projectName ?? "");
  const [ownerDraft, setOwnerDraft] = useState(deliverable.ownerName);
  const [descDraft, setDescDraft] = useState(deliverable.description ?? "");

  // DoD draft
  const [reqDesc, setReqDesc] = useState("");
  const [reqMandatory, setReqMandatory] = useState(true);

  // Submission draft
  const [subFileName, setSubFileName] = useState("");
  const [subFileSize, setSubFileSize] = useState("2.5 MB");
  const [subNote, setSubNote] = useState("");
  const [subError, setSubError] = useState<string | null>(null);

  // Approval draft per active submission
  const [approvalDecisionBySub, setApprovalDecisionBySub] = useState<
    Record<string, ApprovalDecision>
  >({});
  const [approvalCommentBySub, setApprovalCommentBySub] = useState<Record<string, string>>({});

  // Stakeholder draft
  const [stkName, setStkName] = useState("");
  const [stkRole, setStkRole] = useState<StakeholderRole>("reviewer");
  const [stkEmail, setStkEmail] = useState("");

  // Inline delete confirmation (zero window.confirm)
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitleDraft(deliverable.title);
    setTitleError(null);
    setProjectDraft(deliverable.projectName ?? "");
    setOwnerDraft(deliverable.ownerName);
    setDescDraft(deliverable.description ?? "");
    setConfirmDelete(false);
    setSubError(null);
  }, [deliverable.id, deliverable.title, deliverable.projectName, deliverable.ownerName, deliverable.description]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const statusMeta = DELIVERABLE_STATUS_META[deliverable.status];
  const dod = getDodProgress(deliverable);
  const overdue = isDeliverableOverdue(deliverable);

  const commitTitle = () => {
    const clean = titleDraft.trim();
    if (!clean) {
      setTitleError("Judul deliverable tidak boleh kosong.");
      return;
    }
    setTitleError(null);
    if (clean !== deliverable.title) {
      onUpdate({ title: clean });
    }
  };

  const handleAddReqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reqDesc.trim();
    if (!clean) return;
    onAddRequirement(clean, reqMandatory);
    setReqDesc("");
  };

  const handleCreateSubmissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFile = subFileName.trim();
    if (!cleanFile) {
      setSubError("Nama berkas atau paket deliverable wajib diisi.");
      return;
    }
    setSubError(null);
    onCreateSubmission(cleanFile, subFileSize.trim() || "—", subNote.trim());
    setSubFileName("");
    setSubNote("");
  };

  const handleAddStakeholderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stkName.trim();
    if (!cleanName) return;
    onAddStakeholder(cleanName, stkRole, stkEmail.trim() || undefined);
    setStkName("");
    setStkEmail("");
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Detail Deliverable"
      className="fixed inset-0 z-40 flex flex-col bg-card text-card-foreground lg:static lg:inset-auto lg:z-auto lg:w-[440px] xl:w-[490px] lg:shrink-0 lg:border-l lg:border-border lg:h-full overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3 border-b border-border flex items-start justify-between gap-3 bg-card">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className={`size-2 rounded-full shrink-0 ${statusMeta.dotClass}`} />
            <span className={`font-medium ${statusMeta.textClass}`}>{statusMeta.label}</span>
            {overdue && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                  <AlertCircle className="size-3" />
                  Terlambat
                </span>
              </>
            )}
          </div>
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => {
              setTitleDraft(e.target.value);
              if (titleError) setTitleError(null);
            }}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Judul deliverable"
            className="w-full bg-transparent text-sm font-semibold text-foreground focus:outline-none focus:bg-muted/60 rounded px-1 -mx-1 py-0.5"
          />
          {titleError && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400">{titleError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Tutup Inspector (Esc)"
          aria-label="Tutup Inspector"
          className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Inspector Local Tabs */}
      <div
        role="tablist"
        aria-label="Bagian detail deliverable"
        className="flex items-center gap-1 px-4 pt-2.5 border-b border-border bg-card text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => setActiveTab("overview")}
          className={`inline-flex items-center gap-1.5 px-2.5 py-2 border-b-2 font-medium transition-colors cursor-pointer ${
            activeTab === "overview"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileCheck2 className="size-3.5" />
          Ringkasan &amp; DoD
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "versions"}
          onClick={() => setActiveTab("versions")}
          className={`inline-flex items-center gap-1.5 px-2.5 py-2 border-b-2 font-medium transition-colors cursor-pointer ${
            activeTab === "versions"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitBranch className="size-3.5" />
          Versi &amp; Approval
          <span className="tabular-nums text-[11px] text-muted-foreground">
            ({deliverable.submissions.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "stakeholders"}
          onClick={() => setActiveTab("stakeholders")}
          className={`inline-flex items-center gap-1.5 px-2.5 py-2 border-b-2 font-medium transition-colors cursor-pointer ${
            activeTab === "stakeholders"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Users className="size-3.5" />
          Stakeholder
          <span className="tabular-nums text-[11px] text-muted-foreground">
            ({deliverable.stakeholders.length})
          </span>
        </button>
      </div>

      {/* Inspector Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === "overview" && (
          <>
            {/* Contextual Next Action Strip */}
            {deliverable.status === "approved" && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-medium text-emerald-800 dark:text-emerald-200">
                    Siap diserahterimakan
                  </div>
                  <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    Deliverable telah disetujui dan siap ditandai terkirim.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onMarkDelivered}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                >
                  <PackageCheck className="size-3.5" />
                  Tandai Terkirim
                </button>
              </div>
            )}

            {deliverable.status === "not_started" && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  Deliverable belum dimulai.
                </span>
                <button
                  type="button"
                  onClick={() => onUpdate({ status: "in_progress" })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 shrink-0 transition-opacity cursor-pointer"
                >
                  <Play className="size-3" />
                  Mulai Kerjakan
                </button>
              </div>
            )}

            {(deliverable.status === "in_progress" ||
              deliverable.status === "needs_revision") && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  {deliverable.status === "needs_revision"
                    ? "Siap mengajukan versi revisi terbaru?"
                    : "Sudah siap ditinjau oleh approver?"}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("versions")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted shrink-0 transition-colors cursor-pointer"
                >
                  <UploadCloud className="size-3.5" />
                  Ajukan Versi v{deliverable.submissions.length + 1}
                </button>
              </div>
            )}

            {/* Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Status Alur
                </label>
                <select
                  value={deliverable.status}
                  onChange={(e) =>
                    onUpdate({ status: e.target.value as DeliverableStatus })
                  }
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {DELIVERABLE_STATUS_LIST.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Target Serah Terima
                </label>
                <input
                  type="date"
                  value={deliverable.dueAt ?? ""}
                  onChange={(e) => onUpdate({ dueAt: e.target.value || undefined })}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Proyek / Inisiatif
                </label>
                <input
                  type="text"
                  value={projectDraft}
                  onChange={(e) => setProjectDraft(e.target.value)}
                  onBlur={() => {
                    const clean = projectDraft.trim();
                    if (clean !== (deliverable.projectName ?? "")) {
                      onUpdate({ projectName: clean || undefined });
                    }
                  }}
                  placeholder="Tanpa Proyek"
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Penanggung Jawab (PIC)
                </label>
                <input
                  type="text"
                  value={ownerDraft}
                  onChange={(e) => setOwnerDraft(e.target.value)}
                  onBlur={() => {
                    const clean = ownerDraft.trim() || currentUserName;
                    setOwnerDraft(clean);
                    if (clean !== deliverable.ownerName) {
                      onUpdate({ ownerName: clean });
                    }
                  }}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            {/* Description */}
            <div className="text-xs">
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Deskripsi &amp; Cakupan
              </label>
              <textarea
                rows={3}
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                onBlur={() => {
                  const clean = descDraft.trim();
                  if (clean !== (deliverable.description ?? "")) {
                    onUpdate({ description: clean });
                  }
                }}
                placeholder="Tambahkan spesifikasi deliverable, format serah terima, atau catatan cakupan..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            {/* Definition of Done (DoD) Checklist */}
            <div className="pt-3 border-t border-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-foreground">
                    Definition of Done (DoD)
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Kriteria penerimaan objektif sebelum persetujuan.
                  </p>
                </div>
                <span className="text-xs font-medium tabular-nums text-foreground">
                  {dod.total > 0
                    ? `${dod.mandatoryTotal > 0 ? `${dod.mandatoryMet}/${dod.mandatoryTotal} wajib` : `${dod.met}/${dod.total}`} (${dod.percent}%)`
                    : "0 kriteria"}
                </span>
              </div>

              {dod.total > 0 && (
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      dod.isComplete ? "bg-emerald-500" : "bg-primary"
                    }`}
                    style={{ width: `${dod.percent}%` }}
                  />
                </div>
              )}

              {deliverable.requirements.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  Belum ada kriteria DoD. Tambahkan minimal satu kriteria di bawah.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {deliverable.requirements.map((req) => {
                    const isMet = req.status === "met";
                    return (
                      <li
                        key={req.id}
                        className={`rounded-lg border px-3 py-2.5 flex items-start justify-between gap-2.5 text-xs transition-colors ${
                          isMet
                            ? "border-emerald-500/30 bg-emerald-500/5"
                            : "border-border bg-background"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleRequirement(req.id)}
                            aria-label={
                              isMet
                                ? `Batalkan verifikasi ${req.description}`
                                : `Verifikasi ${req.description}`
                            }
                            className="mt-0.5 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                          >
                            {isMet ? (
                              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Square className="size-4" />
                            )}
                          </button>

                          <div className="min-w-0 space-y-0.5">
                            <div
                              className={`leading-snug ${
                                isMet
                                  ? "text-muted-foreground line-through"
                                  : "text-foreground font-medium"
                              }`}
                            >
                              {req.description}
                            </div>
                            <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                              <span
                                className={
                                  req.isMandatory
                                    ? "text-amber-700 dark:text-amber-300 font-medium"
                                    : ""
                                }
                              >
                                {req.isMandatory ? "Wajib" : "Opsional"}
                              </span>
                              {req.verifiedBy && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    Terverifikasi oleh {req.verifiedBy}
                                    {req.verifiedAt ? ` (${formatShortDate(req.verifiedAt)})` : ""}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteRequirement(req.id)}
                          aria-label="Hapus kriteria DoD"
                          className="text-muted-foreground/70 hover:text-rose-600 dark:hover:text-rose-400 p-1 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Add DoD Criterion Form */}
              <form onSubmit={handleAddReqSubmit} className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="Tambah kriteria DoD baru..."
                  className="flex-1 min-w-[160px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reqMandatory}
                    onChange={(e) => setReqMandatory(e.target.checked)}
                    className="rounded border-border"
                  />
                  Wajib
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Tambah
                </button>
              </form>
            </div>
          </>
        )}

        {activeTab === "versions" && (
          <>
            {/* Submit New Version Form */}
            <form
              onSubmit={handleCreateSubmissionSubmit}
              className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">
                  Ajukan Versi Baru (v{deliverable.submissions.length + 1})
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Otomatis mengubah status ke Diajukan
                </span>
              </div>

              {subError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">{subError}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-muted-foreground mb-1">
                    Nama Berkas / Paket
                  </label>
                  <input
                    type="text"
                    value={subFileName}
                    onChange={(e) => {
                      setSubFileName(e.target.value);
                      if (subError) setSubError(null);
                    }}
                    placeholder="Contoh: Laporan_Final_v2.pdf"
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    value={subFileSize}
                    onChange={(e) => setSubFileSize(e.target.value)}
                    placeholder="4.5 MB"
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">
                  Catatan Revisi
                </label>
                <textarea
                  rows={2}
                  value={subNote}
                  onChange={(e) => setSubNote(e.target.value)}
                  placeholder="Ringkas perubahan atau perbaikan pada versi ini..."
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
              >
                <UploadCloud className="size-3.5" />
                Ajukan Versi v{deliverable.submissions.length + 1} untuk Review
              </button>
            </form>

            {/* Version History Stack */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-foreground">
                Riwayat Versi &amp; Persetujuan
              </h3>

              {deliverable.submissions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Belum ada versi paket yang diajukan untuk deliverable ini.
                </div>
              ) : (
                [...deliverable.submissions].reverse().map((sub) => {
                  const decisionValue = approvalDecisionBySub[sub.id] ?? "approved";
                  const commentValue = approvalCommentBySub[sub.id] ?? "";
                  const canDecide =
                    sub.status !== "approved" && sub.status !== "superseded";

                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-border bg-background p-3.5 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-foreground">
                              {sub.version}
                            </span>
                            <span className="truncate font-medium text-foreground">
                              {sub.fileRefs[0]?.name || "Paket tanpa nama"}
                            </span>
                            {sub.fileRefs[0]?.size && (
                              <span className="text-[11px] text-muted-foreground shrink-0">
                                ({sub.fileRefs[0].size})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Diajukan oleh {sub.submittedBy} · {formatShortDate(sub.submittedAt)}
                          </div>
                        </div>

                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            sub.status === "approved"
                              ? "text-emerald-700 dark:text-emerald-300"
                              : sub.status === "rejected"
                              ? "text-rose-700 dark:text-rose-300"
                              : sub.status === "superseded"
                              ? "text-muted-foreground"
                              : "text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {SUBMISSION_STATUS_LABEL[sub.status]}
                        </span>
                      </div>

                      {sub.note && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {sub.note}
                        </p>
                      )}

                      {sub.approvals.length > 0 && (
                        <div className="pt-2 border-t border-border space-y-1.5">
                          <div className="text-[11px] font-medium text-muted-foreground">
                            Riwayat Keputusan
                          </div>
                          {sub.approvals.map((app) => (
                            <div
                              key={app.id}
                              className="rounded-md bg-muted/50 px-2.5 py-2 space-y-0.5 text-[11px]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-foreground">
                                  {app.approverName}
                                </span>
                                <span
                                  className={`font-medium ${
                                    app.decision === "approved"
                                      ? "text-emerald-700 dark:text-emerald-300"
                                      : app.decision === "rejected"
                                      ? "text-rose-700 dark:text-rose-300"
                                      : "text-orange-700 dark:text-orange-300"
                                  }`}
                                >
                                  {APPROVAL_DECISION_LABEL[app.decision]}
                                </span>
                              </div>
                              {app.comments && (
                                <p className="text-muted-foreground">&ldquo;{app.comments}&rdquo;</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {canDecide && (
                        <div className="pt-2.5 border-t border-border space-y-2">
                          <div className="text-[11px] font-medium text-foreground">
                            Catat Keputusan Persetujuan
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={decisionValue}
                              onChange={(e) =>
                                setApprovalDecisionBySub((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value as ApprovalDecision,
                                }))
                              }
                              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            >
                              <option value="approved">Setujui</option>
                              <option value="needs_revision">Perlu Revisi</option>
                              <option value="rejected">Tolak</option>
                            </select>
                            <input
                              type="text"
                              value={commentValue}
                              onChange={(e) =>
                                setApprovalCommentBySub((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              placeholder="Catatan keputusan (opsional)..."
                              className="flex-1 min-w-[140px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onRecordApproval(sub.id, decisionValue, commentValue.trim());
                                setApprovalCommentBySub((prev) => ({ ...prev, [sub.id]: "" }));
                              }}
                              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {activeTab === "stakeholders" && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground">
                Daftar Pemangku Kepentingan ({deliverable.stakeholders.length})
              </h3>
              {deliverable.stakeholders.length === 0 ? (
                <p className="text-muted-foreground py-2">
                  Belum ada pemangku kepentingan yang dicatat.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {deliverable.stakeholders.map((stk) => (
                    <li
                      key={stk.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-foreground truncate">{stk.name}</div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
                          <span>{STAKEHOLDER_ROLE_LABEL[stk.role]}</span>
                          {stk.email && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{stk.email}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveStakeholder(stk.id)}
                        aria-label={`Hapus ${stk.name}`}
                        className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 p-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              onSubmit={handleAddStakeholderSubmit}
              className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2.5"
            >
              <div className="font-medium text-foreground">Tambah Pemangku Kepentingan</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stkName}
                  onChange={(e) => setStkName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <select
                  value={stkRole}
                  onChange={(e) => setStkRole(e.target.value as StakeholderRole)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="owner">Penanggung Jawab</option>
                  <option value="reviewer">Reviewer</option>
                  <option value="approver">Approver</option>
                  <option value="recipient">Penerima</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={stkEmail}
                  onChange={(e) => setStkEmail(e.target.value)}
                  placeholder="Email (opsional)"
                  className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Tambah
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Inspector Footer: Duplicate & Inline-Confirmed Delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onDuplicate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <Copy className="size-3.5" />
          Duplikat
        </button>

        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              Hapus item?
            </span>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            Hapus
          </button>
        )}
      </div>
    </aside>
  );
}
