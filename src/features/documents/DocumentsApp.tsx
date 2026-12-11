import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Database,
  Download,
  Eye,
  FilePlus2,
  FilterX,
  LayoutTemplate,
  RotateCcw,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { getCurrentSession } from "@/core/session";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_FOLDERS,
  DOCUMENT_TEMPLATES,
  buildTemplateContent,
  useDocumentsStore,
} from "./store";
import {
  Activity,
  Comment,
  ConfidentialityLevel,
  DocumentDataMode,
  DocumentItem,
  DocumentSortBy,
  DocumentStatus,
  DocumentTemplate,
  DocumentVersion,
  DocumentsBundle,
  ReviewAssignment,
} from "./types";
import {
  CONFIDENTIALITY_OPTIONS,
  createDocumentsSimulationBundle,
  sortDocuments,
} from "./documentManagerUtils";
import { DocumentTablePane } from "./components/DocumentTablePane";
import { DocumentInspectorPane } from "./components/DocumentInspectorPane";
import { CreateDocumentModal } from "./components/CreateDocumentModal";
import { DocumentTemplatesModal } from "./components/DocumentTemplatesModal";

type SegmentKey = "active" | "draft" | "review" | "published" | "archived";

export function DocumentsApp() {
  const localStore = useDocumentsStore();

  // Dual Data Mode: "local" (default empty persisted store) vs "simulation" (ephemeral in-memory)
  const [dataMode, setDataMode] = useState<DocumentDataMode>("local");
  const [simBundle, setSimBundle] = useState<DocumentsBundle>(() =>
    createDocumentsSimulationBundle()
  );

  // T03 Search / Filter / Sort / Selection state (preserved when closing Inspector)
  const [segment, setSegment] = useState<SegmentKey>("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [confidentialityFilter, setConfidentialityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<DocumentSortBy>("updated_desc");

  const [selectedDocIdLocal, setSelectedDocIdLocal] = useState<string | null>(null);
  const [selectedDocIdSim, setSelectedDocIdSim] = useState<string | null>(
    () => simBundle.documents[0]?.id ?? null
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  // Modals & notices
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const isSimulation = dataMode === "simulation";
  const selectedDocId = isSimulation ? selectedDocIdSim : selectedDocIdLocal;
  const setSelectedDocId = useCallback(
    (id: string | null) => {
      if (isSimulation) setSelectedDocIdSim(id);
      else setSelectedDocIdLocal(id);
    },
    [isSimulation]
  );

  const documents = isSimulation ? simBundle.documents : localStore.documents;
  const versions = isSimulation ? simBundle.versions : localStore.versions;
  const assignments = isSimulation
    ? simBundle.assignments
    : localStore.assignments;
  const comments = isSimulation ? simBundle.comments : localStore.comments;
  const activities = isSimulation ? simBundle.activities : localStore.activities;
  const categories =
    localStore.categories.length > 0
      ? localStore.categories
      : DEFAULT_CATEGORIES;
  const folders =
    localStore.folders.length > 0 ? localStore.folders : DEFAULT_FOLDERS;
  const templates =
    localStore.templates.length > 0 ? localStore.templates : DOCUMENT_TEMPLATES;

  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3600);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  // Real computed segment counts (never fabricated)
  const counts = useMemo(() => {
    let active = 0;
    let draft = 0;
    let review = 0;
    let published = 0;
    let archived = 0;
    for (const d of documents) {
      if (d.status === "Archived") {
        archived += 1;
      } else {
        active += 1;
        if (d.status === "Draft" || d.status === "Rejected") draft += 1;
        if (d.status === "In Review") review += 1;
        if (d.status === "Published") published += 1;
      }
    }
    return { active, draft, review, published, archived };
  }, [documents]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    confidentialityFilter !== "all" ||
    segment !== "active";

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = documents.filter((doc) => {
      if (segment === "archived") {
        if (doc.status !== "Archived") return false;
      } else {
        if (doc.status === "Archived") return false;
        if (
          segment === "draft" &&
          doc.status !== "Draft" &&
          doc.status !== "Rejected"
        ) {
          return false;
        }
        if (segment === "review" && doc.status !== "In Review") return false;
        if (segment === "published" && doc.status !== "Published") return false;
      }

      if (categoryFilter !== "all" && doc.documentType !== categoryFilter) {
        return false;
      }
      if (
        confidentialityFilter !== "all" &&
        doc.confidentiality !== confidentialityFilter
      ) {
        return false;
      }
      if (!q) return true;

      return (
        doc.title.toLowerCase().includes(q) ||
        (doc.description || "").toLowerCase().includes(q) ||
        (doc.metadata.documentNumber || "").toLowerCase().includes(q) ||
        (doc.metadata.department || "").toLowerCase().includes(q) ||
        doc.ownerName.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return sortDocuments(matched, sortBy);
  }, [
    documents,
    segment,
    categoryFilter,
    confidentialityFilter,
    searchQuery,
    sortBy,
  ]);

  const currentDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? null,
    [documents, selectedDocId]
  );

  const currentVersion = useMemo(
    () =>
      currentDoc
        ? versions.find((v) => v.id === currentDoc.currentVersionId) ?? null
        : null,
    [currentDoc, versions]
  );

  const currentDocVersions = useMemo(
    () =>
      currentDoc
        ? versions.filter((v) => v.documentId === currentDoc.id)
        : [],
    [currentDoc, versions]
  );

  const currentDocAssignments = useMemo(
    () =>
      currentDoc
        ? assignments.filter((a) => a.documentId === currentDoc.id)
        : [],
    [currentDoc, assignments]
  );

  const currentDocComments = useMemo(
    () =>
      currentDoc
        ? comments.filter((c) => c.documentId === currentDoc.id)
        : [],
    [currentDoc, comments]
  );

  const currentDocActivities = useMemo(
    () =>
      currentDoc
        ? activities.filter((a) => a.documentId === currentDoc.id)
        : [],
    [currentDoc, activities]
  );

  // Unified CRUD / lifecycle dispatchers (local persisted store OR ephemeral simulation state)
  const handleCreateDocument = useCallback(
    (input: {
      title: string;
      description?: string;
      documentType?: string;
      folderId?: string;
      tags?: string[];
      confidentiality?: ConfidentialityLevel;
      documentNumber?: string;
      department?: string;
      content?: string;
      effectiveDate?: string;
      expiryDate?: string;
    }) => {
      if (!isSimulation) {
        const created = localStore.createDocument(input);
        setSelectedDocIdLocal(created.id);
        setSegment("active");
        flashNotice(`Dokumen "${created.title}" disimpan secara lokal.`);
        return;
      }

      const nowISO = new Date().toISOString();
      const actor = getCurrentSession()?.name || "Pengguna Aktif";
      const docId = `sim-doc-${Date.now()}`;
      const verId = `sim-ver-${docId}-01`;

      const newVer: DocumentVersion = {
        id: verId,
        documentId: docId,
        versionNumber: "0.1",
        content:
          input.content || "## 1. Ringkasan\nTulis konten draf di sini...\n",
        status: "draft",
        changeSummary: "Draf awal dibuat (simulasi)",
        createdBy: actor,
        createdAt: nowISO,
      };

      const newDoc: DocumentItem = {
        id: docId,
        title: input.title.trim(),
        description: input.description?.trim(),
        documentType: input.documentType || categories[0]?.id,
        status: "Draft",
        currentVersionId: verId,
        ownerId: "sim-user",
        ownerName: actor,
        folderId: input.folderId || folders[0]?.id,
        tags: input.tags || ["Internal"],
        metadata: {
          author: actor,
          department: input.department || "Operasional",
          documentNumber:
            input.documentNumber ||
            `DOC/${new Date().getFullYear()}/SIM-${Math.floor(100 + Math.random() * 900)}`,
          confidentiality: input.confidentiality || "Internal",
          effectiveDate: input.effectiveDate,
          expiryDate: input.expiryDate,
        },
        effectiveDate: input.effectiveDate,
        expiryDate: input.expiryDate,
        confidentiality: input.confidentiality || "Internal",
        createdAt: nowISO,
        updatedAt: nowISO,
      };

      const act: Activity = {
        id: `sim-act-${Date.now()}`,
        documentId: docId,
        type: "created",
        description: `Membuat dokumen baru: "${newDoc.title}" (v0.1 Draft).`,
        createdAt: nowISO,
      };

      setSimBundle((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
        versions: [newVer, ...prev.versions],
        activities: [act, ...prev.activities],
      }));
      setSelectedDocIdSim(docId);
      setSegment("active");
      flashNotice(`Dokumen "${newDoc.title}" ditambahkan ke memori simulasi.`);
    },
    [isSimulation, localStore, categories, folders, flashNotice]
  );

  const handleApplyTemplate = useCallback(
    (tpl: DocumentTemplate) => {
      handleCreateDocument({
        title: tpl.title,
        description: tpl.description,
        documentType: tpl.documentType,
        confidentiality: tpl.suggestedConfidentiality,
        tags: tpl.tags,
        content: buildTemplateContent(tpl.defaultSections),
      });
    },
    [handleCreateDocument]
  );

  const handleUpdateDocument = useCallback(
    (id: string, updates: Partial<DocumentItem>, content?: string) => {
      if (!isSimulation) {
        localStore.updateDocument(id, updates, content);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => {
        const doc = prev.documents.find((d) => d.id === id);
        if (!doc || (doc.status !== "Draft" && doc.status !== "Rejected")) {
          return prev;
        }
        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === id ? { ...d, ...updates, updatedAt: nowISO } : d
          ),
          versions:
            content !== undefined && doc.currentVersionId
              ? prev.versions.map((v) =>
                  v.id === doc.currentVersionId ? { ...v, content } : v
                )
              : prev.versions,
        };
      });
    },
    [isSimulation, localStore]
  );

  const handleSubmitForReview = useCallback(
    (docId: string, reviewerName: string, role: "reviewer" | "approver") => {
      if (!isSimulation) {
        localStore.submitForReview(docId, reviewerName, role);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => {
        const doc = prev.documents.find((d) => d.id === docId);
        if (!doc || (doc.status !== "Draft" && doc.status !== "Rejected")) {
          return prev;
        }
        const asg: ReviewAssignment = {
          id: `sim-asg-${Date.now()}`,
          documentId: docId,
          versionId: doc.currentVersionId || "",
          reviewerId: `sim-rev-${Date.now()}`,
          reviewerName,
          role,
          status: "pending",
        };
        const act: Activity = {
          id: `sim-act-${Date.now()}`,
          documentId: docId,
          type: "submitted_review",
          description: `Diajukan untuk peninjauan kepada ${reviewerName} (${role.toUpperCase()}).`,
          createdAt: nowISO,
        };
        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId
              ? { ...d, status: "In Review" as DocumentStatus, updatedAt: nowISO }
              : d
          ),
          assignments: [asg, ...prev.assignments],
          activities: [act, ...prev.activities],
        };
      });
    },
    [isSimulation, localStore]
  );

  const handleApprove = useCallback(
    (docId: string, approverName: string, comment?: string) => {
      if (!isSimulation) {
        localStore.approveDocument(docId, approverName, comment);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? { ...d, status: "Approved" as DocumentStatus, updatedAt: nowISO }
            : d
        ),
        assignments: prev.assignments.map((a) =>
          a.documentId === docId && a.status === "pending"
            ? {
                ...a,
                status: "approved" as const,
                comment: comment || "Disetujui",
                respondedAt: nowISO,
              }
            : a
        ),
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            documentId: docId,
            type: "approved",
            description: `Dokumen disetujui oleh ${approverName}.`,
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      }));
    },
    [isSimulation, localStore]
  );

  const handleReject = useCallback(
    (
      docId: string,
      reviewerName: string,
      reason: string
    ): { success: boolean; message?: string } => {
      if (!reason.trim()) {
        return {
          success: false,
          message: "Alasan penolakan wajib diisi sebelum mengembalikan ke Draft.",
        };
      }
      if (!isSimulation) {
        return localStore.rejectDocument(docId, reviewerName, reason);
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? { ...d, status: "Draft" as DocumentStatus, updatedAt: nowISO }
            : d
        ),
        assignments: prev.assignments.map((a) =>
          a.documentId === docId && a.status === "pending"
            ? {
                ...a,
                status: "rejected" as const,
                comment: reason.trim(),
                respondedAt: nowISO,
              }
            : a
        ),
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            documentId: docId,
            type: "rejected",
            description: `Dokumen ditolak oleh ${reviewerName}. Alasan: "${reason.trim()}".`,
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      }));
      return { success: true };
    },
    [isSimulation, localStore]
  );

  const handlePublish = useCallback(
    (docId: string) => {
      if (!isSimulation) {
        localStore.publishDocument(docId);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => {
        const doc = prev.documents.find((d) => d.id === docId);
        if (!doc) return prev;
        const curVer = prev.versions.find((v) => v.id === doc.currentVersionId);
        const nextVerNum = curVer?.versionNumber.startsWith("0.")
          ? "1.0"
          : curVer?.versionNumber || "1.0";
        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId
              ? {
                  ...d,
                  status: "Published" as DocumentStatus,
                  publishedAt: nowISO,
                  updatedAt: nowISO,
                }
              : d
          ),
          versions: prev.versions.map((v) => {
            if (v.documentId !== docId) return v;
            if (v.id === doc.currentVersionId) {
              return {
                ...v,
                versionNumber: nextVerNum,
                status: "published" as const,
                publishedAt: nowISO,
              };
            }
            if (v.status === "published") {
              return { ...v, status: "superseded" as const };
            }
            return v;
          }),
          activities: [
            {
              id: `sim-act-${Date.now()}`,
              documentId: docId,
              type: "published",
              description: `Dokumen versi ${nextVerNum} dipublikasikan secara resmi.`,
              createdAt: nowISO,
            },
            ...prev.activities,
          ],
        };
      });
    },
    [isSimulation, localStore]
  );

  const handleRevise = useCallback(
    (docId: string, isMajor: boolean, summary: string) => {
      if (!isSimulation) {
        localStore.reviseDocument(docId, isMajor, summary);
        return;
      }
      const nowISO = new Date().toISOString();
      const actor = getCurrentSession()?.name || "Pengguna Aktif";
      setSimBundle((prev) => {
        const doc = prev.documents.find((d) => d.id === docId);
        if (!doc) return prev;
        const curVer = prev.versions.find((v) => v.id === doc.currentVersionId);
        const [maj = 1, min = 0] = (curVer?.versionNumber || "1.0")
          .split(".")
          .map((n) => parseInt(n, 10) || 0);
        const nextNum = isMajor ? `${maj + 1}.0` : `${maj}.${min + 1}`;
        const newVerId = `sim-ver-${docId}-${nextNum.replace(".", "")}-${Date.now()}`;
        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId
              ? {
                  ...d,
                  status: "Draft" as DocumentStatus,
                  currentVersionId: newVerId,
                  updatedAt: nowISO,
                }
              : d
          ),
          versions: [
            {
              id: newVerId,
              documentId: docId,
              versionNumber: nextNum,
              content: curVer?.content || "",
              status: "draft",
              changeSummary: summary,
              createdBy: actor,
              createdAt: nowISO,
            },
            ...prev.versions,
          ],
          activities: [
            {
              id: `sim-act-${Date.now()}`,
              documentId: docId,
              type: "revised",
              description: `Memulai draf revisi v${nextNum}: ${summary}.`,
              createdAt: nowISO,
            },
            ...prev.activities,
          ],
        };
      });
    },
    [isSimulation, localStore]
  );

  const handleDuplicate = useCallback(
    (docId: string) => {
      if (!isSimulation) {
        localStore.duplicateDocument(docId);
        return;
      }
      const nowISO = new Date().toISOString();
      const actor = getCurrentSession()?.name || "Pengguna Aktif";
      setSimBundle((prev) => {
        const target = prev.documents.find((d) => d.id === docId);
        if (!target) return prev;
        const targetVer = prev.versions.find(
          (v) => v.id === target.currentVersionId
        );
        const newDocId = `sim-doc-${Date.now()}`;
        const newVerId = `sim-ver-${newDocId}-01`;
        return {
          ...prev,
          documents: [
            {
              ...target,
              id: newDocId,
              title: `${target.title} (Salinan)`,
              status: "Draft",
              currentVersionId: newVerId,
              createdAt: nowISO,
              updatedAt: nowISO,
              publishedAt: undefined,
              archivedAt: undefined,
            },
            ...prev.documents,
          ],
          versions: [
            {
              id: newVerId,
              documentId: newDocId,
              versionNumber: "0.1",
              content: targetVer?.content || "",
              status: "draft",
              changeSummary: `Salinan dari ${target.title}`,
              createdBy: actor,
              createdAt: nowISO,
            },
            ...prev.versions,
          ],
          activities: [
            {
              id: `sim-act-${Date.now()}`,
              documentId: newDocId,
              type: "created",
              description: `Menduplikasi dokumen dari "${target.title}".`,
              createdAt: nowISO,
            },
            ...prev.activities,
          ],
        };
      });
    },
    [isSimulation, localStore]
  );

  const handleArchive = useCallback(
    (docId: string) => {
      if (!isSimulation) {
        localStore.archiveDocument(docId);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? {
                ...d,
                status: "Archived" as DocumentStatus,
                archivedAt: nowISO,
                updatedAt: nowISO,
              }
            : d
        ),
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            documentId: docId,
            type: "archived",
            description: "Memindahkan dokumen ke arsip.",
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      }));
    },
    [isSimulation, localStore]
  );

  const handleRestore = useCallback(
    (docId: string) => {
      if (!isSimulation) {
        localStore.restoreDocument(docId);
        return;
      }
      const nowISO = new Date().toISOString();
      setSimBundle((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? {
                ...d,
                status: d.publishedAt
                  ? ("Published" as DocumentStatus)
                  : ("Draft" as DocumentStatus),
                archivedAt: undefined,
                updatedAt: nowISO,
              }
            : d
        ),
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            documentId: docId,
            type: "restored",
            description: "Memulihkan dokumen dari arsip.",
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      }));
    },
    [isSimulation, localStore]
  );

  const handleDelete = useCallback(
    (docId: string): { success: boolean; message?: string } => {
      if (!isSimulation) {
        const res = localStore.deleteDocument(docId);
        if (res.success && selectedDocIdLocal === docId) {
          setSelectedDocIdLocal(null);
        }
        return res;
      }
      const target = simBundle.documents.find((d) => d.id === docId);
      if (!target) return { success: false, message: "Dokumen tidak ditemukan." };
      if (target.status === "Published" || target.publishedAt) {
        return {
          success: false,
          message:
            "Dokumen yang pernah dipublikasikan tidak dapat dihapus permanen. Gunakan Arsip.",
        };
      }
      setSimBundle((prev) => ({
        documents: prev.documents.filter((d) => d.id !== docId),
        versions: prev.versions.filter((v) => v.documentId !== docId),
        assignments: prev.assignments.filter((a) => a.documentId !== docId),
        comments: prev.comments.filter((c) => c.documentId !== docId),
        activities: prev.activities.filter((a) => a.documentId !== docId),
      }));
      if (selectedDocIdSim === docId) setSelectedDocIdSim(null);
      return { success: true };
    },
    [isSimulation, localStore, selectedDocIdLocal, selectedDocIdSim, simBundle.documents]
  );

  const handleAddComment = useCallback(
    (docId: string, content: string, versionId?: string) => {
      if (!isSimulation) {
        localStore.addComment(docId, content, versionId);
        return;
      }
      const nowISO = new Date().toISOString();
      const actor = getCurrentSession()?.name || "Pengguna Aktif";
      const newCmt: Comment = {
        id: `sim-cmt-${Date.now()}`,
        documentId: docId,
        versionId,
        userId: "sim-user",
        userName: actor,
        content,
        createdAt: nowISO,
      };
      setSimBundle((prev) => ({
        ...prev,
        comments: [newCmt, ...prev.comments],
        activities: [
          {
            id: `sim-act-${Date.now()}`,
            documentId: docId,
            type: "comment_added",
            description: `Menambahkan catatan: "${content.slice(0, 48)}"`,
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      }));
    },
    [isSimulation, localStore]
  );

  // Bulk & Export actions
  const handleToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleCheckAll = useCallback(() => {
    const visibleIds = filteredDocuments.map((d) => d.id);
    const allChecked =
      visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    setCheckedIds(allChecked ? [] : visibleIds);
  }, [filteredDocuments, checkedIds]);

  const handleBulkArchive = useCallback(() => {
    checkedIds.forEach((id) => handleArchive(id));
    flashNotice(`${checkedIds.length} dokumen dipindahkan ke arsip.`);
    setCheckedIds([]);
  }, [checkedIds, handleArchive, flashNotice]);

  const exportDocsJson = useCallback(
    (docsToExport: DocumentItem[]) => {
      const payload = docsToExport.map((d) => ({
        ...d,
        activeVersion: versions.find((v) => v.id === d.currentVersionId) ?? null,
      }));
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `documents-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flashNotice(`Mengekspor ${docsToExport.length} dokumen ke JSON.`);
    },
    [versions, flashNotice]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setCategoryFilter("all");
    setConfidentialityFilter("all");
    setSegment("active");
    setSortBy("updated_desc");
  }, []);

  const handleResetSimulation = useCallback(() => {
    const fresh = createDocumentsSimulationBundle();
    setSimBundle(fresh);
    setSelectedDocIdSim(fresh.documents[0]?.id ?? null);
    setCheckedIds([]);
    flashNotice("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  }, [flashNotice]);

  // Register AppShell sections
  useShellSections([
    {
      id: "doc-active",
      label: `Aktif (${counts.active})`,
      active: segment === "active",
      onSelect: () => setSegment("active"),
    },
    {
      id: "doc-draft",
      label: `Draft (${counts.draft})`,
      active: segment === "draft",
      onSelect: () => setSegment("draft"),
    },
    {
      id: "doc-review",
      label: `In Review (${counts.review})`,
      active: segment === "review",
      onSelect: () => setSegment("review"),
    },
    {
      id: "doc-published",
      label: `Dipublikasikan (${counts.published})`,
      active: segment === "published",
      onSelect: () => setSegment("published"),
    },
    {
      id: "doc-archived",
      label: `Arsip (${counts.archived})`,
      active: segment === "archived",
      onSelect: () => setSegment("archived"),
    },
  ]);

  return (
    <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
      {/* Floating ShellHeader Icon Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="inline-flex items-center gap-1 h-[46px] p-1 rounded-full liquid-glass-header-pill"
        >
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            title="Tambah dokumen baru"
            aria-label="Tambah dokumen baru"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            title="Katalog template dokumen"
            aria-label="Katalog template dokumen"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <LayoutTemplate className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => exportDocsJson(filteredDocuments)}
            title="Ekspor daftar dokumen (JSON)"
            aria-label="Ekspor daftar dokumen (JSON)"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </ShellHeader>

      {/* T03 Header */}
      <header className="shrink-0 border-b border-border bg-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h1 className="text-base font-semibold tracking-tight text-foreground whitespace-nowrap">
              Document Manager
            </h1>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {isSimulation
                ? "Pratinjau Simulasi di memori · tidak menulis ke penyimpanan lokal"
                : "Tersimpan secara lokal di browser ini · belum tersinkron ke server"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Dual Data Mode Switcher */}
          <div
            role="group"
            aria-label="Mode sumber data dokumen"
            className="inline-flex items-center p-0.5 rounded-lg border border-border bg-muted/50"
          >
            <button
              type="button"
              onClick={() => {
                setDataMode("local");
                setCheckedIds([]);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                !isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              Data Lokal
            </button>
            <button
              type="button"
              onClick={() => {
                setDataMode("simulation");
                setCheckedIds([]);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              Pratinjau Simulasi
            </button>
          </div>

          {isSimulation && (
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Simulasi
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            Template
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Tambah Dokumen
          </button>
        </div>
      </header>

      {/* Inline Status Notice */}
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="shrink-0 px-5 py-2 border-b border-border bg-muted/40 text-xs text-foreground flex items-center justify-between gap-2"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
          >
            Tutup
          </button>
        </div>
      )}

      {/* T03 Search / Filter / Sort Toolbar */}
      <div className="shrink-0 border-b border-border bg-card/70 px-5 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Status Segments */}
          <div
            role="tablist"
            aria-label="Filter status dokumen"
            className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-muted/60"
          >
            {(
              [
                { id: "active", label: "Semua Aktif", count: counts.active },
                { id: "draft", label: "Draft", count: counts.draft },
                { id: "review", label: "In Review", count: counts.review },
                {
                  id: "published",
                  label: "Dipublikasikan",
                  count: counts.published,
                },
                { id: "archived", label: "Arsip", count: counts.archived },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={segment === item.id}
                onClick={() => setSegment(item.id)}
                className={cn(
                  "h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums",
                  segment === item.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>

          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            Menampilkan {filteredDocuments.length} dari {documents.length} dokumen
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, nomor dokumen, divisi, pemilik, atau tag..."
              aria-label="Cari dokumen"
              className="w-full h-8 rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori dokumen"
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={confidentialityFilter}
            onChange={(e) => setConfidentialityFilter(e.target.value)}
            aria-label="Filter kerahasiaan"
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
          >
            <option value="all">Semua Kerahasiaan</option>
            {CONFIDENTIALITY_OPTIONS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as DocumentSortBy)}
            aria-label="Urutkan dokumen"
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
          >
            <option value="updated_desc">Urutkan: Terbaru</option>
            <option value="title_asc">Urutkan: Judul A–Z</option>
            <option value="number_asc">Urutkan: Nomor Dokumen</option>
            <option value="expiry_asc">Urutkan: Kedaluwarsa Terdekat</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
            >
              <FilterX className="w-3.5 h-3.5" />
              Hapus Filter
            </button>
          )}
        </div>
      </div>

      {/* T03 Master Table + Optional Side Inspector */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Master Collection List/Table (hidden on mobile when Inspector is open) */}
        <div
          className={cn(
            "flex-1 min-w-0 min-h-0 flex flex-col",
            currentDoc ? "hidden lg:flex" : "flex"
          )}
        >
          <DocumentTablePane
            documents={filteredDocuments}
            totalCollectionCount={documents.length}
            versions={versions}
            categories={categories}
            selectedDocId={selectedDocId}
            checkedIds={checkedIds}
            isSimulation={isSimulation}
            hasActiveFilters={hasActiveFilters}
            onSelectDoc={(id) => setSelectedDocId(id)}
            onToggleCheck={handleToggleCheck}
            onToggleCheckAll={handleToggleCheckAll}
            onClearChecked={() => setCheckedIds([])}
            onBulkArchive={handleBulkArchive}
            onBulkExportJson={() =>
              exportDocsJson(
                documents.filter((d) => checkedIds.includes(d.id))
              )
            }
            onResetFilters={handleResetFilters}
            onOpenCreate={() => setIsCreateOpen(true)}
            onOpenTemplates={() => setIsTemplatesOpen(true)}
            onSwitchToSimulation={() => {
              setDataMode("simulation");
              setCheckedIds([]);
            }}
          />
        </div>

        {/* Optional Side Inspector (440px on lg+, full-screen on mobile) */}
        {currentDoc && (
          <div className="w-full lg:w-[440px] shrink-0 min-h-0 flex flex-col">
            <DocumentInspectorPane
              doc={currentDoc}
              currentVersion={currentVersion}
              docVersions={currentDocVersions}
              docAssignments={currentDocAssignments}
              docComments={currentDocComments}
              docActivities={currentDocActivities}
              categories={categories}
              folders={folders}
              onClose={() => setSelectedDocId(null)}
              onUpdateDocument={handleUpdateDocument}
              onSubmitForReview={handleSubmitForReview}
              onApprove={handleApprove}
              onReject={handleReject}
              onPublish={handlePublish}
              onRevise={handleRevise}
              onDuplicate={handleDuplicate}
              onArchive={handleArchive}
              onRestore={handleRestore}
              onDelete={handleDelete}
              onAddComment={handleAddComment}
              onNotify={flashNotice}
            />
          </div>
        )}
      </div>

      {/* Create & Templates Modals */}
      <CreateDocumentModal
        open={isCreateOpen}
        categories={categories}
        folders={folders}
        templates={templates}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateDocument}
      />

      <DocumentTemplatesModal
        open={isTemplatesOpen}
        templates={templates}
        categories={categories}
        onClose={() => setIsTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />
    </div>
  );
}
