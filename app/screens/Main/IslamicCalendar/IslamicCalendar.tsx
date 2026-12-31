import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getIslamicEvents,
  getUpcomingEvents,
  IslamicEvent,
  IslamicEventType,
} from "@/data/islamic-events";
import AddReminderModal from "@/components/AddReminderModal";
import { useReminders } from "@/context/RemindersContext";
import { createPhoneCalendarEvents } from "@/services/calendarIntegration";

const { width } = Dimensions.get("window");

// ─── Hicri tarih yardımcı ──────────────────────────────────────────────────
const toHijriDateString = (date: Date): string => {
  try {
    const formatter = new Intl.DateTimeFormat("tr-TR-u-ca-islamic", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return formatter.format(date).replace(/Hicri\s*/i, "");
  } catch {
    return "";
  }
};

const MONTH_OPTIONS = [1, 2, 3, 6, 12] as const;
type MonthOption = (typeof MONTH_OPTIONS)[number];
type BulkCategory =
  | "bayram"
  | "kandil"
  | "ramazan"
  | "cuma"
  | "diger"
  | "hatirlatici";

const BULK_CATEGORIES: {
  key: BulkCategory;
  label: string;
  types: IslamicEventType[];
}[] = [
  {
    key: "bayram",
    label: "Bayramlar",
    types: ["ramazan_bayrami", "kurban_bayrami"],
  },
  {
    key: "kandil",
    label: "Kandiller",
    types: ["regaip", "mirac", "berat", "kadir", "mevlid"],
  },
  {
    key: "ramazan",
    label: "Ramazan",
    types: ["ramazan"],
  },
  {
    key: "cuma",
    label: "Cuma Namazı",
    types: ["cuma"],
  },
  {
    key: "diger",
    label: "Diğer Özel Günler",
    types: ["hicri_yilbasi", "asure", "uc_aylar"],
  },
  {
    key: "hatirlatici",
    label: "Hatırlatıcılar",
    types: [],
  },
];

const EVENT_TYPE_LABELS: Record<IslamicEventType, string> = {
  regaip: "Regaip",
  mirac: "Miraç",
  berat: "Berat",
  ramazan: "Ramazan",
  kadir: "Kadir",
  ramazan_bayrami: "Ramazan Bayramı",
  kurban_bayrami: "Kurban Bayramı",
  hicri_yilbasi: "Hicri Yılbaşı",
  asure: "Aşure",
  mevlid: "Mevlid",
  uc_aylar: "Üç Aylar",
  cuma: "Cuma",
};

const getLocalDateString = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatCompactDate = (date: Date): string =>
  date
    .toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .replace(/\./g, "");

const getBulkDateRange = (months: MonthOption) => {
  const start = new Date();
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);

  return {
    startStr: getLocalDateString(start),
    endStr: getLocalDateString(end),
    label: `${formatCompactDate(start)} - ${formatCompactDate(end)}`,
  };
};

// ─── CountdownBadge ────────────────────────────────────────────────────────
const CountdownBadge: React.FC<{ days: number; color: string }> = ({
  days,
  color,
}) => (
  <View style={[styles.badge, { backgroundColor: color }]}>
    <Text allowFontScaling={false} style={styles.badgeVal}>
      {days}
    </Text>
    <Text allowFontScaling={false} style={styles.badgeLbl}>
      gün
    </Text>
  </View>
);

