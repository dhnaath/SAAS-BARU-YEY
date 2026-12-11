import React, { useState, useEffect, useRef } from "react";
import { X, CalendarPlus, Clock, FileCheck2, Calendar } from "lucide-react";
import {
  CalendarEventCategory,
  ExceptionType,
  Shift,
} from "../types";
import {
  EVENT_CATEGORY_META,
  getTodayIso,
  timeToMinutes,
} from "../scheduleCalendarUtils";

export type CreateEntryTab = "event" | "shift" | "exception" | "holiday";

export interface SlotPrefill {
  date: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  defaultTab?: CreateEntryTab;
}

export interface CreateEventInput {
  title: string;
  date: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  category: CalendarEventCategory;
  participants: string[];
  location?: string;
  note?: string;
}

export interface CreateShiftAssignmentInput {
  personName: string;
  shiftId: string;
  shiftName: string;
  date: string;
}

export interface CreateExceptionInput {
  ownerName: string;
  type: ExceptionType;
  date: string;
  note: string;
}

export interface CreateHolidayInput {
  name: string;
  date: string;
}

interface ScheduleCreateModalProps {
  isOpen: boolean;
  prefill: SlotPrefill | null;
  defaultUserName: string;
  peopleNames: string[];
  shifts: Shift[];
  onClose: () => void;
  onCreateEvent: (input: CreateEventInput) => void;
  onAssignShift: (input: CreateShiftAssignmentInput) => void;
  onRequestException: (input: CreateExceptionInput) => void;
  onAddHoliday: (input: CreateHolidayInput) => void;
}

