import {
  CreativeIdeaDraft,
  CreativeIdeaRecord,
  IdeaBriefTemplate,
  IdeaCalculationSummary,
  IdeaCategory,
  IdeaExperimentRow,
  IdeaStage,
  IdeaValidationErrors,
} from "./types";

export const IDEA_CATEGORIES: IdeaCategory[] = [
  "Produk & Layanan",
  "Desain & Brand",
  "Kampanye & Konten",
  "Strategi Bisnis",
  "R&D & Teknologi",
  "Operasional",
];

export const IDEA_STAGES: IdeaStage[] = [
  "Brainstorming",
  "Riset & Validasi",
  "Prototipe",
  "Siap Eksekusi",
  "Terwujud",
  "Arsip",
];

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyExperimentRow(): IdeaExperimentRow {
  return {
    id: createId("exp"),
    activity: "",
    hours: "",
    cost: "",
    done: false,
  };
}

export function createBlankDraft(): CreativeIdeaDraft {
  return {
    id: null,
    title: "",
    category: "Desain & Brand",
    stage: "Brainstorming",
    targetAudience: "",
    summary: "",
    tagsText: "",
    impactScore: "",
    noveltyScore: "",
    feasibilityScore: "",
    baseHours: "",
    baseBudget: "",
    validationDays: "",
    notes: "",
    experiments: [createEmptyExperimentRow()],
  };
}

export function recordToDraft(record: CreativeIdeaRecord): CreativeIdeaDraft {
  return {
    id: record.id,
    title: record.title,
    category: record.category,
    stage: record.stage,
    targetAudience: record.targetAudience,
    summary: record.summary,
    tagsText: record.tags.join(", "),
    impactScore: String(record.impactScore),
    noveltyScore: String(record.noveltyScore),
    feasibilityScore: String(record.feasibilityScore),
    baseHours: String(record.baseHours),
    baseBudget: String(record.baseBudget),
    validationDays: String(record.validationDays),
    notes: record.notes,
    experiments:
      record.experiments.length > 0
        ? record.experiments.map((row) => ({
            id: row.id,
            activity: row.activity,
            hours: String(row.hours),
            cost: String(row.cost),
            done: row.done,
          }))
        : [createEmptyExperimentRow()],
  };
}

