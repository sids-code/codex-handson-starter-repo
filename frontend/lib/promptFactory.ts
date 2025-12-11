import { BrandCue, DesignRequest, ViewDefinition } from "@/types";

const styleDescriptors: Record<string, string> = {
  minimal: "sleek minimal lines, clean negative space",
  "traditional indian": "regal motifs, intricate filigree, inspired by heritage Indian craftsmanship",
  contemporary: "bold sculptural forms, modern proportions",
  vintage: "art deco and vintage-inspired detailing, timeless silhouettes",
  "avant-garde": "experimental geometry, asymmetry, couture aesthetic",
};

const stoneDescriptors: Record<string, string> = {
  diamond: "brilliant-cut diamonds",
  ruby: "pigeon blood rubies",
  emerald: "colombian emeralds",
  sapphire: "royal blue sapphires",
  pearl: "luminous pearls",
  none: "no gemstones, metal-forward design",
};

const metalDescriptors: Record<string, string> = {
  "yellow gold": "18k yellow gold",
  "rose gold": "18k rose gold",
  "white gold": "18k white gold",
  platinum: "platinum",
  silver: "sterling silver",
};

function brandCueLine(brandCues: BrandCue[]) {
  if (!brandCues.length) return "";
  const cues = brandCues.join(", ");
  return `Titan-inspired refinement with cues from ${cues}, without explicit logos.`;
}

export function imagePromptFactory(
  request: DesignRequest,
  view: ViewDefinition,
): string {
  const { productType, metal, stone, style, ornamentationLevel, prompt, lifestyleShot } = request;
  const ornamentationDescriptor = ornamentationLevel <= 2
    ? "low ornamentation"
    : ornamentationLevel <= 4
      ? "balanced ornamentation"
      : ornamentationLevel <= 7
        ? "rich embellishment"
        : "highly ornate, couture-grade detailing";

  const safety = "no text, no watermarks, no brand logos, avoid depicting full faces or identifiable people.";

  const lifestyleLine = view.key === "lifestyle"
    ? "on-model crop (hand or neck only depending on product), authentic skin texture, natural pose"
    : "standalone product, isolated on white background";

  const promptSegments = [
    `${prompt}`,
    `${metalDescriptors[metal]} ${productType}`,
    stoneDescriptors[stone],
    styleDescriptors[style],
    ornamentationDescriptor,
    brandCueLine(request.brandCues),
    view.description,
    lifestyleLine,
    view.camera,
    "pure white background for catalog, photorealistic, studio lighting, high micro-detail, 8k render quality",
    safety,
  ].filter(Boolean);

  if (view.key !== "lifestyle") {
    promptSegments.push("product perfectly centered, crisp edges, shadow on white sweep backdrop");
  }

  if (lifestyleShot && view.key === "lifestyle") {
    promptSegments.push("focus on jewelry, person only as context, tasteful luxury presentation");
  }

  return promptSegments.join(", ");
}
