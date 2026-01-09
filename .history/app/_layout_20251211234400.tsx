import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
// AppProvider genellikle 'context' klasöründedir, yol düzeltildi:
import { AppSettingsProvider } from "../context/AppProvider";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  return (
    <AppSettingsProvider>
      {/* SafeAreaView kaldırıldı, Stack tüm ekranı kaplamalı */}
      <Stack
        screenOptions={{
          headerShown: false,
          // Geçiş animasyonlarını ve arka planı native hissettirmek için:
          contentStyle: { backgroundColor: "#0F172A" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* index.tsx dosyasını Stack'e açıkça tanıtmaya gerek yok, otomatik algılar */}
      </Stack>
      <StatusBar style="light" backgroundColor="#0F172A" />
    </AppSettingsProvider>
  );
}
