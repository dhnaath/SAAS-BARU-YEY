import React, { useMemo, useState } from "react";
import { Eye, FilterX, Plus, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ComplianceObligation,
  ComplianceStatus,
  GovernanceDataMode,
  RiskLevel,
  ShariaRiskItem,
} from "../types";
import {
  COMPLIANCE_STATUSES,
  COMPLIANCE_STATUS_TONE,
  RISK_LEVELS,
  RISK_LEVEL_TONE,
  createGovId,
  formatGovDate,
  nextGovCode,
} from "../governanceData";

interface ComplianceRegisterPaneProps {
  obligations: ComplianceObligation[];
  dataMode: GovernanceDataMode;
  onUpsert: (item: ComplianceObligation) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const ComplianceRegisterPane: React.FC<ComplianceRegisterPaneProps> = ({
  obligations,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ComplianceStatus | "all">(
    "all"
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add form state
  const [title, setTitle] = useState("");
  const [authority, setAuthority] =
    useState<ComplianceObligation["authority"]>("DSN-MUI");
  const [referenceNo, setReferenceNo] = useState("");
  const [status, setStatus] = useState<ComplianceStatus>("Dalam Tinjauan");
  const [owner, setOwner] = useState("");
  const [nextReviewDate, setNextReviewDate] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return [
        item.code,
        item.title,
        item.authority,
        item.referenceNo,
        item.owner,
        item.evidenceNote,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [obligations, searchQuery, statusFilter]);

  const selected = useMemo(
    () => obligations.find((o) => o.id === selectedId) ?? null,
    [obligations, selectedId]
  );

  const hasFilters = searchQuery.trim() !== "" || statusFilter !== "all";

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Judul kewajiban kepatuhan wajib diisi.");
      return;
    }
    const item: ComplianceObligation = {
      id: createGovId("cmp"),
      code: nextGovCode(
        "CMP",
        obligations.map((o) => o.code)
      ),
      title: title.trim(),
      authority,
      referenceNo: referenceNo.trim(),
      status,
      owner: owner.trim() || "Tim Kepatuhan",
      nextReviewDate,
      evidenceNote: evidenceNote.trim(),
      updatedAt: new Date().toISOString(),
    };
    onUpsert(item);
    setTitle("");
    setReferenceNo("");
    setOwner("");
    setNextReviewDate("");
    setEvidenceNote("");
    setErrorMsg(null);
    setShowForm(false);
    setSelectedId(item.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode, kewajiban, nomor rujukan, atau PIC..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter status kepatuhan"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ComplianceStatus | "all")
            }
            className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-200"
          >
            <option value="all">Semua Status</option>
            {COMPLIANCE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Hapus Filter</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Kewajiban</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Catat Kewajiban Kepatuhan Syariah
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {errorMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul kewajiban kepatuhan *"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="Nomor rujukan (mis. 123/DSN-MUI/XI/2018)"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={authority}
              onChange={(e) =>
                setAuthority(
                  e.target.value as ComplianceObligation["authority"]
                )
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              <option value="DSN-MUI">DSN-MUI</option>
              <option value="OJK Syariah">OJK Syariah</option>
              <option value="AAOIFI">AAOIFI</option>
              <option value="PSAK Syariah">PSAK Syariah</option>
              <option value="Kebijakan Internal">Kebijakan Internal</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ComplianceStatus)}
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              {COMPLIANCE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Penanggung jawab"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
            <input
              type="date"
              value={nextReviewDate}
              onChange={(e) => setNextReviewDate(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
            />
          </div>
          <textarea
            rows={2}
            value={evidenceNote}
            onChange={(e) => setEvidenceNote(e.target.value)}
            placeholder="Catatan bukti kepatuhan atau dokumen pendukung..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-xs text-neutral-500 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
            >
              Simpan Kewajiban
            </button>
          </div>
        </form>
      )}

      {/* T03 Master-Detail Split */}
      <div
        className={cn(
          "grid gap-5 items-start",
          selected
            ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px]"
            : "grid-cols-1"
        )}
      >
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          {obligations.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Register Kepatuhan Syariah Masih Kosong
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Catat kewajiban fatwa, standar PSAK/AAOIFI, atau kebijakan syariah internal beserta jadwal peninjauannya.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Kewajiban</span>
                </button>
                {dataMode === "local" && (
                  <button
                    type="button"
                    onClick={onSwitchToSimulation}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pratinjau Simulasi</span>
                  </button>
                )}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Tidak ada kewajiban yang cocok dengan filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-4">Kewajiban</th>
                    <th className="py-2.5 px-3">Otoritas</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Tinjau Berikutnya</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() =>
                        setSelectedId((prev) =>
                          prev === item.id ? null : item.id
                        )
                      }
                      className={cn(
                        "cursor-pointer transition-colors",
                        selectedId === item.id
                          ? "bg-neutral-100/90 dark:bg-neutral-900"
                          : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                      )}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                            {item.code}
                          </span>
                          <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                            {item.title}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {item.referenceNo || "Tanpa nomor rujukan"} · {item.owner}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                        {item.authority}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            COMPLIANCE_STATUS_TONE[item.status]
                          )}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-neutral-500 dark:text-neutral-400 tabular-nums whitespace-nowrap">
                        {formatGovDate(item.nextReviewDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <aside className="xl:sticky xl:top-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="font-mono tabular-nums">{selected.code}</span> ·{" "}
                  {selected.authority}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Tutup inspector"
                className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1.5">
                Perbarui Status
              </div>
              <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
                {COMPLIANCE_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpsert({
                        ...selected,
                        status: st,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={cn(
                      "px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer",
                      selected.status === st
                        ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                        : "text-neutral-500 dark:text-neutral-400"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-900">
              <div>
                <dt className="text-[11px] text-neutral-500">Nomor Rujukan</dt>
                <dd className="mt-0.5 text-neutral-900 dark:text-neutral-100">
                  {selected.referenceNo || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Penanggung Jawab</dt>
                <dd className="mt-0.5 text-neutral-900 dark:text-neutral-100">
                  {selected.owner}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-neutral-500">
                  Catatan Bukti Terverifikasi
                </dt>
                <dd className="mt-1 text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {selected.evidenceNote || "Belum ada catatan bukti."}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-900 flex items-center justify-between">
              <span className="text-[11px] text-neutral-400 tabular-nums">
                Diperbarui {formatGovDate(selected.updatedAt)}
              </span>
              {confirmDeleteId === selected.id ? (
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(selected.id);
                      setSelectedId(null);
                      setConfirmDeleteId(null);
                    }}
                    className="text-rose-600 font-semibold underline cursor-pointer"
                  >
                    Ya, Hapus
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
                  onClick={() => setConfirmDeleteId(selected.id)}
                  className="text-neutral-500 hover:text-rose-600 cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

interface RiskAssessmentPaneProps {
  risks: ShariaRiskItem[];
  dataMode: GovernanceDataMode;
  onUpsert: (item: ShariaRiskItem) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const RiskAssessmentPane: React.FC<RiskAssessmentPaneProps> = ({
  risks,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<ShariaRiskItem["category"]>("Akad & Transaksi");
  const [likelihood, setLikelihood] = useState<RiskLevel>("Sedang");
  const [impact, setImpact] = useState<RiskLevel>("Sedang");
  const [owner, setOwner] = useState("");
  const [mitigationPlan, setMitigationPlan] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAddRisk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Judul risiko ketidakpatuhan syariah wajib diisi.");
      return;
    }
    onUpsert({
      id: createGovId("rsk"),
      code: nextGovCode(
        "RSK",
        risks.map((r) => r.code)
      ),
      title: title.trim(),
      category,
      likelihood,
      impact,
      mitigationPlan: mitigationPlan.trim(),
      owner: owner.trim() || "Tim Kepatuhan",
      status: "Terbuka",
      updatedAt: new Date().toISOString(),
    });
    setTitle("");
    setOwner("");
    setMitigationPlan("");
    setErrorMsg(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Penilaian Risiko Ketidakpatuhan Syariah
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Petakan kemungkinan, dampak, dan rencana mitigasi risiko syariah secara transparan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setErrorMsg(null);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Catat Risiko</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddRisk}
          className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3"
        >
          {errorMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Deskripsi risiko syariah *"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
            <input
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Pemilik risiko / PIC"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ShariaRiskItem["category"])
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              <option value="Akad & Transaksi">Akad & Transaksi</option>
              <option value="Pendapatan Non-Halal">Pendapatan Non-Halal</option>
              <option value="Operasional">Operasional</option>
              <option value="Reputasi & Kepatuhan">Reputasi & Kepatuhan</option>
            </select>
            <select
              value={likelihood}
              onChange={(e) => setLikelihood(e.target.value as RiskLevel)}
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              {RISK_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  Kemungkinan: {lv}
                </option>
              ))}
            </select>
            <select
              value={impact}
              onChange={(e) => setImpact(e.target.value as RiskLevel)}
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              {RISK_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  Dampak: {lv}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={mitigationPlan}
            onChange={(e) => setMitigationPlan(e.target.value)}
            placeholder="Rencana kontrol dan mitigasi risiko..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-xs text-neutral-500 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
            >
              Simpan Risiko
            </button>
          </div>
        </form>
      )}

      {/* 3x3 Real-Data Matrix Summary */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5">
        <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
          Matriks Risiko (Kemungkinan × Dampak)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-[11px] text-neutral-500 dark:text-neutral-400">
                <th className="py-2 px-3 text-left font-medium">
                  Kemungkinan \ Dampak
                </th>
                <th className="py-2 px-3 text-center font-medium">Rendah</th>
                <th className="py-2 px-3 text-center font-medium">Sedang</th>
                <th className="py-2 px-3 text-center font-medium">Tinggi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(["Tinggi", "Sedang", "Rendah"] as RiskLevel[]).map((lk) => (
                <tr key={lk}>
                  <td className="py-2.5 px-3 font-medium text-neutral-700 dark:text-neutral-300">
                    {lk}
                  </td>
                  {(["Rendah", "Sedang", "Tinggi"] as RiskLevel[]).map((im) => {
                    const count = risks.filter(
                      (r) =>
                        r.status !== "Ditutup" &&
                        r.likelihood === lk &&
                        r.impact === im
                    ).length;
                    return (
                      <td
                        key={im}
                        className="py-2.5 px-3 text-center tabular-nums"
                      >
                        <span
                          className={cn(
                            "font-mono",
                            count > 0
                              ? "font-semibold text-neutral-900 dark:text-white"
                              : "text-neutral-400 dark:text-neutral-600"
                          )}
                        >
                          {count}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Register List */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
        {risks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Belum Ada Risiko Syariah Tercatat
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Catat potensi risiko akad, pendapatan non-halal, atau operasional untuk dipantau mitigasinya.
            </p>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {risks.map((r) => (
              <li
                key={r.id}
                className="px-5 py-4 flex flex-col md:flex-row md:items-start md:justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                      {r.code}
                    </span>
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {r.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>{r.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Kemungkinan {r.likelihood}</span>
                    <span aria-hidden="true">·</span>
                    <span className={cn("font-medium", RISK_LEVEL_TONE[r.impact])}>
                      Dampak {r.impact}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>PIC: {r.owner}</span>
                  </div>
                  {r.mitigationPlan && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Mitigasi: {r.mitigationPlan}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Status risiko ${r.title}`}
                    value={r.status}
                    onChange={(e) =>
                      onUpsert({
                        ...r,
                        status: e.target.value as ShariaRiskItem["status"],
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 cursor-pointer"
                  >
                    <option value="Terbuka">Terbuka</option>
                    <option value="Dimitigasi">Dimitigasi</option>
                    <option value="Ditutup">Ditutup</option>
                  </select>
                  {confirmDeleteId === r.id ? (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(r.id);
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
                      onClick={() => setConfirmDeleteId(r.id)}
                      aria-label={`Hapus ${r.title}`}
                      className="p-1.5 text-neutral-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
