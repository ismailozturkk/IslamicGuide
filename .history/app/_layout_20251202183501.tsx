import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppProvider } from "../context/AppProvider";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <AppProvider>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AppProvider>
      <StatusBar style="auto" backgroundColor="#0F172A" />
    </SafeAreaView>
  );
}
