import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import MainScreen from "./(tabs)/MainScreen";
import ProfilScreen from "./(tabs)/ProfilScreen";
import Quran from "./(tabs)/Quran";
import EsmaUlHusna from "./screens/EsmaUlHusna";
import Hadiths from "./screens/Hadiths";
import PrayerTimes from "./screens/PrayerTimes";
import QiblaCompass from "./screens/QiblaCompass";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0F172A" },
          headerTintColor: "white",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="MainScreen" initialParams={MainScreen} />
        <Stack.Screen name="Quran" initialParams={Quran} />
        <Stack.Screen name="ProfilScreen" initialParams={ProfilScreen} />
        <Stack.Screen name="EsmaUlHusna" initialParams={EsmaUlHusna} />
        <Stack.Screen name="Hadiths" initialParams={Hadiths} />
        <Stack.Screen name="PrayerTimes" initialParams={PrayerTimes} />
        <Stack.Screen name="QiblaCompass" initialParams={QiblaCompass} />{" "}
        {/*
        <Stack.Screen name="SettingsScreen" />
        <Stack.Screen name="SajdaTimes" />
        <Stack.Screen name="TasbeehCounter" />
        <Stack.Screen name="IslamicCalendar" />
        */}
      </Stack>
      <StatusBar style="auto" backgroundColor="#0F172A" />
    </SafeAreaView>
  );
}
