export type ProductType = "ring" | "necklace" | "earrings" | "bracelet" | "watch accessory";
export type MetalType = "yellow gold" | "rose gold" | "white gold" | "platinum" | "silver";
export type StoneType = "diamond" | "ruby" | "emerald" | "sapphire" | "pearl" | "none";
export type StyleType = "minimal" | "traditional indian" | "contemporary" | "vintage" | "avant-garde";
export type BrandCue = "Tanishq" | "CaratLane" | "Titan" | "Mia";

export type ViewKey =
  | "hero"
  | "side"
  | "back"
  | "macroSetting"
  | "macroDetail"
  | "lifestyle";

export interface ViewDefinition {
  key: ViewKey;
  label: string;
  camera: string;
  description: string;
  includeByDefault?: boolean;
}

export interface DesignRequest {
  prompt: string;
  productType: ProductType;
  metal: MetalType;
  stone: StoneType;
  style: StyleType;
  brandCues: BrandCue[];
  ornamentationLevel: number;
  lifestyleShot: boolean;
}

export interface ImageAsset {
  id: string;
  view: ViewKey;
  label: string;
  url: string;
  promptUsed: string;
  createdAt: string;
}

export interface DesignSet extends DesignRequest {
  id: string;
  createdAt: string;
  images: ImageAsset[];
}
