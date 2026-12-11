export type PhotoAlbum =
  | "Arsitektur"
  | "Studio & Editorial"
  | "Site Visit"
  | "Retail"
  | "Corporate"
  | "Event";

export type PhotoUsageStatus = "Siap Pakai" | "Kurasi" | "Arsip";

export type PhotoDataMode = "local" | "simulation";

export type PhotoSortBy =
  | "captured_desc"
  | "updated_desc"
  | "title_asc"
  | "album_asc";

export interface PhotoExif {
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutter?: string;
  iso?: string;
  resolution?: string;
}

export interface PhotoRecord {
  id: string;
  title: string;
  client: string;
  album: PhotoAlbum;
  status: PhotoUsageStatus;
  imageUrl: string;
  capturedDate: string;
  location: string;
  photographer: string;
  exif: PhotoExif;
  isStarred: boolean;
  tags: string[];
  caption: string;
  createdAt: string;
  updatedAt: string;
}