// ─── Ana ekran ─────────────────────────────────────────────────────────────
const IslamicCalendar = () => {
  const theme = useTheme();

  // Bugünün string'i — timezone kaymasını önlemek için T12:00:00 kullan
  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [hijriDate, setHijriDate] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<IslamicEvent | null>(null);
  const [monthsAhead, setMonthsAhead] = useState<MonthOption>(3);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [bulkAddVisible, setBulkAddVisible] = useState(false);
  const [bulkMonths, setBulkMonths] = useState<MonthOption>(3);
  const [bulkCategories, setBulkCategories] = useState<BulkCategory[]>([
    "bayram",
    "kandil",
  ]);
  const [bulkAdding, setBulkAdding] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0);
  const [addReminderVisible, setAddReminderVisible] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const { reminders, removeReminder, getRemindersForDate, getMarkedDates } =
    useReminders();
  const allEvents = useMemo(() => getIslamicEvents(), []);

  // Hicri tarih + event güncelle
  useEffect(() => {
    const d = new Date(selectedDate + "T12:00:00");
    setHijriDate(toHijriDateString(d));
    const event = allEvents.find((e) => e.date === selectedDate);
    setSelectedEvent(event ?? null);
  }, [selectedDate, allEvents]);

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(monthsAhead),
    [monthsAhead],
  );

  const nearestSelectedDateEvent = useMemo(
    () =>
      allEvents
        .filter((event) => event.date > selectedDate && event.type !== "cuma")
        .sort((a, b) => a.date.localeCompare(b.date))[0],
    [allEvents, selectedDate],
  );

  const bulkDateRange = useMemo(
    () => getBulkDateRange(bulkMonths),
    [bulkMonths],
  );

  // markedDates — IslamicEvents + Reminders birleşimi
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    // İslami olaylar
    allEvents.forEach((ev) => {
      // Kandil/bayram cumaya denk gelince ikisinin de noktası görünsün.
      const dots = marks[ev.date]?.dots ?? [];
      marks[ev.date] = { dots: [...dots, { key: ev.id, color: ev.color }] };
    });
    // Hatırlatıcılar
    const reminderMarks = getMarkedDates();
    Object.entries(reminderMarks).forEach(([date, val]) => {
      if (marks[date]) {
        marks[date] = { ...marks[date], dots: [...(marks[date].dots || []), ...val.dots] };
      } else {
        marks[date] = val;
      }
    });
    // Seçili gün
    marks[selectedDate] = {
      ...(marks[selectedDate] ?? {}),
      selected: true,
      selectedColor: theme.accent,
      selectedTextColor: "#ffffff",
    };
    return marks;
  }, [selectedDate, theme.accent, allEvents, getMarkedDates]);

  const bulkCandidateEvents = useMemo(() => {
    const selectedTypes = new Set(
      BULK_CATEGORIES.filter((cat) => bulkCategories.includes(cat.key)).flatMap(
        (cat) => cat.types,
      ),
    );

    return allEvents
      .filter(
        (event) =>
          event.date >= bulkDateRange.startStr &&
          event.date <= bulkDateRange.endStr &&
          selectedTypes.has(event.type),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [allEvents, bulkCategories, bulkDateRange]);

  const bulkCandidateReminders = useMemo(() => {
    if (!bulkCategories.includes("hatirlatici")) return [];

    return reminders
      .filter(
        (reminder) =>
          reminder.date >= bulkDateRange.startStr &&
          reminder.date <= bulkDateRange.endStr,
      )
      .sort((a, b) =>
        `${a.date}-${a.time ?? ""}`.localeCompare(`${b.date}-${b.time ?? ""}`),
      );
  }, [bulkCategories, bulkDateRange, reminders]);

  const bulkCandidateCount =
    bulkCandidateEvents.length + bulkCandidateReminders.length;

  const toggleBulkCategory = (key: BulkCategory) => {
    setBulkCategories((prev) =>
      prev.includes(key)
        ? prev.filter((item) => item !== key)
        : [...prev, key],
    );
  };

  const handleBulkAddToPhoneCalendar = async () => {
    if (bulkCandidateCount === 0) {
      Alert.alert(
        "Etkinlik yok",
        "Seçilen süre ve kategorilerde eklenecek etkinlik veya hatırlatıcı bulunamadı.",
      );
      return;
    }

    setBulkAdding(true);
    const result = await createPhoneCalendarEvents(
      [
        ...bulkCandidateEvents.map((event) => ({
          id: event.id,
          title: event.type === "cuma" ? "Cuma Namazı" : event.name,
          date: event.date,
          time: event.type === "cuma" ? "12:30" : "09:00",
          durationMinutes: event.type === "cuma" ? 60 : 30,
          allDay: false,
          color: event.color,
          notes: event.description,
        })),
        ...bulkCandidateReminders.map((reminder) => ({
          id: `reminder-${reminder.id}`,
          title: reminder.title,
          date: reminder.date,
          time: reminder.time ?? "09:00",
          durationMinutes: 60,
          allDay: false,
          color: reminder.color,
          notes: "Islamic Guide hatırlatıcısı",
        })),
      ],
    );
    setBulkAdding(false);

    if (!result.success) {
      Alert.alert("Takvime Eklenemedi", result.error ?? "İşlem tamamlanamadı.");
      return;
    }

    Alert.alert(
      "Takvime Eklendi",
      `${result.eventIds.length} etkinlik eklendi.${result.skipped ? ` ${result.skipped} etkinlik zaten vardı.` : ""}`,
    );
    setBulkAddVisible(false);
  };

  const getDaysLeft = (dateStr: string): number => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    const d = new Date(dateStr + "T12:00:00");
    d.setHours(0, 0, 0, 0);
    return Math.ceil((d.getTime() - t.getTime()) / 86_400_000);
  };

  const flash = () =>
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0.65,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 190,
        useNativeDriver: true,
      }),
    ]).start();

  const handleDayPress = (day: { dateString: string }) => {
    flash();
    setSelectedDate(day.dateString);
  };

  const handleGoToday = () => {
    flash();
    setSelectedDate(todayStr);
    setCalendarKey((prev) => prev + 1); // Takvimi görsel olarak sıfırlamak için
  };

  // Takvim teması
  const calendarTheme = useMemo(
    () => ({
      backgroundColor: theme.ui.level2,
      calendarBackground: theme.ui.level2,
      textSectionTitleColor: theme.text.level3,
      selectedDayBackgroundColor: theme.accent,
      selectedDayTextColor: "#ffffff",
      todayTextColor: theme.warning,
      todayBackgroundColor: theme.warning + "20",
      dayTextColor: theme.text.level1,
      textDisabledColor: theme.text.level5,
      dotColor: theme.accent,
      selectedDotColor: "#ffffff",
      arrowColor: theme.accent,
      monthTextColor: theme.text.level1,
      indicatorColor: theme.accent,
      textDayFontWeight: "500" as const,
      textMonthFontWeight: "700" as const,
      textDayHeaderFontWeight: "600" as const,
      textDayFontSize: 15,
      textMonthFontSize: 17,
      textDayHeaderFontSize: 12,
    }),
    [theme],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.iconBtn}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: theme.text.level1 }]}
          >
            İslami Takvim
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.headerSub, { color: theme.text.level5 }]}
          >
            Hicri Tarih · Dini Günler
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleGoToday}
          style={[styles.todayPill, { backgroundColor: theme.accent + "22" }]}
        >
          <IconSymbol
            family="Ionicons"
            name="calendar-clear-outline"
            size={15}
            color={theme.accent}
          />
          <Text
            allowFontScaling={false}
            style={[styles.todayPillText, { color: theme.accent }]}
          >
            Bugün
          </Text>
        </TouchableOpacity>
        {/* Hatırlatıcı ekle */}
        <TouchableOpacity
          onPress={() => setAddReminderVisible(true)}
          style={[styles.todayPill, { backgroundColor: theme.success + "22", marginLeft: 6 }]}
        >
          <IconSymbol family="Ionicons" name="add" size={16} color={theme.success} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setBulkAddVisible(true)}
          style={[styles.todayPill, { backgroundColor: theme.warning + "22", marginLeft: 6 }]}
        >
          <IconSymbol family="Ionicons" name="phone-portrait-outline" size={15} color={theme.warning} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* ── Tarih Kartı ──────────────────────────────────────────────────── */}
        <Animated.View
          style={{ opacity: fadeAnim, paddingHorizontal: 16, marginBottom: 12 }}
        >
          <View
            style={[
              styles.dateCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <View style={styles.dateCardLeft}>
              <View
                style={[styles.accentBar, { backgroundColor: theme.accent }]}
              />
              <View style={{ flex: 1 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.dayName, { color: theme.text.level4 }]}
                >
                  {new Date(selectedDate + "T12:00:00").toLocaleDateString(
                    "tr-TR",
                    { weekday: "long" },
                  )}
                </Text>
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[styles.dayNum, { color: theme.text.level1 }]}
                >
                  {new Date(selectedDate + "T12:00:00").toLocaleDateString(
                    "tr-TR",
                    { day: "numeric", month: "long", year: "numeric" },
                  )}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.hijriPill,
                { backgroundColor: theme.success + "18" },
              ]}
            >
              <IconSymbol
                family="Feather"
                name="moon"
                size={13}
                color={theme.success}
              />
              <Text
                allowFontScaling={false}
                numberOfLines={2}
                style={[styles.hijriText, { color: theme.success }]}
              >
                {hijriDate}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* ── Takvim ───────────────────────────────────────────────────────── */}
        {/*
          ExpandableCalendar + CalendarProvider kombinasyonu pan gesture ve
          ScrollView ile çakışıyor. Sade <Calendar> bileşeni çok daha stabil,
          enableSwipeMonths ile yatay kaydırma çalışıyor ve takılma yok.
        */}
        <View
          style={[
            styles.calendarWrap,
            { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
          ]}
        >
          <Calendar
            key={calendarKey}
            theme={calendarTheme}
            markedDates={markedDates}
            markingType="multi-dot"
            onDayPress={handleDayPress}
            current={selectedDate}
            firstDay={1}
            enableSwipeMonths={true}
            hideExtraDays={false}
            style={styles.calendarInner}
          />
        </View>

        {/* ── Günün Anlamı ─────────────────────────────────────────────────── */}
        <Section
          title={selectedEvent ? "Günün Anlamı" : "Yaklaşan"}
          theme={theme}
          style={{ marginTop: 12 }}
        >
          {selectedEvent ? (
            <View
              style={[
                styles.eventCard,
                {
                  backgroundColor: theme.ui.level2,
                  borderLeftColor: selectedEvent.color,
                },
              ]}
            >
              <View
                style={[
                  styles.eventIcon,
                  { backgroundColor: selectedEvent.color + "20" },
                ]}
              >
                <IconSymbol
                  family="FontAwesome5"
                  name="star-and-crescent"
                  size={20}
                  color={selectedEvent.color}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.eventName, { color: theme.text.level1 }]}
                >
                  {selectedEvent.name}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.eventDesc, { color: theme.text.level4 }]}
                >
                  {selectedEvent.description}
                </Text>
              </View>
            </View>
          ) : nearestSelectedDateEvent ? (
            <View
              style={[
                styles.eventCard,
                {
                  backgroundColor: theme.ui.level2,
                  borderLeftColor: nearestSelectedDateEvent.color,
                },
              ]}
            >
              <View
                style={[
                  styles.eventIcon,
                  { backgroundColor: nearestSelectedDateEvent.color + "20" },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="time-outline"
                  size={20}
                  color={nearestSelectedDateEvent.color}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.eventName, { color: theme.text.level1 }]}
                >
                  {nearestSelectedDateEvent.name}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.upcomingDate, { color: theme.text.level4 }]}
                >
                  {new Date(nearestSelectedDateEvent.date + "T12:00:00").toLocaleDateString(
                    "tr-TR",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    },
                  )}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.eventDesc, { color: theme.text.level4 }]}
                >
                  {nearestSelectedDateEvent.description}
                </Text>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="calendar-outline"
                size={28}
                color={theme.text.level5}
              />
              <Text
                allowFontScaling={false}
                style={[styles.emptyText, { color: theme.text.level5 }]}
              >
                Yaklaşan özel dini etkinlik bulunamadı.
              </Text>
            </View>
          )}
        </Section>

        {/* ── Seçili Günün Hatırlatıcıları ─────────────────────────────────── */}
        {getRemindersForDate(selectedDate).length > 0 && (
          <Section title="Hatırlatıcılar" theme={theme} style={{ marginTop: 4 }}
            right={
              <TouchableOpacity
                onPress={() => setAddReminderVisible(true)}
                style={[styles.monthPill, { backgroundColor: theme.success + "18", borderColor: theme.success + "40" }]}
              >
                <IconSymbol family="Ionicons" name="add" size={14} color={theme.success} />
                <Text allowFontScaling={false} style={[styles.monthPillText, { color: theme.success }]}>Ekle</Text>
              </TouchableOpacity>
            }
          >
            {getRemindersForDate(selectedDate).map((r) => (
              <View
                key={r.id}
                style={[styles.reminderRow, { backgroundColor: theme.ui.level2, borderLeftColor: r.color }]}
              >
                <View style={[styles.reminderDot, { backgroundColor: r.color }]} />
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={[styles.reminderTitle, { color: theme.text.level1 }]}>
                    {r.title}
                  </Text>
                  {r.time && (
                    <Text allowFontScaling={false} style={[styles.reminderTime, { color: theme.text.level4 }]}>
                      🕐 {r.time}
                    </Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => removeReminder(r.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <IconSymbol family="Ionicons" name="trash-outline" size={16} color={theme.text.level5} />
                </TouchableOpacity>
              </View>
            ))}
          </Section>
        )}

        {/* Seçili günde hatırlatıcı yoksa + butonu göster */}
        {getRemindersForDate(selectedDate).length === 0 && (
          <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
            <TouchableOpacity
              onPress={() => setAddReminderVisible(true)}
              style={[styles.addReminderBtn, { borderColor: theme.ui.level3 }]}
            >
              <IconSymbol family="Ionicons" name="add-circle-outline" size={20} color={theme.text.level5} />
              <Text allowFontScaling={false} style={[styles.addReminderText, { color: theme.text.level5 }]}>
                Bu güne hatırlatıcı ekle
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Yaklaşan Etkinlikler ─────────────────────────────────────────── */}
        <Section
          title="Yaklaşan Önemli Günler"
          theme={theme}
          style={{ marginTop: 4 }}
          right={
            <View style={styles.sectionActions}>
              <TouchableOpacity
                onPress={() => setBulkAddVisible(true)}
                style={[
                  styles.monthPill,
                  {
                    backgroundColor: theme.warning + "18",
                    borderColor: theme.warning + "40",
                  },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="phone-portrait-outline"
                  size={12}
                  color={theme.warning}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.monthPillText, { color: theme.warning }]}
                >
                  Aktar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMonthPickerVisible(true)}
                style={[
                  styles.monthPill,
                  {
                    backgroundColor: theme.accent + "18",
                    borderColor: theme.accent + "40",
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.monthPillText, { color: theme.accent }]}
                >
                  {monthsAhead} ay
                </Text>
                <IconSymbol
                  family="Ionicons"
                  name="chevron-down"
                  size={12}
                  color={theme.accent}
                />
              </TouchableOpacity>
            </View>
          }
        >
          {upcomingEvents.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.emptyText, { color: theme.text.level5 }]}
              >
                Seçilen sürede etkinlik bulunamadı.
              </Text>
            </View>
          ) : (
            upcomingEvents.map((event, index) => (
              <UpcomingEventRow
                key={event.id}
                event={event}
                daysLeft={getDaysLeft(event.date)}
                theme={theme}
                isFirst={index === 0}
              />
            ))
          )}
        </Section>
      </ScrollView>

      {/* ── Hatırlatıcı Ekle Modal ──────────────────────────────────────── */}
      <AddReminderModal
        visible={addReminderVisible}
        initialDate={selectedDate}
        onClose={() => setAddReminderVisible(false)}
        onSaved={() => setAddReminderVisible(false)}
        theme={theme}
      />

      {/* ── Ay Seçici Modal ──────────────────────────────────────────────── */}
      <MonthPickerModal
        visible={monthPickerVisible}
        selected={monthsAhead}
        theme={theme}
        onSelect={(val) => {
          setMonthsAhead(val);
          setMonthPickerVisible(false);
        }}
        onClose={() => setMonthPickerVisible(false)}
      />

      <BulkCalendarAddModal
        visible={bulkAddVisible}
        selectedMonths={bulkMonths}
        selectedCategories={bulkCategories}
        eventCount={bulkCandidateCount}
        dateRangeLabel={bulkDateRange.label}
        loading={bulkAdding}
        theme={theme}
        onToggleCategory={toggleBulkCategory}
        onSelectMonths={setBulkMonths}
        onConfirm={handleBulkAddToPhoneCalendar}
        onClose={() => setBulkAddVisible(false)}
      />
    </SafeAreaView>
  );
};

