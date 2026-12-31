// services/tabBarScale.ts
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import {
  TAB_BAR_MIN_SCALE,
  TAB_BAR_NATIVE_SCALE_ENABLED,
} from "@/utils/tabBarCollapse";

const NativeTabBarScale =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<any>("SeelogdTabBarScale")
    : null;

function probeSupport(): boolean {
  if (!NativeTabBarScale) return false;
  try {
    return NativeTabBarScale.isSupported() === true;
  } catch {
    return false;
  }
}

export const nativeTabBarScaleAvailable =
  TAB_BAR_NATIVE_SCALE_ENABLED && probeSupport();

export function setNativeTabBarProgress(progress: number): void {
  if (!nativeTabBarScaleAvailable) return;
  try {
    NativeTabBarScale.setProgress(progress, TAB_BAR_MIN_SCALE);
  } catch {}
}

export function resetNativeTabBarScale(): void {
  if (!nativeTabBarScaleAvailable) return;
  try {
    NativeTabBarScale.reset();
  } catch {}
}
