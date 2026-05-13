import RamadanPattern from "@/components/RamadanPattern";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWorship } from "../../context/WorshipContext";
import EsmaUlHusna from "../screens/EsmaUlHusna";
import Hadiths from "../screens/Hadiths/Hadiths";
import IslamicCalendarButton from "../screens/Main/IslamicCalendar/IslamicCalendarButton";
import MiniQiblaCompass from "../screens/Main/MiniQiblaCompass";
import TimeTracking from "../screens/Main/TimeTracking";
import PrayerTimes from "../screens/PrayerTimes";

// ─── Bölüm Başlığı ───────────────────────────────────────────────────────────

const SectionHeader = ({
  icon,
  label,
  theme,
}: {
  icon: string;
  label: string;
  theme: any;
}) => (
  <View style={styles.sectionHeader}>
    <View style={[styles.sectionDot, { backgroundColor: theme.accent }]} />
    <Text
      allowFontScaling={false}
      style={[styles.sectionLabel, { color: theme.text.level2 }]}
    >
      {label}
    </Text>
  </View>
);

// ─── Ana Ekran ────────────────────────────────────────────────────────────────

const MainScreen = () => {
  const theme = useTheme();
  const { worshipState } = useWorship();

  // ── Son 3 dua isteği ──────────────────────────────────────────────────────
  const [recentPrayers, setRecentPrayers] = useState<any[]>([]);

  useEffect(() => {
    supabase
      .from("prayer_requests")
      .select("id, content, category, prayer_count")
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (data) setRecentPrayers(data);
      });
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView style={{ flex: 1 }}>
          {/* ── Karşılama Başlığı ───────────────────────────────────────── */}
          <View style={styles.header}>
            <View style={styles.greetRow}>
              <Text
                allowFontScaling={false}
                style={[styles.greetBig, { color: theme.text.level1 }]}
              >
                Selâmün
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.greetSmall, { color: theme.text.level5 }]}
              >
                Aleyküm
              </Text>
            </View>

            <View
              style={[
                styles.locationPill,
                worshipState.locationName
                  ? {
                      backgroundColor: `${theme.accent}12`,
                      borderColor: `${theme.accent}28`,
                    }
                  : {
                      backgroundColor: theme.ui.level2,
                      borderColor: theme.ui.level3,
                    },
              ]}
            >
              {/* Canlı gösterge noktası */}
              <View
                style={[
                  styles.liveDotRing,
                  {
                    backgroundColor: worshipState.locationName
                      ? `${theme.success}28`
                      : `${theme.warning}28`,
                  },
                ]}
              >
                <View
                  style={[
                    styles.liveDotCore,
                    {
                      backgroundColor: worshipState.locationName
                        ? theme.success
                        : theme.warning,
                    },
                  ]}
                />
              </View>

              <Ionicons
                name="location-sharp"
                size={12}
                color={
                  worshipState.locationName ? theme.accent : theme.text.level4
                }
              />

              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[
                  styles.locationPillText,
                  {
                    color: worshipState.locationName
                      ? theme.text.level2
                      : theme.text.level5,
                    maxWidth: 200,
                  },
                ]}
              >
                {worshipState.locationName ?? "Konum alınıyor..."}
              </Text>
            </View>
          </View>

          {/* ── Namaz Vakitleri ─────────────────────────────────────────── */}
          <SectionHeader
            icon="time-outline"
            label="Namaz Vakitleri"
            theme={theme}
          />
          <PrayerTimes />

          {/* ── Namaz Vakit Takibi ──────────────────────────────────────── */}
          <SectionHeader
            icon="checkmark-circle-outline"
            label="Namaz Vakit Takibi"
            theme={theme}
          />
          <TimeTracking />

          {/* ── İslami Takvim ───────────────────────────────────────────── */}
          <SectionHeader
            icon="calendar-outline"
            label="İslami Takvim"
            theme={theme}
          />
          <View
            style={{ width: "100%", alignItems: "center", marginBottom: 8 }}
          >
            <IslamicCalendarButton />
          </View>

          {/* ── Kıble ───────────────────────────────────────────────────── */}
          <SectionHeader icon="compass-outline" label="Kıble" theme={theme} />
          <TouchableOpacity
            style={[
              styles.qiblaCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
            onPress={() => router.push("../screens/Main/QiblaCompass")}
            activeOpacity={0.85}
          >
            {/* Üst satır — başlık + ikon */}
            <View style={styles.qiblaHeader}>
              <View
                style={[
                  styles.qiblaIconBadge,
                  { backgroundColor: theme.ui.level3 },
                ]}
              >
                <FontAwesome6 name="kaaba" size={18} color={theme.brand.gold} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.qiblaTitle, { color: theme.text.level1 }]}
                >
                  Kıble Yönü
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.qiblaSub, { color: theme.text.level4 }]}
                >
                  Tam pusula için dokun →
                </Text>
              </View>
            </View>

            {/* Alt — pusula + bilgi satırı */}
            <MiniQiblaCompass size={90} />
          </TouchableOpacity>

          {/* ── Topluluk Duaları ─────────────────────────────────────────── */}
          <SectionHeader
            icon="people-outline"
            label="Topluluk Duaları"
            theme={theme}
          />
          <TouchableOpacity
            style={[
              styles.communityCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
            onPress={() => router.push("../screens/ComunityScreen" as any)}
            activeOpacity={0.85}
          >
            {/* Üst gradient şerit */}
            <View
              style={[
                styles.communityStripe,
                { backgroundColor: `${theme.accent}22` },
              ]}
            >
              <View
                style={[
                  styles.communityIconBadge,
                  { backgroundColor: theme.accent },
                ]}
              >
                <Ionicons name="people" size={18} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  allowFontScaling={false}
                  style={[styles.communityTitle, { color: theme.text.level1 }]}
                >
                  Dua Topluluğu
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.communitySub, { color: theme.text.level4 }]}
                >
                  {recentPrayers.length > 0
                    ? `${recentPrayers.length}+ aktif dua isteği`
                    : "Kardeşlerinle dua et"}
                </Text>
              </View>
              <View
                style={[
                  styles.communityGoBtn,
                  { backgroundColor: theme.accent, borderColor: theme.accent },
                ]}
              >
                <Ionicons name="arrow-forward" size={13} color="#fff" />
              </View>
            </View>

            {/* Önizleme listesi */}
            <View style={{ paddingHorizontal: 12, paddingBottom: 10, gap: 0 }}>
              {recentPrayers.length === 0 ? (
                <View style={styles.communityEmpty}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={22}
                    color={theme.text.level5}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.communityEmptyText,
                      { color: theme.text.level5 },
                    ]}
                  >
                    Henüz dua isteği yok — ilk sen paylaş
                  </Text>
                </View>
              ) : (
                recentPrayers.map((item, idx) => {
                  const catColors: Record<string, string> = {
                    "Hastalık & Şifa": "#10b981",
                    "Sınav & Başarı": "#f59e0b",
                    "İş & Rızık": "#3b82f6",
                    "Tövbe & Mağfiret": "#a855f7",
                    Genel: "#6366f1",
                  };
                  const dotColor = catColors[item.category] || theme.accent;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.prayerPreviewRow,
                        idx < recentPrayers.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.ui.level3,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.prayerCategoryDot,
                          { backgroundColor: dotColor },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          allowFontScaling={false}
                          numberOfLines={1}
                          style={[
                            styles.prayerPreviewText,
                            { color: theme.text.level2 },
                          ]}
                        >
                          {item.content}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                            marginTop: 2,
                          }}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[styles.prayerCategory, { color: dotColor }]}
                          >
                            {item.category}
                          </Text>
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.prayerCategory,
                              { color: theme.text.level5 },
                            ]}
                          >
                            · 🤲 {item.prayer_count}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Alt CTA */}
            <View
              style={[
                styles.communityFooter,
                {
                  borderTopColor: theme.ui.level3,
                  backgroundColor: `${theme.accent}0a`,
                },
              ]}
            >
              <Ionicons
                name="add-circle-outline"
                size={15}
                color={theme.accent}
              />
              <Text
                allowFontScaling={false}
                style={[styles.communityFooterText, { color: theme.accent }]}
              >
                Dua isteği paylaş veya dua et
              </Text>
              <Ionicons name="chevron-forward" size={13} color={theme.accent} />
            </View>
          </TouchableOpacity>

          {/* ── Hadis ───────────────────────────────────────────────────── */}
          <SectionHeader icon="book-outline" label="Hadis" theme={theme} />
          <Hadiths />

          {/* ── Esma-ül Hüsna ───────────────────────────────────────────── */}
          <SectionHeader
            icon="star-outline"
            label="Esma-ül Hüsna"
            theme={theme}
          />
          <EsmaUlHusna />
        </SafeAreaView>
      </ScrollView>
    </View>
  );
};

