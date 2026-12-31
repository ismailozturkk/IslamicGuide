// utils/surfaceBlur.ts
import { isLightSurface, toHex } from "./colorUtils";

export interface SurfaceBlurAppearance {
  surface: string;
  tint: "light" | "dark";
  intensity: number;
  overlayAlpha: number;
  fallbackAlpha: number;
}

export function surfaceBlurAppearance(color?: string | null): SurfaceBlurAppearance {
  const surface = toHex(color);
  const light = isLightSurface(surface);
  return {
    surface,
    tint: light ? "light" : "dark",
    intensity: light ? 45 : 50,
    overlayAlpha: light ? 0.38 : 0.28,
    fallbackAlpha: 0.9,
  };
}
