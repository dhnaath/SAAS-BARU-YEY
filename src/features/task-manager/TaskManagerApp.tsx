import React, { useCallback, useMemo, useState } from "react";
import {
  Archive,
  Check,
  CheckCircle2,
  Copy,
  FilterX,
  List,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { ShellHeader } from "@/app/shell-header";
import { TASK_TEMPLATES, useTaskManager } from "./store";
import { Task, TaskPriority, TaskStatus } from "./types";
import {
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  TaskCollectionView,
  TaskDataMode,
  TaskSimulationBundle,
  TaskSortBy,
  TaskStatusFilter,
  computeTaskSummary,
  createTaskSimulationBundle,
  filterAndSortTasks,
} from "./taskCollectionUtils";
import { TaskCollectionPane } from "./components/TaskCollectionPane";
import { TaskInspectorPane } from "./components/TaskInspectorPane";
import { CreateTaskModal } from "./components/CreateTaskModal";
import { TaskTemplatesModal } from "./components/TaskTemplatesModal";

export function TaskManagerApp() {
  const localStore = useTaskManager();

  // Dual data mode: default "local" (empty by default, AGENTS.md compliant)
  // "simulation" stays strictly in memory and never touches localStorage
  const [dataMode, setDataMode] = useState<TaskDataMode>("local");
  const [simData, setSimData] = useState<TaskSimulationBundle>(() =>
    createTaskSimulationBundle()
  );

  // Page-level T03 controls (preserved when inspector opens/closes)
  const [collectionView, setCollectionView] = useState<TaskCollectionView>("list");
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<TaskSortBy>("due_asc");
  const [searchQuery, setSearchQuery] = useState("");

  // Selection & optional inspector state
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Quick capture & modals
  const [quickTitle, setQuickTitle] = useState("");
  const [quickError, setQuickError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Active collections according to dataMode
  const tasks = dataMode === "simulation" ? simData.tasks : localStore.tasks;
  const projects = dataMode === "simulation" ? simData.projects : localStore.projects;
  const tags = dataMode === "simulation" ? simData.tags : localStore.tags;
  const comments = dataMode === "simulation" ? simData.comments : localStore.comments;
  const activities =
    dataMode === "simulation" ? simData.activities : localStore.activities;

  const summary = useMemo(() => computeTaskSummary(tasks), [tasks]);

  const filteredTasks = useMemo(
    () =>
      filterAndSortTasks(
        tasks,
        {
          statusFilter,
          priorityFilter,
          projectFilter,
          searchQuery,
          tags,
          projects,
        },
        sortBy
      ),
    [tasks, statusFilter, priorityFilter, projectFilter, searchQuery, tags, projects, sortBy]
  );

  const hasActiveFilters =
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    projectFilter !== "all" ||
    searchQuery.trim() !== "";

  const activeTask = useMemo(() => {
    if (!activeTaskId) return null;
    return tasks.find((t) => t.id === activeTaskId) || null;
  }, [tasks, activeTaskId]);

  const activeTaskComments = useMemo(
    () => (activeTask ? comments.filter((c) => c.taskId === activeTask.id) : []),
    [comments, activeTask]
  );

  const activeTaskActivities = useMemo(
    () => (activeTask ? activities.filter((a) => a.taskId === activeTask.id) : []),
    [activities, activeTask]
  );

  const handleResetFilters = () => {
    setStatusFilter("all");
    setPriorityFilter("all");
    setProjectFilter("all");
    setSearchQuery("");
  };

  const handleSwitchMode = (nextMode: TaskDataMode) => {
    setDataMode(nextMode);
    setSelectedTaskIds([]);
    setConfirmBulkDelete(false);
    if (nextMode === "simulation") {
      setActiveTaskId(simData.tasks[0]?.id ?? null);
    } else {
      setActiveTaskId(localStore.tasks[0]?.id ?? null);
    }
  };

  const handleResetSimulation = () => {
    const fresh = createTaskSimulationBundle();
    setSimData(fresh);
    setActiveTaskId(fresh.tasks[0]?.id ?? null);
    setSelectedTaskIds([]);
    setConfirmBulkDelete(false);
    handleResetFilters();
    showFeedback("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  };

  // Unified CRUD handlers (local persisted vs in-memory simulation)
  const handleCreateTask = (partial: Partial<Task>) => {
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      const created: Task = {
        id: `sim-t-${Date.now()}`,
        title: partial.title || "Tugas Baru",
        description: partial.description || "",
        checklist: partial.checklist || [],
        notes: partial.notes || "",
        priority: partial.priority || "medium",
        status: partial.status || "planned",
        projectId: partial.projectId,
        startAt: partial.startAt,
        dueAt: partial.dueAt,
        assigneeName: partial.assigneeName,
        tags: partial.tags || [],
        attachments: [],
        links: [],
        dependencies: [],
        reminders: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setSimData((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            taskId: created.id,
            type: "Task Created",
            createdAt: nowIso,
          },
          ...prev.activities,
        ],
      }));
      setActiveTaskId(created.id);
      showFeedback(`"${created.title}" ditambahkan ke pratinjau simulasi.`);
      return;
    }

    const created = localStore.createTask(partial);
    setActiveTaskId(created.id);
    showFeedback(`"${created.title}" tersimpan secara lokal.`);
  };

  const handleQuickCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (trimmed.length < 3) {
      setQuickError("Masukkan minimal 3 karakter untuk membuat tugas cepat.");
      return;
    }
    setQuickError(null);
    handleCreateTask({
      title: trimmed,
      status: statusFilter === "in_progress" || statusFilter === "planned" ? statusFilter : "inbox",
      priority: priorityFilter !== "all" ? priorityFilter : "medium",
      projectId:
        projectFilter !== "all" && projectFilter !== "unassigned"
          ? projectFilter
          : undefined,
    });
    setQuickTitle("");
  };

  const handleUpdateTask = (id: string, updates: Partial<Task>) => {
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      setSimData((prev) => {
        const existing = prev.tasks.find((t) => t.id === id);
        const nextActivities = [...prev.activities];
        if (existing && updates.status && updates.status !== existing.status) {
          nextActivities.unshift({
            id: `sim-act-${Date.now()}-s`,
            taskId: id,
            type: "Status Changed",
            fieldChanged: "status",
            oldValue: existing.status,
            newValue: updates.status,
            createdAt: nowIso,
          });
        }
        if (existing && updates.priority && updates.priority !== existing.priority) {
          nextActivities.unshift({
            id: `sim-act-${Date.now()}-p`,
            taskId: id,
            type: "Priority Changed",
            fieldChanged: "priority",
            oldValue: existing.priority,
            newValue: updates.priority,
            createdAt: nowIso,
          });
        }
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: nowIso } : t
          ),
          activities: nextActivities,
        };
      });
      return;
    }

    localStore.updateTask(id, updates);
  };

  const handleToggleComplete = (task: Task) => {
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      const nextStatus: TaskStatus =
        task.status === "completed" ? (task.dueAt ? "planned" : "inbox") : "completed";
      handleUpdateTask(task.id, {
        status: nextStatus,
        completedAt: nextStatus === "completed" ? nowIso : undefined,
      });
      showFeedback(
        nextStatus === "completed"
          ? `"${task.title}" ditandai selesai.`
          : `"${task.title}" dibuka kembali.`
      );
      return;
    }

    if (task.status === "completed") {
      localStore.reopenTask(task.id);
      showFeedback(`"${task.title}" dibuka kembali.`);
    } else {
      const res = localStore.completeTask(task.id);
      if (!res.success && res.message) {
        showFeedback(res.message);
      } else {
        showFeedback(`"${task.title}" ditandai selesai.`);
      }
    }
  };

  const handleDuplicateTask = (id: string) => {
    if (dataMode === "simulation") {
      const target = simData.tasks.find((t) => t.id === id);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const clone: Task = {
        ...target,
        id: `sim-t-${Date.now()}`,
        title: `${target.title} (Salinan)`,
        status: target.status === "completed" ? "inbox" : target.status,
        completedAt: undefined,
        checklist: target.checklist.map((c, i) => ({
          ...c,
          id: `sim-c-${Date.now()}-${i}`,
        })),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setSimData((prev) => ({
        ...prev,
        tasks: [clone, ...prev.tasks],
      }));
      setActiveTaskId(clone.id);
      showFeedback(`Salinan "${clone.title}" dibuat.`);
      return;
    }

    const clone = localStore.duplicateTask(id);
    if (clone) {
      setActiveTaskId(clone.id);
      showFeedback(`Salinan "${clone.title}" dibuat.`);
    }
  };

  const handleArchiveToggle = (task: Task) => {
    const isArchived = task.status === "archived";
    if (dataMode === "simulation") {
      const nextStatus: TaskStatus = isArchived
        ? task.dueAt
          ? "planned"
          : "inbox"
        : "archived";
      handleUpdateTask(task.id, {
        status: nextStatus,
        archivedAt: isArchived ? undefined : new Date().toISOString(),
      });
      showFeedback(
        isArchived ? `"${task.title}" dipulihkan dari arsip.` : `"${task.title}" diarsipkan.`
      );
      return;
    }

    if (isArchived) {
      localStore.unarchiveTask(task.id);
      showFeedback(`"${task.title}" dipulihkan dari arsip.`);
    } else {
      localStore.archiveTask(task.id);
      showFeedback(`"${task.title}" diarsipkan.`);
    }
  };

  const handleDeleteTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        comments: prev.comments.filter((c) => c.taskId !== id),
        activities: prev.activities.filter((a) => a.taskId !== id),
      }));
    } else {
      localStore.deleteTask(id, false);
    }
    setSelectedTaskIds((prev) => prev.filter((item) => item !== id));
    if (activeTaskId === id) {
      setActiveTaskId(null);
    }
    if (target) {
      showFeedback(`"${target.title}" dihapus.`);
    }
  };

  const handleToggleChecklist = (taskId: string, itemId: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                checklist: t.checklist.map((c) =>
                  c.id === itemId ? { ...c, checked: !c.checked } : c
                ),
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
      }));
      return;
    }
    localStore.toggleChecklist(taskId, itemId);
  };

  const handleAddChecklistItem = (taskId: string, label: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                checklist: [
                  ...t.checklist,
                  { id: `sim-c-${Date.now()}`, label, checked: false },
                ],
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
      }));
      return;
    }
    localStore.addChecklistItem(taskId, label);
  };

  const handleDeleteChecklistItem = (taskId: string, itemId: string) => {
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                checklist: t.checklist.filter((c) => c.id !== itemId),
                updatedAt: new Date().toISOString(),
              }
            : t
        ),
      }));
      return;
    }
    localStore.deleteChecklistItem(taskId, itemId);
  };

  const handleAddComment = (taskId: string, content: string) => {
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      setSimData((prev) => ({
        ...prev,
        comments: [
          {
            id: `sim-com-${Date.now()}`,
            taskId,
            userId: "sim-current",
            userName: "Anda (Pratinjau)",
            content,
            createdAt: nowIso,
          },
          ...prev.comments,
        ],
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            taskId,
            type: "Comment Added",
            createdAt: nowIso,
          },
          ...prev.activities,
        ],
      }));
      return;
    }
    localStore.addComment(taskId, content);
  };

  const handleApplyTemplate = (
    templateId: string,
    anchorDate: string,
    projectId?: string
  ) => {
    if (dataMode === "simulation") {
      const tpl = TASK_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const anchor = new Date(anchorDate).getTime();
      const nowIso = new Date().toISOString();
      const generated: Task[] = tpl.tasks.map((item, idx) => ({
        id: `sim-tpl-${Date.now()}-${idx}`,
        title: item.title,
        description: item.description || "",
        priority: item.priority,
        status: "planned",
        projectId,
        startAt: new Date(anchor + item.relativeStartDays * 86400000).toISOString(),
        dueAt: new Date(anchor + item.relativeDueDays * 86400000).toISOString(),
        checklist: (item.checklist || []).map((label, cIdx) => ({
          id: `sim-tpl-c-${idx}-${cIdx}`,
          label,
          checked: false,
        })),
        attachments: [],
        links: [],
        dependencies: [],
        reminders: [],
        tags: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
      setSimData((prev) => ({
        ...prev,
        tasks: [...generated, ...prev.tasks],
      }));
      setActiveTaskId(generated[0]?.id ?? null);
      showFeedback(`${generated.length} tugas dari template ditambahkan ke simulasi.`);
      return;
    }

    localStore.applyTemplate(templateId, anchorDate, projectId);
    showFeedback("Template tugas berhasil diterapkan ke data lokal.");
  };

  // Multi-select & bulk actions
  const handleToggleSelect = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const visibleIds = filteredTasks.map((t) => t.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedTaskIds.includes(id));
    if (allSelected) {
      setSelectedTaskIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedTaskIds(Array.from(new Set([...selectedTaskIds, ...visibleIds])));
    }
  };

  const handleBulkStatus = (status: TaskStatus) => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          selectedTaskIds.includes(t.id)
            ? {
                ...t,
                status,
                completedAt: status === "completed" ? nowIso : undefined,
                archivedAt: status === "archived" ? nowIso : undefined,
                updatedAt: nowIso,
              }
            : t
        ),
      }));
    } else {
      localStore.bulkUpdateStatus(selectedTaskIds, status);
    }
    setSelectedTaskIds([]);
    setConfirmBulkDelete(false);
    showFeedback(`${count} tugas diperbarui.`);
  };

  const handleBulkPriority = (priority: TaskPriority) => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;
    if (dataMode === "simulation") {
      const nowIso = new Date().toISOString();
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          selectedTaskIds.includes(t.id) ? { ...t, priority, updatedAt: nowIso } : t
        ),
      }));
    } else {
      localStore.bulkUpdatePriority(selectedTaskIds, priority);
    }
    setSelectedTaskIds([]);
    showFeedback(`Prioritas ${count} tugas diperbarui.`);
  };

  const handleBulkDeleteConfirmed = () => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;
    if (dataMode === "simulation") {
      setSimData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => !selectedTaskIds.includes(t.id)),
      }));
    } else {
      localStore.bulkDelete(selectedTaskIds);
    }
    if (activeTaskId && selectedTaskIds.includes(activeTaskId)) {
      setActiveTaskId(null);
    }
    setSelectedTaskIds([]);
    setConfirmBulkDelete(false);
    showFeedback(`${count} tugas dihapus.`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Minimal ShellHeader controls — view mode + quick add */}
      <ShellHeader>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-full border border-border/70 bg-muted/60 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCollectionView("list")}
              aria-label="Tampilan Daftar"
              title="Tampilan Daftar"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                collectionView === "list"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">Daftar</span>
            </button>
            <button
              type="button"
              onClick={() => setCollectionView("table")}
              aria-label="Tampilan Tabel"
              title="Tampilan Tabel"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                collectionView === "table"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Table2 className="size-3.5" />
              <span className="hidden sm:inline">Tabel</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            aria-label="Tambah Tugas Baru"
            title="Tambah Tugas Baru"
            className="inline-flex size-7 items-center justify-center rounded-full bg-foreground text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </ShellHeader>

      {/* Main Feature Page Container */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 pt-3 pb-14 sm:px-6">
        {/* 1. Feature Page Header (Anatomi T03: Header) */}
        <header className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Task Manager
              </h1>
              <span className="text-xs text-muted-foreground">
                Koleksi tugas &amp; rincian kerja terpadu
              </span>
            </div>

            {/* Honest Storage / Mode Line + Unboxed Computed Metrics */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>
                {dataMode === "local"
                  ? "Data lokal browser (belum tersinkron ke server)"
                  : "Mode pratinjau simulasi (data sementara di memori)"}
              </span>
              <span className="text-border">·</span>
              <span>
                Total <strong className="font-semibold text-foreground">{summary.total}</strong>
              </span>
              <span>
                Aktif <strong className="font-semibold text-foreground">{summary.active}</strong>
              </span>
              <span>
                Terlambat{" "}
                <strong
                  className={`font-semibold ${
                    summary.overdue > 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-foreground"
                  }`}
                >
                  {summary.overdue}
                </strong>
              </span>
              <span>
                Selesai{" "}
                <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {summary.completed}
                </strong>
              </span>
            </div>
          </div>

          {/* Right Header Controls: Data Mode Switcher + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Sumber data"
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleSwitchMode("local")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  dataMode === "local"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Data Lokal
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("simulation")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  dataMode === "simulation"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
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
                <span>Reset Simulasi</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTemplatesOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Copy className="size-3.5" />
              <span>Template</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Tambah Tugas</span>
            </button>
          </div>
        </header>

        {/* Inline Action Feedback */}
        {feedbackMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              aria-label="Tutup notifikasi"
              className="text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* 2. Page-Level Search / Filter / Sort Toolbar (Anatomi T03: search/filter/sort) */}
        <section
          aria-label="Pencarian, filter, dan pengurutan tugas"
          className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3"
        >
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul tugas, proyek, penanggung jawab, atau label..."
                aria-label="Cari tugas"
                className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Filter & Sort Controls */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TaskStatusFilter)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                <option value="all">Semua Status (Non-Arsip)</option>
                <option value="active">Aktif Saja</option>
                <option value="overdue">Terlambat ({summary.overdue})</option>
                {TASK_STATUS_LIST.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter prioritas"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as "all" | TaskPriority)
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                <option value="all">Semua Prioritas</option>
                {TASK_PRIORITY_LIST.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>

              {projects.length > 0 && (
                <select
                  aria-label="Filter proyek"
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground max-w-[190px]"
                >
                  <option value="all">Semua Proyek</option>
                  <option value="unassigned">Tanpa Proyek</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Urutkan tugas"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TaskSortBy)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
              >
                <option value="due_asc">Urut: Tenggat Terdekat</option>
                <option value="priority_desc">Urut: Prioritas Tertinggi</option>
                <option value="updated_desc">Urut: Terbaru Diubah</option>
                <option value="title_asc">Urut: Judul A–Z</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  <FilterX className="size-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Capture Row (minimal friction task entry) */}
          <form onSubmit={handleQuickCapture} className="flex flex-col gap-1 pt-2 border-t border-border/60">
            <div className="flex items-center gap-2">
              <Plus className="size-3.5 text-muted-foreground shrink-0 ml-1" />
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => {
                  setQuickTitle(e.target.value);
                  if (quickError) setQuickError(null);
                }}
                placeholder="Tambah cepat: ketik judul tugas lalu tekan Enter..."
                aria-label="Tambah tugas cepat"
                className="flex-1 bg-transparent py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border border-border bg-background px-3 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
              >
                Tambah Cepat
              </button>
            </div>
            {quickError && (
              <p className="pl-6 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {quickError}
              </p>
            )}
          </form>
        </section>

        {/* Bulk Selection Bar (Anatomi T03: seleksi) */}
        {selectedTaskIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-medium text-foreground tabular-nums">
              <span>{selectedTaskIds.length} tugas dipilih</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedTaskIds([]);
                  setConfirmBulkDelete(false);
                }}
                className="text-muted-foreground underline hover:text-foreground cursor-pointer"
              >
                Batal pilih
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkStatus("completed")}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Tandai Selesai</span>
              </button>

              <select
                aria-label="Ubah prioritas massal"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleBulkPriority(e.target.value as TaskPriority);
                    e.target.value = "";
                  }
                }}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground"
              >
                <option value="" disabled>
                  Ubah Prioritas...
                </option>
                {TASK_PRIORITY_LIST.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleBulkStatus("archived")}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <Archive className="size-3.5" />
                <span>Arsipkan</span>
              </button>

              {confirmBulkDelete ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5">
                  <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    Hapus {selectedTaskIds.length} tugas?
                  </span>
                  <button
                    type="button"
                    onClick={handleBulkDeleteConfirmed}
                    className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-background px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. Master-Detail Workspace (Anatomi T03: tabel/list + inspector opsional) */}
        <div className="flex flex-1 items-start gap-4 min-h-0">
          <div className="min-w-0 flex-1">
            <TaskCollectionPane
              tasks={filteredTasks}
              totalUnfilteredCount={tasks.length}
              projects={projects}
              tags={tags}
              viewMode={collectionView}
              dataMode={dataMode}
              activeTaskId={activeTaskId}
              selectedIds={selectedTaskIds}
              hasActiveFilters={hasActiveFilters}
              onSelectTask={(id) =>
                setActiveTaskId((prev) => (prev === id ? id : id))
              }
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              onToggleComplete={handleToggleComplete}
              onResetFilters={handleResetFilters}
              onOpenCreate={() => setIsCreateOpen(true)}
              onOpenTemplates={() => setIsTemplatesOpen(true)}
              onSwitchToSimulation={() => handleSwitchMode("simulation")}
            />
          </div>

          {/* Optional Master-Detail Inspector */}
          {activeTask && (
            <TaskInspectorPane
              task={activeTask}
              projects={projects}
              tags={tags}
              comments={activeTaskComments}
              activities={activeTaskActivities}
              onClose={() => setActiveTaskId(null)}
              onUpdateTask={handleUpdateTask}
              onToggleComplete={handleToggleComplete}
              onDuplicateTask={handleDuplicateTask}
              onArchiveToggle={handleArchiveToggle}
              onDeleteTask={handleDeleteTask}
              onToggleChecklist={handleToggleChecklist}
              onAddChecklistItem={handleAddChecklistItem}
              onDeleteChecklistItem={handleDeleteChecklistItem}
              onAddComment={handleAddComment}
            />
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isCreateOpen}
        projects={projects}
        tags={tags}
        defaultProjectId={projectFilter}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateTask}
      />

      {/* Workflow Templates Modal */}
      <TaskTemplatesModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        projectsOverride={projects}
        onApplyTemplate={handleApplyTemplate}
      />
    </div>
  );
}
