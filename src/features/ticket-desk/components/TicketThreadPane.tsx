import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Send,
  Lock,
  MessageSquare,
  CheckCircle2,
  UserPlus,
  PanelRight,
  Inbox,
} from "lucide-react";
import { TicketItem, TicketMessageKind } from "../types";
import {
  CANNED_REPLY_MACROS,
  TICKET_CHANNEL_META,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  formatFullTimestamp,
} from "../ticketDeskUtils";
import { ChannelIcon } from "./TicketQueuePane";

interface TicketThreadPaneProps {
  ticket: TicketItem | null;
  currentUserName: string;
  onBackMobile: () => void;
  onToggleContextPanel: () => void;
  onAssignToSelf: () => void;
  onQuickResolve: () => void;
  onSendMessage: (
    kind: Extract<TicketMessageKind, "reply" | "internal_note">,
    body: string,
    resolveAfter?: boolean
  ) => void;
}

export function TicketThreadPane({
  ticket,
  currentUserName,
  onBackMobile,
  onToggleContextPanel,
  onAssignToSelf,
  onQuickResolve,
  onSendMessage,
}: TicketThreadPaneProps) {
  const [composerMode, setComposerMode] = useState<"reply" | "internal_note">("reply");
  const [draft, setDraft] = useState("");
  const threadBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft("");
    setComposerMode("reply");
  }, [ticket?.id]);

  useEffect(() => {
    threadBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [ticket?.messages.length]);

  if (!ticket) {
    return (
      <section
        aria-label="Percakapan Tiket"
        className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background"
      >
        <div className="max-w-sm space-y-2.5">
          <div className="mx-auto size-11 rounded-xl border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
            <Inbox className="size-5" />
          </div>
          <h2 className="text-sm font-semibold text-foreground">
            Pilih tiket dari antrean
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Klik salah satu tiket di sisi kiri untuk membaca kronologi percakapan, menugaskan petugas, dan mengirim balasan atau catatan internal.
          </p>
        </div>
      </section>
    );
  }

  const statusMeta = TICKET_STATUS_META[ticket.status];
  const priMeta = TICKET_PRIORITY_META[ticket.priority];
  const channelMeta = TICKET_CHANNEL_META[ticket.channel];
  const isDone = statusMeta.isDone;

  const handleSubmit = (resolveAfter = false) => {
    const clean = draft.trim();
    if (!clean) return;
    onSendMessage(composerMode, clean, composerMode === "reply" ? resolveAfter : false);
    setDraft("");
  };

  return (
    <section
      aria-label={`Thread ${ticket.code}`}
      className="flex-1 min-w-0 flex flex-col h-full bg-background overflow-hidden"
    >
      {/* Selected Message Header */}
      <div className="px-4 py-3 border-b border-border bg-card flex items-start justify-between gap-3 shrink-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Kembali ke antrean"
            className="md:hidden mt-0.5 size-7 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted shrink-0 cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="font-mono font-semibold text-foreground">
                {ticket.code}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <ChannelIcon channel={ticket.channel} className="size-3" />
                {channelMeta.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${priMeta.textClass}`}>
                Prioritas {priMeta.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${statusMeta.textClass}`}>
                {statusMeta.label}
              </span>
            </div>
            <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
              {ticket.subject}
            </h2>
          </div>
        </div>

        {/* Quick Header Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!ticket.assigneeName && !isDone && (
            <button
              type="button"
              onClick={onAssignToSelf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <UserPlus className="size-3.5" />
              <span className="hidden sm:inline">Tugaskan ke Saya</span>
              <span className="sm:hidden">Ambil</span>
            </button>
          )}

          {!isDone && (
            <button
              type="button"
              onClick={onQuickResolve}
              title="Tandai Selesai"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" />
              <span className="hidden sm:inline">Selesaikan</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleContextPanel}
            title="Buka Konteks & SLA"
            aria-label="Buka Konteks & SLA"
            className="xl:hidden inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
          >
            <PanelRight className="size-3.5" />
            <span className="hidden sm:inline">SLA</span>
          </button>
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5">
        {ticket.messages.map((msg) => {
          if (msg.kind === "system") {
            return (
              <div
                key={msg.id}
                className="flex items-center gap-2 py-1 text-[11px] text-muted-foreground"
              >
                <div className="h-px flex-1 bg-border" />
                <span className="text-center px-2">
                  {msg.body} · <span className="tabular-nums">{formatFullTimestamp(msg.createdAt)}</span>
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
            );
          }

          const isInternal = msg.kind === "internal_note";
          const isReply = msg.kind === "reply";

          return (
            <div
              key={msg.id}
              className={`rounded-xl border p-3.5 space-y-2 text-xs ${
                isInternal
                  ? "border-amber-500/35 bg-amber-500/10"
                  : isReply
                  ? "border-primary/25 bg-primary/[0.04] ml-4 sm:ml-8"
                  : "border-border bg-card mr-4 sm:mr-8"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  {isInternal && (
                    <Lock className="size-3 text-amber-700 dark:text-amber-300 shrink-0" />
                  )}
                  <span className="font-semibold text-foreground truncate">
                    {msg.authorName}
                  </span>
                  {msg.authorRole && (
                    <span
                      className={
                        isInternal
                          ? "text-amber-800 dark:text-amber-200 font-medium"
                          : "text-muted-foreground"
                      }
                    >
                      · {msg.authorRole}
                    </span>
                  )}
                </div>
                <span className="text-muted-foreground tabular-nums shrink-0">
                  {formatFullTimestamp(msg.createdAt)}
                </span>
              </div>

              <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap">
                {msg.body}
              </p>
            </div>
          );
        })}
        <div ref={threadBottomRef} />
      </div>

      {/* Reply Editor (T19 Core Component) */}
      <div className="border-t border-border bg-card p-3 sm:p-4 space-y-2.5 shrink-0">
        {/* Mode Tabs + Quick Response Macros */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Mode editor balasan"
            className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={composerMode === "reply"}
              onClick={() => setComposerMode("reply")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                composerMode === "reply"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="size-3.5" />
              Balasan Publik
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={composerMode === "internal_note"}
              onClick={() => setComposerMode("internal_note")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                composerMode === "internal_note"
                  ? "bg-amber-500/15 text-amber-900 dark:text-amber-200 shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Lock className="size-3.5" />
              Catatan Internal
            </button>
          </div>

          {composerMode === "reply" && (
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="text-muted-foreground hidden sm:inline">Template cepat:</span>
              {CANNED_REPLY_MACROS.map((macro) => (
                <button
                  key={macro.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => (prev.trim() ? `${prev}\n\n${macro.body}` : macro.body))
                  }
                  className="rounded-md border border-border bg-background px-2 py-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  {macro.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              handleSubmit(false);
            }
          }}
          placeholder={
            composerMode === "internal_note"
              ? `Tulis catatan internal tim sebagai ${currentUserName} (tidak terlihat pelapor)...`
              : `Tulis balasan ke ${ticket.requesterName} via ${channelMeta.label}...`
          }
          className={`w-full rounded-lg border px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y ${
            composerMode === "internal_note"
              ? "border-amber-500/40 bg-amber-500/5"
              : "border-border bg-background"
          }`}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            Tekan Ctrl+Enter untuk mengirim cepat
          </span>

          <div className="flex items-center gap-2">
            {composerMode === "reply" && !isDone && (
              <button
                type="button"
                disabled={!draft.trim()}
                onClick={() => handleSubmit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                Kirim &amp; Selesaikan
              </button>
            )}

            <button
              type="button"
              disabled={!draft.trim()}
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="size-3.5" />
              {composerMode === "internal_note" ? "Simpan Catatan" : "Kirim Balasan"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
