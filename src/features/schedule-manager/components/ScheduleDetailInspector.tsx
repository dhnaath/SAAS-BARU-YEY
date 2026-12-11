import React, { useState, useEffect } from "react";
import {
  X,
  Clock,
  Calendar,
  Users,
  MapPin,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
} from "lucide-react";
import {
  CalendarEvent,
  CalendarEventCategory,
  CalendarEventStatus,
  ExceptionStatus,
  ShiftAssignmentStatus,
} from "../types";
import {
  EVENT_CATEGORY_META,
  EXCEPTION_STATUS_LABEL,
  EXCEPTION_TYPE_LABEL,
  SHIFT_STATUS_LABEL,
  UnifiedCalendarItem,
  formatLongDate,
  minutesToDurationLabel,
  timeToMinutes,
} from "../scheduleCalendarUtils";

interface ScheduleDetailInspectorProps {
  item: UnifiedCalendarItem;
  onClose: () => void;
  onUpdateEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  onDeleteEvent: (id: string) => void;
  onUpdateShiftStatus: (id: string, status: ShiftAssignmentStatus) => void;
  onDeleteShift: (id: string) => void;
  onReviewException: (id: string, status: ExceptionStatus) => void;
  onDeleteException: (id: string) => void;
  onDeleteHoliday: (id: string) => void;
}

