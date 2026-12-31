import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { toDateKey } from "@/utils/dateKey";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import * as Progress from "react-native-progress";
import { useSettings } from "../../context/SettingsContext";

// ─── Responsive ölçekleme ────────────────────────────────────────────────────
const { width: SCREEN_W } = Dimensions.get("window");
const rs = (n: number) => Math.round((SCREEN_W / 390) * n);

// ─── Tesbih Verileri (paylaşılan) ────────────────────────────────────────────
export const TESBIHS = [
  { id: 0, name: "Sübhanallah", arabic: "سُبْحَانَ اللهِ", limit: 33 },
  { id: 1, name: "Elhamdülillah", arabic: "الحَمْدُ للهِ", limit: 33 },
  { id: 2, name: "Allahu Ekber", arabic: "اللهُ أَكْبَرُ", limit: 33 },
  { id: 3, name: "La ilahe illallah", arabic: "لَا إِلَهَ إِلَّا اللهُ", limit: 100 },
  { id: 4, name: "Salavat", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", limit: 100 },
  { id: 5, name: "Estağfirullah", arabic: "أَسْتَغْفِرُ اللهَ", limit: 100 },
  { id: 6, name: "Serbest", arabic: "∞", limit: 0 },
];

export const TESBIH_COLORS = [
  "#6366F1", "#10B981", "#F59E0B", "#EC4899", "#06B6D4", "#8B5CF6", "#64748B",
];

// ─── Toplam zikir kaydı ──────────────────────────────────────────────────────
const TESBIH_HISTORY_KEY = "tesbih_total_history";

interface TesbihHistory {
  [date: string]: { [tesbihId: number]: number };
}

// Art arda gelen kayıtların birbirini ezmemesi için yazmalar sıraya girer.
let dhikrWriteQueue: Promise<void> = Promise.resolve();

export const saveDhikrCount = (tesbihId: number, count: number): Promise<void> => {
  if (count <= 0) return Promise.resolve();
  const today = toDateKey();
  dhikrWriteQueue = dhikrWriteQueue.then(async () => {
    try {
      const stored = await AsyncStorage.getItem(TESBIH_HISTORY_KEY);
      const history: TesbihHistory = stored ? JSON.parse(stored) : {};
      if (!history[today]) history[today] = {};
      history[today][tesbihId] = (history[today][tesbihId] || 0) + count;
      await AsyncStorage.setItem(TESBIH_HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
      console.error("Tesbih kaydı yapılamadı:", e);
    }
  });
  return dhikrWriteQueue;
};

/**
 * Sayımı geçmişe yazar. Tur bitince, sıfırlayınca, zikir değişince, ekrandan
 * çıkınca VE uygulama arka plana geçince çağrılır; yalnızca henüz yazılmamış
 * kısmı ekler. Böylece uygulama son uygulamalardan silinse de sayım kaybolmaz.
 */
export function useDhikrRecorder(
  countRef: React.RefObject<number>,
  tesbihIdRef: React.RefObject<number>,
) {
  const savedRef = useRef(0);

  const flush = useCallback(() => {
    saveDhikrCount(tesbihIdRef.current, countRef.current - savedRef.current);
    savedRef.current = countRef.current;
  }, [countRef, tesbihIdRef]);

  /** Kalanı yazar ve sayacı sıfırlar. */
  const flushAndReset = useCallback(() => {
    flush();
    countRef.current = 0;
    savedRef.current = 0;
  }, [countRef, flush]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next !== "active") flush();
    });
    return () => {
      subscription.remove();
      flush();
    };
  }, [flush]);

  return { flush, flushAndReset };
}

export const getTodayTesbihTotal = async (): Promise<number> => {
  try {
    const today = toDateKey();
    const stored = await AsyncStorage.getItem(TESBIH_HISTORY_KEY);
    if (!stored) return 0;
    const history: TesbihHistory = JSON.parse(stored);
    const todayData = history[today];
    if (!todayData) return 0;
    return Object.values(todayData).reduce((a, b) => a + b, 0);
  } catch {
    return 0;
  }
};

// ─── Boncuk sabitleri ────────────────────────────────────────────────────────
const VISIBLE_BEADS = 11;
const BEAD_SIZE_FULL = rs(36);
const BEAD_SIZE_COMPACT = rs(28);
const BEAD_GAP_FULL = rs(6);
const BEAD_GAP_COMPACT = rs(4);

