export type DesignObjectType = "text" | "rect" | "circle" | "badge" | "card";

export type TextAlign = "left" | "center" | "right";
export type FontWeight = "normal" | "semibold" | "bold";

export type PagePresetId = "slide_16_9" | "poster_a4" | "social_square" | "banner_wide";

export interface DesignObject {
  id: string;
  type: DesignObjectType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number; // 0 - 100
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
  // Text-capable properties
  text?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: FontWeight;
  textAlign?: TextAlign;
  // State
  locked?: boolean;
  hidden?: boolean;
}

export interface DesignPage {
  id: string;
  title: string;
  background: string;
  objects: DesignObject[];
}

export interface DesignDocument {
  id: string;
  name: string;
  presetId: PagePresetId;
  width: number;
  height: number;
  pages: DesignPage[];
  updatedAt: string;
}