// ─── Section ───────────────────────────────────────────────────────────────
interface SectionProps {
  title: string;
  theme: any;
  children: React.ReactNode;
  style?: any;
  right?: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({
  title,
  theme,
  children,
  style,
  right,
}) => (
  <View style={[styles.section, style]}>
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionDot, { backgroundColor: theme.accent }]} />
      <Text
        allowFontScaling={false}
        style={[styles.sectionTitle, { color: theme.text.level1 }]}
      >
        {title}
      </Text>
      {right && <View style={styles.sectionRight}>{right}</View>}
    </View>
    {children}
  </View>
);

// ─── UpcomingEventRow ──────────────────────────────────────────────────────
interface UpcomingEventRowProps {
  event: IslamicEvent;
  daysLeft: number;
  theme: any;
  isFirst: boolean;
}

const UpcomingEventRow: React.FC<UpcomingEventRowProps> = ({
  event,
  daysLeft,
  theme,
  isFirst,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPressIn={() =>
          Animated.spring(scale, {
            toValue: 0.97,
            useNativeDriver: true,
            speed: 30,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 30,
          }).start()
        }
        style={[
          styles.upcomingRow,
          { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
          isFirst && { borderLeftColor: event.color, borderLeftWidth: 3 },
        ]}
      >
        <View
          style={[styles.upcomingIcon, { backgroundColor: event.color + "20" }]}
        >
          <IconSymbol
            family="Ionicons"
            name="time-outline"
            size={20}
            color={event.color}
          />
        </View>
        <View style={styles.upcomingContent}>
          <Text
            allowFontScaling={false}
            style={[styles.upcomingName, { color: theme.text.level1 }]}
          >
            {event.name}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.upcomingDate, { color: theme.text.level4 }]}
          >
            {new Date(event.date + "T12:00:00").toLocaleDateString("tr-TR", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </Text>
        </View>
        <CountdownBadge days={daysLeft} color={event.color} />
      </Pressable>
    </Animated.View>
  );
};

// ─── MonthPickerModal ──────────────────────────────────────────────────────
interface MonthPickerModalProps {
  visible: boolean;
  selected: MonthOption;
  theme: any;
  onSelect: (val: MonthOption) => void;
  onClose: () => void;
}

const MonthPickerModal: React.FC<MonthPickerModalProps> = ({
  visible,
  selected,
  theme,
  onSelect,
  onClose,
}) => {
  const labels: Record<MonthOption, string> = {
    1: "1 ay (yakın)",
    2: "2 ay",
    3: "3 ay",
    6: "6 ay (yarıyıl)",
    12: "12 ay (tüm yıl)",
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.pickerSheet, { backgroundColor: theme.ui.level2 }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View
            style={[
              styles.sheetHandle,
              { backgroundColor: theme.text.level5 + "60" },
            ]}
          />
          <Text
            allowFontScaling={false}
            style={[styles.pickerTitle, { color: theme.text.level1 }]}
          >
            Kaç aya kadar gösterilsin?
          </Text>
          {MONTH_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt}
              onPress={() => onSelect(opt)}
              style={[
                styles.pickerOption,
                {
                  backgroundColor:
                    selected === opt ? theme.accent + "20" : "transparent",
                  borderColor:
                    selected === opt ? theme.accent : theme.ui.level3,
                },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[
                  styles.pickerOptionText,
                  {
                    color: selected === opt ? theme.accent : theme.text.level2,
                  },
                ]}
              >
                {labels[opt]}
              </Text>
              {selected === opt && (
                <IconSymbol
                  family="Ionicons"
                  name="checkmark"
                  size={18}
                  color={theme.accent}
                />
              )}
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ─── BulkCalendarAddModal ──────────────────────────────────────────────────
interface BulkCalendarAddModalProps {
  visible: boolean;
  selectedMonths: MonthOption;
  selectedCategories: BulkCategory[];
  eventCount: number;
  dateRangeLabel: string;
  loading: boolean;
  theme: any;
  onToggleCategory: (key: BulkCategory) => void;
  onSelectMonths: (val: MonthOption) => void;
  onConfirm: () => void;
  onClose: () => void;
}

const BulkCalendarAddModal: React.FC<BulkCalendarAddModalProps> = ({
  visible,
  selectedMonths,
  selectedCategories,
  eventCount,
  dateRangeLabel,
  loading,
  theme,
  onToggleCategory,
  onSelectMonths,
  onConfirm,
  onClose,
}) => {
  const monthLabels: Record<MonthOption, string> = {
    1: "1 ay",
    2: "2 ay",
    3: "3 ay",
    6: "6 ay",
    12: "12 ay",
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.pickerSheet, { backgroundColor: theme.ui.level2 }]}
          onPress={(event) => event.stopPropagation()}
        >
          <View
            style={[
              styles.sheetHandle,
              { backgroundColor: theme.text.level5 + "60" },
            ]}
          />
          <Text
            allowFontScaling={false}
            style={[styles.pickerTitle, { color: theme.text.level1 }]}
          >
            Telefon Takvimine Aktar
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.bulkDescription, { color: theme.text.level4 }]}
          >
            Seçilen süre içindeki dini günleri ve cuma namazlarını telefon
            takvimine ekler. Daha önce eklenenler atlanır.
          </Text>

          <Text
            allowFontScaling={false}
            style={[styles.bulkLabel, { color: theme.text.level2 }]}
          >
            Süre
          </Text>
          <View style={styles.bulkChipRow}>
            {MONTH_OPTIONS.map((option) => {
              const active = selectedMonths === option;
              return (
                <TouchableOpacity
                  key={option}
                  onPress={() => onSelectMonths(option)}
                  style={[
                    styles.bulkChip,
                    {
                      backgroundColor: active
                        ? theme.accent + "20"
                        : theme.ui.level3,
                      borderColor: active ? theme.accent : theme.ui.level4,
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.bulkChipText,
                      { color: active ? theme.accent : theme.text.level3 },
                    ]}
                  >
                    {monthLabels[option]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text
            allowFontScaling={false}
            style={[styles.bulkRangeText, { color: theme.text.level4 }]}
          >
            {dateRangeLabel} arası
          </Text>

          <Text
            allowFontScaling={false}
            style={[styles.bulkLabel, { color: theme.text.level2 }]}
          >
            Kategoriler
          </Text>
          <View style={styles.bulkChipRow}>
            {BULK_CATEGORIES.map((category) => {
              const active = selectedCategories.includes(category.key);
              return (
                <TouchableOpacity
                  key={category.key}
                  onPress={() => onToggleCategory(category.key)}
                  style={[
                    styles.bulkChip,
                    styles.bulkCategoryChip,
                    {
                      backgroundColor: active
                        ? theme.success + "18"
                        : theme.ui.level3,
                      borderColor: active ? theme.success : theme.ui.level4,
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.bulkChipText,
                      { color: active ? theme.success : theme.text.level3 },
                    ]}
                  >
                    {category.label}
                  </Text>
                  <View style={styles.bulkTypeChipRow}>
                    {(category.types.length > 0
                      ? category.types.map((type) => EVENT_TYPE_LABELS[type])
                      : ["Uygulama"]
                    ).map((label) => (
                      <View
                        key={label}
                        style={[
                          styles.bulkTypeChip,
                          {
                            backgroundColor: active
                              ? theme.success + "20"
                              : theme.ui.level2,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.bulkTypeChipText,
                            {
                              color: active
                                ? theme.success
                                : theme.text.level4,
                            },
                          ]}
                        >
                          {label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              styles.bulkSummary,
              {
                backgroundColor: theme.ui.level3,
                borderColor: theme.ui.level4,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="calendar-outline"
              size={18}
              color={theme.accent}
            />
            <Text
              allowFontScaling={false}
              style={[styles.bulkSummaryText, { color: theme.text.level2 }]}
            >
              {eventCount} kayıt eklenecek
            </Text>
          </View>

          <TouchableOpacity
            disabled={loading || eventCount === 0 || selectedCategories.length === 0}
            onPress={onConfirm}
            activeOpacity={0.8}
            style={[
              styles.bulkConfirmBtn,
              {
                backgroundColor:
                  loading || eventCount === 0 || selectedCategories.length === 0
                    ? theme.ui.level4
                    : theme.accent,
              },
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="checkmark-circle"
              size={18}
              color="#fff"
            />
            <Text allowFontScaling={false} style={styles.bulkConfirmText}>
              {loading ? "Ekleniyor..." : "Telefon Takvimine Ekle"}
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default IslamicCalendar;

// ─── Stiller ───────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  iconBtn: { padding: 6, borderRadius: 10 },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: "700", letterSpacing: -0.3 },
  headerSub: { fontSize: 11, marginTop: 1 },
  todayPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  todayPillText: { fontSize: 13, fontWeight: "600" },

  dateCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
  },
  dateCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  accentBar: { width: 4, height: 40, borderRadius: 4 },
  dayName: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 2,
    textTransform: "capitalize",
  },
  dayNum: { fontSize: 14, fontWeight: "600" },
  hijriPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    flexShrink: 0,
    maxWidth: width * 0.4,
  },
  hijriText: { fontSize: 11, fontWeight: "700", flexShrink: 1 },

  calendarWrap: {
    marginHorizontal: 12,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 8,
    borderWidth: 1,
  },
  calendarInner: { borderRadius: 20 },

  section: { paddingHorizontal: 16, gap: 10, marginBottom: 16 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionDot: { width: 6, height: 6, borderRadius: 3 },
  sectionTitle: { fontSize: 15, fontWeight: "700", flex: 1 },
  sectionRight: { marginLeft: "auto" },
  sectionActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  monthPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  monthPillText: { fontSize: 12, fontWeight: "600" },

  eventCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 16,
    borderLeftWidth: 4,
    gap: 14,
    alignItems: "flex-start",
  },
  eventIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  eventName: { fontSize: 15, fontWeight: "700" },
  eventDesc: { fontSize: 13, lineHeight: 19 },

  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    gap: 8,
  },
  emptyText: { fontSize: 13, textAlign: "center" },

  upcomingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginBottom: 8,
  },
  upcomingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  upcomingContent: { flex: 1, gap: 3 },
  upcomingName: { fontSize: 14, fontWeight: "700" },
  upcomingDate: { fontSize: 12 },

  badge: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 44,
  },
  badgeVal: { color: "#fff", fontSize: 17, fontWeight: "800", lineHeight: 20 },
  badgeLbl: { color: "#ffffffcc", fontSize: 10, fontWeight: "600" },

  overlay: {
    flex: 1,
    backgroundColor: "#00000066",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  pickerTitle: { fontSize: 16, fontWeight: "700", marginBottom: 6 },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  pickerOptionText: { fontSize: 14, fontWeight: "500" },
  bulkDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  bulkLabel: {
    fontSize: 12,
    fontWeight: "800",
    marginTop: 6,
  },
  bulkChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  bulkChip: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bulkChipText: {
    fontSize: 12,
    fontWeight: "800",
  },
  bulkRangeText: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: -2,
  },
  bulkCategoryChip: {
    alignItems: "flex-start",
    gap: 7,
    maxWidth: "100%",
  },
  bulkTypeChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  bulkTypeChip: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  bulkTypeChipText: {
    fontSize: 9,
    fontWeight: "800",
  },
  bulkSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginTop: 8,
  },
  bulkSummaryText: {
    fontSize: 13,
    fontWeight: "700",
  },
  bulkConfirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 6,
  },
  bulkConfirmText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "900",
  },

  // Reminder stilleri
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 3,
    marginBottom: 8,
  },
  reminderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  reminderTitle: { fontSize: 14, fontWeight: "600", flex: 1 },
  reminderTime: { fontSize: 11, marginTop: 2 },
  addReminderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 12,
    justifyContent: "center",
  },
  addReminderText: { fontSize: 13 },
});
