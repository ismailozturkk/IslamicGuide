import React, { useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AdaptiveBlurView from "../common/AdaptiveBlurView";
import GlassSurface from "../common/GlassSurface";
import { tabBarNativeSupport } from "../../services/tabBarCapabilities";
import { alpha, isLightSurface } from "../../utils/colorUtils";
import { surfaceBlurAppearance } from "../../utils/surfaceBlur";
import { ThemePalette } from "../../theme/Theme";
import { TabBarMode } from "../../utils/tabBarCapabilities";

interface GlassBoundaryProps {
  onFailure: () => void;
  children: React.ReactNode;
}

class GlassBoundary extends React.Component<
  GlassBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function AndroidGlassSurface({
  theme,
  onFailure,
  cornerRadius = 32,
}: {
  theme: ThemePalette;
  onFailure: () => void;
  cornerRadius?: number;
}) {
  const [ready, setReady] = useState(false);
  const Glass = tabBarNativeSupport.AndroidGlass;
  const blur = surfaceBlurAppearance(theme.ui.level2 || theme.ui.level1);
  if (!Glass) return null;
  return (
    <GlassBoundary onFailure={onFailure}>
      <Glass
        testID="tab-glass-surface"
        providerId="islamicguide-tabs"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        cornerRadius={cornerRadius}
        tint={alpha(blur.surface, blur.tint === "light" ? 0.26 : 0.32)}
        blurRadius={12}
        refractionHeight={8}
        refractionAmount={5}
        saturation={1.15}
        chromaticAberration={0.025}
        noiseAlpha={0.008}
        highlightAlpha={blur.tint === "light" ? 0.5 : 0.32}
        highlightWidth={0.75}
        onRenderStatus={({
          nativeEvent,
        }: {
          nativeEvent: { status: string };
        }) => {
          if (nativeEvent.status === "failed") onFailure();
          else if (nativeEvent.status === "ready") setReady(true);
        }}
      />
      {!ready && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: alpha(blur.surface, 0.9) },
          ]}
        />
      )}
    </GlassBoundary>
  );
}

export interface TabBarGlassPlateProps {
  mode: TabBarMode;
  theme: ThemePalette;
  blurTarget?: any;
  onGlassFailure: () => void;
  radius: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export default function TabBarGlassPlate({
  mode,
  theme,
  blurTarget,
  onGlassFailure,
  radius,
  style,
  children,
}: TabBarGlassPlateProps) {
  const isLight = isLightSurface(theme.ui.level1);
  const blur = surfaceBlurAppearance(theme.ui.level2 || theme.ui.level1);
  return (
    <View
      style={[
        styles.plate,
        {
          borderRadius: radius,
          borderColor: isLight
            ? "rgba(0, 0, 0, 0.08)"
            : "rgba(255, 255, 255, 0.16)",
        },
        style,
      ]}
    >
      {mode === "android-glass" ? (
        <AndroidGlassSurface
          theme={theme}
          onFailure={onGlassFailure}
          cornerRadius={radius}
        />
      ) : mode === "legacy-solid" ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: alpha(blur.surface, blur.fallbackAlpha) },
          ]}
        />
      ) : (
        <GlassSurface
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
          effect="regular"
          colorScheme={isLight ? "light" : "dark"}
          fallback={
            <AdaptiveBlurView
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              tint={blur.tint}
              intensity={blur.intensity}
              blurTarget={blurTarget}
              fallbackColor={blur.surface}
              fallbackAlpha={blur.fallbackAlpha}
            >
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: alpha(blur.surface, blur.overlayAlpha) },
                ]}
              />
            </AdaptiveBlurView>
          }
        />
      )}

      {/* Specular top highlight reflection */}
      <LinearGradient
        pointerEvents="none"
        colors={[alpha("#ffffff", isLight ? 0.32 : 0.12), alpha("#ffffff", 0)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.55 }}
        style={StyleSheet.absoluteFill}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
