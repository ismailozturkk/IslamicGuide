// components/common/AdaptiveBlurView.tsx
//
// BlurView'ın cihaza ve platforma duyarlı sarmalayıcısı (seelogd mimarisi).

import React from "react";
import { Platform, StyleProp, View, ViewProps, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { alpha } from "@/utils/colorUtils";
import {
  blurFallbackAlpha,
  isUserDisabledBlur,
  resolveBlurPlan,
  unavailableBlurLayer,
} from "@/utils/blurSupport";

export { blurFallbackAlpha };

export interface AdaptiveBlurViewProps extends ViewProps {
  tint?: "dark" | "light";
  intensity?: number;
  blurTarget?: { current: any } | null;
  fallbackColor?: string;
  fallbackAlpha?: number;
  blurEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  [key: string]: any;
}

const AdaptiveBlurView: React.FC<AdaptiveBlurViewProps> = ({
  tint = "dark",
  intensity = 50,
  blurTarget,
  fallbackColor,
  fallbackAlpha,
  blurEnabled = true,
  style,
  children,
  ...rest
}) => {
  const plan = resolveBlurPlan({
    platform: Platform.OS,
    apiLevel: Platform.Version,
    blurEnabled,
    hasTarget: Boolean(blurTarget),
  });

  if (plan.native) {
    return (
      <BlurView
        tint={tint}
        intensity={intensity}
        blurMethod={plan.blurMethod}
        blurTarget={blurTarget ?? undefined}
        style={style}
        {...rest}
      >
        {children}
      </BlurView>
    );
  }

  const {
    blurMethod: _blurMethod,
    blurReductionFactor: _blurReductionFactor,
    experimentalBlurMethod: _experimentalBlurMethod,
    ...viewProps
  } = rest;

  const userDisabled = isUserDisabledBlur(plan.reason);
  const layer = userDisabled
    ? {
        color: fallbackColor || (tint === "light" ? "#FFFFFF" : "#000000"),
        alpha: blurFallbackAlpha(intensity),
      }
    : unavailableBlurLayer(intensity, tint);

  const a = typeof fallbackAlpha === "number" ? fallbackAlpha : layer.alpha;
  const base = fallbackColor || layer.color;

  return (
    <View style={[style, { backgroundColor: alpha(base, a) }]} {...viewProps}>
      {children}
    </View>
  );
};

export default AdaptiveBlurView;
