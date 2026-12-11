import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Database,
  Eye,
  Inbox,
  Plus,
  RotateCcw,
  UserX,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";
import { CreateTicketInput, useTicketDeskStore } from "./store";
import {
  TicketCategory,
  TicketItem,
  TicketMessageKind,
  TicketPriority,
  TicketStatus,
} from "./types";
import {
  TICKET_CATEGORY_LABEL,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  TicketChannelFilter,
  TicketDataMode,
  TicketQueueFilter,
  computeQueueCounts,
  createTicketSimulationBundle,
  filterTicketQueue,
} from "./ticketDeskUtils";
import { TicketQueuePane } from "./components/TicketQueuePane";
import { TicketThreadPane } from "./components/TicketThreadPane";
import { TicketContextPane } from "./components/TicketContextPane";
import { CreateTicketModal } from "./components/CreateTicketModal";

export function TicketDeskApp() {
  const store = useTicketDeskStore();
  const currentUserName = getCurrentSession()?.name || "Petugas Layanan";

  // Dual Data Mode: "local" (default, empty [] persisted locally) vs "simulation" (in-memory only, never persisted)
  const [dataMode, setDataMode] = useState<TicketDataMode>("local");
  const [simTickets, setSimTickets] = useState<TicketItem[]>(() =>
    createTicketSimulationBundle()
  );

  // Queue & filter states (preserved even when queue is empty per T19 spec)
  const [queueFilter, setQueueFilter] = useState<TicketQueueFilter>("all");
  const [channelFilter, setChannelFilter] = useState<TicketChannelFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Separate selections for local vs simulation mode
  const [selectedIdLocal, setSelectedIdLocal] = useState<string | null>(
    () => store.selectedTicketId
  );
  const [selectedIdSim, setSelectedIdSim] = useState<string | null>(
    () => simTickets[0]?.id ?? null
  );

  // Responsive mobile view & <xl context drawer
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [isContextDrawerOpen, setIsContextDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Subtle status feedback banner for assignment / SLA actions
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  const activeTickets = dataMode === "local" ? store.tickets : simTickets;
  const selectedTicketId =
    dataMode === "local" ? selectedIdLocal : selectedIdSim;

  const setSelectedTicketId = useCallback(
    (id: string | null) => {
      if (dataMode === "local") {
        setSelectedIdLocal(id);
        store.setSelectedTicketId(id);
      } else {
        setSelectedIdSim(id);
      }
    },
    [dataMode, store]
  );

  const counts = useMemo(
    () => computeQueueCounts(activeTickets),
    [activeTickets]
  );

  const filteredQueue = useMemo(
    () =>
      filterTicketQueue(activeTickets, queueFilter, channelFilter, searchQuery),
    [activeTickets, queueFilter, channelFilter, searchQuery]
  );

  const selectedTicket = useMemo(
    () => activeTickets.find((t) => t.id === selectedTicketId) ?? null,
    [activeTickets, selectedTicketId]
  );

  // Register quick queue sections into AppShell section navigation
  useShellSections([
    {
      id: "all",
      label: `Semua (${counts.all})`,
      icon: Inbox,
      active: queueFilter === "all",
      onSelect: () => setQueueFilter("all"),
    },
    {
      id: "unassigned",
      label: `Belum Ditugaskan (${counts.unassigned})`,
      icon: UserX,
      active: queueFilter === "unassigned",
      onSelect: () => setQueueFilter("unassigned"),
    },
    {
      id: "active",
      label: `Aktif (${counts.active})`,
      active: queueFilter === "active",
      onSelect: () => setQueueFilter("active"),
    },
    {
      id: "sla_breached",
      label: `Lewat SLA (${counts.sla_breached})`,
      icon: AlertTriangle,
      active: queueFilter === "sla_breached",
      onSelect: () => setQueueFilter("sla_breached"),
    },
    {
      id: "resolved",
      label: `Selesai (${counts.resolved})`,
      active: queueFilter === "resolved",
      onSelect: () => setQueueFilter("resolved"),
    },
  ]);

  // Switch data mode cleanly
  const handleModeChange = (nextMode: TicketDataMode) => {
    setDataMode(nextMode);
    setIsContextDrawerOpen(false);
    setMobileShowThread(false);
    if (nextMode === "simulation" && !selectedIdSim && simTickets[0]) {
      setSelectedIdSim(simTickets[0].id);
    }
  };

  const handleResetSimulation = () => {
    const fresh = createTicketSimulationBundle();
    setSimTickets(fresh);
    setSelectedIdSim(fresh[0]?.id ?? null);
    setQueueFilter("all");
    setChannelFilter("all");
    setSearchQuery("");
    setStatusNotice("Antrean simulasi dikembalikan ke kondisi awal.");
  };

  const handleSelectTicket = (id: string) => {
    setSelectedTicketId(id);
    setMobileShowThread(true);
  };

  const handleClearFilters = () => {
    setQueueFilter("all");
    setChannelFilter("all");
    setSearchQuery("");
  };

  // --- Mutations supporting both Local (persisted) and Simulation (in-memory only) ---

  const handleCreateTicket = (input: CreateTicketInput) => {
    if (dataMode === "local") {
      const id = store.createTicket(input);
      setSelectedIdLocal(id);
      setMobileShowThread(true);
      setStatusNotice("Tiket baru tersimpan di penyimpanan lokal browser.");
      return;
    }

    const now = new Date().toISOString();
    const id = `sim-tkt-${Date.now()}`;
    const code = `TKT-${String(Date.now()).slice(-4)}`;
    const created: TicketItem = {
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
          id: `sim-msg-${Date.now()}`,
          kind: "inbound",
          authorName: input.requesterName,
          authorRole: input.requesterOrg || "Pelapor",
          body: input.initialMessage,
          createdAt: now,
        },
      ],
    };

    setSimTickets((prev) => [created, ...prev]);
    setSelectedIdSim(id);
    setMobileShowThread(true);
    setStatusNotice(`Tiket simulasi ${code} ditambahkan (tidak disimpan permanen).`);
  };

  const applyTicketUpdate = useCallback(
    (
      ticketId: string,
      updates: Partial<TicketItem>,
      systemNote?: string
    ) => {
      if (dataMode === "local") {
        store.updateTicket(ticketId, updates, currentUserName, systemNote);
        return;
      }

      const now = new Date().toISOString();
      setSimTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const nextStatus = updates.status ?? t.status;
          const resolvedAt =
            nextStatus === "resolved" || nextStatus === "closed"
              ? t.resolvedAt ?? now
              : undefined;
          const nextMessages = systemNote
            ? [
                ...t.messages,
                {
                  id: `sim-sys-${Date.now()}`,
                  kind: "system" as const,
                  authorName: currentUserName,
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
        })
      );
    },
    [dataMode, store, currentUserName]
  );

  const handleAssignAgent = (assigneeName: string | null) => {
    if (!selectedTicket) return;
    const isNowAssigned = Boolean(assigneeName);
    const shouldMoveInProgress =
      isNowAssigned && selectedTicket.status === "open";
    const updates: Partial<TicketItem> = {
      assigneeName,
      ...(shouldMoveInProgress ? { status: "in_progress" as TicketStatus } : {}),
    };

    const note = isNowAssigned
      ? shouldMoveInProgress
        ? `Tiket ditugaskan ke ${assigneeName} · status diubah ke Dalam Penanganan.`
        : `Petugas penanggung jawab diubah ke ${assigneeName}.`
      : `Penugasan dilepas oleh ${currentUserName} · tiket kembali ke antrean Belum Ditugaskan.`;

    applyTicketUpdate(selectedTicket.id, updates, note);
    setStatusNotice(
      isNowAssigned
        ? `${selectedTicket.code} ditugaskan ke ${assigneeName}. Penanda antrean diperbarui.`
        : `${selectedTicket.code} dikembalikan ke antrean Belum Ditugaskan.`
    );
  };

  const handleChangeStatus = (nextStatus: TicketStatus) => {
    if (!selectedTicket || selectedTicket.status === nextStatus) return;
    const label = TICKET_STATUS_META[nextStatus].label;
    applyTicketUpdate(
      selectedTicket.id,
      { status: nextStatus },
      `Status tiket diubah ke ${label} oleh ${currentUserName}.`
    );
    setStatusNotice(`Status ${selectedTicket.code} diubah menjadi ${label}.`);
  };

  const handleChangePriority = (nextPriority: TicketPriority) => {
    if (!selectedTicket || selectedTicket.priority === nextPriority) return;
    const label = TICKET_PRIORITY_META[nextPriority].label;
    applyTicketUpdate(
      selectedTicket.id,
      { priority: nextPriority },
      `Prioritas tiket diubah ke ${label} oleh ${currentUserName}.`
    );
  };

  const handleChangeCategory = (nextCategory: TicketCategory) => {
    if (!selectedTicket || selectedTicket.category === nextCategory) return;
    const label = TICKET_CATEGORY_LABEL[nextCategory];
    applyTicketUpdate(
      selectedTicket.id,
      { category: nextCategory },
      `Kategori diubah ke ${label}.`
    );
  };

  const handleChangeSlaHours = (hours: number) => {
    if (!selectedTicket || selectedTicket.slaHours === hours) return;
    applyTicketUpdate(
      selectedTicket.id,
      { slaHours: hours },
      `Target SLA disesuaikan menjadi ${hours} jam.`
    );
  };

  const handleSendMessage = (
    kind: Extract<TicketMessageKind, "reply" | "internal_note">,
    body: string,
    resolveAfter?: boolean
  ) => {
    if (!selectedTicket) return;

    if (dataMode === "local") {
      store.addMessage(
        selectedTicket.id,
        kind,
        currentUserName,
        body,
        resolveAfter
      );
      if (resolveAfter) {
        setStatusNotice(
          `Balasan terkirim dan ${selectedTicket.code} ditandai Selesai.`
        );
      }
      return;
    }

    const now = new Date().toISOString();
    setSimTickets((prev) =>
      prev.map((t) => {
        if (t.id !== selectedTicket.id) return t;
        const nextStatus: TicketStatus = resolveAfter
          ? "resolved"
          : kind === "reply" && t.status === "open"
          ? "in_progress"
          : t.status;
        const newMsg = {
          id: `sim-msg-${Date.now()}`,
          kind,
          authorName: currentUserName,
          authorRole:
            kind === "internal_note" ? "Catatan Internal" : "Petugas Layanan",
          body,
          createdAt: now,
        };
        const extraSys = resolveAfter
          ? [
              {
                id: `sim-sys-${Date.now() + 1}`,
                kind: "system" as const,
                authorName: currentUserName,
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
      })
    );

    if (resolveAfter) {
      setStatusNotice(
        `Balasan terkirim dan ${selectedTicket.code} ditandai Selesai (simulasi).`
      );
    }
  };

  const handleDeleteTicket = () => {
    if (!selectedTicket) return;
    const deletedCode = selectedTicket.code;

    if (dataMode === "local") {
      store.deleteTicket(selectedTicket.id);
      setSelectedIdLocal(null);
    } else {
      setSimTickets((prev) => {
        const remaining = prev.filter((t) => t.id !== selectedTicket.id);
        setSelectedIdSim(remaining[0]?.id ?? null);
        return remaining;
      });
    }

    setIsContextDrawerOpen(false);
    setMobileShowThread(false);
    setStatusNotice(`Tiket ${deletedCode} telah dihapus.`);
  };

  return (
    <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
      {/* Minimal Floating Header Actions inside AppShell */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setQueueFilter("all")}
              title="Semua Tiket"
              aria-label="Semua Tiket"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                queueFilter === "all"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <Inbox size={17} />
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("unassigned")}
              title="Tiket Belum Ditugaskan"
              aria-label="Tiket Belum Ditugaskan"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                queueFilter === "unassigned"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <UserX size={17} />
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("sla_breached")}
              title="Tiket Lewat SLA"
              aria-label="Tiket Lewat SLA"
              className={`size-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                queueFilter === "sla_breached"
                  ? "bg-foreground text-background"
                  : "text-foreground/75 hover:text-foreground hover:bg-muted/70"
              }`}
            >
              <AlertTriangle size={17} />
            </button>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              title="Buat Tiket Baru"
              aria-label="Buat Tiket Baru"
              className="group size-9 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-bold shadow-2xs transition-colors cursor-pointer aspect-square shrink-0 hover:opacity-90"
            >
              <Plus
                size={19}
                className="shrink-0 transition-transform duration-200 group-hover:rotate-90"
              />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Top Service Desk Header & Honest Storage / Queue Summary */}
      <header className="border-b border-border bg-card/50 px-4 sm:px-5 py-3 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight">
              Ticket Desk
            </h1>
            <p className="text-xs text-muted-foreground">
              Antrean layanan multi-kanal untuk menyaring tiket belum ditugaskan, membaca thread, membalas pelapor, dan memantau SLA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dual Data Mode Switcher: Local (default empty) vs Ephemeral Simulation */}
            <div
              role="group"
              aria-label="Sumber data antrean tiket"
              className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleModeChange("local")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Database className="size-3.5" />
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => handleModeChange("simulation")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dataMode === "simulation"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Eye className="size-3.5" />
                Pratinjau Simulasi
              </button>
            </div>

            {dataMode === "simulation" && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                Reset Simulasi
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              Buat Tiket
            </button>
          </div>
        </div>

        {/* Live Computed Queue Metrics + Honest Storage Notice */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] pt-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => setQueueFilter("all")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Total:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {counts.all}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setQueueFilter("unassigned")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Belum Ditugaskan:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  counts.unassigned > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-foreground"
                }`}
              >
                {counts.unassigned}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setQueueFilter("active")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Aktif:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {counts.active}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setQueueFilter("sla_breached")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Lewat SLA:{" "}
              <span
                className={`font-semibold tabular-nums ${
                  counts.sla_breached > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-foreground"
                }`}
              >
                {counts.sla_breached}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setQueueFilter("resolved")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Selesai:{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {counts.resolved}
              </span>
            </button>
          </div>

          <div className="text-[11px] text-muted-foreground">
            {statusNotice ? (
              <span className="font-medium text-foreground">{statusNotice}</span>
            ) : dataMode === "local" ? (
              <span>
                Tersimpan lokal di browser ini dan belum tersinkron ke server.
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-300 font-medium">
                Mode pratinjau simulasi (data sementara di memori, tidak disimpan lokal).
              </span>
            )}
          </div>
        </div>
      </header>

      {/* T19 Three-Pane Body: Inbound Queue • Selected Thread + Reply Editor • Context & SLA */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Pane 1: Inbound Queue */}
        <div
          className={`${
            mobileShowThread && selectedTicket ? "hidden md:block" : "block"
          } w-full md:w-[320px] lg:w-[350px] shrink-0 h-full overflow-hidden`}
        >
          <TicketQueuePane
            items={filteredQueue}
            totalCount={activeTickets.length}
            counts={counts}
            dataMode={dataMode}
            queueFilter={queueFilter}
            channelFilter={channelFilter}
            searchQuery={searchQuery}
            selectedId={selectedTicket?.id ?? null}
            onQueueFilterChange={setQueueFilter}
            onChannelFilterChange={setChannelFilter}
            onSearchChange={setSearchQuery}
            onClearFilters={handleClearFilters}
            onSelectTicket={handleSelectTicket}
            onOpenCreate={() => setIsCreateModalOpen(true)}
            onSwitchToSimulation={() => handleModeChange("simulation")}
          />
        </div>

        {/* Pane 2: Selected Message Thread + Reply Editor */}
        <div
          className={`${
            mobileShowThread && selectedTicket ? "flex" : "hidden md:flex"
          } flex-1 min-w-0 h-full overflow-hidden`}
        >
          <TicketThreadPane
            ticket={selectedTicket}
            currentUserName={currentUserName}
            onBackMobile={() => setMobileShowThread(false)}
            onToggleContextPanel={() => setIsContextDrawerOpen(true)}
            onAssignToSelf={() => handleAssignAgent(currentUserName)}
            onQuickResolve={() => handleChangeStatus("resolved")}
            onSendMessage={handleSendMessage}
          />
        </div>

        {/* Pane 3: Context, SLA & Assignment Inspector (Docked xl+, Drawer <xl) */}
        {selectedTicket && (
          <TicketContextPane
            ticket={selectedTicket}
            currentUserName={currentUserName}
            isOpenDrawer={isContextDrawerOpen}
            onCloseDrawer={() => setIsContextDrawerOpen(false)}
            onAssignAgent={handleAssignAgent}
            onChangeStatus={handleChangeStatus}
            onChangePriority={handleChangePriority}
            onChangeCategory={handleChangeCategory}
            onChangeSlaHours={handleChangeSlaHours}
            onDeleteTicket={handleDeleteTicket}
          />
        )}
      </div>

      {/* Create Ticket Modal */}
      <CreateTicketModal
        isOpen={isCreateModalOpen}
        defaultRequesterName={currentUserName}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateTicket}
      />
    </div>
  );
}
