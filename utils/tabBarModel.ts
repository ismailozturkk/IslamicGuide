export interface TabDefinition {
  name: "MainScreen" | "Quran" | "ToolsScreen" | "SettingScreen" | "ProfilScreen";
  labelKey: string;
  defaultLabel: string;
  family: "Ionicons" | "MaterialCommunityIcons";
  icon: string;
  iconOutline: string;
  sf: string;
  selectedSf: string;
  label?: string;
}

export const TAB_DEFINITIONS: readonly TabDefinition[] = Object.freeze([
  {
    name: "MainScreen",
    labelKey: "tabs.home",
    defaultLabel: "Anasayfa",
    family: "Ionicons",
    icon: "home",
    iconOutline: "home-outline",
    sf: "house",
    selectedSf: "house.fill",
  },
  {
    name: "Quran",
    labelKey: "tabs.quran",
    defaultLabel: "Kur'an",
    family: "MaterialCommunityIcons",
    icon: "book-open-variant",
    iconOutline: "book-open-variant-outline",
    sf: "book",
    selectedSf: "book.fill",
  },
  {
    name: "ToolsScreen",
    labelKey: "tabs.tools",
    defaultLabel: "Araçlar",
    family: "Ionicons",
    icon: "grid",
    iconOutline: "grid-outline",
    sf: "square.grid.2x2",
    selectedSf: "square.grid.2x2.fill",
  },
  {
    name: "SettingScreen",
    labelKey: "tabs.settings",
    defaultLabel: "Ayarlar",
    family: "Ionicons",
    icon: "settings",
    iconOutline: "settings-outline",
    sf: "gearshape",
    selectedSf: "gearshape.fill",
  },
  {
    name: "ProfilScreen",
    labelKey: "tabs.profile",
    defaultLabel: "Profil",
    family: "Ionicons",
    icon: "person-circle",
    iconOutline: "person-circle-outline",
    sf: "person.crop.circle",
    selectedSf: "person.crop.circle.fill",
  },
]);

export type TabName = TabDefinition["name"];

export const TAB_NAMES: readonly TabName[] = Object.freeze(
  TAB_DEFINITIONS.map(({ name }) => name),
);

export const isTabName = (name: unknown): name is TabName =>
  typeof name === "string" && (TAB_NAMES as readonly string[]).includes(name);

export const initialTabName = (name?: unknown): TabName =>
  isTabName(name) ? name : "MainScreen";

// Yapay zeka asistanı bir SEKME DEĞİL, çubuğun yanındaki ayrık yuvarlak bir
// eylem düğmesidir: dokununca sohbeti açar, hiçbir ekranı seçili yapmaz.
export const AI_ACTION = Object.freeze({
  key: "ai",
  family: "Ionicons" as const,
  icon: "sparkles",
  sf: "sparkles",
});

export interface TabState {
  activeTab: TabName;
  provenance: number;
  mountedTabs: Set<TabName>;
}

export type TabAction =
  | {
      type: "native";
      event?: {
        selectedScreenKey?: string;
        provenance?: number;
        actionOrigin?: string;
      };
      rejected?: boolean;
    }
  | { type: "warm"; name: string }
  | { type: "select"; name: string };

export function createTabState(name?: unknown): TabState {
  const activeTab = initialTabName(name);
  return {
    activeTab,
    provenance: 0,
    mountedTabs: new Set<TabName>(["MainScreen", activeTab]),
  };
}

export function tabStateReducer(state: TabState, action: TabAction): TabState {
  if (action.type === "native") {
    const event = action.event || {};
    if (
      !isTabName(event.selectedScreenKey) ||
      typeof event.provenance !== "number" ||
      !Number.isFinite(event.provenance) ||
      event.provenance < state.provenance
    ) {
      return state;
    }
    const activeTab =
      event.actionOrigin === "programmatic-js" && !action.rejected
        ? state.activeTab
        : event.selectedScreenKey;
    if (activeTab === state.activeTab && event.provenance === state.provenance) {
      return state;
    }
    const nextMounted = new Set(state.mountedTabs);
    nextMounted.add(activeTab);
    return {
      activeTab,
      provenance: event.provenance,
      mountedTabs: nextMounted,
    };
  }
  if (!isTabName(action.name)) return state;
  if (action.type === "warm") {
    if (state.mountedTabs.has(action.name)) return state;
    const nextMounted = new Set(state.mountedTabs);
    nextMounted.add(action.name);
    return { ...state, mountedTabs: nextMounted };
  }
  if (action.type === "select") {
    if (state.activeTab === action.name) return state;
    const nextMounted = new Set(state.mountedTabs);
    nextMounted.add(action.name);
    return { ...state, activeTab: action.name, mountedTabs: nextMounted };
  }
  return state;
}

const BAR_SIDE_MARGIN = 16;
const BAR_MAX_WIDTH = 420;
const AI_BUTTON_GAP = 10;
const NATIVE_AI_EDGE = 16;
const NATIVE_AI_BOTTOM = 8;

export interface TabBarLayoutMetrics {
  width: number;
  height: number;
  bottom: number;
  padding: number;
  slotWidth: number;
  indicatorSize: number;
  indicatorWidth: number;
  indicatorHeight: number;
  barRadius: number;
  indicatorRadius: number;
  aiSize: number;
  aiGap: number;
  groupWidth: number;
  contentBottom: number;
}

export function getTabBarLayout({
  width,
  bottomInset = 0,
  mode,
}: {
  width: number;
  bottomInset?: number;
  mode?: string;
}): TabBarLayoutMetrics {
  const height = 58;
  const padding = 5;
  const barRadius = height / 2;
  const indicatorHeight = height - padding * 2;
  const aiSize = height;
  const availableWidth = Math.min(width - BAR_SIDE_MARGIN * 2, BAR_MAX_WIDTH);
  const barRoom = availableWidth - aiSize - AI_BUTTON_GAP;
  const slotWidth = Math.max(
    42,
    Math.min(68, Math.floor((barRoom - padding * 2) / TAB_NAMES.length)),
  );
  const barWidth = slotWidth * TAB_NAMES.length + padding * 2;
  const groupWidth = barWidth + AI_BUTTON_GAP + aiSize;
  const bottom = Math.max(16, bottomInset + 10);
  const indicatorWidth = slotWidth - 4;
  const indicatorRadius = Math.max(0, barRadius - padding);
  return {
    width: barWidth,
    height,
    bottom,
    padding,
    slotWidth,
    indicatorSize: indicatorHeight,
    indicatorWidth,
    indicatorHeight,
    barRadius,
    indicatorRadius,
    aiSize,
    aiGap: AI_BUTTON_GAP,
    groupWidth,
    contentBottom: mode === "native-ios" ? bottomInset + 88 : bottom + height + 16,
  };
}

export function getAiButtonCenter({
  width,
  height,
  layout,
  mode,
  bottomInset = 0,
  rtl = false,
}: {
  width: number;
  height: number;
  layout: TabBarLayoutMetrics;
  mode?: string;
  bottomInset?: number;
  rtl?: boolean;
}) {
  const half = layout.aiSize / 2;
  if (mode === "native-ios") {
    const x = rtl ? NATIVE_AI_EDGE + half : width - NATIVE_AI_EDGE - half;
    return { x, y: height - bottomInset - NATIVE_AI_BOTTOM - half };
  }
  const trailingEdge = (width + layout.groupWidth) / 2;
  return {
    x: rtl ? width - trailingEdge + half : trailingEdge - half,
    y: height - layout.bottom - half,
  };
}
