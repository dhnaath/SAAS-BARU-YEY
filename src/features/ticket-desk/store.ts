import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import {
  TicketCategory,
  TicketChannel,
  TicketItem,
  TicketMessageKind,
  TicketPriority,
  TicketStatus,
} from "./types";

export interface CreateTicketInput {
  subject: string;
  channel: TicketChannel;
  priority: TicketPriority;
  category: TicketCategory;
  affectedSystem: string;
  requesterName: string;
  requesterOrg?: string;
  requesterContact?: string;
  assigneeName: string | null;
  slaHours: number;
  initialMessage: string;
}

interface TicketDeskStore {
  tickets: TicketItem[];
  selectedTicketId: string | null;

  setSelectedTicketId: (id: string | null) => void;
  createTicket: (input: CreateTicketInput) => string;
  updateTicket: (
    id: string,
    updates: Partial<TicketItem>,
    actorName?: string,
    systemNote?: string
  ) => void;
  addMessage: (
    ticketId: string,
    kind: TicketMessageKind,
    authorName: string,
    body: string,
    resolveAfter?: boolean
  ) => void;
  deleteTicket: (id: string) => void;
}

const INITIAL_TICKETS: TicketItem[] = [];

export const useTicketDeskStore = create<TicketDeskStore>()(
  persist(
    (set) => ({
      tickets: INITIAL_TICKETS,
      selectedTicketId: null,

      setSelectedTicketId: (id) => set({ selectedTicketId: id }),

      createTicket: (input) => {
        const now = new Date().toISOString();
        const tsShort = String(Date.now()).slice(-4);
        const id = `tkt-${Date.now()}`;
        const code = `TKT-${tsShort}`;

        const newTicket: TicketItem = {
          id,
          code,
          subject: input.subject,
          channel: input.channel,
          priority: input.priority,
          status: input.assigneeName ? "in_progress" : "open",
          category: input.category,
          affectedSystem: input.affectedSystem,
          requesterName: input.requesterName,
          requesterOrg: input.requesterOrg,
          requesterContact: input.requesterContact,
          assigneeName: input.assigneeName,
          slaHours: input.slaHours,
          createdAt: now,
          updatedAt: now,
          messages: [
            {
              id: `msg-${Date.now()}`,
              kind: "inbound",
              authorName: input.requesterName,
              authorRole: input.requesterOrg || "Pelapor",
              body: input.initialMessage,
              createdAt: now,
            },
          ],
        };

        set((state) => ({
          tickets: [newTicket, ...state.tickets],
          selectedTicketId: id,
        }));
        return id;
      },

      updateTicket: (id, updates, actorName, systemNote) => {
        const now = new Date().toISOString();
        set((state) => ({
          tickets: state.tickets.map((t) => {
            if (t.id !== id) return t;
            const nextStatus = updates.status ?? t.status;
            const resolvedAt =
              nextStatus === "resolved" || nextStatus === "closed"
                ? t.resolvedAt ?? now
                : undefined;

            const nextMessages = systemNote
              ? [
                  ...t.messages,
                  {
                    id: `msg-sys-${Date.now()}`,
                    kind: "system" as const,
                    authorName: actorName || "Sistem",
                    body: systemNote,
                    createdAt: now,
                  },
                ]
              : t.messages;

            return {
              ...t,
              ...updates,
              resolvedAt,
              updatedAt: now,
              messages: nextMessages,
            };
          }),
        }));
      },

      addMessage: (ticketId, kind, authorName, body, resolveAfter) => {
        const now = new Date().toISOString();
        set((state) => ({
          tickets: state.tickets.map((t) => {
            if (t.id !== ticketId) return t;
            const nextStatus: TicketStatus = resolveAfter
              ? "resolved"
              : kind === "reply" && t.status === "open"
              ? "in_progress"
              : t.status;

            const newMsg = {
              id: `msg-${Date.now()}`,
              kind,
              authorName,
              authorRole: kind === "internal_note" ? "Catatan Internal" : "Petugas Layanan",
              body,
              createdAt: now,
            };

            const extraSys = resolveAfter
              ? [
                  {
                    id: `msg-sys-${Date.now() + 1}`,
                    kind: "system" as const,
                    authorName,
                    body: "Tiket ditandai selesai setelah balasan dikirim.",
                    createdAt: now,
                  },
                ]
              : [];

            return {
              ...t,
              status: nextStatus,
              resolvedAt: resolveAfter ? now : t.resolvedAt,
              updatedAt: now,
              messages: [...t.messages, newMsg, ...extraSys],
            };
          }),
        }));
      },

      deleteTicket: (id) => {
        set((state) => ({
          tickets: state.tickets.filter((t) => t.id !== id),
          selectedTicketId: state.selectedTicketId === id ? null : state.selectedTicketId,
        }));
      },
    }),
    {
      name: "ecosystem-ticket-desk-storage",
      storage: createWorkspaceStorage(),
      version: 1,
    }
  )
);
