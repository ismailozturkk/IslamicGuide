import IconSymbol from "@/components/IconSymbol";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import { BlurView } from "expo-blur";
import React, { useEffect, useRef } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type TabItem = {
  name: string;
  family: string;
  icon: string;
  activeIcon: string;
  label: string;
};

const TAB_ITEMS: TabItem[] = [
  {
    name: "MainScreen",
    family: "Ionicons",
    icon: "home-outline",
    activeIcon: "home",
    label: "Anasayfa",
  },
  {
    name: "Quran",
    family: "MaterialCommunityIcons",
    icon: "book-open-variant-outline",
    activeIcon: "book-open-variant",
    label: "Kuran",
  },
  {
    name: "ToolsScreen",
    family: "Ionicons",
    icon: "grid-outline",
    activeIcon: "grid",
    label: "Araçlar",
  },
  {
    name: "SettingScreen",
    family: "Ionicons",
    icon: "settings-outline",
    activeIcon: "settings",
    label: "Ayarlar",
  },
  {
    name: "ProfilScreen",
    family: "Ionicons",
    icon: "person-outline",
    activeIcon: "person",
    label: "Profil",
  },
];

// ─── Single Tab Item ────────────────────────────────────────────────────────

type AnimatedTabItemProps = {
  item: TabItem;
  isActive: boolean;
  onPress: () => void;
  onLayout: (e: LayoutChangeEvent) => void;
  index: number;
};

function AnimatedTabItem({
  item,
  isActive,
  onPress,
  onLayout,
  index,
}: AnimatedTabItemProps) {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();

  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const bounceY = useSharedValue(0);
  const entranceY = useSharedValue(50);
  const entranceOpacity = useSharedValue(0);

  // Staggered entrance per tab
  useEffect(() => {
    const delay = index * 50 + 60;
    entranceY.value = withDelay(
      delay,
      withSpring(0, { damping: 15, stiffness: 160, mass: 0.9 }),
    );
    entranceOpacity.value = withDelay(delay, withTiming(1, { duration: 240 }));
  }, []);

  useEffect(() => {
    if (isActive) {
      bounceY.value = withSequence(
        withTiming(-7, { duration: 100, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 8, stiffness: 320, mass: 0.5 }),
      );
    }
  }, [isActive]);

  const entranceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: entranceY.value }],
    opacity: entranceOpacity.value,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: bounceY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  const handlePress = () => {
    triggerHaptic();
    // Fast squeeze (timing) → quick spring snap — total ~180ms, feels instant
    scale.value = withSequence(
      withTiming(0.78, { duration: 75, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 14, stiffness: 380, mass: 0.5 }),
    );
    rotate.value = withSequence(
      withTiming(-8, { duration: 70, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 12, stiffness: 300, mass: 0.5 }),
    );
    onPress();
  };

  const iconColor = isActive ? theme.accent : theme.text.level5;

  return (
    // onLayout burada: wrapper, tabsRow'un doğrudan flex çocuğu
    // Pressable içinde olsaydı x=0 gelirdi (Pressable kendi parent'ını doldurduğundan)
    <Animated.View
      style={[styles.tabItemWrapper, entranceStyle]}
      onLayout={onLayout}
    >
      <Pressable onPress={handlePress} style={styles.tabItemContainer}>
        <Animated.View style={iconStyle}>
          <IconSymbol
            family={item.family as any}
            name={(isActive ? item.activeIcon : item.icon) as any}
            size={25}
            color={iconColor}
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// ─── Tab Bar ────────────────────────────────────────────────────────────────

type AnimatedTabBarProps = {
  state: any;
  descriptors: any;
  navigation: any;
};

export default function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: AnimatedTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  // Bar entrance
  const barTranslateY = useSharedValue(100);
  const barOpacity = useSharedValue(0);
  const barScale = useSharedValue(0.88);

  // Sliding pill: X + dynamic width that matches active tab
  const indicatorX = useSharedValue(0);
  const pillWidth = useSharedValue(52);

  const tabWidths = useRef<number[]>(new Array(TAB_ITEMS.length).fill(0));
  const tabOffsets = useRef<number[]>(new Array(TAB_ITEMS.length).fill(0));
  const initialised = useRef(false);

  useEffect(() => {
    barTranslateY.value = withSpring(0, { damping: 18, stiffness: 160, mass: 1 });
    barOpacity.value = withTiming(1, { duration: 350 });
    barScale.value = withSpring(1, { damping: 16, stiffness: 180, mass: 0.9 });
  }, []);

  useEffect(() => {
    if (!initialised.current) return;
    const tw = tabWidths.current[state.index];
    const tx = tabOffsets.current[state.index];
    indicatorX.value = withSpring(tx, { damping: 18, stiffness: 220, mass: 0.7 });
    pillWidth.value = withSpring(tw, { damping: 18, stiffness: 220, mass: 0.7 });
  }, [state.index]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: barTranslateY.value }, { scale: barScale.value }],
    opacity: barOpacity.value,
  }));

  // Pill animates to cover the active tab exactly
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: pillWidth.value,
  }));

  const handleLayout = (index: number, e: LayoutChangeEvent) => {
    const { width, x } = e.nativeEvent.layout;
    tabWidths.current[index] = width;
    tabOffsets.current[index] = x;

    if (tabWidths.current.every((w) => w > 0) && !initialised.current) {
      initialised.current = true;
      // Set instantly (no animation) so pill is in the right spot from the start
      indicatorX.value = tabOffsets.current[state.index];
      pillWidth.value = tabWidths.current[state.index];
    }
  };

  const bottomOffset = insets.bottom > 0 ? insets.bottom + 6 : 20;

  return (
    <Animated.View
      style={[styles.container, { bottom: bottomOffset }, barStyle]}
    >
      <BlurView
        tint="dark"
        intensity={60}
        experimentalBlurMethod="dimezisBlurView"
        style={[styles.blurContainer, { borderColor: `${theme.ui.level4}60` }]}
      >
        {/* Sliding pill fills the active tab exactly */}
        <Animated.View
          style={[
            styles.slidingPill,
            { backgroundColor: `${theme.accent}28`, shadowColor: theme.accent },
            indicatorStyle,
          ]}
        />

        <View style={styles.tabsRow}>
          {state.routes.map((route: any, index: number) => {
            const tabItem = TAB_ITEMS.find((t) => t.name === route.name);
            if (!tabItem) return null;

            const isActive = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isActive && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <AnimatedTabItem
                key={route.key}
                item={tabItem}
                isActive={isActive}
                onPress={onPress}
                onLayout={(e) => handleLayout(index, e)}
                index={index}
              />
            );
          })}
        </View>
      </BlurView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 48,
    right: 48,
  },
  blurContainer: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  slidingPill: {
    position: "absolute",
    top: 4,
    left: 4,
    height: 44,
    borderRadius: 999,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 5,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  tabItemWrapper: {
    flex: 1,
  },
  tabItemContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: 44,
  },
});
