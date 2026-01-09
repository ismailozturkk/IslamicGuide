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

// YENİ EKLENEN TİP: İbadet Geçmişi (Tarih -> Vakit ID'leri listesi)
interface WorshipHistory {
  [date: string]: number[]; // Örn: { "2025-12-14": [0, 1, 4] }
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

  // YENİ EKLENEN AYAR
  worshipHistory: WorshipHistory;
}

interface AppContextType {
  settings: AppSettings;
  loading: boolean;
  updateSetting: (key: keyof AppSettings, value: any) => Promise<void>;
  // Yardımcı fonksiyon: Belirli bir tarihteki vakti toggle eder
  toggleWorship: (date: string, prayerId: number) => Promise<void>;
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

  worshipHistory: {}, // Varsayılan boş geçmiş
};

// ------------------ CONTEXT ------------------

const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  updateSetting: async () => {},
  toggleWorship: async () => {},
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
        // Mevcut ayarları yükle ama eksik alanları DEFAULT ile doldur
        setSettings((prev) => ({ ...prev, ...JSON.parse(stored) }));
      }
    } catch (e) {
      console.log("Ayarlar yüklenemedi:", e);
    }
  };

  // ------------------ Ayar güncelle ------------------

  const updateSetting = async (key: keyof AppSettings, value: any) => {
    setSettings((prev) => {
      const newSettings = { ...prev, [key]: value };
      // State'i güncelle ve asenkron olarak kaydet (await beklemeden)
      AsyncStorage.setItem("app_settings", JSON.stringify(newSettings));

      if (key === "language") {
        fetchAsmaulHusna(value).then((names) =>
          setSettings((s) => ({ ...s, asmaulHusna: names }))
        );
      }

      return newSettings;
    });
  };

  // ------------------ İbadet Takip Mantığı (YENİ) ------------------

  const toggleWorship = async (date: string, prayerId: number) => {
    setSettings((prev) => {
      const currentHistory = { ...prev.worshipHistory };
      const dayData = currentHistory[date] || [];

      let newDayData;
      if (dayData.includes(prayerId)) {
        // Varsa çıkar (Silme)
        newDayData = dayData.filter((id) => id !== prayerId);
      } else {
        // Yoksa ekle (Ekleme)
        newDayData = [...dayData, prayerId];
      }

      // Geçmişi güncelle
      const newHistory = { ...currentHistory, [date]: newDayData };
      const newSettings = { ...prev, worshipHistory: newHistory };

      // Kaydet
      AsyncStorage.setItem("app_settings", JSON.stringify(newSettings));

      return newSettings;
    });
  };

  // ------------------ Namaz vakitleri ve Qibla ------------------

  const loadPrayerTimes = async () => {
    try {
      // Daha önce alınmışsa ve tarih bugüne aitse tekrar istek atma (Optimizasyon)
      // Ancak kullanıcı konumu değişmiş olabilir, o yüzden şimdilik her açılışta alıyoruz.
      // İsterseniz burada bir "LastUpdated" kontrolü yapılabilir.

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      const fetched = await fetchPrayerTimes(
        latitude,
        longitude,
        settings.calculationMethod
      );

      // Toplu güncelleme yaparak render sayısını azaltabiliriz ama şimdilik bu yapı okunaklı.
      await updateSetting("prayerTimes", fetched.timings);
      await updateSetting("prayerDate", fetched.date);
      await updateSetting("lastKnownLocation", {
        lat: latitude,
        lng: longitude,
      });

      const qibla = await fetchQiblaAngle(latitude, longitude);
      if (qibla !== undefined) await updateSetting("qiblaAngle", qibla);
    } catch (e) {
      console.log("Namaz vakitleri yüklenemedi:", e);
    }
  };

  const loadAsmaulHusna = async () => {
    // Eğer zaten doluysa tekrar çekme (Optimizasyon)
    if (settings.asmaulHusna.length > 0) return;

    const names = await fetchAsmaulHusna(settings.language);
    await updateSetting("asmaulHusna", names);
  };

  const loadHadiths = async () => {
    await updateSetting("selectionHadiths", true);
  };

  // ------------------ İlk açılış ------------------

  useEffect(() => {
    const init = async () => {
      await loadSettings(); // Önce ayarları (ve kayıtlı geçmişi) yükle
      // Diğerleri zaten arka planda çalışabilir veya settings yüklendikten sonra tetiklenebilir
      // Buradaki await sıralaması önemli değil ama settings'in dolmasını beklemek daha güvenli.

      setLoading(false);

      // API çağrılarını loading bittikten sonra da yapabiliriz veya paralel
      loadAsmaulHusna();
      loadPrayerTimes();
      loadHadiths();
    };
    init();
  }, []);

  return (
    <AppContext.Provider
      value={{ settings, loading, updateSetting, toggleWorship }}
    >
      {children}
    </AppContext.Provider>
  );
};

// ------------------ HOOK ------------------

export const useAppConfig = () => useContext(AppContext);

export default AppProvider;