export function ScheduleCreateModal({
  isOpen,
  prefill,
  defaultUserName,
  peopleNames,
  shifts,
  onClose,
  onCreateEvent,
  onAssignShift,
  onRequestException,
  onAddHoliday,
}: ScheduleCreateModalProps) {
  const [tab, setTab] = useState<CreateEntryTab>("event");
  const [error, setError] = useState<string | null>(null);

  // Event fields
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(getTodayIso());
  const [allDay, setAllDay] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [category, setCategory] = useState<CalendarEventCategory>("production");
  const [participantsText, setParticipantsText] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");

  // Shift fields
  const [shiftPerson, setShiftPerson] = useState(defaultUserName);
  const [shiftId, setShiftId] = useState(shifts[0]?.id ?? "shift-pagi");

  // Exception fields
  const [excPerson, setExcPerson] = useState(defaultUserName);
  const [excType, setExcType] = useState<ExceptionType>("wfh");
  const [excNote, setExcNote] = useState("");

  // Holiday fields
  const [holName, setHolName] = useState("");

  const firstInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setTab(prefill?.defaultTab ?? "event");
    setDate(prefill?.date ?? getTodayIso());
    setAllDay(Boolean(prefill?.allDay));
    setStartTime(prefill?.startTime ?? "09:00");
    setEndTime(prefill?.endTime ?? "10:00");
    setTitle("");
    setParticipantsText(defaultUserName);
    setLocation("");
    setNote("");
    setShiftPerson(defaultUserName);
    setShiftId(shifts[0]?.id ?? "shift-pagi");
    setExcPerson(defaultUserName);
    setExcNote("");
    setHolName("");

    const timer = window.setTimeout(() => {
      firstInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isOpen, prefill, defaultUserName, shifts]);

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
    setError(null);

    if (!date) {
      setError("Tanggal wajib diisi.");
      return;
    }

    if (tab === "event") {
      const cleanTitle = title.trim();
      if (!cleanTitle) {
        setError("Judul kegiatan wajib diisi.");
        firstInputRef.current?.focus();
        return;
      }
      if (!allDay) {
        if (!startTime || !endTime) {
          setError("Jam mulai dan jam selesai wajib diisi untuk kegiatan berjam.");
          return;
        }
        if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
          setError("Jam selesai harus lebih akhir daripada jam mulai.");
          return;
        }
      }
      const participants = participantsText
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      onCreateEvent({
        title: cleanTitle,
        date,
        allDay,
        startTime: allDay ? undefined : startTime,
        endTime: allDay ? undefined : endTime,
        category,
        participants,
        location: location.trim() || undefined,
        note: note.trim() || undefined,
      });
      onClose();
      return;
    }

    if (tab === "shift") {
      const cleanPerson = shiftPerson.trim();
      if (!cleanPerson) {
        setError("Nama personil wajib diisi.");
        return;
      }
      const chosen = shifts.find((s) => s.id === shiftId) ?? shifts[0];
      onAssignShift({
        personName: cleanPerson,
        shiftId: chosen?.id ?? shiftId,
        shiftName: chosen?.name ?? "Shift Pagi",
        date,
      });
      onClose();
      return;
    }

    if (tab === "exception") {
      const cleanPerson = excPerson.trim();
      const cleanNote = excNote.trim();
      if (!cleanPerson) {
        setError("Nama personil wajib diisi.");
        return;
      }
      if (!cleanNote) {
        setError("Alasan atau keterangan wajib diisi.");
        return;
      }
      onRequestException({
        ownerName: cleanPerson,
        type: excType,
        date,
        note: cleanNote,
      });
      onClose();
      return;
    }

    if (tab === "holiday") {
      const cleanHol = holName.trim();
      if (!cleanHol) {
        setError("Nama hari libur wajib diisi.");
        return;
      }
      onAddHoliday({ name: cleanHol, date });
      onClose();
    }
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-create-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="schedule-create-modal-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Jadwalkan Item Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tempatkan kegiatan berjam mulai, kegiatan sepanjang hari, shift tim, cuti/WFH, atau hari libur.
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

        {/* Entry Type Selector */}
        <div className="px-5 pt-3 border-b border-border bg-muted/30 flex items-center gap-1 overflow-x-auto text-xs">
          {(
            [
              { id: "event", label: "Kegiatan", icon: CalendarPlus },
              { id: "shift", label: "Shift Tim", icon: Clock },
              { id: "exception", label: "Cuti / WFH", icon: FileCheck2 },
              { id: "holiday", label: "Hari Libur", icon: Calendar },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tab === id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {peopleNames.length > 0 && (
            <datalist id="schedule-people-datalist">
              {peopleNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          )}

          {tab === "event" && (
            <>
              <div>
                <label className="block font-medium text-foreground mb-1.5">
                  Judul Kegiatan <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  ref={firstInputRef}
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Contoh: Review Produksi Video & Jadwal Tayang"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-foreground mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block font-medium text-foreground mb-1.5">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {(Object.keys(EVENT_CATEGORY_META) as CalendarEventCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {EVENT_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                    className="rounded border-border"
                  />
                  Kegiatan sepanjang hari (tanpa jam mulai spesifik)
                </label>

                {!allDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">
                        Jam Mulai
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">
                        Jam Selesai
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-foreground mb-1.5">
                    Peserta (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    value={participantsText}
                    onChange={(e) => setParticipantsText(e.target.value)}
                    placeholder="Contoh: Nadia, Bima, Aulia"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block font-medium text-foreground mb-1.5">
                    Lokasi / Kanal
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Studio A / Tautan Meet"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-foreground mb-1.5">Catatan Agenda</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Pokok bahasan, tautan dokumen, atau target keluaran..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                />
              </div>
            </>
          )}

          {tab === "shift" && (
            <>
              <div>
                <label className="block font-medium text-foreground mb-1.5">
                  Nama Personil <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  list="schedule-people-datalist"
                  value={shiftPerson}
                  onChange={(e) => setShiftPerson(e.target.value)}
                  placeholder="Masukkan nama personil"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-foreground mb-1.5">Template Shift</label>
                  <select
                    value={shiftId}
                    onChange={(e) => setShiftId(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.startTime}–{s.endTime})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-foreground mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
            </>
          )}

          {tab === "exception" && (
            <>
              <div>
                <label className="block font-medium text-foreground mb-1.5">
                  Nama Personil <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  list="schedule-people-datalist"
                  value={excPerson}
                  onChange={(e) => setExcPerson(e.target.value)}
                  placeholder="Masukkan nama personil"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-foreground mb-1.5">
                    Jenis Pengecualian
                  </label>
                  <select
                    value={excType}
                    onChange={(e) => setExcType(e.target.value as ExceptionType)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="wfh">Bekerja dari Rumah (WFH)</option>
                    <option value="leave">Cuti Tahunan</option>
                    <option value="sick">Izin Sakit</option>
                    <option value="overtime">Lembur</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-foreground mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-foreground mb-1.5">
                  Alasan / Keterangan <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <textarea
                  rows={2}
                  value={excNote}
                  onChange={(e) => setExcNote(e.target.value)}
                  placeholder="Contoh: Cuti tahunan keperluan keluarga"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                />
              </div>
            </>
          )}

          {tab === "holiday" && (
            <>
              <div>
                <label className="block font-medium text-foreground mb-1.5">
                  Nama Hari Libur <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={holName}
                  onChange={(e) => setHolName(e.target.value)}
                  placeholder="Contoh: Cuti Bersama Nasional"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block font-medium text-foreground mb-1.5">Tanggal</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </>
          )}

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
              Simpan ke Kalender
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
