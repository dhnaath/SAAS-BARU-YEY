import React from "react";
import {
  Archive,
  Camera,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FilterX,
  Plus,
  Square,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PhotoDataMode, PhotoRecord } from "../types";
import {
  PHOTO_STATUS_TONE,
  formatExifSummary,
  formatPhotoDate,
} from "../photoGalleryUtils";
import { PhotoFrame } from "./PhotoFrame";

interface PhotoGalleryGridProps {
  photos: PhotoRecord[];
  totalCollectionCount: number;
  checkedIds: string[];
  hasActiveFilters: boolean;
  dataMode: PhotoDataMode;
  onOpenLightbox: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleAllVisible: () => void;
  onClearChecks: () => void;
  onBulkReady: () => void;
  onBulkArchive: () => void;
  onBulkExport: () => void;
  onToggleStar: (id: string) => void;
  onCreateNew: () => void;
  onOpenSimulation: () => void;
  onClearFilters: () => void;
}

export const PhotoGalleryGrid: React.FC<PhotoGalleryGridProps> = ({
  photos,
  totalCollectionCount,
  checkedIds,
  hasActiveFilters,
  dataMode,
  onOpenLightbox,
  onToggleCheck,
  onToggleAllVisible,
  onClearChecks,
  onBulkReady,
  onBulkArchive,
  onBulkExport,
  onToggleStar,
  onCreateNew,
  onOpenSimulation,
  onClearFilters,
}) => {
  const allVisibleChecked =
    photos.length > 0 && photos.every((p) => checkedIds.includes(p.id));

  if (totalCollectionCount === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-md w-full text-center space-y-5">
          <div className="w-11 h-11 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <Camera className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Galeri Foto Masih Kosong
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Kurasi dokumentasi arsitektur, kunjungan lapangan, studio editorial, dan metadata EXIF kamera dalam satu katalog visual. Data tersimpan lokal di browser ini dan belum tersinkron ke server.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Foto
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onOpenSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Pratinjau Simulasi
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-10 h-10 mx-auto rounded-lg border border-border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <FilterX className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Tidak Ada Foto di Kategori Ini
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ubah kata kunci pencarian atau hapus filter album dan status untuk melihat seluruh katalog.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border text-foreground hover:bg-muted/60 transition-colors"
            >
              <FilterX className="w-3.5 h-3.5" />
              Hapus Filter
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Selection & Bulk Action Bar */}
      <div className="shrink-0 px-4 py-2 border-b border-border bg-background/80 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleAllVisible}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {allVisibleChecked ? (
            <CheckSquare className="w-3.5 h-3.5 text-foreground" />
          ) : (
            <Square className="w-3.5 h-3.5" />
          )}
          <span className="tabular-nums">
            {checkedIds.length > 0
              ? `${checkedIds.length} foto dipilih`
              : `Menampilkan ${photos.length} foto`}
          </span>
        </button>

        {checkedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBulkReady}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Tandai Siap Pakai
            </button>
            <button
              type="button"
              onClick={onBulkArchive}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              Arsipkan
            </button>
            <button
              type="button"
              onClick={onBulkExport}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor JSON
            </button>
            <button
              type="button"
              onClick={onClearChecks}
              className="px-2 py-1 rounded text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Batal
            </button>
          </div>
        )}
      </div>

      {/* T21 Visual Cards Grid (Consistent 4:3 Ratio) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {photos.map((photo) => {
            const isChecked = checkedIds.includes(photo.id);

            return (
              <article
                key={photo.id}
                onClick={() => onOpenLightbox(photo.id)}
                className={cn(
                  "group cursor-pointer rounded-xl border bg-card overflow-hidden transition-colors flex flex-col",
                  isChecked
                    ? "border-foreground"
                    : "border-border hover:border-foreground/40"
                )}
              >
                {/* Consistent 4:3 Thumbnail */}
                <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
                  <PhotoFrame
                    src={photo.imageUrl}
                    alt={photo.title}
                    fallbackSubtitle={`${photo.album} · ${photo.location || "Tanpa lokasi"}`}
                    className="h-full"
                    imgClassName="transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                  />

                  {/* Subtle selection & star controls (revealed on hover or active) */}
                  <div
                    className={cn(
                      "absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between transition-opacity duration-150",
                      isChecked || photo.isStarred
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                    )}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCheck(photo.id);
                      }}
                      aria-label={`Pilih ${photo.title}`}
                      className="p-1.5 rounded-md bg-background/85 backdrop-blur-xs border border-border/70 text-foreground hover:bg-background transition-colors"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(photo.id);
                      }}
                      aria-label={
                        photo.isStarred
                          ? `Hapus ${photo.title} dari pilihan`
                          : `Tandai ${photo.title} sebagai pilihan`
                      }
                      className={cn(
                        "p-1.5 rounded-md bg-background/85 backdrop-blur-xs border border-border/70 transition-colors",
                        photo.isStarred
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Star
                        className={cn(
                          "w-3.5 h-3.5",
                          photo.isStarred && "fill-current"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* Unboxed Editorial Metadata */}
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="truncate">
                        <span>{photo.album}</span>
                        <span className="mx-1.5">·</span>
                        <span className={cn("font-medium", PHOTO_STATUS_TONE[photo.status])}>
                          {photo.status}
                        </span>
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatPhotoDate(photo.capturedDate)}
                      </span>
                    </div>

                    <h3 className="text-sm font-medium text-foreground leading-snug line-clamp-1">
                      {photo.title}
                    </h3>

                    <p className="text-xs text-muted-foreground truncate">
                      <span>{photo.client || "Dokumentasi Pribadi"}</span>
                      {photo.location && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span>{photo.location}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono tabular-nums truncate">
                      {formatExifSummary(photo.exif)}
                    </span>
                    <span className="text-foreground/80 font-medium shrink-0 group-hover:underline">
                      Lihat
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
