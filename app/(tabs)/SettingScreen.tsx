import TabScrollMarker from "@/components/navigation/TabScrollMarker";
import RamadanPattern from "@/components/RamadanPattern";
import { useTabBarScrollSync } from "@/hooks/useTabBarScrollSync";
import { useTheme } from "@/hooks/useTheme";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import BackgroundIconSection from "../screens/Settings/sections/BackgroundIconSection";
import HadisSection from "../screens/Settings/sections/HadisSection";
import HapticSection from "../screens/Settings/sections/HapticSection";
import KazaSection from "../screens/Settings/sections/KazaSection";
import KerahatSection from "../screens/Settings/sections/KerahatSection";
import LanguageSection from "../screens/Settings/sections/LanguageSection";
import LocationSection from "../screens/Settings/sections/LocationSection";
import NotificationSection from "../screens/Settings/sections/NotificationSection";
import OtherSection from "../screens/Settings/sections/OtherSection";
import PrayerMethodSection from "../screens/Settings/sections/PrayerMethodSection";
import TesbihSection from "../screens/Settings/sections/TesbihSection";
import ThemeSection from "../screens/Settings/sections/ThemeSection";

const SettingScreen = () => {
  const theme = useTheme();
  const { onScroll, contentBottom } = useTabBarScrollSync();

  // Grup kart içi satır stili (transparan arka plan, grup kartı kendi rengi)
  const rowStyle = {
    paddingVertical: 11,
    paddingHorizontal: 14,
    width: "100%" as const,
    backgroundColor: "transparent",
    justifyContent: "center" as const,
  };

  // Standalone büyük kart (Dil, Namaz Metodu, Tema, Bildirimler, Diğer)
  const cardStyle = {
    paddingVertical: 12,
    paddingHorizontal: 14,
    width: "100%" as const,
    backgroundColor: theme.ui.level2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.ui.level3,
    justifyContent: "center" as const,
  };

  // Grup kart wrapper stili
  const groupCard = {
    backgroundColor: theme.ui.level2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.ui.level3,
    overflow: "hidden" as const,
  };

  // Kategori başlığı (GENEL, GÖRÜNÜM ...) stili
  const headerStyle = {
    color: theme.text.level4,
    fontSize: 12,
    fontWeight: "800" as const,
    letterSpacing: 0.6,
    marginLeft: 6,
    marginBottom: 2,
  };

  // Satırlar arası ince ayırıcı
  const D = () => (
    <View style={{ height: 1, backgroundColor: theme.ui.level3, marginLeft: 14 }} />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.3} />
      <Text allowFontScaling={false} style={[styles.title, { color: theme.text.level1 }]}>
        Ayarlar
      </Text>

      <TabScrollMarker>
      <ScrollView
        style={{ width: "90%" }}
        contentContainerStyle={{ gap: 18, paddingBottom: Math.max(100, contentBottom) }}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* ── GENEL ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>GENEL</Text>
          <View style={groupCard}>
            <LanguageSection sectionStyle={rowStyle} />
            <D />
            <LocationSection sectionStyle={rowStyle} />
          </View>
        </View>

        {/* ── NAMAZ VAKİTLERİ ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>NAMAZ VAKİTLERİ</Text>
          <PrayerMethodSection sectionStyle={cardStyle} />
          <View style={groupCard}>
            <KazaSection sectionStyle={rowStyle} />
            <D />
            <KerahatSection sectionStyle={rowStyle} />
          </View>
        </View>

        {/* ── BİLDİRİMLER ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>BİLDİRİMLER</Text>
          <View style={groupCard}>
            <NotificationSection sectionStyle={rowStyle} />
          </View>
        </View>

        {/* ── GÖRÜNÜM ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>GÖRÜNÜM</Text>
          <ThemeSection sectionStyle={cardStyle} />
          <BackgroundIconSection sectionStyle={cardStyle} />
        </View>

        {/* ── ARAÇLAR ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>ARAÇLAR</Text>
          <View style={groupCard}>
            <HapticSection sectionStyle={rowStyle} />
            <D />
            <TesbihSection sectionStyle={rowStyle} />
            <D />
            <HadisSection sectionStyle={rowStyle} />
          </View>
        </View>

        {/* ── DESTEK ── */}
        <View style={{ gap: 8 }}>
          <Text allowFontScaling={false} style={headerStyle}>DESTEK</Text>
          <OtherSection sectionStyle={cardStyle} />
        </View>
      </ScrollView>
      </TabScrollMarker>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
  },
});
