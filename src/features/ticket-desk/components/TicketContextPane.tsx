import React, { useState, useEffect } from "react";
import {
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  Building2,
  Cpu,
  Trash2,
} from "lucide-react";
import {
  TicketCategory,
  TicketItem,
  TicketPriority,
  TicketStatus,
} from "../types";
import {
  SUGGESTED_AGENTS,
  TICKET_CATEGORY_LABEL,
  TICKET_CHANNEL_META,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  evaluateTicketSla,
  formatFullTimestamp,
  formatHoursShort,
} from "../ticketDeskUtils";
import { ChannelIcon } from "./TicketQueuePane";

interface TicketContextPaneProps {
  ticket: TicketItem;
  currentUserName: string;
  isOpenDrawer: boolean;
  onCloseDrawer: () => void;
  onAssignAgent: (assigneeName: string | null) => void;
  onChangeStatus: (status: TicketStatus) => void;
  onChangePriority: (priority: TicketPriority) => void;
  onChangeCategory: (category: TicketCategory) => void;
  onChangeSlaHours: (hours: number) => void;
  onDeleteTicket: () => void;
}

export function TicketContextPane({
  ticket,
  currentUserName,
  isOpenDrawer,
  onCloseDrawer,
  onAssignAgent,
  onChangeStatus,
  onChangePriority,
  onChangeCategory,
  onChangeSlaHours,
  onDeleteTicket,
}: TicketContextPaneProps) {
  const [customAgent, setCustomAgent] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    setCustomAgent("");
  }, [ticket.id]);

  useEffect(() => {
    if (!isOpenDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpenDrawer, onCloseDrawer]);

  const sla = evaluateTicketSla(ticket);
  const agentOptions = Array.from(
    new Set([currentUserName, ...SUGGESTED_AGENTS, ...(ticket.assigneeName ? [ticket.assigneeName] : [])])
  ).filter(Boolean);

  const handleAssignCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customAgent.trim();
    if (!clean) return;
    onAssignAgent(clean);
    setCustomAgent("");
  };

  return (
    <aside
      data-expand-popover-modal="true"
      aria-label="Konteks, SLA, dan Penugasan"
      className={`${
        isOpenDrawer
          ? "fixed inset-0 z-40 flex flex-col bg-card"
          : "hidden xl:flex xl:flex-col"
      } xl:static xl:inset-auto xl:z-auto xl:w-[320px] 2xl:w-[350px] xl:shrink-0 xl:border-l xl:border-border xl:bg-card/50 xl:h-full overflow-hidden`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2 bg-card shrink-0">
        <span className="text-xs font-semibold text-foreground">
          SLA, Penugasan &amp; Konteks
        </span>
        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label="Tutup panel konteks"
          className="xl:hidden size-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* SLA Monitoring Box */}
        <div
          className={`rounded-lg border p-3.5 space-y-2.5 ${
            sla.state === "breached"
              ? "border-rose-500/40 bg-rose-500/10"
              : sla.state === "warning"
              ? "border-amber-500/40 bg-amber-500/10"
              : sla.state === "met"
              ? "border-emerald-500/35 bg-emerald-500/10"
              : "border-border bg-background"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
              {sla.state === "breached" ? (
                <AlertTriangle className="size-3.5 text-rose-600 dark:text-rose-400" />
              ) : sla.state === "met" ? (
                <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Clock className="size-3.5 text-muted-foreground" />
              )}
              Status SLA
            </span>
            <span className="tabular-nums text-[11px] font-medium text-muted-foreground">
              Target {ticket.slaHours} jam
            </span>
          </div>

          <div
            className={`text-xs font-semibold tabular-nums ${
              sla.state === "breached"
                ? "text-rose-700 dark:text-rose-300"
                : sla.state === "warning"
                ? "text-amber-800 dark:text-amber-200"
                : sla.state === "met"
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-foreground"
            }`}
          >
            {sla.label}
          </div>

          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                sla.state === "breached"
                  ? "bg-rose-500"
                  : sla.state === "warning"
                  ? "bg-amber-500"
                  : sla.state === "met"
                  ? "bg-emerald-500"
                  : "bg-primary"
              }`}
              style={{ width: `${sla.percentUsed}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
            <span>Berjalan: {formatHoursShort(sla.elapsedHours)}</span>
            <label className="inline-flex items-center gap-1">
              <span>Ubah target:</span>
              <input
                type="number"
                min={1}
                value={ticket.slaHours}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v >= 1) onChangeSlaHours(v);
                }}
                className="w-12 rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground tabular-nums"
              />
              <span>j</span>
            </label>
          </div>
        </div>

        {/* Assignment & Routing Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Penugasan &amp; Status</h3>
            {ticket.assigneeName !== currentUserName && (
              <button
                type="button"
                onClick={() => onAssignAgent(currentUserName)}
                className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
              >
                Tugaskan ke saya
              </button>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Petugas Penanggung Jawab
            </label>
            <select
              value={ticket.assigneeName ?? ""}
              onChange={(e) => onAssignAgent(e.target.value || null)}
              aria-label="Petugas penanggung jawab"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Belum Ditugaskan</option>
              {agentOptions.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
          </div>

          {/* Custom agent input */}
          <form onSubmit={handleAssignCustom} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customAgent}
              onChange={(e) => setCustomAgent(e.target.value)}
              placeholder="Atau ketik nama petugas lain..."
              className="flex-1 min-w-0 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!customAgent.trim()}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Tugaskan
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Status
              </label>
              <select
                value={ticket.status}
                onChange={(e) => onChangeStatus(e.target.value as TicketStatus)}
                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(TICKET_STATUS_META) as TicketStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {TICKET_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Prioritas
              </label>
              <select
                value={ticket.priority}
                onChange={(e) => onChangePriority(e.target.value as TicketPriority)}
                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.keys(TICKET_PRIORITY_META) as TicketPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {TICKET_PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Kategori Masalah
            </label>
            <select
              value={ticket.category}
              onChange={(e) => onChangeCategory(e.target.value as TicketCategory)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {(Object.keys(TICKET_CATEGORY_LABEL) as TicketCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {TICKET_CATEGORY_LABEL[cat]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Requester & System Context */}
        <div className="pt-3 border-t border-border space-y-2.5">
          <h3 className="font-semibold text-foreground">Konteks Pelapor &amp; Sistem</h3>

          <div className="space-y-2 text-[11px]">
            <div className="flex items-start gap-2">
              <UserCheck className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-medium text-foreground">{ticket.requesterName}</div>
                {ticket.requesterContact && (
                  <div className="text-muted-foreground truncate">
                    {ticket.requesterContact}
                  </div>
                )}
              </div>
            </div>

            {ticket.requesterOrg && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Building2 className="size-3.5 shrink-0" />
                <span className="text-foreground/90">{ticket.requesterOrg}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-muted-foreground">
              <ChannelIcon channel={ticket.channel} className="size-3.5 shrink-0" />
              <span className="text-foreground/90">
                Kanal: {TICKET_CHANNEL_META[ticket.channel].label}
              </span>
            </div>

            <div className="flex items-start gap-2 text-muted-foreground">
              <Cpu className="size-3.5 shrink-0 mt-0.5" />
              <span className="text-foreground/90">{ticket.affectedSystem}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-border space-y-1 text-[11px] text-muted-foreground tabular-nums">
            <div className="flex justify-between gap-2">
              <span>Dibuat</span>
              <span className="text-foreground">{formatFullTimestamp(ticket.createdAt)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Diperbarui</span>
              <span className="text-foreground">{formatFullTimestamp(ticket.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Inline-Confirmed Delete */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center justify-end gap-2 shrink-0">
        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              Hapus tiket?
            </span>
            <button
              type="button"
              onClick={onDeleteTicket}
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
            Hapus Tiket
          </button>
        )}
      </div>
    </aside>
  );
}
