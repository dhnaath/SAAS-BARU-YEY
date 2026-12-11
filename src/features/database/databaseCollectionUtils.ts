import {
  AggregationType,
  DatabaseData,
  DatabaseField,
  DatabaseRecord,
  DatabaseTable,
  DatabaseView,
} from "./types";

export type DatabaseDataMode = "local" | "simulation";
export type DatabaseCollectionView = "table" | "list";

export interface DatabaseSortState {
  fieldId: string; // field id or "__updatedAt"
  direction: "asc" | "desc";
}

const OPTION_DOT_COLORS: Record<string, string> = {
  green: "bg-emerald-500",
  emerald: "bg-emerald-500",
  blue: "bg-sky-500",
  amber: "bg-amber-500",
  red: "bg-rose-500",
  rose: "bg-rose-500",
  purple: "bg-violet-500",
};

const OPTION_TEXT_COLORS: Record<string, string> = {
  green: "text-emerald-700 dark:text-emerald-400",
  emerald: "text-emerald-700 dark:text-emerald-400",
  blue: "text-sky-700 dark:text-sky-400",
  amber: "text-amber-700 dark:text-amber-400",
  red: "text-rose-700 dark:text-rose-400",
  rose: "text-rose-700 dark:text-rose-400",
  purple: "text-violet-700 dark:text-violet-400",
};

export function getOptionColorClasses(color?: string) {
  return {
    dot: (color && OPTION_DOT_COLORS[color]) || "bg-zinc-400",
    text: (color && OPTION_TEXT_COLORS[color]) || "text-foreground",
  };
}

export function computeRecordFieldValue(
  record: DatabaseRecord,
  field: DatabaseField,
  allData: DatabaseData
): unknown {
  if (field.type === "created_time") return record.createdAt;
  if (field.type === "last_edited_time") return record.updatedAt;

  if (
    field.type === "rollup" &&
    field.config?.relationFieldId &&
    field.config?.targetFieldId
  ) {
    const relVal = record.values[field.config.relationFieldId];
    const relIds = Array.isArray(relVal) ? relVal : relVal ? [relVal] : [];
    const targetRecords = allData.records.filter((r) => relIds.includes(r.id));
    const nums = targetRecords
      .map((r) => Number(r.values[field.config!.targetFieldId!]) || 0)
      .filter((n) => !Number.isNaN(n));
    const agg: AggregationType = field.config.aggregation || "count";
    if (agg === "count") return targetRecords.length;
    if (agg === "sum") return nums.reduce((a, b) => a + b, 0);
    if (agg === "avg")
      return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;
    if (agg === "min") return nums.length ? Math.min(...nums) : 0;
    if (agg === "max") return nums.length ? Math.max(...nums) : 0;
    return targetRecords.length;
  }

  return record.values[field.id];
}

export function getRecordDisplayTitle(
  record: DatabaseRecord,
  table: DatabaseTable | undefined
): string {
  if (!table) return record.id;
  const raw = record.values[table.primaryFieldId];
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "(Tanpa Judul)";
  }
  return String(raw);
}

export function resolveRelationLabels(
  value: unknown,
  relatedTableId: string | undefined,
  allData: DatabaseData
): string[] {
  if (!relatedTableId) return [];
  const ids = Array.isArray(value)
    ? value.map(String)
    : typeof value === "string" && value.trim()
      ? [value.trim()]
      : [];
  if (ids.length === 0) return [];
  const targetTable = allData.tables.find((t) => t.id === relatedTableId);
  return ids.map((id) => {
    const rec = allData.records.find((r) => r.id === id);
    return rec ? getRecordDisplayTitle(rec, targetTable) : id;
  });
}

export function formatCurrencyIDR(value: unknown, symbol = "Rp"): string {
  const num = Number(value);
  if (value === undefined || value === null || value === "" || Number.isNaN(num)) {
    return "—";
  }
  return `${symbol}${num.toLocaleString("id-ID")}`;
}

