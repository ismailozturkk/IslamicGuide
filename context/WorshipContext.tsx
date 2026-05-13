import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { createContext, useContext, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import localAsmaulHusna from "@/json/AsmaulHusna.json";
import { refreshPrayerNotification } from "@/services/NotificationService";
import { supabase } from "@/database/supabase";

async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  const data = await resp.json();
  if (!data?.data?.timings) throw new Error("Namaz vakitleri alınamadı");
  return data.data;
}


const OPENCAGE_API_KEY = "0a7692af344a41c1a57280515cd6a3ab";

async function fetchLocationName(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${OPENCAGE_API_KEY}&language=tr&no_annotations=1&min_confidence=1&limit=1`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (!data?.results?.length) return null;
    const c = data.results[0].components;
    const state = c.state || c.province || "";
    const district = c.state_district || c.county || c.city_district || c.suburb || "";
    if (state && district) return `${state}, ${district}`;
    return state || district || null;
  } catch {
    return null;
  }
}

async function fetchQiblaAngle(lat: number, lng: number) {
  try {
    const response = await fetch(
      `https://api.aladhan.com/v1/qibla/${lat}/${lng}`,
    );
    const json = await response.json();
    if (json?.data?.direction) return json.data.direction;
    return undefined;
  } catch (e) {
    console.log("Kıble açısı alınamadı:", e);
    return undefined;
  }
}

interface PrayerTimesData {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  [key: string]: string;
}

interface DateData {
  readable: string;
  hijri: { date: string; [key: string]: any };
}

interface WorshipHistory {
  [date: string]: number[];
}

interface WorshipState {
  prayerTimes: PrayerTimesData | null;
  prayerDate: DateData | null;
  worshipHistory: WorshipHistory;
  asmaulHusna: any[];
  qiblaAngle?: number;
  lastKnownLocation?: { lat: number; lng: number };
  lastFetchDate?: string;
  locationName?: string | null;
}

interface WorshipContextType {
  worshipState: WorshipState;
  loading: boolean;
  loadPrayerTimes: (
    method?: number,
    coords?: { lat: number; lng: number },
  ) => Promise<void>;
  refreshLocation: (method?: number) => Promise<{ success: boolean; error?: string }>;
  loadAsmaulHusna: (language?: string) => Promise<void>;
  toggleWorship: (date: string, prayerId: number) => Promise<void>;
  markRangeWorship: (dates: string[]) => Promise<void>;
  clearRangeWorship: (dates: string[]) => Promise<void>;
  markVakitRange: (vakitId: number, dates: string[]) => Promise<void>;
  clearVakitRange: (vakitId: number, dates: string[]) => Promise<void>;
  updateWorshipState: (updates: Partial<WorshipState>) => Promise<void>;
}

const DEFAULT_WORSHIP_STATE: WorshipState = {
  prayerTimes: null,
  prayerDate: null,
  worshipHistory: {},
  asmaulHusna: [],
  qiblaAngle: undefined,
  lastKnownLocation: undefined,
  lastFetchDate: undefined,
  locationName: null,
};

const WorshipContext = createContext<WorshipContextType>({
  worshipState: DEFAULT_WORSHIP_STATE,
  loading: true,
  loadPrayerTimes: async () => {},
  refreshLocation: async () => ({ success: false }),
  loadAsmaulHusna: async () => {},
  toggleWorship: async () => {},
  markRangeWorship: async () => {},
  clearRangeWorship: async () => {},
  markVakitRange: async () => {},
  clearVakitRange: async () => {},
  updateWorshipState: async () => {},
});

