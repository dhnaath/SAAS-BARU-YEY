import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Cpu,
  Plus,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  IncidentArea,
  IncidentPreventiveItem,
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from "../types";
import {
  INCIDENT_AREA_LABEL,
  INCIDENT_SEVERITY_META,
  INCIDENT_STATUS_META,
  formatDurationShort,
  formatIncidentPostmortemText,
  formatIncidentTimestamp,
  getIncidentDurationMinutes,
} from "../incidentLogUtils";

interface IncidentLogInspectorProps {
  record: IncidentRecord;
  defaultActorName: string;
  onClose: () => void;
  onUpdate: (
    updates: Partial<IncidentRecord>,
    timelineNote?: string
  ) => void;
  onTogglePreventive: (itemId: string) => void;
  onAddPreventive: (item: Omit<IncidentPreventiveItem, "id">) => void;
  onRemovePreventive: (itemId: string) => void;
  onDelete: () => void;
}

export function IncidentLogInspector({
  record,
  defaultActorName,
  onClose,
  onUpdate,
  onTogglePreventive,
  onAddPreventive,
  onRemovePreventive,
  onDelete,
}: IncidentLogInspectorProps) {
  const [impactDraft, setImpactDraft] = useState(record.impactSummary);
  const [rcaDraft, setRcaDraft] = useState(record.rca);
  const [correctiveDraft, setCorrectiveDraft] = useState(
    record.correctiveAction
  );
  const [picDraft, setPicDraft] = useState(record.pic);
  const [newPrevTitle, setNewPrevTitle] = useState("");
  const [newPrevOwner, setNewPrevOwner] = useState("");
  const [newTimelineNote, setNewTimelineNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setImpactDraft(record.impactSummary);
    setRcaDraft(record.rca);
    setCorrectiveDraft(record.correctiveAction);
    setPicDraft(record.pic);
    setNewPrevTitle("");
    setNewPrevOwner("");
    setNewTimelineNote("");
    setCopied(false);
    setConfirmDelete(false);
  }, [record.id]);

  useEffect(() => {
    setImpactDraft(record.impactSummary);
    setRcaDraft(record.rca);
    setCorrectiveDraft(record.correctiveAction);
    setPicDraft(record.pic);
  }, [record.impactSummary, record.rca, record.correctiveAction, record.pic]);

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

  const statusMeta = INCIDENT_STATUS_META[record.status];
  const sevMeta = INCIDENT_SEVERITY_META[record.severity];
  const durationLabel = formatDurationShort(getIncidentDurationMinutes(record));
  const donePrev = record.preventiveItems.filter((p) => p.done).length;

  const handleCopyPostmortem = async () => {
    try {
      await navigator.clipboard.writeText(formatIncidentPostmortemText(record));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const handleStatusChange = (nextStatus: IncidentStatus) => {
    if (nextStatus === record.status) return;
    onUpdate(
      { status: nextStatus },
      `Status insiden diubah menjadi ${INCIDENT_STATUS_META[nextStatus].label}.`
    );
  };

  const handleSeverityChange = (nextSev: IncidentSeverity) => {
    if (nextSev === record.severity) return;
    onUpdate(
      { severity: nextSev },
      `Tingkat keparahan diubah menjadi ${INCIDENT_SEVERITY_META[nextSev].label}.`
    );
  };

  const handleAddPreventiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPrevTitle.trim();
    if (!clean) return;
    onAddPreventive({
      title: clean,
      owner: newPrevOwner.trim() || record.pic || defaultActorName,
      done: false,
    });
    setNewPrevTitle("");
    setNewPrevOwner("");
  };

  const handleAddTimelineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTimelineNote.trim();
    if (!clean) return;
    onUpdate({}, clean);
    setNewTimelineNote("");
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label={`Detail Insiden ${record.code}`}
      className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto lg:w-[430px] xl:w-[470px] lg:shrink-0 lg:border-l lg:border-border bg-card flex flex-col h-full overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3 border-b border-border flex items-start justify-between gap-2 bg-card shrink-0">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className={`size-2 rounded-full shrink-0 ${sevMeta.dotClass}`} />
            <span className={`font-semibold ${sevMeta.textClass}`}>
              {sevMeta.shortCode}
            </span>
            <span className="font-mono font-semibold text-foreground">
              {record.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{INCIDENT_AREA_LABEL[record.area]}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
            {record.title}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopyPostmortem}
            title="Salin ringkasan postmortem"
            aria-label="Salin ringkasan postmortem"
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
        {/* Duration / MTTR Card */}
        <div
          className={`rounded-lg border p-3 flex items-center justify-between gap-3 ${
            statusMeta.isResolved
              ? "border-emerald-500/35 bg-emerald-500/10"
              : record.severity === "p1_critical"
              ? "border-rose-500/40 bg-rose-500/10"
              : "border-amber-500/35 bg-amber-500/10"
          }`}
        >
          <div className="space-y-0.5">
            <div className="text-[11px] font-medium text-muted-foreground">
              {statusMeta.isResolved ? "Durasi Pemulihan (MTTR)" : "Durasi Insiden Berjalan"}
            </div>
            <div className="text-sm font-semibold text-foreground tabular-nums">
              {durationLabel}
            </div>
          </div>
          <div className="text-right text-[11px] text-muted-foreground tabular-nums space-y-0.5">
            <div>Mulai: {formatIncidentTimestamp(record.occurredAt)}</div>
            {record.resolvedAt && (
              <div className="text-emerald-700 dark:text-emerald-300 font-medium">
                Selesai: {formatIncidentTimestamp(record.resolvedAt)}
              </div>
            )}
          </div>
        </div>

        {/* Status, Severity, Area, PIC Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Status Penanganan
            </label>
            <select
              value={record.status}
              onChange={(e) =>
                handleStatusChange(e.target.value as IncidentStatus)
              }
              aria-label="Status penanganan insiden"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Tingkat Keparahan
            </label>
            <select
              value={record.severity}
              onChange={(e) =>
                handleSeverityChange(e.target.value as IncidentSeverity)
              }
              aria-label="Tingkat keparahan insiden"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Area Insiden
            </label>
            <select
              value={record.area}
              onChange={(e) =>
                onUpdate({ area: e.target.value as IncidentArea })
              }
              aria-label="Area insiden"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              PIC Penanganan
            </label>
            <input
              type="text"
              value={picDraft}
              onChange={(e) => setPicDraft(e.target.value)}
              onBlur={() => {
                const clean = picDraft.trim();
                if (clean && clean !== record.pic) {
                  onUpdate(
                    { pic: clean },
                    `PIC penanganan dialihkan ke ${clean}.`
                  );
                }
              }}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* System & Reporter Context */}
        <div className="rounded-lg border border-border bg-background/60 p-3 space-y-1.5 text-[11px]">
          <div className="flex items-start gap-2 text-muted-foreground">
            <Cpu className="size-3.5 shrink-0 mt-0.5" />
            <span>
              Sistem Terdampak:{" "}
              <span className="text-foreground font-medium">
                {record.affectedSystem}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <UserCheck className="size-3.5 shrink-0" />
            <span>
              Dilaporkan oleh:{" "}
              <span className="text-foreground font-medium">
                {record.reportedBy}
              </span>
            </span>
          </div>
        </div>

        {/* Operational Impact */}
        <div className="space-y-1.5">
          <label className="block font-semibold text-foreground">
            Dampak Operasional
          </label>
          <textarea
            rows={2}
            value={impactDraft}
            onChange={(e) => setImpactDraft(e.target.value)}
            onBlur={() => {
              const clean = impactDraft.trim();
              if (clean !== record.impactSummary) {
                onUpdate({ impactSummary: clean });
              }
            }}
            placeholder="Catat pengguna, layanan, atau proses bisnis yang terdampak..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Root Cause Analysis (RCA) */}
        <div className="space-y-1.5">
          <label className="block font-semibold text-foreground">
            Akar Masalah (Root Cause Analysis)
          </label>
          <textarea
            rows={3}
            value={rcaDraft}
            onChange={(e) => setRcaDraft(e.target.value)}
            onBlur={() => {
              const clean = rcaDraft.trim();
              if (clean !== record.rca) onUpdate({ rca: clean });
            }}
            placeholder="Dokumentasikan penyebab teknis atau prosedural utama..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Corrective Action */}
        <div className="space-y-1.5">
          <label className="block font-semibold text-foreground">
            Tindakan Korektif &amp; Mitigasi
          </label>
          <textarea
            rows={3}
            value={correctiveDraft}
            onChange={(e) => setCorrectiveDraft(e.target.value)}
            onBlur={() => {
              const clean = correctiveDraft.trim();
              if (clean !== record.correctiveAction) {
                onUpdate({ correctiveAction: clean });
              }
            }}
            placeholder="Catat hotfix, rollback, atau langkah pemulihan yang dijalankan..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Preventive Follow-ups */}
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">
              Tindakan Pencegahan (Postmortem)
            </h3>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {donePrev}/{record.preventiveItems.length} selesai
            </span>
          </div>

          {record.preventiveItems.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Belum ada langkah pencegahan yang dicatat agar insiden serupa tidak berulang.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {record.preventiveItems.map((item) => (
                <li
                  key={item.id}
                  className="group flex items-start gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onTogglePreventive(item.id)}
                    aria-label={
                      item.done
                        ? `Tandai belum selesai: ${item.title}`
                        : `Tandai selesai: ${item.title}`
                    }
                    className="mt-0.5 shrink-0 cursor-pointer text-muted-foreground hover:text-primary"
                  >
                    {item.done ? (
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="size-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div
                      className={`text-xs leading-snug ${
                        item.done
                          ? "line-through text-muted-foreground"
                          : "text-foreground font-medium"
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      PIC: {item.owner}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePreventive(item.id)}
                    aria-label="Hapus tindakan pencegahan"
                    className="opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0 mt-0.5 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={handleAddPreventiveSubmit}
            className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-2"
          >
            <input
              type="text"
              value={newPrevTitle}
              onChange={(e) => setNewPrevTitle(e.target.value)}
              placeholder="Tambah langkah pencegahan permanen..."
              className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newPrevOwner}
                onChange={(e) => setNewPrevOwner(e.target.value)}
                placeholder="PIC"
                className="flex-1 min-w-0 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={!newPrevTitle.trim()}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="size-3" />
                Tambah
              </button>
            </div>
          </form>
        </div>

        {/* Chronological Incident Timeline */}
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Clock className="size-3.5 text-muted-foreground" />
            <span>Kronologi Penanganan ({record.timeline.length})</span>
          </div>

          <form
            onSubmit={handleAddTimelineSubmit}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={newTimelineNote}
              onChange={(e) => setNewTimelineNote(e.target.value)}
              placeholder="Catat pembaruan kronologi investigasi..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newTimelineNote.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Catat
            </button>
          </form>

          <ul className="space-y-2">
            {record.timeline.map((entry) => (
              <li
                key={entry.id}
                className="rounded-lg border border-border bg-background/70 px-3 py-2 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {entry.actor}
                  </span>
                  <span className="tabular-nums">
                    {formatIncidentTimestamp(entry.timestamp)}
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

      {/* Footer: Quick Resolve + Inline-Confirmed Delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-between gap-2 shrink-0">
        {!statusMeta.isResolved ? (
          <button
            type="button"
            onClick={() => handleStatusChange("resolved")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            Tandai Terselesaikan
          </button>
        ) : record.status === "resolved" ? (
          <button
            type="button"
            onClick={() => handleStatusChange("postmortem_done")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            Tutup Postmortem
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-300">
            <CheckCircle2 className="size-3.5" />
            Postmortem Selesai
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
