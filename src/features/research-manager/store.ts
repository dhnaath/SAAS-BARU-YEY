import { useState, useEffect } from "react";
import {
  ResearchManagerData,
  ResearchQuestion,
  ResearchSource,
  ResearchEvidence,
  ResearchAnalysis,
  ResearchConclusion,
  ConfidenceLevel,
} from "./types";
import { getRaw, setRaw } from "../../core/rawStorage";
import { filterExactSeedRecords, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS } from "../../core/legacySeed";
import { LEGACY_RESEARCH_SEED_FINGERPRINTS } from "./legacySeedFingerprints";

const STORAGE_KEY = "aio_research_manager_data_v1";

const DEFAULT_QUESTIONS: ResearchQuestion[] = [];

const DEFAULT_SOURCES: ResearchSource[] = [];

const DEFAULT_EVIDENCES: ResearchEvidence[] = [];

const DEFAULT_ANALYSES: ResearchAnalysis[] = [];

const DEFAULT_CONCLUSIONS: ResearchConclusion[] = [];

const INITIAL_DATA: ResearchManagerData = {
  questions: DEFAULT_QUESTIONS,
  sources: DEFAULT_SOURCES,
  evidences: DEFAULT_EVIDENCES,
  analyses: DEFAULT_ANALYSES,
  conclusions: DEFAULT_CONCLUSIONS,
};

