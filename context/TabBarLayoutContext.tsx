// context/TabBarLayoutContext.tsx
import { createContext, useContext } from "react";
import { TAB_BAR_SCROLL_UNSET } from "@/utils/tabBarCollapse";
import type { TabBarMode } from "@/utils/tabBarCapabilities";

export interface TabBarLayoutContextValue {
  contentBottom: number;
  mode?: TabBarMode;
  activeTab?: string;
  tabBarCollapse: { value: number };
  tabBarLastScrollY: { value: number };
  onTabBarScroll: (offsetY: number) => void;
}

export const TabBarLayoutContext = createContext<TabBarLayoutContextValue>({
  contentBottom: 110,
  tabBarCollapse: { value: 0 },
  tabBarLastScrollY: { value: TAB_BAR_SCROLL_UNSET },
  onTabBarScroll: () => {},
});

export const useTabBarLayout = () => useContext(TabBarLayoutContext);