export function formatDateId(value: unknown): string {
  if (!value || typeof value !== "string") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeId(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFieldPlainText(
  record: DatabaseRecord,
  field: DatabaseField,
  allData: DatabaseData
): string {
  const raw = computeRecordFieldValue(record, field, allData);
  if (raw === undefined || raw === null || raw === "") return "—";

  switch (field.type) {
    case "currency":
      return formatCurrencyIDR(raw, field.config?.currencySymbol || "Rp");
    case "number": {
      const n = Number(raw);
      return Number.isNaN(n) ? String(raw) : n.toLocaleString("id-ID");
    }
    case "date":
      return formatDateId(raw);
    case "created_time":
    case "last_edited_time":
      return formatDateTimeId(String(raw));
    case "boolean":
      return raw ? "Ya" : "Tidak";
    case "select": {
      const opt = field.config?.options?.find((o) => o.id === raw || o.label === raw);
      return opt ? opt.label : String(raw);
    }
    case "multi_select": {
      const arr = Array.isArray(raw) ? raw : [raw];
      if (arr.length === 0) return "—";
      return arr
        .map((v) => {
          const opt = field.config?.options?.find((o) => o.id === v || o.label === v);
          return opt ? opt.label : String(v);
        })
        .join(", ");
    }
    case "relation": {
      const labels = resolveRelationLabels(raw, field.config?.relatedTableId, allData);
      return labels.length > 0 ? labels.join(", ") : "—";
    }
    default:
      return String(raw);
  }
}

export function computeTableStats(
  tableRecords: DatabaseRecord[],
  tableFields: DatabaseField[]
) {
  const totalRecords = tableRecords.length;
  const totalFields = tableFields.length;
  if (totalRecords === 0 || totalFields === 0) {
    return { totalRecords, totalFields, fillRate: 0 };
  }
  const totalCells = totalRecords * totalFields;
  let filled = 0;
  tableRecords.forEach((rec) => {
    tableFields.forEach((f) => {
      const v = rec.values[f.id];
      if (
        v !== undefined &&
        v !== null &&
        v !== "" &&
        (!Array.isArray(v) || v.length > 0)
      ) {
        filled++;
      }
    });
  });
  return {
    totalRecords,
    totalFields,
    fillRate: Math.round((filled / totalCells) * 100),
  };
}

export function filterAndSortRecords(
  records: DatabaseRecord[],
  fields: DatabaseField[],
  allData: DatabaseData,
  searchQuery: string,
  selectFilterFieldId: string | null,
  selectFilterValue: string,
  sort: DatabaseSortState
): DatabaseRecord[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = records.filter((rec) => {
    if (selectFilterFieldId && selectFilterValue !== "all") {
      const val = rec.values[selectFilterFieldId];
      if (selectFilterValue === "__empty") {
        if (val !== undefined && val !== null && val !== "") return false;
      } else if (val !== selectFilterValue) {
        return false;
      }
    }

    if (q) {
      const haystack = fields
        .map((f) => formatFieldPlainText(rec, f, allData))
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const sortField = fields.find((f) => f.id === sort.fieldId);
  const dir = sort.direction === "asc" ? 1 : -1;

  return [...filtered].sort((a, b) => {
    if (sort.fieldId === "__updatedAt" || !sortField) {
      return (
        (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * dir
      );
    }

    const aRaw = computeRecordFieldValue(a, sortField, allData);
    const bRaw = computeRecordFieldValue(b, sortField, allData);

    if (sortField.type === "number" || sortField.type === "currency") {
      const aNum = Number(aRaw ?? 0);
      const bNum = Number(bRaw ?? 0);
      return (aNum - bNum) * dir;
    }

    if (sortField.type === "date") {
      const aMs = aRaw ? new Date(String(aRaw)).getTime() : 0;
      const bMs = bRaw ? new Date(String(bRaw)).getTime() : 0;
      return (aMs - bMs) * dir;
    }

    const aStr = formatFieldPlainText(a, sortField, allData);
    const bStr = formatFieldPlainText(b, sortField, allData);
    return aStr.localeCompare(bStr, "id") * dir;
  });
}

/**
 * Ephemeral in-memory simulation database for RuangModul Studio visual review.
 * Strictly NEVER persisted to localStorage (compliant with AGENTS.md).
 */
export function createDatabaseSimulationBundle(): DatabaseData {
  const daysAgoIso = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };

  const tables: DatabaseTable[] = [
    {
      id: "tbl-vendor",
      name: "Vendor & Pemasok",
      description: "Pelacak vendor, kategori pengadaan, dan status kontrak aktif",
      primaryFieldId: "fld-v-name",
      icon: "Building2",
      color: "#3b82f6",
      createdAt: daysAgoIso(40),
    },
    {
      id: "tbl-contract",
      name: "Kontrak & Perjanjian",
      description: "Daftar kontrak kerjasama, nilai perjanjian, dan masa berlaku",
      primaryFieldId: "fld-c-no",
      icon: "FileCheck2",
      color: "#10b981",
      createdAt: daysAgoIso(40),
    },
    {
      id: "tbl-asset",
      name: "Inventaris Aset Operasional",
      description: "Registrasi perangkat kerja, penanggung jawab, dan status kelayakan",
      primaryFieldId: "fld-a-code",
      icon: "Package",
      color: "#8b5cf6",
      createdAt: daysAgoIso(25),
    },
  ];

  const fields: DatabaseField[] = [
    // Vendor Table
    { id: "fld-v-name", tableId: "tbl-vendor", name: "Nama Vendor", type: "text", isRequired: true, order: 1 },
    {
      id: "fld-v-cat",
      tableId: "tbl-vendor",
      name: "Kategori",
      type: "select",
      order: 2,
      config: {
        options: [
          { id: "opt-cloud", label: "Cloud & Hosting", color: "blue" },
          { id: "opt-hardware", label: "Perangkat Keras", color: "purple" },
          { id: "opt-consulting", label: "Konsultan Hukum & Finansial", color: "amber" },
        ],
      },
    },
    { id: "fld-v-email", tableId: "tbl-vendor", name: "Email Kontak", type: "email", order: 3 },
    {
      id: "fld-v-status",
      tableId: "tbl-vendor",
      name: "Status Kerjasama",
      type: "select",
      order: 4,
      config: {
        options: [
          { id: "opt-act", label: "Aktif", color: "green" },
          { id: "opt-rev", label: "Dalam Evaluasi", color: "amber" },
          { id: "opt-ter", label: "Terminasi", color: "red" },
        ],
      },
    },
    {
      id: "fld-v-contract",
      tableId: "tbl-vendor",
      name: "Kontrak Terkait",
      type: "relation",
      order: 5,
      config: { relatedTableId: "tbl-contract" },
    },
    {
      id: "fld-v-notes",
      tableId: "tbl-vendor",
      name: "Catatan Evaluasi",
      type: "long_text",
      order: 6,
    },

    // Contract Table
    { id: "fld-c-no", tableId: "tbl-contract", name: "Nomor Kontrak", type: "text", isRequired: true, order: 1 },
    { id: "fld-c-val", tableId: "tbl-contract", name: "Nilai Kontrak", type: "currency", order: 2, config: { currencySymbol: "Rp" } },
    { id: "fld-c-start", tableId: "tbl-contract", name: "Tanggal Mulai", type: "date", order: 3 },
    { id: "fld-c-end", tableId: "tbl-contract", name: "Tanggal Berakhir", type: "date", order: 4 },
    {
      id: "fld-c-status",
      tableId: "tbl-contract",
      name: "Status Kontrak",
      type: "select",
      order: 5,
      config: {
        options: [
          { id: "opt-c-act", label: "Berjalan", color: "green" },
          { id: "opt-c-exp", label: "Expired", color: "red" },
        ],
      },
    },
    { id: "fld-c-notes", tableId: "tbl-contract", name: "Ringkasan Klausul", type: "long_text", order: 6 },

    // Asset Table
    { id: "fld-a-code", tableId: "tbl-asset", name: "Kode & Nama Aset", type: "text", isRequired: true, order: 1 },
    {
      id: "fld-a-cond",
      tableId: "tbl-asset",
      name: "Kondisi",
      type: "select",
      order: 2,
      config: {
        options: [
          { id: "opt-a-ok", label: "Baik & Aktif", color: "green" },
          { id: "opt-a-maint", label: "Perlu Perawatan", color: "amber" },
          { id: "opt-a-ret", label: "Nonaktif", color: "red" },
        ],
      },
    },
    { id: "fld-a-pic", tableId: "tbl-asset", name: "Penanggung Jawab", type: "text", order: 3 },
    { id: "fld-a-val", tableId: "tbl-asset", name: "Nilai Perolehan", type: "currency", order: 4, config: { currencySymbol: "Rp" } },
    { id: "fld-a-date", tableId: "tbl-asset", name: "Tanggal Beli", type: "date", order: 5 },
  ];

  const records: DatabaseRecord[] = [
    // Contracts
    {
      id: "sim-ctr-1",
      tableId: "tbl-contract",
      values: {
        "fld-c-no": "CTR-2026-001 · Infrastruktur Cloud Primer",
        "fld-c-val": 185000000,
        "fld-c-start": "2026-01-01",
        "fld-c-end": "2026-12-31",
        "fld-c-status": "opt-c-act",
        "fld-c-notes": "Mencakup SLA uptime 99.95%, pencadangan harian otomatis, dan dukungan prioritas 24/7.",
      },
      createdAt: daysAgoIso(35),
      updatedAt: daysAgoIso(2),
    },
    {
      id: "sim-ctr-2",
      tableId: "tbl-contract",
      values: {
        "fld-c-no": "CTR-2026-002 · Retainer Konsultansi Hukum & Pajak",
        "fld-c-val": 96000000,
        "fld-c-start": "2026-02-01",
        "fld-c-end": "2027-01-31",
        "fld-c-status": "opt-c-act",
        "fld-c-notes": "Review kontrak komersial bulanan serta pendampingan kepatuhan pelaporan pajak korporasi.",
      },
      createdAt: daysAgoIso(30),
      updatedAt: daysAgoIso(4),
    },
    {
      id: "sim-ctr-3",
      tableId: "tbl-contract",
      values: {
        "fld-c-no": "CTR-2026-003 · Pengadaan Workstation Tim",
        "fld-c-val": 142500000,
        "fld-c-start": "2026-03-10",
        "fld-c-end": "2026-09-10",
        "fld-c-status": "opt-c-act",
        "fld-c-notes": "Pengiriman bertahap 15 unit laptop kerja beserta garansi penggantian unit dalam 48 jam.",
      },
      createdAt: daysAgoIso(21),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "sim-ctr-4",
      tableId: "tbl-contract",
      values: {
        "fld-c-no": "CTR-2025-019 · Sewa Rack Colocation Lama",
        "fld-c-val": 64000000,
        "fld-c-start": "2025-01-15",
        "fld-c-end": "2026-01-15",
        "fld-c-status": "opt-c-exp",
        "fld-c-notes": "Telah selesai masa berlaku setelah migrasi penuh ke infrastruktur cloud primer.",
      },
      createdAt: daysAgoIso(90),
      updatedAt: daysAgoIso(15),
    },

    // Vendors
    {
      id: "sim-vnd-1",
      tableId: "tbl-vendor",
      values: {
        "fld-v-name": "PT Awan Nusantara Cloud",
        "fld-v-cat": "opt-cloud",
        "fld-v-email": "enterprise@awannusantara.id",
        "fld-v-status": "opt-act",
        "fld-v-contract": ["sim-ctr-1"],
        "fld-v-notes": "Performa stabil sepanjang Q1. Respons tiket rata-rata di bawah 20 menit.",
      },
      createdAt: daysAgoIso(34),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "sim-vnd-2",
      tableId: "tbl-vendor",
      values: {
        "fld-v-name": "Firma Hukum & Pajak Sentosa",
        "fld-v-cat": "opt-consulting",
        "fld-v-email": "partner@sentosalegal.co.id",
        "fld-v-status": "opt-act",
        "fld-v-contract": ["sim-ctr-2"],
        "fld-v-notes": "Menangani review NDA vendor dan pemeriksaan kepatuhan pajak kuartalan.",
      },
      createdAt: daysAgoIso(29),
      updatedAt: daysAgoIso(3),
    },
    {
      id: "sim-vnd-3",
      tableId: "tbl-vendor",
      values: {
        "fld-v-name": "CV Karya Perangkat Mandiri",
        "fld-v-cat": "opt-hardware",
        "fld-v-email": "sales@karyaperangkat.id",
        "fld-v-status": "opt-act",
        "fld-v-contract": ["sim-ctr-3"],
        "fld-v-notes": "Pemasok utama perangkat kerja dan aksesoris jaringan kantor pusat.",
      },
      createdAt: daysAgoIso(20),
      updatedAt: daysAgoIso(2),
    },
    {
      id: "sim-vnd-4",
      tableId: "tbl-vendor",
      values: {
        "fld-v-name": "PT Integrasi Keamanan Siber",
        "fld-v-cat": "opt-consulting",
        "fld-v-email": "audit@integrasisiber.id",
        "fld-v-status": "opt-rev",
        "fld-v-contract": [],
        "fld-v-notes": "Sedang dalam evaluasi proposal uji penetrasi tahunan dan ruang lingkup audit akses.",
      },
      createdAt: daysAgoIso(8),
      updatedAt: daysAgoIso(0),
    },
    {
      id: "sim-vnd-5",
      tableId: "tbl-vendor",
      values: {
        "fld-v-name": "PT DataCenter Prima",
        "fld-v-cat": "opt-cloud",
        "fld-v-email": "billing@datacenterprima.co.id",
        "fld-v-status": "opt-ter",
        "fld-v-contract": ["sim-ctr-4"],
        "fld-v-notes": "Kerjasama diakhiri secara tertib pasca konsolidasi server fisik.",
      },
      createdAt: daysAgoIso(88),
      updatedAt: daysAgoIso(14),
    },

    // Assets
    {
      id: "sim-ast-1",
      tableId: "tbl-asset",
      values: {
        "fld-a-code": "AST-001 · MacBook Pro 14 M3 (Produk)",
        "fld-a-cond": "opt-a-ok",
        "fld-a-pic": "Dina Larasati",
        "fld-a-val": 28500000,
        "fld-a-date": "2026-01-18",
      },
      createdAt: daysAgoIso(22),
      updatedAt: daysAgoIso(3),
    },
    {
      id: "sim-ast-2",
      tableId: "tbl-asset",
      values: {
        "fld-a-code": "AST-002 · Server NAS Cadangan Kantor",
        "fld-a-cond": "opt-a-maint",
        "fld-a-pic": "Raka Pratama",
        "fld-a-val": 19200000,
        "fld-a-date": "2025-06-12",
      },
      createdAt: daysAgoIso(20),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "sim-ast-3",
      tableId: "tbl-asset",
      values: {
        "fld-a-code": "AST-003 · Perangkat Konferensi Ruang Utama",
        "fld-a-cond": "opt-a-ok",
        "fld-a-pic": "Budi Santoso",
        "fld-a-val": 14750000,
        "fld-a-date": "2025-11-04",
      },
      createdAt: daysAgoIso(18),
      updatedAt: daysAgoIso(5),
    },
  ];

  const views: DatabaseView[] = [
    {
      id: "sim-vw-1",
      tableId: "tbl-vendor",
      name: "Daftar Vendor",
      type: "grid",
      filters: [],
      sortRules: [],
      visibleFieldIds: ["fld-v-name", "fld-v-cat", "fld-v-email", "fld-v-status", "fld-v-contract"],
    },
    {
      id: "sim-vw-2",
      tableId: "tbl-contract",
      name: "Daftar Kontrak",
      type: "grid",
      filters: [],
      sortRules: [],
      visibleFieldIds: ["fld-c-no", "fld-c-val", "fld-c-start", "fld-c-end", "fld-c-status"],
    },
    {
      id: "sim-vw-3",
      tableId: "tbl-asset",
      name: "Daftar Aset",
      type: "grid",
      filters: [],
      sortRules: [],
      visibleFieldIds: ["fld-a-code", "fld-a-cond", "fld-a-pic", "fld-a-val", "fld-a-date"],
    },
  ];

  return {
    tables,
    fields,
    records,
    views,
    relations: [
      {
        id: "rel-vendor-contract",
        fieldId: "fld-v-contract",
        fromTableId: "tbl-vendor",
        toTableId: "tbl-contract",
        cardinality: "one_to_many",
      },
    ],
  };
}
