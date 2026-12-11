import React, { useEffect, useState } from "react";
import { Check, Copy, Link2, Trash2, X } from "lucide-react";
import {
  DatabaseData,
  DatabaseField,
  DatabaseRecord,
  DatabaseTable,
} from "../types";
import {
  formatDateTimeId,
  getRecordDisplayTitle,
} from "../databaseCollectionUtils";

interface DatabaseRecordInspectorProps {
  record: DatabaseRecord;
  table: DatabaseTable;
  fields: DatabaseField[];
  allData: DatabaseData;
  onClose: () => void;
  onUpdateValue: (recordId: string, fieldId: string, value: unknown) => void;
  onDuplicateRecord: (record: DatabaseRecord) => void;
  onDeleteRecord: (recordId: string) => void;
}

export function DatabaseRecordInspector({
  record,
  table,
  fields,
  allData,
  onClose,
  onUpdateValue,
  onDuplicateRecord,
  onDeleteRecord,
}: DatabaseRecordInspectorProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setValidationMsg(null);
  }, [record.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const title = getRecordDisplayTitle(record, table);

  const handleFieldChange = (field: DatabaseField, nextValue: unknown) => {
    if (
      field.isRequired &&
      (nextValue === undefined ||
        nextValue === null ||
        String(nextValue).trim() === "")
    ) {
      setValidationMsg(`Field "${field.name}" wajib diisi.`);
    } else if (validationMsg) {
      setValidationMsg(null);
    }
    onUpdateValue(record.id, field.id, nextValue);
  };

  const renderFieldInput = (field: DatabaseField) => {
    const val = record.values[field.id];

    if (field.type === "long_text") {
      return (
        <textarea
          id={`db-insp-${field.id}`}
          rows={3}
          value={String(val ?? "")}
          onChange={(e) => handleFieldChange(field, e.target.value)}
          placeholder={`Isi ${field.name.toLowerCase()}...`}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30 resize-y"
        />
      );
    }

    if (field.type === "select") {
      return (
        <select
          id={`db-insp-${field.id}`}
          value={String(val ?? "")}
          onChange={(e) => handleFieldChange(field, e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
        >
          <option value="">(Belum dipilih)</option>
          {(field.config?.options || []).map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "multi_select") {
      const selectedArr = Array.isArray(val) ? val.map(String) : [];
      const options = field.config?.options || [];
      return (
        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const active = selectedArr.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  const next = active
                    ? selectedArr.filter((id) => id !== opt.id)
                    : [...selectedArr, opt.id];
                  handleFieldChange(field, next);
                }}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (field.type === "boolean") {
      const checked = Boolean(val);
      return (
        <button
          type="button"
          onClick={() => handleFieldChange(field, !checked)}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground hover:bg-muted cursor-pointer"
        >
          <span
            className={`flex size-4 items-center justify-center rounded border ${
              checked
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-muted-foreground/50"
            }`}
          >
            {checked && <Check className="size-2.5" strokeWidth={3} />}
          </span>
          <span>{checked ? "Ya / Aktif" : "Tidak"}</span>
        </button>
      );
    }

    if (field.type === "relation") {
      const targetTableId = field.config?.relatedTableId;
      const targetTable = allData.tables.find((t) => t.id === targetTableId);
      const targetRecords = allData.records.filter(
        (r) => r.tableId === targetTableId
      );
      const linkedIds = Array.isArray(val)
        ? val.map(String)
        : val
          ? [String(val)]
          : [];

      if (!targetTable || targetRecords.length === 0) {
        return (
          <div className="rounded-lg border border-dashed border-border px-2.5 py-2 text-[11px] text-muted-foreground">
            Belum ada record pada tabel terkait{" "}
            {targetTable ? `(${targetTable.name})` : ""}.
          </div>
        );
      }

      return (
        <div className="space-y-1.5 rounded-lg border border-border bg-background p-2 max-h-36 overflow-y-auto">
          {targetRecords.map((targetRec) => {
            const isLinked = linkedIds.includes(targetRec.id);
            const targetTitle = getRecordDisplayTitle(targetRec, targetTable);
            return (
              <button
                key={targetRec.id}
                type="button"
                onClick={() => {
                  const next = isLinked
                    ? linkedIds.filter((id) => id !== targetRec.id)
                    : [...linkedIds, targetRec.id];
                  handleFieldChange(field, next);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs transition-colors cursor-pointer ${
                  isLinked
                    ? "bg-muted text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                <span
                  className={`flex size-3.5 shrink-0 items-center justify-center rounded border ${
                    isLinked
                      ? "border-foreground bg-foreground text-background"
                      : "border-muted-foreground/50"
                  }`}
                >
                  {isLinked && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                <Link2 className="size-3 shrink-0 opacity-60" />
                <span className="truncate">{targetTitle}</span>
              </button>
            );
          })}
        </div>
      );
    }

    const inputType =
      field.type === "number" || field.type === "currency"
        ? "number"
        : field.type === "date"
          ? "date"
          : field.type === "email"
            ? "email"
            : field.type === "url"
              ? "url"
              : "text";

    return (
      <input
        id={`db-insp-${field.id}`}
        type={inputType}
        value={val === undefined || val === null ? "" : String(val)}
        onChange={(e) =>
          handleFieldChange(
            field,
            inputType === "number"
              ? e.target.value === ""
                ? ""
                : Number(e.target.value)
              : e.target.value
          )
        }
        placeholder={
          field.type === "currency"
            ? "0"
            : `Isi ${field.name.toLowerCase()}...`
        }
        className={`w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30 ${
          inputType === "number" || inputType === "date" ? "tabular-nums" : ""
        }`}
      />
    );
  };

  const panelBody = (
    <div className="flex h-full flex-col bg-card text-foreground">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 shrink-0">
        <div className="min-w-0">
          <div className="text-[11px] text-muted-foreground truncate">
            {table.name}
          </div>
          <h3 className="text-sm font-semibold text-foreground truncate">
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicateRecord(record)}
            title="Duplikat record"
            aria-label="Duplikat record"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            title="Hapus record"
            aria-label="Hapus record"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Tutup panel rincian (Esc)"
            aria-label="Tutup panel rincian"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Inline Delete Confirmation */}
      {confirmDelete && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs shrink-0">
          <span className="font-medium text-rose-700 dark:text-rose-300">
            Hapus record ini secara permanen?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onDeleteRecord(record.id)}
              className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 cursor-pointer"
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      )}

      {/* Editable Fields List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {validationMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            {validationMsg}
          </div>
        )}

        {fields.map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label
              htmlFor={`db-insp-${field.id}`}
              className="flex items-center justify-between text-[11px] font-medium text-muted-foreground"
            >
              <span>
                {field.name}
                {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
              </span>
              <span className="text-[10px] uppercase tracking-wide opacity-70">
                {field.type.replace("_", " ")}
              </span>
            </label>
            {renderFieldInput(field)}
          </div>
        ))}

        {/* Timestamps Footer */}
        <div className="border-t border-border pt-3 text-[11px] text-muted-foreground space-y-1 tabular-nums">
          <div>ID Record: {record.id}</div>
          <div>Dibuat: {formatDateTimeId(record.createdAt)}</div>
          <div>Diperbarui: {formatDateTimeId(record.updatedAt)}</div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Split Inspector */}
      <aside
        aria-label="Panel Rincian Record"
        className="hidden lg:flex w-[390px] xl:w-[420px] shrink-0 rounded-xl border border-border bg-card overflow-hidden sticky top-20 max-h-[calc(100vh-6.5rem)]"
      >
        <div className="w-full h-full">{panelBody}</div>
      </aside>

      {/* Mobile Full-Screen Detail Sheet (T03 rule: di ponsel detail boleh memenuhi layar) */}
      <div
        data-expand-popover-modal="true"
        role="dialog"
        aria-modal="true"
        aria-label={`Rincian Record: ${title}`}
        className="lg:hidden fixed inset-0 z-50 flex flex-col bg-background"
      >
        {panelBody}
      </div>
    </>
  );
}
