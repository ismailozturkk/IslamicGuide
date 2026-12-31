import ErrorBoundary from "@/components/ErrorBoundary";
import QuranAudioMiniPlayer from "@/components/QuranAudioMiniPlayer";
import { BlurTargetProvider } from "@/components/common/BlurTarget";
import { AppProviders } from "@/context/AppProviders";
import { useAuth } from "@/context/AuthContext";
import { useCustomThemes } from "@/context/CustomThemesContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/hooks/useTheme";
import { updateWidgetTheme, setNotificationOptions } from "@/services/PrayerWidgetService";
import { supabase } from "@/database/supabase";
import {
  initNotificationManager,
  updateNotificationConfig,
} from "@/services/NotificationManager";
import { applyStyleSheetCompat } from "@/utils/styleSheetCompat";
import * as Linking from "expo-linking";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { enableFreeze } from "react-native-screens";
import Toast from "react-native-toast-message";
import AnimatedSplashScreen from "@/components/AnimatedSplashScreen";
import { unregisterBackgroundFetchAsync } from "@/services/BackgroundTaskManager";

applyStyleSheetCompat(StyleSheet);
enableFreeze(true);

export default function RootLayout() {
  return (
    // expo-router artık bu sarmalayıcıyı kendisi eklemiyor; olmazsa alt menüdeki
    // GestureDetector ana ekranı çökertiyor.
    <GestureHandlerRootView style={styles.root}>
      <ErrorBoundary>
        <BlurTargetProvider>
          <AppProviders>
            <RootNavigator />
          </AppProviders>
        </BlurTargetProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { session, ready: initialized } = useAuth();
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  // Widget/bildirim dokunuşuyla istenen, henüz açılmamış ekran
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const { settingsState, loading: settingsLoading } = useSettings();
  const theme = useTheme();
  const { resolvePalette, loading: customThemesLoading } = useCustomThemes();
  const segments = useSegments();
  const router = useRouter();

  // Widget için kullanılacak palet: "ayrı tema" açıksa seçilen widget teması,
  // değilse uygulamanın aktif teması.
  const widgetPalette = settingsState.widgetThemeSeparate
    ? resolvePalette(settingsState.widgetTheme)
    : theme;

  // Widget paleti değişince (uygulama teması ya da ayrı widget teması) güncelle.
  // Native taraf widget'larla birlikte kalıcı bildirimi de yeniden çizer.
  // Ayarlar yüklenmeden yazılmaz: aksi hâlde her açılışta varsayılan mavi tema
  // widget'lara ve bildirime bir anlığına basılıyordu.
  useEffect(() => {
    if (settingsLoading || customThemesLoading) return;
    updateWidgetTheme(widgetPalette).catch(() => {});
  }, [widgetPalette, settingsLoading, customThemesLoading]);

  const routeExternalTarget = useCallback((target: string) => {
    if (target.includes("qibla")) {
      setPendingRoute("/screens/Main/QiblaCompass");
    } else if (target.includes("tesbih")) {
      setPendingRoute("/(tabs)/ToolsScreen");
    } else if (target.includes("prayer-times") || target.includes("prayer_alert")) {
      setPendingRoute("/(tabs)/MainScreen");
    } else if (target.startsWith("reminder")) {
      setPendingRoute("/screens/Main/IslamicCalendar/IslamicCalendar");
    }
  }, []);

  // Hedef, oturum ve ilk açılış akışı bittikten sonra açılır. Aksi hâlde uygulama
  // kapalıyken gelen dokunuş, giriş yönlendirmesi tarafından eziliyordu.
  const rootSegment = segments[0] as string | undefined;
  useEffect(() => {
    if (!pendingRoute || !session || settingsLoading) return;
    if (!rootSegment || rootSegment === "(auth)" || rootSegment === "onboarding") return;
    setPendingRoute(null);
    if (!pendingRoute.startsWith("/(tabs)")) router.navigate(pendingRoute as any);
    else if (rootSegment === "(tabs)") router.navigate(pendingRoute as any);
    else router.dismissTo(pendingRoute as any); // ikinci bir sekme yığını açma
  }, [pendingRoute, session, settingsLoading, rootSegment, router]);

  const handleExternalUrl = useCallback(async (url: string) => {
    const rawParams = url.includes("#")
      ? url.slice(url.indexOf("#") + 1)
      : url.includes("?")
        ? url.slice(url.indexOf("?") + 1)
        : "";
    const params = Object.fromEntries(
      rawParams.split("&").filter(Boolean).map((part) => {
        const [key, ...rest] = part.split("=");
        try {
          return [decodeURIComponent(key), decodeURIComponent(rest.join("="))];
        } catch {
          return [key, rest.join("=")];
        }
      }),
    );

    if (
      params.type === "recovery" &&
      params.access_token &&
      params.refresh_token
    ) {
      setIsPasswordRecovery(true);
      const { error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });
      if (error) {
        setIsPasswordRecovery(false);
        console.error("[Auth] Şifre yenileme bağlantısı açılamadı:", error);
        return;
      }
      router.replace("/(auth)/ForgotPaswordScreen");
      return;
    }

    routeExternalTarget(url);
  }, [routeExternalTarget, router]);

  // Bildirim izni, kullanıcı karşılamayı bitirip oturum açtıktan sonra istenir;
  // aksi halde izin penceresi açılış animasyonunun üstüne çıkıyordu.
  const canAskNotifications =
    initialized && !settingsLoading && !settingsState.isFirstLaunch && !!session;

  useEffect(() => {
    if (!canAskNotifications) return;
    initNotificationManager(undefined, (type) => {
      routeExternalTarget(type);
    }).catch((e) =>
      console.error("[Notifications] init error:", e),
    );
  }, [canAskNotifications, routeExternalTarget]);

  useEffect(() => {
    // Eski Expo BackgroundFetch görevi güvenilir günlük çalışma garantisi
    // vermediği için native WorkManager takvim yenilemesine geçildi.
    unregisterBackgroundFetchAsync();
  }, []);

  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleExternalUrl(url).catch((error) =>
        console.error("[Linking] Bağlantı işlenemedi:", error),
      );
    });

    Linking.getInitialURL().then((url) => {
      if (url) return handleExternalUrl(url);
    }).catch(() => {});

    return () => subscription.remove();
  }, [handleExternalUrl]);

  useEffect(() => {
    if (settingsLoading) return;
    updateNotificationConfig({
      persistentEnabled: settingsState.notifPersistentEnabled,
      prayerAlertEnabled: settingsState.notifAlertEnabled,
      prayerAlertMinutesBefore: settingsState.notifAlertMinutesBefore,
    }).catch(() => {});
  }, [
    settingsLoading,
    settingsState.notifPersistentEnabled,
    settingsState.notifAlertEnabled,
    settingsState.notifAlertMinutesBefore,
  ]);

  // Kalıcı bildirim görünüm seçeneklerini native'e ilet (uygulama açılışında ve
  // ayar değiştikçe), kullanıcı ayar ekranını hiç açmasa bile native senkron kalsın.
  useEffect(() => {
    if (settingsLoading) return;
    setNotificationOptions({
      showChronometer: settingsState.notifShowChronometer,
      showProgress: settingsState.notifShowProgress,
      showSchedule: settingsState.notifShowSchedule,
      showLocationDate: settingsState.notifShowLocationDate,
      accentMode: settingsState.notifAccentMode,
    }).catch(() => {});
  }, [
    settingsLoading,
    settingsState.notifShowChronometer,
    settingsState.notifShowProgress,
    settingsState.notifShowSchedule,
    settingsState.notifShowLocationDate,
    settingsState.notifAccentMode,
  ]);

  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setIsPasswordRecovery(false);
      else if (event === "PASSWORD_RECOVERY") setIsPasswordRecovery(true);
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Oturum ve ayarlar hazır olduktan sonra ilk açılış, auth ve tab akışını yönet.
    if (!initialized || settingsLoading) return;

    const rootSegment = segments[0];
    const isAuthGroup = rootSegment === "(auth)";
    const isOnboarding = rootSegment === "onboarding";
    const isRecoveryScreen =
      isAuthGroup && String(segments[1]) === "ForgotPaswordScreen";

    if (isPasswordRecovery) {
      if (!isRecoveryScreen) {
        router.replace("/(auth)/ForgotPaswordScreen");
      }
      return;
    }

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
    isPasswordRecovery,
    segments,
    router,
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      {/* ALT KATMAN: Ana Uygulama (Arka planda sessizce yüklenir ve yönlenir) */}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.ui.level1 },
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

      <Toast visibilityTime={5000} config={TOAST_CONFIG} position="top" />
      <QuranAudioMiniPlayer />
      <StatusBar style={theme.statusBar} />
    </View>
  );
}

type ToastTexts = { text1?: string; text2?: string };

const renderToast = (container: ViewStyle, { text1, text2 }: ToastTexts) => (
  <View style={container} accessibilityRole="alert">
    <Text allowFontScaling={false} style={styles.toastText}>
      {text1}
    </Text>
    {!!text2 && (
      <Text allowFontScaling={false} style={styles.toastDetail}>
        {text2}
      </Text>
    )}
  </View>
);

// Not: text2 önceden hiç gösterilmiyordu; hata ayrıntıları kullanıcıya ulaşmıyordu.
const TOAST_CONFIG = {
  error: (props: ToastTexts) => renderToast(styles.toastError, props),
  warning: (props: ToastTexts) => renderToast(styles.toastWarning, props),
  success: (props: ToastTexts) => renderToast(styles.toastSuccess, props),
  info: (props: ToastTexts) => renderToast(styles.toastWarning, props),
};

const styles = StyleSheet.create({
  root: { flex: 1 },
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
  toastDetail: {
    color: "black",
    fontSize: 13,
    marginTop: 3,
    textAlign: "center",
  },
});
