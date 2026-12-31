import { formatGregorianLabel, formatHijriLabel } from "@/utils/prayerDateLabel";
import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import PrayerTimeSkeleton from "@/module/PrayerTimeSkeleton";
import { isJumuahPrayer } from "@/services/prayerTimeUtils";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Easing,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Progress from "react-native-progress";
import { useSettings } from "../../context/SettingsContext";
import { useWorship } from "../../context/WorshipContext";

// Responsive ölçekleme — tasarım bazı: 390px genişlik
const { width: SCREEN_W } = Dimensions.get("window");
const rs = (n: number) => Math.round((SCREEN_W / 390) * n);

// --- TİP TANIMLAMALARI VE PRAYER_MAPPING (AYNI KALACAK) ---
interface PrayerTimesData {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  [key: string]: string;
}

interface TimeValue {
  current: string;
  next: string;
  nextTime: string;
}

interface DateData {
  readable: string;
  hijri: {
    date: string;
    [key: string]: any;
  };
}

const PRAYER_MAPPING = [
  {
    key: "Fajr",
    label: "İMSAK",
    icon: "moon-outline",
    family: "Ionicons",
    size: 16,
  },
  {
    key: "Sunrise",
    label: "GÜNEŞ",
    icon: "sunrise",
    family: "Feather",
    size: 16,
  },
  {
    key: "Dhuhr",
    label: "ÖĞLE",
    icon: "white-balance-sunny",
    family: "MaterialCommunityIcons",
    size: 16,
  },
  {
    key: "Asr",
    label: "İKİNDİ",
    icon: "weather-sunset",
    family: "MaterialCommunityIcons",
    size: 16,
  },
  {
    key: "Maghrib",
    label: "AKŞAM",
    icon: "sunset",
    family: "Feather",
    size: 16,
  },
  { key: "Isha", label: "YATSI", icon: "moon", family: "Ionicons", size: 16 },
];

const COUNTDOWN_DIGIT_HEIGHT = rs(40);
const COUNTDOWN_DIGIT_WIDTH = rs(18);

const getPrayerIconColor = (prayerKey: string, theme: any) => {
  const colors: Record<string, string> = {
    Fajr: theme.accent,
    Sunrise: theme.warning,
    Dhuhr: theme.brand.gold,
    Asr: theme.secondaryAccent,
    Maghrib: theme.warning,
    Isha: theme.accent,
  };
  return colors[prayerKey] ?? theme.accent;
};

const getTimelineIndex = (prayerKey: string) =>
  PRAYER_MAPPING.findIndex((item) => item.key === prayerKey);

const AnimatedSwapText = ({
  value,
  style,
  color,
  align = "left",
}: {
  value: string;
  style: any;
  color: string;
  align?: "left" | "right";
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (value === displayValue) return;

    setPreviousValue(displayValue);
    setDisplayValue(value);
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [value, displayValue, anim]);

  const previousStyle = {
    opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -rs(16)],
        }),
      },
    ],
  };

  const currentStyle = {
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [rs(16), 0],
        }),
      },
    ],
  };

  return (
    <View style={styles.swapTextClip}>
      <Animated.Text
        allowFontScaling={false}
        style={[
          style,
          styles.swapTextLayer,
          { color, textAlign: align },
          previousStyle,
        ]}
      >
        {previousValue}
      </Animated.Text>
      <Animated.Text
        allowFontScaling={false}
        style={[style, { color, textAlign: align }, currentStyle]}
      >
        {displayValue}
      </Animated.Text>
    </View>
  );
};

const RollingCountdown = ({
  value,
  color,
}: {
  value: string;
  color: string;
}) => (
  <View style={styles.countdownRow}>
    {value.split("").map((char, index) => (
      <RollingCountdownChar
        key={`${index}-${char === ":" ? "separator" : "digit"}`}
        value={char}
        color={color}
      />
    ))}
  </View>
);

