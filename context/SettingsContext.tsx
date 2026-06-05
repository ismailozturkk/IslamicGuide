import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { ThemeType } from "@/theme/Theme";
import {
  DEFAULT_QURAN_AUDIO_RECITER,
  QuranAudioReciter,
} from "@/app/data/quran-audio";

// ------------------ TİPLER ------------------
export type HapticLevel = "microlight" | "ultralight" | "soft" | "light" | "medium" | "heavy";
type QuranAudioFollowCount = 0 | 1 | 2;

const normalizeBackgroundIconOpacity = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 1;
  return Math.min(1, Math.max(0.1, Math.round(numeric * 10) / 10));
};

const normalizeQuranAudioFollowCount = (
  value: unknown,
  fallback: QuranAudioFollowCount,
): QuranAudioFollowCount => {
  return value === 0 || value === 1 || value === 2 ? value : fallback;
};

interface SettingsState {
  calculationMethod: number;
  theme: ThemeType;
  isFirstLaunch: boolean;
  language: "tr" | "en" | "ar" | "id" | "ur" | "bn" | "fa" | "fr";
  selectionHadiths: boolean;
  showKazaNamaz: boolean;
  kazaFarzAge: number;
  showRamadanPattern: boolean;
  backgroundIconOpacity: number;
  quranOfflineMode: boolean;
  quranTranslation: string;
  quranAudioReciter: QuranAudioReciter;
  quranAudioContinuous: boolean;
  quranAudioFocusAyah: boolean;
  quranAudioFollowMode: boolean;
  quranAudioFollowMeal: boolean;
  quranAudioFollowBeforeCount: QuranAudioFollowCount;
  quranAudioFollowAfterCount: QuranAudioFollowCount;
  suraMealDisplay: "tap" | "auto";
  juzMealDisplay: "tap" | "auto";
  hapticEnabled: boolean;
  hapticLevel: HapticLevel;
  kerahatDuration: number;
  kerahatWarningEnabled: boolean;
  kerahatWarningBeforeMinutes: number;
  tesbihSelectedId: number;
  tesbihHaptic: boolean;
  dhikrMode: "tap" | "tesbih";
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
  backgroundIconOpacity: 1,
  quranOfflineMode: false,
  quranTranslation: "tr.diyanet",
  quranAudioReciter: DEFAULT_QURAN_AUDIO_RECITER,
  quranAudioContinuous: false,
  quranAudioFocusAyah: true,
  quranAudioFollowMode: false,
  quranAudioFollowMeal: true,
  quranAudioFollowBeforeCount: 1,
  quranAudioFollowAfterCount: 2,
  suraMealDisplay: "auto",
  juzMealDisplay: "tap",
  hapticEnabled: true,
  hapticLevel: "soft",
  kerahatDuration: 45,
  kerahatWarningEnabled: true,
  kerahatWarningBeforeMinutes: 30,
  tesbihSelectedId: 0,
  tesbihHaptic: true,
  dhikrMode: "tap",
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
            backgroundIconOpacity: normalizeBackgroundIconOpacity(
              parsed.backgroundIconOpacity,
            ),
            quranOfflineMode: parsed.quranOfflineMode ?? false,
            quranTranslation: parsed.quranTranslation ?? "tr.diyanet",
            quranAudioReciter:
              (parsed.quranAudioReciter as QuranAudioReciter) ??
              DEFAULT_QURAN_AUDIO_RECITER,
            quranAudioContinuous: parsed.quranAudioContinuous ?? false,
            quranAudioFocusAyah: parsed.quranAudioFocusAyah ?? true,
            quranAudioFollowMode: parsed.quranAudioFollowMode ?? false,
            quranAudioFollowMeal: parsed.quranAudioFollowMeal ?? true,
            quranAudioFollowBeforeCount: normalizeQuranAudioFollowCount(
              parsed.quranAudioFollowBeforeCount,
              1,
            ),
            quranAudioFollowAfterCount: normalizeQuranAudioFollowCount(
              parsed.quranAudioFollowAfterCount,
              2,
            ),
            suraMealDisplay: (parsed.suraMealDisplay as "tap" | "auto") ?? "auto",
            juzMealDisplay: (parsed.juzMealDisplay as "tap" | "auto") ?? "tap",
            hapticEnabled: parsed.hapticEnabled ?? true,
            hapticLevel: (parsed.hapticLevel as HapticLevel) ?? "soft",
            kerahatDuration: parsed.kerahatDuration ?? 45,
            kerahatWarningEnabled: parsed.kerahatWarningEnabled ?? true,
            kerahatWarningBeforeMinutes:
              parsed.kerahatWarningBeforeMinutes ?? 30,
            tesbihSelectedId: parsed.tesbihSelectedId ?? 0,
            tesbihHaptic: parsed.tesbihHaptic ?? true,
            dhikrMode: (parsed.dhikrMode as "tap" | "tesbih") ?? "tap",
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
