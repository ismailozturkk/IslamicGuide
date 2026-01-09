import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import PrayerTimes from "../screens/PrayerTimes";

const MainScreen = () => {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#0F172A",
      }}
    >
      <View>
        <Text>Namaz Vakitleri</Text>
      </View>
      <PrayerTimes />
      <View>
        <Text style={styles.text}>Hızlı menü</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/HzMuhammetLife");
          }}
        >
          <View
            style={{
              width: 50,
              height: 50,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#3aff4a2c",
              padding: 10,
              borderRadius: 15,
              shadowColor: "#3aff4aff",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 20,
            }}
          >
            <FontAwesome6 name="newspaper" size={24} color="#68ff54ff" />
          </View>
          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>Hz Muhammet (s.a.v) 'in Hayatı</Text>
            <Text style={styles.text2}>Siyer ve Sünnetler</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/QuranGuide");
          }}
        >
          <View
            style={{
              width: 50,
              height: 50,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#ff28282f",
              padding: 10,
              borderRadius: 15,
              shadowColor: "#ff2828ff",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 20,
            }}
          >
            <FontAwesome6 name="scale-balanced" size={24} color="#ff5e5eff" />
          </View>
          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>Kur'an Rehberi</Text>
            <Text style={styles.text2}>Konulu Ayetler</Text>
          </View>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/IslamicInformation");
          }}
        >
          <View
            style={{
              width: 50,
              height: 50,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#4992ff3f",
              padding: 10,
              borderRadius: 15,
              shadowColor: "#4992ffff",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 20,
            }}
          >
            <FontAwesome6 name="graduation-cap" size={24} color="#84b5ffff" />
          </View>

          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>İslami Bilgiler</Text>
            <Text style={styles.text2}>Namaz,Abdest...</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.MainTouch, { flexDirection: "column" }]}
          onPress={() => {
            router.push("/screens/Main/QiblaCompass");
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 50,
                height: 50,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#a556ff42",
                padding: 10,
                borderRadius: 15,
                shadowColor: "#a556ffff",
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,

                elevation: 20,
              }}
            >
              <FontAwesome6 name="compass" size={24} color="#c796ffff" />
            </View>
            <View style={{ width: "60%" }}>
              <Text style={styles.text1}>Kıble</Text>
            </View>
          </View>
          <View></View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  text: { color: "white" },
  text1: { color: "white" },
  text2: { color: "gray" },
  MainTouch: {
    margin: 3,
    flexDirection: "row",
    overflow: "hidden",
    gap: 10,
    width: "45%",
    height: 100,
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
    backgroundColor: "#3aff4a2c",
    padding: 10,
    borderRadius: 15,
    shadowColor: "#3aff4aff",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,

    elevation: 20,
  },
});
