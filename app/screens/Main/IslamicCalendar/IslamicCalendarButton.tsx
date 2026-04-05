import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { getUpcomingEvents } from "../../../data/islamic-events";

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
// ─── Gün farkı ──────────────────────────────────────────────────────────────
const daysUntil = (dateStr: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
};

// ─── Bileşen ─────────────────────────────────────────────────────────────────
const IslamicCalendarButton: React.FC = () => {
  const theme = useTheme();

  const hijri = toHijriShort(new Date());
  const gregorian = toGregorianShort(new Date());
  const nextEvent = getUpcomingEvents(3)[0] ?? null;
  const nextEventDate = toGregorianShort(new Date(nextEvent.date));
  const days = nextEvent ? daysUntil(nextEvent.date) : null;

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

  // Parlama animasyonu (subtle pulse on event dot)
  const glow = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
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
    ).start();
  }, []);

  const handlePress = () =>
    router.push("../screens/Main/IslamicCalendar/IslamicCalendar"); // kendi route'una göre değiştir

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: theme.ui.level2,
            borderColor: theme.ui.level3,
            transform: [{ scale }],
          },
        ]}
      >
        {/* Sol – ay ikonu */}
        <View
          style={[styles.iconWrap, { backgroundColor: theme.accent + "18" }]}
        >
          <IconSymbol
            family="Feather"
            name="moon"
            size={16}
            color={theme.accent}
          />
        </View>

        {/* Orta – tarih + event */}
        <View style={styles.info}>
          {/* Hicri tarih */}
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              alignItems: "center",
            }}
          >
            <Text
              allowFontScaling={false}
              style={[styles.hijri, { color: theme.text.level1 }]}
            >
              {hijri}
            </Text>
            {/* Nabız atan nokta */}
            <Animated.View
              style={[
                styles.dot,
                { backgroundColor: nextEvent.color, opacity: glow },
              ]}
            />
            <Text
              allowFontScaling={false}
              style={[styles.hijri, { color: theme.text.level1 }]}
            >
              {gregorian}
            </Text>
          </View>

          {/* Yaklaşan event */}
          {nextEvent && (
            <View style={styles.eventRow}>
              {/* Nabız atan nokta */}
              <Animated.View
                style={[
                  styles.dot,
                  { backgroundColor: nextEvent.color, opacity: glow },
                ]}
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
        </View>

        {/* Sağ – gün sayacı + ok */}
        <View style={styles.right}>
          {days !== null && (
            <View
              style={[
                styles.dayBadge,
                { backgroundColor: nextEvent!.color + "22" },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.dayNum, { color: nextEvent!.color }]}
              >
                {days}
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.dayLbl, { color: nextEvent!.color + "bb" }]}
              >
                gün
              </Text>
            </View>
          )}
          <IconSymbol
            family="Ionicons"
            name="chevron-forward"
            size={14}
            color={theme.text.level5}
          />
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
    // Hafif gölge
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
