import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { InnovationRecord } from "./types";

interface InnovationsHubState {
  innovations: InnovationRecord[];
  upsertInnovation: (record: InnovationRecord) => void;
  deleteInnovation: (id: string) => void;
  replaceInnovations: (records: InnovationRecord[]) => void;
}

/**
 * Initial user state is strictly empty (AGENTS.md §1).
 * No dummy or seed data is ever injected into persisted user storage.
 */
const INITIAL_INNOVATIONS: InnovationRecord[] = [];

export const useInnovationsHubStore = create<InnovationsHubState>()(
  persist(
    (set) => ({
      innovations: INITIAL_INNOVATIONS,
      upsertInnovation: (record) =>
        set((state) => {
          const exists = state.innovations.some((item) => item.id === record.id);
          return {
            innovations: exists
              ? state.innovations.map((item) =>
                  item.id === record.id ? record : item
                )
              : [record, ...state.innovations],
          };
        }),
      deleteInnovation: (id) =>
        set((state) => ({
          innovations: state.innovations.filter((item) => item.id !== id),
        })),
      replaceInnovations: (records) => set({ innovations: records }),
    }),
    {
      name: "innovations-hub-t03-storage",
      storage: createWorkspaceStorage(),
    }
  )
);
