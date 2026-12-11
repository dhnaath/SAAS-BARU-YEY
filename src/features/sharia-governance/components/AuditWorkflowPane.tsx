import React, { useMemo, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuditStage, ShariaAuditItem } from "../types";
import {
  AUDIT_STAGES,
  createGovId,
  formatGovDate,
  nextGovCode,
} from "../governanceData";

interface AuditWorkflowPaneProps {
  audits: ShariaAuditItem[];
  onUpsertAudit: (item: ShariaAuditItem) => void;
  onDeleteAudit: (id: string) => void;
}

export const AuditWorkflowPane: React.FC<AuditWorkflowPaneProps> = ({
  audits,
  onUpsertAudit,
  onDeleteAudit,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState("");
  const [stage, setStage] = useState<AuditStage>("Direncanakan");
  const [auditor, setAuditor] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [standardRef, setStandardRef] = useState("");
  const [findings, setFindings] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedAudit = useMemo(
    () => audits.find((a) => a.id === selectedId) ?? null,
    [audits, selectedId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Judul penugasan audit wajib diisi.");
      return;
    }
    const item: ShariaAuditItem = {
      id: createGovId("aud"),
      code: nextGovCode(
        "AUD",
        audits.map((a) => a.code)
      ),
      title: title.trim(),
      scope: scope.trim() || "Operasional Umum",
      stage,
      auditor: auditor.trim() || "Tim Kepatuhan",
      dueDate,
      standardRef: standardRef.trim(),
      findings: findings.trim(),
      updatedAt: new Date().toISOString(),
    };
    onUpsertAudit(item);
    setTitle("");
    setScope("");
    setStage("Direncanakan");
    setAuditor("");
    setDueDate("");
    setStandardRef("");
    setFindings("");
    setErrorMsg(null);
    setShowAddForm(false);
    setSelectedId(item.id);
  };

  const handleMoveStage = (item: ShariaAuditItem, nextStage: AuditStage) => {
    if (item.stage === nextStage) return;
    onUpsertAudit({
      ...item,
      stage: nextStage,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Papan Alur Audit Syariah (Kanban T04)
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Seret kartu antar kolom atau pilih tahap tujuan lewat menu kontrol di setiap kartu.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((v) => !v);
            setErrorMsg(null);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Jadwalkan Audit</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Tambah Item Audit Syariah
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {errorMsg && (
            <div className="text-xs text-rose-600 dark:text-rose-400">
              {errorMsg}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Judul Audit <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pemeriksaan Akad Murabahah Kuartal 1"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Ruang Lingkup / Unit
              </label>
              <input
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Contoh: Keuangan & Legal"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Tahap Awal
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as AuditStage)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                {AUDIT_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Auditor / PIC
              </label>
              <input
                type="text"
                value={auditor}
                onChange={(e) => setAuditor(e.target.value)}
                placeholder="Nama auditor / tim"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Target Selesai
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Rujukan Standar / Fatwa
              </label>
              <input
                type="text"
                value={standardRef}
                onChange={(e) => setStandardRef(e.target.value)}
                placeholder="Contoh: 123/DSN-MUI/XI/2018"
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
              Catatan Temuan / Fokus Pemeriksaan
            </label>
            <textarea
              rows={2}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="Hal yang diperiksa atau rekomendasi tindak lanjut..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 cursor-pointer"
            >
              Simpan Audit
            </button>
          </div>
        </form>
      )}

      {/* T04 4-Column Persistent Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {AUDIT_STAGES.map((colStage) => {
          const items = audits.filter((a) => a.stage === colStage);
          return (
            <div
              key={colStage}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!draggedId) return;
                const dragged = audits.find((a) => a.id === draggedId);
                if (dragged) handleMoveStage(dragged, colStage);
                setDraggedId(null);
              }}
              className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50/60 dark:bg-neutral-900/30 p-3 space-y-3 min-h-[260px]"
            >
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  {colStage}
                </h3>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="px-3 py-6 text-center text-[11px] text-neutral-400 dark:text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
                  Belum ada item di tahap {colStage}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {items.map((item) => {
                    const isSelected = item.id === selectedId;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedId(item.id)}
                        onDragEnd={() => setDraggedId(null)}
                        onClick={() =>
                          setSelectedId((prev) =>
                            prev === item.id ? null : item.id
                          )
                        }
                        className={cn(
                          "p-3.5 rounded-lg border bg-white dark:bg-neutral-950 transition-colors cursor-pointer space-y-2",
                          isSelected
                            ? "border-neutral-900 dark:border-white"
                            : "border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span className="font-mono tabular-nums">
                            {item.code}
                          </span>
                          <span className="tabular-nums">
                            {formatGovDate(item.dueDate)}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {item.scope} · {item.auditor}
                        </div>
                        <div
                          className="pt-2 border-t border-neutral-100 dark:border-neutral-900 flex items-center justify-between gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            aria-label={`Pindahkan tahap ${item.title}`}
                            value={item.stage}
                            onChange={(e) =>
                              handleMoveStage(
                                item,
                                e.target.value as AuditStage
                              )
                            }
                            className="text-[11px] bg-transparent text-neutral-700 dark:text-neutral-300 font-medium focus:outline-none cursor-pointer"
                          >
                            {AUDIT_STAGES.map((st) => (
                              <option
                                key={st}
                                value={st}
                                className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                              >
                                Tahap: {st}
                              </option>
                            ))}
                          </select>
                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteAudit(item.id);
                                  if (selectedId === item.id)
                                    setSelectedId(null);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-rose-600 font-semibold underline cursor-pointer"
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
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Hapus ${item.title}`}
                              className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Audit Detail Drawer Below Board */}
      {selectedAudit && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                <span className="font-mono tabular-nums">
                  {selectedAudit.code}
                </span>{" "}
                · {selectedAudit.stage} · {selectedAudit.scope}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {selectedAudit.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Tutup rincian audit"
              className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2 border-t border-neutral-100 dark:border-neutral-900">
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Auditor / PIC
              </div>
              <div className="mt-0.5 text-neutral-900 dark:text-neutral-100">
                {selectedAudit.auditor}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Target Selesai
              </div>
              <div className="mt-0.5 text-neutral-900 dark:text-neutral-100 tabular-nums">
                {formatGovDate(selectedAudit.dueDate)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Rujukan Standar / Fatwa
              </div>
              <div className="mt-0.5 text-neutral-900 dark:text-neutral-100">
                {selectedAudit.standardRef || "—"}
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 text-xs">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Catatan Temuan & Tindak Lanjut
            </div>
            <p className="mt-1 text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {selectedAudit.findings || "Belum ada catatan temuan."}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
