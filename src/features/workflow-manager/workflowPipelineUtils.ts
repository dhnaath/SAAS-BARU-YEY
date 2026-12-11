import {
  Stage,
  WorkflowDefinition,
  WorkflowInstance,
  WorkflowInstanceStatus,
} from "./types";

export type WorkflowPageView = "pipeline" | "blueprint";
export type WorkflowDataMode = "local" | "simulation";
export type WorkflowGroupingMode = "none" | "entityType" | "slaHealth";
export type WorkflowStatusFilter = "all" | "active" | "completed" | "breached" | "cancelled";

export const ENTITY_TYPE_LABEL: Record<string, string> = {
  deliverable: "Deliverable",
  document: "Dokumen",
  task: "Tugas",
  custom: "Operasional",
};

export const INSTANCE_STATUS_LABEL: Record<WorkflowInstanceStatus, string> = {
  active: "Aktif",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export function getSortedStages(def: WorkflowDefinition): Stage[] {
  return [...def.stages].sort((a, b) => a.order - b.order);
}

export function getStageAccentDot(stage: Stage, initialStageId: string): string {
  if (stage.isTerminal) return "bg-emerald-500";
  if (stage.id === initialStageId) return "bg-slate-400 dark:bg-slate-500";
  if (stage.order === 2) return "bg-blue-500";
  if (stage.order === 3) return "bg-amber-500";
  return "bg-violet-500";
}

export interface StageSlaEvaluation {
  elapsedHours: number;
  slaHours?: number;
  isBreached: boolean;
  percentUsed: number | null;
  elapsedLabel: string;
}

export function evaluateInstanceSla(
  inst: WorkflowInstance,
  def: WorkflowDefinition | undefined,
  nowMs = Date.now()
): StageSlaEvaluation {
  const stage = def?.stages.find((s) => s.id === inst.currentStageId);
  const lastHistory = inst.history[inst.history.length - 1];
  const entryIso = lastHistory ? lastHistory.performedAt : inst.startedAt;
  const entryMs = new Date(entryIso).getTime();
  const safeDiffMs = Math.max(0, nowMs - (Number.isNaN(entryMs) ? nowMs : entryMs));
  const elapsedHours = safeDiffMs / (1000 * 60 * 60);

  const slaHours = stage?.slaHours;
  const isBreached =
    inst.status === "active" && typeof slaHours === "number" && slaHours > 0 && elapsedHours > slaHours;
  const percentUsed =
    typeof slaHours === "number" && slaHours > 0
      ? Math.min(100, Math.round((elapsedHours / slaHours) * 100))
      : null;

  let elapsedLabel = "Baru masuk";
  if (elapsedHours >= 24) {
    const days = Math.floor(elapsedHours / 24);
    const remHours = Math.floor(elapsedHours % 24);
    elapsedLabel = remHours > 0 ? `${days}h ${remHours}j` : `${days} hari`;
  } else if (elapsedHours >= 1) {
    elapsedLabel = `${Math.floor(elapsedHours)} jam`;
  } else {
    const mins = Math.max(1, Math.round(elapsedHours * 60));
    elapsedLabel = `${mins} mnt`;
  }

  return {
    elapsedHours,
    slaHours,
    isBreached,
    percentUsed,
    elapsedLabel,
  };
}

export interface WorkflowPipelineSummary {
  totalInBlueprint: number;
  activeCount: number;
  completedCount: number;
  breachedCount: number;
  compliancePercent: number | null;
}

export function computePipelineSummary(
  instances: WorkflowInstance[],
  def: WorkflowDefinition | null
): WorkflowPipelineSummary {
  const scoped = def
    ? instances.filter((i) => i.workflowDefinitionId === def.id)
    : instances;
  const active = scoped.filter((i) => i.status === "active");
  const completedCount = scoped.filter((i) => i.status === "completed").length;
  const breachedCount = active.filter((i) => evaluateInstanceSla(i, def ?? undefined).isBreached).length;
  const compliancePercent =
    active.length > 0
      ? Math.max(0, Math.round(((active.length - breachedCount) / active.length) * 100))
      : null;

  return {
    totalInBlueprint: scoped.length,
    activeCount: active.length,
    completedCount,
    breachedCount,
    compliancePercent,
  };
}

export function filterWorkflowInstances(
  instances: WorkflowInstance[],
  def: WorkflowDefinition,
  statusFilter: WorkflowStatusFilter,
  searchQuery: string
): WorkflowInstance[] {
  const q = searchQuery.trim().toLowerCase();
  return instances.filter((inst) => {
    if (inst.workflowDefinitionId !== def.id) return false;

    if (statusFilter === "active" && inst.status !== "active") return false;
    if (statusFilter === "completed" && inst.status !== "completed") return false;
    if (statusFilter === "cancelled" && inst.status !== "cancelled") return false;
    if (statusFilter === "breached") {
      if (!evaluateInstanceSla(inst, def).isBreached) return false;
    }

    if (q) {
      const stageName =
        def.stages.find((s) => s.id === inst.currentStageId)?.name ?? "";
      const histText = inst.history
        .map((h) => `${h.transitionLabel} ${h.performedBy ?? ""} ${h.note ?? ""}`)
        .join(" ");
      const hay =
        `${inst.entityTitle} ${inst.entityId} ${inst.entityType} ${stageName} ${histText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export interface SwimlaneGroup {
  id: string;
  label: string;
  items: WorkflowInstance[];
}

export function groupInstancesForSwimlanes(
  instances: WorkflowInstance[],
  def: WorkflowDefinition,
  grouping: WorkflowGroupingMode
): SwimlaneGroup[] {
  if (grouping === "none") {
    return [{ id: "all", label: "Semua Item Alur", items: instances }];
  }

  if (grouping === "slaHealth") {
    const breached: WorkflowInstance[] = [];
    const onTrack: WorkflowInstance[] = [];
    for (const inst of instances) {
      if (evaluateInstanceSla(inst, def).isBreached) breached.push(inst);
      else onTrack.push(inst);
    }
    return [
      { id: "sla-breached", label: "Melewati Batas SLA", items: breached },
      { id: "sla-ok", label: "Sesuai SLA / Selesai", items: onTrack },
    ];
  }

  // Group by entityType
  const types = Array.from(
    new Set([
      ...def.applicableEntityTypes,
      ...instances.map((i) => i.entityType),
    ])
  );
  return types.map((t) => ({
    id: `type-${t}`,
    label: ENTITY_TYPE_LABEL[t] ?? t,
    items: instances.filter((i) => i.entityType === t),
  }));
}

export function formatShortTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Ephemeral in-memory simulation workflow instances across built-in blueprints.
 * NEVER written to localStorage / workspaceStorage.
 */
export function createWorkflowSimulationInstances(
  definitions: WorkflowDefinition[]
): WorkflowInstance[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  const reviewDef = definitions.find((d) => d.id === "wf-def-review") ?? definitions[0];
  const bugDef = definitions.find((d) => d.id === "wf-def-bug");

  const list: WorkflowInstance[] = [];

  if (reviewDef) {
    const s = getSortedStages(reviewDef);
    const s1 = s[0]?.id ?? reviewDef.initialStageId;
    const s2 = s[1]?.id ?? s1;
    const s3 = s[2]?.id ?? s2;
    const s4 = s[s.length - 1]?.id ?? s3;

    list.push(
      {
        id: "sim-wf-1",
        workflowDefinitionId: reviewDef.id,
        workflowName: reviewDef.name,
        entityType: "deliverable",
        entityId: "DLV-104",
        entityTitle: "Spesifikasi Arsitektur Keamanan Portal Klien",
        currentStageId: s2,
        startedAt: hoursAgo(42),
        status: "active",
        history: [
          {
            id: "sim-h-1",
            workflowInstanceId: "sim-wf-1",
            fromStageId: s1,
            toStageId: s2,
            transitionId: "tr-1",
            transitionLabel: "Submit to Peer Review",
            performedBy: "Nadia Kartika",
            performedAt: hoursAgo(30), // > 24h SLA -> triggers SLA breach indicator!
            note: "Lampiran diagram IAM & daftar pengujian kontrol akses lengkap.",
          },
        ],
      },
      {
        id: "sim-wf-2",
        workflowDefinitionId: reviewDef.id,
        workflowName: reviewDef.name,
        entityType: "document",
        entityId: "DOC-219",
        entityTitle: "Perjanjian Layanan SLA & Retensi Data 2026",
        currentStageId: s3,
        startedAt: hoursAgo(60),
        status: "active",
        history: [
          {
            id: "sim-h-2a",
            workflowInstanceId: "sim-wf-2",
            fromStageId: s1,
            toStageId: s2,
            transitionId: "tr-1",
            transitionLabel: "Submit to Peer Review",
            performedBy: "Aulia Rahma",
            performedAt: hoursAgo(36),
            note: "Draft klausul SLA disusun bersama tim operasional.",
          },
          {
            id: "sim-h-2b",
            workflowInstanceId: "sim-wf-2",
            fromStageId: s2,
            toStageId: s3,
            transitionId: "tr-2",
            transitionLabel: "Peer Sign-off",
            performedBy: "Raka Pratama",
            performedAt: hoursAgo(10),
            note: "Review teknis disetujui; lanjut verifikasi legal.",
          },
        ],
      },
      {
        id: "sim-wf-3",
        workflowDefinitionId: reviewDef.id,
        workflowName: reviewDef.name,
        entityType: "deliverable",
        entityId: "DLV-112",
        entityTitle: "Panduan Migrasi Basis Data Zero-Downtime",
        currentStageId: s1,
        startedAt: hoursAgo(6),
        status: "active",
        history: [],
      },
      {
        id: "sim-wf-4",
        workflowDefinitionId: reviewDef.id,
        workflowName: reviewDef.name,
        entityType: "document",
        entityId: "DOC-198",
        entityTitle: "Kebijakan Retensi Log & Audit Operasional",
        currentStageId: s4,
        startedAt: hoursAgo(96),
        completedAt: hoursAgo(18),
        status: "completed",
        history: [
          {
            id: "sim-h-4a",
            workflowInstanceId: "sim-wf-4",
            fromStageId: s1,
            toStageId: s2,
            transitionId: "tr-1",
            transitionLabel: "Submit to Peer Review",
            performedBy: "Bima Mahendra",
            performedAt: hoursAgo(72),
          },
          {
            id: "sim-h-4b",
            workflowInstanceId: "sim-wf-4",
            fromStageId: s2,
            toStageId: s3,
            transitionId: "tr-2",
            transitionLabel: "Peer Sign-off",
            performedBy: "Raka Pratama",
            performedAt: hoursAgo(40),
          },
          {
            id: "sim-h-4c",
            workflowInstanceId: "sim-wf-4",
            fromStageId: s3,
            toStageId: s4,
            transitionId: "tr-4",
            transitionLabel: "Final Legal Sign-off",
            performedBy: "Dewi Anggraini",
            performedAt: hoursAgo(18),
            note: "Disetujui untuk rilis resmi perusahaan.",
          },
        ],
      }
    );
  }

  if (bugDef) {
    const s = getSortedStages(bugDef);
    const s1 = s[0]?.id ?? bugDef.initialStageId;
    const s2 = s[1]?.id ?? s1;
    const s3 = s[2]?.id ?? s2;

    list.push(
      {
        id: "sim-wf-b1",
        workflowDefinitionId: bugDef.id,
        workflowName: bugDef.name,
        entityType: "task",
        entityId: "BUG-409",
        entityTitle: "Sinkronisasi timezone kalender saat lintas hari UTC+7",
        currentStageId: s2,
        startedAt: hoursAgo(18),
        status: "active",
        history: [
          {
            id: "sim-hb-1",
            workflowInstanceId: "sim-wf-b1",
            fromStageId: s1,
            toStageId: s2,
            transitionId: "tr-b1",
            transitionLabel: "Confirmed Bug",
            performedBy: "Fajar Nugroho",
            performedAt: hoursAgo(12),
            note: "Reproduksi berhasil pada zona waktu WIB.",
          },
        ],
      },
      {
        id: "sim-wf-b2",
        workflowDefinitionId: bugDef.id,
        workflowName: bugDef.name,
        entityType: "task",
        entityId: "BUG-412",
        entityTitle: "Validasi ekspor CSV gagal ketika judul berisi koma",
        currentStageId: s3,
        startedAt: hoursAgo(30),
        status: "active",
        history: [
          {
            id: "sim-hb-2a",
            workflowInstanceId: "sim-wf-b2",
            fromStageId: s1,
            toStageId: s2,
            transitionId: "tr-b1",
            transitionLabel: "Confirmed Bug",
            performedBy: "Fajar Nugroho",
            performedAt: hoursAgo(22),
          },
          {
            id: "sim-hb-2b",
            workflowInstanceId: "sim-wf-b2",
            fromStageId: s2,
            toStageId: s3,
            transitionId: "tr-b2",
            transitionLabel: "Ready for QA",
            performedBy: "Fajar Nugroho",
            performedAt: hoursAgo(5),
            note: "Patch escaping CSV sudah di-deploy ke staging.",
          },
        ],
      }
    );
  }

  return list;
}