const RollingCountdownChar = ({
  value,
  color,
}: {
  value: string;
  color: string;
}) => {
  const isDigit = /\d/.test(value);
  const [displayValue, setDisplayValue] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (value === displayValue) return;

    if (!isDigit) {
      setDisplayValue(value);
      setPreviousValue(value);
      return;
    }

    anim.stopAnimation();
    setPreviousValue(displayValue);
    setDisplayValue(value);
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [value, displayValue, isDigit, anim]);

  if (!isDigit) {
    return (
      <Text
        allowFontScaling={false}
        style={[styles.countdown, styles.countdownSeparator, { color }]}
      >
        {value}
      </Text>
    );
  }

  const previousStyle = {
    opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -COUNTDOWN_DIGIT_HEIGHT],
        }),
      },
    ],
  };

  const currentStyle = {
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [COUNTDOWN_DIGIT_HEIGHT, 0],
        }),
      },
    ],
  };

  return (
    <View style={styles.countdownDigitBox}>
      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.countdown,
          styles.countdownDigit,
          { color },
          previousStyle,
        ]}
      >
        {previousValue}
      </Animated.Text>
      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.countdown,
          styles.countdownDigit,
          { color },
          currentStyle,
        ]}
      >
        {displayValue}
      </Animated.Text>
    </View>
  );
};

const PrayerTimelineItem = ({
  item,
  isPast,
  isCurrent,
  isNext,
  vakit,
  label,
  theme,
}: {
  item: (typeof PRAYER_MAPPING)[number];
  isPast: boolean;
  isCurrent: boolean;
  isNext: boolean;
  vakit: string;
  label: string;
  theme: any;
}) => {
  const passedAnim = useRef(
    new Animated.Value(isPast || isCurrent ? 1 : 0),
  ).current;
  const nextAnim = useRef(new Animated.Value(isNext ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(passedAnim, {
        toValue: isPast || isCurrent ? 1 : 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(nextAnim, {
        toValue: isNext ? 1 : 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [isPast, isCurrent, isNext, passedAnim, nextAnim]);

  const emphasis = Animated.add(passedAnim, nextAnim).interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const iconCircleStyle = {
    borderColor: passedAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [theme.ui.level5, `${theme.success}56`],
    }),
    backgroundColor: theme.ui.level2,
    shadowColor: isNext ? theme.accent : theme.success,
    shadowOpacity: emphasis,
    transform: [
      {
        scale: emphasis.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.1],
        }),
      },
    ],
  };

  const nextBorderOverlayStyle = {
    borderColor: nextAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [`${theme.accent}00`, `${theme.accent}C5`],
    }),
    opacity: nextAnim,
  };

  const activeTextStyle = {
    color: passedAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [theme.text.level5, theme.text.level1],
    }),
    transform: [
      {
        translateY: passedAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -rs(1)],
        }),
      },
    ],
  };

  const timeTextStyle = {
    color: passedAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [theme.accent, theme.text.level1],
    }),
  };

  return (
    <View key={item.key} style={styles.itemContainer}>
      <Animated.View
        style={[
          styles.iconCircle,
          (isPast || isCurrent) && styles.activeIconCircle,
          isNext && styles.nextActiveIconCircle,
          iconCircleStyle,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.nextBorderOverlay, nextBorderOverlayStyle]}
        />
        <IconSymbol
          family={item.family as any}
          name={item.icon as any}
          size={rs(item.size) as 20}
          color={
            isPast || isCurrent || isNext
              ? getPrayerIconColor(item.key, theme)
              : theme.text.level5
          }
        />
      </Animated.View>

      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.label,
          (isPast || isCurrent) && styles.activeText,
          activeTextStyle,
        ]}
      >
        {label}
      </Animated.Text>
      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.timeText,
          (isPast || isCurrent) && styles.activeTimeText,
          timeTextStyle,
        ]}
      >
        {vakit}
      </Animated.Text>
    </View>
  );
};

