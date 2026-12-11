import { useState, useEffect, useCallback, useMemo } from "react";
import {
  DocumentItem,
  DocumentVersion,
  ReviewAssignment,
  Category,
  Folder,
  Tag,
  Comment,
  Activity,
  DocumentTemplate,
  DocumentStatus,
  ConfidentialityLevel,
} from "./types";
import { getRaw, setRaw } from "../../core/rawStorage";
import { getCurrentSession } from "../../core/session";
import { filterExactSeedRecords, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS } from "../../core/legacySeed";
import { LEGACY_DOCUMENTS_SEED_FINGERPRINTS } from "./legacySeedFingerprints";

export const DOCUMENTS_STORAGE_KEY = "aio_documents_data_v1";
export const PROJECT_STORAGE_KEY = "aio_project_manager_data_v1";

export const DEFAULT_FOLDERS: Folder[] = [
  { id: "fld-legal", name: "Legal & Kepatuhan", createdAt: new Date().toISOString() },
  { id: "fld-hr", name: "SDM & Personalia", createdAt: new Date().toISOString() },
  { id: "fld-ops", name: "Operasional & Mutu", createdAt: new Date().toISOString() },
  { id: "fld-it", name: "Teknologi & Keamanan", createdAt: new Date().toISOString() },
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-sop", name: "SOP & Prosedur", folderId: "fld-ops", color: "#3B82F6", icon: "FileText" },
  { id: "cat-policy", name: "Kebijakan Perusahaan", folderId: "fld-legal", color: "#8B5CF6", icon: "Shield" },
  { id: "cat-contract", name: "Kontrak & Perjanjian", folderId: "fld-legal", color: "#10B981", icon: "FileCheck" },
  { id: "cat-report", name: "Laporan Audit", folderId: "fld-ops", color: "#F59E0B", icon: "BarChart3" },
  { id: "cat-guideline", name: "Pedoman Kerja", folderId: "fld-hr", color: "#EC4899", icon: "BookOpen" },
];

export const DEFAULT_TAGS: Tag[] = [
  { id: "tag-iso", name: "ISO 27001", color: "#8B5CF6" },
  { id: "tag-legal", name: "Hukum", color: "#10B981" },
  { id: "tag-urgent", name: "Audit Q4", color: "#EF4444" },
  { id: "tag-hr", name: "Personalia", color: "#3B82F6" },
];

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: "tpl-sop",
    title: "Standar Operasional Prosedur (SOP)",
    description: "Format baku 5-bagian: Tujuan, Ruang Lingkup, Prosedur, Tanggung Jawab, dan Riwayat Revisi.",
    documentType: "cat-sop",
    suggestedConfidentiality: "Internal",
    tags: ["SOP", "Operasional"],
    defaultSections: [
      { title: "1. Tujuan", placeholder: "Jelaskan sasaran dan hasil akhir yang diharapkan dari penerapan prosedur baku ini." },
      { title: "2. Ruang Lingkup", placeholder: "Tentukan batasan divisi, proses, dan pihak yang wajib mematuhi SOP ini." },
      { title: "3. Tanggung Jawab", placeholder: "Pihak pelaksana, supervisor pengawas, dan penanggung jawab mutu." },
      { title: "4. Langkah-Langkah Prosedur", placeholder: "Langkah terstruktur 1 sampai selesai dengan instruksi operasional yang jelas." },
      { title: "5. Dokumen Terkait & Lampiran", placeholder: "Formulir pendukung, checklist, atau referensi aplikasi eksternal." },
    ],
  },
  {
    id: "tpl-nda",
    title: "Non-Disclosure Agreement (NDA)",
    description: "Perjanjian kerahasiaan formal bilateral antara perusahaan dan mitra/klien.",
    documentType: "cat-contract",
    suggestedConfidentiality: "Confidential",
    tags: ["Legal", "Hukum"],
    defaultSections: [
      { title: "1. Para Pihak", placeholder: "Identitas lengkap pihak pertama (pengungkap) dan pihak kedua (penerima)." },
      { title: "2. Definisi Informasi Rahasia", placeholder: "Cakupan data teknis, finansial, strategi, dan operasional yang dilindungi." },
      { title: "3. Kewajiban & Pembatasan", placeholder: "Kewajiban menjaga kerahasiaan dan pembatasan penggunaan informasi." },
      { title: "4. Masa Berlaku", placeholder: "Jangka waktu berlakunya perjanjian (misal 3 tahun sejak penandatanganan)." },
      { title: "5. Hukum yang Berlaku & Penyelesaian Sengketa", placeholder: "Domisili hukum dan yurisdiksi peradilan yang berwenang." },
    ],
  },
  {
    id: "tpl-policy",
    title: "Kebijakan Keamanan & Kepatuhan Organisasi",
    description: "Pedoman kebijakan resmi untuk audit kepatuhan, privasi, dan standar ISO.",
    documentType: "cat-policy",
    suggestedConfidentiality: "Internal",
    tags: ["ISO 27001", "Kepatuhan"],
    defaultSections: [
      { title: "1. Pernyataan Kebijakan", placeholder: "Komitmen direksi terhadap standar keamanan dan integritas informasi." },
      { title: "2. Prinsip Perlindungan Data", placeholder: "Prinsip kerahasiaan (confidentiality), keutuhan (integrity), dan ketersediaan (availability)." },
      { title: "3. Aturan Hak Akses", placeholder: "Prinsip least privilege dan prosedur pemberian akses user." },
      { title: "4. Penanganan Insiden & Sanksi", placeholder: "Eskalasi laporan insiden dan konsekuensi pelanggaran kebijakan." },
    ],
  },
];

