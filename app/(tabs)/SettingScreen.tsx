import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import BackgroundIconSection from "../screens/Settings/sections/BackgroundIconSection";
import HadisSection from "../screens/Settings/sections/HadisSection";
import HapticSection from "../screens/Settings/sections/HapticSection";
import KerahatSection from "../screens/Settings/sections/KerahatSection";
import KazaSection from "../screens/Settings/sections/KazaSection";
import LanguageSection from "../screens/Settings/sections/LanguageSection";
import LocationSection from "../screens/Settings/sections/LocationSection";
import OtherSection from "../screens/Settings/sections/OtherSection";
import PrayerMethodSection from "../screens/Settings/sections/PrayerMethodSection";
import TesbihSection from "../screens/Settings/sections/TesbihSection";
import ThemeSection from "../screens/Settings/sections/ThemeSection";

const SettingScreen = () => {
  const theme = useTheme();
  const sectionStyle = {
    paddingVertical: 15,
    paddingHorizontal: 10,
    width: "100%" as const,
    backgroundColor: theme.ui.level2,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: theme.ui.level3,
    justifyContent: "center" as const,
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.3} />
      <Text allowFontScaling={false} style={[styles.title, { color: theme.text.level1 }]}>
        Ayarlar
      </Text>

      <ScrollView
        style={{ width: "90%" }}
        contentContainerStyle={{ gap: 10, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <LanguageSection sectionStyle={sectionStyle} />
        <PrayerMethodSection sectionStyle={sectionStyle} />
        <ThemeSection sectionStyle={sectionStyle} />
        <KazaSection sectionStyle={sectionStyle} />
        <KerahatSection sectionStyle={sectionStyle} />
        <TesbihSection sectionStyle={sectionStyle} />
        <BackgroundIconSection sectionStyle={sectionStyle} />
        <HapticSection sectionStyle={sectionStyle} />
        <HadisSection sectionStyle={sectionStyle} />
        <LocationSection sectionStyle={sectionStyle} />
        <OtherSection sectionStyle={sectionStyle} />
      </ScrollView>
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
