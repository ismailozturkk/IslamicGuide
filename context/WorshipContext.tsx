import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import React, { createContext, useContext, useEffect, useState } from "react";

// --- API YARDIMCI FONKSİYONLARI ---
async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  const data = await resp.json();
  if (!data?.data?.timings) throw new Error("Namaz vakitleri alınamadı");
  return data.data;
}

const fetchAsmaulHusna = async (lang: string) => {
  try {
    const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";
    const url = `https://islamicapi.com/api/v1/asma-ul-husna/?language=${lang}&=${apiKey}`;
    const response = await fetch(url);
    const json = await response.json();
    if (json?.data?.names) return json.data.names;
    return [];
  } catch (e) {
    console.log("Esmaül Hüsna alınamadı:", e);
    return [];
  }
};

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

// ------------------ TİPLER ------------------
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
}

interface WorshipContextType {
  worshipState: WorshipState;
  loading: boolean;
  loadPrayerTimes: (method?: number) => Promise<void>;
  loadAsmaulHusna: (language?: string) => Promise<void>;
  toggleWorship: (date: string, prayerId: number) => Promise<void>;
}

const DEFAULT_WORSHIP_STATE: WorshipState = {
  prayerTimes: null,
  prayerDate: null,
  worshipHistory: {},
  asmaulHusna: [],
  qiblaAngle: undefined,
  lastKnownLocation: undefined,
};

// ------------------ CONTEXT ------------------
const WorshipContext = createContext<WorshipContextType>({
  worshipState: DEFAULT_WORSHIP_STATE,
  loading: true,
  loadPrayerTimes: async () => {},
  loadAsmaulHusna: async () => {},
  toggleWorship: async () => {},
});

// ------------------ PROVIDER ------------------
export const WorshipProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [worshipState, setWorshipState] = useState<WorshipState>(
    DEFAULT_WORSHIP_STATE,
  );
  const [loading, setLoading] = useState(true);

  // --- BAŞLANGIÇTA VERİLERİ YÜKLE ---
  useEffect(() => {
    const loadWorshipData = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem("app_settings");
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          setWorshipState({
            prayerTimes: parsed.prayerTimes || null,
            prayerDate: parsed.prayerDate || null,
            worshipHistory: parsed.worshipHistory || {},
            asmaulHusna: parsed.asmaulHusna || [],
            qiblaAngle: parsed.qiblaAngle,
            lastKnownLocation: parsed.lastKnownLocation,
          });
        }
      } catch (e) {
        console.error("İbadet verileri yüklenemedi:", e);
      } finally {
        setLoading(false);
      }
    };
    loadWorshipData();
  }, []);

  // --- DURUM GÜNCELLEME VE KAYDETME YARDIMCISI ---
  const updateWorshipState = async (updates: Partial<WorshipState>) => {
    setWorshipState((prev) => {
      const newState = { ...prev, ...updates };

      // Verileri ana app_settings'e yazıyoruz ki eski yapı bozulmasın
      AsyncStorage.getItem("app_settings").then((stored) => {
        const currentSettings = stored ? JSON.parse(stored) : {};
        const mergedSettings = { ...currentSettings, ...newState };
        AsyncStorage.setItem("app_settings", JSON.stringify(mergedSettings));
      });

      return newState;
    });
  };

  // --- FONKSİYONLAR ---
  const toggleWorship = async (date: string, prayerId: number) => {
    const currentHistory = { ...worshipState.worshipHistory };
    const dayData = currentHistory[date] || [];
    let newDayData;

    if (dayData.includes(prayerId)) {
      newDayData = dayData.filter((id) => id !== prayerId);
    } else {
      newDayData = [...dayData, prayerId];
    }

    const newHistory = { ...currentHistory, [date]: newDayData };
    await updateWorshipState({ worshipHistory: newHistory });
  };

  const loadPrayerTimes = async (method = 13) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      const fetched = await fetchPrayerTimes(latitude, longitude, method);
      const qibla = await fetchQiblaAngle(latitude, longitude);

      await updateWorshipState({
        prayerTimes: fetched.timings,
        prayerDate: fetched.date,
        lastKnownLocation: { lat: latitude, lng: longitude },
        qiblaAngle: qibla !== undefined ? qibla : worshipState.qiblaAngle,
      });
    } catch (e) {
      console.log("Namaz vakitleri yüklenemedi:", e);
    }
  };

  const loadAsmaulHusna = async (language = "tr") => {
    if (worshipState.asmaulHusna.length > 0) return; // Zaten varsa tekrar çekme
    const names = await fetchAsmaulHusna(language);
    await updateWorshipState({ asmaulHusna: names });
  };

  return (
    <WorshipContext.Provider
      value={{
        worshipState,
        loading,
        loadPrayerTimes,
        loadAsmaulHusna,
        toggleWorship,
      }}
    >
      {children}
    </WorshipContext.Provider>
  );
};

export const useWorship = () => useContext(WorshipContext);