const TimelineSegment = ({
  isPast,
  isActive,
  progress,
  color,
  trackColor,
}: {
  isPast: boolean;
  isActive: boolean;
  progress: number;
  color: string;
  trackColor: string;
}) => {
  const fillAnim = useRef(
    new Animated.Value(isPast ? 1 : isActive ? progress : 0),
  ).current;
  const activeAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fillAnim, {
        toValue: isPast ? 1 : isActive ? progress : 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(activeAnim, {
        toValue: isActive ? 1 : 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [isPast, isActive, progress, fillAnim, activeAnim]);

  const fillWidth = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const segmentStyle = {
    backgroundColor: activeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [trackColor, trackColor],
    }),
  };

  return (
    <View style={styles.timelineSegmentWrap}>
      <Animated.View style={[styles.timelineSegmentTrack, segmentStyle]}>
        <Animated.View
          style={[
            styles.timelineSegmentFill,
            {
              width: fillWidth,
              backgroundColor: color,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
};

const AnimatedPrayerIcon = ({
  prayerKey,
  theme,
}: {
  prayerKey: string;
  theme: any;
}) => {
  const mapping = PRAYER_MAPPING.find((x) => x.key === prayerKey);

  return (
    <View>
      <IconSymbol
        family={(mapping?.family ?? "Ionicons") as any}
        name={(mapping?.icon ?? "help") as any}
        size={rs(20)}
        color={getPrayerIconColor(prayerKey, theme)}
      />
    </View>
  );
};

/**
 * Kerahat vakti kontrolü – üç ayrı kerahat penceresi:
 *
 * 1. Güneş doğduktan sonra  → Sunrise + kerahatDur dk
 * 2. Öğle ezanına kala       → Dhuhr  − kerahatDur dk  …  Dhuhr
 * 3. Akşam ezanına kala      → Maghrib − kerahatDur dk …  Maghrib
 */
const checkKerahat = (times: PrayerTimesData, kerahatDur: number): boolean => {
  const now = new Date();
  const nowMs = now.getTime();

  const toMs = (timeStr: string): number => {
    const [h, m] = timeStr.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };

  const sunriseMs = toMs(times.Sunrise);
  const dhuhrMs = toMs(times.Dhuhr);
  const maghribMs = toMs(times.Maghrib);

  const durMs = kerahatDur * 60 * 1000;

  // 1) Güneş doğduktan sonraki kerahatDur dakika
  if (nowMs >= sunriseMs && nowMs < sunriseMs + durMs) return true;

  // 2) Öğle ezanına kerahatDur dakika kala
  if (nowMs >= dhuhrMs - durMs && nowMs < dhuhrMs) return true;

  // 3) Akşam ezanına kerahatDur dakika kala
  if (nowMs >= maghribMs - durMs && nowMs < maghribMs) return true;

  return false;
};

const PrayerTimes = () => {
  const theme = useTheme();
  const {
    worshipState,
    loading: worshipLoading,
    loadPrayerTimes,
    refreshLocation,
  } = useWorship();
  const { settingsState, loading: settingsLoading } = useSettings();

  const times: PrayerTimesData | null = worshipState.prayerTimes;
  const date: DateData | null = worshipState.prayerDate;

  // Cuma günleri öğle vakti Cuma namazıdır (ekrandaki vakitler bugüne aittir).
  const prayerLabel = (key: string, label: string) =>
    isJumuahPrayer(key) ? "CUMA" : label;

  const [timeValue, setTimeValue] = useState<TimeValue>({
    current: "",
    next: "",
    nextTime: "",
  });

  const [timeLeft, setTimeLeft] = useState("00:00:00");
  const [progress, setProgress] = useState(0);
  const [isKerahat, setIsKerahat] = useState(false);

  // --- YENİ: Manuel Yenileme State'i ---
  const [isRefreshing, setIsRefreshing] = useState(false);

  const timeValueRef = useRef(timeValue);
  useEffect(() => { timeValueRef.current = timeValue; }, [timeValue]);

  // Ref'ler — doTick'in closure'ı bayatlamasın diye her değişkeni ref üzerinden okur
  const timesRef = useRef(times);
  useEffect(() => { timesRef.current = times; }, [times]);

  const worshipStateRef = useRef(worshipState);
  useEffect(() => { worshipStateRef.current = worshipState; }, [worshipState]);

  const settingsRef = useRef(settingsState);
  useEffect(() => { settingsRef.current = settingsState; }, [settingsState]);

  const loadPrayerTimesRef = useRef(loadPrayerTimes);
  useEffect(() => { loadPrayerTimesRef.current = loadPrayerTimes; }, [loadPrayerTimes]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRolloverDateRef = useRef<string | null>(null);

  // Saat sınırına senkronize sayaç — setInterval gibi drift etmez
  const doTick = useCallback(() => {
    const t = timesRef.current;
    if (!t) return;

    const todayStr = new Date().toDateString();
    if (
      worshipStateRef.current.lastFetchDate &&
      worshipStateRef.current.lastFetchDate !== todayStr &&
      lastRolloverDateRef.current !== todayStr
    ) {
      lastRolloverDateRef.current = todayStr;
      loadPrayerTimesRef.current();
    }

    const newPeriod = getCurrentPeriod(t);
    if (newPeriod) {
      if (newPeriod.current !== timeValueRef.current.current) {
        setTimeValue(newPeriod);
      }
      setTimeLeft(calculateTimeLeft(newPeriod.nextTime, newPeriod.current));
      setProgress(calculateProgress(t[newPeriod.current], newPeriod.nextTime));
      setIsKerahat((settingsRef.current.kerahatEnabled ?? true) ? checkKerahat(t, settingsRef.current.kerahatDuration ?? 45) : false);
    }

    // Bir sonraki saniye sınırına kadar bekle (drift sıfırlanır)
    timerRef.current = setTimeout(doTick, 1000 - (Date.now() % 1000));
  }, []); // deps boş — sadece ref'ler kullanılıyor, tamamen kararlı

  const getCurrentPeriod = (
    currentTimes: PrayerTimesData,
  ): TimeValue | null => {
    if (!currentTimes) return null;

    const now = new Date();
    const formatliSaat = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    if (
      formatliSaat >= currentTimes.Fajr &&
      formatliSaat < currentTimes.Sunrise
    )
      return {
        current: "Fajr",
        next: "Sunrise",
        nextTime: currentTimes.Sunrise,
      };
    if (
      formatliSaat >= currentTimes.Sunrise &&
      formatliSaat < currentTimes.Dhuhr
    )
      return {
        current: "Sunrise",
        next: "Dhuhr",
        nextTime: currentTimes.Dhuhr,
      };
    if (formatliSaat >= currentTimes.Dhuhr && formatliSaat < currentTimes.Asr)
      return { current: "Dhuhr", next: "Asr", nextTime: currentTimes.Asr };
    if (formatliSaat >= currentTimes.Asr && formatliSaat < currentTimes.Maghrib)
      return {
        current: "Asr",
        next: "Maghrib",
        nextTime: currentTimes.Maghrib,
      };
    const isPostMidnightIsha = currentTimes.Isha < currentTimes.Maghrib;
    if (
      isPostMidnightIsha
        ? formatliSaat >= currentTimes.Maghrib || formatliSaat < currentTimes.Isha
        : formatliSaat >= currentTimes.Maghrib && formatliSaat < currentTimes.Isha
    )
      return { current: "Maghrib", next: "Isha", nextTime: currentTimes.Isha };

    return { current: "Isha", next: "Fajr", nextTime: currentTimes.Fajr };
  };

  const calculateTimeLeft = (
    targetTimeStr: string,
    currentPeriodKey?: string,
  ) => {
    const now = new Date();
    const [h, m] = targetTimeStr.split(":").map(Number);
    let target = new Date();
    target.setHours(h, m, 0, 0);

    const activePeriod = currentPeriodKey ?? timeValueRef.current.current;

    if (target < now) {
      if (activePeriod === "Isha") {
        if (now.getHours() >= 12) {
          target.setDate(target.getDate() + 1);
        }
      } else {
        target.setDate(target.getDate() + 1);
      }
    }

    const diff = target.getTime() - now.getTime();
    if (diff <= 0) return "00:00:00";

    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const calculateProgress = (start: string, end: string) => {
    const now = new Date();
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);

    let s = new Date();
    s.setHours(sh, sm, 0, 0);
    let e = new Date();
    e.setHours(eh, em, 0, 0);

    // Vakit gece yarısını aşıyorsa (örneğin Yatsı'dan İmsak'a geçiş)
    if (e < s) {
      if (now >= s) {
        // Gece yarısından önce (ör. 23:30 bugün) -> İmsak yarındır
        e.setDate(e.getDate() + 1);
      } else {
        // Gece yarısından sonra (ör. 01:30 bugün) -> Yatsı dündü
        s.setDate(s.getDate() - 1);
      }
    }

    const total = e.getTime() - s.getTime();
    const passed = now.getTime() - s.getTime();
    if (total <= 0) return 0;
    return Math.min(Math.max(passed / total, 0), 1);
  };

  // --- YENİ: Manuel Yenileme Fonksiyonu ---
  const handleRefresh = async () => {
    setIsRefreshing(true);
    // refreshLocation hata fırlatmaz, sonucu döner; önceden başarısızlık hiç
    // gösterilmiyordu.
    const result = await refreshLocation();
    setIsRefreshing(false);
    if (result.success) return;
    Alert.alert(
      "Vakitler Güncellenemedi",
      result.error,
      result.needsSettings
        ? [
            { text: "Vazgeç", style: "cancel" },
            { text: "Ayarları Aç", onPress: () => Linking.openSettings() },
          ]
        : [{ text: "Tamam" }],
    );
  };

  useEffect(() => {
    if (!worshipLoading && !times) {
      loadPrayerTimesRef.current().catch((e) =>
        console.error("Namaz vakitleri yüklenemedi:", e),
      );
    }
    if (!times) return;

    const initial = getCurrentPeriod(times);
    if (initial) {
      setTimeValue(initial);
      setTimeLeft(calculateTimeLeft(initial.nextTime, initial.current));
      setProgress(calculateProgress(times[initial.current], initial.nextTime));
      setIsKerahat((settingsState.kerahatEnabled ?? true) ? checkKerahat(times, settingsState.kerahatDuration ?? 45) : false);
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(doTick, 1000 - (Date.now() % 1000));

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    times,
    worshipLoading,
    doTick,
    settingsState.kerahatEnabled,
    settingsState.kerahatDuration,
  ]);

  if (worshipLoading || settingsLoading) return <PrayerTimeSkeleton />;
  // Konum izni yok ya da ilk açılış çevrimdışı: boşluk yerine ne yapılacağını söyle.
  if (!times) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level4,
            shadowColor: theme.shadow,
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            paddingVertical: 24,
            paddingHorizontal: 24,
          },
        ]}
      >
        <Ionicons name="location-outline" size={32} color={theme.accent} />
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level2, fontSize: 13, lineHeight: 19, textAlign: "center" }}
        >
          Namaz vakitlerini gösterebilmek için konumunuza ve ilk seferde internet
          bağlantısına ihtiyaç var.
        </Text>
        <TouchableOpacity
          onPress={handleRefresh}
          disabled={isRefreshing}
          accessibilityRole="button"
          style={{
            minHeight: 44,
            minWidth: 180,
            paddingHorizontal: 20,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme.accent,
          }}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={theme.ui.level1} />
          ) : (
            <Text allowFontScaling={false} style={{ color: theme.ui.level1, fontWeight: "800", fontSize: 14 }}>
              Vakitleri Getir
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }
  if (!timeValue.current) return null;

  const accentColor = isKerahat ? theme.error : theme.accent;
  const timelinePassedColor = `${theme.success}56`;
  const timelineNextColor = `${theme.accent}C5`;

  return (
    <View>
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level4,
            shadowColor: theme.shadow,
          },
        ]}
      >
        <View style={{ marginBottom: 10 }}>
          <Progress.Bar
            progress={progress}
            width={null}
            height={5}
            color={accentColor}
            unfilledColor={theme.ui.level5}
            borderColor="transparent"
            borderRadius={5}
            animated
            animationType="timing"
          />
        </View>

        <View style={styles.header}>
          <View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 5,
                gap: 5,
              }}
            >

              <View
                style={[
                  styles.badgeView,
                  {
                    backgroundColor: `${theme.accent}22`,
                    borderColor: `${theme.accent}66`,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.badgeTextLight, { color: theme.accent }]}
                >
                  {formatGregorianLabel(date?.readable)}
                </Text>
              </View>
              <View
                style={[
                  styles.badgeView,
                  {
                    backgroundColor: `${theme.brand.gold}22`,
                    borderColor: `${theme.brand.gold}66`,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.badgeTextWhite, { color: theme.text.level1 }]}
                >
                  {formatHijriLabel(date?.hijri.date)}
                </Text>
              </View>

              {/* --- YENİ: YENİLEME BUTONU --- */}
              <TouchableOpacity
                onPress={handleRefresh}
                disabled={isRefreshing}
                style={[
                  styles.refreshBtn,
                  { backgroundColor: `${theme.ui.level4}33` },
                ]}
              >
                {isRefreshing ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.accent}
                    style={{ width: 14, height: 14 }}
                  />
                ) : (
                  <Ionicons
                    name="refresh"
                    size={14}
                    color={theme.text.level4}
                  />
                )}
              </TouchableOpacity>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <AnimatedPrayerIcon prayerKey={timeValue.current} theme={theme} />
              <AnimatedSwapText
                value={prayerLabel(
                  timeValue.current,
                  PRAYER_MAPPING.find((x) => x.key === timeValue.current)
                    ?.label ?? "",
                )}
                style={styles.currentPrayerTitle}
                color={theme.text.level1}
              />
            </View>
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <View style={[styles.remainingLabelRow, { alignItems: "center" }]}>
              <AnimatedSwapText
                value={prayerLabel(
                  timeValue.next,
                  PRAYER_MAPPING.find((x) => x.key === timeValue.next)?.label ??
                  "",
                )}
                style={styles.headerLabel}
                color={isKerahat ? theme.error : theme.text.level5}
                align="right"
              />
              <Text
                allowFontScaling={false}
                style={[
                  styles.headerLabel,
                  { color: theme.text.level5 },
                  isKerahat && { color: theme.error },
                ]}
              >
                {isKerahat ? " - KERAHAT" : " - KALAN SÜRE"}
              </Text>
            </View>
            <RollingCountdown
              value={timeLeft}
              color={accentColor}
            />
          </View>
        </View>

        <View style={styles.timelineWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {times &&
              PRAYER_MAPPING.map((item, index) => {
                const currentIndex = getTimelineIndex(timeValue.current);
                const isCurrent = item.key === timeValue.current;
                const isNext = item.key === timeValue.next;
                const isPast = currentIndex > -1 && index < currentIndex;
                const vakit = times[item.key];
                const nextItem = PRAYER_MAPPING[index + 1];
                const isActiveSegment =
                  isCurrent && nextItem?.key === timeValue.next;
                const isPastSegment = currentIndex > -1 && index < currentIndex;

                return (
                  <React.Fragment key={item.key}>
                    <PrayerTimelineItem
                      item={item}
                      isPast={isPast}
                      isCurrent={isCurrent}
                      isNext={isNext}
                      vakit={vakit}
                      label={prayerLabel(item.key, item.label)}
                      theme={theme}
                    />
                    {nextItem && (
                      <TimelineSegment
                        isPast={isPastSegment}
                        isActive={isActiveSegment}
                        progress={progress}
                        color={
                          isPastSegment
                            ? timelinePassedColor
                            : timelineNextColor
                        }
                        trackColor={theme.ui.level4}
                      />
                    )}
                  </React.Fragment>
                );
              })}
          </ScrollView>
        </View>
      </View>
    </View>
  );
};

