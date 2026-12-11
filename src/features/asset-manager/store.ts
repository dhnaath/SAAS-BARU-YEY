import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_ASSET_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Asset,
  AssetVersion,
  AssetReference,
  AssetFolder,
  AssetTag,
  StorageQuota,
} from "./types";

interface AssetStore {
  assets: Asset[];
  versions: AssetVersion[];
  references: AssetReference[];
  folders: AssetFolder[];
  tags: AssetTag[];
  quota: StorageQuota;
  selectedAssetId: string | null;

  // Actions
  uploadAsset: (asset: Omit<Asset, "id" | "createdAt" | "currentVersionId">, changeNote?: string) => void;
  replaceVersion: (assetId: string, newSizeBytes: number, changeNote: string, newUrl?: string) => void;
  revertToVersion: (assetId: string, versionId: string) => void;
  renameAsset: (id: string, newName: string) => void;
  moveAsset: (id: string, folderId: string | null) => void;
  updateTags: (id: string, tags: string[]) => void;
  
  // Delete checks
  getAssetReferences: (assetId: string) => AssetReference[];
  deleteAsset: (id: string) => { success: boolean; hasActiveReferences: boolean; references: AssetReference[] };
  forceDeleteAsset: (id: string) => void;
  cleanupOrphanAssets: () => number;

  // Folders & Tags
  createFolder: (name: string, parentFolderId?: string | null) => void;
  deleteFolder: (id: string) => void;
  createTag: (name: string, color?: string) => void;
  setSelectedAssetId: (id: string | null) => void;
}

const INITIAL_FOLDERS: AssetFolder[] = [
  { id: "fld-1", name: "Brand & Design System", parentFolderId: null },
  { id: "fld-2", name: "Laporan & Legal Dokumen", parentFolderId: null },
  { id: "fld-3", name: "Engineering & Architecture", parentFolderId: null },
  { id: "fld-4", name: "Media & Dokumentasi", parentFolderId: null },
];

const INITIAL_TAGS: AssetTag[] = [
  { id: "at-1", name: "brand", color: "#3b82f6" },
  { id: "at-2", name: "vector", color: "#6366f1" },
  { id: "at-3", name: "pdf", color: "#ef4444" },
  { id: "at-4", name: "audit", color: "#f59e0b" },
  { id: "at-5", name: "architecture", color: "#10b981" },
];

const INITIAL_ASSETS: Asset[] = [];

const INITIAL_VERSIONS: AssetVersion[] = [];

const INITIAL_REFERENCES: AssetReference[] = [];

const INITIAL_QUOTA: StorageQuota = {
  workspaceId: "ws-primary",
  totalBytesAllowed: 5 * 1024 * 1024 * 1024, // 5 GB
  totalBytesUsed: 0,
  lastCalculatedAt: "2026-09-24T02:00:00Z",
};