// Helper to assemble structured section content
export function buildTemplateContent(sections: Array<{ title: string; placeholder: string }>): string {
  return sections.map((s) => `## ${s.title}\n${s.placeholder}\n`).join("\n");
}

const SEED_DOCUMENTS: DocumentItem[] = [];

const SEED_VERSIONS: DocumentVersion[] = [];

const SEED_ASSIGNMENTS: ReviewAssignment[] = [];

const SEED_ACTIVITIES: Activity[] = [];

interface DocumentsState {
  documents: DocumentItem[];
  versions: DocumentVersion[];
  assignments: ReviewAssignment[];
  categories: Category[];
  folders: Folder[];
  tags: Tag[];
  comments: Comment[];
  activities: Activity[];
}

export function useDocumentsStore() {
  const [state, setState] = useState<DocumentsState>(() => {
    try {
      const saved = getRaw(DOCUMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.documents && Array.isArray(parsed.documents)) {
          return {
            documents: filterExactSeedRecords(parsed.documents, LEGACY_DOCUMENTS_SEED_FINGERPRINTS.documents, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
            versions: filterExactSeedRecords(Array.isArray(parsed.versions) ? parsed.versions : [], LEGACY_DOCUMENTS_SEED_FINGERPRINTS.versions, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
            assignments: filterExactSeedRecords(Array.isArray(parsed.assignments) ? parsed.assignments : [], LEGACY_DOCUMENTS_SEED_FINGERPRINTS.assignments, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
            categories: parsed.categories || DEFAULT_CATEGORIES,
            folders: parsed.folders || DEFAULT_FOLDERS,
            tags: parsed.tags || DEFAULT_TAGS,
            comments: parsed.comments || [],
            activities: filterExactSeedRecords(Array.isArray(parsed.activities) ? parsed.activities : [], LEGACY_DOCUMENTS_SEED_FINGERPRINTS.activities, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
          };
        }
      }
    } catch (e) {
      console.error("Failed to load documents store", e);
    }
    return {
      documents: SEED_DOCUMENTS,
      versions: SEED_VERSIONS,
      assignments: SEED_ASSIGNMENTS,
      categories: DEFAULT_CATEGORIES,
      folders: DEFAULT_FOLDERS,
      tags: DEFAULT_TAGS,
      comments: [],
      activities: SEED_ACTIVITIES,
    };
  });

  useEffect(() => {
    try {
      setRaw(DOCUMENTS_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      console.error("Failed to save documents store", e);
    }
  }, [state]);

  // Create Document (§3.2: creates Draft with v0.1)
  const createDocument = useCallback(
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
      const nowISO = new Date().toISOString();
      const docId = `doc-${Date.now()}`;
      const verId = `ver-${docId}-v01`;

      const actorName = getCurrentSession()?.name || "Pengguna Aktif";

      const newVersion: DocumentVersion = {
        id: verId,
        documentId: docId,
        versionNumber: "0.1",
        content: input.content || "## 1. Ringkasan\nTulis konten draf di sini...\n",
        status: "draft",
        changeSummary: "Draf awal dibuat",
        createdBy: actorName,
        createdAt: nowISO,
      };

      const newDoc: DocumentItem = {
        id: docId,
        title: input.title.trim(),
        description: input.description?.trim(),
        documentType: input.documentType || DEFAULT_CATEGORIES[0].id,
        status: "Draft",
        currentVersionId: verId,
        ownerId: "current-user",
        ownerName: actorName,
        folderId: input.folderId || DEFAULT_FOLDERS[0].id,
        tags: input.tags || ["Internal"],
        metadata: {
          author: actorName,
          department: input.department || "Operasional",
          documentNumber: input.documentNumber || `DOC/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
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
        id: `act-${Date.now()}`,
        documentId: docId,
        type: "created",
        description: `Membuat dokumen baru: "${newDoc.title}" (v0.1 Draft)`,
        createdAt: nowISO,
      };

      setState((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
        versions: [newVersion, ...prev.versions],
        activities: [act, ...prev.activities],
      }));

      return newDoc;
    },
    []
  );

  // Edit Document Metadata & Content (§3.2: only allowed if Draft or Rejected)
  const updateDocument = useCallback(
    (id: string, updates: Partial<DocumentItem>, content?: string) => {
      const nowISO = new Date().toISOString();
      setState((prev) => {
        const docIdx = prev.documents.findIndex((d) => d.id === id);
        if (docIdx === -1) return prev;
        const doc = prev.documents[docIdx];

        if (doc.status !== "Draft" && doc.status !== "Rejected") {
          console.warn("Dokumen hanya dapat diedit saat berstatus Draft atau Rejected");
          return prev;
        }

        const updatedDoc: DocumentItem = {
          ...doc,
          ...updates,
          updatedAt: nowISO,
        };

        const updatedDocs = [...prev.documents];
        updatedDocs[docIdx] = updatedDoc;

        let updatedVersions = [...prev.versions];
        if (content !== undefined && doc.currentVersionId) {
          updatedVersions = updatedVersions.map((v) =>
            v.id === doc.currentVersionId ? { ...v, content } : v
          );
        }

        return {
          ...prev,
          documents: updatedDocs,
          versions: updatedVersions,
        };
      });
    },
    []
  );

  // Submit for Review (§3.2 & §8)
  const submitForReview = useCallback((documentId: string, reviewerName: string, role: "reviewer" | "approver" = "approver") => {
    const nowISO = new Date().toISOString();
    setState((prev) => {
      const doc = prev.documents.find((d) => d.id === documentId);
      if (!doc || (doc.status !== "Draft" && doc.status !== "Rejected")) return prev;

      const assignment: ReviewAssignment = {
        id: `asg-${Date.now()}`,
        documentId,
        versionId: doc.currentVersionId || "",
        reviewerId: `usr-${Date.now()}`,
        reviewerName,
        role,
        status: "pending",
      };

      const act: Activity = {
        id: `act-${Date.now()}`,
        documentId,
        type: "submitted_review",
        description: `Diajukan untuk peninjauan kepada ${reviewerName} (${role.toUpperCase()})`,
        createdAt: nowISO,
      };

      return {
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === documentId ? { ...d, status: "In Review" as DocumentStatus, updatedAt: nowISO } : d
        ),
        assignments: [assignment, ...prev.assignments],
        activities: [act, ...prev.activities],
      };
    });
  }, []);

  // Review / Comment without changing status (§3.2)
  const reviewDocument = useCallback((assignmentId: string, comment: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => {
      const asg = prev.assignments.find((a) => a.id === assignmentId);
      if (!asg) return prev;

      const act: Activity = {
        id: `act-${Date.now()}`,
        documentId: asg.documentId,
        type: "reviewed",
        description: `Reviewer ${asg.reviewerName} memberi catatan: "${comment}"`,
        createdAt: nowISO,
      };

      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId ? { ...a, status: "reviewed" as const, comment, respondedAt: nowISO } : a
        ),
        activities: [act, ...prev.activities],
      };
    });
  }, []);

  // Approve Document (§3.2 & §5)
  const approveDocument = useCallback((documentId: string, approverName: string, comment?: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => {
      const doc = prev.documents.find((d) => d.id === documentId);
      if (!doc || doc.status !== "In Review") return prev;

      const act: Activity = {
        id: `act-${Date.now()}`,
        documentId,
        type: "approved",
        description: `Dokumen disetujui oleh ${approverName}. Status berubah menjadi Approved.`,
        createdAt: nowISO,
      };

      return {
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === documentId ? { ...d, status: "Approved" as DocumentStatus, updatedAt: nowISO } : d
        ),
        assignments: prev.assignments.map((a) =>
          a.documentId === documentId && a.status === "pending"
            ? { ...a, status: "approved" as const, comment: comment || "Disetujui", respondedAt: nowISO }
            : a
        ),
        activities: [act, ...prev.activities],
      };
    });
  }, []);

  // Reject Document (§3.2, §3.3: Requires reason comment, never uses window.alert)
  const rejectDocument = useCallback(
    (
      documentId: string,
      reviewerName: string,
      reason: string
    ): { success: boolean; message?: string } => {
      if (!reason.trim()) {
        return {
          success: false,
          message:
            "Alasan penolakan wajib diisi agar pemilik dokumen mengetahui bagian yang perlu direvisi.",
        };
      }
      const nowISO = new Date().toISOString();
      setState((prev) => {
        const doc = prev.documents.find((d) => d.id === documentId);
        if (!doc || doc.status !== "In Review") return prev;

        const act: Activity = {
          id: `act-${Date.now()}`,
          documentId,
          type: "rejected",
          description: `Dokumen ditolak oleh ${reviewerName}. Alasan: "${reason.trim()}". Status kembali ke Draft.`,
          createdAt: nowISO,
        };

        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === documentId
              ? { ...d, status: "Draft" as DocumentStatus, updatedAt: nowISO }
              : d
          ),
          assignments: prev.assignments.map((a) =>
            a.documentId === documentId && a.status === "pending"
              ? {
                  ...a,
                  status: "rejected" as const,
                  comment: reason.trim(),
                  respondedAt: nowISO,
                }
              : a
          ),
          activities: [act, ...prev.activities],
        };
      });
      return { success: true };
    },
    []
  );

  // Publish Document (§3.2, §4.3: Version becomes published, previous published becomes superseded!)
  const publishDocument = useCallback((documentId: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => {
      const doc = prev.documents.find((d) => d.id === documentId);
      if (!doc) return prev;

      // Find all versions of this document
      const currentVer = prev.versions.find((v) => v.id === doc.currentVersionId);
      const newVersionNumber = currentVer?.versionNumber.startsWith("0.")
        ? "1.0"
        : currentVer?.versionNumber || "1.0";

      const updatedVersions = prev.versions.map((v) => {
        if (v.documentId !== documentId) return v;
        if (v.id === doc.currentVersionId) {
          return {
            ...v,
            versionNumber: newVersionNumber,
            status: "published" as const,
            publishedAt: nowISO,
          };
        }
        if (v.status === "published") {
          return {
            ...v,
            status: "superseded" as const,
          };
        }
        return v;
      });

      const act1: Activity = {
        id: `act-${Date.now()}-pub`,
        documentId,
        type: "published",
        description: `Dokumen versi ${newVersionNumber} disahkan dan berlaku resmi (Published).`,
        createdAt: nowISO,
      };

      return {
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === documentId
            ? {
                ...d,
                status: "Published" as DocumentStatus,
                publishedAt: nowISO,
                updatedAt: nowISO,
              }
            : d
        ),
        versions: updatedVersions,
        activities: [act1, ...prev.activities],
      };
    });
  }, []);

  // Revise Document (§3.2, §4.1: Creates new minor/major version in Draft)
  const reviseDocument = useCallback(
    (documentId: string, isMajor: boolean = false, changeSummary: string = "Revisi substansial dokumen") => {
      const nowISO = new Date().toISOString();
      setState((prev) => {
        const doc = prev.documents.find((d) => d.id === documentId);
        if (!doc) return prev;

        const currentVer = prev.versions.find((v) => v.id === doc.currentVersionId);
        let nextVerNum = "1.1";
        if (currentVer) {
          const parts = currentVer.versionNumber.split(".");
          const major = parseInt(parts[0], 10) || 1;
          const minor = parseInt(parts[1], 10) || 0;
          nextVerNum = isMajor ? `${major + 1}.0` : `${major}.${minor + 1}`;
        }

        const newVerId = `ver-${documentId}-v${nextVerNum.replace(".", "")}`;
        const newVer: DocumentVersion = {
          id: newVerId,
          documentId,
          versionNumber: nextVerNum,
          content: currentVer ? currentVer.content : "Konten dokumen...",
          status: "draft",
          changeSummary,
          createdBy: "Current User",
          createdAt: nowISO,
        };

        const act: Activity = {
          id: `act-${Date.now()}`,
          documentId,
          type: "revised",
          description: `Memulai draf revisi versi baru ${nextVerNum}. Versi lama tetap berlaku hingga revisi ini disahkan.`,
          createdAt: nowISO,
        };

        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === documentId
              ? {
                  ...d,
                  status: "Draft" as DocumentStatus,
                  currentVersionId: newVerId,
                  updatedAt: nowISO,
                }
              : d
          ),
          versions: [newVer, ...prev.versions],
          activities: [act, ...prev.activities],
        };
      });
    },
    []
  );

  // Archive & Restore (§3.2)
  const archiveDocument = useCallback((documentId: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === documentId
          ? { ...d, status: "Archived" as DocumentStatus, archivedAt: nowISO, updatedAt: nowISO }
          : d
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          documentId,
          type: "archived",
          description: "Memindahkan dokumen ke arsip",
          createdAt: nowISO,
        },
        ...prev.activities,
      ],
    }));
  }, []);

  const restoreDocument = useCallback((documentId: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === documentId
          ? {
              ...d,
              status: d.publishedAt ? ("Published" as DocumentStatus) : ("Draft" as DocumentStatus),
              archivedAt: undefined,
              updatedAt: nowISO,
            }
          : d
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          documentId,
          type: "restored",
          description: "Memulihkan dokumen dari arsip",
          createdAt: nowISO,
        },
        ...prev.activities,
      ],
    }));
  }, []);

  // Delete Document (§3.2, §3.3: ONLY allowed for Draft; Published docs cannot be deleted permanently!)
  const deleteDocument = useCallback((documentId: string): { success: boolean; message?: string } => {
    const doc = state.documents.find((d) => d.id === documentId);
    if (!doc) return { success: false, message: "Dokumen tidak ditemukan." };

    if (doc.status === "Published" || doc.publishedAt) {
      return {
        success: false,
        message: "Dokumen yang pernah dipublikasikan tidak dapat dihapus permanen demi menjaga jejak audit resmi. Silakan gunakan fungsi Arsip.",
      };
    }

    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== documentId),
      versions: prev.versions.filter((v) => v.documentId !== documentId),
      assignments: prev.assignments.filter((a) => a.documentId !== documentId),
      comments: prev.comments.filter((c) => c.documentId !== documentId),
      activities: prev.activities.filter((a) => a.documentId !== documentId),
    }));

    return { success: true };
  }, [state.documents]);

  // Duplicate Document (§3.2: as clean Draft without approval history)
  const duplicateDocument = useCallback((documentId: string) => {
    const nowISO = new Date().toISOString();
    setState((prev) => {
      const target = prev.documents.find((d) => d.id === documentId);
      if (!target) return prev;
      const targetVer = prev.versions.find((v) => v.id === target.currentVersionId);

      const newDocId = `doc-${Date.now()}`;
      const newVerId = `ver-${newDocId}-v01`;

      const cloneVer: DocumentVersion = {
        id: newVerId,
        documentId: newDocId,
        versionNumber: "0.1",
        content: targetVer ? targetVer.content : "",
        status: "draft",
        changeSummary: `Salinan dari ${target.title}`,
        createdBy: "Current User",
        createdAt: nowISO,
      };

      const cloneDoc: DocumentItem = {
        ...target,
        id: newDocId,
        title: `${target.title} (Salinan)`,
        status: "Draft",
        currentVersionId: newVerId,
        createdAt: nowISO,
        updatedAt: nowISO,
        publishedAt: undefined,
        archivedAt: undefined,
      };

      return {
        ...prev,
        documents: [cloneDoc, ...prev.documents],
        versions: [cloneVer, ...prev.versions],
        activities: [
          {
            id: `act-${Date.now()}`,
            documentId: newDocId,
            type: "created",
            description: `Menduplikasi dokumen dari "${target.title}"`,
            createdAt: nowISO,
          },
          ...prev.activities,
        ],
      };
    });
  }, []);

  // Apply Document Template (§12)
  const applyTemplate = useCallback((tpl: DocumentTemplate) => {
    const content = buildTemplateContent(tpl.defaultSections);
    return createDocument({
      title: tpl.title,
      description: tpl.description,
      documentType: tpl.documentType,
      confidentiality: tpl.suggestedConfidentiality,
      tags: tpl.tags,
      content,
    });
  }, [createDocument]);

  // Comments (§9.2)
  const addComment = useCallback((documentId: string, content: string, versionId?: string) => {
    const nowISO = new Date().toISOString();
    const newComment: Comment = {
      id: `cmt-${Date.now()}`,
      documentId,
      versionId,
      userId: "usr-current",
      userName: "Pengguna Aktif",
      content: content.trim(),
      createdAt: nowISO,
    };
    setState((prev) => ({
      ...prev,
      comments: [newComment, ...prev.comments],
      activities: [
        {
          id: `act-${Date.now()}`,
          documentId,
          type: "comment_added",
          description: `Memberikan catatan: "${content.slice(0, 40)}..."`,
          createdAt: nowISO,
        },
        ...prev.activities,
      ],
    }));
  }, []);

  // Compute Statistics (§14)
  const statistics = useMemo(() => {
    const total = state.documents.length;
    const byStatus: Record<DocumentStatus, number> = {
      Draft: 0,
      "In Review": 0,
      Approved: 0,
      Rejected: 0,
      Published: 0,
      Superseded: 0,
      Archived: 0,
    };
    state.documents.forEach((d) => {
      byStatus[d.status] = (byStatus[d.status] || 0) + 1;
    });

    const now = Date.now();
    const in30d = now + 30 * 86400000;
    const expiringSoonCount = state.documents.filter((d) => {
      if (d.status !== "Published" || !d.expiryDate) return false;
      const t = new Date(d.expiryDate).getTime();
      return t >= now && t <= in30d;
    }).length;

    // Rejection Rate = COUNT(Rejected) / COUNT(Submitted)
    const rejectActivities = state.activities.filter((a) => a.type === "rejected").length;
    const submitActivities = state.activities.filter((a) => a.type === "submitted_review").length;
    const rejectionRate = submitActivities > 0 ? Math.round((rejectActivities / submitActivities) * 100) : 0;

    // Documents by Category
    const byCategory: Record<string, { count: number; name: string; color: string }> = {};
    state.categories.forEach((cat) => {
      byCategory[cat.id] = { count: 0, name: cat.name, color: cat.color || "#3B82F6" };
    });
    state.documents.forEach((d) => {
      if (d.documentType && byCategory[d.documentType]) {
        byCategory[d.documentType].count++;
      }
    });

    return {
      total,
      byStatus,
      expiringSoonCount,
      rejectionRate,
      byCategory,
    };
  }, [state.documents, state.activities, state.categories]);

  return {
    documents: state.documents,
    versions: state.versions,
    assignments: state.assignments,
    categories: state.categories,
    folders: state.folders,
    tags: state.tags,
    comments: state.comments,
    activities: state.activities,
    templates: DOCUMENT_TEMPLATES,
    statistics,
    createDocument,
    updateDocument,
    submitForReview,
    reviewDocument,
    approveDocument,
    rejectDocument,
    publishDocument,
    reviseDocument,
    archiveDocument,
    restoreDocument,
    deleteDocument,
    duplicateDocument,
    applyTemplate,
    addComment,
  };
}
