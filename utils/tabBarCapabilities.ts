// utils/tabBarCapabilities.ts
import { resolveBlurPlan } from "./blurSupport";

export type TabBarMode = "native-ios" | "android-glass" | "legacy-blur" | "legacy-solid";

export interface ResolveTabBarModeInput {
  platform?: string;
  apiLevel?: number | string | null;
  effectMode?: "full" | "balanced" | "off";
  accessibilityReady?: boolean;
  reduceTransparency?: boolean;
  highContrast?: boolean;
  nativeTabsAvailable?: boolean;
  iosGlassAvailable?: boolean;
  androidGlassAvailable?: boolean;
  rendererFailed?: boolean;
  hasBlurTarget?: boolean;
}

export function resolveTabBarMode({
  platform,
  apiLevel,
  effectMode = "full",
  accessibilityReady = false,
  reduceTransparency = false,
  highContrast = false,
  nativeTabsAvailable = false,
  androidGlassAvailable = false,
  rendererFailed = false,
  hasBlurTarget = false,
}: ResolveTabBarModeInput = {}): TabBarMode {
  const solid =
    effectMode === "off" ||
    reduceTransparency ||
    highContrast ||
    !accessibilityReady;

  if (!solid && !rendererFailed && effectMode === "full") {
    const iosVersion = Number.parseInt(String(apiLevel), 10) || 0;
    if (platform === "ios" && iosVersion >= 18 && nativeTabsAvailable) {
      return "native-ios";
    }
    if (
      platform === "android" &&
      typeof apiLevel === "number" &&
      apiLevel >= 33 &&
      androidGlassAvailable
    ) {
      return "android-glass";
    }
  }

  const blur = resolveBlurPlan({
    platform,
    apiLevel,
    blurEnabled: !solid,
    hasTarget: hasBlurTarget,
  });
  return blur.native ? "legacy-blur" : "legacy-solid";
}
