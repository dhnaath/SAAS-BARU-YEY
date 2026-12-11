import React, { useRef } from "react";
import {
  Search,
  X,
  Mail,
  Globe,
  MessageSquare,
  Phone,
  Cpu,
  AlertTriangle,
  UserCheck,
  UserX,
  Plus,
  Eye,
  RotateCcw,
  Inbox,
  CheckCircle2,
} from "lucide-react";
import { TicketChannel, TicketItem } from "../types";
import {
  TICKET_CHANNEL_META,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  TicketChannelFilter,
  TicketDataMode,
  TicketQueueCounts,
  TicketQueueFilter,
  evaluateTicketSla,
  formatTimeAgo,
} from "../ticketDeskUtils";

export function ChannelIcon({
  channel,
  className = "size-3.5",
}: {
  channel: TicketChannel;
  className?: string;
}) {
  switch (channel) {
    case "email":
      return <Mail className={className} />;
    case "portal":
      return <Globe className={className} />;
    case "chat":
      return <MessageSquare className={className} />;
    case "phone":
      return <Phone className={className} />;
    case "system":
      return <Cpu className={className} />;
  }
}

interface TicketQueuePaneProps {
  items: TicketItem[];
  totalCount: number;
  counts: TicketQueueCounts;
  dataMode: TicketDataMode;
  queueFilter: TicketQueueFilter;
  channelFilter: TicketChannelFilter;
  searchQuery: string;
  selectedId: string | null;
  onQueueFilterChange: (next: TicketQueueFilter) => void;
  onChannelFilterChange: (next: TicketChannelFilter) => void;
  onSearchChange: (q: string) => void;
  onClearFilters: () => void;
  onSelectTicket: (id: string) => void;
  onOpenCreate: () => void;
  onSwitchToSimulation: () => void;
}

