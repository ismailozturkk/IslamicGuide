import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import React, { createContext, useContext, useEffect, useState } from "react";

// ------------------ TIPLER ------------------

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
  hijri: {
    date: string;
    [key: string]: any;
  };
}

interface AppSettings {
  calculationMethod: number;
  theme: "light" | "dark";
  isFirstLaunch: boolean;

  qiblaAngle?: number;
  lastKnownLocation?: { lat: number; lng: number };

  language: "tr" | "ar" | "en";
  asmaulHusna: any[];

  selectionHadiths: boolean;

  prayerTimes: PrayerTimesData | null;
  prayerDate: DateData | null;
}

interface AppContextType {
  settings: AppSettings;
  loading: boolean;
  updateSetting: (key: keyof AppSettings, value: any) => Promise<void>;
}

// ------------------ DEFAULT SETTINGS ------------------

const DEFAULT_SETTINGS: AppSettings = {
  calculationMethod: 13,
  theme: "dark",
  isFirstLaunch: true,
  qiblaAngle: undefined,
  lastKnownLocation: undefined,

  language: "tr",
  asmaulHusna: [],

  selectionHadiths: true,

  prayerTimes: null,
  prayerDate: null,
};

// ------------------ CONTEXT ------------------

const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  updateSetting: async () => {},
});

// ------------------ API FONKSIYONLARI ------------------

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
    const url = `https://islamicapi.com/api/v1/asma-ul-husna/?language=${lang}&api_key=${apiKey}`;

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
      `https://api.aladhan.com/v1/qibla/${lat}/${lng}`
    );
    const json = await response.json();
    if (json?.data?.direction) return json.data.direction;
    return undefined;
  } catch (e) {
    console.log("Kıble açısı alınamadı:", e);
    return undefined;
  }
}

// ------------------ PROVIDER ------------------

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // ------------------ Ayarları yükle ------------------

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem("app_settings");
      if (stored) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
      }
    } catch (e) {
      console.log("Ayarlar yüklenemedi:", e);
    }
  };

  // ------------------ Ayar güncelle ------------------

  const updateSetting = async (key: keyof AppSettings, value: any) => {
    setSettings((prev) => {
      const newSettings = { ...prev, [key]: value };
      AsyncStorage.setItem("app_settings", JSON.stringify(newSettings));

      // Eğer dil değiştiyse Esmaül Hüsna'yı tekrar çek
      if (key === "language") {
        fetchAsmaulHusna(value).then((names) =>
          setSettings((s) => ({ ...s, asmaulHusna: names }))
        );
      }

      return newSettings;
    });
  };

  // ------------------ Namaz vakitleri ve Qibla ------------------

  const loadPrayerTimes = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      const fetched = await fetchPrayerTimes(
        latitude,
        longitude,
        settings.calculationMethod
      );
      await updateSetting("prayerTimes", fetched.timings);
      await updateSetting("prayerDate", fetched.date);
      await updateSetting("lastKnownLocation", {
        lat: latitude,
        lng: longitude,
      });

      // Qibla açısını da hemen çek ve kaydet
      const qibla = await fetchQiblaAngle(latitude, longitude);
      if (qibla !== undefined) await updateSetting("qiblaAngle", qibla);
    } catch (e) {
      console.log("Namaz vakitleri yüklenemedi:", e);
    }
  };

  // ------------------ Esmaül Hüsna ------------------

  const loadAsmaulHusna = async () => {
    const names = await fetchAsmaulHusna(settings.language);
    await updateSetting("asmaulHusna", names);
  };

  // ------------------ Hadis ------------------

  const loadHadiths = async () => {
    await updateSetting("selectionHadiths", true);
  };

  // ------------------ İlk açılış ------------------

  useEffect(() => {
    const init = async () => {
      await loadSettings();
      await loadAsmaulHusna();
      await loadPrayerTimes();
      await loadHadiths();
      setLoading(false);
    };
    init();
  }, []);

  return (
    <AppContext.Provider value={{ settings, loading, updateSetting }}>
      {children}
    </AppContext.Provider>
  );
};

// ------------------ HOOK ------------------

export const useAppConfig = () => useContext(AppContext);

export default AppProvider;
