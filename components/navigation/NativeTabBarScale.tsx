// components/navigation/NativeTabBarScale.tsx
import { useCallback, useEffect } from "react";
import {
  runOnJS,
  SharedValue,
  useAnimatedReaction,
  useSharedValue,
} from "react-native-reanimated";
import {
  resetNativeTabBarScale,
  setNativeTabBarProgress,
} from "@/services/tabBarScale";
import { shouldForwardCollapse } from "@/utils/tabBarCollapse";

export default function NativeTabBarScale({
  progress,
}: {
  progress: SharedValue<number>;
}) {
  const lastSent = useSharedValue(-1);
  const push = useCallback((value: number) => setNativeTabBarProgress(value), []);

  useAnimatedReaction(
    () => progress.value,
    (value) => {
      if (!shouldForwardCollapse(lastSent.value, value)) return;
      lastSent.value = value;
      runOnJS(push)(value);
    },
  );

  useEffect(() => () => resetNativeTabBarScale(), []);

  return null;
}
