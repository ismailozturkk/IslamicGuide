import React, { memo } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import IconSymbol from "../IconSymbol";
import TabBarGlassPlate from "./TabBarGlass";
import { AI_ACTION, TabBarLayoutMetrics } from "../../utils/tabBarModel";
import { isLightSurface } from "../../utils/colorUtils";
import { ThemePalette } from "../../theme/Theme";
import { TabBarMode } from "../../utils/tabBarCapabilities";

const SPRING = { mass: 0.6, damping: 18, stiffness: 220 };
const PRESSED_SCALE = 0.9;

export interface TabBarAiButtonProps {
  label: string;
  onPress: () => void;
  mode: TabBarMode;
  layout: TabBarLayoutMetrics;
  theme: ThemePalette;
  blurTarget?: any;
  reduceMotion?: boolean;
  onGlassFailure: () => void;
}

function TabBarAiButton({
  label,
  onPress,
  mode,
  layout,
  theme,
  blurTarget,
  reduceMotion,
  onGlassFailure,
}: TabBarAiButtonProps) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const isLight = isLightSurface(theme.ui.level1);
  const size = layout.aiSize;

  return (
    <View
      testID="tab-bar-ai-shadow"
      style={[
        styles.shadow,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          shadowColor: "#000000",
          shadowOpacity: isLight ? 0.12 : 0.35,
        },
      ]}
    >
      <TabBarGlassPlate
        mode={mode}
        theme={theme}
        blurTarget={blurTarget}
        onGlassFailure={onGlassFailure}
        radius={size / 2}
        style={{ width: size, height: size }}
      >
        <TouchableOpacity
          testID={`tab-${AI_ACTION.key}`}
          accessibilityRole="button"
          accessibilityLabel={label}
          activeOpacity={1}
          style={styles.touch}
          onPress={onPress}
          onPressIn={() => {
            scale.value = reduceMotion
              ? 1
              : withSpring(PRESSED_SCALE, SPRING);
          }}
          onPressOut={() => {
            scale.value = reduceMotion ? 1 : withSpring(1, SPRING);
          }}
        >
          <Animated.View
            style={[styles.content, pressStyle]}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          >
            <IconSymbol
              family={AI_ACTION.family}
              name={AI_ACTION.icon}
              size={25}
              color={theme.accent || (isLight ? "#007AFF" : "#0A84FF")}
            />
          </Animated.View>
        </TouchableOpacity>
      </TabBarGlassPlate>
    </View>
  );
}

export default memo(TabBarAiButton);

const styles = StyleSheet.create({
  shadow: {
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    elevation: 10,
  },
  touch: { flex: 1, justifyContent: "center", alignItems: "center" },
  content: { alignItems: "center", justifyContent: "center" },
});
