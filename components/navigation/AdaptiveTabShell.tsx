import React, {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  I18nManager,
  InteractionManager,
  Keyboard,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { Screen, ScreenContainer, Tabs } from "react-native-screens";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSharedValue, withTiming } from "react-native-reanimated";
import {
  BlurTargetSurface,
  BLUR_SCOPES,
  useBlurTargetRef,
} from "../common/BlurTarget";
import { TabBarLayoutContext } from "../../context/TabBarLayoutContext";
import {
  tabBarNativeSupport,
  useTabBarCapabilities,
} from "../../services/tabBarCapabilities";
import {
  AI_ACTION,
  TAB_NAMES,
  TabBarLayoutMetrics,
  TabDefinition,
  TabName,
  createTabState,
  getAiButtonCenter,
  getTabBarLayout,
  isTabName,
  tabStateReducer,
} from "../../utils/tabBarModel";
import { isLightSurface } from "../../utils/colorUtils";
import { useHaptics } from "../../hooks/useHaptics";
import {
  TAB_BAR_SCROLL_UNSET,
  advanceTabBarCollapse,
} from "../../utils/tabBarCollapse";
import { nativeTabBarScaleAvailable } from "../../services/tabBarScale";
import useAppActive from "../../hooks/useAppActive";
import NativeTabBarScale from "./NativeTabBarScale";
import TabBar from "./TabBar";
import { ThemePalette } from "../../theme/Theme";

const AndroidBackdrop = tabBarNativeSupport.AndroidBackdrop;
const NO_RESELECT_EFFECTS = {
  repeatedTabSelection: { popToRoot: false, scrollToTop: false },
};

interface NativeHostBoundaryProps {
  fallback: React.ReactNode;
  onFailure?: () => void;
  children: React.ReactNode;
}

class NativeHostBoundary extends React.Component<
  NativeHostBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onFailure?.();
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/** Hiç tamamlanmayan "thenable": Suspense altındaki ağacı dondurur. */
const NEVER_RESOLVES = { then() {} };

function Suspender({ frozen, children }: { frozen: boolean; children: React.ReactNode }) {
  if (frozen) throw NEVER_RESOLVES;
  return <>{children}</>;
}

/**
 * Görünmeyen sekmenin yeniden çizilmesini durdurur. Screen'in kendi freezeOnBlur
 * özelliği yerine İÇERİDE dondurulur: o özellik hızlı geçişlerde Screen'i
 * activityState=0 native tarafa ulaşmadan donduruyor, eski sekme üstte kalıyordu.
 */
function FrozenScene({ frozen, children }: { frozen: boolean; children: React.ReactNode }) {
  return (
    <React.Suspense fallback={null}>
      <Suspender frozen={frozen}>{children}</Suspender>
    </React.Suspense>
  );
}

const AI_SCENE = <View />;

export interface AdaptiveTabShellProps {
  tabs: readonly TabDefinition[];
  screens: Record<TabName, React.ReactNode>;
  theme: ThemePalette;
  activeRouteName?: string;
  onNavigateTab?: (name: TabName) => void;
  renderCompanion?: (layout: TabBarLayoutMetrics) => React.ReactNode;
  onAiPress?: (origin: { x: number; y: number }) => void;
  aiLabel?: string;
}

