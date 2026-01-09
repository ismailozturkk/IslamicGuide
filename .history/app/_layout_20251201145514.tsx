import AssistantSheet from "@/components/AssistantSheet";
import FloatingAssistant from "@/components/FloatingAssistant";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
      {/* FAB: tüm tab ekranlarında görünsün */}
      <FloatingAssistant onPress={() => setAssistantOpen(true)} />

      {/* Alttan kayan asistan paneli */}
      <AssistantSheet
        visible={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
      <StatusBar style="light" backgroundColor="#0F172A" />
    </SafeAreaView>
  );
}
