// services/tabBarCapabilities.ts
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, AppState, Platform, UIManager, View } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import { resolveTabBarMode, TabBarMode } from "@/utils/tabBarCapabilities";

export interface TabBarNativeSupport {
  nativeTabsAvailable: boolean;
  iosGlassAvailable: boolean;
  androidGlassAvailable: boolean;
  AndroidBackdrop: React.ComponentType<any>;
  AndroidGlass: React.ComponentType<any> | null;
}

function inspectNativeSupport(): TabBarNativeSupport {
  const result: TabBarNativeSupport = {
    nativeTabsAvailable: false,
    iosGlassAvailable: false,
    androidGlassAvailable: false,
    AndroidBackdrop: View,
    AndroidGlass: null,
  };
  try {
    if (Platform.OS === "ios") {
      const iosMajor = Number.parseInt(String(Platform.Version), 10) || 0;
      if (iosMajor >= 15) {
        const hasViewManager = Boolean(
          (UIManager as any).getViewManagerConfig?.("RNSTabsHostIOS") ||
            (UIManager as any).hasViewManagerConfig?.("RNSTabsHostIOS") ||
            (globalThis as any).__turboModuleProxy,
        );
        result.nativeTabsAvailable = hasViewManager;
      }
      const glass = requireOptionalNativeModule<any>("ExpoGlassEffect");
      result.iosGlassAvailable = Boolean(
        glass?.isLiquidGlassAvailable && glass?.isGlassEffectAPIAvailable,
      );
    } else if (
      Platform.OS === "android" &&
      typeof Platform.Version === "number" &&
      Platform.Version >= 33
    ) {
      const glass = requireOptionalNativeModule<any>("ExpoLiquidGlass");
      const provider = requireOptionalNativeModule<any>("ExpoLiquidGlassProvider");
      if (glass?.isShaderAvailable?.() && provider) {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const kit = require("liquid-glass-kit");
        result.AndroidBackdrop = kit.LiquidGlassProvider;
        result.AndroidGlass = kit.LiquidGlassView;
        result.androidGlassAvailable = true;
      }
    }
  } catch {
    // Missing native modules are expected on development clients predating glass.
  }
  return Object.freeze(result);
}

export const tabBarNativeSupport = inspectNativeSupport();

export function useTabBarCapabilities({
  hasBlurTarget,
  rendererFailed = false,
}: {
  hasBlurTarget: boolean;
  rendererFailed?: boolean;
}): { mode: TabBarMode; reduceMotion: boolean } {
  const [accessibility, setAccessibility] = useState({
    ready: true,
    reduceMotion: false,
    reduceTransparency: false,
    highContrast: false,
  });

  useEffect(() => {
    let alive = true;
    let generation = 0;

    const read = async () => {
      const version = ++generation;
      const values = await Promise.allSettled([
        AccessibilityInfo.isReduceMotionEnabled(),
        Platform.OS === "ios"
          ? AccessibilityInfo.isReduceTransparencyEnabled()
          : Promise.resolve(false),
        Platform.OS === "ios"
          ? AccessibilityInfo.isDarkerSystemColorsEnabled()
          : (AccessibilityInfo as any).isHighTextContrastEnabled?.() ??
            Promise.resolve(false),
      ]);
      if (!alive || version !== generation) return;
      const value = (index: number, fallback: boolean) =>
        values[index].status === "fulfilled"
          ? Boolean((values[index] as PromiseFulfilledResult<boolean>).value)
          : fallback;
      setAccessibility({
        ready: true,
        reduceMotion: value(0, false),
        reduceTransparency: value(1, false),
        highContrast: value(2, false),
      });
    };

    const subscriptions = [
      AccessibilityInfo.addEventListener("reduceMotionChanged", read),
      AccessibilityInfo.addEventListener("reduceTransparencyChanged", read),
      AccessibilityInfo.addEventListener("darkerSystemColorsChanged", read),
      AppState.addEventListener("change", (state) => {
        if (state === "active") read();
      }),
    ];
    read();
    return () => {
      alive = false;
      subscriptions.forEach((subscription) => subscription?.remove?.());
    };
  }, []);

  return {
    mode: resolveTabBarMode({
      platform: Platform.OS,
      apiLevel: Platform.Version,
      effectMode: "full",
      accessibilityReady: accessibility.ready,
      ...accessibility,
      ...tabBarNativeSupport,
      hasBlurTarget,
      rendererFailed,
    }),
    reduceMotion: accessibility.reduceMotion,
  };
}
