import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  CollaborationItem,
  CollaborationKind,
  CollaborationPriority,
  CollaborationStage,
} from "../types";
import {
  COLLABORATION_STAGES,
  DEFAULT_TEAMS_CATALOG,
  KIND_META,
  PRIORITY_META,
} from "../collaborationPipelineUtils";

interface CreateCollaborationModalProps {
  isOpen: boolean;
  initialStage: CollaborationStage;
  onClose: () => void;
  onCreate: (
    payload: Omit<CollaborationItem, "id" | "createdAt" | "updatedAt">
  ) => void;
}

export function CreateCollaborationModal({
  isOpen,
  initialStage,
  onClose,
  onCreate,
}: CreateCollaborationModalProps) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [stage, setStage] = useState<CollaborationStage>(initialStage);
  const [priority, setPriority] = useState<CollaborationPriority>("medium");
  const [kind, setKind] = useState<CollaborationKind>("cross_team");
  const [teamName, setTeamName] = useState(DEFAULT_TEAMS_CATALOG[0]);
  const [requesterName, setRequesterName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStage(initialStage);
    setError(null);
  }, [isOpen, initialStage]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError("Judul item kolaborasi wajib diisi minimal 3 karakter.");
      return;
    }

    const req = requesterName.trim() || "Anda";
    const owner = ownerName.trim() || req;
    const collaborators = Array.from(new Set([req, owner].filter(Boolean)));

    onCreate({
      title: trimmedTitle,
      summary: summary.trim(),
      stage,
      priority,
      kind,
      teamName: teamName.trim() || "Tim Operasional",
      requesterName: req,
      ownerName: owner,
      collaborators,
      targetDate: targetDate || undefined,
      checklist: [],
    });

    setTitle("");
    setSummary("");
    setPriority("medium");
    setKind("cross_team");
    setRequesterName("");
    setOwnerName("");
    setTargetDate("");
    setError(null);
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-collab-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h2
              id="create-collab-modal-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Item Kolaborasi
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Tambahkan permintaan, review, serah terima, atau inisiatif lintas tim.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="create-collab-title" className="font-medium text-foreground">
              Judul Kolaborasi <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-collab-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Review SOP onboarding mitra bersama tim Legal"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="create-collab-stage" className="font-medium text-foreground">
                Tahap Awal
              </label>
              <select
                id="create-collab-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as CollaborationStage)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {COLLABORATION_STAGES.map((s) => (
                  <option key={s.stage} value={s.stage}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-collab-prio" className="font-medium text-foreground">
                Prioritas
              </label>
              <select
                id="create-collab-prio"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as CollaborationPriority)
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {(Object.keys(PRIORITY_META) as CollaborationPriority[]).map(
                  (p) => (
                    <option key={p} value={p}>
                      {PRIORITY_META[p].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-collab-kind" className="font-medium text-foreground">
                Jenis Kolaborasi
              </label>
              <select
                id="create-collab-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as CollaborationKind)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {(Object.keys(KIND_META) as CollaborationKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_META[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-collab-team" className="font-medium text-foreground">
                Tim / Kanal
              </label>
              <input
                id="create-collab-team"
                list="create-collab-teams"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              />
              <datalist id="create-collab-teams">
                {DEFAULT_TEAMS_CATALOG.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-collab-req" className="font-medium text-foreground">
                Pengusul
              </label>
              <input
                id="create-collab-req"
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="Nama pengusul"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-collab-owner" className="font-medium text-foreground">
                PIC Koordinasi
              </label>
              <input
                id="create-collab-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Penanggung jawab"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-collab-date" className="font-medium text-foreground">
              Target Selesai (opsional)
            </label>
            <input
              id="create-collab-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-collab-summary" className="font-medium text-foreground">
              Ringkasan &amp; Konteks
            </label>
            <textarea
              id="create-collab-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Tuliskan tujuan koordinasi, pihak yang perlu meninjau, atau luaran yang diharapkan..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Simpan Item</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
