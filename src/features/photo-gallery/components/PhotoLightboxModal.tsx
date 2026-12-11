import React, { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Pencil,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PhotoAlbum, PhotoRecord, PhotoUsageStatus } from "../types";
import {
  PHOTO_ALBUMS,
  PHOTO_STATUSES,
  PHOTO_STATUS_TONE,
  buildPhotoMarkdownSheet,
  formatExifSummary,
  formatPhotoDate,
  isAllowedPhotoSrc,
} from "../photoGalleryUtils";
import { PhotoFrame } from "./PhotoFrame";

interface PhotoLightboxModalProps {
  photo: PhotoRecord;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onNavigate: (direction: "prev" | "next") => void;
  onUpdate: (updated: PhotoRecord) => void;
  onDelete: (id: string) => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  photo,
  currentIndex,
  totalCount,
  onClose,
  onNavigate,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  // Edit form fields
  const [title, setTitle] = useState(photo.title);
  const [client, setClient] = useState(photo.client);
  const [album, setAlbum] = useState<PhotoAlbum>(photo.album);
  const [status, setStatus] = useState<PhotoUsageStatus>(photo.status);
  const [location, setLocation] = useState(photo.location);
  const [photographer, setPhotographer] = useState(photo.photographer);
  const [capturedDate, setCapturedDate] = useState(photo.capturedDate);
  const [camera, setCamera] = useState(photo.exif.camera || "");
  const [lens, setLens] = useState(photo.exif.lens || "");
  const [focalLength, setFocalLength] = useState(photo.exif.focalLength || "");
  const [aperture, setAperture] = useState(photo.exif.aperture || "");
  const [shutter, setShutter] = useState(photo.exif.shutter || "");
  const [iso, setIso] = useState(photo.exif.iso || "");
  const [tagsText, setTagsText] = useState(photo.tags.join(", "));
  const [caption, setCaption] = useState(photo.caption);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setConfirmDelete(false);
    setEditError(null);
    setTitle(photo.title);
    setClient(photo.client);
    setAlbum(photo.album);
    setStatus(photo.status);
    setLocation(photo.location);
    setPhotographer(photo.photographer);
    setCapturedDate(photo.capturedDate);
    setCamera(photo.exif.camera || "");
    setLens(photo.exif.lens || "");
    setFocalLength(photo.exif.focalLength || "");
    setAperture(photo.exif.aperture || "");
    setShutter(photo.exif.shutter || "");
    setIso(photo.exif.iso || "");
    setTagsText(photo.tags.join(", "));
    setCaption(photo.caption);
  }, [photo.id, photo.updatedAt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (!isEditing && e.key === "ArrowLeft" && totalCount > 1) {
        onNavigate("prev");
      } else if (!isEditing && e.key === "ArrowRight" && totalCount > 1) {
        onNavigate("next");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onNavigate, isEditing, totalCount]);

  const handleCopySource = () => {
    if (!photo.imageUrl || !navigator.clipboard) return;
    navigator.clipboard.writeText(photo.imageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSheet = () => {
    const md = buildPhotoMarkdownSheet(photo);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = photo.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "photo-sheet"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setEditError("Judul foto minimal 2 karakter.");
      return;
    }
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onUpdate({
      ...photo,
      title: cleanTitle,
      client: client.trim(),
      album,
      status,
      location: location.trim(),
      photographer: photographer.trim(),
      capturedDate: capturedDate.trim() || photo.capturedDate,
      exif: {
        ...photo.exif,
        camera: camera.trim() || undefined,
        lens: lens.trim() || undefined,
        focalLength: focalLength.trim() || undefined,
        aperture: aperture.trim() || undefined,
        shutter: shutter.trim() || undefined,
        iso: iso.trim() || undefined,
      },
      tags,
      caption: caption.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditError(null);
    setIsEditing(false);
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={photo.title}
        className="w-full max-w-6xl h-[92vh] rounded-xl border border-border bg-card overflow-hidden flex flex-col lg:flex-row shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: High-Contrast Unobstructed Visual Stage */}
        <div className="relative flex-1 min-h-[260px] lg:min-h-0 bg-neutral-950 flex flex-col">
          <div className="shrink-0 px-4 py-2.5 flex items-center justify-between text-xs text-neutral-300 border-b border-white/10">
            <span className="tabular-nums">
              {currentIndex + 1} / {totalCount}
              <span className="mx-2 text-neutral-500">·</span>
              <span>{photo.album}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lightbox"
              className="lg:hidden p-1.5 rounded-md text-neutral-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center justify-center p-3 sm:p-6">
            <PhotoFrame
              src={photo.imageUrl}
              alt={photo.title}
              fallbackSubtitle="Pratinjau foto tidak tersedia"
              loading="eager"
              className="w-full h-full max-h-full bg-transparent flex items-center justify-center"
              imgClassName="max-h-full max-w-full w-auto h-auto object-contain rounded"
            />

            {totalCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate("prev")}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 border border-white/15 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("next")}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 border border-white/15 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Metadata, EXIF & Curation Sidebar */}
        <aside className="w-full lg:w-[390px] shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-card flex flex-col min-h-0 max-h-[48vh] lg:max-h-none">
          <div className="shrink-0 px-4 py-3 border-b border-border flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-foreground leading-snug break-words">
                {photo.title}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                <span>{photo.album}</span>
                <span className="mx-1.5">·</span>
                <span className={cn("font-medium", PHOTO_STATUS_TONE[photo.status])}>
                  {photo.status}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...photo,
                    isStarred: !photo.isStarred,
                    updatedAt: new Date().toISOString(),
                  })
                }
                aria-label={photo.isStarred ? "Hapus pilihan" : "Tandai pilihan"}
                className={cn(
                  "p-1.5 rounded-md hover:bg-muted transition-colors",
                  photo.isStarred
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Star
                  className={cn("w-4 h-4", photo.isStarred && "fill-current")}
                />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup lightbox"
                className="hidden lg:inline-flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="space-y-3">
                {editError && (
                  <p className="text-xs text-destructive bg-destructive/10 px-2.5 py-1.5 rounded">
                    {editError}
                  </p>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Judul Foto *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Album
                    </label>
                    <select
                      value={album}
                      onChange={(e) => setAlbum(e.target.value as PhotoAlbum)}
                      className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                    >
                      {PHOTO_ALBUMS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as PhotoUsageStatus)
                      }
                      className="w-full px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                    >
                      {PHOTO_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Klien / Proyek
                    </label>
                    <input
                      type="text"
                      value={client}
                      onChange={(e) => setClient(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Fotografer
                    </label>
                    <input
                      type="text"
                      value={photographer}
                      onChange={(e) => setPhotographer(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Lokasi
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Tanggal Pengambilan
                    </label>
                    <input
                      type="date"
                      value={/^\d{4}-\d{2}-\d{2}$/.test(capturedDate) ? capturedDate : ""}
                      onChange={(e) => setCapturedDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={camera}
                    onChange={(e) => setCamera(e.target.value)}
                    placeholder="Kamera (cth. Leica Q2)"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                  <input
                    type="text"
                    value={lens}
                    onChange={(e) => setLens(e.target.value)}
                    placeholder="Lensa (cth. 35mm f/1.4)"
                    className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  <input
                    type="text"
                    value={focalLength}
                    onChange={(e) => setFocalLength(e.target.value)}
                    placeholder="35mm"
                    className="px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
                  />
                  <input
                    type="text"
                    value={aperture}
                    onChange={(e) => setAperture(e.target.value)}
                    placeholder="f/4"
                    className="px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
                  />
                  <input
                    type="text"
                    value={shutter}
                    onChange={(e) => setShutter(e.target.value)}
                    placeholder="1/250s"
                    className="px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
                  />
                  <input
                    type="text"
                    value={iso}
                    onChange={(e) => setIso(e.target.value)}
                    placeholder="ISO"
                    className="px-2 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Tag (koma)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Catatan & Konteks Visual
                  </label>
                  <textarea
                    rows={3}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-foreground text-background"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Quick Status */}
                <div className="space-y-1.5 pb-4 border-b border-border/70">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Status Kurasi
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PHOTO_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...photo,
                            status: s,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={cn(
                          "px-2 py-1.5 rounded-md text-xs border transition-colors",
                          photo.status === s
                            ? "border-foreground bg-foreground text-background font-medium"
                            : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Metadata */}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pb-4 border-b border-border/70">
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Klien / Proyek</dt>
                    <dd className="text-foreground font-medium mt-0.5">
                      {photo.client || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Fotografer</dt>
                    <dd className="text-foreground font-medium mt-0.5">
                      {photo.photographer || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Lokasi</dt>
                    <dd className="text-foreground mt-0.5">
                      {photo.location || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Tanggal</dt>
                    <dd className="text-foreground mt-0.5 tabular-nums">
                      {formatPhotoDate(photo.capturedDate)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">Kamera & Lensa</dt>
                    <dd className="text-foreground mt-0.5">
                      {[photo.exif.camera, photo.exif.lens]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[11px] text-muted-foreground">EXIF & Resolusi</dt>
                    <dd className="text-foreground font-mono text-[11px] tabular-nums mt-0.5">
                      {formatExifSummary(photo.exif)}
                      {photo.exif.resolution ? ` · ${photo.exif.resolution}` : ""}
                    </dd>
                  </div>
                  {photo.tags.length > 0 && (
                    <div className="col-span-2">
                      <dt className="text-[11px] text-muted-foreground">Tag</dt>
                      <dd className="text-foreground mt-0.5">
                        {photo.tags.join(" · ")}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Caption */}
                <div className="space-y-1">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Catatan & Konteks Visual
                  </h3>
                  <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {photo.caption || "Belum ada catatan visual untuk foto ini."}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer Actions */}
          <div className="shrink-0 px-4 py-3 border-t border-border bg-background/60">
            {confirmDelete ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-destructive font-medium">
                  Hapus foto ini permanen?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1 rounded border border-border text-muted-foreground hover:text-foreground"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(photo.id)}
                    className="px-2.5 py-1 rounded bg-destructive text-destructive-foreground font-medium"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {isEditing ? "Tutup" : "Sunting"}
                  </button>
                  {photo.imageUrl && (
                    <button
                      type="button"
                      onClick={handleCopySource}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60"
                      title="Salin sumber gambar"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copied ? "Tersalin" : "Salin"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadSheet}
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    title="Unduh lembar metadata (.md)"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    .md
                  </button>
                  {photo.imageUrl && isAllowedPhotoSrc(photo.imageUrl) && (
                    <a
                      href={photo.imageUrl}
                      download={`${photo.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "photo"}.jpg`}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60"
                      title="Unduh file gambar"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...photo,
                        status: photo.status === "Arsip" ? "Siap Pakai" : "Arsip",
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    title={photo.status === "Arsip" ? "Pulihkan" : "Arsipkan"}
                  >
                    {photo.status === "Arsip" ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    aria-label="Hapus foto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