function loadData(): ResearchManagerData {
  try {
    const raw = getRaw(STORAGE_KEY);
    if (!raw) return INITIAL_DATA;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_DATA,
      ...parsed,
      questions: filterExactSeedRecords(Array.isArray(parsed.questions) ? parsed.questions : [], LEGACY_RESEARCH_SEED_FINGERPRINTS.questions, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      sources: filterExactSeedRecords(Array.isArray(parsed.sources) ? parsed.sources : [], LEGACY_RESEARCH_SEED_FINGERPRINTS.sources, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      evidences: filterExactSeedRecords(Array.isArray(parsed.evidences) ? parsed.evidences : [], LEGACY_RESEARCH_SEED_FINGERPRINTS.evidences, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      analyses: filterExactSeedRecords(Array.isArray(parsed.analyses) ? parsed.analyses : [], LEGACY_RESEARCH_SEED_FINGERPRINTS.analyses, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
      conclusions: filterExactSeedRecords(Array.isArray(parsed.conclusions) ? parsed.conclusions : [], LEGACY_RESEARCH_SEED_FINGERPRINTS.conclusions, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
    };
  } catch {
    return INITIAL_DATA;
  }
}

function saveData(data: ResearchManagerData) {
  try {
    setRaw(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save Research Manager data:", e);
  }
}

export function useResearchManagerStore() {
  const [data, setData] = useState<ResearchManagerData>(loadData);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const addQuestion = (question: Omit<ResearchQuestion, "id" | "createdAt" | "updatedAt">) => {
    const now = new Date().toISOString();
    const newQ: ResearchQuestion = {
      ...question,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      questions: [newQ, ...prev.questions],
    }));
    return newQ;
  };

  const updateQuestion = (id: string, updates: Partial<ResearchQuestion>) => {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === id ? { ...q, ...updates, updatedAt: new Date().toISOString() } : q
      ),
    }));
  };

  const deleteQuestion = (id: string) => {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id && q.parentQuestionId !== id),
      sources: prev.sources.filter((s) => s.researchQuestionId !== id),
      evidences: prev.evidences.filter((e) => e.researchQuestionId !== id),
      analyses: prev.analyses.filter((a) => a.researchQuestionId !== id),
      conclusions: prev.conclusions.filter((c) => c.researchQuestionId !== id),
    }));
  };

  const addSource = (source: Omit<ResearchSource, "id" | "addedAt">) => {
    const newSrc: ResearchSource = {
      ...source,
      id: `src-r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      addedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      sources: [...prev.sources, newSrc],
    }));
    return newSrc;
  };

  const deleteSource = (id: string) => {
    setData((prev) => ({
      ...prev,
      sources: prev.sources.filter((s) => s.id !== id),
      evidences: prev.evidences.filter((e) => e.sourceId !== id),
    }));
  };

  const addEvidence = (evidence: Omit<ResearchEvidence, "id">) => {
    const newEv: ResearchEvidence = {
      ...evidence,
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setData((prev) => ({
      ...prev,
      evidences: [...prev.evidences, newEv],
    }));
    return newEv;
  };

  const deleteEvidence = (id: string) => {
    setData((prev) => ({
      ...prev,
      evidences: prev.evidences.filter((e) => e.id !== id),
      conclusions: prev.conclusions.map((c) => ({
        ...c,
        basedOnEvidenceIds: c.basedOnEvidenceIds.filter((eid) => eid !== id),
      })),
    }));
  };

  const saveAnalysis = (researchQuestionId: string, content: string) => {
    const now = new Date().toISOString();
    setData((prev) => {
      const existing = prev.analyses.find((a) => a.researchQuestionId === researchQuestionId);
      if (existing) {
        return {
          ...prev,
          analyses: prev.analyses.map((a) =>
            a.researchQuestionId === researchQuestionId ? { ...a, content, updatedAt: now } : a
          ),
        };
      }
      return {
        ...prev,
        analyses: [
          ...prev.analyses,
          {
            id: `an-${Date.now()}`,
            researchQuestionId,
            content,
            createdAt: now,
            updatedAt: now,
          },
        ],
      };
    });
  };

  const setConclusion = (
    researchQuestionId: string,
    statement: string,
    confidence: ConfidenceLevel,
    basedOnEvidenceIds: string[],
    isFinal: boolean = true
  ) => {
    // Traceability rule: WAJIB minimal 1 evidence
    if (basedOnEvidenceIds.length === 0) {
      throw new Error("Aturan Traceability: Setiap Conclusion WAJIB mereferensikan minimal satu Evidence!");
    }

    const now = new Date().toISOString();
    setData((prev) => {
      const filtered = prev.conclusions.filter((c) => c.researchQuestionId !== researchQuestionId);
      const newConc: ResearchConclusion = {
        id: `c-${Date.now()}`,
        researchQuestionId,
        statement,
        confidence,
        basedOnEvidenceIds,
        isFinal,
        concludedAt: now,
      };
      return {
        ...prev,
        conclusions: [...filtered, newConc],
        questions: prev.questions.map((q) =>
          q.id === researchQuestionId ? { ...q, status: isFinal ? "answered" : "in_progress" } : q
        ),
      };
    });
  };

  // Promote conclusion to Knowledge Base (#14)
  const promoteToKnowledgeBase = (questionId: string) => {
    const q = data.questions.find((x) => x.id === questionId);
    const c = data.conclusions.find((x) => x.id === questionId);
    const a = data.analyses.find((x) => x.id === questionId);
    const qSources = data.sources.filter((s) => s.researchQuestionId === questionId);

    if (!q || !c) return false;

    try {
      const kbRaw = getRaw("aio_knowledge_base_data_v1");
      const kbData = kbRaw ? JSON.parse(kbRaw) : { articles: [], sources: [] };

      const articleId = `art-promoted-${Date.now()}`;
      const now = new Date().toISOString();

      const newArticle = {
        id: articleId,
        title: `Hasil Riset: ${q.question}`,
        summary: c.statement,
        content: `# Hasil Riset: ${q.question}\n\n## Kesimpulan Utama (${c.confidence} confidence)\n${c.statement}\n\n## Konteks Pertanyaan\n${q.context || "-"}\n\n## Analisis Penalaran\n${a?.content || "-"}\n`,
        categoryId: null,
        tags: [...q.tags, "Research-Promoted"],
        reviewStatus: "verified",
        lastReviewedAt: now,
        createdAt: now,
        updatedAt: now,
      };

      const newSources = qSources.map((qs) => ({
        id: `src-promoted-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        articleId,
        type: qs.type === "paper" ? "paper" : "website",
        title: qs.title,
        author: qs.author,
        url: qs.url,
        reliability: qs.credibility,
        addedAt: now,
      }));

      const updatedKb = {
        ...kbData,
        articles: [newArticle, ...(kbData.articles || [])],
        sources: [...(kbData.sources || []), ...newSources],
      };

      setRaw("aio_knowledge_base_data_v1", JSON.stringify(updatedKb));
      return true;
    } catch (e) {
      console.error("Promote to KB failed:", e);
      return false;
    }
  };

  return {
    data,
    questions: data.questions,
    sources: data.sources,
    evidences: data.evidences,
    analyses: data.analyses,
    conclusions: data.conclusions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addSource,
    deleteSource,
    addEvidence,
    deleteEvidence,
    saveAnalysis,
    setConclusion,
    promoteToKnowledgeBase,
  };
}
