import AsyncStorage from "@react-native-async-storage/async-storage";

const APP_SETTINGS_KEY = "app_settings";
type SettingsRecord = Record<string, unknown>;

// Aynı JS çalışma alanındaki provider'ların eşzamanlı read-modify-write
// işlemlerinin birbirinin alanlarını ezmesini önler.
let writeQueue: Promise<void> = Promise.resolve();

const parseSettings = (raw: string | null): SettingsRecord => {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as SettingsRecord)
      : {};
  } catch {
    return {};
  }
};

export const mergeAppSettings = (updates: object): Promise<void> => {
  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => {
      const current = parseSettings(await AsyncStorage.getItem(APP_SETTINGS_KEY));
      await AsyncStorage.setItem(
        APP_SETTINGS_KEY,
        JSON.stringify({ ...current, ...updates }),
      );
    });

  return writeQueue;
};