export default PrayerTimes;

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    height: rs(200),
    overflow: "hidden",
    backgroundColor: "#1e293b",
    borderRadius: rs(40),
    marginHorizontal: rs(10),
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
    paddingTop: 0,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 0,
    paddingHorizontal: rs(20),
    marginTop: rs(10),
  },
  headerLabel: {
    color: "#64748b",
    fontSize: rs(10),
    fontWeight: "600",
    letterSpacing: 1,
  },
  badgeView: {
    alignItems: "center",
    backgroundColor: "#41ffc034",
    paddingVertical: 1,
    paddingHorizontal: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#41ffc0c5",
  },
  badgeTextLight: { color: "#41ffc0c5", fontSize: rs(10) },
  badgeTextWhite: { color: "white", fontSize: rs(10) },

  refreshBtn: {
    marginLeft: 4,
    padding: 4,
    borderRadius: 12,
    backgroundColor: "rgba(100, 116, 139, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },

  currentPrayerTitle: { color: "#fff", fontSize: rs(24), fontWeight: "bold" },
  swapTextClip: {
    overflow: "hidden",
  },
  swapTextLayer: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  remainingLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  countdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    height: COUNTDOWN_DIGIT_HEIGHT,
    overflow: "hidden",
  },
  countdownDigitBox: {
    width: COUNTDOWN_DIGIT_WIDTH,
    height: COUNTDOWN_DIGIT_HEIGHT,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  countdownDigit: {
    position: "absolute",
    height: COUNTDOWN_DIGIT_HEIGHT,
    lineHeight: COUNTDOWN_DIGIT_HEIGHT,
    textAlign: "center",
  },
  countdownSeparator: {
    height: COUNTDOWN_DIGIT_HEIGHT,
    lineHeight: COUNTDOWN_DIGIT_HEIGHT,
    textAlign: "center",
  },
  countdown: {
    color: "#41ffc0c5",
    fontSize: rs(32),
    fontWeight: "300",
    fontVariant: ["tabular-nums"],
  },
  timelineWrapper: {
    position: "relative",
    height: rs(120),
    justifyContent: "center",
  },
  scrollContent: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: rs(10),
  },
  itemContainer: {
    alignItems: "center",
    zIndex: 1,
    width: rs(46),
  },
  timelineSegmentWrap: {
    width: rs(14),
    height: rs(34),
    justifyContent: "center",
    marginBottom: rs(41),
    zIndex: 0,
  },
  timelineSegmentTrack: {
    height: rs(3),
    borderRadius: rs(3),
    overflow: "hidden",
  },
  timelineSegmentFill: {
    height: "100%",
    borderRadius: rs(3),
  },
  iconCircle: {
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    backgroundColor: "#1e293b",
    borderWidth: rs(4),
    borderColor: "#475569",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: rs(12),
  },
  nextBorderOverlay: {
    position: "absolute",
    left: -rs(4),
    right: -rs(4),
    top: -rs(4),
    bottom: -rs(4),
    borderRadius: rs(17),
    borderWidth: rs(4),
  },
  activeIconCircle: {
    borderColor: "#10b98156",
    backgroundColor: "#1e293b",
    shadowColor: "#10b981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.1 }],
    shadowRadius: 10,
    elevation: 20,
  },
  nextActiveIconCircle: {
    borderColor: "#41ffc0c5",
    backgroundColor: "#1e293b",
    shadowColor: "#41ffc0c5",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.1 }],
    shadowRadius: 10,
    elevation: 20,
  },
  label: {
    fontSize: rs(10),
    color: "#64748b",
    fontWeight: "bold",
    marginBottom: rs(4),
  },
  timeText: { fontSize: rs(12), color: "#41ffc0c5" },
  activeTimeText: { fontSize: rs(12), color: "#fff", fontWeight: "bold" },
  activeText: { fontSize: rs(12), color: "#fff", fontWeight: "bold" },
});
