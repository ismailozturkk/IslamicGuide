import PrayerTimeFloatingNotice from "@/components/PrayerTimeFloatingNotice";
import QuranAudioMiniPlayer from "@/components/QuranAudioMiniPlayer";
import { AppProviders } from "@/context/AppProviders";
import { useSettings } from "@/context/SettingsContext";
import { supabase } from "@/database/supabase";
import type { Session } from "@supabase/supabase-js";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import "react-native-reanimated";
import Toast from "react-native-toast-message";
import AnimatedSplashScreen from "./AnimatedSplashScreen";

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(false);
  const { settingsState, loading: settingsLoading } = useSettings();

  // useEffect(() => {
  //   // Uygulama açıldığında kalıcı namaz vakti bildirimini başlat.
  //   // Vakitler AsyncStorage'da varsa anında gösterir,
  //   // yoksa WorshipContext vakit yükledikten sonraki refreshPrayerNotification çağrısıyla güncellenir.
  //   startPrayerNotification();
  // }, []);

  // 🌟 EKSİK OLAN KISIM EKLENDİ
  const [splashDone, setSplashDone] = useState(false);

  const segments = useSegments();
  const router = useRouter();

  const toastConfig: any = {
    error: ({ text1 }: { text1?: string }) => (
      <View style={styles.toastError}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
    warning: ({ text1 }: { text1?: string }) => (
      <View style={styles.toastWarning}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
    success: ({ text1 }: { text1?: string }) => (
      <View style={styles.toastSuccess}>
        <Text allowFontScaling={false} style={styles.toastText}>
          {text1}
        </Text>
      </View>
    ),
  };

  useEffect(() => {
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
        if (event === "SIGNED_OUT") {
          setSession(null);
        } else {
          setSession(newSession);
        }
        setInitialized(true);
      },
    );

    return () => authListener.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    // Oturum ve ayarlar hazır olduktan sonra ilk açılış, auth ve tab akışını yönet.
    if (!initialized || settingsLoading) return;

    const rootSegment = segments[0];
    const isAuthGroup = rootSegment === "(auth)";
    const isOnboarding = rootSegment === "onboarding";

    if (settingsState.isFirstLaunch) {
      if (!isOnboarding) {
        router.replace("/onboarding");
      }
      return;
    }

    if (isOnboarding) {
      router.replace(session ? "/(tabs)/MainScreen" : "/(auth)/LoginScreen");
      return;
    }

    if (!session && !isAuthGroup) {
      router.replace("/(auth)/LoginScreen");
    } else if (session && (isAuthGroup || !rootSegment)) {
      router.replace("/(tabs)/MainScreen");
    }
  }, [
    session,
    initialized,
    settingsLoading,
    settingsState.isFirstLaunch,
    segments,
    router,
  ]);

  return (
    <View style={{ flex: 1 }}>
      {/* ALT KATMAN: Ana Uygulama (Arka planda sessizce yüklenir ve yönlenir) */}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>

      {/* ÜST KATMAN: Animasyon bitene kadar her şeyin üstünü örter */}
      {!splashDone && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 9999 }]}>
          <AnimatedSplashScreen
            isLoaded={initialized && !settingsLoading}
            onFinish={() => setSplashDone(true)}
          />
        </View>
      )}

      <Toast visibilityTime={5000} config={toastConfig} position="top" />
      <PrayerTimeFloatingNotice />
      <QuranAudioMiniPlayer />
      <StatusBar style="light" />
    </View>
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
