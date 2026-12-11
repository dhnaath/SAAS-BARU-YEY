import { useState, useEffect } from "react";
import {
  WebClipperData,
  Clip,
  ClipHighlight,
  ClipFolder,
  PromotionRecord,
} from "./types";
import { getRaw, setRaw } from "../../core/rawStorage";
import { filterExactSeedRecords, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS } from "../../core/legacySeed";
import { LEGACY_WEB_CLIPPER_SEED_FINGERPRINTS } from "./legacySeedFingerprints";

const STORAGE_KEY = "aio_web_clipper_data_v1";

const DEFAULT_FOLDERS: ClipFolder[] = [
  { id: "fld-ai", name: "Riset Valuasi & Keuangan", parentFolderId: null },
  { id: "fld-legal", name: "Kepatuhan & Regulasi", parentFolderId: null },
  { id: "fld-infra", name: "Infrastruktur & Cloud", parentFolderId: null },
];

const DEFAULT_CLIPS: Clip[] = [];

const DEFAULT_HIGHLIGHTS: ClipHighlight[] = [];

const DEFAULT_PROMOTION_RECORDS: PromotionRecord[] = [];

const INITIAL_DATA: WebClipperData = {
  clips: DEFAULT_CLIPS,
  highlights: DEFAULT_HIGHLIGHTS,
  folders: DEFAULT_FOLDERS,
  promotionRecords: DEFAULT_PROMOTION_RECORDS,
  reviewThresholdDays: 14,
};

