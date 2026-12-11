import React from "react";
import {
  Check,
  CheckSquare,
  Copy,
  Eye,
  FilterX,
  ListChecks,
  Plus,
  Square,
} from "lucide-react";
import { Project, Tag, Task } from "../types";
import {
  TASK_PRIORITY_MAP,
  TASK_STATUS_MAP,
  TaskCollectionView,
  TaskDataMode,
  formatTaskDueDate,
  isTaskOverdue,
} from "../taskCollectionUtils";

interface TaskCollectionPaneProps {
  tasks: Task[];
  totalUnfilteredCount: number;
  projects: Project[];
  tags: Tag[];
  viewMode: TaskCollectionView;
  dataMode: TaskDataMode;
  activeTaskId: string | null;
  selectedIds: string[];
  hasActiveFilters: boolean;
  onSelectTask: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onToggleComplete: (task: Task) => void;
  onResetFilters: () => void;
  onOpenCreate: () => void;
  onOpenTemplates: () => void;
  onSwitchToSimulation: () => void;
}

export function TaskCollectionPane({
  tasks,
  totalUnfilteredCount,
  projects,
  tags,
  viewMode,
  dataMode,
  activeTaskId,
  selectedIds,
  hasActiveFilters,
  onSelectTask,
  onToggleSelect,
  onToggleSelectAll,
  onToggleComplete,
  onResetFilters,
  onOpenCreate,
  onOpenTemplates,
  onSwitchToSimulation,
}: TaskCollectionPaneProps) {
  const projectMap = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  const tagMap = React.useMemo(
    () => new Map(tags.map((t) => [t.id, t])),
    [tags]
  );

  const allSelected =
    tasks.length > 0 && tasks.every((t) => selectedIds.includes(t.id));

  const handleRowKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    taskId: string
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectTask(taskId);
      return;
    }
    if (e.key === "ArrowDown" && index < tasks.length - 1) {
      e.preventDefault();
      onSelectTask(tasks[index + 1].id);
      const nextEl = document.querySelector<HTMLElement>(
        `[data-task-row-id="${tasks[index + 1].id}"]`
      );
      nextEl?.focus();
    } else if (e.key === "ArrowUp" && index > 0) {
      e.preventDefault();
      onSelectTask(tasks[index - 1].id);
      const prevEl = document.querySelector<HTMLElement>(
        `[data-task-row-id="${tasks[index - 1].id}"]`
      );
      prevEl?.focus();
    }
  };

  // 1. Empty collection state (no tasks at all in current mode)
  if (totalUnfilteredCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground mb-4">
          <ListChecks className="size-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">
          Belum ada tugas tersimpan
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          {dataMode === "local"
            ? "Daftar tugas Anda masih kosong. Semua tugas yang Anda buat akan tersimpan secara lokal di browser ini dan belum tersinkron ke server."
            : "Seluruh tugas pada pratinjau simulasi telah dihapus. Tambahkan tugas baru atau reset pratinjau simulasi."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-medium text-background hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Tambah Tugas</span>
          </button>
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Copy className="size-3.5" />
            <span>Gunakan Template</span>
          </button>
          {dataMode === "local" && (
            <button
              type="button"
              onClick={onSwitchToSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Eye className="size-3.5" />
              <span>Lihat Pratinjau Simulasi</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. Empty search/filter result state (T03 rule: provide clear filter button)
  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground mb-3">
          <FilterX className="size-5" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          Tidak ada tugas yang cocok dengan filter aktif
        </h3>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Ubah kata kunci pencarian atau hapus filter untuk melihat seluruh{" "}
          <span className="font-medium text-foreground tabular-nums">
            {totalUnfilteredCount}
          </span>{" "}
          tugas pada koleksi ini.
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <FilterX className="size-3.5" />
            <span>Hapus Filter</span>
          </button>
        )}
      </div>
    );
  }

  // 3. Structured Table View (T03 Tabel)
  if (viewMode === "table") {
    return (
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="w-10 py-2.5 pl-3.5 pr-2">
                  <button
                    type="button"
                    onClick={onToggleSelectAll}
                    aria-label={allSelected ? "Batalkan pilih semua" : "Pilih semua tugas"}
                    className="inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {allSelected ? (
                      <CheckSquare className="size-4 text-foreground" />
                    ) : (
                      <Square className="size-4" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-2 min-w-[220px]">Tugas</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Prioritas</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Tenggat</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap hidden md:table-cell">
                  Proyek
                </th>
                <th className="py-2.5 pl-2.5 pr-3.5 whitespace-nowrap text-right hidden sm:table-cell">
                  Checklist
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-xs">
              {tasks.map((task, idx) => {
                const isSelected = selectedIds.includes(task.id);
                const isActive = activeTaskId === task.id;
                const isDone = task.status === "completed";
                const overdue = isTaskOverdue(task);
                const statusMeta = TASK_STATUS_MAP[task.status];
                const priorityMeta = TASK_PRIORITY_MAP[task.priority];
                const doneChecks = task.checklist.filter((c) => c.checked).length;
                const projectName = task.projectId
                  ? projectMap.get(task.projectId)
                  : undefined;

                return (
                  <tr
                    key={task.id}
                    data-task-row-id={task.id}
                    tabIndex={0}
                    aria-selected={isActive}
                    onClick={() => onSelectTask(task.id)}
                    onKeyDown={(e) => handleRowKeyDown(e, idx, task.id)}
                    className={`group cursor-pointer transition-colors focus:outline-none focus-visible:bg-muted/70 ${
                      isActive
                        ? "bg-muted/70"
                        : "hover:bg-muted/35"
                    }`}
                  >
                    <td
                      className="py-2.5 pl-3.5 pr-2 align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSelect(task.id)}
                        aria-label={`Pilih ${task.title}`}
                        className="inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="size-4 text-foreground" />
                        ) : (
                          <Square className="size-4" />
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-2 align-middle">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleComplete(task);
                          }}
                          aria-label={
                            isDone
                              ? `Buka kembali ${task.title}`
                              : `Tandai selesai ${task.title}`
                          }
                          className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                            isDone
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-muted-foreground/45 hover:border-foreground"
                          }`}
                        >
                          {isDone && <Check className="size-2.5" strokeWidth={3} />}
                        </button>
                        <div className="min-w-0">
                          <div
                            className={`font-medium leading-snug truncate max-w-[340px] ${
                              isDone
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {task.title}
                          </div>
                          {task.assigneeName && (
                            <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                              {task.assigneeName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`size-1.5 rounded-full shrink-0 ${statusMeta.dotClass}`}
                        />
                        <span className={`font-medium ${statusMeta.textClass}`}>
                          {statusMeta.shortLabel}
                        </span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                      <span className={`font-medium ${priorityMeta.textClass}`}>
                        {priorityMeta.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 align-middle whitespace-nowrap tabular-nums">
                      <span
                        className={
                          overdue
                            ? "font-medium text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground"
                        }
                      >
                        {formatTaskDueDate(task.dueAt)}
                        {overdue && " · Terlambat"}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 align-middle text-muted-foreground hidden md:table-cell max-w-[160px] truncate">
                      {projectName || "—"}
                    </td>
                    <td className="py-2.5 pl-2.5 pr-3.5 align-middle text-right text-muted-foreground tabular-nums hidden sm:table-cell">
                      {task.checklist.length > 0
                        ? `${doneChecks}/${task.checklist.length}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4. Master List View (T03 List — default)
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Compact collection header with select-all & count */}
      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleSelectAll}
            aria-label={allSelected ? "Batalkan pilih semua" : "Pilih semua tugas"}
            className="inline-flex items-center gap-2 hover:text-foreground transition-colors cursor-pointer"
          >
            {allSelected ? (
              <CheckSquare className="size-4 text-foreground" />
            ) : (
              <Square className="size-4" />
            )}
            <span className="font-medium">
              Menampilkan{" "}
              <span className="text-foreground tabular-nums">{tasks.length}</span>{" "}
              dari{" "}
              <span className="text-foreground tabular-nums">
                {totalUnfilteredCount}
              </span>{" "}
              tugas
            </span>
          </button>
        </div>
        <span className="hidden sm:inline text-[11px] text-muted-foreground">
          Klik baris atau gunakan ↑ ↓ untuk membuka rincian
        </span>
      </div>

      {/* Master list rows */}
      <div role="listbox" aria-label="Daftar Tugas" className="divide-y divide-border/70">
        {tasks.map((task, idx) => {
          const isSelected = selectedIds.includes(task.id);
          const isActive = activeTaskId === task.id;
          const isDone = task.status === "completed";
          const overdue = isTaskOverdue(task);
          const statusMeta = TASK_STATUS_MAP[task.status];
          const priorityMeta = TASK_PRIORITY_MAP[task.priority];
          const doneChecks = task.checklist.filter((c) => c.checked).length;
          const projectName = task.projectId
            ? projectMap.get(task.projectId)
            : undefined;
          const taskTagNames = task.tags
            .map((tId) => tagMap.get(tId)?.name)
            .filter(Boolean) as string[];

          const metaParts: string[] = [];
          if (projectName) metaParts.push(projectName);
          if (task.assigneeName) metaParts.push(task.assigneeName);
          if (task.checklist.length > 0) {
            metaParts.push(`Checklist ${doneChecks}/${task.checklist.length}`);
          }
          if (taskTagNames.length > 0) {
            metaParts.push(taskTagNames.map((n) => `#${n}`).join(" "));
          }

          return (
            <div
              key={task.id}
              role="option"
              aria-selected={isActive}
              data-task-row-id={task.id}
              tabIndex={0}
              onClick={() => onSelectTask(task.id)}
              onKeyDown={(e) => handleRowKeyDown(e, idx, task.id)}
              className={`group flex items-start gap-3 px-3.5 py-3 transition-colors cursor-pointer focus:outline-none focus-visible:bg-muted/70 ${
                isActive ? "bg-muted/75" : "hover:bg-muted/35"
              }`}
            >
              {/* Multi-select checkbox */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(task.id);
                }}
                aria-label={`Pilih ${task.title}`}
                className="mt-0.5 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isSelected ? (
                  <CheckSquare className="size-4 text-foreground" />
                ) : (
                  <Square className="size-4" />
                )}
              </button>

              {/* Quick completion toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleComplete(task);
                }}
                aria-label={
                  isDone
                    ? `Buka kembali ${task.title}`
                    : `Tandai selesai ${task.title}`
                }
                className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  isDone
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-muted-foreground/45 hover:border-foreground"
                }`}
              >
                {isDone && <Check className="size-2.5" strokeWidth={3} />}
              </button>

              {/* Primary content */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span
                    className={`text-[13px] font-medium leading-snug ${
                      isDone
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </span>
                  <div className="flex items-center gap-2.5 text-[11px] shrink-0 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                      />
                      <span className={statusMeta.textClass}>
                        {statusMeta.shortLabel}
                      </span>
                    </span>
                    <span className="text-border">·</span>
                    <span className={priorityMeta.textClass}>
                      {priorityMeta.label}
                    </span>
                    <span className="text-border hidden sm:inline">·</span>
                    <span
                      className={`hidden sm:inline ${
                        overdue
                          ? "font-medium text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      {formatTaskDueDate(task.dueAt)}
                      {overdue && " (Terlambat)"}
                    </span>
                  </div>
                </div>

                {/* Unboxed metadata row */}
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                  <span
                    className={`sm:hidden tabular-nums ${
                      overdue
                        ? "font-medium text-rose-600 dark:text-rose-400"
                        : ""
                    }`}
                  >
                    {formatTaskDueDate(task.dueAt)}
                    {overdue && " (Terlambat)"}
                  </span>
                  {metaParts.length > 0 && (
                    <span className="truncate">
                      {metaParts.join(" · ")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
