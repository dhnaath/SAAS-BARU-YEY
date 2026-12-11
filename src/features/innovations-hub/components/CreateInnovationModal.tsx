import React, { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EffortLevel,
  ImpactLevel,
  InnovationCategory,
  InnovationHorizon,
  InnovationRecord,
  InnovationStage,
  InnovationTemplate,
} from "../types";
import {
  ACTIVE_INNOVATION_STAGES,
  EFFORT_LEVELS,
  IMPACT_LEVELS,
  INNOVATION_CATEGORIES,
  INNOVATION_HORIZONS,
  INNOVATION_TEMPLATES,
  createInnovationId,
  isValidHttpUrl,
} from "../innovationsHubUtils";

interface CreateInnovationModalProps {
  nextCode: string;
  onClose: () => void;
  onCreate: (record: InnovationRecord) => void;
}

export const CreateInnovationModal: React.FC<CreateInnovationModalProps> = ({
  nextCode,
  onClose,
  onCreate,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null
  );
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<InnovationCategory>("Media Interaktif");
  const [stage, setStage] = useState<InnovationStage>("Eksplorasi");
  const [horizon, setHorizon] = useState<InnovationHorizon>("H2 · Ekspansi");
  const [impact, setImpact] = useState<ImpactLevel>("Tinggi");
  const [effort, setEffort] = useState<EffortLevel>("Sedang");
  const [owner, setOwner] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [successMetric, setSuccessMetric] = useState("");
  const [keyRisk, setKeyRisk] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyTemplate = (tpl: InnovationTemplate) => {
    setSelectedTemplateId(tpl.id);
    if (!title.trim()) {
      setTitle(tpl.name);
    }
    setCategory(tpl.category);
    setHorizon(tpl.horizon);
    setImpact(tpl.impact);
    setEffort(tpl.effort);
    setProblemStatement(tpl.problemStatement);
    setHypothesis(tpl.hypothesis);
    setSuccessMetric(tpl.successMetric);
    setKeyRisk(tpl.keyRisk);
    setTagsInput(tpl.tags.join(", "));
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg("Judul inisiatif inovasi wajib diisi.");
      return;
    }
    if (!isValidHttpUrl(referenceUrl)) {
      setErrorMsg(
        "Tautan referensi harus menggunakan awalan http:// atau https://."
      );
      return;
    }

    const now = new Date().toISOString();
    const tags = Array.from(
      new Set(
        tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );

    const record: InnovationRecord = {
      id: createInnovationId(),
      code: nextCode,
      title: cleanTitle,
      category,
      stage,
      horizon,
      impact,
      effort,
      owner: owner.trim(),
      targetDate,
      problemStatement: problemStatement.trim(),
      hypothesis: hypothesis.trim(),
      successMetric: successMetric.trim(),
      keyRisk: keyRisk.trim(),
      referenceUrl: referenceUrl.trim(),
      tags,
      isStarred: false,
      experiments: [],
      createdAt: now,
      updatedAt: now,
    };

    onCreate(record);
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
              {nextCode}
            </div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Catat Inisiatif Inovasi Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {/* Optional Template Catalog (AGENTS.md §3) */}
          <div>
            <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2">
              Mulai dari Template Struktur (Opsional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {INNOVATION_TEMPLATES.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={cn(
                      "text-left p-3 rounded-lg border transition-colors cursor-pointer",
                      active
                        ? "border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-900"
                        : "border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600"
                    )}
                  >
                    <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                      {tpl.name}
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                      {tpl.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Judul Inisiatif <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Prototipe Storyboard Bercabang untuk Pitch Klien"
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
                  setCategory(e.target.value as InnovationCategory)
                }
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {INNOVATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Tahap Awal
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as InnovationStage)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {ACTIVE_INNOVATION_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Horizon
              </label>
              <select
                value={horizon}
                onChange={(e) =>
                  setHorizon(e.target.value as InnovationHorizon)
                }
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {INNOVATION_HORIZONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Dampak
              </label>
              <select
                value={impact}
                onChange={(e) => setImpact(e.target.value as ImpactLevel)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {IMPACT_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Upaya
              </label>
              <select
                value={effort}
                onChange={(e) => setEffort(e.target.value as EffortLevel)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {EFFORT_LEVELS.map((ef) => (
                  <option key={ef} value={ef}>
                    {ef}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Penanggung Jawab
              </label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="Nama tim / PIC"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Target Validasi
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Pernyataan Masalah
              </label>
              <textarea
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Hambatan nyata apa yang ingin diselesaikan?"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Hipotesis
              </label>
              <textarea
                rows={3}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="Jika kita membangun X, maka hasil terukur Y akan tercapai..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Metrik Keberhasilan
              </label>
              <textarea
                rows={2}
                value={successMetric}
                onChange={(e) => setSuccessMetric(e.target.value)}
                placeholder="Indikator konkret untuk menyatakan eksperimen berhasil..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Risiko & Asumsi Utama
              </label>
              <textarea
                rows={2}
                value={keyRisk}
                onChange={(e) => setKeyRisk(e.target.value)}
                placeholder="Risiko teknis, adopsi, atau biaya yang perlu diantisipasi..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Tautan Referensi / Prototipe
              </label>
              <input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Tag (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="interaktif, prototipe, q4"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity cursor-pointer"
            >
              Simpan Inisiatif
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
