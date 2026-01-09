import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

// 1. Tip Tanımlamaları
interface AppSettings {
  calculationMethod: number; // Örn: 13 (Diyanet)
  theme: "light" | "dark";
  isFirstLaunch: boolean;
  // Pusula için yeni eklenen alanlar:
  qiblaAngle?: number;
  lastKnownLocation?: { lat: number; lng: number };
}

interface AppContextType {
  settings: AppSettings;
  loading: boolean;
  updateSetting: (key: keyof AppSettings, value: any) => Promise<void>;
}

// Varsayılan Değerler
const DEFAULT_SETTINGS: AppSettings = {
  calculationMethod: 13, // Diyanet varsayılan
  theme: "dark",
  isFirstLaunch: true,
  qiblaAngle: undefined,
  lastKnownLocation: undefined,
};

// 2. Context Oluşturma
const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  loading: true,
  updateSetting: async () => {},
});

// 3. Provider Bileşeni
export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [selectionHadiths, setSelectionHadiths] = useState(false);
  // Uygulama açılışında verileri bir kez yükle
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const storedSettings = await AsyncStorage.getItem("app_settings");
      if (storedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(storedSettings) });
      }
    } catch (e) {
      console.error("Ayarlar yüklenemedi", e);
    } finally {
      setLoading(false);
    }
  };

  // Ayar güncelleme fonksiyonu (Daha güvenli state güncellemesi)
  const updateSetting = async (key: keyof AppSettings, value: any) => {
    setSettings((prevSettings) => {
      const newSettings = { ...prevSettings, [key]: value };
      // State güncellenirken depolamaya da asenkron olarak yaz
      AsyncStorage.setItem("app_settings", JSON.stringify(newSettings)).catch(
        (e) => console.error("Ayar kaydedilemedi:", e)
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

// 4. Custom Hook (Kolay erişim için)
export const useAppConfig = () => useContext(AppContext);

// Expo Router uyarısını gidermek için default export eklendi
export default AppProvider;
