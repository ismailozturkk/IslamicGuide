import { fromDateKey } from "@/utils/dateKey";
import IconSymbol from "@/components/IconSymbol";
import { useReminders } from "@/context/RemindersContext";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { getUpcomingEvents } from "@/data/islamic-events";

// ─── Hicri tarih ────────────────────────────────────────────────────────────
const toHijriShort = (date: Date): string => {
  try {
    return new Intl.DateTimeFormat("tr-TR-u-ca-islamic", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
      .format(date)
      .replace(/Hicri\s*/i, "");
  } catch {
    return "";
  }
};

// ─── Miladi tarih (kısa) ───────────────────────────────────────────────────
const toGregorianShort = (date: Date): string => {
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// ─── Bugünün string'i ──────────────────────────────────────────────────────
const getTodayStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// ─── Gün farkı ──────────────────────────────────────────────────────────────
const daysUntil = (dateStr: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = fromDateKey(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
};

// ─── Bileşen ─────────────────────────────────────────────────────────────────
const IslamicCalendarButton: React.FC = () => {
  const theme = useTheme();
  const { getRemindersForDate } = useReminders();

  const hijri = toHijriShort(new Date());
  const gregorian = toGregorianShort(new Date());
  const nextEvent = getUpcomingEvents(3)[0] ?? null;
  const nextEventDate = nextEvent ? toGregorianShort(fromDateKey(nextEvent.date)) : "";
  const days = nextEvent ? daysUntil(nextEvent.date) : null;

  // Bugünün hatırlatıcıları (maks 2 önizleme)
  const todayReminders = getRemindersForDate(getTodayStr()).slice(0, 2);
  const hasReminders = todayReminders.length > 0;

  // Basma animasyonu
  const scale = useRef(new Animated.Value(1)).current;
  const onPressIn = () =>
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  const onPressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();

  // Parlama animasyonu
  const glow = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.4,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  const handlePress = () =>
    router.push("../screens/Main/IslamicCalendar/IslamicCalendar");

  return (
    <Pressable onPress={handlePress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: theme.ui.level2,
            borderColor: hasReminders ? theme.accent + "40" : theme.ui.level3,
            transform: [{ scale }],
          },
        ]}
      >
        {/* Sol – ay ikonu */}
        <View style={[styles.iconWrap, { backgroundColor: theme.accent + "18" }]}>
          <IconSymbol family="Feather" name="moon" size={16} color={theme.accent} />
        </View>

        {/* Orta – tarih + event + hatırlatıcılar */}
        <View style={styles.info}>
          {/* Hicri + Miladi tarih */}
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Text allowFontScaling={false} style={[styles.hijri, { color: theme.text.level1 }]}>
              {hijri}
            </Text>
            {nextEvent && (
              <Animated.View
                style={[styles.dot, { backgroundColor: nextEvent.color, opacity: glow }]}
              />
            )}
            <Text allowFontScaling={false} style={[styles.hijri, { color: theme.text.level1 }]}>
              {gregorian}
            </Text>
          </View>

          {/* Yaklaşan dini etkinlik */}
          {nextEvent && (
            <View style={styles.eventRow}>
              <Animated.View
                style={[styles.dot, { backgroundColor: nextEvent.color, opacity: glow }]}
              />
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.eventName, { color: theme.text.level4 }]}
              >
                {nextEvent.name} - {nextEventDate}
              </Text>
            </View>
          )}

          {/* Bugünün hatırlatıcıları — önizleme */}
          {hasReminders && (
            <View style={styles.reminderPreviewContainer}>
              {todayReminders.map((r) => (
                <View key={r.id} style={styles.reminderPreviewRow}>
                  <View style={[styles.reminderDot, { backgroundColor: r.color }]} />
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[styles.reminderPreviewText, { color: theme.text.level3 }]}
                  >
                    {r.time ? `${r.time} · ` : ""}{r.title}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Sağ – gün sayacı + ok */}
        <View style={styles.right}>
          {days !== null && nextEvent && (
            <View style={[styles.dayBadge, { backgroundColor: nextEvent.color + "22" }]}>
              <Text allowFontScaling={false} style={[styles.dayNum, { color: nextEvent.color }]}>
                {days}
              </Text>
              <Text allowFontScaling={false} style={[styles.dayLbl, { color: nextEvent.color + "bb" }]}>
                gün
              </Text>
            </View>
          )}
          <IconSymbol family="Ionicons" name="chevron-forward" size={14} color={theme.text.level5} />
        </View>
      </Animated.View>
    </Pressable>
  );
};

export default IslamicCalendarButton;

// ─── Stiller ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    width: "90%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },

  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  info: {
    flex: 1,
    gap: 3,
  },
  hijri: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eventName: {
    fontSize: 11,
    fontWeight: "500",
    flex: 1,
  },

  // Hatırlatıcı önizleme
  reminderPreviewContainer: {
    marginTop: 4,
    gap: 2,
  },
  reminderPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  reminderDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    flexShrink: 0,
  },
  reminderPreviewText: {
    fontSize: 10,
    fontWeight: "500",
    flex: 1,
  },

  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dayBadge: {
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dayNum: {
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 16,
  },
  dayLbl: {
    fontSize: 9,
    fontWeight: "600",
    lineHeight: 11,
  },
});
