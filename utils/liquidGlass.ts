// utils/liquidGlass.ts
//
// iOS 26+ Liquid Glass (UIGlassEffect) karar mantığı (seelogd mimarisi).

export const LIQUID_GLASS_MIN_IOS = 26;

export interface GlassPlanInput {
  platform?: string;
  supported?: boolean;
  effectsEnabled?: boolean;
}

export function resolveGlassPlan({
  platform,
  supported = false,
  effectsEnabled = true,
}: GlassPlanInput = {}): { native: boolean; reason: string } {
  if (platform !== "ios") return { native: false, reason: "ios-degil" };
  if (!supported) return { native: false, reason: "desteklenmiyor" };
  if (!effectsEnabled) return { native: false, reason: "efektler-kapali" };
  return { native: true, reason: "ios-glass" };
}

export function glassSchemeFor(lightSurface: boolean): "light" | "dark" {
  return lightSurface ? "light" : "dark";
}

export function capsuleRadius(height?: number | null): number | null {
  return typeof height === "number" && height > 0 ? height / 2 : null;
}
