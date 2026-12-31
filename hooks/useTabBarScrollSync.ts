// hooks/useTabBarScrollSync.ts
import { useCallback, useMemo } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useTabBarLayout } from "@/context/TabBarLayoutContext";

export interface TabBarScrollSync {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  contentBottom: number;
}

export function useTabBarScrollSync(): TabBarScrollSync {
  const { onTabBarScroll, contentBottom } = useTabBarLayout();

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onTabBarScroll?.(event?.nativeEvent?.contentOffset?.y);
    },
    [onTabBarScroll],
  );

  return useMemo(
    () => ({
      onScroll,
      contentBottom,
    }),
    [onScroll, contentBottom],
  );
}

export default useTabBarScrollSync;
