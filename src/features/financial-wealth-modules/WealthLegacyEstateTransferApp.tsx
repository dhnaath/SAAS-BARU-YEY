import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, CheckCircle2, Circle, Download, Plus, Trash2 } from "lucide-react";
import {
  T01KpiStrip,
  T03MasterDetailShell,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type WealthLegacyEstateTransferTab =
  | "settlement-records"
  | "settlement-checklist"
  | "beneficiary-registry"
  | "estate-calculator"
  | "estate-guide"
  | "transfer-records"
  | "distribution-planner";

interface SettlementRecord {
  id: string;
  creditor: string;
  obligationType: "Utang Bank" | "Utang Pribadi" | "Pajak Terutang" | "Kewajiban Kontrak" | "Zakat / Nazar";
  amount: number;
  status: "Terbuka" | "Dalam Negosiasi" | "Lunas";
  settledDate: string;
  proofRef: string;
}

interface SettlementCheckItem {
  id: string;
  title: string;
  phase: "Pra-Suksesi" | "Verifikasi Utang" | "Pelepasan Agunan" | "Arsip Legal";
  done: boolean;
}

interface BeneficiaryRecord {
  id: string;
  fullName: string;
  relationship: string;
  sharePct: number;
  contact: string;
  idReference: string;
  notes: string;
}

interface TransferRecord {
  id: string;
  assetName: string;
  recipient: string;
  mechanism: "Hibah" | "Wasiat" | "Waris" | "Balik Nama";
  transferDate: string;
  value: number;
  deedRef: string;
}

interface DistributionAllocation {
  id: string;
  assetName: string;
  assetValue: number;
  assignedBeneficiary: string;
  method: "Penyerahan Langsung" | "Likuidasi & Bagi Tunai" | "Kepemilikan Bersama";
  notes: string;
}

interface WealthLegacyEstateTransferState {
  settlements: SettlementRecord[];
  checklist: SettlementCheckItem[];
  beneficiaries: BeneficiaryRecord[];
  // Estate calculator inputs
  grossEstateValue: number;
  funeralAndAdminCost: number;
  debtsToSettle: number;
  bequestWasiatAmount: number;
  completedEstateGuideIds: string[];
  transfers: TransferRecord[];
  distributions: DistributionAllocation[];

  upsertSettlement: (s: SettlementRecord) => void;
  deleteSettlement: (id: string) => void;
  addCheckItem: (item: SettlementCheckItem) => void;
  toggleCheckItem: (id: string) => void;
  deleteCheckItem: (id: string) => void;
  upsertBeneficiary: (b: BeneficiaryRecord) => void;
  deleteBeneficiary: (id: string) => void;
  setEstateInputs: (patch: {
    grossEstateValue?: number;
    funeralAndAdminCost?: number;
    debtsToSettle?: number;
    bequestWasiatAmount?: number;
  }) => void;
  toggleEstateGuideComplete: (id: string) => void;
  upsertTransfer: (t: TransferRecord) => void;
  deleteTransfer: (id: string) => void;
  addDistribution: (d: DistributionAllocation) => void;
  deleteDistribution: (id: string) => void;
}

const useWealthLegacyEstateTransferStore = create<WealthLegacyEstateTransferState>()(
  persist(
    (set) => ({
      settlements: [],
      checklist: [],
      beneficiaries: [],
      grossEstateValue: 0,
      funeralAndAdminCost: 0,
      debtsToSettle: 0,
      bequestWasiatAmount: 0,
      completedEstateGuideIds: [],
      transfers: [],
      distributions: [],

      upsertSettlement: (item) =>
        set((s) => ({
          settlements: s.settlements.some((x) => x.id === item.id)
            ? s.settlements.map((x) => (x.id === item.id ? item : x))
            : [item, ...s.settlements],
        })),
      deleteSettlement: (id) =>
        set((s) => ({
          settlements: s.settlements.filter((x) => x.id !== id),
        })),
      addCheckItem: (item) =>
        set((s) => ({ checklist: [item, ...s.checklist] })),
      toggleCheckItem: (id) =>
        set((s) => ({
          checklist: s.checklist.map((x) =>
            x.id === id ? { ...x, done: !x.done } : x
          ),
        })),
      deleteCheckItem: (id) =>
        set((s) => ({ checklist: s.checklist.filter((x) => x.id !== id) })),
      upsertBeneficiary: (b) =>
        set((s) => ({
          beneficiaries: s.beneficiaries.some((x) => x.id === b.id)
            ? s.beneficiaries.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.beneficiaries],
        })),
      deleteBeneficiary: (id) =>
        set((s) => ({
          beneficiaries: s.beneficiaries.filter((x) => x.id !== id),
        })),
      setEstateInputs: (patch) => set((s) => ({ ...s, ...patch })),
      toggleEstateGuideComplete: (id) =>
        set((s) => ({
          completedEstateGuideIds: s.completedEstateGuideIds.includes(id)
            ? s.completedEstateGuideIds.filter((x) => x !== id)
            : [...s.completedEstateGuideIds, id],
        })),
      upsertTransfer: (t) =>
        set((s) => ({
          transfers: s.transfers.some((x) => x.id === t.id)
            ? s.transfers.map((x) => (x.id === t.id ? t : x))
            : [t, ...s.transfers],
        })),
      deleteTransfer: (id) =>
        set((s) => ({ transfers: s.transfers.filter((x) => x.id !== id) })),
      addDistribution: (d) =>
        set((s) => ({ distributions: [d, ...s.distributions] })),
      deleteDistribution: (id) =>
        set((s) => ({
          distributions: s.distributions.filter((x) => x.id !== id),
        })),
    }),
    {
      name: "wealth_legacy_estate_transfer_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const SETTLEMENT_CHECKLIST_CATALOG: Array<{
  title: string;
  phase: SettlementCheckItem["phase"];
}> = [
  { title: "Inventarisasi seluruh fasilitas kredit bank & kartu kredit aktif", phase: "Verifikasi Utang" },
  { title: "Cek polis asuransi jiwa kredit (AJK) pada KPR atau pinjaman", phase: "Verifikasi Utang" },
  { title: "Verifikasi kewajiban pajak terutang (PPh, PBB, PKB)", phase: "Pra-Suksesi" },
  { title: "Minta surat keterangan lunas (SKL) dan roya hak tanggungan", phase: "Pelepasan Agunan" },
  { title: "Arsipkan bukti pelunasan utang pribadi & kewajiban pihak ketiga", phase: "Arsip Legal" },
];

const ESTATE_GUIDE_LESSONS: T26LessonItem[] = [
  {
    id: "est-order",
    category: "Urutan Prioritas",
    title: "Urutan Hak Sebelum Pembagian Harta Waris",
    summary:
      "Sebelum harta peninggalan dibagi kepada ahli waris, terdapat kewajiban yang wajib didahulukan: biaya pengurusan jenazah, pelunasan seluruh utang/kewajiban, serta pelaksanaan wasiat (maksimal 1/3 dari harta bersih dalam hukum Islam/KHI).",
    takeaway:
      "Pelunasan utang dan pemisahan harta bersama (gono-gini) harus diselesaikan tuntas sebelum menghitung porsi waris.",
    steps: [
      "Hitung total nilai bruto seluruh harta peninggalan.",
      "Kurangkan biaya pemakaman/administrasi dan seluruh utang yang sah.",
      "Laksanakan wasiat maksimal 1/3 dari sisa bersih (untuk non-ahli waris atau sesuai ketentuan hukum yang dipilih).",
      "Bagikan sisa harta bersih kepada ahli waris yang berhak.",
    ],
  },
  {
    id: "est-instruments",
    category: "Instrumen Peralihan",
    title: "Membedakan Hibah, Wasiat, dan Waris",
    summary:
      "Hibah dilakukan semasa hidup dengan peralihan kepemilikan seketika, wasiat berlaku setelah pewaris wafat dengan batas tertentu, sedangkan waris mengikuti ketentuan hukum waris (Faraid/KHI atau KUHPerdata).",
    takeaway:
      "Catat setiap hibah yang telah diberikan semasa hidup agar transparan dan tidak memicu perselisihan di kemudian hari.",
    steps: [
      "Gunakan akta hibah notaris/PPAT untuk peralihan properti semasa hidup.",
      "Pastikan surat wasiat disimpan di notaris atau didaftarkan secara sah agar diakui secara hukum.",
      "Dokumentasikan seluruh peralihan historis pada tab Transfer Records.",
    ],
  },
  {
    id: "est-documents",
    category: "Kesiapan Administrasi",
    title: "Kelengkapan Dokumen Legal Suksesi",
    summary:
      "Proses balik nama rekening, efek, dan properti sering tertunda berbulan-bulan karena tidak lengkapnya dokumen kependudukan dan surat keterangan ahli waris.",
    takeaway:
      "Susun map dokumen darurat berisi salinan KK, akta nikah, akta lahir ahli waris, NPWP, dan daftar rekening/aset.",
    steps: [
      "Perbarui data ahli waris pada tab Beneficiary Registry secara berkala.",
      "Pastikan nama penerima manfaat (beneficiary) di polis asuransi jiwa dan DPLK sudah mutakhir.",
      "Simpan kontak notaris/PPAT yang dipercaya keluarga.",
    ],
  },
];

const TAB_HEADINGS: Record<
  WealthLegacyEstateTransferTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "settlement-records": {
    title: "Settlement Records",
    subtitle:
      "Arsip kewajiban utang, pajak, dan tanggung jawab pihak ketiga yang harus diselesaikan sebelum suksesi harta.",
    templateCode: "T03 Settlement Master-Detail",
  },
  "settlement-checklist": {
    title: "Settlement Checklist",
    subtitle:
      "Daftar periksa pelunasan kewajiban dan pelepasan agunan agar proses peralihan kekayaan bersih dari beban utang.",
    templateCode: "T01 Settlement Checklist",
  },
  "beneficiary-registry": {
    title: "Beneficiary Registry",
    subtitle:
      "Registri ahli waris dan penerima manfaat lengkap dengan hubungan keluarga, porsi bagian (%), dan kontak.",
    templateCode: "T03 Beneficiary Registry",
  },
  "estate-calculator": {
    title: "Estate Calculator",
    subtitle:
      "Hitung estimasi harta bersih warisan setelah biaya pengurusan, pelunasan utang, dan batas wasiat lalu simulasikan porsi per penerima.",
    templateCode: "T01 Estate Distribution Calc",
  },
  "estate-guide": {
    title: "Estate Guide",
    subtitle:
      "Panduan terstruktur perencanaan waris: urutan prioritas kewajiban, perbedaan hibah/wasiat/waris, dan kesiapan dokumen.",
    templateCode: "T26 Estate Guide Player",
  },
  "transfer-records": {
    title: "Transfer Records",
    subtitle:
      "Catatan historis hibah, wasiat, balik nama, dan transfer aset antar generasi beserta nomor akta referensi.",
    templateCode: "T03 Transfer Master-Detail",
  },
  "distribution-planner": {
    title: "Distribution Planner",
    subtitle:
      "Petakan rencana distribusi setiap aset spesifik kepada penerima manfaat untuk mencegah konflik kepemilikan bersama.",
    templateCode: "T01 Asset Distribution Plan",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function fmtIdr(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
}

export interface WealthLegacyEstateTransferAppProps {
  activeTab: WealthLegacyEstateTransferTab;
  onChangeTab: (tab: WealthLegacyEstateTransferTab) => void;
  onBackToHub: () => void;
}

export function WealthLegacyEstateTransferApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: WealthLegacyEstateTransferAppProps) {
  const store = useWealthLegacyEstateTransferStore();
  const [notice, setNotice] = useState<string | null>(null);

  // Settlement records state
  const [stSearch, setStSearch] = useState("");
  const [selectedStId, setSelectedStId] = useState<string | null>(null);
  const [isCreatingSt, setIsCreatingSt] = useState(false);
  const [sCred, setSCred] = useState("");
  const [sType, setSType] = useState<SettlementRecord["obligationType"]>("Utang Bank");
  const [sAmt, setSAmt] = useState("");
  const [sStat, setSStat] = useState<SettlementRecord["status"]>("Terbuka");
  const [sDate, setSDate] = useState(todayIso());
  const [sProof, setSProof] = useState("");

  // Checklist form
  const [ckTitle, setCkTitle] = useState("");
  const [ckPhase, setCkPhase] = useState<SettlementCheckItem["phase"]>("Verifikasi Utang");

  // Beneficiary state
  const [bnSearch, setBnSearch] = useState("");
  const [selectedBnId, setSelectedBnId] = useState<string | null>(null);
  const [isCreatingBn, setIsCreatingBn] = useState(false);
  const [bName, setBName] = useState("");
  const [bRel, setBRel] = useState("");
  const [bShare, setBShare] = useState("");
  const [bContact, setBContact] = useState("");
  const [bIdRef, setBIdRef] = useState("");
  const [bNotes, setBNotes] = useState("");

  // Transfer records state
  const [trSearch, setTrSearch] = useState("");
  const [selectedTrId, setSelectedTrId] = useState<string | null>(null);
  const [isCreatingTr, setIsCreatingTr] = useState(false);
  const [tAsset, setTAsset] = useState("");
  const [tRecip, setTRecip] = useState("");
  const [tMech, setTMech] = useState<TransferRecord["mechanism"]>("Hibah");
  const [tDate, setTDate] = useState(todayIso());
  const [tVal, setTVal] = useState("");
  const [tDeed, setTDeed] = useState("");

  // Distribution planner form
  const [dAsset, setDAsset] = useState("");
  const [dVal, setDVal] = useState("");
  const [dBen, setDBen] = useState("");
  const [dMethod, setDMethod] =
    useState<DistributionAllocation["method"]>("Penyerahan Langsung");
  const [dNotes, setDNotes] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "settlement-records",
        label: `Settlement (${store.settlements.length})`,
        active: activeTab === "settlement-records",
        onSelect: () => onChangeTab("settlement-records"),
      },
      {
        id: "settlement-checklist",
        label: `Checklist (${store.checklist.length})`,
        active: activeTab === "settlement-checklist",
        onSelect: () => onChangeTab("settlement-checklist"),
      },
      {
        id: "beneficiary-registry",
        label: `Beneficiaries (${store.beneficiaries.length})`,
        active: activeTab === "beneficiary-registry",
        onSelect: () => onChangeTab("beneficiary-registry"),
      },
      {
        id: "estate-calculator",
        label: "Estate Calc",
        active: activeTab === "estate-calculator",
        onSelect: () => onChangeTab("estate-calculator"),
      },
      {
        id: "estate-guide",
        label: "Estate Guide",
        active: activeTab === "estate-guide",
        onSelect: () => onChangeTab("estate-guide"),
      },
      {
        id: "transfer-records",
        label: `Transfers (${store.transfers.length})`,
        active: activeTab === "transfer-records",
        onSelect: () => onChangeTab("transfer-records"),
      },
      {
        id: "distribution-planner",
        label: `Distribution (${store.distributions.length})`,
        active: activeTab === "distribution-planner",
        onSelect: () => onChangeTab("distribution-planner"),
      },
    ],
    [
      activeTab,
      onChangeTab,
      store.settlements.length,
      store.checklist.length,
      store.beneficiaries.length,
      store.transfers.length,
      store.distributions.length,
    ]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "settlement-records", label: "Settlements", count: store.settlements.length },
      { id: "settlement-checklist", label: "Checklist", count: store.checklist.length },
      { id: "beneficiary-registry", label: "Beneficiaries", count: store.beneficiaries.length },
      { id: "estate-calculator", label: "Estate Calc" },
      { id: "estate-guide", label: "Estate Guide" },
      { id: "transfer-records", label: "Transfers", count: store.transfers.length },
      { id: "distribution-planner", label: "Distribution", count: store.distributions.length },
    ],
    [
      store.settlements.length,
      store.checklist.length,
      store.beneficiaries.length,
      store.transfers.length,
      store.distributions.length,
    ]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settlements: store.settlements,
      checklist: store.checklist,
      beneficiaries: store.beneficiaries,
      estateInputs: {
        grossEstateValue: store.grossEstateValue,
        funeralAndAdminCost: store.funeralAndAdminCost,
        debtsToSettle: store.debtsToSettle,
        bequestWasiatAmount: store.bequestWasiatAmount,
      },
      transfers: store.transfers,
      distributions: store.distributions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wealth-legacy-estate-transfer-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredSettlements = useMemo(() => {
    const q = stSearch.trim().toLowerCase();
    return store.settlements.filter((s) => {
      if (!q) return true;
      return (
        s.creditor.toLowerCase().includes(q) ||
        s.obligationType.toLowerCase().includes(q) ||
        s.proofRef.toLowerCase().includes(q)
      );
    });
  }, [store.settlements, stSearch]);

  const filteredBeneficiaries = useMemo(() => {
    const q = bnSearch.trim().toLowerCase();
    return store.beneficiaries.filter((b) => {
      if (!q) return true;
      return (
        b.fullName.toLowerCase().includes(q) ||
        b.relationship.toLowerCase().includes(q)
      );
    });
  }, [store.beneficiaries, bnSearch]);

  const filteredTransfers = useMemo(() => {
    const q = trSearch.trim().toLowerCase();
    return store.transfers.filter((t) => {
      if (!q) return true;
      return (
        t.assetName.toLowerCase().includes(q) ||
        t.recipient.toLowerCase().includes(q) ||
        t.mechanism.toLowerCase().includes(q)
      );
    });
  }, [store.transfers, trSearch]);

  const estateCalc = useMemo(() => {
    const afterObligations = Math.max(
      0,
      store.grossEstateValue - store.funeralAndAdminCost - store.debtsToSettle
    );
    const maxWasiat = Math.round(afterObligations / 3);
    const effectiveWasiat = Math.min(store.bequestWasiatAmount, maxWasiat);
    const distributable = Math.max(0, afterObligations - effectiveWasiat);
    const totalSharePct = store.beneficiaries.reduce((s, b) => s + b.sharePct, 0);
    return {
      afterObligations,
      maxWasiat,
      effectiveWasiat,
      distributable,
      totalSharePct,
      wasiatExceedsLimit: store.bequestWasiatAmount > maxWasiat && store.bequestWasiatAmount > 0,
    };
  }, [
    store.grossEstateValue,
    store.funeralAndAdminCost,
    store.debtsToSettle,
    store.bequestWasiatAmount,
    store.beneficiaries,
  ]);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as WealthLegacyEstateTransferTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Spectrum: Finance and Wealth"
            aria-label="Kembali ke Spectrum: Finance and Wealth"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Legacy Estate & Transfer"
            aria-label="Ekspor JSON Legacy Estate & Transfer"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Financial & Wealth · Legacy Estate & Transfer"
        templateCode={heading.templateCode}
        title={heading.title}
        subtitle={heading.subtitle}
      />

      {notice && (
        <div className="rounded-xl border border-border bg-card px-4 py-2.5 flex items-center justify-between text-xs text-foreground">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB 1: SETTLEMENT RECORDS */}
      {activeTab === "settlement-records" && (
        <T03MasterDetailShell
          items={filteredSettlements}
          selectedId={selectedStId}
          onSelect={(id) => {
            setIsCreatingSt(false);
            setSelectedStId(id);
          }}
          searchQuery={stSearch}
          onSearchChange={setStSearch}
          searchPlaceholder="Cari kreditur, jenis kewajiban, atau nomor bukti..."
          onNewClick={() => {
            setIsCreatingSt(true);
            setSelectedStId(null);
          }}
          newLabel="Tambah Catatan Pelunasan"
          emptyTitle="Belum ada catatan penyelesaian kewajiban"
          emptyDesc="Catat utang bank, pajak terutang, atau kewajiban pribadi yang harus diselesaikan sebelum suksesi."
          renderRow={(s) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{s.creditor}</p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {s.obligationType} · {s.status} · {s.settledDate}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(s.amount)}
              </span>
            </div>
          )}
          renderInspector={(s) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{s.creditor}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {s.obligationType} · {s.status} · {s.settledDate}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 p-3 text-xs">
                <p className="text-muted-foreground">Nominal Kewajiban</p>
                <p className="text-base font-bold text-foreground tabular-nums mt-0.5">
                  {fmtIdr(s.amount)}
                </p>
                <p className="text-muted-foreground mt-1">
                  Referensi SKL / Bukti: {s.proofRef || "-"}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border/60">
                <select
                  value={s.status}
                  onChange={(e) =>
                    store.upsertSettlement({
                      ...s,
                      status: e.target.value as SettlementRecord["status"],
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
                >
                  <option value="Terbuka">Terbuka</option>
                  <option value="Dalam Negosiasi">Dalam Negosiasi</option>
                  <option value="Lunas">Lunas</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteSettlement(s.id);
                    setSelectedStId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingSt}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!sCred.trim()) return;
                const rec: SettlementRecord = {
                  id: uid("settle"),
                  creditor: sCred.trim(),
                  obligationType: sType,
                  amount: Math.max(0, Number(sAmt) || 0),
                  status: sStat,
                  settledDate: sDate,
                  proofRef: sProof.trim(),
                };
                store.upsertSettlement(rec);
                setSelectedStId(rec.id);
                setIsCreatingSt(false);
                setSCred("");
                setSAmt("");
                setSProof("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">
                Catatan Kewajiban / Pelunasan Baru
              </h3>
              <input
                value={sCred}
                onChange={(e) => setSCred(e.target.value)}
                placeholder="Nama kreditur / pihak penerima"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sType}
                  onChange={(e) =>
                    setSType(e.target.value as SettlementRecord["obligationType"])
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Utang Bank">Utang Bank</option>
                  <option value="Utang Pribadi">Utang Pribadi</option>
                  <option value="Pajak Terutang">Pajak Terutang</option>
                  <option value="Kewajiban Kontrak">Kewajiban Kontrak</option>
                  <option value="Zakat / Nazar">Zakat / Nazar</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={sAmt}
                  onChange={(e) => setSAmt(e.target.value)}
                  placeholder="Nominal (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sStat}
                  onChange={(e) => setSStat(e.target.value as SettlementRecord["status"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Terbuka">Terbuka</option>
                  <option value="Dalam Negosiasi">Dalam Negosiasi</option>
                  <option value="Lunas">Lunas</option>
                </select>
                <input
                  type="date"
                  value={sDate}
                  onChange={(e) => setSDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                value={sProof}
                onChange={(e) => setSProof(e.target.value)}
                placeholder="Nomor Surat Keterangan Lunas / bukti bayar"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingSt(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 2: SETTLEMENT CHECKLIST */}
      {activeTab === "settlement-checklist" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-4">
            <form
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!ckTitle.trim()) return;
                store.addCheckItem({
                  id: uid("ck"),
                  title: ckTitle.trim(),
                  phase: ckPhase,
                  done: false,
                });
                setCkTitle("");
              }}
            >
              <h2 className="text-sm font-semibold text-foreground">
                Tambah Butir Daftar Periksa
              </h2>
              <input
                value={ckTitle}
                onChange={(e) => setCkTitle(e.target.value)}
                placeholder="Langkah penyelesaian kewajiban"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <select
                value={ckPhase}
                onChange={(e) =>
                  setCkPhase(e.target.value as SettlementCheckItem["phase"])
                }
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              >
                <option value="Pra-Suksesi">Pra-Suksesi</option>
                <option value="Verifikasi Utang">Verifikasi Utang</option>
                <option value="Pelepasan Agunan">Pelepasan Agunan</option>
                <option value="Arsip Legal">Arsip Legal</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3.5" /> Tambah Butir
              </button>
            </form>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-2.5">
              <h3 className="text-xs font-semibold text-foreground">
                Katalog Template Checklist
              </h3>
              <p className="text-xs text-muted-foreground">
                Klik tombol di bawah untuk menerapkan 5 butir standar penyelesaian kewajiban pra-suksesi.
              </p>
              <button
                type="button"
                onClick={() => {
                  SETTLEMENT_CHECKLIST_CATALOG.forEach((tpl) => {
                    store.addCheckItem({
                      id: uid("ck"),
                      title: tpl.title,
                      phase: tpl.phase,
                      done: false,
                    });
                  });
                  setNotice("5 butir checklist standar ditambahkan.");
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-border hover:bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
              >
                Terapkan Template Checklist Standar (5 Butir)
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Daftar Periksa Likuidasi Kewajiban
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {store.checklist.filter((c) => c.done).length}/{store.checklist.length} selesai
              </span>
            </div>
            {store.checklist.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada butir checklist. Tambahkan manual atau terapkan template dari panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.checklist.map((c) => (
                  <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => store.toggleCheckItem(c.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      {c.done ? (
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            c.done ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {c.title}
                        </p>
                        <p className="text-xs text-muted-foreground">{c.phase}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteCheckItem(c.id)}
                      className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label="Hapus butir"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BENEFICIARY REGISTRY */}
      {activeTab === "beneficiary-registry" && (
        <T03MasterDetailShell
          items={filteredBeneficiaries}
          selectedId={selectedBnId}
          onSelect={(id) => {
            setIsCreatingBn(false);
            setSelectedBnId(id);
          }}
          searchQuery={bnSearch}
          onSearchChange={setBnSearch}
          searchPlaceholder="Cari nama penerima manfaat atau hubungan keluarga..."
          onNewClick={() => {
            setIsCreatingBn(true);
            setSelectedBnId(null);
          }}
          newLabel="Tambah Penerima Manfaat"
          emptyTitle="Belum ada ahli waris / penerima manfaat terdaftar"
          emptyDesc="Daftarkan ahli waris atau penerima manfaat beserta porsi (%) untuk digunakan pada kalkulator waris."
          renderRow={(b) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{b.fullName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {b.relationship} · Kontak {b.contact || "-"}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {b.sharePct}%
              </span>
            </div>
          )}
          renderInspector={(b) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{b.fullName}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {b.relationship} · Porsi {b.sharePct}%
                </p>
              </div>
              <div className="text-xs space-y-1.5">
                <p>
                  <span className="text-muted-foreground">Kontak: </span>
                  <span className="text-foreground">{b.contact || "-"}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">Referensi Identitas: </span>
                  <span className="text-foreground">{b.idReference || "-"}</span>
                </p>
                <p className="text-muted-foreground whitespace-pre-wrap pt-1">
                  {b.notes || "Tidak ada catatan."}
                </p>
              </div>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteBeneficiary(b.id);
                    setSelectedBnId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Penerima
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingBn}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!bName.trim()) return;
                const rec: BeneficiaryRecord = {
                  id: uid("ben"),
                  fullName: bName.trim(),
                  relationship: bRel.trim() || "Keluarga",
                  sharePct: Math.min(100, Math.max(0, Number(bShare) || 0)),
                  contact: bContact.trim(),
                  idReference: bIdRef.trim(),
                  notes: bNotes.trim(),
                };
                store.upsertBeneficiary(rec);
                setSelectedBnId(rec.id);
                setIsCreatingBn(false);
                setBName("");
                setBRel("");
                setBShare("");
                setBContact("");
                setBIdRef("");
                setBNotes("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">
                Penerima Manfaat / Ahli Waris Baru
              </h3>
              <input
                value={bName}
                onChange={(e) => setBName(e.target.value)}
                placeholder="Nama lengkap"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={bRel}
                  onChange={(e) => setBRel(e.target.value)}
                  placeholder="Hubungan (mis. Pasangan, Anak)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={bShare}
                  onChange={(e) => setBShare(e.target.value)}
                  placeholder="Porsi bagian (%)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={bContact}
                  onChange={(e) => setBContact(e.target.value)}
                  placeholder="Kontak"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <input
                  value={bIdRef}
                  onChange={(e) => setBIdRef(e.target.value)}
                  placeholder="Ref KK / KTP (opsional)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={bNotes}
                onChange={(e) => setBNotes(e.target.value)}
                placeholder="Catatan tambahan (mis. wali anak di bawah umur)"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingBn(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 4: ESTATE CALCULATOR */}
      {activeTab === "estate-calculator" && (
        <div className="space-y-5">
          <T01KpiStrip
            items={[
              { label: "Harta Bruto", value: fmtIdr(store.grossEstateValue) },
              { label: "Sisa Setelah Utang & Biaya", value: fmtIdr(estateCalc.afterObligations) },
              {
                label: "Wasiat Efektif (Maks 1/3)",
                value: fmtIdr(estateCalc.effectiveWasiat),
                sublabel: `Batas 1/3: ${fmtIdr(estateCalc.maxWasiat)}`,
                tone: estateCalc.wasiatExceedsLimit ? "warning" : "default",
              },
              {
                label: "Harta Bersih Siap Bagi",
                value: fmtIdr(estateCalc.distributable),
                tone: "positive",
              },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Parameter Perhitungan Harta Peninggalan
              </h2>
              <div>
                <label className="text-[11px] text-muted-foreground">
                  Total Estimasi Harta Bruto (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.grossEstateValue || ""}
                  onChange={(e) =>
                    store.setEstateInputs({
                      grossEstateValue: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">
                  Estimasi Biaya Pemakaman &amp; Administrasi (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.funeralAndAdminCost || ""}
                  onChange={(e) =>
                    store.setEstateInputs({
                      funeralAndAdminCost: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">
                  Total Utang &amp; Pajak yang Harus Dilunasi (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.debtsToSettle || ""}
                  onChange={(e) =>
                    store.setEstateInputs({
                      debtsToSettle: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">
                  Rencana Wasiat / Wakaf Wasiat (Rp — dibatasi maks. 1/3 bersih)
                </label>
                <input
                  type="number"
                  min={0}
                  value={store.bequestWasiatAmount || ""}
                  onChange={(e) =>
                    store.setEstateInputs({
                      bequestWasiatAmount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Simulasi Pembagian ke Penerima Manfaat
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Total porsi tercatat: {estateCalc.totalSharePct}%
                </span>
              </div>
              {store.beneficiaries.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Belum ada penerima manfaat terdaftar. Tambahkan daftar penerima dan porsinya di tab Beneficiaries.
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {store.beneficiaries.map((b) => {
                    const nominal = Math.round((estateCalc.distributable * b.sharePct) / 100);
                    return (
                      <div key={b.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{b.fullName}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {b.relationship} · Porsi {b.sharePct}%
                          </p>
                        </div>
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {fmtIdr(nominal)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ESTATE GUIDE */}
      {activeTab === "estate-guide" && (
        <T26CoursePlayer
          lessons={ESTATE_GUIDE_LESSONS}
          completedIds={store.completedEstateGuideIds}
          onToggleComplete={store.toggleEstateGuideComplete}
        />
      )}

      {/* TAB 6: TRANSFER RECORDS */}
      {activeTab === "transfer-records" && (
        <T03MasterDetailShell
          items={filteredTransfers}
          selectedId={selectedTrId}
          onSelect={(id) => {
            setIsCreatingTr(false);
            setSelectedTrId(id);
          }}
          searchQuery={trSearch}
          onSearchChange={setTrSearch}
          searchPlaceholder="Cari nama aset, penerima, atau mekanisme transfer..."
          onNewClick={() => {
            setIsCreatingTr(true);
            setSelectedTrId(null);
          }}
          newLabel="Catat Transfer Aset"
          emptyTitle="Belum ada catatan transfer kekayaan"
          emptyDesc="Dokumentasikan hibah semasa hidup, balik nama properti, atau distribusi waris lengkap dengan nomor aktanya."
          renderRow={(t) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{t.assetName}</p>
                <p className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {t.mechanism} → {t.recipient} · {t.transferDate}
                </p>
              </div>
              <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                {fmtIdr(t.value)}
              </span>
            </div>
          )}
          renderInspector={(t) => (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-foreground">{t.assetName}</h3>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t.mechanism} kepada {t.recipient} · {t.transferDate}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 p-3 text-xs space-y-1">
                <p className="text-muted-foreground">Nilai Tercatat</p>
                <p className="text-base font-bold text-foreground tabular-nums">
                  {fmtIdr(t.value)}
                </p>
                <p className="text-muted-foreground pt-1">
                  Referensi Akta / Notaris: {t.deedRef || "-"}
                </p>
              </div>
              <div className="flex justify-end pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    store.deleteTransfer(t.id);
                    setSelectedTrId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" /> Hapus Catatan
                </button>
              </div>
            </div>
          )}
          isCreating={isCreatingTr}
          renderCreateForm={() => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!tAsset.trim()) return;
                const rec: TransferRecord = {
                  id: uid("tr"),
                  assetName: tAsset.trim(),
                  recipient: tRecip.trim() || "Penerima",
                  mechanism: tMech,
                  transferDate: tDate,
                  value: Math.max(0, Number(tVal) || 0),
                  deedRef: tDeed.trim(),
                };
                store.upsertTransfer(rec);
                setSelectedTrId(rec.id);
                setIsCreatingTr(false);
                setTAsset("");
                setTRecip("");
                setTVal("");
                setTDeed("");
              }}
            >
              <h3 className="text-sm font-semibold text-foreground">
                Catatan Transfer Kekayaan Baru
              </h3>
              <input
                value={tAsset}
                onChange={(e) => setTAsset(e.target.value)}
                placeholder="Nama aset yang dialihkan"
                required
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={tRecip}
                  onChange={(e) => setTRecip(e.target.value)}
                  placeholder="Nama penerima"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                />
                <select
                  value={tMech}
                  onChange={(e) => setTMech(e.target.value as TransferRecord["mechanism"])}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="Hibah">Hibah</option>
                  <option value="Wasiat">Wasiat</option>
                  <option value="Waris">Waris</option>
                  <option value="Balik Nama">Balik Nama</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={tDate}
                  onChange={(e) => setTDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={tVal}
                  onChange={(e) => setTVal(e.target.value)}
                  placeholder="Nilai tercatat (Rp)"
                  className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
                />
              </div>
              <input
                value={tDeed}
                onChange={(e) => setTDeed(e.target.value)}
                placeholder="No. Akta Notaris / PPAT / Bukti Transfer"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingTr(false)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        />
      )}

      {/* TAB 7: DISTRIBUTION PLANNER */}
      {activeTab === "distribution-planner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!dAsset.trim()) return;
              store.addDistribution({
                id: uid("dist"),
                assetName: dAsset.trim(),
                assetValue: Math.max(0, Number(dVal) || 0),
                assignedBeneficiary: dBen.trim() || "Ahli Waris",
                method: dMethod,
                notes: dNotes.trim(),
              });
              setDAsset("");
              setDVal("");
              setDBen("");
              setDNotes("");
              setNotice("Rencana distribusi aset ditambahkan.");
            }}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Tetapkan Alokasi Aset Spesifik
            </h2>
            <input
              value={dAsset}
              onChange={(e) => setDAsset(e.target.value)}
              placeholder="Nama aset spesifik (mis. Rumah, Saham, Emas)"
              required
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={dVal}
                onChange={(e) => setDVal(e.target.value)}
                placeholder="Estimasi nilai (Rp)"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs tabular-nums"
              />
              <input
                value={dBen}
                onChange={(e) => setDBen(e.target.value)}
                placeholder="Penerima manfaat"
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs"
              />
            </div>
            <select
              value={dMethod}
              onChange={(e) =>
                setDMethod(e.target.value as DistributionAllocation["method"])
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            >
              <option value="Penyerahan Langsung">Penyerahan Langsung</option>
              <option value="Likuidasi & Bagi Tunai">Likuidasi &amp; Bagi Tunai</option>
              <option value="Kepemilikan Bersama">Kepemilikan Bersama</option>
            </select>
            <textarea
              rows={2}
              value={dNotes}
              onChange={(e) => setDNotes(e.target.value)}
              placeholder="Instruksi eksekusi atau kompensasi penyeimbang"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-3.5" /> Tambah Rencana
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Peta Distribusi Aset ({store.distributions.length})
              </h2>
              <span className="text-xs font-semibold text-foreground tabular-nums">
                Total {fmtIdr(store.distributions.reduce((s, d) => s + d.assetValue, 0))}
              </span>
            </div>
            {store.distributions.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Belum ada rencana distribusi aset. Petakan aset spesifik ke penerima manfaat di panel kiri.
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {store.distributions.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {d.assetName} → {d.assignedBeneficiary}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.method} {d.notes ? `· ${d.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {fmtIdr(d.assetValue)}
                      </span>
                      <button
                        type="button"
                        onClick={() => store.deleteDistribution(d.id)}
                        className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Hapus rencana distribusi"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
