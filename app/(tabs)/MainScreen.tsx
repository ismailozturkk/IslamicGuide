import { toDateKey } from "@/utils/dateKey";
import { CurrentWeatherCard } from "@/components/CurrentWeatherCard";
import TabScrollMarker from "@/components/navigation/TabScrollMarker";
import RamadanPattern from "@/components/RamadanPattern";
import ScalePressable from "@/components/ScalePressable";
import { useTabBarScrollSync } from "@/hooks/useTabBarScrollSync";
import { useTheme } from "@/hooks/useTheme";
import { useCurrentWeather } from "@/hooks/useWeather";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { useWorship } from "../../context/WorshipContext";
import Hadiths from "../screens/Hadiths/Hadiths";
import IslamicCalendarButton from "../screens/Main/IslamicCalendar/IslamicCalendarButton";
import NuzulTimelineButton from "../screens/Main/NuzulTimeline/NuzulTimelineButton";
import MiniQiblaCompass from "../screens/Main/MiniQiblaCompass";
import TimeTracking from "../screens/Main/TimeTracking";
import CommunityPrayersCard from "../screens/Main/CommunityPrayersCard";
import DailyVerse from "../screens/Main/DailyVerse";
import StoryShareCard from "../screens/Main/StoryShareCard";
import PrayerTimes from "../screens/PrayerTimes";

// ─── Bölüm Başlığı ───────────────────────────────────────────────────────────

const SectionHeader = ({ label, theme }: { icon: string; label: string; theme: any }) => (
  <View style={styles.sectionHeader}>
    <View style={[styles.sectionDot, { backgroundColor: theme.accent }]} />
    <Text allowFontScaling={false} style={[styles.sectionLabel, { color: theme.text.level2 }]}>{label}</Text>
  </View>
);

// ─── Ana Ekran ────────────────────────────────────────────────────────────────

const MainScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { onScroll, contentBottom } = useTabBarScrollSync();
  const { worshipState, refreshLocation } = useWorship();
  const [locating, setLocating] = useState(false);
  const { weather, forecast, loading: weatherLoading, error: weatherError, refresh: refreshWeather } = useCurrentWeather(worshipState.lastKnownLocation);
  const [weatherModalVisible, setWeatherModalVisible] = useState(false);

  const today = toDateKey();

  const handleLocationPress = async () => {
    if (locating) return;
    setLocating(true);
    const result = await refreshLocation();
    setLocating(false);
    if (result.success) {
      Toast.show({ type: "success", text1: "Konum ve vakitler güncellendi" });
    } else if (result.needsSettings) {
      Alert.alert(
        "Konum İzni Gerekli",
        "Namaz vakitleri ve kıble yönü için konum iznini uygulama ayarlarından açabilirsiniz.",
        [
          { text: "Vazgeç", style: "cancel" },
          { text: "Ayarları Aç", onPress: () => Linking.openSettings() },
        ],
      );
    } else {
      Toast.show({ type: "error", text1: "Konum güncellenemedi", text2: result.error });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <TabScrollMarker>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(110, contentBottom) }}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <SafeAreaView style={{ flex: 1 }}>
          {/* ── Karşılama Başlığı ───────────────────────────────────────── */}
          <View style={styles.header}>
            <View style={styles.greetTopRow}>
              <View style={styles.greetRow}>
                <Text allowFontScaling={false} style={[styles.greetBig, { color: theme.text.level1 }]}>Selâmün</Text>
                <Text allowFontScaling={false} style={[styles.greetSmall, { color: theme.text.level5 }]}>Aleyküm</Text>
              </View>

              {/* ── 3 Günlük Hava Durumu Çipleri ── */}
              {forecast.length > 0 ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setWeatherModalVisible(true)}
                  style={styles.weatherChipsRow}
                >
                  {forecast.slice(0, 3).map((item) => {
                    const isToday = item.date === today;
                    return (
                      <View
                        key={item.date}
                        style={[
                          styles.weatherChip,
                          {
                            backgroundColor: theme.ui.level2,
                            borderColor: isToday ? `${theme.accent}45` : theme.ui.level3,
                          },
                        ]}
                      >
                        <Text allowFontScaling={false} style={[styles.weatherChipDay, { color: isToday ? theme.accent : theme.text.level4 }]}>
                          {isToday ? "Bugün" : item.dayLabel}
                        </Text>
                        <Text allowFontScaling={false} style={styles.weatherChipEmoji}>{item.conditionEmoji}</Text>
                        <Text allowFontScaling={false} style={[styles.weatherChipTemp, { color: theme.text.level1 }]}>
                          {item.maxC}°
                        </Text>
                      </View>
                    );
                  })}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setWeatherModalVisible(true)}
                  style={[styles.weatherFallbackBtn, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
                >
                  <Ionicons name="partly-sunny-outline" size={15} color={theme.accent} />
                  <Text allowFontScaling={false} style={[styles.weatherFallbackText, { color: theme.text.level3 }]}>
                    {weather ? `${weather.tempC}°` : "Hava"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleLocationPress}
              disabled={locating}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Konum: ${worshipState.locationName ?? "ayarlanmadı"}. Güncellemek için dokunun.`}
              style={[
              styles.locationPill,
              worshipState.locationName
                ? { backgroundColor: `${theme.accent}12`, borderColor: `${theme.accent}28` }
                : { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
            ]}>
              <View style={[styles.liveDotRing, { backgroundColor: worshipState.locationName ? `${theme.success}28` : `${theme.warning}28` }]}>
                <View style={[styles.liveDotCore, { backgroundColor: worshipState.locationName ? theme.success : theme.warning }]} />
              </View>
              <Ionicons name="location-sharp" size={12} color={worshipState.locationName ? theme.accent : theme.text.level4} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.locationPillText, { color: worshipState.locationName ? theme.text.level2 : theme.text.level5, maxWidth: 220 }]}>
                {locating
                  ? "Konum alınıyor..."
                  : worshipState.locationName ??
                    (worshipState.lastKnownLocation ? "Konum adı alınamadı" : "Konumu ayarlamak için dokun")}
              </Text>
              <Ionicons name="refresh" size={12} color={theme.text.level5} />
            </TouchableOpacity>
          </View>

          {/* ── Namaz Vakitleri ─────────────────────────────────────────── */}
          <SectionHeader icon="time-outline" label="Namaz Vakitleri" theme={theme} />
          <PrayerTimes />

          {/* ── Namaz Vakit Takibi ──────────────────────────────────────── */}
          <SectionHeader icon="checkmark-circle-outline" label="Namaz Vakit Takibi" theme={theme} />
          <TimeTracking />

          {/* ── İslami Takvim ───────────────────────────────────────────── */}
          <SectionHeader icon="calendar-outline" label="İslami Takvim" theme={theme} />
          <View style={{ width: "100%", alignItems: "center", marginBottom: 8 }}>
            <IslamicCalendarButton />
          </View>

          {/* ── Nüzul Sırası ────────────────────────────────────────────── */}
          <SectionHeader icon="book-outline" label="Nüzul Sırası" theme={theme} />
          <NuzulTimelineButton />

          {/* ── Paylaşım Tasarımı ───────────────────────────────────────── */}
          <SectionHeader icon="image-outline" label="Paylaşım Tasarımı" theme={theme} />
          <StoryShareCard theme={theme} />

          {/* ── Hadis ───────────────────────────────────────────────────── */}
          <SectionHeader icon="book-outline" label="Hadis" theme={theme} />
          <Hadiths />

          {/* ── Günün Ayeti ─────────────────────────────────────────────── */}
          <SectionHeader icon="book-outline" label="Günün Ayeti" theme={theme} />
          <DailyVerse />

          {/* ── Kıble ───────────────────────────────────────────────────── */}
          <SectionHeader icon="compass-outline" label="Kıble" theme={theme} />
          <ScalePressable
            onPress={() => router.push("../screens/Main/QiblaCompass")}
            style={[styles.qiblaCard, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}
            pressedStyle={{ borderColor: `${theme.accent}70` }}
          >
            <View style={styles.qiblaHeader}>
              <View style={[styles.qiblaIconBadge, { backgroundColor: theme.ui.level3 }]}>
                <FontAwesome6 name="kaaba" size={18} color={theme.brand.gold} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text allowFontScaling={false} style={[styles.qiblaTitle, { color: theme.text.level1 }]}>Kıble Yönü</Text>
                <Text allowFontScaling={false} style={[styles.qiblaSub, { color: theme.text.level4 }]}>Tam pusula için dokun →</Text>
              </View>
            </View>
            <MiniQiblaCompass size={90} />
          </ScalePressable>

          {/* ── Topluluk Duaları ─────────────────────────────────────────── */}
          <SectionHeader icon="people-outline" label="Topluluk Duaları" theme={theme} />
          <CommunityPrayersCard theme={theme} />
        </SafeAreaView>
      </ScrollView>
      </TabScrollMarker>

      {/* ── Hava Durumu Modalı ──────────────────────────────────────── */}
      <Modal
        visible={weatherModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setWeatherModalVisible(false)}
        statusBarTranslucent
      >
        <Pressable style={styles.modalOverlay} onPress={() => setWeatherModalVisible(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3, paddingBottom: insets.bottom + 16 }]}
            onPress={() => {}}
          >
            <View style={[styles.modalHandle, { backgroundColor: theme.ui.level4 }]} />
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Ionicons name="partly-sunny-outline" size={20} color={theme.accent} />
                <Text allowFontScaling={false} style={[styles.modalTitle, { color: theme.text.level1 }]}>Hava Durumu</Text>
              </View>
              <TouchableOpacity
                onPress={() => setWeatherModalVisible(false)}
                style={[styles.modalClose, { backgroundColor: theme.ui.level3 }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={18} color={theme.text.level3} />
              </TouchableOpacity>
            </View>
            <CurrentWeatherCard
              weather={weather}
              forecast={forecast}
              loading={weatherLoading}
              error={weatherError}
              location={worshipState.locationName}
              onRefresh={refreshWeather}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default MainScreen;

// ─── Stiller ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 4 },
  greetRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  greetBig: { fontSize: 34, fontWeight: "800", letterSpacing: -0.5 },
  greetSmall: { fontSize: 22, fontWeight: "500", marginBottom: 3 },
  greetTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  locationPill: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginTop: 10 },
  liveDotRing: { width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  liveDotCore: { width: 7, height: 7, borderRadius: 3.5 },
  locationPillText: { fontSize: 12, fontWeight: "600" },

  /* 3 günlük hava durumu çipleri */
  weatherChipsRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  weatherChip: { width: 42, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingVertical: 4, gap: 1 },
  weatherChipDay: { fontSize: 8, fontWeight: "800", letterSpacing: 0.2 },
  weatherChipEmoji: { fontSize: 14 },
  weatherChipTemp: { fontSize: 11, fontWeight: "900" },
  weatherFallbackBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1 },
  weatherFallbackText: { fontSize: 12, fontWeight: "700" },

  /* Hava durumu modalı */
  modalOverlay: { flex: 1, backgroundColor: "#000000aa", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingTop: 10, paddingBottom: 16 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 12 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 },
  modalTitle: { fontSize: 18, fontWeight: "800" },
  modalClose: { width: 30, height: 30, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginLeft: 20, marginTop: 16, marginBottom: 8, gap: 7 },
  sectionDot: { width: 4, height: 16, borderRadius: 2 },
  sectionLabel: { fontSize: 13, fontWeight: "700", letterSpacing: 0.2 },
  qiblaCard: { flexDirection: "column", alignItems: "center", gap: 16, marginHorizontal: 15, marginBottom: 8, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
  qiblaHeader: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%" },
  qiblaIconBadge: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  qiblaTitle: { fontSize: 15, fontWeight: "700" },
  qiblaSub: { fontSize: 12 },
});
