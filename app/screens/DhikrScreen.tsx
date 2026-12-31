import { useTheme } from "@/hooks/useTheme";
import React, { useCallback, useRef, useState, useEffect } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import * as Progress from "react-native-progress";
import { useSettings } from "../../context/SettingsContext";
import { TESBIHS, TESBIH_COLORS, useDhikrRecorder } from "./TesbihScreen";

export default function DhikrScreen({ compact = false }: { compact?: boolean }) {
  const theme = useTheme();
  const { settingsState } = useSettings();

  const selectedId = settingsState.tesbihSelectedId ?? 0;
  const hapticEnabled = settingsState.tesbihHaptic ?? true;

  const current = TESBIHS[selectedId] || TESBIHS[0];
  const color = TESBIH_COLORS[selectedId] || TESBIH_COLORS[0];
  const limit = current.limit;
  const isFreeMode = limit === 0;

  const [count, setCount] = useState(0);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const previousSelectedIdRef = useRef(selectedId);

  const progress = isFreeMode ? 0 : Math.min(count / limit, 1);
  const isDone = !isFreeMode && count >= limit;
  const countRef = useRef(count);
  const { flush, flushAndReset } = useDhikrRecorder(countRef, previousSelectedIdRef);

  const handlePress = useCallback(() => {
    // Sayaç ref'ten okunur: hızlı dokunuşlar aynı karede gelse de sayılır.
    if (!isFreeMode && countRef.current >= limit) {
      flushAndReset();
      setCount(0);
      return;
    }

    const next = countRef.current + 1;
    setCount(next);
    countRef.current = next;

    // Haptic
    if (hapticEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }

    // Tık animasyonu
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.88, duration: 60, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();

    // Ripple
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();

    // Glow pulse
    glowAnim.setValue(0);
    Animated.timing(glowAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();

    // Tur tamamlandıysa kaydet
    if (!isFreeMode && next >= limit) {
      flush();
    }
  }, [
    flush,
    flushAndReset,
    hapticEnabled,
    isFreeMode,
    limit,
    scaleAnim,
    rippleAnim,
    glowAnim,
  ]);

  const handleReset = useCallback(() => {
    flushAndReset();
    setCount(0);
    rippleAnim.setValue(0);
    glowAnim.setValue(0);
    if (hapticEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  }, [flushAndReset, hapticEnabled, rippleAnim, glowAnim]);

  // selectedId değişince sıfırla (henüz tamamlanmamış kısmı kaydet)
  useEffect(() => {
    const previousSelectedId = previousSelectedIdRef.current;
    if (previousSelectedId === selectedId) return;

    flushAndReset(); // önceki zikre yazar; kimlik aşağıda güncellenir
    setCount(0);
    previousSelectedIdRef.current = selectedId;
  }, [selectedId, flushAndReset]);

  const circleSize = compact ? 108 : 148;
  const circleRadius = circleSize / 2;
  const rippleSize = compact ? 96 : 130;

  return (
    <View
      style={[
        styles.container,
        compact && styles.compactContainer,
        { backgroundColor: "transparent" },
      ]}
    >
      {/* ── Arapça metin ─────────────────────────────────── */}
      <Text
        allowFontScaling={false}
        style={[styles.arabicText, compact && styles.compactArabicText, { color }]}
      >
        {current.arabic}
      </Text>

      {/* ── Ana buton ─────────────────────────────────────── */}
      <View style={[styles.buttonArea, compact && styles.compactButtonArea]}>
        {/* Ripple halkası */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ripple,
            {
              width: rippleSize,
              height: rippleSize,
              borderRadius: rippleSize / 2,
              backgroundColor: color,
              opacity: rippleAnim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
              transform: [{ scale: rippleAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 3.2] }) }],
            },
          ]}
        />

        {/* Buton */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handlePress}
          onLongPress={handleReset}
          style={styles.touchArea}
        >
          <Animated.View
            style={[
              styles.mainBtn,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: circleRadius,
                backgroundColor: isDone ? color + "18" : theme.ui.level1,
                borderColor: color + "55",
                shadowColor: color,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            {!isFreeMode && (
              <Progress.Circle
                progress={progress}
                borderWidth={0}
                thickness={compact ? 3 : 4}
                color={color}
                size={circleSize}
                style={styles.progressCircle}
              />
            )}
            {isDone ? (
              <Text allowFontScaling={false} style={[styles.doneText, compact && styles.compactDoneText, { color }]}>
                ✓ Tamam
              </Text>
            ) : (
              <>
                <Text allowFontScaling={false} style={[styles.countText, compact && styles.compactCountText, { color: theme.text.level1 }]}>
                  {count}
                </Text>
                {!isFreeMode && (
                  <Text allowFontScaling={false} style={[styles.limitText, compact && styles.compactLimitText, { color }]}>
                    / {limit}
                  </Text>
                )}
              </>
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* ── Alt bilgi ─────────────────────────────────────── */}
      <Text
        allowFontScaling={false}
        style={[styles.hintText, compact && styles.compactHintText, { color: theme.text.level5 }]}
      >
        {isDone ? "Yeni tur için dokun" : "Uzun bas → Sıfırla"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 12,
    gap: 6,
  },
  compactContainer: {
    paddingVertical: 8,
    gap: 4,
  },
  arabicText: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 4,
    letterSpacing: 0.5,
  },
  compactArabicText: {
    fontSize: 18,
    marginTop: 2,
  },
  buttonArea: {
    width: 170,
    height: 170,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  compactButtonArea: {
    width: 122,
    height: 122,
    marginTop: 0,
  },
  ripple: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
  },
  touchArea: {
    zIndex: 10,
  },
  mainBtn: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  progressCircle: {
    position: "absolute",
    zIndex: 1,
  },
  countText: {
    fontSize: 52,
    fontWeight: "800",
    lineHeight: 56,
  },
  compactCountText: {
    fontSize: 38,
    lineHeight: 42,
  },
  limitText: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: -4,
  },
  compactLimitText: {
    fontSize: 11,
    marginTop: -3,
  },
  doneText: {
    fontSize: 20,
    fontWeight: "800",
  },
  compactDoneText: {
    fontSize: 16,
  },
  hintText: {
    fontSize: 10,
    marginTop: 2,
  },
  compactHintText: {
    fontSize: 9,
    marginTop: 0,
  },
});
