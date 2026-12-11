import React, { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { PhotoAlbum, PhotoRecord, PhotoUsageStatus } from "../types";
import {
  PHOTO_ALBUMS,
  PHOTO_STATUSES,
  createPhotoId,
  isAllowedPhotoSrc,
} from "../photoGalleryUtils";
import { PhotoFrame } from "./PhotoFrame";

interface CreatePhotoModalProps {
  onClose: () => void;
  onCreate: (photo: PhotoRecord) => void;
}

export const CreatePhotoModal: React.FC<CreatePhotoModalProps> = ({
  onClose,
  onCreate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [album, setAlbum] = useState<PhotoAlbum>("Arsitektur");
  const [status, setStatus] = useState<PhotoUsageStatus>("Siap Pakai");
  const [imageUrl, setImageUrl] = useState("");
  const [resolution, setResolution] = useState("");
  const [location, setLocation] = useState("");
  const [photographer, setPhotographer] = useState("");
  const [capturedDate, setCapturedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [camera, setCamera] = useState("");
  const [lens, setLens] = useState("");
  const [focalLength, setFocalLength] = useState("");
  const [aperture, setAperture] = useState("");
  const [shutter, setShutter] = useState("");
  const [iso, setIso] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      setError(
        "Ukuran file terlalu besar untuk penyimpanan lokal browser (maks 3,5 MB)."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setImageUrl(dataUrl);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      }
      setError(null);

      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
          setResolution(`${probe.naturalWidth} × ${probe.naturalHeight}`);
        }
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError("Judul foto minimal 2 karakter.");
      return;
    }
    const cleanUrl = imageUrl.trim();
    if (cleanUrl && !isAllowedPhotoSrc(cleanUrl)) {
      setError("Gunakan file gambar lokal atau tautan http(s) yang valid.");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const now = new Date().toISOString();
    onCreate({
      id: createPhotoId("photo"),
      title: cleanTitle,
      client: client.trim(),
      album,
      status,
      imageUrl: cleanUrl,
      capturedDate: capturedDate || now.slice(0, 10),
      location: location.trim(),
      photographer: photographer.trim(),
      exif: {
        camera: camera.trim() || undefined,
        lens: lens.trim() || undefined,
        focalLength: focalLength.trim() || undefined,
        aperture: aperture.trim() || undefined,
        shutter: shutter.trim() || undefined,
        iso: iso.trim() || undefined,
        resolution: resolution.trim() || undefined,
      },
      isStarred: false,
      tags,
      caption: caption.trim(),
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <div
      data-expand-popover-modal="true"
      className="fixed inset-0 z-50 bg-background/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-photo-title"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-border bg-card shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div>
            <h2
              id="create-photo-title"
              className="text-sm font-semibold text-foreground"
            >
              Tambah Foto ke Photo Gallery
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Unggah file dari perangkat atau masukkan tautan foto beserta metadata EXIF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5"
        >
          {error && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-md">
              {error}
            </p>
          )}

          {/* Upload or URL + Live 4:3 Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-3 items-start">
            <PhotoFrame
              src={imageUrl}
              alt={title || "Pratinjau foto"}
              fallbackSubtitle="Belum ada gambar"
              className="aspect-[4/3] rounded-lg border border-border"
            />
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/60 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Pilih File Gambar Lokal
              </button>
              <div className="space-y-1">
                <label className="text-[11px] text-muted-foreground">
                  Atau tautan URL gambar (opsional)
                </label>
                <input
                  type="text"
                  value={imageUrl.startsWith("data:") ? "" : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Judul Foto *
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="cth. Halaman Dalam Beton & Kayu Jati"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Album
              </label>
              <select
                value={album}
                onChange={(e) => setAlbum(e.target.value as PhotoAlbum)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {PHOTO_ALBUMS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Status Kurasi
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PhotoUsageStatus)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              >
                {PHOTO_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Klien / Proyek
              </label>
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="cth. Studio Arsitektur Tropis"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Fotografer
              </label>
              <input
                type="text"
                value={photographer}
                onChange={(e) => setPhotographer(e.target.value)}
                placeholder="cth. Nadia Permata"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Lokasi Pengambilan
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="cth. Kemang, Jakarta Selatan"
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Tanggal Pengambilan
              </label>
              <input
                type="date"
                value={capturedDate}
                onChange={(e) => setCapturedDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground tabular-nums"
              />
            </div>
          </div>

          {/* Optional EXIF */}
          <div className="space-y-2 pt-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Metadata Kamera & EXIF (opsional)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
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
                placeholder="Lensa (cth. Summilux 28mm)"
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <input
                type="text"
                value={focalLength}
                onChange={(e) => setFocalLength(e.target.value)}
                placeholder="28mm"
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
              />
              <input
                type="text"
                value={aperture}
                onChange={(e) => setAperture(e.target.value)}
                placeholder="f/5.6"
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
              />
              <input
                type="text"
                value={shutter}
                onChange={(e) => setShutter(e.target.value)}
                placeholder="1/250s"
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
              />
              <input
                type="text"
                value={iso}
                onChange={(e) => setIso(e.target.value)}
                placeholder="ISO 100"
                className="px-2.5 py-1.5 text-xs rounded-md border border-border bg-background text-foreground font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Tag (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="arsitektur, bayangan, editorial"
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">
              Catatan & Konteks Visual
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Konteks pemotretan, pencahayaan, atau kebutuhan publikasi..."
              className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
            >
              Simpan Foto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
