import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { useHaptics } from "@/hooks/useHaptics";
import React, { useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  Modal,
  Pressable,
} from "react-native";
import { LocaleConfig } from "react-native-calendars";
import { useWorship } from "../../../context/WorshipContext";

LocaleConfig.locales["tr"] = {
  monthNames: [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ],
  monthNamesShort: [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
  ],
  dayNames: [
    "Pazar",
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
  ],
  dayNamesShort: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  today: "Bugün",
};
LocaleConfig.defaultLocale = "tr";

const VAKITS = [
  { id: 0, label: "Sabah" },
  { id: 1, label: "Öğle" },
  { id: 2, label: "İkindi" },
  { id: 3, label: "Akşam" },
  { id: 4, label: "Yatsı" },
];
const DAYS_SHORT = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];
const MONTHS_SHORT = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
];
const TABS = ["Günlük", "Haftalık", "Aylık", "Yıllık"] as const;
type Tab = (typeof TABS)[number];

function dateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getWeekStart(base: Date): Date {
  const d = new Date(base);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// ─── Badge ───────────────────────────────────────────────────────────────────

const StatusBadge = ({
  count,
  total = 5,
}: {
  count: number;
  total?: number;
}) => {
  const theme = useTheme();
  const full = count === total;
  const empty = count === 0;
  return (
    <View
      style={[
        {
          backgroundColor: theme.ui.level3,
          borderRadius: 20,
          paddingHorizontal: 10,
          paddingVertical: 3,
        },
        full
          ? { backgroundColor: `${theme.success}30` }
          : empty
            ? { backgroundColor: theme.ui.level3 }
            : { backgroundColor: `${theme.warning}30` },
      ]}
    >
      <Text
        style={[
          { fontSize: 12, fontWeight: "500", color: theme.text.level4 },
          full
            ? { color: theme.success }
            : empty
              ? { color: theme.text.level4 }
              : { color: theme.warning },
        ]}
      >
        {full ? "Maşallah 🎉" : `${count}/${total}`}
      </Text>
    </View>
  );
};

// ─── Vakit Butonu ─────────────────────────────────────────────────────────────

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

const VakitButton = ({
  vakit,
  done,
  index,
  isNext,
  disabled,
  onToggle,
}: {
  vakit: (typeof VAKITS)[0];
  done: boolean;
  index: number;
  isNext?: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) => {
  const theme = useTheme();
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.timing(scaleValue, {
      toValue: 0.9,
      duration: 100,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.timing(scaleValue, {
      toValue: 1,
      duration: 100,
      useNativeDriver: true,
    }).start();
  };

  const animatedStyle = {
    transform: [{ scale: scaleValue }],
  };

  return (
    <AnimatedTouchableOpacity
      onPress={onToggle}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        {
          flex: 1,
          alignItems: "center",
          paddingVertical: 10,
          backgroundColor: theme.ui.level2,
          borderWidth: 1,
          borderColor: theme.ui.level3,
        },
        done && {
          backgroundColor: `${theme.success}40`,
          borderColor: theme.success,
        },
        !done && isNext && {
          backgroundColor: `${theme.brand.gold}22`,
          borderColor: theme.brand.gold,
        },
        disabled && {
          opacity: 0.45,
        },
        index === 0
          ? {
              borderRadius: 8,
              borderTopLeftRadius: 20,
              borderBottomLeftRadius: 20,
            }
          : index === 4
            ? {
                borderRadius: 8,
                borderTopRightRadius: 20,
                borderBottomRightRadius: 20,
              }
            : { borderRadius: 8 },
        animatedStyle,
      ]}
    >
      <View
        style={[
          {
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
            borderColor: theme.ui.level4,
            borderWidth: 1,
            marginBottom: 5,
            padding: 3,
          },
          done && { borderColor: theme.success },
          !done && isNext && { borderColor: theme.brand.gold },
        ]}
      >
        <View
          style={[
            {
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: theme.ui.level4,
            },
            done && { backgroundColor: theme.success },
            !done && isNext && { backgroundColor: theme.brand.gold },
          ]}
        />
      </View>
      <Text
        allowFontScaling={false}
        style={[
          { fontSize: 11, color: theme.text.level4 },
          done && { color: theme.success },
          !done && isNext && { color: theme.brand.gold, fontWeight: "700" },
        ]}
      >
        {vakit.label}
      </Text>
    </AnimatedTouchableOpacity>
  );
};

// ─── Toplu İşlem Çubuğu ──────────────────────────────────────────────────────

const BulkBar = ({
  label,
  onMarkAll,
  onClearAll,
  disabledMarkAll,
}: {
  label: string;
  onMarkAll: () => void;
  onClearAll: () => void;
  disabledMarkAll?: boolean;
}) => {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginBottom: 8,
      }}
    >
      <Text style={{ fontSize: 11, color: theme.text.level4, minWidth: 34 }}>
        {label}
      </Text>
      <TouchableOpacity
        style={[
          {
            flex: 1,
            paddingVertical: 7,
            paddingHorizontal: 6,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme.ui.level3,
            backgroundColor: theme.ui.level2,
            alignItems: "center",
          },
          disabledMarkAll && { opacity: 0.45 },
        ]}
        onPress={onMarkAll}
        disabled={disabledMarkAll}
        activeOpacity={0.7}
      >
        <Text
          style={{ fontSize: 12, fontWeight: "500", color: theme.text.level4 }}
        >
          Tümünü işaretle
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          {
            flex: 1,
            paddingVertical: 7,
            paddingHorizontal: 6,
            borderRadius: 10,
            borderWidth: 1,
            backgroundColor: theme.ui.level2,
            alignItems: "center",
          },
          { borderColor: `${theme.error}44` },
        ]}
        onPress={onClearAll}
        activeOpacity={0.7}
      >
        <Text style={{ fontSize: 12, fontWeight: "500", color: theme.error }}>
          Temizle
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── ANA EKRAN ────────────────────────────────────────────────────────────────