function loadData(): WebClipperData {
  try {
    const raw = getRaw(STORAGE_KEY);
    if (!raw) return INITIAL_DATA;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_DATA,
      ...parsed,
      clips: filterExactSeedRecords(Array.isArray(parsed.clips) ? parsed.clips : [], LEGACY_WEB_CLIPPER_SEED_FINGERPRINTS.clips, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      highlights: filterExactSeedRecords(Array.isArray(parsed.highlights) ? parsed.highlights : [], LEGACY_WEB_CLIPPER_SEED_FINGERPRINTS.highlights, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      folders: Array.isArray(parsed.folders) ? parsed.folders : INITIAL_DATA.folders,
      promotionRecords: Array.isArray(parsed.promotionRecords) ? parsed.promotionRecords : INITIAL_DATA.promotionRecords,
    };
  } catch {
    return INITIAL_DATA;
  }
}

function saveData(data: WebClipperData) {
  try {
    setRaw(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save Web Clipper data:", e);
  }
}

export function useWebClipperStore() {
  const [data, setData] = useState<WebClipperData>(loadData);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const addClip = (clip: Omit<Clip, "id" | "capturedAt" | "status">) => {
    const now = new Date().toISOString();
    const newClip: Clip = {
      ...clip,
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      capturedAt: now,
      status: "unprocessed",
    };

    setData((prev) => ({
      ...prev,
      clips: [newClip, ...prev.clips],
    }));

    return newClip;
  };

  const updateClip = (id: string, updates: Partial<Clip>) => {
    setData((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  };

  const deleteClip = (id: string) => {
    setData((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c.id !== id),
      highlights: prev.highlights.filter((h) => h.clipId !== id),
    }));
  };

  const addHighlight = (highlight: Omit<ClipHighlight, "id" | "createdAt">) => {
    const newHl: ClipHighlight = {
      ...highlight,
      id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      highlights: [...prev.highlights, newHl],
    }));
    return newHl;
  };

  const deleteHighlight = (id: string) => {
    setData((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((h) => h.id !== id),
    }));
  };

  const addFolder = (name: string, parentFolderId?: string | null) => {
    const newFolder: ClipFolder = {
      id: `fld-${Date.now()}`,
      name,
      parentFolderId: parentFolderId || null,
    };
    setData((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
    }));
    return newFolder;
  };

  const deleteFolder = (id: string) => {
    setData((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== id),
      clips: prev.clips.map((c) => (c.folderId === id ? { ...c, folderId: null } : c)),
    }));
  };

  // Promotion to other apps (§8 & §15)
  const promoteToApp = (
    clipId: string,
    targetApp: "notes" | "knowledge_base" | "research_manager"
  ) => {
    const clip = data.clips.find((c) => c.id === clipId);
    if (!clip) return false;

    const now = new Date().toISOString();
    let targetId = "";

    try {
      if (targetApp === "notes") {
        const notesRaw = getRaw("aio_notes_data_v1");
        const notesData = notesRaw ? JSON.parse(notesRaw) : { notes: [] };
        targetId = `note-clip-${Date.now()}`;
        const newNote = {
          id: targetId,
          title: `[Clip] ${clip.sourcePage.title}`,
          folderId: "inbox",
          tags: [...clip.tags, "From-WebClipper"],
          blocks: [
            {
              id: `blk-${Date.now()}`,
              type: "paragraph",
              content: clip.content?.rawContent || clip.note || "",
            },
            {
              id: `blk-${Date.now() + 1}`,
              type: "paragraph",
              content: `Sumber: ${clip.sourcePage.url} (Diakses: ${clip.sourcePage.accessedAt})`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };
        notesData.notes = [newNote, ...(notesData.notes || [])];
        setRaw("aio_notes_data_v1", JSON.stringify(notesData));
      } else if (targetApp === "knowledge_base") {
        const kbRaw = getRaw("aio_knowledge_base_data_v1");
        const kbData = kbRaw ? JSON.parse(kbRaw) : { articles: [], sources: [] };
        targetId = `art-clip-${Date.now()}`;
        const newArticle = {
          id: targetId,
          title: clip.sourcePage.title,
          summary: clip.note || `Klip web dari ${clip.sourcePage.domain}`,
          content: `# ${clip.sourcePage.title}\n\n${clip.content?.rawContent || ""}\n\n---\nSumber: ${clip.sourcePage.url}`,
          categoryId: null,
          tags: [...clip.tags, "From-WebClipper"],
          reviewStatus: "draft",
          createdAt: now,
          updatedAt: now,
        };
        const newSource = {
          id: `src-clip-${Date.now()}`,
          articleId: targetId,
          type: "website",
          title: clip.sourcePage.title,
          url: clip.sourcePage.url,
          reliability: "medium",
          addedAt: now,
        };
        kbData.articles = [newArticle, ...(kbData.articles || [])];
        kbData.sources = [newSource, ...(kbData.sources || [])];
        setRaw("aio_knowledge_base_data_v1", JSON.stringify(kbData));
      } else if (targetApp === "research_manager") {
        const rmRaw = getRaw("aio_research_manager_data_v1");
        const rmData = rmRaw ? JSON.parse(rmRaw) : { questions: [], sources: [], evidences: [] };
        targetId = `src-clip-${Date.now()}`;
        // Find first question to attach source
        const firstQId = rmData.questions[0]?.id || "q-1";
        const newSource = {
          id: targetId,
          researchQuestionId: firstQId,
          type: "website",
          title: clip.sourcePage.title,
          url: clip.sourcePage.url,
          credibility: "medium",
          addedAt: now,
        };
        rmData.sources = [newSource, ...(rmData.sources || [])];

        // Add highlights as Evidence!
        const clipHighlights = data.highlights.filter((h) => h.clipId === clipId);
        clipHighlights.forEach((h, idx) => {
          rmData.evidences.push({
            id: `ev-clip-${Date.now()}-${idx}`,
            sourceId: targetId,
            researchQuestionId: firstQId,
            statement: h.text,
            supportType: "supports",
            strength: "moderate",
            note: h.note,
          });
        });

        setRaw("aio_research_manager_data_v1", JSON.stringify(rmData));
      }

      // Record promotion
      const promo: PromotionRecord = {
        id: `promo-${Date.now()}`,
        clipId,
        promotedToApp: targetApp,
        promotedToId: targetId,
        promotedAt: now,
      };

      setData((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => (c.id === clipId ? { ...c, status: "promoted" } : c)),
        promotionRecords: [...prev.promotionRecords, promo],
      }));

      return true;
    } catch (e) {
      console.error("Promotion failed:", e);
      return false;
    }
  };

  const isOldUnprocessed = (clip: Clip) => {
    if (clip.status !== "unprocessed") return false;
    const diffDays =
      (Date.now() - new Date(clip.capturedAt).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays > data.reviewThresholdDays;
  };

  return {
    data,
    clips: data.clips,
    highlights: data.highlights,
    folders: data.folders,
    promotionRecords: data.promotionRecords,
    addClip,
    updateClip,
    deleteClip,
    addHighlight,
    deleteHighlight,
    addFolder,
    deleteFolder,
    promoteToApp,
    isOldUnprocessed,
  };
}
