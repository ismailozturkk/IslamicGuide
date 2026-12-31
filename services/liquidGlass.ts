// services/liquidGlass.ts
//
// iOS 26+ Liquid Glass (expo-glass-effect) çalışma zamanı sorgusu (seelogd mimarisi).

import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import { resolveGlassPlan } from "@/utils/liquidGlass";

function probe(): { supported: boolean; GlassView: React.ComponentType<any> | null } {
  const none = { supported: false, GlassView: null };
  if (Platform.OS !== "ios") return none;
  try {
    const native = requireOptionalNativeModule<any>("ExpoGlassEffect");
    if (!native?.isLiquidGlassAvailable || !native?.isGlassEffectAPIAvailable) {
      return none;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { GlassView } = require("expo-glass-effect");
    if (!GlassView) return none;
    return { supported: true, GlassView };
  } catch {
    return none;
  }
}

const probed = Object.freeze(probe());

export const liquidGlassSupported = probed.supported;
export const NativeGlassView = probed.GlassView;

export function useLiquidGlass(effectsEnabled = true): boolean {
  return resolveGlassPlan({
    platform: Platform.OS,
    supported: liquidGlassSupported,
    effectsEnabled,
  }).native;
}