export const useAssetStore = create<AssetStore>()(
  persist(
    (set, get) => ({
      assets: INITIAL_ASSETS,
      versions: INITIAL_VERSIONS,
      references: INITIAL_REFERENCES,
      folders: INITIAL_FOLDERS,
      tags: INITIAL_TAGS,
      quota: INITIAL_QUOTA,
      selectedAssetId: null,

      uploadAsset: (data, changeNote = "Initial upload") => {
        const assetId = `ast-${Date.now()}`;
        const versionId = `ver-${Date.now()}-1`;
        const now = new Date().toISOString();

        const newVersion: AssetVersion = {
          id: versionId,
          assetId,
          versionNumber: 1,
          storageUrl: data.storageUrl,
          sizeBytes: data.sizeBytes,
          uploadedBy: data.uploadedBy,
          uploadedAt: now,
          changeNote,
        };

        const newAsset: Asset = {
          ...data,
          id: assetId,
          currentVersionId: versionId,
          createdAt: now,
          checksum: `sha256-${Math.random().toString(36).substring(2, 15)}`,
        };

        set((state) => ({
          assets: [newAsset, ...state.assets],
          versions: [newVersion, ...state.versions],
          quota: {
            ...state.quota,
            totalBytesUsed: state.quota.totalBytesUsed + data.sizeBytes,
            lastCalculatedAt: now,
          },
        }));
      },

      replaceVersion: (assetId, newSizeBytes, changeNote, newUrl) => {
        const asset = get().assets.find((a) => a.id === assetId);
        if (!asset) return;

        const assetVersions = get().versions.filter((v) => v.assetId === assetId);
        const nextVerNum = assetVersions.length + 1;
        const versionId = `ver-${Date.now()}-${nextVerNum}`;
        const now = new Date().toISOString();

        const newVersion: AssetVersion = {
          id: versionId,
          assetId,
          versionNumber: nextVerNum,
          storageUrl: newUrl || asset.storageUrl,
          sizeBytes: newSizeBytes,
          uploadedBy: "Anda (Editor)",
          uploadedAt: now,
          changeNote,
        };

        const sizeDiff = newSizeBytes - asset.sizeBytes;

        set((state) => ({
          versions: [newVersion, ...state.versions],
          assets: state.assets.map((a) =>
            a.id === assetId
              ? {
                  ...a,
                  currentVersionId: versionId,
                  sizeBytes: newSizeBytes,
                  storageUrl: newUrl || a.storageUrl,
                }
              : a
          ),
          quota: {
            ...state.quota,
            totalBytesUsed: state.quota.totalBytesUsed + sizeDiff,
            lastCalculatedAt: now,
          },
        }));
      },

      revertToVersion: (assetId, versionId) => {
        const version = get().versions.find((v) => v.id === versionId && v.assetId === assetId);
        if (!version) return;

        set((state) => ({
          assets: state.assets.map((a) =>
            a.id === assetId
              ? {
                  ...a,
                  currentVersionId: versionId,
                  sizeBytes: version.sizeBytes,
                  storageUrl: version.storageUrl,
                }
              : a
          ),
        }));
      },

      renameAsset: (id, newName) => {
        set((state) => ({
          assets: state.assets.map((a) => (a.id === id ? { ...a, name: newName } : a)),
        }));
      },

      moveAsset: (id, folderId) => {
        set((state) => ({
          assets: state.assets.map((a) => (a.id === id ? { ...a, folderId } : a)),
        }));
      },

      updateTags: (id, tags) => {
        set((state) => ({
          assets: state.assets.map((a) => (a.id === id ? { ...a, tags } : a)),
        }));
      },

      getAssetReferences: (assetId) => {
        return get().references.filter((r) => r.assetId === assetId);
      },

      deleteAsset: (id) => {
        const refs = get().references.filter((r) => r.assetId === id);
        if (refs.length > 0) {
          return { success: false, hasActiveReferences: true, references: refs };
        }

        get().forceDeleteAsset(id);
        return { success: true, hasActiveReferences: false, references: [] };
      },

      forceDeleteAsset: (id) => {
        const asset = get().assets.find((a) => a.id === id);
        if (!asset) return;

        set((state) => ({
          assets: state.assets.filter((a) => a.id !== id),
          versions: state.versions.filter((v) => v.assetId !== id),
          references: state.references.filter((r) => r.assetId !== id),
          quota: {
            ...state.quota,
            totalBytesUsed: Math.max(0, state.quota.totalBytesUsed - asset.sizeBytes),
          },
          selectedAssetId: state.selectedAssetId === id ? null : state.selectedAssetId,
        }));
      },

      cleanupOrphanAssets: () => {
        const currentAssets = get().assets;
        const currentRefs = get().references;
        const orphanIds = currentAssets
          .filter((a) => !currentRefs.some((r) => r.assetId === a.id))
          .map((a) => a.id);

        orphanIds.forEach((id) => get().forceDeleteAsset(id));
        return orphanIds.length;
      },

      createFolder: (name, parentFolderId = null) => {
        const newFolder: AssetFolder = {
          id: `fld-${Date.now()}`,
          name,
          parentFolderId: parentFolderId || null,
        };
        set((state) => ({ folders: [...state.folders, newFolder] }));
      },

      deleteFolder: (id) => {
        set((state) => ({
          folders: state.folders.filter((f) => f.id !== id),
          assets: state.assets.map((a) => (a.folderId === id ? { ...a, folderId: null } : a)),
        }));
      },

      createTag: (name, color = "#3b82f6") => {
        const normalized = name.toLowerCase().trim();
        if (!normalized) return;
        if (get().tags.some((t) => t.name.toLowerCase() === normalized)) return;
        const newTag: AssetTag = { id: `at-${Date.now()}`, name: normalized, color };
        set((state) => ({ tags: [...state.tags, newTag] }));
      },

      setSelectedAssetId: (id) => set({ selectedAssetId: id }),
    }),
    {
      name: "ecosystem-asset-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<AssetStore>;
        const nextAssets = filterExactSeedRecords(Array.isArray(state.assets) ? state.assets : [], LEGACY_ASSET_SEED_FINGERPRINTS.assets);
        const nextBytesUsed = nextAssets.reduce((sum, a) => sum + (a?.sizeBytes || 0), 0);
        return {
          ...state,
          assets: nextAssets,
          versions: filterExactSeedRecords(Array.isArray(state.versions) ? state.versions : [], LEGACY_ASSET_SEED_FINGERPRINTS.versions),
          references: filterExactSeedRecords(Array.isArray(state.references) ? state.references : [], LEGACY_ASSET_SEED_FINGERPRINTS.references),
          quota: state.quota ? { ...state.quota, totalBytesUsed: nextBytesUsed } : INITIAL_QUOTA,
        } as AssetStore;
      },
    }
  )
);
