export type WatermarkMode = "both" | "text" | "logo";

export function resolveWatermarkMode(img: {
  watermarkEnabled?: boolean;
  watermarkMode?: WatermarkMode | "" | null;
}): WatermarkMode | null {
  if (img.watermarkMode === "both" || img.watermarkMode === "text" || img.watermarkMode === "logo") {
    return img.watermarkMode;
  }
  // Legacy: boolean toggle → both layers
  if (img.watermarkEnabled) return "both";
  return null;
}
