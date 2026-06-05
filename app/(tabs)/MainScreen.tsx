import { CurrentWeatherCard } from "@/components/CurrentWeatherCard";
import RamadanPattern from "@/components/RamadanPattern";
import ScalePressable from "@/components/ScalePressable";
import { useTheme } from "@/hooks/useTheme";
import { useCurrentWeather } from "@/hooks/useWeather";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWorship } from "../../context/WorshipContext";
import Hadiths from "../screens/Hadiths/Hadiths";
import IslamicCalendarButton from "../screens/Main/IslamicCalendar/IslamicCalendarButton";
import MiniQiblaCompass from "../screens/Main/MiniQiblaCompass";
import TimeTracking from "../screens/Main/TimeTracking";
import CommunityPrayersCard from "../screens/Main/CommunityPrayersCard";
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
  const { worshipState } = useWorship();
  const { weather, forecast, loading: weatherLoading, error: weatherError, refresh: refreshWeather } = useCurrentWeather(worshipState.lastKnownLocation);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
        <SafeAreaView style={{ flex: 1 }}>
          {/* ── Karşılama Başlığı ───────────────────────────────────────── */}
          <View style={styles.header}>
            <View style={styles.greetRow}>
              <Text allowFontScaling={false} style={[styles.greetBig, { color: theme.text.level1 }]}>Selâmün</Text>
              <Text allowFontScaling={false} style={[styles.greetSmall, { color: theme.text.level5 }]}>Aleyküm</Text>
            </View>
            <View style={[
              styles.locationPill,
              worshipState.locationName
                ? { backgroundColor: `${theme.accent}12`, borderColor: `${theme.accent}28` }
                : { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 },
            ]}>
              <View style={[styles.liveDotRing, { backgroundColor: worshipState.locationName ? `${theme.success}28` : `${theme.warning}28` }]}>
                <View style={[styles.liveDotCore, { backgroundColor: worshipState.locationName ? theme.success : theme.warning }]} />
              </View>
              <Ionicons name="location-sharp" size={12} color={worshipState.locationName ? theme.accent : theme.text.level4} />
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.locationPillText, { color: worshipState.locationName ? theme.text.level2 : theme.text.level5, maxWidth: 200 }]}>
                {worshipState.locationName ?? "Konum alınıyor..."}
              </Text>
            </View>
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

          {/* ── Paylaşım Tasarımı ───────────────────────────────────────── */}
          <SectionHeader icon="image-outline" label="Paylaşım Tasarımı" theme={theme} />
          <StoryShareCard theme={theme} />

          {/* ── Hadis ───────────────────────────────────────────────────── */}
          <SectionHeader icon="book-outline" label="Hadis" theme={theme} />
          <Hadiths />

          {/* ── Hava Durumu ─────────────────────────────────────────────── */}
          <SectionHeader icon="partly-sunny-outline" label="Hava Durumu" theme={theme} />
          <CurrentWeatherCard
            weather={weather}
            forecast={forecast}
            loading={weatherLoading}
            error={weatherError}
            location={worshipState.locationName}
            onRefresh={refreshWeather}
          />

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
  locationPill: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginTop: 10 },
  liveDotRing: { width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  liveDotCore: { width: 7, height: 7, borderRadius: 3.5 },
  locationPillText: { fontSize: 12, fontWeight: "600" },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginLeft: 20, marginTop: 16, marginBottom: 8, gap: 7 },
  sectionDot: { width: 4, height: 16, borderRadius: 2 },
  sectionLabel: { fontSize: 13, fontWeight: "700", letterSpacing: 0.2 },
  qiblaCard: { flexDirection: "column", alignItems: "center", gap: 16, marginHorizontal: 15, marginBottom: 8, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
  qiblaHeader: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%" },
  qiblaIconBadge: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  qiblaTitle: { fontSize: 15, fontWeight: "700" },
  qiblaSub: { fontSize: 12 },
});
