import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ThemePalette, Themes, ThemeType } from "@/theme/Theme";

const STORAGE_CUSTOM = "@ig_custom_themes_v1";
const STORAGE_PINNED = "@ig_pinned_themes_v1";
const STORAGE_USAGE = "@ig_theme_usage_v1";

export interface CustomThemeEntry {
  key: string;       // "ct_<timestamp>"
  label: string;
  description: string;
  icon: string;      // MaterialCommunityIcons name
  palette: ThemePalette;
  createdAt: number;
}

interface CustomThemesContextValue {
  /** Kayıtlı temalar depodan okunana kadar true. */
  loading: boolean;
  customThemes: CustomThemeEntry[];
  pinnedKeys: string[];
  usageCount: Record<string, number>;
  saveCustomTheme(entry: Omit<CustomThemeEntry, "key" | "createdAt">): Promise<string>;
  updateCustomTheme(key: string, patch: Partial<Omit<CustomThemeEntry, "key" | "createdAt">>): Promise<void>;
  deleteCustomTheme(key: string): Promise<void>;
  togglePin(key: string): void;
  recordUsage(key: string): void;
  resolvePalette(key: string): ThemePalette;
  topThemeKeys: string[]; // pinned first, then most used — max 3
}

const CustomThemesContext = createContext<CustomThemesContextValue | null>(null);

export const CustomThemesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customThemes, setCustomThemes] = useState<CustomThemeEntry[]>([]);
  const [pinnedKeys, setPinnedKeys] = useState<string[]>([]);
  const [usageCount, setUsageCount] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, b, c] = await Promise.all([
          AsyncStorage.getItem(STORAGE_CUSTOM),
          AsyncStorage.getItem(STORAGE_PINNED),
          AsyncStorage.getItem(STORAGE_USAGE),
        ]);
        const themes: unknown = a ? JSON.parse(a) : [];
        const pinned: unknown = b ? JSON.parse(b) : [];
        const usage: unknown = c ? JSON.parse(c) : {};
        if (Array.isArray(themes)) setCustomThemes(themes);
        if (Array.isArray(pinned)) setPinnedKeys(pinned);
        if (usage && typeof usage === "object" && !Array.isArray(usage)) {
          setUsageCount(usage as Record<string, number>);
        }
      } catch (error) {
        console.error("Özel temalar yüklenemedi:", error);
      } finally {
        setLoading(false);
      }
    })().catch(() => undefined);
  }, []);

  const saveCustomTheme = useCallback(
    async (entry: Omit<CustomThemeEntry, "key" | "createdAt">) => {
      const key = `ct_${Date.now()}`;
      const full: CustomThemeEntry = { ...entry, key, createdAt: Date.now() };
      setCustomThemes((prev) => {
        const updated = [...prev, full];
        AsyncStorage.setItem(STORAGE_CUSTOM, JSON.stringify(updated));
        return updated;
      });
      return key;
    },
    [],
  );

  const updateCustomTheme = useCallback(
    async (key: string, patch: Partial<Omit<CustomThemeEntry, "key" | "createdAt">>) => {
      setCustomThemes((prev) => {
        const updated = prev.map((t) => (t.key === key ? { ...t, ...patch } : t));
        AsyncStorage.setItem(STORAGE_CUSTOM, JSON.stringify(updated));
        return updated;
      });
    },
    [],
  );

  const deleteCustomTheme = useCallback(async (key: string) => {
    setCustomThemes((prev) => {
      const updated = prev.filter((t) => t.key !== key);
      AsyncStorage.setItem(STORAGE_CUSTOM, JSON.stringify(updated));
      return updated;
    });
    setPinnedKeys((prev) => {
      const updated = prev.filter((k) => k !== key);
      AsyncStorage.setItem(STORAGE_PINNED, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const togglePin = useCallback((key: string) => {
    setPinnedKeys((prev) => {
      const isPinned = prev.includes(key);
      const updated = isPinned
        ? prev.filter((k) => k !== key)
        : prev.length >= 3
          ? [...prev.slice(1), key]
          : [...prev, key];
      AsyncStorage.setItem(STORAGE_PINNED, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const recordUsage = useCallback((key: string) => {
    setUsageCount((prev) => {
      const updated = { ...prev, [key]: (prev[key] ?? 0) + 1 };
      AsyncStorage.setItem(STORAGE_USAGE, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const resolvePalette = useCallback(
    (key: string): ThemePalette => {
      if (key in Themes) return Themes[key as ThemeType];
      return customThemes.find((t) => t.key === key)?.palette ?? Themes.blue;
    },
    [customThemes],
  );

  const topThemeKeys = useMemo(() => {
    const pinned = pinnedKeys.slice(0, 3);
    if (pinned.length >= 3) return pinned;
    const byUsage = Object.entries(usageCount)
      .filter(([k]) => !pinned.includes(k))
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
    return [...pinned, ...byUsage].slice(0, 3);
  }, [pinnedKeys, usageCount]);

  // Sabit referans: aksi hâlde her render'da tüm tema tüketicileri yeniden çizilir.
  const value = useMemo(
    () => ({
      loading,
      customThemes,
      pinnedKeys,
      usageCount,
      saveCustomTheme,
      updateCustomTheme,
      deleteCustomTheme,
      togglePin,
      recordUsage,
      resolvePalette,
      topThemeKeys,
    }),
    [
      loading,
      customThemes,
      pinnedKeys,
      usageCount,
      saveCustomTheme,
      updateCustomTheme,
      deleteCustomTheme,
      togglePin,
      recordUsage,
      resolvePalette,
      topThemeKeys,
    ],
  );

  return (
    <CustomThemesContext.Provider value={value}>
      {children}
    </CustomThemesContext.Provider>
  );
};

export const useCustomThemes = (): CustomThemesContextValue => {
  const ctx = useContext(CustomThemesContext);
  if (!ctx) throw new Error("useCustomThemes must be inside CustomThemesProvider");
  return ctx;
};