export function TicketQueuePane({
  items,
  totalCount,
  counts,
  dataMode,
  queueFilter,
  channelFilter,
  searchQuery,
  selectedId,
  onQueueFilterChange,
  onChannelFilterChange,
  onSearchChange,
  onClearFilters,
  onSelectTicket,
  onOpenCreate,
  onSwitchToSimulation,
}: TicketQueuePaneProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  const hasActiveFilters =
    queueFilter !== "all" ||
    channelFilter !== "all" ||
    searchQuery.trim().length > 0;

  const queueTabs: { id: TicketQueueFilter; label: string; count: number; alert?: boolean }[] = [
    { id: "all", label: "Semua", count: counts.all },
    { id: "unassigned", label: "Belum Ditugaskan", count: counts.unassigned, alert: counts.unassigned > 0 },
    { id: "active", label: "Aktif", count: counts.active },
    { id: "sla_breached", label: "Lewat SLA", count: counts.sla_breached, alert: counts.sla_breached > 0 },
    { id: "resolved", label: "Selesai", count: counts.resolved },
  ];

  const handleRowKeyDown = (e: React.KeyboardEvent, idx: number, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectTicket(id);
      return;
    }
    if (e.key === "ArrowDown" && idx < items.length - 1) {
      e.preventDefault();
      const next = items[idx + 1];
      onSelectTicket(next.id);
      listRef.current
        ?.querySelector<HTMLElement>(`[data-ticket-row="${next.id}"]`)
        ?.focus();
    } else if (e.key === "ArrowUp" && idx > 0) {
      e.preventDefault();
      const prev = items[idx - 1];
      onSelectTicket(prev.id);
      listRef.current
        ?.querySelector<HTMLElement>(`[data-ticket-row="${prev.id}"]`)
        ?.focus();
    }
  };

  // Determine exact honest empty explanation per T19 spec:
  // "Saat antrean kosong, pertahankan filter dan jelaskan apakah semua tiket selesai atau tidak ada hasil yang cocok."
  const renderEmptyState = () => {
    if (totalCount === 0) {
      return (
        <div className="p-6 text-center space-y-3 my-auto">
          <div className="mx-auto size-10 rounded-lg border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
            <Inbox className="size-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-foreground">
              {dataMode === "local"
                ? "Belum ada tiket di penyimpanan lokal"
                : "Antrean simulasi kosong"}
            </h3>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {dataMode === "local"
                ? "Buat tiket baru untuk mencatat permintaan masuk, melacak SLA, dan membalas pelapor. Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Seluruh tiket simulasi telah dihapus. Gunakan tombol Reset Simulasi atau buat tiket baru."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <Plus className="size-3.5" />
              Buat Tiket
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <Eye className="size-3.5" />
                Pratinjau Simulasi
              </button>
            )}
          </div>
        </div>
      );
    }

    const allTicketsDone = counts.active === 0 && counts.resolved > 0;
    const isUnassignedAllHandled =
      queueFilter === "unassigned" &&
      channelFilter === "all" &&
      !searchQuery.trim() &&
      counts.unassigned === 0;
    const isSlaAllCompliant =
      queueFilter === "sla_breached" &&
      channelFilter === "all" &&
      !searchQuery.trim() &&
      counts.sla_breached === 0;
    const isActiveAllResolved =
      queueFilter === "active" &&
      channelFilter === "all" &&
      !searchQuery.trim() &&
      allTicketsDone;

    let heading = "Tidak ada tiket yang cocok";
    let description =
      "Tidak ditemukan tiket sesuai kombinasi filter atau kata kunci pencarian saat ini.";
    let isPositive = false;

    if (isActiveAllResolved) {
      heading = "Semua tiket telah selesai";
      description = `Seluruh ${counts.resolved} tiket sudah berstatus selesai atau ditutup.`;
      isPositive = true;
    } else if (isUnassignedAllHandled) {
      heading = allTicketsDone
        ? "Semua tiket telah selesai"
        : "Tidak ada tiket belum ditugaskan";
      description = allTicketsDone
        ? "Seluruh antrean sudah diselesaikan dan tidak ada tiket terbuka."
        : "Seluruh tiket aktif saat ini sudah memiliki petugas penanggung jawab.";
      isPositive = true;
    } else if (isSlaAllCompliant) {
      heading = "Tidak ada tiket melewati SLA";
      description = "Seluruh tiket aktif masih berada dalam batas waktu SLA.";
      isPositive = true;
    }

    return (
      <div className="p-6 text-center space-y-3 my-auto">
        <div
          className={`mx-auto size-10 rounded-lg border flex items-center justify-center ${
            isPositive
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-border bg-muted/50 text-muted-foreground"
          }`}
        >
          {isPositive ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Inbox className="size-5" />
          )}
        </div>
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-foreground">{heading}</h3>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
          >
            <RotateCcw className="size-3" />
            Lihat Semua Tiket
          </button>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="Antrean Tiket Masuk"
      className="flex flex-col h-full bg-card/30 border-r border-border overflow-hidden"
    >
      {/* Preserved Filter & Search Header (Always visible even when queue is empty per T19!) */}
      <div className="p-3 border-b border-border space-y-2.5 bg-card shrink-0">
        {/* Search + Channel Filter */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari kode, subjek, pelapor..."
              aria-label="Cari tiket masuk"
              className="w-full rounded-lg border border-border bg-background pl-8 pr-7 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <select
            value={channelFilter}
            onChange={(e) =>
              onChannelFilterChange(e.target.value as TicketChannelFilter)
            }
            aria-label="Filter kanal masuk"
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Semua Kanal</option>
            {(Object.keys(TICKET_CHANNEL_META) as TicketChannel[]).map((ch) => (
              <option key={ch} value={ch}>
                {TICKET_CHANNEL_META[ch].shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Queue Status Filter Markers (with live simulation/local counters!) */}
        <div
          role="tablist"
          aria-label="Filter antrean tiket"
          className="flex flex-wrap gap-1"
        >
          {queueTabs.map((tab) => {
            const isActive = queueFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onQueueFilterChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums font-semibold ${
                    isActive
                      ? "opacity-90"
                      : tab.alert
                      ? tab.id === "sla_breached"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-700 dark:text-amber-300"
                      : "text-foreground/70"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Queue List or Empty Explanation */}
      <div ref={listRef} className="flex-1 overflow-y-auto flex flex-col">
        {items.length === 0 ? (
          renderEmptyState()
        ) : (
          <ul className="divide-y divide-border" role="listbox" aria-label="Daftar antrean tiket">
            {items.map((ticket, idx) => {
              const isSelected = ticket.id === selectedId;
              const priMeta = TICKET_PRIORITY_META[ticket.priority];
              const statusMeta = TICKET_STATUS_META[ticket.status];
              const channelMeta = TICKET_CHANNEL_META[ticket.channel];
              const sla = evaluateTicketSla(ticket);

              return (
                <li
                  key={ticket.id}
                  data-ticket-row={ticket.id}
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={0}
                  onClick={() => onSelectTicket(ticket.id)}
                  onKeyDown={(e) => handleRowKeyDown(e, idx, ticket.id)}
                  className={`px-3.5 py-3 space-y-1.5 cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/80 ${
                    isSelected
                      ? "bg-muted/80 shadow-[inset_3px_0_0_0_var(--color-primary)]"
                      : "hover:bg-muted/40"
                  }`}
                >
                  {/* Top Line: Code + Channel + Updated Time */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`size-2 rounded-full shrink-0 ${priMeta.dotClass}`}
                        title={`Prioritas ${priMeta.label}`}
                      />
                      <span className="font-mono font-semibold text-foreground/90">
                        {ticket.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <ChannelIcon channel={ticket.channel} className="size-3 shrink-0" />
                        <span>{channelMeta.shortLabel}</span>
                      </span>
                    </div>
                    <span className="tabular-nums shrink-0">
                      {formatTimeAgo(ticket.updatedAt)}
                    </span>
                  </div>

                  {/* Subject */}
                  <h3 className="text-xs font-semibold text-foreground leading-snug line-clamp-2">
                    {ticket.subject}
                  </h3>

                  {/* Requester & Status */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="truncate">{ticket.requesterName}</span>
                    <span className={`font-medium shrink-0 ${statusMeta.textClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Bottom Line: Assignee Owner + SLA Timer (T19 required!) */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    {ticket.assigneeName ? (
                      <span className="inline-flex items-center gap-1 text-foreground/80 truncate">
                        <UserCheck className="size-3 text-muted-foreground shrink-0" />
                        <span className="truncate">{ticket.assigneeName}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
                        <UserX className="size-3 shrink-0" />
                        Belum ditugaskan
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 tabular-nums shrink-0 ${
                        sla.state === "breached"
                          ? "text-rose-600 dark:text-rose-400 font-semibold"
                          : sla.state === "warning"
                          ? "text-amber-700 dark:text-amber-300 font-medium"
                          : sla.state === "met"
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-muted-foreground"
                      }`}
                    >
                      {sla.state === "breached" && (
                        <AlertTriangle className="size-3 shrink-0" />
                      )}
                      {sla.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