export default function AdaptiveTabShell({
  tabs,
  screens,
  theme,
  activeRouteName,
  onNavigateTab,
  renderCompanion,
  onAiPress,
  aiLabel,
}: AdaptiveTabShellProps) {
  const [state, dispatch] = useReducer(
    tabStateReducer,
    activeRouteName,
    createTabState,
  );
  const [rendererFailed, setRendererFailed] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const appActive = useAppActive();
  const blurTarget = useBlurTargetRef(BLUR_SCOPES.screen);
  const { mode, reduceMotion } = useTabBarCapabilities({
    hasBlurTarget: Boolean(blurTarget),
    rendererFailed,
  });
  const { triggerSelection } = useHaptics();
  const layout = useMemo(
    () => getTabBarLayout({ width, bottomInset: insets.bottom, mode }),
    [width, insets.bottom, mode],
  );

  const tabBarCollapse = useSharedValue(0);
  const lastScrollY = useSharedValue(TAB_BAR_SCROLL_UNSET);
  const onTabBarScroll = useCallback(
    (offsetY: number) => {
      advanceTabBarCollapse(tabBarCollapse, lastScrollY, offsetY);
    },
    [tabBarCollapse, lastScrollY],
  );

  const layoutContextValue = useMemo(
    () => ({
      ...layout,
      tabBarCollapse,
      tabBarLastScrollY: lastScrollY,
      onTabBarScroll,
    }),
    [layout, tabBarCollapse, lastScrollY, onTabBarScroll],
  );

  // Seçili sekme ile rota iki yönlü eşitlenir. Her yön YALNIZCA kendi kaynağı
  // değişince çalışır; ikisi de her farkta tetiklenirse birbirini geri alır ve
  // "Maximum update depth exceeded" ile uygulama çöker.
  const latestRouteRef = useRef({ activeRouteName, onNavigateTab });
  /** Rotaya iletilmiş ama henüz yansımamış sekme (hızlı art arda dokunuşlar). */
  const pendingTabRef = useRef<TabName | null>(null);
  useEffect(() => {
    latestRouteRef.current = { activeRouteName, onNavigateTab };
  }, [activeRouteName, onNavigateTab]);

  // Rota → sekme (derin bağlantı, geri tuşu, router.navigate)
  useEffect(() => {
    if (!isTabName(activeRouteName)) return;
    if (pendingTabRef.current && pendingTabRef.current !== activeRouteName) return;
    pendingTabRef.current = null;
    dispatch({ type: "select", name: activeRouteName });
  }, [activeRouteName]);

  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current);
    },
    [],
  );

  // Sekme → rota (kullanıcı dokunuşu)
  useEffect(() => {
    const { activeRouteName: route, onNavigateTab: navigate } = latestRouteRef.current;
    // Henüz yansımamış bir istek varsa rota o sayılır: Ana → Ayarlar → Ana
    // dokunuşunda ikinci "Ana" isteği de iletilmelidir.
    if (!route || !navigate || (pendingTabRef.current ?? route) === state.activeTab) {
      return;
    }
    pendingTabRef.current = state.activeTab;
    navigate(state.activeTab);
    if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current);
    // İstekler tek seferde işlenip rota adı hiç değişmemiş olabilir; bekleme
    // takılı kalmasın ve menü her durumda gerçek rotayla aynı olsun.
    pendingTimerRef.current = setTimeout(() => {
      pendingTabRef.current = null;
      const current = latestRouteRef.current.activeRouteName;
      if (isTabName(current)) dispatch({ type: "select", name: current });
    }, 600);
  }, [state.activeTab]);

  useEffect(() => {
    lastScrollY.value = TAB_BAR_SCROLL_UNSET;
    tabBarCollapse.value = reduceMotion ? 0 : withTiming(0, { duration: 200 });
  }, [state.activeTab, reduceMotion, lastScrollY, tabBarCollapse]);

  useEffect(() => {
    const show = () => setKeyboardVisible(true);
    const hide = () => setKeyboardVisible(false);
    const subs = [
      Keyboard.addListener("keyboardDidShow", show),
      Keyboard.addListener("keyboardDidHide", hide),
    ];
    if (Platform?.OS === "ios") {
      subs.push(
        Keyboard.addListener("keyboardWillShow", show),
        Keyboard.addListener("keyboardWillHide", hide),
      );
    }
    return () => {
      subs.forEach((s) => s.remove?.());
    };
  }, []);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const task = InteractionManager.runAfterInteractions(() => {
      TAB_NAMES.filter((name) => name !== "MainScreen").forEach(
        (name, index) => {
          timers.push(
            setTimeout(
              () => dispatch({ type: "warm", name }),
              6000 + 1200 * index,
            ),
          );
        },
      );
    });
    return () => {
      task.cancel?.();
      timers.forEach(clearTimeout);
    };
  }, []);

  const onSelect = useCallback(
    (name: TabName) => {
      if (!isTabName(name)) return;
      triggerSelection();
      dispatch({ type: "select", name });
    },
    [triggerSelection],
  );
  const onNativeSelect = useCallback(
    ({ nativeEvent }: { nativeEvent: any }) =>
      dispatch({ type: "native", event: nativeEvent }),
    [],
  );
  const onNativeRejected = useCallback(
    ({ nativeEvent }: { nativeEvent: any }) =>
      dispatch({ type: "native", event: nativeEvent, rejected: true }),
    [],
  );
  const onGlassFailure = useCallback(() => setRendererFailed(true), []);
  const nativeBarVisible = mode === "native-ios" && !keyboardVisible;

  const aiCenter = useMemo(
    () =>
      getAiButtonCenter({
        width,
        height,
        layout,
        mode,
        bottomInset: insets.bottom,
        rtl: I18nManager.isRTL,
      }),
    [width, height, layout, mode, insets.bottom],
  );
  const openAi = useCallback(() => {
    triggerSelection();
    onAiPress?.(aiCenter);
  }, [onAiPress, aiCenter, triggerSelection]);
  const onNativePrevented = useCallback(
    ({ nativeEvent }: { nativeEvent: any }) => {
      if (nativeEvent?.preventedScreenKey === AI_ACTION.key) openAi();
    },
    [openAi],
  );
  const aiAction = useMemo(
    () =>
      onAiPress
        ? { label: aiLabel || "İslami Asistan", onPress: openAi }
        : null,
    [onAiPress, aiLabel, openAi],
  );

  const nativeScaleActive =
    mode === "native-ios" && nativeTabBarScaleAvailable;
  // Android'de alt menüyü biz çiziyoruz; native sekme sunucusu yalnızca geciken
  // onay olaylarıyla hızlı dokunuşlarda menü ile içeriği ayrıştırıyordu.
  const useNativeScenes =
    Platform.OS === "ios" &&
    tabBarNativeSupport.nativeTabsAvailable &&
    !rendererFailed;
  const dark = !isLightSurface(theme.ui.level1);
  const idleColor = theme.text?.level4 || theme.text?.level5 || "#888888";
  const itemAppearance = {
    normal: {
      tabBarItemIconColor: idleColor,
      tabBarItemTitleFontColor: idleColor,
    },
    selected: {
      tabBarItemIconColor: theme.accent,
      tabBarItemTitleFontColor: theme.accent,
    },
  };
  const appearance = {
    stacked: itemAppearance,
    inline: itemAppearance,
    compactInline: itemAppearance,
  };

  const fallbackScenes = (
    <ScreenContainer style={styles.fill} hasTwoStates>
      {tabs.map((tab) =>
        state.mountedTabs.has(tab.name) ? (
          <Screen
            key={tab.name}
            activityState={state.activeTab === tab.name ? 2 : 0}
            freezeOnBlur={false}
            shouldFreeze={false}
            style={styles.scene}
          >
            <FrozenScene frozen={state.activeTab !== tab.name}>
              {screens[tab.name]}
            </FrozenScene>
          </Screen>
        ) : null,
      )}
    </ScreenContainer>
  );

  const HostComp = Tabs.Host as any;
  const ScreenComp = Tabs.Screen as any;

  return (
    <TabBarLayoutContext.Provider value={layoutContextValue}>
      <View
        testID="adaptive-tab-shell"
        style={[styles.fill, { backgroundColor: theme.ui.level1 }]}
      >
        <AndroidBackdrop
          providerId="islamicguide-tabs"
          recordingEnabled={
            mode === "android-glass" && appActive && !keyboardVisible
          }
          style={styles.fill}
        >
          <BlurTargetSurface
            name={BLUR_SCOPES.screen}
            style={styles.fill}
            collapsable={false}
          >
            {useNativeScenes ? (
              <NativeHostBoundary
                fallback={fallbackScenes}
                onFailure={onGlassFailure}
              >
                <HostComp
                  navStateRequest={{
                    selectedScreenKey: state.activeTab,
                    baseProvenance: state.provenance,
                  }}
                  rejectStaleNavStateUpdates
                  onTabSelected={onNativeSelect}
                  onTabSelectionRejected={onNativeRejected}
                  onTabSelectionPrevented={onNativePrevented}
                  tabBarHidden={!nativeBarVisible}
                  colorScheme={dark ? "dark" : "light"}
                  direction={I18nManager.isRTL ? "rtl" : "ltr"}
                  nativeContainerStyle={{ backgroundColor: theme.ui.level1 }}
                  ios={{
                    tabBarTintColor: theme.accent,
                    tabBarMinimizeBehavior: nativeScaleActive
                      ? "never"
                      : "onScrollDown",
                    tabBarControllerMode: "tabBar",
                  }}
                >
                  {tabs.map((tab) => {
                    const label = tab.label || tab.defaultLabel;
                    return (
                      <ScreenComp
                        key={tab.name}
                        screenKey={tab.name}
                        title={label}
                        tabBarItemAccessibilityLabel={label}
                        tabBarItemTestID={`tab-${tab.name}`}
                        specialEffects={NO_RESELECT_EFFECTS}
                        nativeContainerStyle={{
                          backgroundColor: theme.ui.level1,
                        }}
                        ios={{
                          icon: { type: "sfSymbol", name: tab.sf },
                          selectedIcon: {
                            type: "sfSymbol",
                            name: tab.selectedSf,
                          },
                          standardAppearance: appearance,
                          scrollEdgeAppearance: appearance,
                          overrideScrollViewContentInsetAdjustmentBehavior: false,
                        }}
                      >
                        {state.mountedTabs.has(tab.name) ? (
                          screens[tab.name]
                        ) : (
                          <View style={styles.loading}>
                            <ActivityIndicator color={theme.accent} />
                          </View>
                        )}
                      </ScreenComp>
                    );
                  })}
                  {/* Yapay zeka asistanı: SON öğe (iOS 26'da sistemin ayrık yuvarlak Liquid Glass düğmesi).
                      `preventNativeSelection` ile hiçbir zaman seçilmez; dokunuş
                      `onTabSelectionPrevented` olarak gelir ve asistan panelini açar. */}
                  {aiAction ? (
                    <ScreenComp
                      key={AI_ACTION.key}
                      screenKey={AI_ACTION.key}
                      title={aiAction.label}
                      tabBarItemAccessibilityLabel={aiAction.label}
                      tabBarItemTestID={`tab-${AI_ACTION.key}`}
                      preventNativeSelection
                      specialEffects={NO_RESELECT_EFFECTS}
                      nativeContainerStyle={{
                        backgroundColor: theme.ui.level1,
                      }}
                      ios={{
                        systemItem: "search",
                        icon: { type: "sfSymbol", name: AI_ACTION.sf },
                        standardAppearance: appearance,
                        scrollEdgeAppearance: appearance,
                        overrideScrollViewContentInsetAdjustmentBehavior: false,
                      }}
                    >
                      {AI_SCENE}
                    </ScreenComp>
                  ) : null}
                </HostComp>
              </NativeHostBoundary>
            ) : (
              fallbackScenes
            )}
          </BlurTargetSurface>
        </AndroidBackdrop>
        <View
          pointerEvents={keyboardVisible ? "none" : "box-none"}
          style={[
            styles.companionLayer,
            keyboardVisible && styles.hiddenCompanion,
          ]}
        >
          {renderCompanion?.(layout)}
        </View>
        {nativeScaleActive && <NativeTabBarScale progress={tabBarCollapse} />}
        {!nativeBarVisible && !keyboardVisible && (
          <TabBar
            tabs={tabs}
            activeTab={state.activeTab}
            onSelect={onSelect}
            aiAction={aiAction}
            mode={mode}
            layout={layout}
            theme={theme}
            blurTarget={blurTarget}
            reduceMotion={reduceMotion}
            onGlassFailure={onGlassFailure}
          />
        )}
      </View>
    </TabBarLayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scene: { ...StyleSheet.absoluteFill },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  companionLayer: { zIndex: 30 },
  hiddenCompanion: { opacity: 0 },
});