export function parseOptionalNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, ".");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseTags(tagsText: string): string[] {
  return Array.from(
    new Set(
      tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );
}

export function validateIdeaDraft(draft: CreativeIdeaDraft): IdeaValidationErrors {
  const errors: IdeaValidationErrors = {};

  if (draft.title.trim().length < 4) {
    errors.title = "Judul ide minimal 4 karakter agar mudah diidentifikasi.";
  }

  if (draft.summary.trim().length < 12) {
    errors.summary = "Ringkasan konsep minimal 12 karakter untuk menjelaskan masalah dan nilai ide.";
  }

  const validateScore = (
    raw: string,
    label: string
  ): string | undefined => {
    const val = parseOptionalNumber(raw);
    if (val === null) return `${label} wajib diisi (1 sampai 10 poin).`;
    if (val < 1 || val > 10) return `${label} harus berada di antara 1 sampai 10 poin.`;
    return undefined;
  };

  const impactErr = validateScore(draft.impactScore, "Dampak potensial");
  if (impactErr) errors.impactScore = impactErr;

  const noveltyErr = validateScore(draft.noveltyScore, "Tingkat kebaruan");
  if (noveltyErr) errors.noveltyScore = noveltyErr;

  const feasibilityErr = validateScore(draft.feasibilityScore, "Kelayakan eksekusi");
  if (feasibilityErr) errors.feasibilityScore = feasibilityErr;

  const baseHours = parseOptionalNumber(draft.baseHours);
  if (draft.baseHours.trim() !== "" && (baseHours === null || baseHours < 0)) {
    errors.baseHours = "Durasi dasar harus angka 0 atau lebih (jam).";
  }

  const baseBudget = parseOptionalNumber(draft.baseBudget);
  if (draft.baseBudget.trim() !== "" && (baseBudget === null || baseBudget < 0)) {
    errors.baseBudget = "Anggaran awal harus angka 0 atau lebih (Rp).";
  }

  const validationDays = parseOptionalNumber(draft.validationDays);
  if (draft.validationDays.trim() !== "" && (validationDays === null || validationDays < 0)) {
    errors.validationDays = "Target waktu validasi harus angka 0 atau lebih (hari).";
  }

  const expErrors: Record<string, { activity?: string; hours?: string; cost?: string }> = {};
  for (const row of draft.experiments) {
    const hasAnyValue =
      row.activity.trim() !== "" || row.hours.trim() !== "" || row.cost.trim() !== "";
    if (!hasAnyValue) continue;

    const rowErr: { activity?: string; hours?: string; cost?: string } = {};
    if (row.activity.trim().length < 3) {
      rowErr.activity = "Nama aktivitas eksperimen minimal 3 karakter.";
    }
    const hrs = parseOptionalNumber(row.hours);
    if (row.hours.trim() !== "" && (hrs === null || hrs < 0)) {
      rowErr.hours = "Jam harus ≥ 0.";
    }
    const cst = parseOptionalNumber(row.cost);
    if (row.cost.trim() !== "" && (cst === null || cst < 0)) {
      rowErr.cost = "Biaya harus ≥ 0.";
    }
    if (Object.keys(rowErr).length > 0) {
      expErrors[row.id] = rowErr;
    }
  }
  if (Object.keys(expErrors).length > 0) {
    errors.experiments = expErrors;
  }

  return errors;
}

export function hasValidationErrors(errors: IdeaValidationErrors): boolean {
  return Boolean(
    errors.title ||
      errors.summary ||
      errors.impactScore ||
      errors.noveltyScore ||
      errors.feasibilityScore ||
      errors.baseHours ||
      errors.baseBudget ||
      errors.validationDays ||
      (errors.experiments && Object.keys(errors.experiments).length > 0)
  );
}

export function calculateIdeaMetrics(draft: CreativeIdeaDraft): IdeaCalculationSummary {
  const impact = parseOptionalNumber(draft.impactScore);
  const novelty = parseOptionalNumber(draft.noveltyScore);
  const feasibility = parseOptionalNumber(draft.feasibilityScore);

  const validImpact = impact !== null && impact >= 1 && impact <= 10;
  const validNovelty = novelty !== null && novelty >= 1 && novelty <= 10;
  const validFeasibility = feasibility !== null && feasibility >= 1 && feasibility <= 10;
  const hasAllScores = validImpact && validNovelty && validFeasibility;

  const priorityIndex = hasAllScores
    ? Number((((impact as number) * (novelty as number) * (feasibility as number)) / 10).toFixed(1))
    : null;

  let recommendation: IdeaCalculationSummary["recommendation"] = "Lengkapi skor evaluasi";
  if (priorityIndex !== null) {
    if (priorityIndex >= 60) recommendation = "Prioritas Utama";
    else if (priorityIndex >= 35) recommendation = "Layak Eksperimen";
    else recommendation = "Perlu Penajaman";
  }

  const baseHoursRaw = parseOptionalNumber(draft.baseHours);
  const baseHours = baseHoursRaw !== null && baseHoursRaw >= 0 ? baseHoursRaw : 0;

  const baseBudgetRaw = parseOptionalNumber(draft.baseBudget);
  const baseBudget = baseBudgetRaw !== null && baseBudgetRaw >= 0 ? baseBudgetRaw : 0;

  const activeRows = draft.experiments.filter(
    (r) => r.activity.trim() !== "" || r.hours.trim() !== "" || r.cost.trim() !== ""
  );

  let experimentHours = 0;
  let experimentCost = 0;
  let completedExperiments = 0;

  for (const row of activeRows) {
    const h = parseOptionalNumber(row.hours);
    const c = parseOptionalNumber(row.cost);
    if (h !== null && h > 0) experimentHours += h;
    if (c !== null && c > 0) experimentCost += c;
    if (row.done) completedExperiments += 1;
  }

  const totalHours = Number((baseHours + experimentHours).toFixed(1));
  const totalBudget = Math.round(baseBudget + experimentCost);
  const valuePerHour =
    priorityIndex !== null && totalHours > 0
      ? Number((priorityIndex / totalHours).toFixed(2))
      : null;

  const experimentCount = activeRows.length;
  const validationReadinessPct =
    experimentCount > 0 ? Math.round((completedExperiments / experimentCount) * 100) : 0;

  let requiredFieldsFilled = 0;
  if (draft.title.trim().length >= 4) requiredFieldsFilled += 1;
  if (draft.summary.trim().length >= 12) requiredFieldsFilled += 1;
  if (validImpact) requiredFieldsFilled += 1;
  if (validNovelty) requiredFieldsFilled += 1;
  if (validFeasibility) requiredFieldsFilled += 1;

  return {
    hasAllScores,
    priorityIndex,
    recommendation,
    baseHours,
    experimentHours: Number(experimentHours.toFixed(1)),
    totalHours,
    baseBudget: Math.round(baseBudget),
    experimentCost: Math.round(experimentCost),
    totalBudget,
    valuePerHour,
    experimentCount,
    completedExperiments,
    validationReadinessPct,
    requiredFieldsFilled,
    requiredFieldsTotal: 5,
  };
}

export function buildRecordFromDraft(
  draft: CreativeIdeaDraft,
  existing?: CreativeIdeaRecord
): CreativeIdeaRecord {
  const now = new Date().toISOString();
  const cleanExperiments = draft.experiments
    .filter((r) => r.activity.trim() !== "")
    .map((r) => ({
      id: r.id,
      activity: r.activity.trim(),
      hours: Math.max(0, parseOptionalNumber(r.hours) ?? 0),
      cost: Math.max(0, Math.round(parseOptionalNumber(r.cost) ?? 0)),
      done: r.done,
    }));

  return {
    id: existing?.id ?? createId("idea"),
    title: draft.title.trim(),
    category: draft.category,
    stage: draft.stage,
    targetAudience: draft.targetAudience.trim(),
    summary: draft.summary.trim(),
    tags: parseTags(draft.tagsText),
    impactScore: Math.min(10, Math.max(1, parseOptionalNumber(draft.impactScore) ?? 5)),
    noveltyScore: Math.min(10, Math.max(1, parseOptionalNumber(draft.noveltyScore) ?? 5)),
    feasibilityScore: Math.min(10, Math.max(1, parseOptionalNumber(draft.feasibilityScore) ?? 5)),
    baseHours: Math.max(0, parseOptionalNumber(draft.baseHours) ?? 0),
    baseBudget: Math.max(0, Math.round(parseOptionalNumber(draft.baseBudget) ?? 0)),
    validationDays: Math.max(0, Math.round(parseOptionalNumber(draft.validationDays) ?? 0)),
    notes: draft.notes.trim(),
    experiments: cleanExperiments,
    votes: existing?.votes ?? 0,
    isStarred: existing?.isStarred ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatIdeaPlainTextSummary(
  draft: CreativeIdeaDraft,
  calc: IdeaCalculationSummary
): string {
  const lines = [
    `BRIEF IDE KREATIF — ${draft.title.trim() || "(Tanpa Judul)"}`,
    `Kategori: ${draft.category} | Tahap: ${draft.stage}`,
    draft.targetAudience.trim() ? `Target Audiens: ${draft.targetAudience.trim()}` : null,
    "",
    "RINGKASAN KONSEP:",
    draft.summary.trim() || "-",
    "",
    "KALKULASI PRIORITAS & SUMBER DAYA:",
    `- Indeks Prioritas: ${calc.priorityIndex !== null ? `${calc.priorityIndex} / 100 (${calc.recommendation})` : "Belum lengkap"}`,
    `- Skor (Dampak / Kebaruan / Kelayakan): ${draft.impactScore || "-"} / ${draft.noveltyScore || "-"} / ${draft.feasibilityScore || "-"}`,
    `- Total Estimasi Durasi: ${calc.totalHours} jam (Dasar ${calc.baseHours} jam + Eksperimen ${calc.experimentHours} jam)`,
    `- Total Estimasi Biaya: ${formatIDR(calc.totalBudget)} (Awal ${formatIDR(calc.baseBudget)} + Eksperimen ${formatIDR(calc.experimentCost)})`,
    `- Target Validasi: ${draft.validationDays || "-"} hari`,
    "",
    "RINCIAN EKSPERIMEN VALIDASI:",
    ...(draft.experiments.filter((r) => r.activity.trim()).length > 0
      ? draft.experiments
          .filter((r) => r.activity.trim())
          .map(
            (r, idx) =>
              `${idx + 1}. [${r.done ? "x" : " "}] ${r.activity.trim()} (${r.hours || 0} jam · ${formatIDR(parseOptionalNumber(r.cost) ?? 0)})`
          )
      : ["- Belum ada eksperimen."]),
  ].filter((line): line is string => line !== null);

  return lines.join("\n");
}

// Public template catalog (AGENTS.md §3 — explicit user-chosen blueprints, never auto-injected)
export const IDEA_BRIEF_TEMPLATES: IdeaBriefTemplate[] = [
  {
    id: "tpl-visual-campaign",
    name: "Konsep Kampanye Visual Multi-Kanal",
    category: "Kampanye & Konten",
    description: "Struktur brief kampanye peluncuran dengan eksperimen teaser, landing page, dan uji CTR.",
    draft: {
      title: "",
      category: "Kampanye & Konten",
      stage: "Brainstorming",
      targetAudience: "Pengguna kreatif & studio independen",
      summary: "",
      tagsText: "kampanye, peluncuran, visual",
      impactScore: "8",
      noveltyScore: "7",
      feasibilityScore: "8",
      baseHours: "16",
      baseBudget: "2500000",
      validationDays: "14",
      notes: "Fokuskan satu pesan utama yang mudah diuji dalam 2 minggu pertama.",
      experiments: [
        { id: "tpl-exp-1", activity: "Buat 2 variasi key visual & uji respons audiens", hours: "6", cost: "500000", done: false },
        { id: "tpl-exp-2", activity: "Publikasikan halaman pratinjau & ukur konversi klik", hours: "4", cost: "350000", done: false },
      ],
    },
  },
  {
    id: "tpl-product-feature",
    name: "Eksperimen Fitur Produk Interaktif",
    category: "Produk & Layanan",
    description: "Template validasi fitur baru lengkap dengan prototipe klik dan wawancara pengguna.",
    draft: {
      title: "",
      category: "Produk & Layanan",
      stage: "Riset & Validasi",
      targetAudience: "Pengguna aktif harian",
      summary: "",
      tagsText: "produk, prototipe, ux",
      impactScore: "9",
      noveltyScore: "7",
      feasibilityScore: "7",
      baseHours: "24",
      baseBudget: "4000000",
      validationDays: "21",
      notes: "Pastikan kriteria keberhasilan terukur sebelum masuk pengembangan penuh.",
      experiments: [
        { id: "tpl-exp-3", activity: "Susun wireframe interaktif alur utama", hours: "8", cost: "0", done: false },
        { id: "tpl-exp-4", activity: "Sesi uji kegunaan dengan 5 responden target", hours: "6", cost: "750000", done: false },
      ],
    },
  },
  {
    id: "tpl-brand-system",
    name: "Eksplorasi Arah Identitas Brand",
    category: "Desain & Brand",
    description: "Kerangka penyusunan arah tipografi, palet, dan aplikasi media cetak/digital.",
    draft: {
      title: "",
      category: "Desain & Brand",
      stage: "Prototipe",
      targetAudience: "Tim brand & mitra eksternal",
      summary: "",
      tagsText: "branding, identitas, panduan",
      impactScore: "8",
      noveltyScore: "8",
      feasibilityScore: "9",
      baseHours: "20",
      baseBudget: "3000000",
      validationDays: "10",
      notes: "Uji keterbacaan sistem identitas pada mode terang, gelap, dan ukuran kecil.",
      experiments: [
        { id: "tpl-exp-5", activity: "Uji kontras tipografi & warna di 3 ukuran layar", hours: "5", cost: "0", done: false },
        { id: "tpl-exp-6", activity: "Cetak mockup kartu nama & kemasan sampel", hours: "4", cost: "600000", done: false },
      ],
    },
  },
];

// Ephemeral in-memory simulation bundle (NEVER persisted to localStorage)
export function createCreativeIdeasSimulationBundle(): {
  ideas: CreativeIdeaRecord[];
  activeDraft: CreativeIdeaDraft;
} {
  const ideas: CreativeIdeaRecord[] = [
    {
      id: "sim-idea-1",
      title: "Sistem Panduan Desain Modular Berbasis Token",
      category: "Desain & Brand",
      stage: "Prototipe",
      targetAudience: "Tim produk & desainer lintas divisi",
      summary:
        "Menyatukan palet warna, skala tipografi, dan komponen kartu dalam satu dokumentasi interaktif sehingga waktu handoff desain ke rekayasa turun signifikan.",
      tags: ["design-system", "token", "kolaborasi"],
      impactScore: 9,
      noveltyScore: 8,
      feasibilityScore: 9,
      baseHours: 18,
      baseBudget: 2000000,
      validationDays: 14,
      notes: "Prioritaskan komponen formulir, tabel data, dan status kosong terlebih dahulu.",
      experiments: [
        { id: "sim-exp-1", activity: "Audit konsistensi warna & tipografi di 4 halaman inti", hours: "4" as unknown as number, cost: 0, done: true },
        { id: "sim-exp-2", activity: "Bangun prototipe 6 komponen dasar mode terang/gelap", hours: "8" as unknown as number, cost: 500000, done: true },
        { id: "sim-exp-3", activity: "Uji waktu implementasi ulang bersama 2 engineer", hours: "3" as unknown as number, cost: 0, done: false },
      ].map((r) => ({ ...r, hours: Number(r.hours) })),
      votes: 14,
      isStarred: true,
      createdAt: "2026-11-18T08:00:00.000Z",
      updatedAt: "2026-12-01T10:30:00.000Z",
    },
    {
      id: "sim-idea-2",
      title: "Seri Video Mikro Studi Kasus 60 Detik",
      category: "Kampanye & Konten",
      stage: "Riset & Validasi",
      targetAudience: "Pendiri usaha kecil & kreator digital",
      summary:
        "Format video vertikal ringkas yang membedah satu masalah desain sebelum-sesudah dalam 60 detik untuk menaikkan jangkauan organik tanpa produksi studio berat.",
      tags: ["video-pendek", "edukasi", "organik"],
      impactScore: 8,
      noveltyScore: 7,
      feasibilityScore: 9,
      baseHours: 10,
      baseBudget: 1200000,
      validationDays: 10,
      notes: "Gunakan skrip 3 babak: masalah nyata, perubahan visual, dan hasil terukur.",
      experiments: [
        { id: "sim-exp-4", activity: "Tulis 3 naskah episode pilot & storyboard cepat", hours: 4, cost: 0, done: true },
        { id: "sim-exp-5", activity: "Rekam & publikasikan uji A/B dua gaya pembuka", hours: 5, cost: 450000, done: false },
      ],
      votes: 9,
      isStarred: false,
      createdAt: "2026-11-22T09:15:00.000Z",
      updatedAt: "2026-11-29T16:00:00.000Z",
    },
    {
      id: "sim-idea-3",
      title: "Generator Paket Moodboard Klien Otomatis",
      category: "Produk & Layanan",
      stage: "Brainstorming",
      targetAudience: "Studio kreatif & konsultan brand",
      summary:
        "Formulir singkat bagi klien baru untuk memilih referensi gaya visual, lalu menghasilkan lembar arah kreatif terstruktur yang siap ditinjau pada rapat perdana.",
      tags: ["moodboard", "onboarding", "klien"],
      impactScore: 8,
      noveltyScore: 9,
      feasibilityScore: 6,
      baseHours: 22,
      baseBudget: 3500000,
      validationDays: 21,
      notes: "Perlu validasi apakah klien lebih nyaman memilih 3 tema preset atau mengunggah contoh sendiri.",
      experiments: [
        { id: "sim-exp-6", activity: "Wawancara 4 studio kreatif terkait alur brief awal", hours: 5, cost: 300000, done: false },
        { id: "sim-exp-7", activity: "Buat contoh lembar pratinjau PDF dari input formulir", hours: 6, cost: 0, done: false },
      ],
      votes: 6,
      isStarred: true,
      createdAt: "2026-11-26T14:20:00.000Z",
      updatedAt: "2026-12-02T11:45:00.000Z",
    },
  ];

  return {
    ideas,
    activeDraft: recordToDraft(ideas[0]),
  };
}
