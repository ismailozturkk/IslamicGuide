import { useSettings } from "@/context/SettingsContext";
import { HapticLevel } from "@/context/SettingsContext";
import * as Haptics from "expo-haptics";
import { useCallback } from "react";

const HAPTIC_STYLE_MAP: Record<
  Exclude<HapticLevel, "microlight">,
  Haptics.ImpactFeedbackStyle
> = {
  ultralight: Haptics.ImpactFeedbackStyle.Soft,
  soft: Haptics.ImpactFeedbackStyle.Light,
  light: Haptics.ImpactFeedbackStyle.Rigid,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
};

/**
 * Titreşim ayarlarına göre haptic feedback tetikler.
 *
 * Kullanım:
 *   const { triggerHaptic } = useHaptics();
 *   triggerHaptic(); // ayarlara göre çalışır, kapalıysa hiçbir şey yapmaz
 */
export function useHaptics() {
  const { settingsState } = useSettings();
  const { hapticEnabled, hapticLevel } = settingsState;

  const triggerHaptic = useCallback(
    (overrideLevel?: HapticLevel) => {
      if (!hapticEnabled) return;
      const level = overrideLevel ?? hapticLevel;
      if (level === "microlight") {
        Haptics.selectionAsync();
      } else {
        Haptics.impactAsync(HAPTIC_STYLE_MAP[level]);
      }
    },
    [hapticEnabled, hapticLevel]
  );

  const triggerSelection = useCallback(() => {
    if (!hapticEnabled) return;
    Haptics.selectionAsync();
  }, [hapticEnabled]);

  const triggerNotification = useCallback(
    (type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success) => {
      if (!hapticEnabled) return;
      Haptics.notificationAsync(type);
    },
    [hapticEnabled]
  );

  return {
    triggerHaptic,
    triggerSelection,
    triggerNotification,
    hapticEnabled,
    hapticLevel,
  };
}
