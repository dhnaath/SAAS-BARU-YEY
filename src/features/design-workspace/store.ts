import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { DesignDocument } from "./types";
import { createInitialBlankDocument } from "./designWorkspaceUtils";

interface DesignWorkspaceStore {
  document: DesignDocument;
  setDocument: (doc: DesignDocument) => void;
  resetDocument: () => void;
}

export const useDesignWorkspaceStore = create<DesignWorkspaceStore>()(
  persist(
    (set) => ({
      document: createInitialBlankDocument(),
      setDocument: (doc) => set({ document: doc }),
      resetDocument: () => set({ document: createInitialBlankDocument() }),
    }),
    {
      name: "ecosystem-design-workspace-storage",
      storage: createWorkspaceStorage(),
      version: 1,
    }
  )
);
