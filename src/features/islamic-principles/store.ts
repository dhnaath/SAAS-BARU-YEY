import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { EthicalAssessmentRecord, StudyNoteRecord } from "./types";

interface IslamicPrinciplesState {
  assessments: EthicalAssessmentRecord[];
  studyNotes: StudyNoteRecord[];
  upsertAssessment: (record: EthicalAssessmentRecord) => void;
  deleteAssessment: (id: string) => void;
  upsertStudyNote: (note: StudyNoteRecord) => void;
  deleteStudyNote: (id: string) => void;
}

/**
 * Initial user collections are strictly empty (AGENTS.md §1).
 * Only public scholarly references live in principlesData.ts; user records start empty.
 */
const INITIAL_ASSESSMENTS: EthicalAssessmentRecord[] = [];
const INITIAL_NOTES: StudyNoteRecord[] = [];

export const useIslamicPrinciplesStore = create<IslamicPrinciplesState>()(
  persist(
    (set) => ({
      assessments: INITIAL_ASSESSMENTS,
      studyNotes: INITIAL_NOTES,
      upsertAssessment: (record) =>
        set((state) => {
          const exists = state.assessments.some((a) => a.id === record.id);
          return {
            assessments: exists
              ? state.assessments.map((a) => (a.id === record.id ? record : a))
              : [record, ...state.assessments],
          };
        }),
      deleteAssessment: (id) =>
        set((state) => ({
          assessments: state.assessments.filter((a) => a.id !== id),
        })),
      upsertStudyNote: (note) =>
        set((state) => {
          const exists = state.studyNotes.some((n) => n.id === note.id);
          return {
            studyNotes: exists
              ? state.studyNotes.map((n) => (n.id === note.id ? note : n))
              : [note, ...state.studyNotes],
          };
        }),
      deleteStudyNote: (id) =>
        set((state) => ({
          studyNotes: state.studyNotes.filter((n) => n.id !== id),
        })),
    }),
    {
      name: "islamic-principles-workspace-storage",
      storage: createWorkspaceStorage(),
    }
  )
);
