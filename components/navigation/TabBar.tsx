import React, { memo, useCallback, useEffect, useRef } from "react";
import { I18nManager, StyleSheet, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import IconSymbol from "../IconSymbol";
import TabBarGlassPlate from "./TabBarGlass";
import TabBarAiButton from "./TabBarAiButton";
import { useHaptics } from "../../hooks/useHaptics";
import { alpha, isLightSurface } from "../../utils/colorUtils";
import { TAB_BAR_COLLAPSE_SCALE_DELTA } from "../../utils/tabBarCollapse";
import {
  TAB_NAMES,
  TabBarLayoutMetrics,
  TabDefinition,
  TabName,
} from "../../utils/tabBarModel";
import { useTabBarLayout } from "../../context/TabBarLayoutContext";
import { ThemePalette } from "../../theme/Theme";
import { TabBarMode } from "../../utils/tabBarCapabilities";

const SPRING = { mass: 0.6, damping: 18, stiffness: 220 };
const DRAG_SNAP = { mass: 0.5, damping: 20, stiffness: 260 };
const DRAG_GROW = { damping: 16, stiffness: 260 };
const DRAG_RELEASE_BOUNCE = { mass: 0.7, damping: 11, stiffness: 210 };
const DRAG_SCALE_X = 1.24;
const DRAG_SCALE_Y = 1.22;
const COLLAPSE_SCALE_DELTA = TAB_BAR_COLLAPSE_SCALE_DELTA;
const COLLAPSE_TRANSLATE_Y = 8;

interface TabButtonProps {
  tab: TabDefinition;
  selected: boolean;
  onPress: (name: TabName) => void;
  onReleasePill: (name: TabName) => void;
  theme: ThemePalette;
  reduceMotion?: boolean;
  isLight: boolean;
}

const TabButton = memo(function TabButton({
  tab,
  selected,
  onPress,
  onReleasePill,
  theme,
  reduceMotion,
  isLight,
}: TabButtonProps) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const activeColor = theme.accent || (isLight ? "#007AFF" : "#0A84FF");
  const idleColor =
    theme.text?.level4 ||
    theme.text?.level5 ||
    (isLight ? "#636366" : "#8E8E93");

  return (
    <TouchableOpacity
      testID={`tab-${tab.name}`}
      accessibilityRole="tab"
      accessibilityLabel={tab.label || tab.defaultLabel}
      accessibilityState={{ selected }}
      activeOpacity={1}
      style={styles.tab}
      onPress={() => onPress(tab.name)}
      onPressIn={() => {
        scale.value = reduceMotion ? 1 : withSpring(0.9, SPRING);
      }}
      onPressOut={() => {
        scale.value = reduceMotion ? 1 : withSpring(1, SPRING);
        onReleasePill(tab.name);
      }}
    >
      <Animated.View
        style={[styles.tabContent, style]}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.iconWrap}>
          <IconSymbol
            family={tab.family}
            name={selected ? tab.icon : tab.iconOutline || tab.icon}
            size={24}
            color={selected ? activeColor : idleColor}
          />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
});

export interface TabBarProps {
  tabs: readonly TabDefinition[];
  activeTab: TabName;
  onSelect: (name: TabName) => void;
  aiAction?: { label: string; onPress: () => void } | null;
  mode: TabBarMode;
  layout: TabBarLayoutMetrics;
  theme: ThemePalette;
  blurTarget?: any;
  reduceMotion?: boolean;
  onGlassFailure: () => void;
}

