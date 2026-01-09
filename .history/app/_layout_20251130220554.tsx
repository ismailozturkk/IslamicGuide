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
          headerShown: false,
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      >
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
      </Stack>
      <StatusBar style="light" backgroundColor="#0F172A" />
    </SafeAreaView>
  );
}
