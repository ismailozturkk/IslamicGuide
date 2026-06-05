import IconSymbol from "@/components/IconSymbol";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import React, { memo, useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type QuranScrollJumpButtonsProps = {
  canScrollToTop: boolean;
  canScrollToBottom: boolean;
  onScrollToTop: () => void;
  onScrollToBottom: () => void;
  bottomOffset?: number;
};

const QuranScrollJumpButtons = ({
  canScrollToTop,
  canScrollToBottom,
  onScrollToTop,
  onScrollToBottom,
  bottomOffset = 20,
}: QuranScrollJumpButtonsProps) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { triggerHaptic } = useHaptics();
  const visible = canScrollToTop || canScrollToBottom;
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 5,
    }).start();
  }, [anim, visible]);

  if (!visible) return null;

  const containerStyle = {
    bottom: insets.bottom + bottomOffset,
    opacity: anim,
    transform: [
      {
        scale: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.92, 1],
        }),
      },
    ],
  };

  const handlePress = (callback: () => void) => {
    triggerHaptic();
    callback();
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.container, containerStyle]}
    >
      <View
        style={[
          styles.buttonStack,
          {
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level4,
            shadowColor: theme.text.level1,
          },
        ]}
      >
        {canScrollToTop && (
          <Pressable
            onPress={() => handlePress(onScrollToTop)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.pressedButton,
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="chevron-up"
              size={22}
              color={theme.accent}
            />
          </Pressable>
        )}
        {canScrollToTop && canScrollToBottom && (
          <View
            style={[styles.divider, { backgroundColor: theme.ui.level4 }]}
          />
        )}
        {canScrollToBottom && (
          <Pressable
            onPress={() => handlePress(onScrollToBottom)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.pressedButton,
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="chevron-down"
              size={22}
              color={theme.accent}
            />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
};

QuranScrollJumpButtons.displayName = "QuranScrollJumpButtons";

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 16,
    zIndex: 40,
    elevation: 25,
  },
  buttonStack: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  iconButton: {
    width: 46,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  pressedButton: {
    opacity: 0.72,
  },
  divider: {
    height: 1,
    width: "100%",
  },
});

export default memo(QuranScrollJumpButtons);
