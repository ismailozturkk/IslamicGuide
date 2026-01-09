import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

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
        {/* 
        <Stack.Screen name="MainScreen" />
        <Stack.Screen name="Quran" />
        <Stack.Screen name="ProfilScreen" />
        <Stack.Screen name="SettingsScreen" />
        <Stack.Screen name="EsmaUlHusna" />
        <Stack.Screen name="adiths" />
        <Stack.Screen name="PrayerTimes" />
        <Stack.Screen name="QiblaCompass" />
        <Stack.Screen name="SajdaTimes" />
        <Stack.Screen name="TasbeehCounter" />
        <Stack.Screen name="IslamicCalendar" />
        */}
      </Stack>
      <StatusBar style="auto" backgroundColor="#0F172A" />
    </SafeAreaView>
  );
}