export default MainScreen;

// ─── Stiller ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  greetRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
  },
  greetBig: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  greetSmall: {
    fontSize: 22,
    fontWeight: "500",
    marginBottom: 3,
  },
  headerSub: {
    fontSize: 13,
    marginTop: 2,
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  liveDotRing: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  liveDotCore: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  locationPillText: {
    fontSize: 12,
    fontWeight: "600",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 20,
    marginTop: 16,
    marginBottom: 8,
    gap: 7,
  },
  sectionDot: {
    width: 4,
    height: 16,
    borderRadius: 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  // Kıble kartı
  qiblaCard: {
    flexDirection: "column",
    alignItems: "center",
    gap: 16,
    marginHorizontal: 15,
    marginBottom: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  qiblaLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  qiblaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  qiblaIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  qiblaTitle: { fontSize: 15, fontWeight: "700" },
  qiblaSub: { fontSize: 12 },

  // Topluluk Sohbeti widget'ı
  communityCard: {
    marginHorizontal: 15,
    marginBottom: 8,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  communityStripe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  communityHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  communityIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  communityTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  communitySub: {
    fontSize: 11,
    marginTop: 1,
  },
  communityGoBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  communityEmpty: {
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 4,
  },
  communityEmptyText: {
    fontSize: 12,
  },
  communityFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  communityFooterText: {
    fontSize: 12,
    fontWeight: "600",
  },

  // Dua önizleme satırı
  prayerPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  prayerCategoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  prayerPreviewText: {
    fontSize: 13,
    fontWeight: "500",
  },
  prayerCategory: {
    fontSize: 11,
    marginTop: 2,
  },
});
