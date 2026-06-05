import IconSymbol from "@/components/IconSymbol";
import { useSettings } from "@/context/SettingsContext";
import { useWorship } from "@/context/WorshipContext";
import { useTheme } from "@/hooks/useTheme";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NoticeEvent = {
  id: string;
  type: "prayer-end" | "kerahat";
  title: string;
  body: string;
  eventAt: Date;
};

type ActiveNotice = {
  id: string;
  title: string;
  body: string;
  eventAt: Date;
};

const parsePrayerTime = (value?: string) => {
  const match = value?.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
};

const formatTime = (date: Date) => {
  return date.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const minutesUntil = (from: Date, to: Date) => {
  return Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 60000));
};

const buildNoticeEvents = (
  prayerTimes: Record<string, string> | null,
  kerahatDuration: number,
) => {
  if (!prayerTimes) return [];

  const fajrEnd = parsePrayerTime(prayerTimes.Sunrise);
  const fajr = parsePrayerTime(prayerTimes.Fajr);
  const dhuhr = parsePrayerTime(prayerTimes.Dhuhr);
  const asr = parsePrayerTime(prayerTimes.Asr);
  const maghrib = parsePrayerTime(prayerTimes.Maghrib);
  const isha = parsePrayerTime(prayerTimes.Isha);
  const events: NoticeEvent[] = [];

  if (fajrEnd) {
    events.push({
      id: `fajr-end-sunrise-kerahat-${formatTime(fajrEnd)}`,
      type: "prayer-end",
      title: "Sabah vakti bitiyor",
      body: "Sabah namazı vakti bitmek ve güneş sonrası kerahat vakti başlamak üzere.",
      eventAt: fajrEnd,
    });
  }

  if (asr) {
    events.push({
      id: `dhuhr-end-${formatTime(asr)}`,
      type: "prayer-end",
      title: "Öğle vakti bitiyor",
      body: "Öğle namazı vaktinin bitmesine az kaldı.",
      eventAt: asr,
    });
  }

  if (maghrib) {
    events.push({
      id: `asr-end-${formatTime(maghrib)}`,
      type: "prayer-end",
      title: "İkindi vakti bitiyor",
      body: "İkindi namazı vaktinin bitmesine az kaldı.",
      eventAt: maghrib,
    });
  }

  if (isha) {
    events.push({
      id: `maghrib-end-${formatTime(isha)}`,
      type: "prayer-end",
      title: "Akşam vakti bitiyor",
      body: "Akşam namazı vaktinin bitmesine az kaldı.",
      eventAt: isha,
    });
  }

  if (fajr) {
    const nextFajr = new Date(fajr);
    nextFajr.setDate(nextFajr.getDate() + 1);
    events.push({
      id: `isha-end-${formatTime(nextFajr)}`,
      type: "prayer-end",
      title: "Yatsı vakti bitiyor",
      body: "Yatsı namazı vaktinin bitmesine az kaldı.",
      eventAt: nextFajr,
    });
  }

  if (dhuhr) {
    const kerahatStart = new Date(dhuhr);
    kerahatStart.setMinutes(kerahatStart.getMinutes() - kerahatDuration);
    events.push({
      id: `dhuhr-kerahat-${formatTime(kerahatStart)}`,
      type: "kerahat",
      title: "Kerahat vakti yaklaşıyor",
      body: "Öğle öncesi kerahat vaktine az kaldı.",
      eventAt: kerahatStart,
    });
  }

  if (maghrib) {
    const kerahatStart = new Date(maghrib);
    kerahatStart.setMinutes(kerahatStart.getMinutes() - kerahatDuration);
    events.push({
      id: `maghrib-kerahat-${formatTime(kerahatStart)}`,
      type: "kerahat",
      title: "Kerahat vakti yaklaşıyor",
      body: "Akşam öncesi kerahat vaktine az kaldı.",
      eventAt: kerahatStart,
    });
  }

  return events.sort((a, b) => a.eventAt.getTime() - b.eventAt.getTime());
};

