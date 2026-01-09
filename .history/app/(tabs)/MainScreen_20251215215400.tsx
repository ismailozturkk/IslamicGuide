import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MiniQiblaCompass from "../screens/Main/MiniQiblaCompass";
import PrayerTimes from "../screens/PrayerTimes";

import IconSymbol from "@/components/IconSymbol";
import { useAppConfig } from "@/context/AppProvider";
import { SafeAreaView } from "react-native-safe-area-context";
import DhikrScreen from "../screens/DhikrScreen";
import EsmaUlHusna from "../screens/EsmaUlHusna";
import Hadiths from "../screens/Hadiths/Hadiths";
import TimeTracking from "../screens/Main/TimeTracking";
const MainScreen = () => {
  const { settings } = useAppConfig();
  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: "#0F172A",
        }}
      >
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
            <Text style={{ fontSize: 36, fontWeight: "bold", color: "white" }}>
              Selâmün
            </Text>
            <Text style={{ fontSize: 24, fontWeight: "500", color: "gray" }}>
              Aleyküm
            </Text>
          </View>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: "#00f7ffff",
              backgroundColor: "#00f7ff41",
              borderColor: "#00f7ffff",
              borderWidth: 1,
              paddingHorizontal: 5,
              borderRadius: 15,
              shadowColor: "#00f7ffff",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 20,
            }}
          >
            {settings.language}
          </Text>
        </View>
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Namaz Vakitleri</Text>
        </View>
        <PrayerTimes />
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Namaz Vakit Takibi</Text>
        </View>
        <TimeTracking />
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Hızlı menü</Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-around",
            alignItems: "center",
            marginHorizontal: 15,
          }}
        >
          <View style={{ width: "50%" }}>
            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push("../screens/Main/HzMuhammetLife/HzMuhammetLife");
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#3aff4a2c",
                    shadowColor: "#3aff4aff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="newspaper"
                  size={24}
                  color="#68ff54ff"
                />
              </View>
              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>Hz Muhammet (s.a.v) 'in Hayatı</Text>
                <Text style={styles.text2}>Siyer ve Sünnetler</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push("../screens/Main/QuranGuide");
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#ff28282f",
                    shadowColor: "#ff2828ff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="scale-balanced"
                  size={24}
                  color="#ff5e5eff"
                />
              </View>
              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>Kur'an Rehberi</Text>
                <Text style={styles.text2}>Konulu Ayetler</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push(
                  "../screens/Main/IslamicInformation/IslamicInformation"
                );
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#4992ff3f",
                    shadowColor: "#4992ffff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="graduation-cap"
                  size={24}
                  color="#84b5ffff"
                />
              </View>

              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>İslami Bilgiler</Text>
                <Text style={styles.text2}>Namaz,Abdest...</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={{ width: "50%", height: "100%" }}>
            <TouchableOpacity
              style={[
                styles.MainTouch,
                {
                  flexDirection: "column",
                  paddingVertical: 15,
                  height: 230,
                  justifyContent: "space-between",
                },
              ]}
              onPress={() => {
                router.push("../screens/Main/QiblaCompass");
              }}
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
                      backgroundColor: "#a556ff42",
                      shadowColor: "#a556ffff",
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="compass"
                    size={24}
                    color="#c796ffff"
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text style={styles.text1}>Kıble</Text>
                </View>
              </View>
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <MiniQiblaCompass size={100} color="#6cffceff" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-around",
            alignItems: "center",
            marginHorizontal: 15,
          }}
        >
          <View style={{ width: "50%" }}>
            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push("../screens/Main/HzMuhammetLife/HzMuhammetLife");
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#3aff4a2c",
                    shadowColor: "#3aff4aff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="newspaper"
                  size={24}
                  color="#68ff54ff"
                />
              </View>
              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>Hz Muhammet (s.a.v) 'in Hayatı</Text>
                <Text style={styles.text2}>Siyer ve Sünnetler</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push("../screens/Main/QuranGuide");
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#ff28282f",
                    shadowColor: "#ff2828ff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="scale-balanced"
                  size={24}
                  color="#ff5e5eff"
                />
              </View>
              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>Kur'an Rehberi</Text>
                <Text style={styles.text2}>Konulu Ayetler</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.MainTouch}
              onPress={() => {
                router.push(
                  "../screens/Main/IslamicInformation/IslamicInformation"
                );
              }}
            >
              <View
                style={[
                  {
                    backgroundColor: "#4992ff3f",
                    shadowColor: "#4992ffff",
                  },
                  styles.button,
                ]}
              >
                <IconSymbol
                  family="FontAwesome6"
                  name="graduation-cap"
                  size={24}
                  color="#84b5ffff"
                />
              </View>

              <View style={{ width: "60%" }}>
                <Text style={styles.text1}>İslami Bilgiler</Text>
                <Text style={styles.text2}>Namaz,Abdest...</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={{ width: "50%", height: "100%" }}>
            <TouchableOpacity
              style={[
                styles.MainTouch,
                {
                  flexDirection: "column",
                  paddingVertical: 15,
                  height: 230,
                  justifyContent: "space-between",
                },
              ]}
              onPress={() => {
                router.push("../screens/Main/QiblaCompass");
              }}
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
                      backgroundColor: "#a556ff42",
                      shadowColor: "#a556ffff",
                    },
                    styles.button,
                  ]}
                >
                  <IconSymbol
                    family="FontAwesome6"
                    name="compass"
                    size={24}
                    color="#c796ffff"
                  />
                </View>
                <View style={{ width: "60%" }}>
                  <Text style={styles.text1}>Kıble</Text>
                </View>
              </View>
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <MiniQiblaCompass size={100} color="#6cffceff" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Zikir</Text>
        </View>
        <View
          style={{
            width: "50%",
            height: 200,
            zIndex: -5,
          }}
        >
          <DhikrScreen />
        </View>
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Hadis</Text>
        </View>
        <Hadiths />
        <View
          style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}
        >
          <Text style={styles.text}>Esma-ül Hüsna</Text>
        </View>
        <EsmaUlHusna />
      </SafeAreaView>
    </ScrollView>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  text: {
    color: "white",
    fontFamily: "System",
    fontSize: 12,
    marginBottom: 10,
    fontWeight: "bold",
  },
  text1: { color: "white" },
  text2: { color: "gray" },
  MainTouch: {
    margin: 3,
    flexDirection: "row",
    overflow: "hidden",
    gap: 10,

    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1E293B",
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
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
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,

    elevation: 20,
  },
});
