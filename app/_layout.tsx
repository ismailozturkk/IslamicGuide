import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import "react-native-reanimated";

import { AppProviders } from "@/context/AppProviders";
import { supabase } from "@/database/supabase";
// TextInput import edildi
import { StyleSheet, Text, View } from "react-native";
import Toast from "react-native-toast-message";

export default function RootLayout() {
  const [session, setSession] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  const toastConfig = {
    error: ({ text1, props }) => (
      <View style={styles.toastError}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
    warning: ({ text1, props }) => (
      <View style={styles.toastWarning}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
    success: ({ text1, props }) => (
      <View style={styles.toastSuccess}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
  };

  useEffect(() => {
    // Mevcut oturumu en başta bir kez kontrol et (ÖNEMLİ)
    const initializeAuth = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      setSession(currentSession);
      setInitialized(true);
    };

    initializeAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        console.log("Auth Event:", event); // Hangi olayın tetiklendiğini gör (SIGNED_OUT vb.)
        setSession(newSession);
        setInitialized(true);
      },
    );

    return () => authListener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!initialized) return;

    const rootSegment = segments[0];

    // ÖNEMLİ: rootSegment undefined veya null ise ana dizindeyiz demektir
    const isAuthGroup = rootSegment === "(auth)";

    if (!session && !isAuthGroup) {
      // Oturum yok ve dışarıdaysa -> Giriş ekranına
      console.log("Yönlendiriliyor: Login");
      router.replace("/(auth)/LoginScreen");
    } else if (session && (isAuthGroup || !rootSegment)) {
      // Oturum VAR ve YA auth içindeyse YA DA uygulama yeni açılmış segmentler boşsa -> Ana ekrana
      console.log("Yönlendiriliyor: MainScreen");
      router.replace("/(tabs)/MainScreen");
    }
  }, [session, initialized, segments]);

  return (
    <AppProviders>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <Toast visibilityTime={5000} config={toastConfig} position="top" />
      <StatusBar style="light" />
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  toastError: {
    top: -50,
    width: "100%",
    backgroundColor: "rgba(255, 50, 50,1)",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 10,
  },
  toastWarning: {
    top: -50,
    width: "100%",
    backgroundColor: "rgb(255, 124, 37)",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 10,
  },
  toastSuccess: {
    top: -50,
    width: "100%",
    backgroundColor: "rgb(100, 255, 100)",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 10,
  },
  toastText: {
    color: "black",
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
  },
});