export default function TabBar({
  tabs,
  activeTab,
  onSelect,
  aiAction,
  mode,
  layout,
  theme,
  blurTarget,
  reduceMotion,
  onGlassFailure,
}: TabBarProps) {
  const isLight = isLightSurface(theme.ui.level1);
  const { tabBarCollapse } = useTabBarLayout();
  const { triggerSelection } = useHaptics();
  const index = Math.max(0, TAB_NAMES.indexOf(activeTab));
  const visualIndex = I18nManager.isRTL ? TAB_NAMES.length - 1 - index : index;
  const targetX = visualIndex * layout.slotWidth;
  const offset = useSharedValue(targetX);
  const pillScaleX = useSharedValue(1);
  const pillScaleY = useSharedValue(1);
  const previousWidth = useRef(layout.width);
  const isDragging = useRef(false);
  const suppressNextPulse = useRef(false);
  const hasMounted = useRef(false);
  const hoverIndex = useSharedValue(visualIndex);
  const dragActive = useSharedValue(false);

  const setDraggingFlag = useCallback((value: boolean) => {
    isDragging.current = value;
  }, []);

  const pulseHaptic = useCallback(() => {
    triggerSelection();
  }, [triggerSelection]);

  const commitDragSelection = useCallback(
    (visualIdx: number) => {
      const idx = I18nManager.isRTL
        ? TAB_NAMES.length - 1 - visualIdx
        : visualIdx;
      const targetTab = TAB_NAMES[idx];
      if (!targetTab) return;
      if (targetTab !== activeTab) {
        suppressNextPulse.current = true;
      }
      onSelect(targetTab);
    },
    [onSelect, activeTab],
  );

  const releasePill = useCallback(
    (tabName: TabName) => {
      if (isDragging.current) return;
      const idx = TAB_NAMES.indexOf(tabName);
      if (idx < 0) return;
      const visualIdx = I18nManager.isRTL ? TAB_NAMES.length - 1 - idx : idx;
      const slotWidth = layout.slotWidth || 1;
      if (tabName !== activeTab) {
        suppressNextPulse.current = true;
      }
      offset.value = withSpring(visualIdx * slotWidth, DRAG_SNAP);
      pillScaleX.value = withSpring(1, DRAG_RELEASE_BOUNCE);
      pillScaleY.value = withSpring(1, DRAG_RELEASE_BOUNCE);
    },
    [layout.slotWidth, activeTab, offset, pillScaleX, pillScaleY],
  );

  const collapseAnimatedStyle = useAnimatedStyle(() => {
    const progress = tabBarCollapse?.value ?? 0;
    const scale = 1 - progress * COLLAPSE_SCALE_DELTA;
    const translateY = progress * COLLAPSE_TRANSLATE_Y;
    return { transform: [{ scale }, { translateY }] };
  });

  useEffect(() => {
    const resized = previousWidth.current !== layout.width;
    previousWidth.current = layout.width;
    const suppressPulse = suppressNextPulse.current;
    suppressNextPulse.current = false;
    const firstRun = !hasMounted.current;
    hasMounted.current = true;
    if (firstRun) return;
    // Yuvarlak her durumda seçili sekmeye oturur; yalnızca zıplama atlanabilir.
    if (!isDragging.current) {
      offset.value =
        reduceMotion || resized
          ? targetX
          : withSpring(targetX, suppressPulse ? DRAG_SNAP : SPRING);
    }
    if (!reduceMotion && !resized && !isDragging.current && !suppressPulse) {
      pillScaleX.value = withSpring(
        1.2,
        { damping: 12, stiffness: 240 },
        () => {
          pillScaleX.value = withSpring(1, SPRING);
        },
      );
      pillScaleY.value = withSpring(
        1.08,
        { damping: 12, stiffness: 240 },
        () => {
          pillScaleY.value = withSpring(1, SPRING);
        },
      );
    }
  }, [targetX, layout.width, reduceMotion, offset, pillScaleX, pillScaleY]);

  const dragSlotWidth = layout.slotWidth || 1;
  const dragPadding = layout.padding || 5;
  const dragMaxOffset = (TAB_NAMES.length - 1) * dragSlotWidth;
  const dragCenterOffset = dragPadding + dragSlotWidth / 2;

  const panGesture = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onBegin((event) => {
      const clampedX = Math.max(
        0,
        Math.min(dragMaxOffset, event.x - dragCenterOffset),
      );
      const rawIndex = Math.round(clampedX / dragSlotWidth);
      const clampedIndex = Math.max(
        0,
        Math.min(TAB_NAMES.length - 1, rawIndex),
      );
      hoverIndex.value = clampedIndex;
      offset.value = withSpring(clampedIndex * dragSlotWidth, DRAG_SNAP);
      if (!reduceMotion) {
        pillScaleX.value = withSpring(DRAG_SCALE_X, DRAG_GROW);
        pillScaleY.value = withSpring(DRAG_SCALE_Y, DRAG_GROW);
      }
    })
    .onStart(() => {
      dragActive.value = true;
      runOnJS(setDraggingFlag)(true);
    })
    .onUpdate((event) => {
      const clampedX = Math.max(
        0,
        Math.min(dragMaxOffset, event.x - dragCenterOffset),
      );
      offset.value = clampedX;

      const rawIndex = Math.round(clampedX / dragSlotWidth);
      const clampedIndex = Math.max(
        0,
        Math.min(TAB_NAMES.length - 1, rawIndex),
      );
      if (clampedIndex !== hoverIndex.value) {
        hoverIndex.value = clampedIndex;
        runOnJS(pulseHaptic)();
      }
    })
    .onEnd(() => {
      offset.value = withSpring(hoverIndex.value * dragSlotWidth, DRAG_SNAP);
      pillScaleX.value = withSpring(1, DRAG_RELEASE_BOUNCE);
      pillScaleY.value = withSpring(1, DRAG_RELEASE_BOUNCE);
      if (dragActive.value) {
        runOnJS(commitDragSelection)(hoverIndex.value);
      }
    })
    .onFinalize(() => {
      dragActive.value = false;
      runOnJS(setDraggingFlag)(false);
    });

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offset.value },
      { scaleX: pillScaleX.value },
      { scaleY: pillScaleY.value },
    ],
  }));

  const barRadius = layout.barRadius || layout.height / 2;
  const gap = layout.padding ?? 5;
  const indicatorWidth =
    layout.indicatorWidth || Math.max(36, layout.slotWidth - 4);
  const indicatorHeight = layout.indicatorHeight || layout.height - gap * 2;
  const indicatorRadius =
    layout.indicatorRadius !== undefined
      ? layout.indicatorRadius
      : Math.max(0, barRadius - gap);

  const pillBg = isLight ? "rgba(0, 0, 0, 0.06)" : alpha(theme.accent, 0.2);
  const pillBorder = isLight
    ? "rgba(0, 0, 0, 0.05)"
    : "rgba(255, 255, 255, 0.14)";
  const pillGradients: [string, string] = isLight
    ? [alpha("#ffffff", 0.75), alpha("#e5e5ea", 0.45)]
    : [alpha(theme.accent, 0.26), alpha(theme.accent, 0.1)];

  return (
    <View
      pointerEvents="box-none"
      testID={`tab-bar-${mode}`}
      style={[styles.position, { bottom: layout.bottom }]}
    >
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.group,
          { gap: layout.aiGap, height: layout.height },
          collapseAnimatedStyle,
        ]}
      >
        <GestureDetector gesture={panGesture}>
          <View
            style={[
              styles.shadow,
              {
                width: layout.width,
                height: layout.height,
                borderRadius: barRadius,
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
              radius={barRadius}
              style={{ height: layout.height }}
            >
              {/* Sliding active pill indicator */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.indicator,
                  {
                    left: layout.padding,
                    top: layout.padding,
                    width: layout.slotWidth,
                    height: indicatorHeight,
                  },
                  indicatorStyle,
                ]}
              >
                <View
                  style={[
                    styles.indicatorPill,
                    {
                      width: indicatorWidth,
                      height: indicatorHeight,
                      borderRadius: indicatorRadius,
                      backgroundColor: pillBg,
                      borderColor: pillBorder,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={pillGradients}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              </Animated.View>

              {/* Tab items */}
              <View style={[styles.items, { padding: layout.padding }]}>
                {tabs.map((tab) => (
                  <TabButton
                    key={tab.name}
                    tab={tab}
                    selected={activeTab === tab.name}
                    onPress={onSelect}
                    onReleasePill={releasePill}
                    theme={theme}
                    reduceMotion={reduceMotion}
                    isLight={isLight}
                  />
                ))}
              </View>
            </TabBarGlassPlate>
          </View>
        </GestureDetector>
        {aiAction ? (
          <TabBarAiButton
            label={aiAction.label}
            onPress={aiAction.onPress}
            mode={mode}
            layout={layout}
            theme={theme}
            blurTarget={blurTarget}
            reduceMotion={reduceMotion}
            onGlassFailure={onGlassFailure}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 20,
  },
  group: { flexDirection: "row", alignItems: "center" },
  shadow: {
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    elevation: 10,
  },
  items: { flex: 1, flexDirection: "row", alignItems: "stretch" },
  tab: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  tabContent: { alignItems: "center", justifyContent: "center" },
  iconWrap: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  indicator: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorPill: { overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
});
