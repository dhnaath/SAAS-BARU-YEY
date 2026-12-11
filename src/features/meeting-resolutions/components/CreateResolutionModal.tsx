import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { CreateResolutionInput, buildResolutionNumber } from "../store";
import {
  DecisionMechanism,
  ResolutionDomain,
  ResolutionStatus,
} from "../types";
import {
  DECISION_MECHANISM_LABEL,
  RESOLUTION_DOMAIN_META,
  RESOLUTION_STATUS_META,
  getTodayIso,
} from "../meetingResolutionsUtils";

interface CreateResolutionModalProps {
  isOpen: boolean;
  existingCount: number;
  defaultUserName: string;
  onClose: () => void;
  onCreate: (input: CreateResolutionInput) => void;
}

export function CreateResolutionModal({
  isOpen,
  existingCount,
  defaultUserName,
  onClose,
  onCreate,
}: CreateResolutionModalProps) {
  const [resolutionNumber, setResolutionNumber] = useState("");
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<ResolutionDomain>("kebijakan");
  const [status, setStatus] = useState<ResolutionStatus>("active");
  const [mechanism, setMechanism] = useState<DecisionMechanism>("consensus");
  const [voteApprove, setVoteApprove] = useState("0");
  const [voteReject, setVoteReject] = useState("0");
  const [voteAbstain, setVoteAbstain] = useState("0");
  const [effectiveDate, setEffectiveDate] = useState(getTodayIso());
  const [reviewDate, setReviewDate] = useState("");
  const [meetingRef, setMeetingRef] = useState("");
  const [proposedBy, setProposedBy] = useState(defaultUserName);
  const [owner, setOwner] = useState(defaultUserName);
  const [rationale, setRationale] = useState("");
  const [alternativesRaw, setAlternativesRaw] = useState("");
  const [impactNotes, setImpactNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const titleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIso();
    setError(null);
    setResolutionNumber(buildResolutionNumber(existingCount, today));
    setTitle("");
    setDomain("kebijakan");
    setStatus("active");
    setMechanism("consensus");
    setVoteApprove("0");
    setVoteReject("0");
    setVoteAbstain("0");
    setEffectiveDate(today);
    setReviewDate("");
    setMeetingRef("");
    setProposedBy(defaultUserName || "Pengusul");
    setOwner(defaultUserName || "Penanggung Jawab");
    setRationale("");
    setAlternativesRaw("");
    setImpactNotes("");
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
    const cleanRationale = rationale.trim();

    if (!cleanTitle) {
      setError("Judul atau poin ketetapan utama wajib diisi.");
      titleRef.current?.focus();
      return;
    }
    if (!cleanRationale) {
      setError("Latar belakang / alasan pengambilan keputusan wajib diisi.");
      return;
    }

    const alternatives = alternativesRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    onCreate({
      resolutionNumber: resolutionNumber.trim() || undefined,
      title: cleanTitle,
      domain,
      status,
      mechanism,
      votes:
        mechanism === "majority_vote"
          ? {
              approve: Math.max(0, Number(voteApprove) || 0),
              reject: Math.max(0, Number(voteReject) || 0),
              abstain: Math.max(0, Number(voteAbstain) || 0),
            }
          : undefined,
      effectiveDate: effectiveDate || getTodayIso(),
      reviewDate: reviewDate || undefined,
      meetingRef: meetingRef.trim() || "Rapat / Musyawarah Resmi",
      proposedBy: proposedBy.trim() || defaultUserName || "Pengusul",
      owner: owner.trim() || defaultUserName || "Penanggung Jawab",
      rationale: cleanRationale,
      alternatives,
      impactNotes: impactNotes.trim(),
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-resolution-modal-title"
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
              id="create-resolution-modal-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Catat Ketetapan Rapat Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dokumentasikan keputusan resmi, alasan pemilihan, opsi alternatif, dan penanggung jawab pelaksanaan.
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
                Nomor Ketetapan
              </label>
              <input
                type="text"
                value={resolutionNumber}
                onChange={(e) => setResolutionNumber(e.target.value)}
                placeholder="RES-2026-001"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-foreground mb-1.5">
                Judul / Ketetapan Utama <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Penetapan Ambang Persetujuan Pengadaan > Rp 25 Juta"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Bidang / Sifat</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as ResolutionDomain)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(RESOLUTION_DOMAIN_META) as ResolutionDomain[]).map((d) => (
                  <option key={d} value={d}>
                    {RESOLUTION_DOMAIN_META[d].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResolutionStatus)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(RESOLUTION_STATUS_META) as ResolutionStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {RESOLUTION_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Mekanisme</label>
              <select
                value={mechanism}
                onChange={(e) => setMechanism(e.target.value as DecisionMechanism)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(DECISION_MECHANISM_LABEL) as DecisionMechanism[]).map((m) => (
                  <option key={m} value={m}>
                    {DECISION_MECHANISM_LABEL[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mechanism === "majority_vote" && (
            <div className="rounded-lg border border-border bg-muted/30 p-3 grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-emerald-700 dark:text-emerald-300 mb-1">
                  Suara Setuju
                </label>
                <input
                  type="number"
                  min={0}
                  value={voteApprove}
                  onChange={(e) => setVoteApprove(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-rose-700 dark:text-rose-300 mb-1">
                  Suara Menolak
                </label>
                <input
                  type="number"
                  min={0}
                  value={voteReject}
                  onChange={(e) => setVoteReject(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Abstain
                </label>
                <input
                  type="number"
                  min={0}
                  value={voteAbstain}
                  onChange={(e) => setVoteAbstain(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Berlaku Efektif</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Jadwal Evaluasi</label>
              <input
                type="date"
                value={reviewDate}
                onChange={(e) => setReviewDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Referensi Rapat</label>
              <input
                type="text"
                value={meetingRef}
                onChange={(e) => setMeetingRef(e.target.value)}
                placeholder="MOM-2026-041 / Musyawarah"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Pengusul</label>
              <input
                type="text"
                value={proposedBy}
                onChange={(e) => setProposedBy(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Penanggung Jawab Pelaksanaan</label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Latar Belakang &amp; Alasan Keputusan <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              value={rationale}
              onChange={(e) => {
                setRationale(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Jelaskan mengapa keputusan ini diambil dan pertimbangan utamanya..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Opsi Alternatif yang Dipertimbangkan (satu opsi per baris)
            </label>
            <textarea
              rows={2}
              value={alternativesRaw}
              onChange={(e) => setAlternativesRaw(e.target.value)}
              placeholder="Contoh: Mempertahankan batas lama (ditolak karena menghambat alur kerja)"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Dampak &amp; Catatan Pelaksanaan
            </label>
            <textarea
              rows={2}
              value={impactNotes}
              onChange={(e) => setImpactNotes(e.target.value)}
              placeholder="Tuliskan langkah implementasi, unit terdampak, atau ketentuan teknis..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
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
              Simpan Ketetapan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
