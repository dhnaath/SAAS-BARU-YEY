import React, { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  DecisionMechanism,
  MeetingResolutionRecord,
  ResolutionDomain,
  ResolutionStatus,
} from "../types";
import {
  DECISION_MECHANISM_LABEL,
  RESOLUTION_DOMAIN_META,
  RESOLUTION_STATUS_META,
  formatResolutionAsPlainText,
  formatResolutionDate,
  formatTimestampId,
} from "../meetingResolutionsUtils";

interface MeetingResolutionInspectorProps {
  record: MeetingResolutionRecord;
  onClose: () => void;
  onUpdate: (
    updates: Partial<MeetingResolutionRecord>,
    historyNote?: string
  ) => void;
  onDelete: () => void;
}

export function MeetingResolutionInspector({
  record,
  onClose,
  onUpdate,
  onDelete,
}: MeetingResolutionInspectorProps) {
  const [rationaleDraft, setRationaleDraft] = useState(record.rationale);
  const [impactDraft, setImpactDraft] = useState(record.impactNotes);
  const [newAlternative, setNewAlternative] = useState("");
  const [newHistoryNote, setNewHistoryNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setRationaleDraft(record.rationale);
    setImpactDraft(record.impactNotes);
    setNewAlternative("");
    setNewHistoryNote("");
    setCopied(false);
    setConfirmDelete(false);
  }, [record.id]);

  useEffect(() => {
    setRationaleDraft(record.rationale);
    setImpactDraft(record.impactNotes);
  }, [record.rationale, record.impactNotes]);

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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatResolutionAsPlainText(record));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleStatusChange = (nextStatus: ResolutionStatus) => {
    if (nextStatus === record.status) return;
    onUpdate(
      { status: nextStatus },
      `Status ketetapan diubah menjadi ${RESOLUTION_STATUS_META[nextStatus].label}.`
    );
  };

  const handleDomainChange = (nextDomain: ResolutionDomain) => {
    if (nextDomain === record.domain) return;
    onUpdate({ domain: nextDomain });
  };

  const handleMechanismChange = (nextMechanism: DecisionMechanism) => {
    if (nextMechanism === record.mechanism) return;
    onUpdate(
      {
        mechanism: nextMechanism,
        votes:
          nextMechanism === "majority_vote"
            ? record.votes ?? { approve: 0, reject: 0, abstain: 0 }
            : undefined,
      },
      `Mekanisme keputusan diperbarui ke ${DECISION_MECHANISM_LABEL[nextMechanism]}.`
    );
  };

  const handleAddAlternative = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAlternative.trim();
    if (!clean) return;
    onUpdate({ alternatives: [...record.alternatives, clean] });
    setNewAlternative("");
  };

  const handleRemoveAlternative = (idx: number) => {
    onUpdate({ alternatives: record.alternatives.filter((_, i) => i !== idx) });
  };

  const handleAddHistory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newHistoryNote.trim();
    if (!clean) return;
    onUpdate({}, clean);
    setNewHistoryNote("");
  };

  const voteTotal =
    record.votes
      ? record.votes.approve + record.votes.reject + record.votes.abstain
      : 0;
  const approvePct =
    voteTotal > 0 && record.votes
      ? Math.round((record.votes.approve / voteTotal) * 100)
      : 0;

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label={`Detail Ketetapan ${record.resolutionNumber}`}
      className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto lg:w-[420px] xl:w-[460px] lg:shrink-0 lg:border-l lg:border-border bg-card flex flex-col h-full overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3 border-b border-border flex items-start justify-between gap-2 bg-card shrink-0">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">
              {record.resolutionNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{RESOLUTION_DOMAIN_META[record.domain].label}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
            {record.title}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            title="Salin ringkasan ketetapan"
            aria-label="Salin ringkasan ketetapan"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="size-3" />
                Salin
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel rincian"
            className="size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Status, Domain & Mechanism Selectors */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Status Ketetapan
            </label>
            <select
              value={record.status}
              onChange={(e) =>
                handleStatusChange(e.target.value as ResolutionStatus)
              }
              aria-label="Status ketetapan"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(RESOLUTION_STATUS_META) as ResolutionStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {RESOLUTION_STATUS_META[st].label}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Bidang
            </label>
            <select
              value={record.domain}
              onChange={(e) =>
                handleDomainChange(e.target.value as ResolutionDomain)
              }
              aria-label="Bidang ketetapan"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(RESOLUTION_DOMAIN_META) as ResolutionDomain[]).map(
                (d) => (
                  <option key={d} value={d}>
                    {RESOLUTION_DOMAIN_META[d].shortLabel}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="col-span-2">
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Mekanisme Pengambilan Keputusan
            </label>
            <select
              value={record.mechanism}
              onChange={(e) =>
                handleMechanismChange(e.target.value as DecisionMechanism)
              }
              aria-label="Mekanisme keputusan"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(DECISION_MECHANISM_LABEL) as DecisionMechanism[]).map(
                (m) => (
                  <option key={m} value={m}>
                    {DECISION_MECHANISM_LABEL[m]}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {/* Vote Breakdown (only for majority_vote) */}
        {record.mechanism === "majority_vote" && record.votes && (
          <div className="rounded-lg border border-border bg-background p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-foreground">
                Rekapitulasi Voting
              </span>
              <span className="tabular-nums text-muted-foreground">
                {voteTotal > 0 ? `${approvePct}% setuju (${voteTotal} suara)` : "Belum ada suara"}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${approvePct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <label className="space-y-1">
                <span className="block text-emerald-700 dark:text-emerald-300 font-medium">
                  Setuju
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.votes.approve}
                  onChange={(e) =>
                    onUpdate({
                      votes: {
                        ...record.votes!,
                        approve: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-border bg-card px-2 py-1 text-xs tabular-nums text-foreground"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-rose-700 dark:text-rose-300 font-medium">
                  Menolak
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.votes.reject}
                  onChange={(e) =>
                    onUpdate({
                      votes: {
                        ...record.votes!,
                        reject: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-border bg-card px-2 py-1 text-xs tabular-nums text-foreground"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-muted-foreground font-medium">
                  Abstain
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.votes.abstain}
                  onChange={(e) =>
                    onUpdate({
                      votes: {
                        ...record.votes!,
                        abstain: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded border border-border bg-card px-2 py-1 text-xs tabular-nums text-foreground"
                />
              </label>
            </div>
          </div>
        )}

        {/* Governance Metadata */}
        <div className="rounded-lg border border-border bg-background/60 p-3 space-y-2 text-[11px]">
          <div className="flex items-start gap-2 text-muted-foreground">
            <FileText className="size-3.5 shrink-0 mt-0.5" />
            <span>
              Sumber:{" "}
              <span className="text-foreground font-medium">
                {record.meetingRef}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="size-3.5 shrink-0" />
            <span className="tabular-nums">
              Efektif{" "}
              <span className="text-foreground font-medium">
                {formatResolutionDate(record.effectiveDate)}
              </span>
              {record.reviewDate && (
                <>
                  {" "}
                  · Evaluasi{" "}
                  <span className="text-foreground font-medium">
                    {formatResolutionDate(record.reviewDate)}
                  </span>
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <UserCheck className="size-3.5 shrink-0" />
            <span>
              Pengusul:{" "}
              <span className="text-foreground font-medium">
                {record.proposedBy}
              </span>{" "}
              · Pelaksana:{" "}
              <span className="text-foreground font-medium">{record.owner}</span>
            </span>
          </div>
        </div>

        {/* Rationale */}
        <div className="space-y-1.5">
          <label className="block font-semibold text-foreground">
            Latar Belakang &amp; Alasan Keputusan
          </label>
          <textarea
            rows={4}
            value={rationaleDraft}
            onChange={(e) => setRationaleDraft(e.target.value)}
            onBlur={() => {
              const clean = rationaleDraft.trim();
              if (clean !== record.rationale) onUpdate({ rationale: clean });
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Considered Alternatives */}
        <div className="space-y-2 pt-2 border-t border-border">
          <h3 className="font-semibold text-foreground">
            Opsi Alternatif yang Dipertimbangkan ({record.alternatives.length})
          </h3>
          {record.alternatives.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Belum ada opsi alternatif yang dicatat.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {record.alternatives.map((alt, idx) => (
                <li
                  key={`${record.id}-alt-${idx}`}
                  className="group flex items-start justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                >
                  <span className="text-xs text-foreground leading-relaxed">
                    <span className="font-mono text-[11px] text-muted-foreground mr-1.5">
                      {idx + 1}.
                    </span>
                    {alt}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAlternative(idx)}
                    aria-label="Hapus alternatif"
                    className="opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0 mt-0.5 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddAlternative} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newAlternative}
              onChange={(e) => setNewAlternative(e.target.value)}
              placeholder="Catat opsi alternatif lain..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newAlternative.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Tambah
            </button>
          </form>
        </div>

        {/* Implementation & Impact Notes */}
        <div className="space-y-1.5 pt-2 border-t border-border">
          <label className="block font-semibold text-foreground">
            Dampak &amp; Catatan Pelaksanaan
          </label>
          <textarea
            rows={3}
            value={impactDraft}
            onChange={(e) => setImpactDraft(e.target.value)}
            onBlur={() => {
              const clean = impactDraft.trim();
              if (clean !== record.impactNotes) onUpdate({ impactNotes: clean });
            }}
            placeholder="Catat unit terdampak, syarat pelaksanaan, atau tindak lanjut..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Chronological History / Enforcement Log */}
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Clock className="size-3.5 text-muted-foreground" />
            <span>Riwayat Ketetapan ({record.history.length})</span>
          </div>

          <form onSubmit={handleAddHistory} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newHistoryNote}
              onChange={(e) => setNewHistoryNote(e.target.value)}
              placeholder="Tambah catatan perkembangan pelaksanaan..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newHistoryNote.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Catat
            </button>
          </form>

          <ul className="space-y-2">
            {record.history.map((entry) => (
              <li
                key={entry.id}
                className="rounded-lg border border-border bg-background/70 px-3 py-2 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {entry.actor}
                  </span>
                  <span className="tabular-nums">
                    {formatTimestampId(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-foreground/90 leading-relaxed">
                  {entry.note}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer: Quick Complete + Inline-Confirmed Delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-between gap-2 shrink-0">
        {record.status !== "completed" && record.status !== "superseded" ? (
          <button
            type="button"
            onClick={() => handleStatusChange("completed")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            Tandai Selesai Dijalankan
          </button>
        ) : (
          <span className="text-[11px] font-medium text-muted-foreground">
            {RESOLUTION_STATUS_META[record.status].label}
          </span>
        )}

        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              Hapus?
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            Hapus
          </button>
        )}
      </div>
    </aside>
  );
}