// ─── Ana Tesbih Bileşeni ─────────────────────────────────────────────────────
export default function TesbihScreen({
  compact = false,
  onInteractionStart,
  onInteractionEnd,
}: {
  compact?: boolean;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}) {
  const theme = useTheme();
  const { settingsState } = useSettings();

  const selectedId = settingsState.tesbihSelectedId ?? 0;
  const hapticEnabled = settingsState.tesbihHaptic ?? true;

  const current = TESBIHS[selectedId] || TESBIHS[0];
  const color = TESBIH_COLORS[selectedId] || TESBIH_COLORS[0];
  const limit = current.limit;
  const isFreeMode = limit === 0;

  const beadSize = compact ? BEAD_SIZE_COMPACT : BEAD_SIZE_FULL;
  const beadGap = compact ? BEAD_GAP_COMPACT : BEAD_GAP_FULL;
  const beadStep = beadSize + beadGap;
  const trackHeight = compact ? rs(70) : rs(100);

  const [count, setCount] = useState(0);
  const [roundCount, setRoundCount] = useState(0);

  // Animated values
  const translateX = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const doneAnim = useRef(new Animated.Value(0)).current;

  // Her boncuk için ayrı animasyon (oluşma/kaybolma)
  const beadScales = useRef(
    Array.from({ length: VISIBLE_BEADS }, () => new Animated.Value(1))
  ).current;
  const beadOpacities = useRef(
    Array.from({ length: VISIBLE_BEADS }, () => new Animated.Value(1))
  ).current;

  const progress = isFreeMode ? 0 : Math.min(count / limit, 1);
  const isDone = !isFreeMode && count >= limit;

  // Gesture sırasında kaç boncuk sayıldığını takip et
  const beadsCountedInGesture = useRef(0);
  const countRef = useRef(count);
  const isDoneRef = useRef(isDone);
  const previousSelectedIdRef = useRef(selectedId);
  const { flush, flushAndReset } = useDhikrRecorder(countRef, previousSelectedIdRef);

  useEffect(() => {
    isDoneRef.current = isDone;
  }, [isDone]);

  // ─── Sayaç artırma ─────────────────────────────────────
  const incrementCount = useCallback(() => {
    const currentCount = countRef.current;
    if (isDoneRef.current) return;

    const next = currentCount + 1;
    // countRef'i hemen güncelle — aynı frame'de ardışık çağrılarda doğru değer okunması için
    countRef.current = next;
    setCount(next);

    // isDone kontrolü — limit'e ulaşıldıysa ref'i güncelle
    if (!isFreeMode && next >= limit) {
      isDoneRef.current = true;
    }

    // Sağdaki boncuk kaybolma animasyonu
    const rightIdx = VISIBLE_BEADS - 1;
    beadScales[rightIdx].setValue(1);
    beadOpacities[rightIdx].setValue(1);
    Animated.parallel([
      Animated.timing(beadScales[rightIdx], {
        toValue: 0.3,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(beadOpacities[rightIdx], {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      beadScales[rightIdx].setValue(1);
      beadOpacities[rightIdx].setValue(1);
    });

    // Soldaki boncuk oluşma animasyonu
    beadScales[0].setValue(0.3);
    beadOpacities[0].setValue(0);
    Animated.parallel([
      Animated.spring(beadScales[0], {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(beadOpacities[0], {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    // Glow efekti
    glowAnim.setValue(1);
    Animated.timing(glowAnim, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start();

    // Haptic feedback
    if (hapticEnabled) {
      if (!isFreeMode && next >= limit) {
        // Tamamlanma
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (next % 11 === 0) {
        // Milestone (her 11.)
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else {
        // Normal
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    }

    // Tur tamamlandıysa kaydet
    if (!isFreeMode && next >= limit) {
      flush();
      setRoundCount((r) => r + 1);

      // Tamamlanma animasyonu
      doneAnim.setValue(0);
      Animated.spring(doneAnim, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }).start();
    }
  }, [
    hapticEnabled,
    isFreeMode,
    limit,
    flush,
    beadScales,
    beadOpacities,
    glowAnim,
    doneAnim,
  ]);

  // ─── Sıfırlama ────────────────────────────────────────
  const handleReset = useCallback(() => {
    flushAndReset();
    setCount(0);
    isDoneRef.current = false;
    setRoundCount(0);
    translateX.setValue(0);
    beadsCountedInGesture.current = 0;

    // Tüm boncukları resetle
    beadScales.forEach((s) => s.setValue(1));
    beadOpacities.forEach((o) => o.setValue(1));

    if (hapticEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  }, [flushAndReset, hapticEnabled, translateX, beadScales, beadOpacities]);

  // ─── Yeni tur (tamamlanmışsa) ─────────────────────────
  const handleNewRound = useCallback(() => {
    flushAndReset();
    setCount(0);
    isDoneRef.current = false;
    translateX.setValue(0);
    beadsCountedInGesture.current = 0;
    doneAnim.setValue(0);
    beadScales.forEach((s) => s.setValue(1));
    beadOpacities.forEach((o) => o.setValue(1));
  }, [flushAndReset, translateX, doneAnim, beadScales, beadOpacities]);

  // ─── Ref for increment (PanResponder closure) ─────────
  const incrementRef = useRef(incrementCount);
  useEffect(() => {
    incrementRef.current = incrementCount;
  }, [incrementCount]);

  const handleNewRoundRef = useRef(handleNewRound);
  useEffect(() => {
    handleNewRoundRef.current = handleNewRound;
  }, [handleNewRound]);

  const handleResetRef = useRef(handleReset);
  useEffect(() => {
    handleResetRef.current = handleReset;
  }, [handleReset]);

  const beadStepRef = useRef(beadStep);
  useEffect(() => {
    beadStepRef.current = beadStep;
  }, [beadStep]);

  // ─── PanResponder — sağa çekme ────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dx > 10 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.6,
      onPanResponderGrant: () => {
        beadsCountedInGesture.current = 0;
        onInteractionStart?.();
      },
      onPanResponderMove: (_, gs) => {
        if (isDoneRef.current) return;

        const dx = Math.max(0, gs.dx);
        const step = beadStepRef.current;

        // Bir gesture içinde sadece 1 boncuk artışına izin ver
        if (beadsCountedInGesture.current === 0) {
          // Adım mesafesinin %75'ini geçince artır
          if (dx >= step * 0.75) {
            incrementRef.current();
            beadsCountedInGesture.current = 1;
            // Artış yapılınca boncukları orijine oturt
            translateX.setValue(0);
          } else {
            // Henüz artış eşiğine gelmediyse parmağı takip et
            translateX.setValue(dx);
          }
        } else {
          // Zaten artış yapıldıysa (kullanıcı parmağını sürüklemeye devam ediyorsa bile)
          // boncuklar sabit kalsın, atlama yapmasın.
          translateX.setValue(0);
        }
      },
      onPanResponderRelease: (_, gs) => {
        beadsCountedInGesture.current = 0;

        // İşlem tamamlandıysa ve kısa bir tap gibi bırakıldıysa
        if (isDoneRef.current && Math.abs(gs.dx) < 10) {
          handleNewRoundRef.current();
        }

        // Snap back
        Animated.spring(translateX, {
          toValue: 0,
          friction: 7,
          tension: 100,
          useNativeDriver: true,
        }).start(() => {
          onInteractionEnd?.();
        });
      },
      onPanResponderTerminate: () => {
        beadsCountedInGesture.current = 0;
        Animated.spring(translateX, {
          toValue: 0,
          friction: 7,
          tension: 100,
          useNativeDriver: true,
        }).start(() => {
          onInteractionEnd?.();
        });
      },
    })
  ).current;

  // ─── selectedId değişince sıfırla ─────────────────────
  useEffect(() => {
    const previousSelectedId = previousSelectedIdRef.current;
    if (previousSelectedId === selectedId) return;

    flushAndReset(); // önceki zikre yazar; kimlik aşağıda güncellenir
    setCount(0);
    isDoneRef.current = false;
    setRoundCount(0);
    translateX.setValue(0);
    beadsCountedInGesture.current = 0;
    doneAnim.setValue(0);
    beadScales.forEach((s) => s.setValue(1));
    beadOpacities.forEach((o) => o.setValue(1));
    previousSelectedIdRef.current = selectedId;
  }, [selectedId, flushAndReset, translateX, doneAnim, beadScales, beadOpacities]);

  // ─── Boncuk render ─────────────────────────────────────
  const renderBeads = () => {
    return Array.from({ length: VISIBLE_BEADS }, (_, i) => {
      const isCenter = i === Math.floor(VISIBLE_BEADS / 2);

      return (
        <Animated.View
          key={i}
          style={[
            styles.bead,
            {
              width: beadSize,
              height: beadSize,
              borderRadius: beadSize / 2,
              marginHorizontal: beadGap / 2,
              backgroundColor: color + "30",
              borderColor: color + "55",
              borderWidth: isCenter ? 2.5 : 1.5,
              opacity: beadOpacities[i],
              transform: [{ scale: beadScales[i] }],
              shadowColor: isCenter ? color : "transparent",
              shadowOpacity: isCenter ? 0.5 : 0,
              shadowRadius: isCenter ? 10 : 0,
              elevation: isCenter ? 8 : 0,
            },
          ]}
        >
          {/* İç daire */}
          <View
            style={[
              styles.beadInner,
              {
                width: beadSize * 0.45,
                height: beadSize * 0.45,
                borderRadius: beadSize * 0.225,
                backgroundColor: isCenter ? color : color + "66",
              },
            ]}
          />
          {/* Işıltı efekti — merkez boncuk */}
          {isCenter && (
            <Animated.View
              style={[
                styles.beadGlow,
                {
                  width: beadSize * 1.6,
                  height: beadSize * 1.6,
                  borderRadius: beadSize * 0.8,
                  backgroundColor: color,
                  opacity: glowAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.25],
                  }),
                  transform: [
                    {
                      scale: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1.8, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          )}
        </Animated.View>
      );
    });
  };

  // ─── Gradient maskeleri renkleri ────────────────────────
  const bgColor = theme.ui.level2;

  return (
    <View
      style={[
        styles.container,
        compact && styles.compactContainer,
        { backgroundColor: "transparent" },
      ]}
    >
      {/* ── Arapça metin ────────────────────────────────── */}
      <Text
        allowFontScaling={false}
        style={[
          styles.arabicText,
          compact && styles.compactArabicText,
          { color },
        ]}
      >
        {current.arabic}
      </Text>

      {/* ── Boncuk track alanı ──────────────────────────── */}
      <View
        {...panResponder.panHandlers}
        style={[
          styles.trackArea,
          {
            height: trackHeight,
          },
        ]}
      >
        {/* İplik çizgisi */}
        <View
          style={[
            styles.stringLine,
            { backgroundColor: color + "20" },
          ]}
        />

        {/* Merkez odak halkası */}
        <View
          pointerEvents="none"
          style={[
            styles.focusRing,
            {
              width: beadSize + rs(16),
              height: beadSize + rs(16),
              borderRadius: (beadSize + rs(16)) / 2,
              borderColor: color + "28",
              backgroundColor: color + "08",
            },
          ]}
        />

        {/* Boncuk satırı */}
        <Animated.View
          style={[
            styles.beadRow,
            {
              transform: [{ translateX }],
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {
              if (isDone) {
                handleNewRound();
              } else {
                incrementCount();
              }
            }}
            onLongPress={handleReset}
            delayLongPress={500}
          >
            <View style={styles.beadRowInner}>{renderBeads()}</View>
          </TouchableOpacity>
        </Animated.View>

        {/* Sol gradient mask */}
        <LinearGradient
          colors={[bgColor, bgColor + "00"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.edgeMask, styles.leftMask]}
          pointerEvents="none"
        />

        {/* Sağ gradient mask */}
        <LinearGradient
          colors={[bgColor + "00", bgColor]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.edgeMask, styles.rightMask]}
          pointerEvents="none"
        />

        {/* Sağa çek ipucu oku */}
        {!isDone && count === 0 && (
          <View style={styles.swipeHintContainer}>
            <IconSymbol
              family="Ionicons"
              name="chevron-forward"
              size={compact ? rs(11) : rs(14)}
              color={color + "55"}
            />
            <IconSymbol
              family="Ionicons"
              name="chevron-forward"
              size={compact ? rs(11) : rs(14)}
              color={color + "33"}
            />
          </View>
        )}
      </View>

      {/* ── Sayaç + Progress ────────────────────────────── */}
      <View style={styles.counterArea}>
        {isDone ? (
          <Animated.View
            style={[
              styles.doneContainer,
              {
                transform: [
                  {
                    scale: doneAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0.5, 1.12, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[
                styles.doneText,
                compact && styles.compactDoneText,
                { color },
              ]}
            >
              ✓ Tamam
            </Text>
            {!compact && roundCount > 0 && (
              <View
                style={[
                  styles.roundBadge,
                  {
                    backgroundColor: color + "18",
                    borderColor: color + "40",
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.roundBadgeText, { color }]}
                >
                  {roundCount} tur
                </Text>
              </View>
            )}
          </Animated.View>
        ) : (
          <View style={styles.counterRow}>
            <Text
              allowFontScaling={false}
              style={[
                styles.countText,
                compact && styles.compactCountText,
                { color: theme.text.level1 },
              ]}
            >
              {count}
            </Text>
            {!isFreeMode && (
              <Text
                allowFontScaling={false}
                style={[
                  styles.limitText,
                  compact && styles.compactLimitText,
                  { color },
                ]}
              >
                {" "}/ {limit}
              </Text>
            )}
          </View>
        )}

        {/* Progress bar */}
        {!isFreeMode && (
          <View style={styles.progressContainer}>
            <Progress.Bar
              progress={progress}
              width={compact ? rs(130) : rs(190)}
              height={compact ? 2.5 : 3.5}
              color={color}
              unfilledColor={theme.ui.level4}
              borderColor="transparent"
              borderRadius={4}
              animated
              animationType="timing"
            />
          </View>
        )}

        {/* Tur badge — compact olmadığında + tamamlanmamışken */}
        {!compact && roundCount > 0 && !isDone && (
          <View
            style={[
              styles.roundBadge,
              {
                backgroundColor: color + "12",
                borderColor: color + "30",
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.roundBadgeText, { color: color + "BB" }]}
            >
              {roundCount} tur tamamlandı
            </Text>
          </View>
        )}
      </View>

      {/* ── Alt ipucu ───────────────────────────────────── */}
      <View style={styles.bottomRow}>
        <Text
          allowFontScaling={false}
          style={[
            styles.hintText,
            compact && styles.compactHintText,
            { color: theme.text.level5 },
          ]}
        >
          {isDone
            ? "Yeni tur için dokun veya çek"
            : compact
              ? "Sağa çek veya dokun"
              : "Sağa çek veya dokun · Uzun bas → Sıfırla"}
        </Text>

        {/* Sıfırla butonu — sadece full modda ve sayaç > 0 iken */}
        {!compact && count > 0 && !isDone && (
          <TouchableOpacity
            onPress={handleReset}
            activeOpacity={0.6}
            style={[
              styles.resetBtn,
              {
                backgroundColor: theme.ui.level3,
                borderColor: theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="refresh"
              size={rs(13)}
              color={theme.text.level4}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Stiller ─────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 8,
    gap: 4,
  },
  compactContainer: {
    paddingVertical: 4,
    gap: 2,
  },

  // Arapça metin
  arabicText: {
    fontSize: rs(19),
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  compactArabicText: {
    fontSize: rs(15),
    marginBottom: 0,
  },

  // Track alanı
  trackArea: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },

  // İplik çizgisi
  stringLine: {
    position: "absolute",
    left: rs(20),
    right: rs(20),
    height: 2,
    borderRadius: 1,
  },

  // Merkez odak halkası
  focusRing: {
    position: "absolute",
    borderWidth: 1.5,
    borderStyle: "dashed",
  },

  // Boncuk satırı
  beadRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  beadRowInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  // Tek boncuk
  bead: {
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
  },
  beadInner: {},
  beadGlow: {
    position: "absolute",
  },

  // Kenar gradient maskeleri
  edgeMask: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: rs(40),
    zIndex: 10,
  },
  leftMask: {
    left: 0,
  },
  rightMask: {
    right: 0,
  },

  // Swipe ipucu
  swipeHintContainer: {
    position: "absolute",
    right: rs(40),
    flexDirection: "row",
    alignItems: "center",
    gap: -6,
  },

  // Sayaç alanı
  counterArea: {
    alignItems: "center",
    gap: 4,
    minHeight: rs(38),
  },
  counterRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  countText: {
    fontSize: rs(26),
    fontWeight: "800",
  },
  compactCountText: {
    fontSize: rs(20),
  },
  limitText: {
    fontSize: rs(12),
    fontWeight: "600",
  },
  compactLimitText: {
    fontSize: rs(10),
  },

  // Tamamlanma
  doneContainer: {
    alignItems: "center",
    gap: 4,
  },
  doneText: {
    fontSize: rs(16),
    fontWeight: "800",
  },
  compactDoneText: {
    fontSize: rs(13),
  },

  // Progress
  progressContainer: {
    marginTop: 2,
  },

  // Tur badge
  roundBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: rs(10),
    paddingVertical: rs(3),
    marginTop: 2,
  },
  roundBadgeText: {
    fontSize: rs(9),
    fontWeight: "700",
  },

  // Alt satır
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  hintText: {
    fontSize: rs(9),
  },
  compactHintText: {
    fontSize: rs(8),
  },
  resetBtn: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
