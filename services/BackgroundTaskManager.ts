import * as TaskManager from "expo-task-manager";
import * as BackgroundFetch from "expo-background-fetch";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchPrayerTimes, fetchLocationName } from "@/services/prayerApi";
import { onPrayerTimesLoaded } from "@/services/NotificationManager";
import { mergeAppSettings } from "@/utils/appSettingsStorage";

export const PRAYER_BACKGROUND_FETCH_TASK = "prayer-background-fetch-task";

// Arka planda çalışacak görev tanımı
TaskManager.defineTask(PRAYER_BACKGROUND_FETCH_TASK, async () => {
  try {
    const settingsStr = await AsyncStorage.getItem("app_settings");
    if (!settingsStr) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const appSettings = JSON.parse(settingsStr);
    let lat = appSettings.lastKnownLocation?.lat ?? appSettings.location?.latitude;
    let lng = appSettings.lastKnownLocation?.lng ?? appSettings.location?.longitude;
    let updatedLocationName: string | undefined;

    // 1. Yeni konumu arka planda çekmeyi dene (İzin varsa)
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === "granted") {
        // Arka planda çalışırken getForegroundPermissionsAsync "granted" olsa bile OS kısıtlayabilir.
        // Bu nedenle timeout vererek deniyoruz, başarısız olursa kayıtlı konumdan devam edeceğiz.
        const location = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
            mayShowUserSettingsDialog: false,
          }),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Location timeout")), 10000))
        ]) as Location.LocationObject;

        if (location && location.coords) {
          lat = location.coords.latitude;
          lng = location.coords.longitude;

          // Konum ismi güncelle
          const locName = await fetchLocationName(lat, lng);
          if (locName) {
            updatedLocationName = locName;
          }
        }
      }
    } catch (e) {
      if (__DEV__) console.log("Arka planda GPS alınamadı, son konum kullanılacak", e);
    }

    if (lat == null || lng == null) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    // 2. Yeni namaz vakitlerini API'den çek
    const method = appSettings.resolvedCalculationMethod ?? appSettings.calculationMethod ?? 13;
    const newTimesData = await fetchPrayerTimes(lat, lng, method);

    if (newTimesData && newTimesData.timings) {
      // 3. AsyncStorage'i atomik olarak mergeAppSettings ile güncelle
      const updates: Record<string, unknown> = {
        prayerTimes: newTimesData.timings,
        prayerDate: newTimesData.date,
        lastKnownLocation: { lat, lng },
        lastFetchDate: new Date().toDateString(),
      };
      if (updatedLocationName) {
        updates.locationName = updatedLocationName;
      }
      await mergeAppSettings(updates);

      // 4. Bildirimleri (Kalıcı ve hatırlatıcıları) yeniden programla
      await onPrayerTimesLoaded(newTimesData.timings);

      return BackgroundFetch.BackgroundFetchResult.NewData;
    }

    return BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (error) {
    console.error("Background Fetch Error:", error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/**
 * Görevi sisteme kaydeder. Uygulama başlatıldığında çağrılmalıdır.
 */
export async function registerBackgroundFetchAsync() {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(PRAYER_BACKGROUND_FETCH_TASK);
    if (!isRegistered) {
      await BackgroundFetch.registerTaskAsync(PRAYER_BACKGROUND_FETCH_TASK, {
        minimumInterval: 60 * 60, // Minimum 1 saat (saniye cinsinden)
        stopOnTerminate: false,   // Uygulama kapatıldığında çalışmaya devam etmeye çalış (Android)
        startOnBoot: true,        // Telefon yeniden başladığında tetikle (Android)
      });
      if (__DEV__) console.log("Background fetch registered.");
    }
  } catch (err) {
    console.warn("Background fetch register failed:", err);
  }
}

export async function unregisterBackgroundFetchAsync() {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(PRAYER_BACKGROUND_FETCH_TASK);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(PRAYER_BACKGROUND_FETCH_TASK);
    }
  } catch (err) {}
}
