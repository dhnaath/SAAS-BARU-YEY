import React, { useEffect, useState } from "react";
import {
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EffortLevel,
  ExperimentVerdict,
  ImpactLevel,
  InnovationCategory,
  InnovationExperiment,
  InnovationHorizon,
  InnovationRecord,
  InnovationStage,
} from "../types";
import {
  EFFORT_LEVELS,
  EXPERIMENT_VERDICTS,
  IMPACT_LEVELS,
  INNOVATION_CATEGORIES,
  INNOVATION_HORIZONS,
  INNOVATION_STAGES,
  STAGE_TEXT_TONE,
  VERDICT_TEXT_TONE,
  buildInnovationMarkdownBrief,
  createExperimentId,
  formatShortDate,
  isValidHttpUrl,
} from "../innovationsHubUtils";

interface InnovationInspectorPaneProps {
  record: InnovationRecord;
  onClose: () => void;
  onUpdate: (updated: InnovationRecord) => void;
  onDelete: (id: string) => void;
}

export const InnovationInspectorPane: React.FC<InnovationInspectorPaneProps> = ({
  record,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Edit fields
  const [title, setTitle] = useState(record.title);
  const [category, setCategory] = useState<InnovationCategory>(record.category);
  const [horizon, setHorizon] = useState<InnovationHorizon>(record.horizon);
  const [impact, setImpact] = useState<ImpactLevel>(record.impact);
  const [effort, setEffort] = useState<EffortLevel>(record.effort);
  const [owner, setOwner] = useState(record.owner);
  const [targetDate, setTargetDate] = useState(record.targetDate);
  const [problemStatement, setProblemStatement] = useState(
    record.problemStatement
  );
  const [hypothesis, setHypothesis] = useState(record.hypothesis);
  const [successMetric, setSuccessMetric] = useState(record.successMetric);
  const [keyRisk, setKeyRisk] = useState(record.keyRisk);
  const [referenceUrl, setReferenceUrl] = useState(record.referenceUrl);
  const [tagsInput, setTagsInput] = useState(record.tags.join(", "));
  const [editError, setEditError] = useState<string | null>(null);

  // New experiment log inline form
  const [showExpForm, setShowExpForm] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expFinding, setExpFinding] = useState("");
  const [expDate, setExpDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expVerdict, setExpVerdict] = useState<ExperimentVerdict>("Berjalan");
  const [expError, setExpError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setShowExpForm(false);
    setEditError(null);
    setExpError(null);
    setTitle(record.title);
    setCategory(record.category);
    setHorizon(record.horizon);
    setImpact(record.impact);
    setEffort(record.effort);
    setOwner(record.owner);
    setTargetDate(record.targetDate);
    setProblemStatement(record.problemStatement);
    setHypothesis(record.hypothesis);
    setSuccessMetric(record.successMetric);
    setKeyRisk(record.keyRisk);
    setReferenceUrl(record.referenceUrl);
    setTagsInput(record.tags.join(", "));
  }, [record]);

  const handleStageChange = (nextStage: InnovationStage) => {
    onUpdate({
      ...record,
      stage: nextStage,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setEditError("Judul inisiatif wajib diisi.");
      return;
    }
    if (!isValidHttpUrl(referenceUrl)) {
      setEditError("Tautan referensi harus menggunakan awalan http:// atau https://.");
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdate({
      ...record,
      title: cleanTitle,
      category,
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
      tags: Array.from(new Set(parsedTags)),
      updatedAt: new Date().toISOString(),
    });
    setEditError(null);
    setIsEditing(false);
  };

  const handleAddExperiment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim()) {
      setExpError("Nama uji coba / eksperimen wajib diisi.");
      return;
    }
    const newExp: InnovationExperiment = {
      id: createExperimentId(),
      date: expDate || new Date().toISOString().slice(0, 10),
      title: expTitle.trim(),
      finding: expFinding.trim() || "Catatan hasil belum diisi.",
      verdict: expVerdict,
    };
    onUpdate({
      ...record,
      experiments: [newExp, ...record.experiments],
      updatedAt: new Date().toISOString(),
    });
    setExpTitle("");
    setExpFinding("");
    setExpVerdict("Berjalan");
    setExpError(null);
    setShowExpForm(false);
  };

  const handleCycleVerdict = (expId: string, nextVerdict: ExperimentVerdict) => {
    onUpdate({
      ...record,
      experiments: record.experiments.map((exp) =>
        exp.id === expId ? { ...exp, verdict: nextVerdict } : exp
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteExperiment = (expId: string) => {
    onUpdate({
      ...record,
      experiments: record.experiments.filter((exp) => exp.id !== expId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopyBrief = async () => {
    const md = buildInnovationMarkdownBrief(record);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      setCopiedNotice(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildInnovationMarkdownBrief(record);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${record.code.toLowerCase()}-brief.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">{record.code}</span>
            <span aria-hidden="true">·</span>
            <span>{record.category}</span>
            <span aria-hidden="true">·</span>
            <span>{record.horizon}</span>
          </div>
          <h2 className="mt-1 text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
            {record.title}
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...record,
                isStarred: !record.isStarred,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={record.isStarred ? "Hapus prioritas" : "Tandai prioritas"}
            className={cn(
              "p-1.5 rounded-lg transition-colors cursor-pointer",
              record.isStarred
                ? "text-amber-500 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                : "text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900"
            )}
          >
            <Star
              className="w-4 h-4"
              fill={record.isStarred ? "currentColor" : "none"}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel rincian"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Stage Switcher */}
        <div>
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2">
            Tahap Inisiatif
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            {INNOVATION_STAGES.map((stage) => {
              const active = record.stage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => handleStageChange(stage)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                    active
                      ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                  )}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            {editError && (
              <div className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                {editError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Judul Inisiatif
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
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
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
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
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Penanggung Jawab
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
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

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Pernyataan Masalah
              </label>
              <textarea
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Hipotesis
              </label>
              <textarea
                rows={2}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Metrik Keberhasilan
              </label>
              <textarea
                rows={2}
                value={successMetric}
                onChange={(e) => setSuccessMetric(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Risiko & Asumsi Utama
              </label>
              <textarea
                rows={2}
                value={keyRisk}
                onChange={(e) => setKeyRisk(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Tautan Referensi / Prototipe (Opsional)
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
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Tag (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="prototipe, validasi, audio"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditError(null);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Compact Unboxed Metadata Summary */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-neutral-100 dark:border-neutral-900">
              <div>
                <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Dampak / Upaya
                </dt>
                <dd className="mt-0.5 font-medium text-neutral-900 dark:text-neutral-100">
                  {record.impact} / {record.effort}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Status Tahap
                </dt>
                <dd
                  className={cn(
                    "mt-0.5 font-medium",
                    STAGE_TEXT_TONE[record.stage]
                  )}
                >
                  {record.stage}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Penanggung Jawab
                </dt>
                <dd className="mt-0.5 text-neutral-800 dark:text-neutral-200">
                  {record.owner || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Target Validasi
                </dt>
                <dd className="mt-0.5 text-neutral-800 dark:text-neutral-200 tabular-nums">
                  {formatShortDate(record.targetDate)}
                </dd>
              </div>
              {record.tags.length > 0 && (
                <div className="col-span-2">
                  <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Tag
                  </dt>
                  <dd className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                    {record.tags.join(" · ")}
                  </dd>
                </div>
              )}
              {record.referenceUrl && (
                <div className="col-span-2">
                  <dt className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Tautan Referensi
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href={record.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-neutral-900 dark:text-neutral-100 underline underline-offset-2 hover:opacity-80 break-all"
                    >
                      <span>{record.referenceUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            {/* Structured Brief Sections */}
            <div className="space-y-4 text-xs pb-4 border-b border-neutral-100 dark:border-neutral-900">
              <div>
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Pernyataan Masalah
                </h3>
                <p className="mt-1 text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {record.problemStatement || "Belum diisi."}
                </p>
              </div>
              <div>
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Hipotesis
                </h3>
                <p className="mt-1 text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {record.hypothesis || "Belum diisi."}
                </p>
              </div>
              <div>
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Metrik Keberhasilan
                </h3>
                <p className="mt-1 text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {record.successMetric || "Belum diisi."}
                </p>
              </div>
              <div>
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Risiko & Asumsi Utama
                </h3>
                <p className="mt-1 text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {record.keyRisk || "Belum diisi."}
                </p>
              </div>
            </div>

            {/* Experiment & Validation Log */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Log Eksperimen ({record.experiments.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowExpForm((v) => !v);
                    setExpError(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Catat Uji Coba</span>
                </button>
              </div>

              {showExpForm && (
                <form
                  onSubmit={handleAddExperiment}
                  className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 space-y-2.5"
                >
                  {expError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      {expError}
                    </p>
                  )}
                  <input
                    type="text"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Judul uji coba atau verifikasi..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
                  />
                  <textarea
                    rows={2}
                    value={expFinding}
                    onChange={(e) => setExpFinding(e.target.value)}
                    placeholder="Temuan utama dan bukti lapangan..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 tabular-nums"
                    />
                    <select
                      value={expVerdict}
                      onChange={(e) =>
                        setExpVerdict(e.target.value as ExperimentVerdict)
                      }
                      className="px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
                    >
                      {EXPERIMENT_VERDICTS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExpForm(false)}
                      className="px-2.5 py-1 text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-md text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 cursor-pointer"
                    >
                      Simpan Log
                    </button>
                  </div>
                </form>
              )}

              {record.experiments.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Belum ada catatan eksperimen. Tambahkan uji coba untuk mendokumentasikan bukti validasi.
                </p>
              ) : (
                <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                  {record.experiments.map((exp) => (
                    <li key={exp.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                            {exp.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                            <span className="tabular-nums">
                              {formatShortDate(exp.date)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <select
                              aria-label={`Status hasil ${exp.title}`}
                              value={exp.verdict}
                              onChange={(e) =>
                                handleCycleVerdict(
                                  exp.id,
                                  e.target.value as ExperimentVerdict
                                )
                              }
                              className={cn(
                                "bg-transparent font-medium focus:outline-none cursor-pointer",
                                VERDICT_TEXT_TONE[exp.verdict]
                              )}
                            >
                              {EXPERIMENT_VERDICTS.map((v) => (
                                <option
                                  key={v}
                                  value={v}
                                  className="text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-900"
                                >
                                  {v}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExperiment(exp.id)}
                          aria-label={`Hapus log ${exp.title}`}
                          className="p-1 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {exp.finding}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer Actions */}
      {!isEditing && (
        <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Sunting</span>
            </button>
            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Brief .md</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleStageChange(
                  record.stage === "Arsip" ? "Eksplorasi" : "Arsip"
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {record.stage === "Arsip" ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Pulihkan</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  <span>Arsipkan</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="tabular-nums">
              Diperbarui {formatShortDate(record.updatedAt)}
            </span>
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-rose-600 dark:text-rose-400 font-medium">
                  Hapus permanen?
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(record.id)}
                  className="text-rose-600 dark:text-rose-400 font-semibold underline cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                Hapus
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
