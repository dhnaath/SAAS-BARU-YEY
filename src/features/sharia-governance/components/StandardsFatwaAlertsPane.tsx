import React, { useMemo, useState } from "react";
import { Check, Copy, Eye, Plus, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ComplianceObligation,
  GovernanceDataMode,
  StandardsUpdateAlert,
} from "../types";
import {
  FATWA_RULING_CATALOG,
  SHARIA_STANDARDS_CATALOG,
  createGovId,
  formatGovDate,
} from "../governanceData";

interface StandardsFatwaAlertsPaneProps {
  mode: "fatwa-library" | "standards-directory" | "fatwa-lookup" | "update-alerts";
  obligations: ComplianceObligation[];
  alerts: StandardsUpdateAlert[];
  dataMode: GovernanceDataMode;
  onUpsertAlert: (alert: StandardsUpdateAlert) => void;
  onDeleteAlert: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const StandardsFatwaAlertsPane: React.FC<
  StandardsFatwaAlertsPaneProps
> = ({
  mode,
  obligations,
  alerts,
  dataMode,
  onUpsertAlert,
  onDeleteAlert,
  onSwitchToSimulation,
}) => {
  const [query, setQuery] = useState("");
  const [issuerFilter, setIssuerFilter] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAlertForm, setShowAlertForm] = useState(false);