const PrayerTimeFloatingNotice = () => {
  const theme = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { worshipState } = useWorship();
  const { settingsState } = useSettings();
  const [now, setNow] = useState(() => new Date());
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [activeNotice, setActiveNotice] = useState<ActiveNotice | null>(null);
  const colorProgress = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const dismissAnim = useRef(new Animated.Value(0)).current;
  const collapseAnim = useRef(new Animated.Value(0)).current;
  const timerProgress = useRef(new Animated.Value(0)).current;
  const collapseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningEnabled = settingsState.kerahatWarningEnabled ?? true;
  const warningBeforeMinutes = settingsState.kerahatWarningBeforeMinutes ?? 30;
  const activeNoticeRef = useRef<ActiveNotice | null>(null);
  const expandedDurationMs = 60000;

  const clearCollapseTimer = useCallback(() => {
    if (collapseTimeoutRef.current) {
      clearTimeout(collapseTimeoutRef.current);
      collapseTimeoutRef.current = null;
    }
  }, []);

  const startExpandedWindow = useCallback(() => {
    clearCollapseTimer();
    collapseAnim.stopAnimation();
    timerProgress.stopAnimation();
    collapseAnim.setValue(0);
    timerProgress.setValue(0);

    Animated.timing(timerProgress, {
      toValue: 1,
      duration: expandedDurationMs,
      useNativeDriver: false,
    }).start();

    collapseTimeoutRef.current = setTimeout(() => {
      Animated.spring(collapseAnim, {
        toValue: 1,
        useNativeDriver: false,
        tension: 120,
        friction: 15,
      }).start();
    }, expandedDurationMs);
  }, [clearCollapseTimer, collapseAnim, timerProgress]);

  const dismissActiveNotice = () => {
    const notice = activeNoticeRef.current;
    if (!notice) return;

    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(notice.id);
      return next;
    });
    clearCollapseTimer();
    setActiveNotice(null);
  };
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) =>
        gestureState.dy < -8 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (_event, gestureState) => {
        dragY.setValue(Math.min(0, gestureState.dy));
      },
      onPanResponderRelease: (_event, gestureState) => {
        if (gestureState.dy < -44 || gestureState.vy < -0.75) {
          Animated.parallel([
            Animated.timing(dragY, {
              toValue: -120,
              duration: 170,
              useNativeDriver: false,
            }),
            Animated.timing(dismissAnim, {
              toValue: 1,
              duration: 170,
              useNativeDriver: false,
            }),
          ]).start(dismissActiveNotice);
          return;
        }

        Animated.spring(dragY, {
          toValue: 0,
          useNativeDriver: false,
          tension: 140,
          friction: 12,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, {
          toValue: 0,
          useNativeDriver: false,
          tension: 140,
          friction: 12,
        }).start();
      },
    }),
  ).current;

  useEffect(() => {
    activeNoticeRef.current = activeNotice;
    if (activeNotice) {
      startExpandedWindow();
    }
    return () => {
      if (!activeNotice) {
        clearCollapseTimer();
      }
    };
  }, [activeNotice, startExpandedWindow, clearCollapseTimer]);

  useEffect(() => {
    if (warningEnabled) return;
    setActiveNotice(null);
    dragY.setValue(0);
    dismissAnim.setValue(0);
    collapseAnim.setValue(0);
    timerProgress.setValue(0);
    clearCollapseTimer();
  }, [
    clearCollapseTimer,
    collapseAnim,
    dismissAnim,
    dragY,
    timerProgress,
    warningEnabled,
  ]);

  useEffect(() => () => clearCollapseTimer(), [clearCollapseTimer]);

  const events = useMemo(
    () =>
      buildNoticeEvents(
        worshipState.prayerTimes,
        settingsState.kerahatDuration,
      ),
    [settingsState.kerahatDuration, worshipState.prayerTimes],
  );

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const remainingMinutes = activeNotice
    ? minutesUntil(now, activeNotice.eventAt)
    : 0;
  const activeTimeLabel = activeNotice
    ? `${formatTime(activeNotice.eventAt)} · ${remainingMinutes} dk kaldı`
    : "";
  const severity = activeNotice
    ? Math.min(
        1,
        Math.max(0, 1 - remainingMinutes / Math.max(warningBeforeMinutes, 1)),
      )
    : 0;

  useEffect(() => {
    Animated.timing(colorProgress, {
      toValue: severity,
      duration: 650,
      useNativeDriver: false,
    }).start();
  }, [colorProgress, severity]);

  useEffect(() => {
    if (!warningEnabled) return;
    if (activeNotice) return;

    const nextEvent = events.find((event) => {
      if (dismissedIds.has(event.id)) return false;
      const triggerAt = new Date(event.eventAt);
      triggerAt.setMinutes(triggerAt.getMinutes() - warningBeforeMinutes);
      return now >= triggerAt && now < event.eventAt;
    });

    if (!nextEvent) return;

    dragY.setValue(0);
    dismissAnim.setValue(0);
    collapseAnim.setValue(0);
    timerProgress.setValue(0);
    setActiveNotice({
      id: nextEvent.id,
      title: nextEvent.title,
      body: nextEvent.body,
      eventAt: nextEvent.eventAt,
    });
  }, [
    activeNotice,
    dismissedIds,
    collapseAnim,
    dismissAnim,
    dragY,
    events,
    now,
    warningBeforeMinutes,
    warningEnabled,
    timerProgress,
  ]);

  if (!warningEnabled || !activeNotice) return null;

  const noticeBackground = colorProgress.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [theme.ui.level2, `${theme.accent}CC`, theme.accent],
  });
  const noticeBorder = colorProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.ui.level4, theme.accent],
  });
  const iconBackground = colorProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${theme.accent}22`, theme.ui.level1],
  });
  const primaryTextColor = colorProgress.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [theme.text.level1, theme.text.level1, theme.ui.level1],
  });
  const secondaryTextColor = colorProgress.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [theme.text.level3, theme.text.level2, theme.ui.level2],
  });
  const timeTextColor = colorProgress.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [theme.accent, theme.accent, theme.ui.level1],
  });
  const dragScale = dragY.interpolate({
    inputRange: [-120, 0],
    outputRange: [0.88, 1],
    extrapolate: "clamp",
  });
  const noticeOpacity = dismissAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const expandedWidth = Math.max(screenWidth - 28, 280);
  const noticeWidth = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [expandedWidth, 56],
  });
  const noticeHeight = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [92, 58],
  });
  const noticeRadius = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 29],
  });
  const contentOpacity = collapseAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [1, 0.15, 0],
  });
  const compactIconScale = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const expandedIconOpacity = collapseAnim.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [1, 0.2, 0],
  });
  const compactTimeOpacity = collapseAnim.interpolate({
    inputRange: [0, 0.72, 1],
    outputRange: [0, 0, 1],
  });
  const progressWidth = timerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["100%", "0%"],
  });
  const progressSideInset = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 14],
  });
  const progressBottom = collapseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [7, 8],
  });

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.notice,
          {
            top: Math.max(insets.top + 10, 18),
            left: 14,
            width: noticeWidth,
            height: noticeHeight,
            borderRadius: noticeRadius,
            backgroundColor: noticeBackground,
            borderColor: noticeBorder,
            opacity: noticeOpacity,
            transform: [{ translateY: dragY }, { scale: dragScale }],
          },
        ]}
      >
        <Pressable style={styles.pressable} onPress={startExpandedWindow}>
          <Animated.View
            pointerEvents="none"
            style={[styles.expandedLayer, { opacity: contentOpacity }]}
          >
            <Animated.View
              style={[styles.iconWrap, { backgroundColor: iconBackground }]}
            >
              <Animated.View style={{ opacity: expandedIconOpacity }}>
                <IconSymbol
                  family="Ionicons"
                  name="alert-circle"
                  size={20}
                  color={theme.accent}
                />
              </Animated.View>
            </Animated.View>
            <View style={styles.textBlock}>
              <Animated.Text
                allowFontScaling={false}
                style={[styles.title, { color: primaryTextColor }]}
                numberOfLines={1}
              >
                {activeNotice.title}
              </Animated.Text>
              <Animated.Text
                allowFontScaling={false}
                style={[styles.body, { color: secondaryTextColor }]}
                numberOfLines={2}
              >
                {activeNotice.body}
              </Animated.Text>
              <Animated.Text
                allowFontScaling={false}
                style={[styles.time, { color: timeTextColor }]}
                numberOfLines={1}
              >
                {activeTimeLabel}
              </Animated.Text>
            </View>
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.compactLayer,
              {
                opacity: compactTimeOpacity,
                transform: [{ scale: compactIconScale }],
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="time-outline"
              size={15}
              color={theme.accent}
            />
            <Animated.Text
              allowFontScaling={false}
              style={styles.compactTime}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {remainingMinutes}dk
            </Animated.Text>
          </Animated.View>
          <Animated.View
            style={[
              styles.progressTrack,
              {
                left: progressSideInset,
                right: progressSideInset,
                bottom: progressBottom,
              },
            ]}
          >
            <Animated.View
              style={[styles.progressFill, { width: progressWidth }]}
            />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default PrayerTimeFloatingNotice;

const getStyles = (theme: any) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 850,
      elevation: 850,
    },
    notice: {
      position: "absolute",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      backgroundColor: theme.ui.level2,
      overflow: "hidden",
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.22,
      shadowRadius: 16,
      elevation: 18,
    },
    pressable: {
      flex: 1,
    },
    expandedLayer: {
      ...StyleSheet.absoluteFillObject,
      paddingHorizontal: 12,
      paddingTop: 8,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    compactLayer: {
      ...StyleSheet.absoluteFillObject,
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      paddingHorizontal: 4,
    },
    iconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: `${theme.accent}22`,
      alignItems: "center",
      justifyContent: "center",
    },
    compactTime: {
      color: theme.accent,
      fontSize: 9,
      fontWeight: "900",
      maxWidth: 52,
      textAlign: "center",
    },
    textBlock: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      color: theme.text.level1,
      fontSize: 13,
      fontWeight: "900",
      lineHeight: 17,
    },
    body: {
      marginTop: 2,
      color: theme.text.level3,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: "600",
    },
    time: {
      marginTop: 2,
      color: theme.accent,
      fontSize: 10,
      fontWeight: "800",
      lineHeight: 14,
    },
    progressTrack: {
      position: "absolute",
      height: 3,
      borderRadius: 999,
      backgroundColor: `${theme.accent}25`,
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      borderRadius: 999,
      backgroundColor: theme.accent,
    },
  });
