import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { CreateIncidentInput, buildIncidentCode } from "../store";
import { IncidentArea, IncidentSeverity, IncidentStatus } from "../types";
import {
  INCIDENT_AREA_LABEL,
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  getNowLocalInput,
} from "../incidentLogUtils";

interface CreateIncidentModalProps {
  isOpen: boolean;
  existingCount: number;
  defaultUserName: string;
  onClose: () => void;
  onCreate: (input: CreateIncidentInput) => void;
}

export function CreateIncidentModal({
  isOpen,
  existingCount,
  defaultUserName,
  onClose,
  onCreate,
}: CreateIncidentModalProps) {
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<IncidentSeverity>("p2_major");
  const [status, setStatus] = useState<IncidentStatus>("investigating");
  const [area, setArea] = useState<IncidentArea>("teknis");
  const [affectedSystem, setAffectedSystem] = useState("");
  const [pic, setPic] = useState(defaultUserName);
  const [reportedBy, setReportedBy] = useState(defaultUserName);
  const [occurredAt, setOccurredAt] = useState(getNowLocalInput());
  const [impactSummary, setImpactSummary] = useState("");
  const [rca, setRca] = useState("");
  const [correctiveAction, setCorrectiveAction] = useState("");
  const [error, setError] = useState<string | null>(null);

  const titleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const nowInput = getNowLocalInput();
    setError(null);
    setCode(buildIncidentCode(existingCount, nowInput));
    setTitle("");
    setSeverity("p2_major");
    setStatus("investigating");
    setArea("teknis");
    setAffectedSystem("");
    setPic(defaultUserName || "PIC Penanganan");
    setReportedBy(defaultUserName || "Pelapor");
    setOccurredAt(nowInput);
    setImpactSummary("");
    setRca("");
    setCorrectiveAction("");
    const t = window.setTimeout(() => titleRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [isOpen, existingCount, defaultUserName]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Nama atau ringkasan insiden wajib diisi.");
      titleRef.current?.focus();
      return;
    }

    const parsedDate = occurredAt ? new Date(occurredAt) : new Date();
    const occurredIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    onCreate({
      code: code.trim() || undefined,
      title: cleanTitle,
      severity,
      status,
      area,
      affectedSystem: affectedSystem.trim() || "Sistem Umum",
      pic: pic.trim() || defaultUserName || "PIC Penanganan",
      reportedBy: reportedBy.trim() || defaultUserName || "Pelapor",
      occurredAt: occurredIso,
      impactSummary: impactSummary.trim(),
      rca: rca.trim(),
      correctiveAction: correctiveAction.trim(),
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-incident-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2
              id="create-incident-modal-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Catat Log Insiden Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dokumentasikan tingkat keparahan, sistem terdampak, PIC penanganan, analisis akar masalah (RCA), dan tindakan mitigasi awal.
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Kode Insiden
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="INC-2026-001"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-foreground mb-1.5">
                Nama / Ringkasan Insiden <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Gangguan Autentikasi SSO setelah Rotasi Sertifikat"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Keparahan</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(INCIDENT_SEVERITY_META) as IncidentSeverity[]).map(
                  (sev) => (
                    <option key={sev} value={sev}>
                      {INCIDENT_SEVERITY_META[sev].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Status Awal</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as IncidentStatus)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(INCIDENT_STATUS_META) as IncidentStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {INCIDENT_STATUS_META[st].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Area Insiden</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value as IncidentArea)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(INCIDENT_AREA_LABEL) as IncidentArea[]).map(
                  (ar) => (
                    <option key={ar} value={ar}>
                      {INCIDENT_AREA_LABEL[ar]}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Sistem / Layanan Terdampak
              </label>
              <input
                type="text"
                value={affectedSystem}
                onChange={(e) => setAffectedSystem(e.target.value)}
                placeholder="Contoh: Gateway Pembayaran / Jaringan Gudang"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Waktu Kejadian
              </label>
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                PIC Penanganan
              </label>
              <input
                type="text"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Dilaporkan Oleh
              </label>
              <input
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Dampak Operasional
            </label>
            <textarea
              rows={2}
              value={impactSummary}
              onChange={(e) => setImpactSummary(e.target.value)}
              placeholder="Jelaskan jumlah pengguna, unit kerja, atau proses yang terdampak..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Akar Masalah (RCA) — Opsional
              </label>
              <textarea
                rows={3}
                value={rca}
                onChange={(e) => setRca(e.target.value)}
                placeholder="Dugaan sementara atau hasil analisis akar masalah..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Tindakan Korektif / Mitigasi
              </label>
              <textarea
                rows={3}
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
                placeholder="Langkah rollback, hotfix, atau pengalihan sementara..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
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
              Simpan Log Insiden
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
