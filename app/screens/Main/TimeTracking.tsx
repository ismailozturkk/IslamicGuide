import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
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
  onToggle,
}: {
  vakit: (typeof VAKITS)[0];
  done: boolean;
  index: number;
  onToggle: () => void;
}) => {
  const theme = useTheme();
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleValue, {
      toValue: 0.9,
      duration: 100,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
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
          ]}
        />
      </View>
      <Text
        allowFontScaling={false}
        style={[
          { fontSize: 11, color: theme.text.level4 },
          done && { color: theme.success },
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
}: {
  label: string;
  onMarkAll: () => void;
  onClearAll: () => void;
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
        style={{
          flex: 1,
          paddingVertical: 7,
          paddingHorizontal: 6,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: theme.ui.level3,
          backgroundColor: theme.ui.level2,
          alignItems: "center",
        }}
        onPress={onMarkAll}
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
  const {
    worshipState,
    toggleWorship,
    markRangeWorship,
    clearRangeWorship,
    markVakitRange,
    clearVakitRange,
  } = useWorship();

  const history = worshipState.worshipHistory || {};

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [activeTab, setActiveTab] = useState<Tab>("Günlük");
  const [dailyOffset, setDailyOffset] = useState(0);
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [yearOffset, setYearOffset] = useState(0);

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

      <BulkBar
        label="Gün:"
        onMarkAll={() => markRangeWorship([dailyKey])}
        onClearAll={() => clearRangeWorship([dailyKey])}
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
            onToggle={() => toggleWorship(dailyKey, v.id)}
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

      <BulkBar
        label="Hafta:"
        onMarkAll={() => markRangeWorship(weekKeys)}
        onClearAll={() => clearRangeWorship(weekKeys)}
      />

      <View style={{ flexDirection: "row", gap: 4, marginBottom: 10 }}>
        {weekDays.map((d, i) => {
          const key = dateKey(d);
          const arr = getArr(key);
          const pct = arr.length / 5;
          const isT = key === dateKey(today);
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
              ]}
              onPress={() => {
                setDailyOffset(
                  Math.round((d.getTime() - today.getTime()) / 86400000),
                );
                setActiveTab("Günlük");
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
        const allDone = weekDays.every((d) =>
          getArr(dateKey(d)).includes(v.id),
        );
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
                    ]}
                    onPress={() => toggleWorship(key, v.id)}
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
                ]}
                onPress={() =>
                  allDone
                    ? clearVakitRange(v.id, weekKeys)
                    : markVakitRange(v.id, weekKeys)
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

        <BulkBar
          label="Ay:"
          onMarkAll={() => markRangeWorship(monthDates)}
          onClearAll={() => clearRangeWorship(monthDates)}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 10 }}
        >
          <View style={{ flexDirection: "row", gap: 6, paddingBottom: 2 }}>
            {VAKITS.map((v) => {
              const allDone = monthDates.every((k) => getArr(k).includes(v.id));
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
                  ]}
                  onPress={() =>
                    allDone
                      ? clearVakitRange(v.id, monthDates)
                      : markVakitRange(v.id, monthDates)
                  }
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
                ]}
                onPress={() => {
                  setDailyOffset(
                    Math.round((d.getTime() - today.getTime()) / 86400000),
                  );
                  setActiveTab("Günlük");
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

        <BulkBar
          label="Yıl:"
          onMarkAll={() => markRangeWorship(yearDates)}
          onClearAll={() => clearRangeWorship(yearDates)}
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
    <ScrollView
      style={{
        flex: 1, //backgroundColor: theme.ui.level1
      }}
    >
      <View
        style={{
          flexDirection: "row",
          backgroundColor: theme.ui.level2,
          marginHorizontal: 14,
          marginTop: 10,
          marginBottom: 10,
          borderRadius: 14,
          padding: 4,
          gap: 4,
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
              activeTab === tab && { backgroundColor: theme.ui.level3 },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                { fontSize: 13, fontWeight: "500", color: theme.text.level4 },
                activeTab === tab && { color: theme.text.level1 },
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ paddingHorizontal: 14, paddingTop: 4 }}>
        {activeTab === "Günlük" && renderDaily()}
        {activeTab === "Haftalık" && renderWeekly()}
        {activeTab === "Aylık" && renderMonthly()}
        {activeTab === "Yıllık" && renderYearly()}
      </View>
    </ScrollView>
  );
};

export default CalendarTrackerScreen;
