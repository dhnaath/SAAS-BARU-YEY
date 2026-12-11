import React, { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  MeetingMinuteRecord,
  MinutesActionItem,
  MinutesScope,
  MinutesStatus,
} from "../types";
import {
  MINUTES_SCOPE_META,
  MINUTES_STATUS_META,
  formatMeetingDate,
  formatMinuteAsPlainText,
  formatTimestampId,
} from "../meetingMinutesUtils";

interface MeetingMinutesInspectorProps {
  record: MeetingMinuteRecord;
  defaultOwnerName: string;
  onClose: () => void;
  onUpdate: (updates: Partial<MeetingMinuteRecord>) => void;
  onToggleAction: (actionId: string) => void;
  onAddAction: (item: Omit<MinutesActionItem, "id">) => void;
  onRemoveAction: (actionId: string) => void;
  onDelete: () => void;
}

export function MeetingMinutesInspector({
  record,
  defaultOwnerName,
  onClose,
  onUpdate,
  onToggleAction,
  onAddAction,
  onRemoveAction,
  onDelete,
}: MeetingMinutesInspectorProps) {
  const [summaryDraft, setSummaryDraft] = useState(record.summary);
  const [newAttendee, setNewAttendee] = useState("");
  const [newDecision, setNewDecision] = useState("");
  const [newActionTitle, setNewActionTitle] = useState("");
  const [newActionOwner, setNewActionOwner] = useState("");
  const [newActionDue, setNewActionDue] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setSummaryDraft(record.summary);
    setNewAttendee("");
    setNewDecision("");
    setNewActionTitle("");
    setNewActionOwner("");
    setNewActionDue("");
    setCopied(false);
    setConfirmDelete(false);
  }, [record.id]);

  useEffect(() => {
    setSummaryDraft(record.summary);
  }, [record.summary]);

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

  const completedActions = record.actionItems.filter((a) => a.done).length;
  const totalActions = record.actionItems.length;

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(formatMinuteAsPlainText(record));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleAddAttendee = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAttendee.trim();
    if (!clean) return;
    if (!record.attendees.includes(clean)) {
      onUpdate({ attendees: [...record.attendees, clean] });
    }
    setNewAttendee("");
  };

  const handleRemoveAttendee = (name: string) => {
    onUpdate({ attendees: record.attendees.filter((a) => a !== name) });
  };

  const handleAddDecision = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newDecision.trim();
    if (!clean) return;
    onUpdate({ decisions: [...record.decisions, clean] });
    setNewDecision("");
  };

  const handleRemoveDecision = (idx: number) => {
    onUpdate({ decisions: record.decisions.filter((_, i) => i !== idx) });
  };

  const handleAddActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newActionTitle.trim();
    if (!clean) return;
    onAddAction({
      title: clean,
      owner: newActionOwner.trim() || record.chairperson || defaultOwnerName,
      dueDate: newActionDue || undefined,
      done: false,
    });
    setNewActionTitle("");
    setNewActionOwner("");
    setNewActionDue("");
  };

  const handleSummaryBlur = () => {
    const clean = summaryDraft.trim();
    if (clean !== record.summary) {
      onUpdate({ summary: clean });
    }
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label={`Detail Risalah ${record.docNumber}`}
      className="fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto lg:w-[410px] xl:w-[450px] lg:shrink-0 lg:border-l lg:border-border bg-card flex flex-col h-full overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3 border-b border-border flex items-start justify-between gap-2 bg-card shrink-0">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">
              {record.docNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{MINUTES_SCOPE_META[record.scope].label}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
            {record.title}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopyPlainText}
            title="Salin teks risalah"
            aria-label="Salin teks risalah"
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
        {/* Status & Scope Quick Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Status Risalah
            </label>
            <select
              value={record.status}
              onChange={(e) =>
                onUpdate({ status: e.target.value as MinutesStatus })
              }
              aria-label="Status risalah"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(MINUTES_STATUS_META) as MinutesStatus[]).map((st) => (
                <option key={st} value={st}>
                  {MINUTES_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Lingkup Rapat
            </label>
            <select
              value={record.scope}
              onChange={(e) =>
                onUpdate({ scope: e.target.value as MinutesScope })
              }
              aria-label="Lingkup rapat"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(MINUTES_SCOPE_META) as MinutesScope[]).map((sc) => (
                <option key={sc} value={sc}>
                  {MINUTES_SCOPE_META[sc].shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Meeting Metadata Block */}
        <div className="rounded-lg border border-border bg-background/60 p-3 space-y-2 text-[11px]">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="size-3.5 shrink-0" />
            <span className="text-foreground font-medium tabular-nums">
              {formatMeetingDate(record.meetingDate)}
              {record.meetingTime ? ` · ${record.meetingTime}` : ""}
            </span>
          </div>
          {record.location && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              <span className="text-foreground/90">{record.location}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-muted-foreground">
            <UserCheck className="size-3.5 shrink-0" />
            <span>
              Pemimpin:{" "}
              <span className="text-foreground font-medium">
                {record.chairperson}
              </span>{" "}
              · Notulis:{" "}
              <span className="text-foreground font-medium">
                {record.notetaker}
              </span>
            </span>
          </div>
        </div>

        {/* Editable Discussion Summary */}
        <div className="space-y-1.5">
          <label className="block font-semibold text-foreground">
            Ringkasan Pembahasan
          </label>
          <textarea
            rows={4}
            value={summaryDraft}
            onChange={(e) => setSummaryDraft(e.target.value)}
            onBlur={handleSummaryBlur}
            placeholder="Tuliskan ringkasan pokok bahasan rapat..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
        </div>

        {/* Key Decisions */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">
              Keputusan Resmi ({record.decisions.length})
            </h3>
          </div>

          {record.decisions.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Belum ada keputusan resmi yang dicatat pada risalah ini.
            </p>
          ) : (
            <ol className="space-y-1.5">
              {record.decisions.map((decision, idx) => (
                <li
                  key={`${record.id}-dec-${idx}`}
                  className="group flex items-start justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                >
                  <span className="text-xs text-foreground leading-relaxed">
                    <span className="font-mono text-[11px] text-muted-foreground mr-1.5">
                      {idx + 1}.
                    </span>
                    {decision}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDecision(idx)}
                    aria-label="Hapus keputusan"
                    className="opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0 mt-0.5 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          )}

          <form onSubmit={handleAddDecision} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newDecision}
              onChange={(e) => setNewDecision(e.target.value)}
              placeholder="Tambah keputusan rapat..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newDecision.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Tambah
            </button>
          </form>
        </div>

        {/* Interactive Action Items */}
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Action Items</h3>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {completedActions}/{totalActions} selesai
            </span>
          </div>

          {record.actionItems.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Belum ada tugas tindak lanjut. Tambahkan di bawah untuk melacak PIC dan tenggat.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {record.actionItems.map((action) => (
                <li
                  key={action.id}
                  className="group flex items-start gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onToggleAction(action.id)}
                    aria-label={
                      action.done
                        ? `Tandai belum selesai: ${action.title}`
                        : `Tandai selesai: ${action.title}`
                    }
                    className="mt-0.5 shrink-0 cursor-pointer text-muted-foreground hover:text-primary"
                  >
                    {action.done ? (
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="size-4" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div
                      className={`text-xs leading-snug ${
                        action.done
                          ? "line-through text-muted-foreground"
                          : "text-foreground font-medium"
                      }`}
                    >
                      {action.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                      <span>PIC: {action.owner}</span>
                      {action.dueDate && (
                        <span className="tabular-nums">
                          · Tenggat {formatMeetingDate(action.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveAction(action.id)}
                    aria-label="Hapus action item"
                    className="opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0 mt-0.5 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Add new action item inline form */}
          <form
            onSubmit={handleAddActionSubmit}
            className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-2"
          >
            <input
              type="text"
              value={newActionTitle}
              onChange={(e) => setNewActionTitle(e.target.value)}
              placeholder="Tambah tindak lanjut baru..."
              className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newActionOwner}
                onChange={(e) => setNewActionOwner(e.target.value)}
                placeholder="PIC"
                className="flex-1 min-w-0 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                type="date"
                value={newActionDue}
                onChange={(e) => setNewActionDue(e.target.value)}
                aria-label="Tenggat"
                className="w-[126px] rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={!newActionTitle.trim()}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="size-3" />
                Tambah
              </button>
            </div>
          </form>
        </div>

        {/* Attendees */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Users className="size-3.5 text-muted-foreground" />
            <span>Daftar Hadir ({record.attendees.length})</span>
          </div>

          {record.attendees.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {record.attendees.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-foreground"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => handleRemoveAttendee(name)}
                    aria-label={`Hapus ${name}`}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <form onSubmit={handleAddAttendee} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newAttendee}
              onChange={(e) => setNewAttendee(e.target.value)}
              placeholder="Tambah nama peserta hadir..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!newAttendee.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Tambah
            </button>
          </form>
        </div>

        {/* Timestamps */}
        <div className="pt-2 border-t border-border space-y-1 text-[11px] text-muted-foreground tabular-nums">
          <div className="flex justify-between gap-2">
            <span>Diperbarui</span>
            <span className="text-foreground">{formatTimestampId(record.updatedAt)}</span>
          </div>
          {record.approvedAt && (
            <div className="flex justify-between gap-2">
              <span>Disetujui pada</span>
              <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                {formatTimestampId(record.approvedAt)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Approve quick action + Inline-confirmed delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-between gap-2 shrink-0">
        {record.status !== "approved" ? (
          <button
            type="button"
            onClick={() => onUpdate({ status: "approved" })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            Tandai Disetujui
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" />
            Risalah Final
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