export const WorshipProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [worshipState, setWorshipState] = useState<WorshipState>(
    DEFAULT_WORSHIP_STATE,
  );
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>("anonymous");

  // userId'yi Supabase'den al
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id || "anonymous");
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id || "anonymous");
    });
    return () => subscription.unsubscribe();
  }, []);

  const historyKey = () => `worship_history_${userId}`;

  // Günlük kontrol
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        setWorshipState((prevState) => {
          const todayStr = new Date().toDateString();
          if (prevState.lastFetchDate && prevState.lastFetchDate !== todayStr) {
            loadPrayerTimes();
          }
          return prevState;
        });
      }
    });
    return () => subscription.remove();
  }, []);

  // Konum takibi (1 km değişim)
  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;
    const startTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      locationSubscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 1000 },
        (location) => {
          const { latitude, longitude } = location.coords;
          loadPrayerTimes(13, { lat: latitude, lng: longitude });
        },
      );
    };
    startTracking();
    return () => {
      if (locationSubscription) locationSubscription.remove();
    };
  }, []);

  // Başlangıçta verileri yükle
  useEffect(() => {
    const loadWorshipData = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem("app_settings");
        // worshipHistory'yi kendi key'inden yükle
        const storedHistory = await AsyncStorage.getItem(historyKey());
        const parsedHistory: WorshipHistory = storedHistory ? JSON.parse(storedHistory) : {};

        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          setWorshipState({
            prayerTimes: parsed.prayerTimes || null,
            prayerDate: parsed.prayerDate || null,
            worshipHistory: parsedHistory,
            asmaulHusna: localAsmaulHusna,
            qiblaAngle: parsed.qiblaAngle,
            lastKnownLocation: parsed.lastKnownLocation,
            lastFetchDate: parsed.lastFetchDate,
            locationName: parsed.locationName ?? null,
          });
        } else {
          setWorshipState((prev) => ({ ...prev, asmaulHusna: localAsmaulHusna, worshipHistory: parsedHistory }));
        }
      } catch (e) {
        console.error("İbadet verileri yüklenemedi:", e);
        setWorshipState((prev) => ({ ...prev, asmaulHusna: localAsmaulHusna }));
      } finally {
        setLoading(false);
      }
    };
    loadWorshipData();
  }, [userId]);

  const updateWorshipState = async (updates: Partial<WorshipState>) => {
    setWorshipState((prev) => {
      const newState = { ...prev, ...updates };

      // worshipHistory'yi ayrı key'e kaydet
      if (updates.worshipHistory !== undefined) {
        AsyncStorage.setItem(historyKey(), JSON.stringify(newState.worshipHistory));
      }

      // Diğer alanları app_settings'e kaydet (worshipHistory hariç)
      const { worshipHistory: _wh, asmaulHusna: _ah, ...settingsFields } = newState;
      AsyncStorage.getItem("app_settings").then((stored) => {
        const currentSettings = stored ? JSON.parse(stored) : {};
        const mergedSettings = { ...currentSettings, ...settingsFields };
        AsyncStorage.setItem("app_settings", JSON.stringify(mergedSettings));
      });
      return newState;
    });
  };

  // Tek vakit toggle
  const toggleWorship = async (date: string, prayerId: number) => {
    const currentHistory = { ...worshipState.worshipHistory };
    const dayData = currentHistory[date] || [];
    const newDayData = dayData.includes(prayerId)
      ? dayData.filter((id) => id !== prayerId)
      : [...dayData, prayerId];
    await updateWorshipState({
      worshipHistory: { ...currentHistory, [date]: newDayData },
    });
  };

  // Verilen günlerin tümünü 5 vakit olarak işaretle
  const markRangeWorship = async (dates: string[]) => {
    const h = { ...worshipState.worshipHistory };
    dates.forEach((d) => {
      h[d] = [0, 1, 2, 3, 4];
    });
    await updateWorshipState({ worshipHistory: h });
  };

  // Verilen günlerin tümünü temizle
  const clearRangeWorship = async (dates: string[]) => {
    const h = { ...worshipState.worshipHistory };
    dates.forEach((d) => {
      delete h[d];
    });
    await updateWorshipState({ worshipHistory: h });
  };

  // Belirli bir vakiti verilen günlerin tümüne işaretle
  const markVakitRange = async (vakitId: number, dates: string[]) => {
    const h = { ...worshipState.worshipHistory };
    dates.forEach((d) => {
      const arr = [...(h[d] || [])];
      if (!arr.includes(vakitId)) arr.push(vakitId);
      h[d] = arr;
    });
    await updateWorshipState({ worshipHistory: h });
  };

  // Belirli bir vakiti verilen günlerin tümünden kaldır
  const clearVakitRange = async (vakitId: number, dates: string[]) => {
    const h = { ...worshipState.worshipHistory };
    dates.forEach((d) => {
      const arr = [...(h[d] || [])];
      const idx = arr.indexOf(vakitId);
      if (idx >= 0) arr.splice(idx, 1);
      h[d] = arr;
    });
    await updateWorshipState({ worshipHistory: h });
  };

  const loadPrayerTimes = async (
    method = 13,
    coords?: { lat: number; lng: number },
  ) => {
    try {
      let latitude, longitude;
      if (coords) {
        latitude = coords.lat;
        longitude = coords.lng;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        const loc = await Location.getCurrentPositionAsync({});
        latitude = loc.coords.latitude;
        longitude = loc.coords.longitude;
      }
      const fetched = await fetchPrayerTimes(latitude, longitude, method);
      const [qibla, locationName] = await Promise.all([
        fetchQiblaAngle(latitude, longitude),
        fetchLocationName(latitude, longitude),
      ]);
      const updates: Partial<WorshipState> = {
        prayerTimes: fetched.timings,
        prayerDate: fetched.date,
        lastKnownLocation: { lat: latitude, lng: longitude },
        lastFetchDate: new Date().toDateString(),
        locationName,
      };
      if (qibla !== undefined) updates.qiblaAngle = qibla;
      await updateWorshipState(updates);
      // Kalıcı bildirimi yeni vakitlerle güncelle
      if (Platform.OS === "android") {
        refreshPrayerNotification().catch(() => {});
      }
    } catch (e) {
      console.log("Namaz vakitleri yüklenemedi:", e);
    }
  };

  const loadAsmaulHusna = async (_language = "tr") => {
    if (worshipState.asmaulHusna.length > 0) return;
    await updateWorshipState({ asmaulHusna: localAsmaulHusna });
  };

  // GPS'den taze konum çekip tüm bağımlı verileri güncelle
  const refreshLocation = async (method = 13): Promise<{ success: boolean; error?: string }> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        return { success: false, error: "Konum izni reddedildi. Lütfen ayarlardan izin verin." };
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = loc.coords;
      await loadPrayerTimes(method, { lat: latitude, lng: longitude });
      return { success: true };
    } catch (e) {
      console.log("Konum güncellenemedi:", e);
      return { success: false, error: "Konum alınamadı. GPS'in açık olduğundan emin olun." };
    }
  };

  return (
    <WorshipContext.Provider
      value={{
        worshipState,
        loading,
        loadPrayerTimes,
        refreshLocation,
        loadAsmaulHusna,
        toggleWorship,
        markRangeWorship,
        clearRangeWorship,
        markVakitRange,
        clearVakitRange,
        updateWorshipState,
      }}
    >
      {children}
    </WorshipContext.Provider>
  );
};

export const useWorship = () => useContext(WorshipContext);
