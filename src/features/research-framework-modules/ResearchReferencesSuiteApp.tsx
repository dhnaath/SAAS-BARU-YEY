import React, { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { ArrowLeft, Check, Copy, Download, Plus, Trash2 } from "lucide-react";
import {
  T03MasterDetailShell,
  T26CoursePlayer,
  type T26LessonItem,
  TemplateHeader,
} from "@/features/personal-life-modules/TemplatePrimitives";

export type ResearchReferencesSuiteTab =
  | "citation-source-registry"
  | "reference-curation-guide";

interface CitationRecord {
  id: string;
  authors: string;
  year: string;
  title: string;
  publication: string;
  sourceType: "Jurnal Ilmiah" | "Buku" | "Laporan Institusi" | "Regulasi / Kebijakan" | "Artikel Web";
  doiOrUrl: string;
  keyTakeaway: string;
}

interface ResearchReferencesSuiteState {
  citations: CitationRecord[];
  completedGuideIds: string[];

  upsertCitation: (c: CitationRecord) => void;
  deleteCitation: (id: string) => void;
  toggleGuideComplete: (id: string) => void;
}

const useResearchReferencesSuiteStore = create<ResearchReferencesSuiteState>()(
  persist(
    (set) => ({
      citations: [],
      completedGuideIds: [],

      upsertCitation: (c) =>
        set((s) => ({
          citations: s.citations.some((x) => x.id === c.id)
            ? s.citations.map((x) => (x.id === c.id ? c : x))
            : [c, ...s.citations],
        })),
      deleteCitation: (id) =>
        set((s) => ({ citations: s.citations.filter((x) => x.id !== id) })),
      toggleGuideComplete: (id) =>
        set((s) => ({
          completedGuideIds: s.completedGuideIds.includes(id)
            ? s.completedGuideIds.filter((x) => x !== id)
            : [...s.completedGuideIds, id],
        })),
    }),
    {
      name: "research_references_suite_v1",
      storage: createWorkspaceStorage(),
    }
  )
);

const CURATION_LESSONS: T26LessonItem[] = [
  {
    id: "cur-1",
    category: "Evaluasi Kredibilitas",
    title: "Uji CRAAP untuk Menyaring Sumber Referensi Primer",
    summary:
      "Evaluasi setiap referensi menggunakan 5 dimensi CRAAP: Currency (keterkinian), Relevance (relevansi), Authority (otoritas penulis/penerbit), Accuracy (dukungan bukti & peer-review), serta Purpose (tujuan objektif vs promosi).",
    takeaway:
      "Utamakan sumber primer (jurnal peer-reviewed, data statistik resmi, dokumen regulasi asli) dibandingkan ringkasan pihak ketiga.",
    steps: [
      "Periksa tahun terbit dan apakah data masih relevan dengan kondisi mutakhir.",
      "Verifikasi afiliasi penulis, dewan editor, atau badan statistik penerbit.",
      "Cocokkan angka statistik di artikel populer kembali ke publikasi aslinya.",
    ],
  },
  {
    id: "cur-2",
    category: "Organisasi Bibliografi",
    title: "Menjaga Metadata Sitasi Konsisten Sejak Hari Pertama",
    summary:
      "Kesalahan sitasi paling sering muncul karena metadata tidak lengkap saat mengumpulkan bahan bacaan. Catat penulis, tahun, judul lengkap, penerbit, dan DOI sejak pertama kali membaca.",
    takeaway:
      "Tambahkan satu kalimat intisari (key takeaway) pada setiap entri di Citation Registry agar mudah ditemukan kembali saat menulis.",
    steps: [
      "Catat entri sumber langsung ke tab Citation Registry setiap selesai membaca referensi penting.",
      "Gunakan tombol salin format APA untuk mempercepat penyusunan daftar pustaka.",
      "Tinjau ulang referensi sebelum publikasi untuk memastikan tidak ada tautan mati.",
    ],
  },
];

const TAB_META: Record<
  ResearchReferencesSuiteTab,
  { title: string; subtitle: string; templateCode: string }
> = {
  "citation-source-registry": {
    title: "Citation Registry",
    subtitle:
      "Registri bibliografi sumber primer terstruktur lengkap dengan pratinjau format sitasi APA siap salin.",
    templateCode: "T03 Collection & Master-Detail",
  },
  "reference-curation-guide": {
    title: "Reference Curation Guide",
    subtitle:
      "Pedoman kurasi kualitas referensi menggunakan metode CRAAP dan standar penataan metadata bibliografi.",
    templateCode: "T26 Learning & Guide Player",
  },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatApa(c: CitationRecord): string {
  const parts = [
    `${c.authors} (${c.year}).`,
    `${c.title}.`,
    c.publication ? `${c.publication}.` : "",
    c.doiOrUrl ? c.doiOrUrl : "",
  ].filter(Boolean);
  return parts.join(" ");
}

export interface ResearchReferencesSuiteAppProps {
  activeTab: ResearchReferencesSuiteTab;
  onChangeTab: (tab: ResearchReferencesSuiteTab) => void;
  onBackToHub: () => void;
}

export function ResearchReferencesSuiteApp({
  activeTab,
  onChangeTab,
  onBackToHub,
}: ResearchReferencesSuiteAppProps) {
  const store = useResearchReferencesSuiteStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [cSearch, setCSearch] = useState("");
  const [cTypeFilter, setCTypeFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("2026");
  const [title, setTitle] = useState("");
  const [pub, setPub] = useState("");
  const [sType, setSType] = useState<CitationRecord["sourceType"]>("Jurnal Ilmiah");
  const [doi, setDoi] = useState("");
  const [takeaway, setTakeaway] = useState("");

  const shellSections = useMemo(
    () => [
      {
        id: "citation-source-registry",
        label: `Citation Registry (${store.citations.length})`,
        active: activeTab === "citation-source-registry",
        onSelect: () => onChangeTab("citation-source-registry"),
      },
      {
        id: "reference-curation-guide",
        label: "Curation Guide",
        active: activeTab === "reference-curation-guide",
        onSelect: () => onChangeTab("reference-curation-guide"),
      },
    ],
    [activeTab, store.citations.length, onChangeTab]
  );

  useShellSections(shellSections);

  const navItems = useMemo(
    () => [
      { id: "citation-source-registry", label: "Citation Registry", count: store.citations.length },
      { id: "reference-curation-guide", label: "Curation Guide" },
    ],
    [store.citations.length]
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      citations: store.citations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-citation-registry-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredCitations = useMemo(() => {
    const q = cSearch.trim().toLowerCase();
    return store.citations.filter((c) => {
      if (cTypeFilter !== "ALL" && c.sourceType !== cTypeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.authors.toLowerCase().includes(q) ||
        c.publication.toLowerCase().includes(q)
      );
    });
  }, [store.citations, cSearch, cTypeFilter]);

  const heading = TAB_META[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 pt-3 pb-16 space-y-6">
      <ShellHeader>
        <HeaderNavPills
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id as ResearchReferencesSuiteTab)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0 gap-1"
        >
          <button
            type="button"
            onClick={onBackToHub}
            title="Kembali ke Research Foundations and Reference Frameworks"
            aria-label="Kembali ke Research Foundations and Reference Frameworks"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="Ekspor JSON Citation Registry"
            aria-label="Ekspor JSON Citation Registry"
            className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </ShellHeader>

      <TemplateHeader
        breadcrumb="Research & Frameworks · Reference Resources"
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

      {activeTab === "citation-source-registry" && (
        <T03MasterDetailShell
          items={filteredCitations}
          selectedId={selectedId}
          onSelect={(id) => {
            setIsCreating(false);
            setSelectedId(id);
          }}
          searchQuery={cSearch}
          onSearchChange={setCSearch}
          searchPlaceholder="Cari judul, penulis, atau penerbit..."
          filterSlot={
            <select
              value={cTypeFilter}
              onChange={(e) => setCTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="Jurnal Ilmiah">Jurnal Ilmiah</option>
              <option value="Buku">Buku</option>
              <option value="Laporan Institusi">Laporan Institusi</option>
              <option value="Regulasi / Kebijakan">Regulasi / Kebijakan</option>
              <option value="Artikel Web">Artikel Web</option>
            </select>
          }
          onNewClick={() => {
            setIsCreating(true);
            setSelectedId(null);
          }}
          newLabel="Tambah Referensi"
          emptyTitle="Belum ada entri sitasi tersimpan"
          emptyDesc="Daftarkan sumber primer (jurnal, buku, laporan resmi) agar format sitasi APA selalu siap disalin."
          renderRow={(c) => (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{c.title}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
                  {c.authors} ({c.year}) · {c.publication || c.sourceType}
                </p>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">{c.sourceType}</span>
            </div>
          )}
          renderInspector={(c) => {
            const apa = formatApa(c);
            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {c.sourceType} · {c.year}
                  </p>
                  <h3 className="text-lg font-bold text-foreground mt-0.5">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{c.authors}</p>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
                  <p className="text-[11px] font-semibold text-muted-foreground">Format Sitasi APA</p>
                  <p className="text-xs text-foreground leading-relaxed">{apa}</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(apa);
                      setCopiedId(c.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium hover:bg-muted cursor-pointer"
                  >
                    {copiedId === c.id ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copiedId === c.id ? "Tersalin" : "Salin APA"}
                  </button>
                </div>
                {c.keyTakeaway && (
                  <p className="text-xs text-foreground leading-relaxed">
                    <span className="text-muted-foreground">Intisari: </span>
                    {c.keyTakeaway}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    store.deleteCitation(c.id);
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  Hapus Referensi
                </button>
              </div>
            );
          }}
          isCreating={isCreating}
          renderCreateForm={() => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !authors.trim()) return;
                const item: CitationRecord = {
                  id: uid("cit"),
                  authors: authors.trim(),
                  year: year.trim() || "2026",
                  title: title.trim(),
                  publication: pub.trim(),
                  sourceType: sType,
                  doiOrUrl: doi.trim(),
                  keyTakeaway: takeaway.trim(),
                };
                store.upsertCitation(item);
                setAuthors("");
                setTitle("");
                setPub("");
                setDoi("");
                setTakeaway("");
                setIsCreating(false);
                setSelectedId(item.id);
                setNotice("Entri referensi baru berhasil disimpan.");
              }}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Tambah Referensi Bibliografi</h2>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs text-muted-foreground mb-1">Penulis (Belakang, Inisial)</label>
                  <input
                    type="text"
                    value={authors}
                    onChange={(e) => setAuthors(e.target.value)}
                    placeholder="Porter, M. E."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Tahun</label>
                  <input
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Judul Karya</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Jurnal / Penerbit</label>
                  <input
                    type="text"
                    value={pub}
                    onChange={(e) => setPub(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Jenis Sumber</label>
                  <select
                    value={sType}
                    onChange={(e) => setSType(e.target.value as CitationRecord["sourceType"])}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="Jurnal Ilmiah">Jurnal Ilmiah</option>
                    <option value="Buku">Buku</option>
                    <option value="Laporan Institusi">Laporan Institusi</option>
                    <option value="Regulasi / Kebijakan">Regulasi / Kebijakan</option>
                    <option value="Artikel Web">Artikel Web</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">DOI atau Tautan Resmi</label>
                <input
                  type="text"
                  value={doi}
                  onChange={(e) => setDoi(e.target.value)}
                  placeholder="https://doi.org/..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Intisari Utama</label>
                <textarea
                  rows={2}
                  value={takeaway}
                  onChange={(e) => setTakeaway(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" />
                  Simpan Referensi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-2.5 rounded-xl border border-border text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        />
      )}

      {activeTab === "reference-curation-guide" && (
        <T26CoursePlayer
          lessons={CURATION_LESSONS}
          completedIds={store.completedGuideIds}
          onToggleComplete={store.toggleGuideComplete}
        />
      )}
    </div>
  );
}
