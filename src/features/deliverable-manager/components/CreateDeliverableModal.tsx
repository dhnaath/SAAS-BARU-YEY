import React, { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { DeliverableStatus } from "../types";
import { DELIVERABLE_STATUS_LIST, getTodayIsoDate } from "../deliverableCollectionUtils";

export interface CreateDeliverablePayload {
  title: string;
  description: string;
  projectName: string;
  ownerName: string;
  dueAt: string;
  status: DeliverableStatus;
  initialRequirements: { description: string; isMandatory: boolean }[];
}

interface CreateDeliverableModalProps {
  isOpen: boolean;
  defaultOwnerName: string;
  existingProjects: string[];
  onClose: () => void;
  onCreate: (payload: CreateDeliverablePayload) => void;
}

export function CreateDeliverableModal({
  isOpen,
  defaultOwnerName,
  existingProjects,
  onClose,
  onCreate,
}: CreateDeliverableModalProps) {
  const [title, setTitle] = useState("");
  const [projectName, setProjectName] = useState("");
  const [ownerName, setOwnerName] = useState(defaultOwnerName);
  const [dueAt, setDueAt] = useState(getTodayIsoDate());
  const [status, setStatus] = useState<DeliverableStatus>("not_started");
  const [description, setDescription] = useState("");
  const [reqDraft, setReqDraft] = useState("");
  const [reqMandatory, setReqMandatory] = useState(true);
  const [requirements, setRequirements] = useState<
    { id: string; description: string; isMandatory: boolean }[]
  >([
    {
      id: "init-1",
      description: "Seluruh kriteria penerimaan wajib telah terverifikasi",
      isMandatory: true,
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setOwnerName(defaultOwnerName || "Pengguna");
    setError(null);
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isOpen, defaultOwnerName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddReq = () => {
    const clean = reqDraft.trim();
    if (!clean) return;
    setRequirements((prev) => [
      ...prev,
      { id: `init-${Date.now()}`, description: clean, isMandatory: reqMandatory },
    ]);
    setReqDraft("");
  };

  const handleRemoveReq = (id: string) => {
    setRequirements((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Judul deliverable wajib diisi.");
      titleInputRef.current?.focus();
      return;
    }

    onCreate({
      title: cleanTitle,
      description: description.trim(),
      projectName: projectName.trim(),
      ownerName: ownerName.trim() || defaultOwnerName || "Pengguna",
      dueAt: dueAt.trim(),
      status,
      initialRequirements: requirements.map(({ description: desc, isMandatory }) => ({
        description: desc,
        isMandatory,
      })),
    });

    // Reset form for next use
    setTitle("");
    setDescription("");
    setProjectName("");
    setStatus("not_started");
    setDueAt(getTodayIsoDate());
    setRequirements([
      {
        id: `init-${Date.now()}`,
        description: "Seluruh kriteria penerimaan wajib telah terverifikasi",
        isMandatory: true,
      },
    ]);
    setReqDraft("");
    setError(null);
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-deliverable-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-deliverable-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Tambah Deliverable Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tentukan cakupan hasil kerja, tenggat, dan kriteria awal Definition of Done (DoD).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="deliv-title"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Judul Deliverable <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="deliv-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Laporan Audit Keamanan & IAM v2"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="deliv-project"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                Proyek / Inisiatif
              </label>
              <input
                id="deliv-project"
                type="text"
                list="deliverable-projects-datalist"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Contoh: Revamp Portal Klien"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {existingProjects.length > 0 && (
                <datalist id="deliverable-projects-datalist">
                  {existingProjects.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              )}
            </div>

            <div>
              <label
                htmlFor="deliv-owner"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                Penanggung Jawab (PIC)
              </label>
              <input
                id="deliv-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Nama PIC"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="deliv-status"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                Status Awal
              </label>
              <select
                id="deliv-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DeliverableStatus)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {DELIVERABLE_STATUS_LIST.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="deliv-due"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                Target Serah Terima
              </label>
              <input
                id="deliv-due"
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="deliv-desc"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Deskripsi Cakupan
            </label>
            <textarea
              id="deliv-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan keluaran utama, format paket, atau batas cakupan deliverable..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div className="pt-2 border-t border-border space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">
                Kriteria Awal Definition of Done ({requirements.length})
              </span>
              <span className="text-[11px] text-muted-foreground">
                Dapat ditambah/diubah di Inspector
              </span>
            </div>

            {requirements.length > 0 && (
              <ul className="space-y-1.5">
                {requirements.map((req) => (
                  <li
                    key={req.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="truncate text-foreground">{req.description}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        · {req.isMandatory ? "Wajib" : "Opsional"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveReq(req.id)}
                      aria-label="Hapus kriteria"
                      className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="text"
                value={reqDraft}
                onChange={(e) => setReqDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddReq();
                  }
                }}
                placeholder="Tambah kriteria DoD..."
                className="flex-1 min-w-[180px] rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={reqMandatory}
                  onChange={(e) => setReqMandatory(e.target.checked)}
                  className="rounded border-border"
                />
                Wajib
              </label>
              <button
                type="button"
                onClick={handleAddReq}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <Plus className="size-3.5" />
                Tambah
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              Simpan Deliverable
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
