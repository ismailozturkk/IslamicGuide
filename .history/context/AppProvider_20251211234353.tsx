import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

interface AppSettings {
  theme: "light" | "dark";
  language: "tr" | "en";
  isFirstLaunch: boolean;
}

interface AppSettingsContextProps {
  settings: AppSettings;
  setTheme: (theme: "light" | "dark") => void;
  setLanguage: (lang: "tr" | "en") => void;
  resetApp: () => void;
}

const defaultValues: AppSettings = {
  theme: "light",
  language: "tr",
  isFirstLaunch: true,
};

const STORAGE_KEY = "@app_settings_v1";

const AppSettingsContext = createContext<AppSettingsContextProps | undefined>(
  undefined
);

export const AppSettingsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [settings, setSettings] = useState<AppSettings>(defaultValues);

  // -----------------------------
  //  1) Load Settings on Start
  // -----------------------------
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setSettings(JSON.parse(saved));
        }
      } catch (err) {
        console.log("AsyncStorage Load Error:", err);
      }
    })();
  }, []);

  // -----------------------------
  //  2) Save Settings Whenever Changed
  // -----------------------------
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings)).catch((err) =>
      console.log("AsyncStorage Save Error:", err)
    );
  }, [settings]);

  // -----------------------------
  //  3) Actions
  // -----------------------------
  const setTheme = (theme: "light" | "dark") => {
    setSettings((prev) => ({ ...prev, theme }));
  };

  const setLanguage = (language: "tr" | "en") => {
    setSettings((prev) => ({ ...prev, language }));
  };

  const resetApp = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setSettings(defaultValues);
  };

  return (
    <AppSettingsContext.Provider
      value={{ settings, setTheme, setLanguage, resetApp }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
};

// --------------------------------------------------------------
//  Custom Hook
// --------------------------------------------------------------
export const useAppSettings = () => {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error("useAppSettings must be used inside AppSettingsProvider");
  }
  return context;
};
