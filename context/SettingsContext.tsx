import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { ThemeType } from "@/theme/Theme";

// ------------------ TİPLER ------------------
interface SettingsState {
  calculationMethod: number;
  theme: ThemeType;
  isFirstLaunch: boolean;
  language: "tr" | "en" | "ar" | "id" | "ur" | "bn" | "fa" | "fr";
  selectionHadiths: boolean;
  showKazaNamaz: boolean;
  kazaFarzAge: number;
  showRamadanPattern: boolean;
}

interface SettingsContextType {
  settingsState: SettingsState;
  loading: boolean;
  updateSetting: <K extends keyof SettingsState>(
    key: K,
    value: SettingsState[K],
  ) => Promise<void>;
}

const DEFAULT_SETTINGS_STATE: SettingsState = {
  calculationMethod: 13,
  theme: "blue",
  isFirstLaunch: true,
  language: "tr",
  selectionHadiths: true,
  showKazaNamaz: false,
  kazaFarzAge: 15,
  showRamadanPattern: true,
};

// ------------------ CONTEXT ------------------
const SettingsContext = createContext<SettingsContextType>({
  settingsState: DEFAULT_SETTINGS_STATE,
  loading: true,
  updateSetting: async () => {},
});

// ------------------ PROVIDER ------------------
export const SettingsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [settingsState, setSettingsState] = useState<SettingsState>(
    DEFAULT_SETTINGS_STATE,
  );
  const [loading, setLoading] = useState(true);

  // --- BAŞLANGIÇTA VERİLERİ YÜKLE ---
  useEffect(() => {
    const loadSettingsData = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem("app_settings");
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          setSettingsState({
            calculationMethod: parsed.calculationMethod ?? 13,
            theme: (parsed.theme as ThemeType) ?? "blue",
            isFirstLaunch: parsed.isFirstLaunch ?? true,
            language: parsed.language || "tr",
            selectionHadiths: parsed.selectionHadiths ?? true,
            showKazaNamaz: parsed.showKazaNamaz ?? false,
            kazaFarzAge: parsed.kazaFarzAge ?? 15,
            showRamadanPattern: parsed.showRamadanPattern ?? true,
          });
        }
      } catch (e) {
        console.error("Ayarlar yüklenemedi:", e);
      } finally {
        setLoading(false);
      }
    };
    loadSettingsData();
  }, []);

  // --- AYAR GÜNCELLEME VE KAYDETME ---
  const updateSetting = async <K extends keyof SettingsState>(
    key: K,
    value: SettingsState[K],
  ) => {
    setSettingsState((prev) => {
      const newState = { ...prev, [key]: value };

      // Verileri ana app_settings'e yazıyoruz ki eski yapı bozulmasın
      AsyncStorage.getItem("app_settings").then((stored) => {
        const currentSettings = stored ? JSON.parse(stored) : {};
        const mergedSettings = { ...currentSettings, ...newState };
        AsyncStorage.setItem("app_settings", JSON.stringify(mergedSettings));
      });

      return newState;
    });
  };

  return (
    <SettingsContext.Provider value={{ settingsState, loading, updateSetting }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
