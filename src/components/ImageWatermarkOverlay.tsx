import { useId } from "react";

/**
 * On-screen watermark: logo (white) + tagtalesgallery.com.
 * Mode: both | text (diagonal labels) | logo (corner mark).
 */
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

export default function ImageWatermarkOverlay({
  mode = "both",
}: {
  mode?: WatermarkMode;
}) {
  const patternId = `filigrana-${useId().replace(/[^\w-]/g, "")}`;
  const showText = mode === "both" || mode === "text";
  const showLogo = mode === "both" || mode === "logo";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[5] select-none overflow-hidden"
      aria-hidden="true"
    >
      {showText && (
        <svg className="absolute inset-0 h-full w-full text-[11px] opacity-[0.28] md:text-sm">
          <defs>
            {/* Una sola piastrella ripetuta: due scritte sfalsate, con ombra scura per leggerle sui fondi chiari. */}
            <pattern id={patternId} width="230" height="150" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
              {[[4, 30], [119, 105], [-111, 105]].map(([x, y]) => (
                <g key={`${x}-${y}`} fontFamily="Karla, sans-serif" fontSize="1em" letterSpacing="0.18em">
                  <text x={x} y={y + 1} fill="#000" fillOpacity="0.85">tagtalesgallery.com</text>
                  <text x={x} y={y} fill="#fff">tagtalesgallery.com</text>
                </g>
              ))}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      )}

      {showLogo && (
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-black/35 px-2.5 py-1.5 backdrop-blur-[2px] md:bottom-5 md:left-5 md:gap-2.5 md:px-3 md:py-2">
          <img
            src="/TAGTALES-2lines-white.png"
            alt=""
            className="h-8 w-auto object-contain mix-blend-screen md:h-10"
            draggable={false}
          />
        </div>
      )}
    </div>
  );
}

export function buildWatermarkedSrc(
  originalUrl: string,
  mode: WatermarkMode = "both",
): string {
  if (!originalUrl?.trim()) return originalUrl;
  const params = new URLSearchParams({
    src: originalUrl,
    mode,
  });
  return `/api/media/watermark?${params.toString()}`;
}

export function resolveExhibitionImageSrc(img: {
  url?: string;
  watermarkEnabled?: boolean;
  watermarkMode?: WatermarkMode | "" | null;
}): string {
  const url = img.url || "";
  if (!url) return "";
  const mode = resolveWatermarkMode(img);
  if (mode && !/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)) {
    return buildWatermarkedSrc(url, mode);
  }
  return url;
}