  // Alert creation fields
  const [alertTitle, setAlertTitle] = useState("");
  const [alertAuthority, setAlertAuthority] =
    useState<StandardsUpdateAlert["authority"]>("DSN-MUI");
  const [alertTopic, setAlertTopic] = useState("");
  const [alertCadence, setAlertCadence] =
    useState<StandardsUpdateAlert["cadence"]>("Kuartalan");
  const [alertNextDate, setAlertNextDate] = useState("");
  const [alertNotes, setAlertNotes] = useState("");
  const [alertError, setAlertError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCopyCitation = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const filteredFatwas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FATWA_RULING_CATALOG.filter((f) => {
      if (!q) return true;
      return [f.number, f.title, f.topic, f.summary, ...f.keyPoints]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query]);

  const filteredStandards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHARIA_STANDARDS_CATALOG.filter((s) => {
      if (issuerFilter !== "all" && s.issuer !== issuerFilter) return false;
      if (!q) return true;
      return [s.code, s.issuer, s.title, s.domain, s.scopeSummary]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query, issuerFilter]);

  const lookupResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const results: {
      id: string;
      source: string;
      code: string;
      title: string;
      detail: string;
      citation: string;
    }[] = [];

    for (const f of FATWA_RULING_CATALOG) {
      if (
        !q ||
        [f.number, f.title, f.topic, f.summary].join(" ").toLowerCase().includes(q)
      ) {
        results.push({
          id: f.id,
          source: `Fatwa ${f.authority}`,
          code: f.number,
          title: f.title,
          detail: f.summary,
          citation: `${f.authority} No. ${f.number} tentang ${f.title} (${f.year})`,
        });
      }
    }

    for (const s of SHARIA_STANDARDS_CATALOG) {
      if (
        !q ||
        [s.code, s.issuer, s.title, s.domain, s.scopeSummary]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        results.push({
          id: s.id,
          source: `Standar ${s.issuer}`,
          code: s.code,
          title: s.title,
          detail: s.scopeSummary,
          citation: `${s.code} — ${s.title} (${s.issuer}, ${s.year})`,
        });
      }
    }

    for (const o of obligations) {
      if (
        !q ||
        [o.code, o.title, o.referenceNo, o.authority]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        results.push({
          id: o.id,
          source: "Register Internal",
          code: o.code,
          title: o.title,
          detail: `${o.authority} · ${o.referenceNo || "Tanpa nomor"} · Status: ${o.status}`,
          citation: `${o.code} ${o.title} (${o.referenceNo || o.authority})`,
        });
      }
    }

    return results;
  }, [query, obligations]);

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim()) {
      setAlertError("Judul pengingat pembaruan wajib diisi.");
      return;
    }
    onUpsertAlert({
      id: createGovId("alt"),
      title: alertTitle.trim(),
      authority: alertAuthority,
      topic: alertTopic.trim() || "Kepatuhan Umum",
      cadence: alertCadence,
      nextCheckDate: alertNextDate,
      active: true,
      notes: alertNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setAlertTitle("");
    setAlertTopic("");
    setAlertNextDate("");
    setAlertNotes("");
    setAlertError(null);
    setShowAlertForm(false);
  };

  if (mode === "fatwa-library") {
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nomor fatwa, topik, atau ringkasan..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Referensi edukatif tertelusur · Selalu verifikasi naskah resmi terbaru DSN-MUI.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredFatwas.map((f) => {
            const citation = `Fatwa ${f.authority} No. ${f.number} tentang ${f.title} (${f.year})`;
            return (
              <article
                key={f.id}
                className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono tabular-nums">{f.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{f.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {f.status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {f.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCitation(f.id, citation)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 shrink-0 cursor-pointer"
                  >
                    {copiedId === f.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Sitasi</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {f.summary}
                </p>
                <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4 leading-relaxed">
                  {f.keyPoints.map((kp, i) => (
                    <li key={i}>{kp}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === "standards-directory") {
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode AAOIFI, PSAK Syariah, atau POJK..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 w-fit">
            {["all", "AAOIFI", "PSAK Syariah", "OJK Syariah"].map((iss) => (
              <button
                key={iss}
                type="button"
                onClick={() => setIssuerFilter(iss)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer",
                  issuerFilter === iss
                    ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                    : "text-neutral-600 dark:text-neutral-400"
                )}
              >
                {iss === "all" ? "Semua Penerbit" : iss}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {filteredStandards.map((s) => (
              <li
                key={s.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="font-mono font-medium text-neutral-800 dark:text-neutral-200 tabular-nums">
                      {s.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.issuer}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{s.year}</span>
                    <span aria-hidden="true">·</span>
                    <span>{s.domain}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {s.title}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-3xl">
                    {s.scopeSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCitation(
                      s.id,
                      `${s.code} — ${s.title} (${s.issuer}, ${s.year})`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 shrink-0 self-start cursor-pointer"
                >
                  {copiedId === s.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Salin Rujukan</span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (mode === "fatwa-lookup") {
    return (
      <div className="space-y-4">
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Pencarian Lintas Rujukan Fatwa, Standar & Register Internal
          </h2>
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik topik akad, nomor fatwa, PSAK, POJK, atau cleansing..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            Menampilkan {lookupResults.length} rujukan cocok dari Fatwa DSN-MUI, Direktori Standar, dan Register Kepatuhan Anda.
          </div>
        </div>

        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          {lookupResults.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-neutral-500">
              Tidak ada rujukan cocok untuk "{query}".
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {lookupResults.map((res) => (
                <li
                  key={res.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {res.source}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{res.code}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {res.title}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                      {res.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCitation(res.id, res.citation)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 shrink-0 self-start cursor-pointer"
                  >
                    {copiedId === res.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Sitasi</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  // mode === "update-alerts"
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Pengingat Pemeriksaan Pembaruan Standar & Fatwa
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Kelola jadwal pengecekan berkala terhadap pembaruan regulasi OJK, DSN-MUI, AAOIFI, dan PSAK Syariah (disimpan lokal).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAlertForm((v) => !v);
            setAlertError(null);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Buat Pengingat</span>
        </button>
      </div>

      {showAlertForm && (
        <form
          onSubmit={handleCreateAlert}
          className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Tambah Pengingat Pembaruan Standar
            </h3>
            <button
              type="button"
              onClick={() => setShowAlertForm(false)}
              className="p-1 text-neutral-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {alertError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {alertError}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              placeholder="Nama pengingat (mis. Cek Rilis DES OJK Semesteran) *"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
            <input
              type="text"
              value={alertTopic}
              onChange={(e) => setAlertTopic(e.target.value)}
              placeholder="Topik (mis. Pasar Modal Syariah)"
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={alertAuthority}
              onChange={(e) =>
                setAlertAuthority(
                  e.target.value as StandardsUpdateAlert["authority"]
                )
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              <option value="DSN-MUI">DSN-MUI</option>
              <option value="OJK Syariah">OJK Syariah</option>
              <option value="AAOIFI">AAOIFI</option>
              <option value="PSAK Syariah">PSAK Syariah</option>
            </select>
            <select
              value={alertCadence}
              onChange={(e) =>
                setAlertCadence(
                  e.target.value as StandardsUpdateAlert["cadence"]
                )
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            >
              <option value="Bulanan">Bulanan</option>
              <option value="Kuartalan">Kuartalan</option>
              <option value="Tahunan">Tahunan</option>
            </select>
            <input
              type="date"
              value={alertNextDate}
              onChange={(e) => setAlertNextDate(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
            />
          </div>
          <textarea
            rows={2}
            value={alertNotes}
            onChange={(e) => setAlertNotes(e.target.value)}
            placeholder="Catatan pemeriksaan yang perlu dilakukan saat jadwal tiba..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAlertForm(false)}
              className="px-3 py-1.5 text-xs text-neutral-500 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
            >
              Simpan Pengingat
            </button>
          </div>
        </form>
      )}

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
        {alerts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Belum Ada Pengingat Pembaruan Standar
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Buat jadwal pengingat berkala untuk memeriksa rilis fatwa atau pembaruan regulasi syariah terbaru.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowAlertForm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Pengingat</span>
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
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {alerts.map((al) => (
              <li
                key={al.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    {al.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>{al.authority}</span>
                    <span aria-hidden="true">·</span>
                    <span>{al.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{al.cadence}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Cek berikutnya: {formatGovDate(al.nextCheckDate)}
                    </span>
                  </div>
                  {al.notes && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      {al.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpsertAlert({
                        ...al,
                        active: !al.active,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={cn(
                      "px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap",
                      al.active
                        ? "border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                        : "border-neutral-200 dark:border-neutral-800 text-neutral-500"
                    )}
                  >
                    {al.active ? "Aktif" : "Nonaktif"}
                  </button>
                  {confirmDeleteId === al.id ? (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAlert(al.id);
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
                      onClick={() => setConfirmDeleteId(al.id)}
                      aria-label={`Hapus pengingat ${al.title}`}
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
