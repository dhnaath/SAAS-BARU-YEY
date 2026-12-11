import React, { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  TicketCategory,
  TicketChannel,
  TicketPriority,
} from "../types";
import { CreateTicketInput } from "../store";
import {
  SUGGESTED_AGENTS,
  TICKET_CATEGORY_LABEL,
  TICKET_CHANNEL_META,
  TICKET_PRIORITY_META,
} from "../ticketDeskUtils";

interface CreateTicketModalProps {
  isOpen: boolean;
  defaultRequesterName: string;
  onClose: () => void;
  onCreate: (input: CreateTicketInput) => void;
}

export function CreateTicketModal({
  isOpen,
  defaultRequesterName,
  onClose,
  onCreate,
}: CreateTicketModalProps) {
  const [subject, setSubject] = useState("");
  const [channel, setChannel] = useState<TicketChannel>("portal");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [category, setCategory] = useState<TicketCategory>("bug");
  const [affectedSystem, setAffectedSystem] = useState("");
  const [requesterName, setRequesterName] = useState(defaultRequesterName);
  const [requesterOrg, setRequesterOrg] = useState("");
  const [requesterContact, setRequesterContact] = useState("");
  const [assigneeName, setAssigneeName] = useState("");
  const [slaHours, setSlaHours] = useState("8");
  const [initialMessage, setInitialMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const subjectRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSubject("");
    setChannel("portal");
    setPriority("medium");
    setCategory("bug");
    setAffectedSystem("");
    setRequesterName(defaultRequesterName || "Pelapor");
    setRequesterOrg("");
    setRequesterContact("");
    setAssigneeName("");
    setSlaHours("8");
    setInitialMessage("");
    const t = window.setTimeout(() => subjectRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [isOpen, defaultRequesterName]);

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

  const handlePriorityChange = (next: TicketPriority) => {
    setPriority(next);
    setSlaHours(String(TICKET_PRIORITY_META[next].defaultSlaHours));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim();
    const cleanBody = initialMessage.trim();
    if (!cleanSubject) {
      setError("Subjek atau ringkasan kendala wajib diisi.");
      subjectRef.current?.focus();
      return;
    }
    if (!cleanBody) {
      setError("Pesan awal atau detail kronologi kendala wajib diisi.");
      return;
    }

    onCreate({
      subject: cleanSubject,
      channel,
      priority,
      category,
      affectedSystem: affectedSystem.trim() || "Sistem Umum",
      requesterName: requesterName.trim() || defaultRequesterName || "Pelapor",
      requesterOrg: requesterOrg.trim() || undefined,
      requesterContact: requesterContact.trim() || undefined,
      assigneeName: assigneeName.trim() || null,
      slaHours: Math.max(1, Number(slaHours) || 8),
      initialMessage: cleanBody,
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-ticket-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2
              id="create-ticket-modal-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Buat Tiket Layanan Baru
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Catat laporan masuk dari kanal mana pun beserta prioritas, SLA, dan penugasan awal.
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

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Subjek Tiket <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              ref={subjectRef}
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Gagal login SSO setelah pembaruan sertifikat"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Kanal Masuk</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as TicketChannel)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(TICKET_CHANNEL_META) as TicketChannel[]).map((ch) => (
                  <option key={ch} value={ch}>
                    {TICKET_CHANNEL_META[ch].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Prioritas</label>
              <select
                value={priority}
                onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(TICKET_PRIORITY_META) as TicketPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {TICKET_PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">Target SLA (Jam)</label>
              <input
                type="number"
                min={1}
                value={slaHours}
                onChange={(e) => setSlaHours(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(TICKET_CATEGORY_LABEL) as TicketCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {TICKET_CATEGORY_LABEL[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-foreground mb-1.5">
                Sistem / Layanan Terdampak
              </label>
              <input
                type="text"
                value={affectedSystem}
                onChange={(e) => setAffectedSystem(e.target.value)}
                placeholder="Contoh: Portal Klien / API Pembayaran"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1.5">Nama Pelapor</label>
              <input
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Divisi / Instansi</label>
              <input
                type="text"
                value={requesterOrg}
                onChange={(e) => setRequesterOrg(e.target.value)}
                placeholder="Opsional"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1.5">Petugas (Opsional)</label>
              <input
                type="text"
                list="ticket-desk-agents-datalist"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                placeholder="Kosong = Belum Ditugaskan"
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <datalist id="ticket-desk-agents-datalist">
                {SUGGESTED_AGENTS.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Pesan / Kronologi Awal <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              value={initialMessage}
              onChange={(e) => {
                setInitialMessage(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Tuliskan pesan pelapor, langkah reproduksi, atau dampak operasional..."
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
              Buat Tiket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
