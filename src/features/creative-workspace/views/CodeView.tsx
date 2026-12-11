import React, { useState, useEffect, useMemo } from "react";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "../legacySeedFingerprints";
import {
  Code as CodeIcon,
  Plus,
  Search,
  Copy,
  Check,
  Download,
  Trash2,
  Terminal,
  CheckCircle2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";

export interface CodeSnippet {
  id: string;
  title: string;
  language: "sql" | "python" | "typescript" | "bash" | "json";
  category: "Finansial" | "Analitik" | "API" | "DevOps" | "Database";
  client?: string;
  description: string;
  code: string;
  updatedAt: string;
}

const INITIAL_SNIPPETS: CodeSnippet[] = [];

export function CodeView() {
  const [snippets, setSnippets] = useState<CodeSnippet[]>(() => loadSanitizedLocalCollection<CodeSnippet>("aio_code_snippets_v1", LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.snippets));

  const [selectedId, setSelectedId] = useState<string>(snippets[0]?.id || "snip-1");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLang, setSelectedLang] = useState<string>("Semua");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form State for New/Edit Snippet
  const [formData, setFormData] = useState<Omit<CodeSnippet, "id" | "updatedAt">>({
    title: "",
    language: "sql",
    category: "Analitik",
    client: "",
    description: "",
    code: "",
  });

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("aio_code_snippets_v1", JSON.stringify(snippets));
    } catch (e) {
      console.error("Failed to save snippets", e);
    }
  }, [snippets]);

  const activeSnippet = useMemo(() => {
    return snippets.find((s) => s.id === selectedId) || snippets[0] || null;
  }, [snippets, selectedId]);

  const filteredSnippets = useMemo(() => {
    return snippets.filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.client && s.client.toLowerCase().includes(q)) ||
        s.code.toLowerCase().includes(q);
      const matchLang = selectedLang === "Semua" || s.language === selectedLang.toLowerCase();
      const matchCat = selectedCategory === "Semua" || s.category === selectedCategory;
      return matchSearch && matchLang && matchCat;
    });
  }, [snippets, searchQuery, selectedLang, selectedCategory]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: snippets.length,
      sql: snippets.filter((s) => s.language === "sql").length,
      python: snippets.filter((s) => s.language === "python").length,
      ts: snippets.filter((s) => s.language === "typescript").length,
    };
  }, [snippets]);

  // Copy code with feedback
  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Download code as file
  const handleDownload = (snippet: CodeSnippet) => {
    const extMap: Record<string, string> = {
      sql: "sql",
      python: "py",
      typescript: "ts",
      bash: "sh",
      json: "json",
    };
    const ext = extMap[snippet.language] || "txt";
    const blob = new Blob([snippet.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${snippet.title.replace(/[^a-zA-Z0-9_-]/g, "_")}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Delete snippet
  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm("Hapus snippet kode ini?")) {
      const updated = snippets.filter((s) => s.id !== id);
      setSnippets(updated);
      if (selectedId === id && updated.length > 0) {
        setSelectedId(updated[0].id);
      }
    }
  };

  // Submit new snippet
  const handleCreateSnippet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.code.trim()) {
      alert("Mohon isi judul dan kode snippet.");
      return;
    }

    const now = new Date();
    const formatted = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const newSnippet: CodeSnippet = {
      id: `snip-${Date.now()}`,
      ...formData,
      updatedAt: formatted,
    };

    setSnippets([newSnippet, ...snippets]);
    setSelectedId(newSnippet.id);
    setShowNewModal(false);
    setFormData({
      title: "",
      language: "sql",
      category: "Analitik",
      client: "",
      description: "",
      code: "",
    });
  };

  // Language badge styling helper
  const getLanguageColor = (lang: string) => {
    switch (lang.toLowerCase()) {
      case "sql":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200 dark:border-blue-900";
      case "python":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900";
      case "typescript":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200 dark:border-amber-900";
      case "bash":
        return "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400 border-purple-200 dark:border-purple-900";
      case "json":
        return "bg-muted text-foreground dark:bg-card dark:text-foreground border-border dark:border-border";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex flex-col space-y-5">
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  title: "",
                  language: "sql",
                  category: "Analitik",
                  client: "",
                  description: "",
                  code: "",
                });
                setShowNewModal(true);
              }}
              title="Snippet Baru"
              aria-label="Snippet Baru"
              aria-pressed={showNewModal}
              className={`group size-9 rounded-full aspect-square shrink-0 transition-colors cursor-pointer flex items-center justify-center ${
                showNewModal
                  ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Plus size={20} className="shrink-0 transition-transform duration-200 group-hover:rotate-90" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Header */}
      <div className="pb-3 border-b border-border/60 flex items-center gap-3 min-w-0">
        <div className="size-8 rounded-lg bg-muted/70 border border-border/60 flex items-center justify-center text-foreground/80 shrink-0">
          <CodeIcon className="size-4" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate leading-tight">
            Code Snippet Vault
          </h1>
          <p className="text-xs text-muted-foreground truncate mt-0.5 max-w-2xl">
            Penyimpanan skrip SQL, pemodelan Python, utilitas API, dan automasi teknis.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-muted-foreground font-medium">Total Snippet</span>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.total}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">Query SQL</span>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.sql}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Skrip Python</span>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.python}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">TypeScript / API</span>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.ts}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari snippet, query SQL, atau kata kunci (⌘K)..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-card border border-border text-foreground outline-hidden focus:border-indigo-500 placeholder:text-muted-foreground"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs">
            {["Semua", "SQL", "Python", "TypeScript", "Bash", "JSON"].map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLang(lang)}
                className={cn(
                  "px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap",
                  selectedLang === lang
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {lang}
              </button>
            ))}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-xs text-foreground outline-hidden"
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Analitik">Analitik</option>
            <option value="Finansial">Finansial</option>
            <option value="API">API</option>
            <option value="DevOps">DevOps</option>
            <option value="Database">Database</option>
          </select>
        </div>
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Snippets List (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col space-y-3 max-h-[750px] overflow-y-auto pr-1">
          {filteredSnippets.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border rounded-2xl bg-card">
              <Terminal size={32} className="text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">Snippet tidak ditemukan</p>
              <p className="text-xs text-muted-foreground mt-1">Coba ganti filter atau buat snippet baru.</p>
            </div>
          ) : (
            filteredSnippets.map((snippet) => {
              const isSelected = activeSnippet?.id === snippet.id;
              return (
                <div
                  key={snippet.id}
                  onClick={() => {
                    setSelectedId(snippet.id);
                    setIsEditing(false);
                  }}
                  className={cn(
                    "p-4 rounded-2xl border transition-all cursor-pointer text-left relative",
                    isSelected
                      ? "bg-card border-indigo-500 shadow-sm ring-1 ring-indigo-500/20"
                      : "bg-card/70 hover:bg-card border-border hover:border-border/90"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={cn(
                        "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md border",
                        getLanguageColor(snippet.language)
                      )}
                    >
                      {snippet.language}
                    </span>

                    <span className="text-[11px] text-muted-foreground font-medium">
                      {snippet.category}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-foreground line-clamp-1">
                    {snippet.title}
                  </h3>

                  {snippet.client && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1">
                      <User size={11} />
                      <span className="line-clamp-1">{snippet.client}</span>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                    {snippet.description}
                  </p>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/50 text-[11px] text-muted-foreground">
                    <span>{snippet.code.split("\n").length} baris</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(snippet.code, snippet.id);
                      }}
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                    >
                      {copiedId === snippet.id ? (
                        <>
                          <Check size={12} className="text-emerald-500" />
                          <span className="text-emerald-600">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Salin Cepat</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side: Active Snippet Code Inspector & Runner (7 Cols) */}
        <div className="lg:col-span-7 bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col">
          {activeSnippet ? (
            <>
              {/* Inspector Header */}
              <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={cn(
                        "text-[11px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md border",
                        getLanguageColor(activeSnippet.language)
                      )}
                    >
                      {activeSnippet.language}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium">
                      {activeSnippet.category}
                    </span>
                    {activeSnippet.client && (
                      <span className="text-xs text-muted-foreground/80 font-medium">
                        • {activeSnippet.client}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-foreground">{activeSnippet.title}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{activeSnippet.description}</p>
                </div>

                {/* Header Action Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(activeSnippet.code, activeSnippet.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                  >
                    {copiedId === activeSnippet.id ? (
                      <>
                        <Check size={14} className="text-emerald-300" />
                        <span>Tersalin ke Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Salin Kode</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDownload(activeSnippet)}
                    title="Unduh file kode"
                    className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground transition-colors"
                  >
                    <Download size={15} />
                  </button>

                  <button
                    onClick={() => handleDelete(activeSnippet.id)}
                    title="Hapus snippet"
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Code Container with Line Numbers */}
              <div className="relative bg-background text-foreground p-4 sm:p-5 overflow-x-auto font-mono text-xs sm:text-sm leading-relaxed max-h-[580px] overflow-y-auto">
                <div className="flex">
                  {/* Line Number Column */}
                  <div className="select-none text-muted-foreground pr-4 text-right border-r border-border shrink-0 font-mono text-xs">
                    {activeSnippet.code.split("\n").map((_, i) => (
                      <div key={i} className="leading-6">
                        {i + 1}
                      </div>
                    ))}
                  </div>

                  {/* Code Body Column */}
                  <pre className="pl-4 overflow-x-auto whitespace-pre font-mono text-xs sm:text-sm leading-6 flex-1">
                    <code>
                      {activeSnippet.code.split("\n").map((line, i) => {
                        // Parameter highlight {{EXAMPLE}}
                        if (line.includes("{{") && line.includes("}}")) {
                          return (
                            <div key={i} className="bg-amber-950/30 px-1 rounded-sm">
                              {line}
                            </div>
                          );
                        }
                        // Comments highlight
                        if (line.trim().startsWith("--") || line.trim().startsWith("#") || line.trim().startsWith("//")) {
                          return (
                            <div key={i} className="text-muted-foreground italic">
                              {line}
                            </div>
                          );
                        }
                        return <div key={i}>{line}</div>;
                      })}
                    </code>
                  </pre>
                </div>
              </div>

              {/* Footer bar */}
              <div className="px-5 py-3 border-t border-border bg-muted/10 flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="font-mono">{activeSnippet.code.length} karakter</span>
                  <span>•</span>
                  <span>Diperbarui: {activeSnippet.updatedAt}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                  <CheckCircle2 size={13} />
                  <span>Format Terverifikasi</span>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <CodeIcon size={36} className="mx-auto mb-2 opacity-50" />
              <p>Pilih snippet di panel kiri untuk melihat kode</p>
            </div>
          )}
        </div>
      </div>

      {/* New Snippet Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <CodeIcon size={20} className="text-indigo-600" />
                <h3 className="text-lg font-bold text-foreground">Tambah Snippet Kode Baru</h3>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-medium"
              >
                Tutup ✕
              </button>
            </div>

            <form onSubmit={handleCreateSnippet} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Judul Snippet *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="misal: Query Retensi Cohort 90 Hari"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Bahasa *
                  </label>
                  <select
                    value={formData.language}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        language: e.target.value as CodeSnippet["language"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground outline-hidden focus:border-indigo-500"
                  >
                    <option value="sql">SQL</option>
                    <option value="python">Python</option>
                    <option value="typescript">TypeScript</option>
                    <option value="bash">Bash / Shell</option>
                    <option value="json">JSON</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Kategori
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category: e.target.value as CodeSnippet["category"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground outline-hidden focus:border-indigo-500"
                  >
                    <option value="Analitik">Analitik</option>
                    <option value="Finansial">Finansial</option>
                    <option value="API">API</option>
                    <option value="DevOps">DevOps</option>
                    <option value="Database">Database</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Nama Klien / Proyek (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.client || ""}
                    onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                    placeholder="misal: PT Bank Mandiri Syariah"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Deskripsi Fungsi Singkat
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Kegunaan snippet ini dalam proyek atau analisis..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Kode Sumber *
                </label>
                <textarea
                  required
                  rows={8}
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Tempel atau ketik kode di sini..."
                  className="w-full p-3 font-mono text-xs rounded-xl bg-background text-foreground border border-border outline-hidden focus:border-indigo-500 leading-relaxed resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-border hover:bg-muted text-foreground"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
                >
                  Simpan Snippet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
