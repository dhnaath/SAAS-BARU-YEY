import React, { useState } from "react";
import { X } from "lucide-react";
import { MilestoneStatus } from "../types";
import { addDaysIso, getTodayIso } from "../timelineUtils";

interface CreateMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    targetDate: string;
    ownerName: string;
    status: MilestoneStatus;
  }) => void;
}

export function CreateMilestoneModal({
  isOpen,
  onClose,
  onCreate,
}: CreateMilestoneModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState(() => addDaysIso(getTodayIso(), 14));
  const [ownerName, setOwnerName] = useState("");
  const [status, setStatus] = useState<MilestoneStatus>("on_track");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Nama tonggak wajib diisi.");
      return;
    }
    if (!targetDate) {
      setErrorMsg("Tanggal target wajib ditentukan.");
      return;
    }
    setErrorMsg(null);
    onCreate({
      title: title.trim(),
      description: description.trim(),
      targetDate,
      ownerName: ownerName.trim() || "Koordinator Utama",
      status,
    });
    setTitle("");
    setDescription("");
    setOwnerName("");
    setStatus("on_track");
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-milestone-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-milestone-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Tonggak Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tonggak tampil sebagai penanda satu tanggal pada sumbu waktu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ms-title"
              className="block text-xs font-medium text-foreground"
            >
              Nama Tonggak <span className="text-rose-600">*</span>
            </label>
            <input
              id="ms-title"
              type="text"
              autoFocus
              placeholder="mis. Rilis Beta Modul Perencanaan"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="ms-date"
                className="block text-xs font-medium text-foreground"
              >
                Tanggal Target <span className="text-rose-600">*</span>
              </label>
              <input
                id="ms-date"
                type="date"
                value={targetDate}
                onChange={(e) => {
                  setTargetDate(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ms-status"
                className="block text-xs font-medium text-foreground"
              >
                Status Awal
              </label>
              <select
                id="ms-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="on_track">On Track</option>
                <option value="at_risk">At Risk</option>
                <option value="delayed">Delayed</option>
                <option value="achieved">Achieved</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ms-owner"
              className="block text-xs font-medium text-foreground"
            >
              Penanggung Jawab
            </label>
            <input
              id="ms-owner"
              type="text"
              placeholder="mis. Koordinator PMO"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ms-desc"
              className="block text-xs font-medium text-foreground"
            >
              Ringkasan Konteks (opsional)
            </label>
            <textarea
              id="ms-desc"
              rows={2}
              placeholder="Kriteria pencapaian atau dampak strategis tonggak ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              Simpan Tonggak
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