export function ScheduleDetailInspector({
  item,
  onClose,
  onUpdateEvent,
  onDeleteEvent,
  onUpdateShiftStatus,
  onDeleteShift,
  onReviewException,
  onDeleteException,
  onDeleteHoliday,
}: ScheduleDetailInspectorProps) {
  // Editable state for CalendarEvent
  const [title, setTitle] = useState(item.rawEvent?.title ?? item.title);
  const [date, setDate] = useState(item.date);
  const [allDay, setAllDay] = useState(item.allDay);
  const [startTime, setStartTime] = useState(item.startTime ?? "09:00");
  const [endTime, setEndTime] = useState(item.endTime ?? "10:00");
  const [category, setCategory] = useState<CalendarEventCategory>(
    item.rawEvent?.category ?? "production"
  );
  const [status, setStatus] = useState<CalendarEventStatus>(
    item.rawEvent?.status ?? "confirmed"
  );
  const [participantsText, setParticipantsText] = useState(
    item.participants.join(", ")
  );
  const [location, setLocation] = useState(item.location ?? "");
  const [note, setNote] = useState(item.note ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitle(item.rawEvent?.title ?? item.title);
    setDate(item.date);
    setAllDay(item.allDay);
    setStartTime(item.startTime ?? "09:00");
    setEndTime(item.endTime ?? "10:00");
    setCategory(item.rawEvent?.category ?? "production");
    setStatus(item.rawEvent?.status ?? "confirmed");
    setParticipantsText(item.participants.join(", "));
    setLocation(item.location ?? "");
    setNote(item.note ?? "");
    setFormError(null);
    setSavedFlag(false);
    setConfirmDelete(false);
  }, [item.key, item.rawEvent?.updatedAt, item.rawShift?.status, item.rawException?.status]);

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

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item.rawEvent) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("Judul kegiatan tidak boleh kosong.");
      return;
    }
    if (!allDay && timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setFormError("Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }
    setFormError(null);
    onUpdateEvent(item.rawEvent.id, {
      title: cleanTitle,
      date,
      allDay,
      startTime: allDay ? undefined : startTime,
      endTime: allDay ? undefined : endTime,
      category,
      status,
      participants: participantsText
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean),
      location: location.trim() || undefined,
      note: note.trim() || undefined,
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleDelete = () => {
    if (item.kind === "event") onDeleteEvent(item.id);
    else if (item.kind === "shift") onDeleteShift(item.id);
    else if (item.kind === "exception") onDeleteException(item.id);
    else if (item.kind === "holiday") onDeleteHoliday(item.id);
    onClose();
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Detail Jadwal"
      className="fixed inset-0 z-40 flex flex-col bg-card text-card-foreground lg:static lg:inset-auto lg:z-auto lg:w-[380px] xl:w-[420px] lg:shrink-0 lg:border-l lg:border-border lg:h-full overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-border flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className={`size-2 rounded-full shrink-0 ${item.dotClass}`} />
            <span className="font-medium text-foreground/80">{item.subtitle}</span>
            <span aria-hidden="true">·</span>
            <span>{item.allDay ? "Sepanjang Hari" : "Berjam Mulai"}</span>
          </div>
          <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Tutup detail (Esc)"
          aria-label="Tutup detail"
          className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Quick Readable Summary (Date, Time, Participants, Location) */}
        <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
          <div className="flex items-center gap-2 text-foreground">
            <Calendar className="size-3.5 text-muted-foreground shrink-0" />
            <span className="font-medium">{formatLongDate(item.date)}</span>
          </div>
          <div className="flex items-center gap-2 text-foreground tabular-nums">
            <Clock className="size-3.5 text-muted-foreground shrink-0" />
            {item.allDay ? (
              <span>Sepanjang hari</span>
            ) : (
              <span>
                {item.startTime} – {item.endTime} (
                {minutesToDurationLabel(item.startTime, item.endTime)})
              </span>
            )}
          </div>
          {item.participants.length > 0 && (
            <div className="flex items-start gap-2 text-foreground">
              <Users className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <span>{item.participants.join(", ")}</span>
            </div>
          )}
          {item.location && (
            <div className="flex items-start gap-2 text-foreground">
              <MapPin className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <span>{item.location}</span>
            </div>
          )}
        </div>

        {/* KIND 1: SCHEDULED EVENT (Editable Form) */}
        {item.kind === "event" && item.rawEvent && (
          <form onSubmit={handleSaveEvent} className="space-y-3">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Judul Kegiatan
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {(Object.keys(EVENT_CATEGORY_META) as CalendarEventCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {EVENT_CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="rounded border-border"
              />
              Sepanjang hari
            </label>

            {!allDay && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Mulai
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Selesai
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Status Kehadiran / Jadwal
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CalendarEventStatus)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="confirmed">Terkonfirmasi</option>
                <option value="tentative">Tentatif</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Peserta (pisahkan koma)
              </label>
              <input
                type="text"
                value={participantsText}
                onChange={(e) => setParticipantsText(e.target.value)}
                placeholder="Nama peserta..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Lokasi / Kanal
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ruang rapat atau tautan..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Catatan
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan agenda..."
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Save className="size-3.5" />
              {savedFlag ? "Perubahan Tersimpan" : "Simpan Perubahan"}
            </button>
          </form>
        )}

        {/* KIND 2: SHIFT ASSIGNMENT */}
        {item.kind === "shift" && item.rawShift && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Status Giliran Kerja
              </label>
              <select
                value={item.rawShift.status}
                onChange={(e) =>
                  onUpdateShiftStatus(
                    item.rawShift!.id,
                    e.target.value as ShiftAssignmentStatus
                  )
                }
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(SHIFT_STATUS_LABEL) as ShiftAssignmentStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {SHIFT_STATUS_LABEL[st]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Penugasan shift menempati blok waktu operasional pada grid kalender untuk memantau
              keterisian giliran kerja harian.
            </p>
          </div>
        )}

        {/* KIND 3: EXCEPTION (CUTI / WFH / SAKIT / LEMBUR) */}
        {item.kind === "exception" && item.rawException && (
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-background p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Jenis</span>
                <span className="font-medium text-foreground">
                  {EXCEPTION_TYPE_LABEL[item.rawException.type]}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status Persetujuan</span>
                <span className="font-medium text-foreground">
                  {EXCEPTION_STATUS_LABEL[item.rawException.status]}
                </span>
              </div>
              {item.rawException.note && (
                <div className="pt-2 border-t border-border">
                  <div className="text-[11px] text-muted-foreground mb-0.5">Keterangan</div>
                  <p className="text-foreground leading-relaxed">{item.rawException.note}</p>
                </div>
              )}
            </div>

            {item.rawException.status === "pending" && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onReviewException(item.rawException!.id, "rejected")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <XCircle className="size-3.5" />
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={() => onReviewException(item.rawException!.id, "approved")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  Setujui
                </button>
              </div>
            )}
          </div>
        )}

        {/* KIND 4: HOLIDAY */}
        {item.kind === "holiday" && item.rawHoliday && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Hari libur ditandai sepanjang hari pada kalender dan otomatis memengaruhi perhitungan
            ketersediaan kapasitas kerja tim pada tanggal tersebut.
          </p>
        )}
      </div>

      {/* Footer: Inline-Confirmed Delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-end gap-2">
        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              Hapus dari kalender?
            </span>
            <button
              type="button"
              onClick={handleDelete}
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
            Hapus Jadwal
          </button>
        )}
      </div>
    </aside>
  );
}
