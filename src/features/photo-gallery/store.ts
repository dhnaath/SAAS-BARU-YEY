import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import { loadSanitizedLocalCollection } from "@/core/legacySeed";
import { LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS } from "@/features/creative-workspace/legacySeedFingerprints";
import { PhotoAlbum, PhotoRecord } from "./types";
import { createPhotoId } from "./photoGalleryUtils";

const LEGACY_PHOTOS_KEY = "aio_photography_assets_v1";
const LEGACY_MIGRATION_FLAG = "photo_gallery_t21_migrated_v1";

interface LegacyPhotoAsset {
  id?: string;
  title?: string;
  client?: string;
  album?: string;
  url?: string;
  date?: string;
  location?: string;
  photographer?: string;
  resolution?: string;
  tags?: string[];
}

function mapLegacyAlbum(raw?: string): PhotoAlbum {
  if (raw === "Arsitektur") return "Arsitektur";
  if (raw === "Studio & Editorial") return "Studio & Editorial";
  if (raw === "Site Visit") return "Site Visit";
  if (raw === "Retail") return "Retail";
  if (raw === "Corporate") return "Corporate";
  if (raw === "Event") return "Event";
  return "Site Visit";
}

function readSafeLegacyPhotos(): PhotoRecord[] {
  if (typeof window === "undefined") return [];
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATION_FLAG) === "1") return [];
    const sanitized = loadSanitizedLocalCollection<LegacyPhotoAsset>(
      LEGACY_PHOTOS_KEY,
      LEGACY_CREATIVE_WORKSPACE_SEED_FINGERPRINTS.photos
    );
    window.localStorage.setItem(LEGACY_MIGRATION_FLAG, "1");
    if (!Array.isArray(sanitized) || sanitized.length === 0) return [];

    const now = new Date().toISOString();
    return sanitized
      .filter(
        (p) => p && typeof p.title === "string" && p.title.trim().length > 0
      )
      .map((p) => ({
        id: p.id || createPhotoId("photo"),
        title: p.title!.trim(),
        client: (p.client || "").trim(),
        album: mapLegacyAlbum(p.album),
        status: "Siap Pakai",
        imageUrl: (p.url || "").trim(),
        capturedDate: (p.date || now.slice(0, 10)).trim(),
        location: (p.location || "").trim(),
        photographer: (p.photographer || "").trim(),
        exif: {
          resolution: p.resolution?.trim() || undefined,
        },
        isStarred: false,
        tags: Array.isArray(p.tags)
          ? p.tags.map((t) => String(t).trim()).filter(Boolean)
          : [],
        caption: "",
        createdAt: now,
        updatedAt: now,
      }));
  } catch {
    return [];
  }
}

interface PhotoGalleryState {
  photos: PhotoRecord[];
  upsertPhoto: (photo: PhotoRecord) => void;
  deletePhoto: (id: string) => void;
  replacePhotos: (photos: PhotoRecord[]) => void;
}

const INITIAL_PHOTOS: PhotoRecord[] = [];

export const usePhotoGalleryStore = create<PhotoGalleryState>()(
  persist(
    (set) => ({
      photos: INITIAL_PHOTOS,
      upsertPhoto: (photo) =>
        set((state) => {
          const exists = state.photos.some((p) => p.id === photo.id);
          return {
            photos: exists
              ? state.photos.map((p) => (p.id === photo.id ? photo : p))
              : [photo, ...state.photos],
          };
        }),
      deletePhoto: (id) =>
        set((state) => ({
          photos: state.photos.filter((p) => p.id !== id),
        })),
      replacePhotos: (photos) => set({ photos }),
    }),
    {
      name: "photo-gallery-t21-storage",
      storage: createWorkspaceStorage(),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.photos.length === 0) {
          const migrated = readSafeLegacyPhotos();
          if (migrated.length > 0) {
            state.replacePhotos(migrated);
          }
        }
      },
    }
  )
);
