// utils/blurSupport.ts
//
// "Bu blur gerçekten çizilecek mi?" kararının saf mantığı (seelogd mimarisi).

export const ANDROID_BLUR_MIN_API = 31;
export const ANDROID_BLUR_METHOD = "dimezisBlurViewSdk31Plus" as const;

export function androidSupportsNativeBlur(apiLevel: unknown): boolean {
  return typeof apiLevel === "number" && apiLevel >= ANDROID_BLUR_MIN_API;
}

export interface BlurPlanInput {
  platform?: string;
  apiLevel?: number | string | null;
  blurEnabled?: boolean;
  hasTarget?: boolean;
}

export interface BlurPlan {
  native: boolean;
  blurMethod: typeof ANDROID_BLUR_METHOD | undefined;
  reason: string;
}

export function resolveBlurPlan({
  platform,
  apiLevel = null,
  blurEnabled = true,
  hasTarget = false,
}: BlurPlanInput = {}): BlurPlan {
  if (!blurEnabled) {
    return { native: false, blurMethod: undefined, reason: "mod-kapali" };
  }

  if (platform === "ios") {
    return { native: true, blurMethod: undefined, reason: "ios" };
  }

  if (platform === "android") {
    if (!androidSupportsNativeBlur(apiLevel)) {
      return { native: false, blurMethod: undefined, reason: "android-eski-api" };
    }
    if (!hasTarget) {
      return { native: false, blurMethod: undefined, reason: "android-hedef-yok" };
    }
    return { native: true, blurMethod: ANDROID_BLUR_METHOD, reason: "android" };
  }

  return { native: false, blurMethod: undefined, reason: "platform-bilinmiyor" };
}

const FALLBACK_ALPHA_FLOOR = 0.3;
const FALLBACK_ALPHA_CEIL = 0.85;

export function blurFallbackAlpha(intensity = 50): number {
  const i = typeof intensity === "number" && intensity > 0 ? intensity : 50;
  const scaled = 0.2 + (i / 100) * 0.6;
  return Math.min(FALLBACK_ALPHA_CEIL, Math.max(FALLBACK_ALPHA_FLOOR, scaled));
}

const UNAVAILABLE_TINTS = {
  dark: { color: "#191919", factor: 0.69 },
  light: { color: "#F9F9F9", factor: 0.78 },
} as const;

export function unavailableBlurLayer(
  intensity = 50,
  tint: "light" | "dark" = "dark",
): { color: string; alpha: number } {
  const i = typeof intensity === "number" && intensity > 0 ? intensity : 50;
  const t = UNAVAILABLE_TINTS[tint] || UNAVAILABLE_TINTS.dark;
  return { color: t.color, alpha: Math.min(1, (i / 100) * t.factor) };
}

export const isUserDisabledBlur = (reason: string): boolean =>
  reason === "mod-kapali";
