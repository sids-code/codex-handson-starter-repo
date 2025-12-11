import { ViewDefinition } from "@/types";

export const VIEW_DEFINITIONS: ViewDefinition[] = [
  {
    key: "hero",
    label: "Hero (3/4 view)",
    camera:
      "studio 3/4 angle, product centered, soft diffused key light, high detail, shallow depth of field",
    description: "Front or angled glamour shot suitable for hero imagery.",
    includeByDefault: true,
  },
  {
    key: "side",
    label: "Side profile",
    camera:
      "strict side profile, orthographic style, f/11 for sharpness, product fills frame with white sweep background",
    description: "Side silhouette showing height and setting profile.",
    includeByDefault: true,
  },
  {
    key: "back",
    label: "Back view",
    camera:
      "rear view, neutral focal length, even lighting to show clasps and back details",
    description: "Back or underside to surface finishing and clasp.",
    includeByDefault: true,
  },
  {
    key: "macroSetting",
    label: "Macro: Gem setting",
    camera:
      "macro lens 100mm, extreme close-up of gemstone setting, high micro-contrast, shallow depth of field",
    description: "Close-up of prongs/bezel/setting craftsmanship.",
    includeByDefault: true,
  },
  {
    key: "macroDetail",
    label: "Macro: Band & hallmark",
    camera:
      "macro lens 85mm, focus on band or clasp detail, hallmark area, crisp metals and finishing",
    description: "Close-up of engraving/hallmark and finish.",
    includeByDefault: true,
  },
  {
    key: "lifestyle",
    label: "Lifestyle shot",
    camera:
      "on-model close crop, hand or neck only, soft daylight, shallow depth of field, realistic skin texture",
    description: "Lifestyle context without identifiable person.",
    includeByDefault: false,
  },
];

export function selectedViews(includeLifestyle: boolean) {
  return VIEW_DEFINITIONS.filter((v) => v.includeByDefault || includeLifestyle && v.key === "lifestyle");
}
