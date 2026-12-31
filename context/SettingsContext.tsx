import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ThemeType } from "@/theme/Theme";
import {
  DEFAULT_QURAN_AUDIO_RECITER,
  QuranAudioReciter,
} from "@/data/quran-audio";
import { mergeAppSettings } from "@/utils/appSettingsStorage";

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
  // Hesaplama yöntemi konuma göre otomatik mi seçilsin (yoksa manuel mi)
  calculationMethodAuto: boolean;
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
  kerahatEnabled: boolean;
  kerahatDuration: number;
  appLanguage: string;
  tesbihSelectedId: number;
  tesbihHaptic: boolean;
  dhikrMode: "tap" | "tesbih";
  notifPersistentEnabled: boolean;
  notifAlertEnabled: boolean;
  notifAlertMinutesBefore: number;
  // Kalıcı bildirim özelleştirmeleri
  notifShowChronometer: boolean;
  notifShowProgress: boolean;
  notifShowSchedule: boolean;
  notifShowLocationDate: boolean;
  notifAccentMode: "dynamic" | "theme";
  hapticMainMenu: boolean;
  // Widget teması uygulama temasından ayrı tutulsun mu
  widgetThemeSeparate: boolean;
  // Ayrı moddayken widget'larda kullanılacak tema anahtarı
  widgetTheme: ThemeType;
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
  calculationMethodAuto: true,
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
  kerahatEnabled: true,
  kerahatDuration: 45,
  appLanguage: "tr",
  tesbihSelectedId: 0,
  tesbihHaptic: true,
  dhikrMode: "tap",
  notifPersistentEnabled: true,
  notifAlertEnabled: true,
  notifAlertMinutesBefore: 10,
  notifShowChronometer: true,
  notifShowProgress: true,
  notifShowSchedule: true,
  notifShowLocationDate: true,
  notifAccentMode: "dynamic",
  hapticMainMenu: true,
  widgetThemeSeparate: false,
  widgetTheme: "blue",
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
            calculationMethodAuto: parsed.calculationMethodAuto ?? true,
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
            kerahatEnabled: parsed.kerahatEnabled ?? true,
            kerahatDuration: parsed.kerahatDuration ?? 45,
            appLanguage: parsed.appLanguage ?? "tr",
            tesbihSelectedId: parsed.tesbihSelectedId ?? 0,
            tesbihHaptic: parsed.tesbihHaptic ?? true,
            dhikrMode: (parsed.dhikrMode as "tap" | "tesbih") ?? "tap",
            notifPersistentEnabled: parsed.notifPersistentEnabled ?? true,
            notifAlertEnabled: parsed.notifAlertEnabled ?? true,
            notifAlertMinutesBefore: parsed.notifAlertMinutesBefore ?? 10,
            notifShowChronometer: parsed.notifShowChronometer ?? true,
            notifShowProgress: parsed.notifShowProgress ?? true,
            notifShowSchedule: parsed.notifShowSchedule ?? true,
            notifShowLocationDate: parsed.notifShowLocationDate ?? true,
            notifAccentMode:
              (parsed.notifAccentMode as "dynamic" | "theme") ?? "dynamic",
            hapticMainMenu: parsed.hapticMainMenu ?? true,
            widgetThemeSeparate: parsed.widgetThemeSeparate ?? false,
            widgetTheme:
              (parsed.widgetTheme as ThemeType) ??
              (parsed.theme as ThemeType) ??
              "blue",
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
  const updateSetting = useCallback(
    async <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
      setSettingsState((prev) => {
        const newState = { ...prev, [key]: value };

        // Verileri ana app_settings'e yazıyoruz ki eski yapı bozulmasın
        mergeAppSettings(newState).catch((error) =>
          console.error("Ayarlar kaydedilemedi:", error),
        );

        return newState;
      });
    },
    [],
  );

  const contextValue = useMemo(
    () => ({ settingsState, loading, updateSetting }),
    [settingsState, loading, updateSetting],
  );

  return (
    <SettingsContext.Provider value={contextValue}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
