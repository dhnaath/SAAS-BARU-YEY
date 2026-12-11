import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { CreateMeetingMinuteInput, buildDocNumber } from "../store";
import { MinutesScope, MinutesStatus } from "../types";
import {
  MINUTES_SCOPE_META,
  MINUTES_STATUS_META,
  getTodayIso,
} from "../meetingMinutesUtils";

interface CreateMinutesModalProps {
  isOpen: boolean;
  existingCount: number;
  defaultUserName: string;
  onClose: () => void;
  onCreate: (input: CreateMeetingMinuteInput) => void;
}

export function CreateMinutesModal({
  isOpen,
  existingCount,
  defaultUserName,
  onClose,
  onCreate,
}: CreateMinutesModalProps) {
  const [docNumber, setDocNumber] = useState("");
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<MinutesScope>("manajemen");
  const [status, setStatus] = useState<MinutesStatus>("follow_up");
  const [meetingDate, setMeetingDate] = useState(getTodayIso());
  const [meetingTime, setMeetingTime] = useState("09:00 - 10:30 WIB");
  const [location, setLocation] = useState("");
  const [chairperson, setChairperson] = useState(defaultUserName);
  const [notetaker, setNotetaker] = useState(defaultUserName);
  const [attendeesRaw, setAttendeesRaw] = useState("");
  const [summary, setSummary] = useState("");
  const [decisionsRaw, setDecisionsRaw] = useState("");
  const [initialActionTitle, setInitialActionTitle] = useState("");
  const [initialActionOwner, setInitialActionOwner] = useState("");
  const [initialActionDue, setInitialActionDue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const titleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIso();
    setError(null);
    setDocNumber(buildDocNumber(existingCount, today));
    setTitle("");
    setScope("manajemen");
    setStatus("follow_up");
    setMeetingDate(today);
    setMeetingTime("09:00 - 10:30 WIB");
    setLocation("");
    setChairperson(defaultUserName || "Pemimpin Rapat");
    setNotetaker(defaultUserName || "Notulis");
    setAttendeesRaw("");
    setSummary("");
    setDecisionsRaw("");
    setInitialActionTitle("");
    setInitialActionOwner("");
    setInitialActionDue("");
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
      setError("Topik rapat wajib diisi.");
      titleRef.current?.focus();
      return;
    }

    const attendees = attendeesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const decisions = decisionsRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const actionItems = initialActionTitle.trim()
      ? [
          {
            title: initialActionTitle.trim(),
            owner: initialActionOwner.trim() || chairperson.trim() || defaultUserName,
            dueDate: initialActionDue || undefined,
            done: false,
          },
        ]
      : [];

    onCreate({
      docNumber: docNumber.trim() || undefined,
      title: cleanTitle,
      scope,
      status,
      meetingDate: meetingDate || getTodayIso(),
      meetingTime: meetingTime.trim() || undefined,
      location: location.trim() || undefined,
      chairperson: chairperson.trim() || defaultUserName || "Pemimpin Rapat",
      notetaker: notetaker.trim() || defaultUserName || "Notulis",
      attendees,
      summary: summary.trim(),
      decisions,
      actionItems,
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-minutes-modal-title"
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
              id="create-minutes-modal-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Buat Risalah Rapat (Minutes)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat penomoran resmi, peserta hadir, keputusan rapat, serta action items awal.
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
                Nomor Risalah
              </label>
              <input
                type="text"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="MOM-2026-001"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-foreground mb-1.5">
                Topik Rapat <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Evaluasi Kinerja Kuartal & Keputusan Anggaran"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Lingkup</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as MinutesScope)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(MINUTES_SCOPE_META) as MinutesScope[]).map((sc) => (
                  <option key={sc} value={sc}>
                    {MINUTES_SCOPE_META[sc].shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Status Awal</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MinutesStatus)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(MINUTES_STATUS_META) as MinutesStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {MINUTES_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Tanggal</label>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Waktu</label>
              <input
                type="text"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                placeholder="09:00 - 10:30 WIB"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Pemimpin Rapat</label>
              <input
                type="text"
                value={chairperson}
                onChange={(e) => setChairperson(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Notulis</label>
              <input
                type="text"
                value={notetaker}
                onChange={(e) => setNotetaker(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Lokasi / Tautan</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ruang Rapat / Online Meet"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Daftar Peserta Hadir (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={attendeesRaw}
              onChange={(e) => setAttendeesRaw(e.target.value)}
              placeholder="Contoh: Arif Setiawan, Nadia Kartika, Budi Santoso"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Ringkasan Pembahasan
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ringkas agenda utama, latar belakang diskusi, dan kesimpulan inti..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Keputusan Rapat (satu keputusan per baris)
            </label>
            <textarea
              rows={2}
              value={decisionsRaw}
              onChange={(e) => setDecisionsRaw(e.target.value)}
              placeholder="Contoh: Menyetujui jadwal rollout bertahap minggu depan"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2.5">
            <div className="font-medium text-foreground">
              Action Item Awal (Opsional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={initialActionTitle}
                onChange={(e) => setInitialActionTitle(e.target.value)}
                placeholder="Tugas tindak lanjut..."
                className="sm:col-span-3 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                type="text"
                value={initialActionOwner}
                onChange={(e) => setInitialActionOwner(e.target.value)}
                placeholder="PIC / Penanggung jawab"
                className="sm:col-span-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                type="date"
                value={initialActionDue}
                onChange={(e) => setInitialActionDue(e.target.value)}
                aria-label="Tenggat action item"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
              Simpan Risalah
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
