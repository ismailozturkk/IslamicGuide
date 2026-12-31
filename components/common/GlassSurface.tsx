// components/common/GlassSurface.tsx
//
// iOS 26+ Liquid Glass yüzeyi — expo-glass-effect GlassView sarmalayıcısı (seelogd mimarisi).

import React from "react";
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from "react-native";
import AdaptiveBlurView from "./AdaptiveBlurView";
import { useTheme } from "@/hooks/useTheme";
import { NativeGlassView, useLiquidGlass } from "@/services/liquidGlass";
import { isLightSurface } from "@/utils/colorUtils";
import { glassSchemeFor } from "@/utils/liquidGlass";

export function useGlassScheme(override?: "light" | "dark"): "light" | "dark" {
  const theme = useTheme();
  if (override === "light" || override === "dark") return override;
  return glassSchemeFor(isLightSurface(theme.ui.level1));
}

export interface GlassSurfaceProps extends ViewProps {
  radius?: number | null;
  variant?: "regular" | "clear";
  effect?: "regular" | "clear";
  scheme?: "light" | "dark";
  colorScheme?: "light" | "dark";
  tint?: string;
  interactive?: boolean;
  fallback?: React.ReactNode;
  fallbackBlur?: {
    tint?: "light" | "dark";
    intensity?: number;
    blurTarget?: { current: any } | null;
  };
  fallbackStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export default function GlassSurface({
  radius,
  variant,
  effect,
  scheme,
  colorScheme,
  tint,
  interactive = false,
  fallback,
  fallbackBlur,
  fallbackStyle,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const glass = useLiquidGlass();
  const resolvedVariant = effect ?? variant ?? "regular";
  const resolvedScheme = useGlassScheme(colorScheme ?? scheme);

  if (glass && NativeGlassView) {
    return (
      <NativeGlassView
        glassEffectStyle={resolvedVariant}
        colorScheme={resolvedScheme}
        tintColor={tint}
        isInteractive={interactive}
        style={[
          style,
          typeof radius === "number" ? { borderRadius: radius } : null,
        ]}
        {...rest}
      >
        {children}
      </NativeGlassView>
    );
  }

  const shape = typeof radius === "number" ? { borderRadius: radius } : null;

  if (fallback) {
    return (
      <View style={[style, fallbackStyle, shape, styles.clip]} {...rest}>
        {fallback}
        {children}
      </View>
    );
  }

  if (fallbackBlur) {
    return (
      <AdaptiveBlurView
        tint={fallbackBlur.tint ?? "dark"}
        intensity={fallbackBlur.intensity ?? 60}
        blurTarget={fallbackBlur.blurTarget}
        style={[style, fallbackStyle, shape, styles.clip]}
        {...rest}
      >
        {children}
      </AdaptiveBlurView>
    );
  }

  return (
    <View style={[style, fallbackStyle, shape]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
});
