import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { DatabaseField, DatabaseTable, FieldType } from "../types";

// ============================================================================
// 1. Create Record Modal
// ============================================================================
interface CreateRecordModalProps {
  isOpen: boolean;
  table: DatabaseTable;
  fields: DatabaseField[];
  onClose: () => void;
  onCreate: (values: Record<string, unknown>) => void;
}

export function CreateRecordModal({
  isOpen,
  table,
  fields,
  onClose,
  onCreate,
}: CreateRecordModalProps) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValues({});
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, table.id]);

  if (!isOpen) return null;

  const editableFields = fields.filter(
    (f) =>
      f.type !== "relation" &&
      f.type !== "formula" &&
      f.type !== "rollup" &&
      f.type !== "created_time" &&
      f.type !== "last_edited_time"
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const primaryField = fields.find((f) => f.id === table.primaryFieldId);
    const primaryVal = String(values[table.primaryFieldId] ?? "").trim();
    if (primaryVal.length < 2) {
      setError(
        `Field utama "${primaryField?.name || "Judul"}" wajib diisi minimal 2 karakter.`
      );
      return;
    }

    onCreate({
      ...values,
      [table.primaryFieldId]: primaryVal,
    });
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-db-record-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h2
              id="create-db-record-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Record ke {table.name}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Lengkapi field awal; relasi atau catatan lanjutan dapat disunting di panel rincian.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {editableFields.map((field, idx) => {
            const val = values[field.id];
            const isPrimary = field.id === table.primaryFieldId;
            return (
              <div key={field.id} className="space-y-1">
                <label
                  htmlFor={`create-rec-${field.id}`}
                  className="font-medium text-foreground"
                >
                  {field.name}
                  {(isPrimary || field.isRequired) && (
                    <span className="ml-0.5 text-rose-500">*</span>
                  )}
                </label>

                {field.type === "select" ? (
                  <select
                    id={`create-rec-${field.id}`}
                    value={String(val ?? "")}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
                  >
                    <option value="">(Pilih...)</option>
                    {(field.config?.options || []).map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === "long_text" ? (
                  <textarea
                    id={`create-rec-${field.id}`}
                    rows={2}
                    value={String(val ?? "")}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground resize-y"
                  />
                ) : field.type === "boolean" ? (
                  <label className="inline-flex items-center gap-2 text-xs text-foreground">
                    <input
                      id={`create-rec-${field.id}`}
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.checked,
                        }))
                      }
                    />
                    <span>Aktif / Ya</span>
                  </label>
                ) : (
                  <input
                    id={`create-rec-${field.id}`}
                    autoFocus={idx === 0}
                    type={
                      field.type === "number" || field.type === "currency"
                        ? "number"
                        : field.type === "date"
                          ? "date"
                          : field.type === "email"
                            ? "email"
                            : "text"
                    }
                    value={val === undefined || val === null ? "" : String(val)}
                    onChange={(e) => {
                      if (error) setError(null);
                      const next =
                        field.type === "number" || field.type === "currency"
                          ? e.target.value === ""
                            ? ""
                            : Number(e.target.value)
                          : e.target.value;
                      setValues((prev) => ({ ...prev, [field.id]: next }));
                    }}
                    placeholder={`Masukkan ${field.name.toLowerCase()}...`}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground"
                  />
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Simpan Record</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Create Table Modal
// ============================================================================
interface CreateTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, primaryFieldName: string, description: string) => void;
}

export function CreateTableModal({
  isOpen,
  onClose,
  onCreate,
}: CreateTableModalProps) {
  const [name, setName] = useState("");
  const [primaryName, setPrimaryName] = useState("Nama");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Nama tabel wajib diisi minimal 2 karakter.");
      return;
    }
    if (primaryName.trim().length < 2) {
      setError("Nama kolom utama wajib diisi minimal 2 karakter.");
      return;
    }
    onCreate(name.trim(), primaryName.trim(), description.trim());
    setName("");
    setPrimaryName("Nama");
    setDescription("");
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-db-table-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 id="create-db-table-title" className="text-sm font-semibold text-foreground">
            Buat Tabel Koleksi Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="create-tbl-name" className="font-medium text-foreground">
              Nama Tabel <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-tbl-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Dokumen Legal, Klien Aktif..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="create-tbl-primary" className="font-medium text-foreground">
              Nama Kolom Utama <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-tbl-primary"
              type="text"
              value={primaryName}
              onChange={(e) => {
                setPrimaryName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Nama Dokumen / Kode Aset"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="create-tbl-desc" className="font-medium text-foreground">
              Deskripsi Singkat
            </label>
            <input
              id="create-tbl-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tujuan koleksi data ini..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              Buat Tabel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Create Field / Column Modal
// ============================================================================
interface CreateFieldModalProps {
  isOpen: boolean;
  tableName: string;
  tables: DatabaseTable[];
  onClose: () => void;
  onCreate: (
    name: string,
    type: FieldType,
    optionsRaw: string,
    relatedTableId?: string
  ) => void;
}

export function CreateFieldModal({
  isOpen,
  tableName,
  tables,
  onClose,
  onCreate,
}: CreateFieldModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<FieldType>("text");
  const [optionsRaw, setOptionsRaw] = useState("Aktif, Menunggu, Selesai");
  const [relatedTableId, setRelatedTableId] = useState(tables[0]?.id || "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRelatedTableId(tables[0]?.id || "");
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, tables]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Nama kolom wajib diisi minimal 2 karakter.");
      return;
    }
    onCreate(name.trim(), type, optionsRaw, relatedTableId || undefined);
    setName("");
    setType("text");
    onClose();
  };

  return (
    <div
      data-expand-popover-modal="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-db-field-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 id="create-db-field-title" className="text-sm font-semibold text-foreground">
            Tambah Kolom ke {tableName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="create-fld-name" className="font-medium text-foreground">
              Nama Kolom <span className="text-rose-500">*</span>
            </label>
            <input
              id="create-fld-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Tanggal Jatuh Tempo, PIC, Nilai..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="create-fld-type" className="font-medium text-foreground">
              Tipe Data
            </label>
            <select
              id="create-fld-type"
              value={type}
              onChange={(e) => setType(e.target.value as FieldType)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
            >
              <option value="text">Teks Singkat</option>
              <option value="long_text">Catatan Panjang</option>
              <option value="number">Angka</option>
              <option value="currency">Mata Uang (Rp)</option>
              <option value="date">Tanggal</option>
              <option value="select">Pilihan Tunggal (Select)</option>
              <option value="multi_select">Pilihan Ganda (Multi-Select)</option>
              <option value="boolean">Centang (Ya / Tidak)</option>
              <option value="relation">Relasi ke Tabel Lain</option>
              <option value="email">Email</option>
              <option value="url">Tautan URL</option>
            </select>
          </div>

          {(type === "select" || type === "multi_select") && (
            <div className="space-y-1">
              <label htmlFor="create-fld-opts" className="font-medium text-foreground">
                Daftar Opsi (pisahkan dengan koma)
              </label>
              <input
                id="create-fld-opts"
                type="text"
                value={optionsRaw}
                onChange={(e) => setOptionsRaw(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
              />
            </div>
          )}

          {type === "relation" && (
            <div className="space-y-1">
              <label htmlFor="create-fld-rel" className="font-medium text-foreground">
                Tabel Tujuan Relasi
              </label>
              <select
                id="create-fld-rel"
                value={relatedTableId}
                onChange={(e) => setRelatedTableId(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              Tambahkan Kolom
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
