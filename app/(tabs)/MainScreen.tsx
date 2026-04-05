import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DhikrScreen from "../screens/DhikrScreen";
import EsmaUlHusna from "../screens/EsmaUlHusna";
import Hadiths from "../screens/Hadiths/Hadiths";
import IslamicCalendarButton from "../screens/Main/IslamicCalendar/IslamicCalendarButton";
import MiniQiblaCompass from "../screens/Main/MiniQiblaCompass";
import TimeTracking from "../screens/Main/TimeTracking";
import PrayerTimes from "../screens/PrayerTimes";

const MainScreen = () => {
  const theme = useTheme();
  const { settingsState: settings } = useSettings();

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.3} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <SafeAreaView style={{ flex: 1 }}>
          {/* Başlık Satırı */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginHorizontal: 15,
            }}
          >
            <View
              style={{
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "flex-end",
                gap: 5,
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 36,
                  fontWeight: "bold",
                  color: theme.text.level1,
                }}
              >
                Selâmün
              </Text>
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 24,
                  fontWeight: "500",
                  color: theme.text.level5,
                }}
              >
                Aleyküm
              </Text>
            </View>
            <Text
              allowFontScaling={false}
              style={{
                fontSize: 16,
                fontWeight: "bold",
                color: theme.brand.cyan,
                backgroundColor: `${theme.brand.cyan}26`,
                borderColor: theme.brand.cyan,
                borderWidth: 1,
                paddingHorizontal: 5,
                borderRadius: 15,
                shadowColor: theme.brand.cyan,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 20,
              }}
            >
              {settings.language}
            </Text>
          </View>

          {/* Namaz Vakitleri */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Namaz Vakitleri
            </Text>
          </View>
          <PrayerTimes />

          {/* Vakit Takibi */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Namaz Vakit Takibi
            </Text>
          </View>
          <TimeTracking />
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Takvim
            </Text>
          </View>
          <View style={{ width: "100%", alignItems: "center" }}>
            <IslamicCalendarButton />
          </View>
          {/* Hızlı Menü */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Hızlı menü
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-around",
              alignItems: "center",
              marginHorizontal: 15,
              gap: 5,
            }}
          >
            <View style={{ width: "50%", gap: 5 }}>
              {/* Hz. Muhammed */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() =>
                  router.push("../screens/Main/HzMuhammetLife/HzMuhammetLife")
                }
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.brand.green}1F`,
                      shadowColor: theme.brand.green,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="newspaper"
                    size={24}
                    color={theme.brand.green}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    Hz Muhammet (s.a.v) 'in Hayatı
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    Siyer ve Sünnetler
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Kur'an Rehberi */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() => router.push("../screens/Main/QuranGuide")}
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.brand.red}1F`,
                      shadowColor: theme.brand.red,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="scale-balanced"
                    size={24}
                    color={theme.brand.red}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    Kur'an Rehberi
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    Konulu Ayetler
                  </Text>
                </View>
              </TouchableOpacity>

              {/* İslami Bilgiler */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() =>
                  router.push(
                    "../screens/Main/IslamicInformation/IslamicInformation",
                  )
                }
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.secondaryAccent}26`,
                      shadowColor: theme.secondaryAccent,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="graduation-cap"
                    size={24}
                    color={theme.accent}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    İslami Bilgiler
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    Namaz, Abdest...
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Kıble */}
            <View style={{ width: "50%", height: "100%" }}>
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                    flexDirection: "column",
                    paddingVertical: 15,
                    height: 230,
                    justifyContent: "space-between",
                  },
                ]}
                onPress={() => router.push("../screens/Main/QiblaCompass")}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View
                    style={[
                      {
                        backgroundColor: `${theme.brand.purple}26`,
                        shadowColor: theme.brand.purple,
                      },
                      styles.button,
                    ]}
                  >
                    <IconSymbol
                      family="FontAwesome6"
                      name="compass"
                      size={24}
                      color={theme.brand.purple}
                    />
                  </View>
                  <View style={{ width: "60%" }}>
                    <Text
                      allowFontScaling={false}
                      style={{
                        color: theme.text.level1,
                        fontSize: 13,
                        fontWeight: "bold",
                      }}
                    >
                      Kıble
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <MiniQiblaCompass size={90} color={theme.brand.emerald} />
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Zikir */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Zikir
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-around",
              alignItems: "center",
              marginHorizontal: 15,
              gap: 5,
            }}
          >
            <View
              style={{
                width: "50%",
                height: 230,
                zIndex: -1,
                borderWidth: 1,
                borderColor: theme.ui.level4,
                borderRadius: 20,
                backgroundColor: theme.ui.level2,
                paddingVertical: 10,
                elevation: 5,
              }}
            >
              <DhikrScreen />
            </View>
            <View style={{ width: "50%", gap: 5 }}>
              {/* Huzur Veren Ayetler */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() =>
                  router.push("../screens/Main/FloatingCard/FloatingCard")
                }
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.accent}26`,
                      shadowColor: theme.accent,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="newspaper"
                    size={24}
                    color={theme.accent}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    Huzur Veren Ayetler
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    Allah'a Güven
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Zekat ve Fitre */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() =>
                  router.push(
                    "../screens/Main/ZekatFitreScreen/ZekatFitreScreen",
                  )
                }
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.brand.gold}26`,
                      shadowColor: theme.brand.gold,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="AntDesign"
                    name="calculator"
                    size={24}
                    color={theme.brand.gold}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    Zekat ve Fitre
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    Hesaplayıcı
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Camiler */}
              <TouchableOpacity
                style={[
                  styles.MainTouch,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level4,
                  },
                ]}
                onPress={() =>
                  router.push("../screens/Main/MosqueFinder/MosqueFinder")
                }
              >
                <View
                  style={[
                    {
                      backgroundColor: `${theme.brand.emerald}26`,
                      shadowColor: theme.brand.emerald,
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome5"
                    name="mosque"
                    size={24}
                    color={theme.brand.emerald}
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      fontSize: 13,
                      fontWeight: "bold",
                    }}
                  >
                    Camiler
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 12 }}
                  >
                    en yakın camiler
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Hadis */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Hadis
            </Text>
          </View>
          <Hadiths />

          {/* Esma-ül Hüsna */}
          <View
            style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 12,
                fontWeight: "bold",
                marginBottom: 10,
              }}
            >
              Esma-ül Hüsna
            </Text>
          </View>
          <EsmaUlHusna />
        </SafeAreaView>
      </ScrollView>
    </View>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  MainTouch: {
    flexDirection: "row",
    overflow: "hidden",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  button: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRadius: 15,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 20,
  },
});
