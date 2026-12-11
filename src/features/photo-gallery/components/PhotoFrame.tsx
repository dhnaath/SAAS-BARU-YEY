import React, { useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { isAllowedPhotoSrc } from "../photoGalleryUtils";

interface PhotoFrameProps {
  src: string;
  alt: string;
  fallbackSubtitle?: string;
  className?: string;
  imgClassName?: string;
  loading?: "lazy" | "eager";
}

export const PhotoFrame: React.FC<PhotoFrameProps> = ({
  src,
  alt,
  fallbackSubtitle,
  className,
  imgClassName,
  loading = "lazy",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const canRenderImage = Boolean(src) && isAllowedPhotoSrc(src) && !hasError;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-muted/60 select-none",
        className
      )}
    >
      {canRenderImage ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={cn("w-full h-full object-cover", imgClassName)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-muted/80 via-muted/40 to-background">
          <Camera className="w-5 h-5 text-muted-foreground/60 mb-2" />
          <p className="text-xs font-medium text-foreground/80 line-clamp-2 max-w-[220px]">
            {alt}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
            {fallbackSubtitle || "Pratinjau gambar belum tersedia"}
          </p>
        </div>
      )}
    </div>
  );
};
