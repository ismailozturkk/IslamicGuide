import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

// -----------------------------------------------------
// 1. Tip Tanımlamaları
// -----------------------------------------------------
interface AppSettings {
  calculationMethod: number; // Örn: 13 (Diyanet)
  theme: "light" | "dark";
  isFirstLaunch: boolean;

  // Pusula - Kıble
  qiblaAngle?: number;
  lastKnownLocation?: {
    lat: number;
    lng: number;
  };
}

interface AppContextType {
  settings: AppSettings;
  loading: boolean;

  updateSetting: (key: keyof AppSettings, value: any) => Promise<void>;

  // Ek: Hadis gösterimi seçimi
  selectionHadiths: boolean;
  setSelectionHadiths: React.Dispatch<React.SetStateAction<boolean>>;
}

// -----------------------------------------------------
// 2. Varsayılan Değerler
// -----------------------------------------------------
const DEFAULT_SETTINGS: AppSettings = {
  calculationMethod: 13,
  theme: "dark",
  isFirstLaunch: true,
  qiblaAngle: undefined,
  lastKnownLocation: undefined,
};

// AsyncStorage anahtarımız
const STORAGE_KEY = "app_settings";

// -----------------------------------------------------
// 3. Context Oluşturma
// -----------------------------------------------------
const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  updateSetting: async () => {},
  selectionHadiths: true,
  setSelectionHadiths: () => {},
});

// -----------------------------------------------------
// 4. Provider Bileşeni
// -----------------------------------------------------
export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // Hadis seçimi — ayrı state olarak tutuyoruz
  const [selectionHadiths, setSelectionHadiths] = useState(true);

  // İlk açılışta ayarları yükle
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);

        // DEFAULT'i koruyarak eksik key’leri tamamla
        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsed,
        });
      }
    } catch (err) {
      console.error("Ayarlar yüklenemedi:", err);
    } finally {
      setLoading(false);
    }
  };

  // Ayar güncelleme — tip güvenliği ile
  const updateSetting = async (key: keyof AppSettings, value: any) => {
    setSettings((prev) => {
      const newSettings = { ...prev, [key]: value };

      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings)).catch(
        (err) => console.error("Ayar kaydedilemedi:", err)
      );

      return newSettings;
    });
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        loading,
        updateSetting,
        selectionHadiths,
        setSelectionHadiths,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

// -----------------------------------------------------
// 5. Custom Hook
// -----------------------------------------------------
export const useAppConfig = () => useContext(AppContext);

// Expo Router uyarısını gidermek için default export
export default AppProvider;
