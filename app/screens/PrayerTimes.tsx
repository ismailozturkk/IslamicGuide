import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import PrayerTimeSkeleton from "@/module/PrayerTimeSkeleton";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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

  // Cuma günü Öğle → Cuma olarak göster; lastFetchDate değişince yeniden hesapla
  const isFriday = useMemo(
    () => new Date().getDay() === 5,
    [worshipState.lastFetchDate],
  );
  const prayerLabel = (key: string, label: string) =>
    key === "Dhuhr" && isFriday ? "CUMA" : label;

  const [timeValue, setTimeValue] = useState<TimeValue>({
    current: "",
    next: "",
    nextTime: "",
  });

  const [timeLeft, setTimeLeft] = useState("00:00:00");
  const [progress, setProgress] = useState(0);

  // --- YENİ: Manuel Yenileme State'i ---
  const [isRefreshing, setIsRefreshing] = useState(false);

  const timeValueRef = useRef(timeValue);
  useEffect(() => {
    timeValueRef.current = timeValue;
  }, [timeValue]);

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
    if (
      formatliSaat >= currentTimes.Maghrib &&
      formatliSaat < currentTimes.Isha
    )
      return { current: "Maghrib", next: "Isha", nextTime: currentTimes.Isha };

    return { current: "Isha", next: "Fajr", nextTime: currentTimes.Fajr };
  };

  const calculateTimeLeft = (targetTimeStr: string) => {
    const now = new Date();
    const [h, m] = targetTimeStr.split(":").map(Number);
    let target = new Date();
    target.setHours(h, m, 0, 0);

    if (target < now && timeValueRef.current.current === "Isha") {
      target.setDate(target.getDate() + 1);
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

    if (e < s) e.setDate(e.getDate() + 1);

    const total = e.getTime() - s.getTime();
    const passed = now.getTime() - s.getTime();
    return Math.min(Math.max(passed / total, 0), 1);
  };

  // --- YENİ: Manuel Yenileme Fonksiyonu ---
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshLocation(settingsState.calculationMethod);
    } catch (error) {
      Alert.alert(
        "Hata",
        "Vakitler güncellenemedi. İnternet bağlantınızı kontrol edin.",
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!worshipLoading && !times) {
      loadPrayerTimes().catch((error) => {
        console.error("Namaz vakitleri yüklenemedi:", error);
      });
    }

    let timer: NodeJS.Timeout;
    if (times) {
      const initial = getCurrentPeriod(times);
      if (initial) setTimeValue(initial);

      timer = setInterval(() => {
        const todayStr = new Date().toDateString();
        if (
          worshipState.lastFetchDate &&
          worshipState.lastFetchDate !== todayStr
        ) {
          loadPrayerTimes();
          clearInterval(timer);
          return;
        }

        const newPeriod = getCurrentPeriod(times);
        if (newPeriod) {
          if (newPeriod.current !== timeValueRef.current.current) {
            setTimeValue(newPeriod);
          }
          setTimeLeft(calculateTimeLeft(newPeriod.nextTime));
          setProgress(
            calculateProgress(times[newPeriod.current], newPeriod.nextTime),
          );
        }
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [times, worshipLoading, loadPrayerTimes, worshipState.lastFetchDate]);

  if (worshipLoading || settingsLoading) return <PrayerTimeSkeleton />;
  if (!timeValue.current) return null;

  return (
    <View>
      <View
        style={[
          styles.container,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 },
        ]}
      >
        <View style={{ marginBottom: 10 }}>
          <Progress.Bar
            progress={progress}
            width={null}
            height={5}
            color={theme.brand.emerald}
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
              <Text allowFontScaling={false} style={styles.headerLabel}>
                ŞU AN
              </Text>
              <View style={styles.badgeView}>
                <Text allowFontScaling={false} style={styles.badgeTextLight}>
                  {date?.readable}
                </Text>
              </View>
              <View style={styles.badgeView}>
                <Text allowFontScaling={false} style={styles.badgeTextWhite}>
                  {date?.hijri.date}
                </Text>
              </View>

              {/* --- YENİ: YENİLEME BUTONU --- */}
              <TouchableOpacity
                onPress={handleRefresh}
                disabled={isRefreshing}
                style={styles.refreshBtn}
              >
                {isRefreshing ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.brand.emerald}
                    style={{ width: 14, height: 14 }}
                  />
                ) : (
                  <Ionicons
                    name="refresh"
                    size={14}
                    color={theme.text.level5}
                  />
                )}
              </TouchableOpacity>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <IconSymbol
                family={
                  (PRAYER_MAPPING.find((x) => x.key === timeValue.current)
                    ?.family ?? "Ionicons") as any
                }
                name={
                  (PRAYER_MAPPING.find((x) => x.key === timeValue.current)
                    ?.icon ?? "help") as any
                }
                size={rs(20)}
                color={theme.brand.emerald}
              />
              <Text allowFontScaling={false} style={styles.currentPrayerTitle}>
                {prayerLabel(
                  timeValue.current,
                  PRAYER_MAPPING.find((x) => x.key === timeValue.current)
                    ?.label ?? "",
                )}
              </Text>
            </View>
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <Text allowFontScaling={false} style={styles.headerLabel}>
              {prayerLabel(
                timeValue.next,
                PRAYER_MAPPING.find((x) => x.key === timeValue.next)?.label ??
                  "",
              )}{" "}
              - KALAN SÜRE
            </Text>
            <Text allowFontScaling={false} style={styles.countdown}>
              {timeLeft}
            </Text>
          </View>
        </View>

        <View style={styles.timelineWrapper}>
          <View style={styles.timelineLine} />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {times &&
              PRAYER_MAPPING.map((item) => {
                const isCurrent = item.key === timeValue.current;
                const isNext = item.key === timeValue.next;
                const vakit = times[item.key];

                return (
                  <View key={item.key} style={styles.itemContainer}>
                    <View
                      style={[
                        styles.iconCircle,
                        isCurrent && styles.activeIconCircle,
                        isNext && styles.nextActiveIconCircle,
                      ]}
                    >
                      <IconSymbol
                        family={item.family as any}
                        name={item.icon as any}
                        size={rs(item.size) as 20}
                        color={
                          isCurrent
                            ? theme.text.level1
                            : isNext
                              ? theme.brand.emerald
                              : theme.text.level5
                        }
                      />
                    </View>

                    <Text
                      allowFontScaling={false}
                      style={[styles.label, isCurrent && styles.activeText]}
                    >
                      {prayerLabel(item.key, item.label)}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.timeText,
                        isCurrent && styles.activeTimeText,
                      ]}
                    >
                      {vakit}
                    </Text>
                  </View>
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
  timelineLine: {
    position: "absolute",
    top: rs(35),
    left: rs(20),
    right: rs(20),
    height: rs(5),
    backgroundColor: "#334155",
    zIndex: 0,
  },
  scrollContent: { alignItems: "center" },
  itemContainer: {
    alignItems: "center",
    marginHorizontal: rs(5),
    zIndex: 1,
    width: "19%",
  },
  iconCircle: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    backgroundColor: "#1e293b",
    borderWidth: rs(5),
    borderColor: "#475569",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: rs(12),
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
