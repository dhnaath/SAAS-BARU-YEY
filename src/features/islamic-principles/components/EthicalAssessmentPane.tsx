import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AlignmentStatus,
  AssessmentDimensionScore,
  AssessmentTemplate,
  EthicalAssessmentRecord,
  PrinciplesDataMode,
} from "../types";
import {
  ALIGNMENT_STATUSES,
  ALIGNMENT_TEXT_TONE,
  ASSESSMENT_CATEGORIES,
  ASSESSMENT_TEMPLATES,
  DEFAULT_ASSESSMENT_DIMENSIONS,
  DISPOSITION_TEXT_TONE,
  buildAssessmentMarkdown,
  createInitialDimensions,
  createRecordId,
  deriveSuggestedDisposition,
  formatShortIdDate,
} from "../principlesData";

interface EthicalAssessmentPaneProps {
  assessments: EthicalAssessmentRecord[];
  dataMode: PrinciplesDataMode;
  onSaveAssessment: (record: EthicalAssessmentRecord) => void;
  onDeleteAssessment: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const EthicalAssessmentPane: React.FC<EthicalAssessmentPaneProps> = ({
  assessments,
  dataMode,
  onSaveAssessment,
  onDeleteAssessment,
  onSwitchToSimulation,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<EthicalAssessmentRecord["category"]>("Produk & Layanan");
  const [owner, setOwner] = useState("");
  const [reviewDate, setReviewDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [decisionContext, setDecisionContext] = useState("");
  const [stakeholders, setStakeholders] = useState<string[]>([""]);
  const [dimensions, setDimensions] = useState<AssessmentDimensionScore[]>(() =>
    createInitialDimensions()
  );
  const [mitigationActions, setMitigationActions] = useState<string[]>([""]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const dimensionCounts = useMemo(() => {
    let selaras = 0;
    let penyesuaian = 0;
    let konsultasi = 0;
    for (const d of dimensions) {
      if (d.status === "Selaras") selaras += 1;
      else if (d.status === "Perlu Penyesuaian") penyesuaian += 1;
      else konsultasi += 1;
    }
    return { selaras, penyesuaian, konsultasi };
  }, [dimensions]);

  const suggestedDisposition = useMemo(
    () => deriveSuggestedDisposition(dimensions),
    [dimensions]
  );

  const previewRecord: EthicalAssessmentRecord = useMemo(
    () => ({
      id: editingId ?? "draft",
      title: title.trim() || "Judul Keputusan Belum Diisi",
      decisionContext: decisionContext.trim(),
      category,
      owner: owner.trim(),
      reviewDate,
      stakeholders: stakeholders.map((s) => s.trim()).filter(Boolean),
      dimensions,
      mitigationActions: mitigationActions.map((m) => m.trim()).filter(Boolean),
      overallDisposition: suggestedDisposition,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [
      editingId,
      title,
      decisionContext,
      category,
      owner,
      reviewDate,
      stakeholders,
      dimensions,
      mitigationActions,
      suggestedDisposition,
    ]
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Produk & Layanan");
    setOwner("");
    setReviewDate(new Date().toISOString().slice(0, 10));
    setDecisionContext("");
    setStakeholders([""]);
    setDimensions(createInitialDimensions());
    setMitigationActions([""]);
    setErrorMsg(null);
  };

  const applyTemplate = (tpl: AssessmentTemplate) => {
    setEditingId(null);
    setTitle(tpl.name);
    setCategory(tpl.category);
    setDecisionContext(tpl.decisionContext);
    setStakeholders(tpl.stakeholders.length > 0 ? [...tpl.stakeholders] : [""]);
    setMitigationActions(
      tpl.mitigationActions.length > 0 ? [...tpl.mitigationActions] : [""]
    );
    setDimensions(createInitialDimensions());
    setErrorMsg(null);
  };

  const loadExisting = (rec: EthicalAssessmentRecord) => {
    setEditingId(rec.id);
    setTitle(rec.title);
    setCategory(rec.category);
    setOwner(rec.owner);
    setReviewDate(rec.reviewDate);
    setDecisionContext(rec.decisionContext);
    setStakeholders(rec.stakeholders.length > 0 ? [...rec.stakeholders] : [""]);
    setDimensions(rec.dimensions.map((d) => ({ ...d })));
    setMitigationActions(
      rec.mitigationActions.length > 0 ? [...rec.mitigationActions] : [""]
    );
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateDimension = (
    dimensionId: string,
    patch: Partial<AssessmentDimensionScore>
  ) => {
    setDimensions((prev) =>
      prev.map((d) => (d.dimensionId === dimensionId ? { ...d, ...patch } : d))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Judul keputusan atau kebijakan wajib diisi.");
      return;
    }
    if (!decisionContext.trim()) {
      setErrorMsg("Ringkasan konteks keputusan wajib diisi agar asesmen bermakna.");
      return;
    }

    const now = new Date().toISOString();
    const existing = editingId
      ? assessments.find((a) => a.id === editingId)
      : undefined;

    const record: EthicalAssessmentRecord = {
      id: editingId ?? createRecordId("asm"),
      title: title.trim(),
      decisionContext: decisionContext.trim(),
      category,
      owner: owner.trim(),
      reviewDate,
      stakeholders: stakeholders.map((s) => s.trim()).filter(Boolean),
      dimensions: dimensions.map((d) => ({ ...d, notes: d.notes.trim() })),
      mitigationActions: mitigationActions.map((m) => m.trim()).filter(Boolean),
      overallDisposition: suggestedDisposition,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    onSaveAssessment(record);
    setEditingId(record.id);
    setErrorMsg(null);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(buildAssessmentMarkdown(previewRecord));
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      setCopiedNotice(false);
    }
  };

  const handleDownloadPreview = (rec: EthicalAssessmentRecord) => {
    const md = buildAssessmentMarkdown(rec);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asesmen-etis-${rec.reviewDate || "draft"}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* T07 Structured Form (Left) + Live Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-neutral-100 dark:border-neutral-900">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {editingId
                  ? "Menyunting Asesmen Keputusan Etis"
                  : "Formulir Asesmen Keputusan Etis"}
              </h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Evaluasi rencana produk, harga, atau akad terhadap enam dimensi etika bisnis & Maqasid al-Sharia.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Formulir Kosong</span>
            </button>
          </div>

          {/* Template Starters */}
          <div>
            <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2">
              Mulai dari Template Skenario (Opsional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ASSESSMENT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-left p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                    {tpl.name}
                  </div>
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2">
                    {tpl.summary}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Primary Decision Fields */}
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Judul Keputusan / Kebijakan <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Skema Langganan Tahunan & Kebijakan Pengembalian Dana"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as EthicalAssessmentRecord["category"]
                    )
                  }
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                >
                  {ASSESSMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Peninjau / Unit
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="Contoh: Tim Produk"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Tanggal Tinjauan
                </label>
                <input
                  type="date"
                  value={reviewDate}
                  onChange={(e) => setReviewDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Konteks Keputusan <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                value={decisionContext}
                onChange={(e) => setDecisionContext(e.target.value)}
                placeholder="Jelaskan mekanisme transaksi, tujuan bisnis, dan siapa pihak yang terdampak..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
              />
            </div>
          </div>

          {/* Repeating Rows: Stakeholders */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Pemangku Kepentingan Terdampak
              </label>
              <button
                type="button"
                onClick={() => setStakeholders((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Pihak</span>
              </button>
            </div>
            <div className="space-y-2">
              {stakeholders.map((st, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={st}
                    onChange={(e) =>
                      setStakeholders((prev) =>
                        prev.map((item, i) =>
                          i === idx ? e.target.value : item
                        )
                      )
                    }
                    placeholder="Contoh: Pelanggan akhir, Pemasok lokal, Karyawan"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                  {stakeholders.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setStakeholders((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Hapus baris pihak"
                      className="p-1.5 text-neutral-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 6 Qualitative Ethics & Maqasid Dimensions */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 space-y-3">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Evaluasi 6 Dimensi Etika & Maqasid
            </h3>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {dimensions.map((dim, idx) => {
                const meta = DEFAULT_ASSESSMENT_DIMENSIONS.find(
                  (d) => d.dimensionId === dim.dimensionId
                );
                return (
                  <div key={dim.dimensionId} className="py-3.5 first:pt-1 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                          <span className="font-mono text-neutral-400 mr-1.5 tabular-nums">
                            0{idx + 1}.
                          </span>
                          {dim.label}
                        </div>
                        {meta?.prompt && (
                          <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                            {meta.prompt}
                          </p>
                        )}
                      </div>
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 shrink-0 self-start sm:self-auto">
                        {ALIGNMENT_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              updateDimension(dim.dimensionId, {
                                status: st as AlignmentStatus,
                              })
                            }
                            className={cn(
                              "px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                              dim.status === st
                                ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                            )}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={dim.notes}
                      onChange={(e) =>
                        updateDimension(dim.dimensionId, {
                          notes: e.target.value,
                        })
                      }
                      placeholder="Catatan bukti atau alasan penilaian (opsional)..."
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Repeating Rows: Mitigation Actions */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Langkah Penyesuaian & Mitigasi
              </label>
              <button
                type="button"
                onClick={() => setMitigationActions((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Langkah</span>
              </button>
            </div>
            <div className="space-y-2">
              {mitigationActions.map((act, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={act}
                    onChange={(e) =>
                      setMitigationActions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? e.target.value : item
                        )
                      )
                    }
                    placeholder="Contoh: Tambah penjelasan syarat pembatalan di halaman checkout"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  />
                  {mitigationActions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setMitigationActions((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Hapus langkah mitigasi"
                      className="p-1.5 text-neutral-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Submit Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {savedNotice
                ? "Asesmen tersimpan."
                : "Pratinjau di samping diperbarui langsung saat Anda mengisi formulir."}
            </p>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingId ? "Perbarui Asesmen" : "Simpan Asesmen"}
            </button>
          </div>
        </form>

        {/* Live Structured Preview (T07 Right Pane) */}
        <aside className="xl:sticky xl:top-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Pratinjau Lembar Refleksi · {previewRecord.category}
            </div>
            <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {previewRecord.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>{previewRecord.owner || "Peninjau belum diisi"}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatShortIdDate(previewRecord.reviewDate)}
              </span>
            </div>
          </div>

          <div className="px-5 py-4 space-y-4 text-xs">
            {/* Suggested Disposition */}
            <div className="pb-4 border-b border-neutral-100 dark:border-neutral-900">
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Rekomendasi Reflektif Otomatis
              </div>
              <div
                className={cn(
                  "mt-1 text-sm font-semibold",
                  DISPOSITION_TEXT_TONE[suggestedDisposition]
                )}
              >
                {suggestedDisposition}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                <span>{dimensionCounts.selaras} Selaras</span>
                <span aria-hidden="true">·</span>
                <span>{dimensionCounts.penyesuaian} Penyesuaian</span>
                <span aria-hidden="true">·</span>
                <span>{dimensionCounts.konsultasi} Konsultasi Ahli</span>
              </div>
            </div>

            {previewRecord.decisionContext && (
              <div>
                <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Konteks Keputusan
                </div>
                <p className="mt-1 text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {previewRecord.decisionContext}
                </p>
              </div>
            )}

            <div>
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Ringkasan Dimensi
              </div>
              <ul className="space-y-1.5">
                {dimensions.map((d) => (
                  <li
                    key={d.dimensionId}
                    className="flex items-start justify-between gap-2 text-[11px]"
                  >
                    <span className="text-neutral-700 dark:text-neutral-300">
                      {d.label}
                    </span>
                    <span
                      className={cn(
                        "font-medium whitespace-nowrap shrink-0",
                        ALIGNMENT_TEXT_TONE[d.status]
                      )}
                    >
                      {d.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {previewRecord.mitigationActions.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-900">
                <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Langkah Mitigasi ({previewRecord.mitigationActions.length})
                </div>
                <ul className="mt-1.5 space-y-1 text-neutral-700 dark:text-neutral-300 list-disc pl-4">
                  {previewRecord.mitigationActions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="pt-3 border-t border-neutral-100 dark:border-neutral-900 text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Alat refleksi edukatif ini tidak mengeluarkan penetapan hukum/fatwa syariah otomatis. Untuk akad atau produk keuangan kompleks, rujuk Dewan Pengawas Syariah (DPS) atau ahli fikih muamalah.
            </p>
          </div>

          <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Brief</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPreview(previewRecord)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh .md</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Saved Assessments History */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            Riwayat Asesmen Tersimpan ({assessments.length})
          </h3>
        </div>

        {assessments.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
              Belum ada riwayat asesmen keputusan etis tersimpan
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Isi formulir di atas lalu klik Simpan Asesmen, atau beralih ke Pratinjau Simulasi untuk melihat contoh lembar asesmen terisi.
            </p>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {assessments.map((rec) => (
              <li
                key={rec.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    {rec.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>{rec.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatShortIdDate(rec.reviewDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={cn(
                        "font-medium",
                        DISPOSITION_TEXT_TONE[rec.overallDisposition]
                      )}
                    >
                      {rec.overallDisposition}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadExisting(rec)}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
                  >
                    Muat ke Formulir
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPreview(rec)}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
                  >
                    .md
                  </button>
                  {confirmDeleteId === rec.id ? (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAssessment(rec.id);
                          if (editingId === rec.id) resetForm();
                          setConfirmDeleteId(null);
                        }}
                        className="text-rose-600 dark:text-rose-400 font-semibold underline cursor-pointer"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-neutral-500 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rec.id)}
                      aria-label={`Hapus ${rec.title}`}
                      className="p-1.5 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