const CalendarTrackerScreen = () => {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();
  const {
    worshipState,
    toggleWorship,
    markRangeWorship,
    clearRangeWorship,
    markVakitRange,
    clearVakitRange,
  } = useWorship();

  const history = worshipState.worshipHistory || {};

  const isFutureDate = (d: Date) => {
    const copy = new Date(d);
    copy.setHours(0, 0, 0, 0);
    return copy.getTime() > today.getTime();
  };

  const isVakitDisabled = (vakitId: number, offset: number, currentTimes: any): boolean => {
    if (offset > 0) return true; // Gelecek tarihler tamamen pasif
    if (offset < 0) return false; // Geçmiş tarihler tamamen aktif
    if (!currentTimes) return false; // Eğer vakitler yüklenemediyse fallback olarak izin ver

    const now = new Date();
    const formatliSaat = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

    if (vakitId === 0) return formatliSaat < currentTimes.Fajr;
    if (vakitId === 1) return formatliSaat < currentTimes.Dhuhr;
    if (vakitId === 2) return formatliSaat < currentTimes.Asr;
    if (vakitId === 3) return formatliSaat < currentTimes.Maghrib;
    if (vakitId === 4) return formatliSaat < currentTimes.Isha;

    return false;
  };

  const safeMarkRange = (keys: string[]) => {
    triggerHaptic();
    const todayKeyStr = dateKey(today);
    const pastKeys = keys.filter((k) => {
      const parts = k.split("-").map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      d.setHours(0, 0, 0, 0);
      return d.getTime() < today.getTime();
    });

    if (pastKeys.length > 0) {
      markRangeWorship(pastKeys);
    }

    if (keys.includes(todayKeyStr)) {
      const enteredVakits = [0, 1, 2, 3, 4].filter(id => !isVakitDisabled(id, 0, worshipState.prayerTimes));
      enteredVakits.forEach(vakitId => {
        markVakitRange(vakitId, [todayKeyStr]);
      });
    }
  };

  const safeClearRange = (keys: string[]) => {
    triggerHaptic();
    clearRangeWorship(keys);
  };

  const safeMarkVakitRange = (vakitId: number, keys: string[]) => {
    triggerHaptic();
    const todayKeyStr = dateKey(today);
    const pastKeys = keys.filter((k) => {
      const parts = k.split("-").map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      d.setHours(0, 0, 0, 0);
      return d.getTime() < today.getTime();
    });

    if (pastKeys.length > 0) {
      markVakitRange(vakitId, pastKeys);
    }

    if (keys.includes(todayKeyStr) && !isVakitDisabled(vakitId, 0, worshipState.prayerTimes)) {
      markVakitRange(vakitId, [todayKeyStr]);
    }
  };

  const safeClearVakitRange = (vakitId: number, keys: string[]) => {
    triggerHaptic();
    clearVakitRange(vakitId, keys);
  };

  function getNextVakitId(currentTimes: any): number | null {
    if (!currentTimes) return null;
    const now = new Date();
    const formatliSaat = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

    if (formatliSaat >= currentTimes.Fajr && formatliSaat < currentTimes.Dhuhr) {
      return 1; // Öğle
    }
    if (formatliSaat >= currentTimes.Dhuhr && formatliSaat < currentTimes.Asr) {
      return 2; // İkindi
    }
    if (formatliSaat >= currentTimes.Asr && formatliSaat < currentTimes.Maghrib) {
      return 3; // Akşam
    }
    if (formatliSaat >= currentTimes.Maghrib && formatliSaat < currentTimes.Isha) {
      return 4; // Yatsı
    }
    return 0; // Sabah (Yatsı vaktinden sonra gece veya imsaktan önce)
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [activeTab, setActiveTab] = useState<Tab>("Günlük");
  const [dailyOffset, setDailyOffset] = useState(0);
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [yearOffset, setYearOffset] = useState(0);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const getArr = (key: string): number[] => history[key] || [];

  function calcStreak(): number {
    let streak = 0;
    const d = new Date(today);
    while (getArr(dateKey(d)).length === 5) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }
  function totalFull(): number {
    return Object.values(history).filter((a) => (a as number[]).length === 5)
      .length;
  }

  // ── Günlük ──────────────────────────────────────────────────────────────────

  const dailyDate = addDays(today, dailyOffset);
  const dailyKey = dateKey(dailyDate);
  const dailyArr = getArr(dailyKey);
  const isToday = dailyOffset === 0;
  const isFuture = dailyOffset > 0;
  const nextVakitId = dailyOffset === 0 ? getNextVakitId(worshipState.prayerTimes) : null;

  const renderDaily = () => (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: theme.ui.level2,
          borderRadius: 14,
          paddingHorizontal: 10,
          paddingVertical: 8,
          marginBottom: 8,
          gap: 8,
        }}
      >
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setDailyOffset((o) => o - 1)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="keyboard-arrow-left"
            size={20}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: "500",
            color: theme.text.level1,
            textAlign: "center",
          }}
        >
          {isToday
            ? "Bugün"
            : `${dailyDate.getDate()} ${MONTHS[dailyDate.getMonth()]} ${dailyDate.getFullYear()}`}
        </Text>
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setDailyOffset((o) => o + 1)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="keyboard-arrow-right"
            size={20}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <View style={{ alignItems: "center" }}>
          <StatusBadge count={dailyArr.length} />
        </View>
      </View>

      {!isToday && (
        <TouchableOpacity
          style={{
            alignSelf: "center",
            backgroundColor: `${theme.accent}15`,
            borderColor: `${theme.accent}33`,
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 4,
            marginBottom: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
          }}
          onPress={() => setDailyOffset(0)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="today"
            size={14}
            color={theme.accent}
          />
          <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
            Bugüne Dön
          </Text>
        </TouchableOpacity>
      )}

      <BulkBar
        label="Gün:"
        onMarkAll={() => safeMarkRange([dailyKey])}
        onClearAll={() => safeClearRange([dailyKey])}
        disabledMarkAll={isFuture || [0, 1, 2, 3, 4].every(id => isVakitDisabled(id, dailyOffset, worshipState.prayerTimes))}
      />

      <View style={{ flexDirection: "row", gap: 5, marginBottom: 10 }}>
        {(dailyDate.getDay() === 5
          ? VAKITS.map((v) => (v.id === 1 ? { ...v, label: "Cuma" } : v))
          : VAKITS
        ).map((v, index) => (
          <VakitButton
            key={v.id}
            vakit={v}
            index={index}
            done={dailyArr.includes(v.id)}
            isNext={v.id === nextVakitId}
            disabled={isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)}
            onToggle={() => {
              if (isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)) return;
              triggerHaptic();
              toggleWorship(dailyKey, v.id);
            }}
          />
        ))}
      </View>
    </View>
  );

  // ── Haftalık ────────────────────────────────────────────────────────────────

  const weekBase = addDays(today, weekOffset * 7);
  const weekStart = getWeekStart(weekBase);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekKeys = weekDays.map(dateKey);

  const renderWeekly = () => (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: theme.ui.level2,
          borderRadius: 14,
          paddingHorizontal: 10,
          paddingVertical: 8,
          marginBottom: 8,
          gap: 8,
        }}
      >
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setWeekOffset((o) => o - 1)}
        >
          <Text
            style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
          >
            ‹
          </Text>
        </TouchableOpacity>
        <Text
          style={{
            flex: 1,
            fontSize: 12,
            fontWeight: "500",
            color: theme.text.level1,
            textAlign: "center",
          }}
        >
          {`${weekDays[0].getDate()} ${MONTHS[weekDays[0].getMonth()]} – ${weekDays[6].getDate()} ${MONTHS[weekDays[6].getMonth()]}`}
        </Text>
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setWeekOffset((o) => o + 1)}
        >
          <Text
            style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
          >
            ›
          </Text>
        </TouchableOpacity>
      </View>

      {weekOffset !== 0 && (
        <TouchableOpacity
          style={{
            alignSelf: "center",
            backgroundColor: `${theme.accent}15`,
            borderColor: `${theme.accent}33`,
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 4,
            marginBottom: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
          }}
          onPress={() => setWeekOffset(0)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="today"
            size={14}
            color={theme.accent}
          />
          <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
            Bu Haftaya Dön
          </Text>
        </TouchableOpacity>
      )}

      <BulkBar
        label="Hafta:"
        onMarkAll={() => safeMarkRange(weekKeys)}
        onClearAll={() => safeClearRange(weekKeys)}
        disabledMarkAll={weekDays.every(isFutureDate)}
      />

      <View style={{ flexDirection: "row", gap: 4, marginBottom: 10 }}>
        {weekDays.map((d, i) => {
          const key = dateKey(d);
          const arr = getArr(key);
          const pct = arr.length / 5;
          const isT = key === dateKey(today);
          const isFutureDay = isFutureDate(d);
          return (
            <TouchableOpacity
              key={i}
              style={[
                {
                  flex: 1,
                  backgroundColor: theme.ui.level2,
                  borderRadius: 10,
                  padding: 6,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: theme.ui.level3,
                },
                isT && { borderColor: theme.success },
                isFutureDay && { opacity: 0.45 },
              ]}
              onPress={() => {
                setDailyOffset(
                  Math.round((d.getTime() - today.getTime()) / 86400000),
                );
                setActiveTab("Günlük");
                setIsModalVisible(false);
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  color: theme.text.level4,
                  marginBottom: 2,
                }}
              >
                {DAYS_SHORT[d.getDay()]}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: theme.text.level1,
                  marginBottom: 4,
                }}
              >
                {d.getDate()}
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  height: 4,
                  width: "100%",
                  borderRadius: 2,
                  backgroundColor: theme.ui.level3,
                  overflow: "hidden",
                }}
              >
                <View
                  style={[
                    { backgroundColor: theme.success, borderRadius: 2 },
                    { flex: pct },
                  ]}
                />
                <View style={{ flex: 1 - pct }} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {VAKITS.map((v) => {
        const nonFutureWeekDays = weekDays.filter(d => !isFutureDate(d));
        const allDone = nonFutureWeekDays.length > 0 && nonFutureWeekDays.every((d) =>
          getArr(dateKey(d)).includes(v.id),
        );
        const allDisabled = nonFutureWeekDays.length === 0;

        return (
          <View
            key={v.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.ui.level2,
              borderRadius: 10,
              paddingHorizontal: 10,
              paddingVertical: 7,
              marginBottom: 5,
            }}
          >
            <Text
              style={{
                width: 52,
                fontSize: 13,
                fontWeight: "500",
                color: theme.text.level1,
              }}
            >
              {v.label}
            </Text>
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                gap: 4,
                justifyContent: "flex-end",
              }}
            >
              {weekDays.map((d, i) => {
                const key = dateKey(d);
                const done = getArr(key).includes(v.id);
                const isFutureDay = isFutureDate(d);
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      {
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1,
                      },
                      done
                        ? {
                            backgroundColor: `${theme.success}40`,
                            borderColor: theme.success,
                          }
                        : {
                            backgroundColor: theme.ui.level3,
                            borderColor: theme.ui.level5,
                          },
                      isFutureDay && { opacity: 0.45 },
                    ]}
                    disabled={isFutureDay}
                    onPress={() => {
                      if (isFutureDay) return;
                      toggleWorship(key, v.id);
                    }}
                  >
                    <Text
                      style={[
                        done
                          ? { fontSize: 14, color: theme.success }
                          : { fontSize: 10, color: theme.text.level5 },
                      ]}
                    >
                      {done ? "✓" : DAYS_SHORT[d.getDay()][0]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={[
                  {
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    marginLeft: 2,
                  },
                  allDone
                    ? {
                        backgroundColor: `${theme.error}14`,
                        borderColor: theme.error,
                      }
                    : {
                        backgroundColor: `${theme.success}14`,
                        borderColor: theme.success,
                      },
                  allDisabled && { opacity: 0.45 },
                ]}
                disabled={allDisabled}
                onPress={() =>
                  allDone
                    ? safeClearVakitRange(v.id, weekKeys)
                    : safeMarkVakitRange(v.id, weekKeys)
                }
              >
                <Text
                  style={[
                    { fontSize: 14 },
                    allDone ? { color: theme.error } : { color: theme.success },
                  ]}
                >
                  {allDone ? "✕" : "✓"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );

  // ── Aylık ───────────────────────────────────────────────────────────────────

  const monthDate = new Date(
    today.getFullYear(),
    today.getMonth() + monthOffset,
    1,
  );
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = (() => {
    const d = new Date(year, month, 1).getDay();
    return d === 0 ? 6 : d - 1;
  })();
  const monthDates = Array.from({ length: daysInMonth }, (_, i) =>
    dateKey(new Date(year, month, i + 1)),
  );

  const renderMonthly = () => {
    let mFull = 0;
    monthDates.forEach((k) => {
      if (getArr(k).length === 5) mFull++;
    });

    return (
      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.ui.level2,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 8,
            marginBottom: 8,
            gap: 8,
          }}
        >
          <TouchableOpacity
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: theme.ui.level3,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => setMonthOffset((o) => o - 1)}
          >
            <Text
              style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
            >
              ‹
            </Text>
          </TouchableOpacity>
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              fontWeight: "500",
              color: theme.text.level1,
              textAlign: "center",
            }}
          >
            {MONTHS[month]} {year}
          </Text>
          <TouchableOpacity
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: theme.ui.level3,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => setMonthOffset((o) => o + 1)}
          >
            <Text
              style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
            >
              ›
            </Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 12, color: theme.text.level4 }}>
            {mFull} tam gün
          </Text>
        </View>

        {monthOffset !== 0 && (
          <TouchableOpacity
            style={{
              alignSelf: "center",
              backgroundColor: `${theme.accent}15`,
              borderColor: `${theme.accent}33`,
              borderWidth: 1,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 4,
              marginBottom: 8,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
            onPress={() => setMonthOffset(0)}
          >
            <IconSymbol
              family="MaterialIcons"
              name="today"
              size={14}
              color={theme.accent}
            />
            <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
              Bu Aya Dön
            </Text>
          </TouchableOpacity>
        )}

        <BulkBar
          label="Ay:"
          onMarkAll={() => safeMarkRange(monthDates)}
          onClearAll={() => safeClearRange(monthDates)}
          disabledMarkAll={monthDates.every((k) => {
            const parts = k.split("-").map(Number);
            const d = new Date(parts[0], parts[1] - 1, parts[2]);
            return isFutureDate(d);
          })}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 10 }}
        >
          <View style={{ flexDirection: "row", gap: 6, paddingBottom: 2 }}>
            {VAKITS.map((v) => {
              const nonFutureMonthDates = monthDates.filter((k) => {
                const parts = k.split("-").map(Number);
                const d = new Date(parts[0], parts[1] - 1, parts[2]);
                return !isFutureDate(d);
              });
              const allDone = nonFutureMonthDates.length > 0 && nonFutureMonthDates.every((k) => getArr(k).includes(v.id));
              const allDisabled = nonFutureMonthDates.length === 0;

              return (
                <TouchableOpacity
                  key={v.id}
                  style={[
                    {
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: theme.ui.level3,
                      backgroundColor: `${theme.success}14`,
                    },
                    allDone && {
                      backgroundColor: `${theme.error}14`,
                      borderColor: `${theme.error}44`,
                    },
                    allDisabled && { opacity: 0.45 },
                  ]}
                  disabled={allDisabled}
                  onPress={() => {
                    if (allDisabled) return;
                    allDone
                      ? safeClearVakitRange(v.id, monthDates)
                      : safeMarkVakitRange(v.id, monthDates);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      { fontSize: 12, fontWeight: "500", color: theme.success },
                      allDone && { color: theme.error },
                    ]}
                  >
                    {allDone ? `${v.label} ✕` : `${v.label} ✓`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View
          style={{
            flexDirection: "row",
            backgroundColor: theme.ui.level2,
            paddingVertical: 4,
            borderRadius: 10,
          }}
        >
          {DAYS_SHORT.map((d) => (
            <Text
              key={d}
              style={{
                flex: 1,
                textAlign: "center",
                fontSize: 10,
                color: theme.text.level4,
                paddingVertical: 2,
              }}
            >
              {d}
            </Text>
          ))}
        </View>

        <View
          style={{
            maxHeight: 265,
            flexDirection: "row",
            flexWrap: "wrap",
            borderRadius: 10,
            padding: 4,
          }}
        >
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <View key={`e-${i}`} style={{ width: "14.28%", aspectRatio: 1 }} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const d = new Date(year, month, day);
            const key = dateKey(d);
            const arr = getArr(key);
            const isT = key === dateKey(today);
            const isFutureDay = isFutureDate(d);
            return (
              <TouchableOpacity
                key={day}
                style={[
                  {
                    width: "13.5%",
                    margin: "0.39%",
                    aspectRatio: 1,
                    alignItems: "center",
                    paddingVertical: 8,
                    gap: 2,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: theme.ui.level4,
                    backgroundColor: theme.ui.level2,
                  },
                  isT && { borderColor: theme.success },
                  isFutureDay && { opacity: 0.45 },
                ]}
                onPress={() => {
                  setDailyOffset(
                    Math.round((d.getTime() - today.getTime()) / 86400000),
                  );
                  setActiveTab("Günlük");
                  setIsModalVisible(false);
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: theme.text.level1,
                  }}
                >
                  {day}
                </Text>
                <View style={{ flexDirection: "row", gap: 1.5, marginTop: 2 }}>
                  {VAKITS.map((v) => (
                    <View
                      key={v.id}
                      style={[
                        { width: 4, height: 4, borderRadius: 2 },
                        arr.includes(v.id)
                          ? { backgroundColor: theme.success }
                          : { backgroundColor: theme.ui.level3 },
                      ]}
                    />
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  // ── Yıllık ──────────────────────────────────────────────────────────────────

  const currentYear = today.getFullYear() + yearOffset;

  const renderYearly = () => {
    let yTotal = 0;
    const monthStats = Array.from({ length: 12 }, (_, m) => {
      const days = new Date(currentYear, m + 1, 0).getDate();
      let mCount = 0,
        mFull = 0;
      for (let d = 1; d <= days; d++) {
        const arr = getArr(dateKey(new Date(currentYear, m, d)));
        mCount += arr.length;
        if (arr.length === 5) mFull++;
      }
      yTotal += mCount;
      return {
        days,
        count: mCount,
        full: mFull,
        pct: Math.round((mCount / (days * 5)) * 100),
      };
    });
    const yPct = Math.round((yTotal / (365 * 5)) * 100);

    const yearDates = Array.from({ length: 12 }, (_, m) => {
      const days = new Date(currentYear, m + 1, 0).getDate();
      return Array.from({ length: days }, (_, i) =>
        dateKey(new Date(currentYear, m, i + 1)),
      );
    }).flat();

    return (
      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.ui.level2,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 8,
            marginBottom: 8,
            gap: 8,
          }}
        >
          <TouchableOpacity
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: theme.ui.level3,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => setYearOffset((o) => o - 1)}
          >
            <Text
              style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
            >
              ‹
            </Text>
          </TouchableOpacity>
          <Text
            style={{
              flex: 1,
              fontSize: 14,
              fontWeight: "500",
              color: theme.text.level1,
              textAlign: "center",
            }}
          >
            {currentYear}
          </Text>
          <TouchableOpacity
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: theme.ui.level3,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => setYearOffset((o) => o + 1)}
          >
            <Text
              style={{ fontSize: 18, color: theme.text.level3, lineHeight: 22 }}
            >
              ›
            </Text>
          </TouchableOpacity>
          <View
            style={[
              {
                backgroundColor: theme.ui.level3,
                borderRadius: 20,
                paddingHorizontal: 10,
                paddingVertical: 3,
              },
              yPct === 100
                ? { backgroundColor: `${theme.success}30` }
                : yPct > 0
                  ? { backgroundColor: `${theme.warning}30` }
                  : { backgroundColor: theme.ui.level3 },
            ]}
          >
            <Text
              style={[
                { fontSize: 12, fontWeight: "500" },
                yPct === 100
                  ? { color: theme.success }
                  : yPct > 0
                    ? { color: theme.warning }
                    : { color: theme.text.level4 },
              ]}
            >
              %{yPct}
            </Text>
          </View>
        </View>

        {yearOffset !== 0 && (
          <TouchableOpacity
            style={{
              alignSelf: "center",
              backgroundColor: `${theme.accent}15`,
              borderColor: `${theme.accent}33`,
              borderWidth: 1,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 4,
              marginBottom: 8,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
            onPress={() => setYearOffset(0)}
          >
            <IconSymbol
              family="MaterialIcons"
              name="today"
              size={14}
              color={theme.accent}
            />
            <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
              Bu Yıla Dön
            </Text>
          </TouchableOpacity>
        )}

        <BulkBar
          label="Yıl:"
          onMarkAll={() => safeMarkRange(yearDates)}
          onClearAll={() => safeClearRange(yearDates)}
          disabledMarkAll={yearDates.every((k) => {
            const parts = k.split("-").map(Number);
            const d = new Date(parts[0], parts[1] - 1, parts[2]);
            return isFutureDate(d);
          })}
        />

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {monthStats.map((stat, m) => (
            <TouchableOpacity
              key={m}
              style={{
                width: "30.5%",
                backgroundColor: theme.ui.level2,
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: theme.ui.level3,
              }}
              onPress={() => {
                setMonthOffset(
                  (currentYear - today.getFullYear()) * 12 +
                    m -
                    today.getMonth(),
                );
                setActiveTab("Aylık");
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "500",
                  color: theme.text.level1,
                  marginBottom: 6,
                }}
              >
                {MONTHS_SHORT[m]}
              </Text>
              <View
                style={{
                  height: 6,
                  backgroundColor: theme.ui.level3,
                  borderRadius: 3,
                  overflow: "hidden",
                  marginBottom: 4,
                }}
              >
                <View
                  style={{
                    height: "100%",
                    backgroundColor: theme.success,
                    borderRadius: 3,
                    width: `${stat.pct}%` as any,
                  }}
                />
              </View>
              <Text style={{ fontSize: 11, color: theme.text.level4 }}>
                {stat.full}/{stat.days}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={{ paddingHorizontal: 14, paddingTop: 4 }}>
      {/* Simple Daily Header with day switcher, progress badge and details modal button */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: theme.ui.level2,
          borderRadius: 14,
          paddingHorizontal: 10,
          paddingVertical: 8,
          marginBottom: 8,
          gap: 8,
          borderWidth: 1,
          borderColor: theme.ui.level3,
        }}
      >
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setDailyOffset((o) => o - 1)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="keyboard-arrow-left"
            size={20}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: "700",
            color: theme.text.level1,
            textAlign: "center",
          }}
        >
          {isToday
            ? "Bugün"
            : `${dailyDate.getDate()} ${MONTHS[dailyDate.getMonth()]} ${dailyDate.getFullYear()}`}
        </Text>
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.ui.level3,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => setDailyOffset((o) => o + 1)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="keyboard-arrow-right"
            size={20}
            color={theme.text.level3}
          />
        </TouchableOpacity>

        {/* Completion badge */}
        <StatusBadge count={dailyArr.length} />

        {/* Details & Advanced Options Modal Trigger */}
        <TouchableOpacity
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: theme.accent + "22",
            alignItems: "center",
            justifyContent: "center",
            marginLeft: 4,
          }}
          onPress={() => setIsModalVisible(true)}
        >
          <IconSymbol
            family="Ionicons"
            name="options-outline"
            size={18}
            color={theme.accent}
          />
        </TouchableOpacity>
      </View>

      {!isToday && (
        <TouchableOpacity
          style={{
            alignSelf: "center",
            backgroundColor: `${theme.accent}15`,
            borderColor: `${theme.accent}33`,
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 4,
            marginBottom: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
          }}
          onPress={() => setDailyOffset(0)}
        >
          <IconSymbol
            family="MaterialIcons"
            name="today"
            size={14}
            color={theme.accent}
          />
          <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
            Bugüne Dön
          </Text>
        </TouchableOpacity>
      )}

      {/* Main Prayer Checklist (Very Simple & Clean) */}
      <View style={{ flexDirection: "row", gap: 5, marginBottom: 10 }}>
        {(dailyDate.getDay() === 5
          ? VAKITS.map((v) => (v.id === 1 ? { ...v, label: "Cuma" } : v))
          : VAKITS
        ).map((v, index) => (
          <VakitButton
            key={v.id}
            vakit={v}
            index={index}
            done={dailyArr.includes(v.id)}
            isNext={v.id === nextVakitId}
            disabled={isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)}
            onToggle={() => {
              if (isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)) return;
              toggleWorship(dailyKey, v.id);
            }}
          />
        ))}
      </View>

      {/* Advanced Details Modal */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalVisible(false)}
        statusBarTranslucent
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "#00000080",
            justifyContent: "flex-end",
          }}
          onPress={() => setIsModalVisible(false)}
        >
          <Pressable
            style={{
              backgroundColor: theme.ui.level2,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 16,
              paddingBottom: 40,
              maxHeight: "85%",
            }}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.ui.level4,
                alignSelf: "center",
                marginTop: 12,
                marginBottom: 16,
              }}
            />

            {/* Modal Header */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "800",
                  color: theme.text.level1,
                }}
              >
                Gelişmiş Namaz Takip Merkezi
              </Text>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                style={{
                  padding: 4,
                  borderRadius: 12,
                  backgroundColor: theme.ui.level3,
                }}
              >
                <IconSymbol
                  family="Ionicons"
                  name="close"
                  size={20}
                  color={theme.text.level2}
                />
              </TouchableOpacity>
            </View>

            {/* Segmented tabs selector bar inside modal */}
            <View
              style={{
                flexDirection: "row",
                backgroundColor: theme.ui.level3,
                borderRadius: 12,
                padding: 4,
                gap: 4,
                marginBottom: 16,
              }}
            >
              {TABS.map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    {
                      flex: 1,
                      paddingVertical: 7,
                      borderRadius: 10,
                      alignItems: "center",
                    },
                    activeTab === tab && { backgroundColor: theme.ui.level2 },
                  ]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text
                    style={[
                      {
                        fontSize: 12,
                        fontWeight: "600",
                        color: theme.text.level4,
                      },
                      activeTab === tab && { color: theme.text.level1 },
                    ]}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Scrollable advanced contents */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              nestedScrollEnabled
            >
              {activeTab === "Günlük" && (
                <View style={{ paddingBottom: 20 }}>
                  {/* Modal Day Switcher Header */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: theme.ui.level3,
                      borderRadius: 14,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      marginBottom: 12,
                      gap: 8,
                    }}
                  >
                    <TouchableOpacity
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: theme.ui.level2,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      onPress={() => setDailyOffset((o) => o - 1)}
                    >
                      <IconSymbol
                        family="MaterialIcons"
                        name="keyboard-arrow-left"
                        size={20}
                        color={theme.text.level3}
                      />
                    </TouchableOpacity>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14,
                        fontWeight: "600",
                        color: theme.text.level1,
                        textAlign: "center",
                      }}
                    >
                      {isToday
                        ? "Bugün"
                        : `${dailyDate.getDate()} ${MONTHS[dailyDate.getMonth()]} ${dailyDate.getFullYear()}`}
                    </Text>
                    <TouchableOpacity
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: theme.ui.level2,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      onPress={() => setDailyOffset((o) => o + 1)}
                    >
                      <IconSymbol
                        family="MaterialIcons"
                        name="keyboard-arrow-right"
                        size={20}
                        color={theme.text.level3}
                      />
                    </TouchableOpacity>
                    <StatusBadge count={dailyArr.length} />
                  </View>

                  {!isToday && (
                    <TouchableOpacity
                      style={{
                        alignSelf: "center",
                        backgroundColor: `${theme.accent}15`,
                        borderColor: `${theme.accent}33`,
                        borderWidth: 1,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        marginBottom: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      }}
                      onPress={() => setDailyOffset(0)}
                    >
                      <IconSymbol
                        family="MaterialIcons"
                        name="today"
                        size={14}
                        color={theme.accent}
                      />
                      <Text style={{ fontSize: 11, fontWeight: "600", color: theme.accent }}>
                        Bugüne Dön
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text style={{ fontSize: 13, color: theme.text.level3, marginBottom: 12 }}>
                    Günlük namaz vakitlerinizi buradan da işaretleyebilir veya toplu işlemler yapabilirsiniz:
                  </Text>

                  {/* Daily Prayer Checklist Buttons inside Modal */}
                  <View style={{ flexDirection: "row", gap: 5, marginBottom: 16 }}>
                    {(dailyDate.getDay() === 5
                      ? VAKITS.map((v) => (v.id === 1 ? { ...v, label: "Cuma" } : v))
                      : VAKITS
                    ).map((v, index) => (
                      <VakitButton
                        key={v.id}
                        vakit={v}
                        index={index}
                        done={dailyArr.includes(v.id)}
                        isNext={v.id === nextVakitId}
                        disabled={isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)}
                        onToggle={() => {
                          if (isVakitDisabled(v.id, dailyOffset, worshipState.prayerTimes)) return;
                          toggleWorship(dailyKey, v.id);
                        }}
                      />
                    ))}
                  </View>

                  <BulkBar
                    label="Gün:"
                    onMarkAll={() => safeMarkRange([dailyKey])}
                    onClearAll={() => safeClearRange([dailyKey])}
                    disabledMarkAll={isFuture || [0, 1, 2, 3, 4].every(id => isVakitDisabled(id, dailyOffset, worshipState.prayerTimes))}
                  />
                </View>
              )}
              {activeTab === "Haftalık" && renderWeekly()}
              {activeTab === "Aylık" && renderMonthly()}
              {activeTab === "Yıllık" && renderYearly()}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default CalendarTrackerScreen;
