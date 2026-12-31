import { supabase } from "@/database/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { useAuth } from "@/context/AuthContext";
import {
  backupUserData,
  favoritesKey,
  restoreIfNeverSynced,
  restoreProgressIfEmpty,
  type BackupResult,
} from "@/services/CloudSyncService";
import { mergeAppSettings } from "@/utils/appSettingsStorage";
import { toDateKey } from "@/utils/dateKey";

// ------------------ TİPLER ------------------
export interface UserMeta {
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  gender: "erkek" | "kadın" | null;
}

interface UserContentState {
  isPremium: boolean;
  hasUnsyncedChanges: boolean;
  geminiApiKey: string | null;
  aiTokensLeft: number;
  lastAiResetDate: string | null;
}

interface UserContentContextType {
  userContentState: UserContentState;
  loading: boolean;
  displayName: string;
  email: string;
  userId: string;
  userMeta: UserMeta;
  favorites: any[];

  setFavorites: React.Dispatch<React.SetStateAction<any[]>>;
  updateUserContentState: (updates: Partial<UserContentState>) => Promise<void>;
  refreshUserMeta: () => Promise<void>;

  /** Tüm yerel veriyi buluta yedekler; yedeklenemeyen alanları döner. */
  syncCloudManualWithAd: () => Promise<BackupResult>;
  useAiToken: () => boolean;
  /** İstek başarısız olduğunda harcanan hakkı geri verir. */
  refundAiToken: () => void;
  rewardAiTokensWithAd: () => void;
}

/** Ücretsiz günlük soru hakkı. */
const DAILY_AI_TOKENS = 3;
/** "Ek hak kazan" ile eklenen soru sayısı. */
export const AD_REWARD_TOKENS = 3;

const DEFAULT_USER_CONTENT_STATE: UserContentState = {
  isPremium: false,
  hasUnsyncedChanges: false,
  geminiApiKey: null,
  aiTokensLeft: DAILY_AI_TOKENS,
  lastAiResetDate: null,
};

const DEFAULT_USER_META: UserMeta = {
  birthDay: null,
  birthMonth: null,
  birthYear: null,
  gender: null,
};

// ------------------ CONTEXT ------------------
const UserContentContext = createContext<UserContentContextType>({
  userContentState: DEFAULT_USER_CONTENT_STATE,
  loading: true,
  displayName: "",
  email: "",
  userId: "",
  userMeta: DEFAULT_USER_META,
  favorites: [],
  setFavorites: () => {},
  updateUserContentState: async () => {},
  refreshUserMeta: async () => {},
  syncCloudManualWithAd: async () => ({ ok: false, failed: [] }),
  useAiToken: () => false,
  refundAiToken: () => {},
  rewardAiTokensWithAd: () => {},
});

// ------------------ PROVIDER ------------------
export const UserContentProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { session, userId: authUserId } = useAuth();
  const userId = authUserId ?? "";

  const [userContentState, setUserContentState] = useState<UserContentState>(
    DEFAULT_USER_CONTENT_STATE,
  );
  // Art arda çağrılarda (ör. hızlı iki soru) hep güncel değerle hesapla.
  const stateRef = useRef(userContentState);
  const [loading, setLoading] = useState(true);

  const [metaOverride, setMetaOverride] = useState<Record<string, any> | null>(
    null,
  );
  // owner: listenin ait olduğu kullanıcı; null = henüz yüklenmedi.
  const [favoritesState, setFavoritesState] = useState<{
    owner: string | null;
    items: any[];
  }>({ owner: null, items: [] });
  const favorites = favoritesState.items;

  const setFavorites = useCallback<React.Dispatch<React.SetStateAction<any[]>>>(
    (update) =>
      setFavoritesState((prev) => ({
        ...prev,
        items: typeof update === "function" ? update(prev.items) : update,
      })),
    [],
  );

  const updateUserContentState = useCallback(
    async (updates: Partial<UserContentState>) => {
      stateRef.current = { ...stateRef.current, ...updates };
      setUserContentState(stateRef.current);
      await mergeAppSettings(updates).catch((error) =>
        console.error("Kullanıcı verileri kaydedilemedi:", error),
      );
    },
    [],
  );

  // --- BAŞLANGIÇTA AYARLARI YÜKLE ---
  useEffect(() => {
    const loadUserContentData = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem("app_settings");
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          stateRef.current = {
            isPremium: parsed.isPremium || false,
            hasUnsyncedChanges: parsed.hasUnsyncedChanges || false,
            geminiApiKey: parsed.geminiApiKey || null,
            aiTokensLeft: parsed.aiTokensLeft ?? DAILY_AI_TOKENS,
            lastAiResetDate: parsed.lastAiResetDate || null,
          };
          setUserContentState(stateRef.current);
        }
      } catch (e) {
        console.error("Kullanıcı verileri yüklenemedi:", e);
      } finally {
        setLoading(false);
      }
    };
    loadUserContentData();
  }, []);

  // --- GÜNLÜK AI TOKEN SIFIRLAMA (yerel gece yarısı; uygulama açık kalsa da) ---
  useEffect(() => {
    if (loading) return;
    const resetIfNewDay = () => {
      const today = toDateKey();
      if (stateRef.current.lastAiResetDate === today) return;
      updateUserContentState({
        aiTokensLeft: DAILY_AI_TOKENS,
        lastAiResetDate: today,
      });
    };
    resetIfNewDay();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") resetIfNewDay();
    });
    return () => subscription.remove();
  }, [loading, updateUserContentState]);

  // --- AI (YAPAY ZEKA) MANTIĞI ---
  const useAiToken = useCallback((): boolean => {
    const { isPremium, geminiApiKey, aiTokensLeft } = stateRef.current;
    if (isPremium || geminiApiKey) return true;
    if (aiTokensLeft <= 0) return false;
    updateUserContentState({ aiTokensLeft: aiTokensLeft - 1 });
    return true;
  }, [updateUserContentState]);

  const refundAiToken = useCallback(() => {
    const { isPremium, geminiApiKey, aiTokensLeft } = stateRef.current;
    if (isPremium || geminiApiKey) return;
    updateUserContentState({ aiTokensLeft: aiTokensLeft + 1 });
  }, [updateUserContentState]);

  const rewardAiTokensWithAd = useCallback(() => {
    updateUserContentState({
      aiTokensLeft: stateRef.current.aiTokensLeft + AD_REWARD_TOKENS,
    });
  }, [updateUserContentState]);

  // --- PROFİL BİLGİSİ (oturumdan türetilir) ---
  useEffect(() => {
    setMetaOverride(null);
  }, [session]);

  const user = session?.user;
  const meta = metaOverride ?? user?.user_metadata ?? null;
  const displayName = user ? meta?.display_name || "İsimsiz Kullanıcı" : "";
  const email = user ? user.email || "E-posta bulunamadı" : "";
  const userMeta = useMemo<UserMeta>(
    () =>
      meta
        ? {
            birthDay: meta.birth_day ?? null,
            birthMonth: meta.birth_month ?? null,
            // Eski kayıtlarda yalnızca 'age' alanı vardı.
            birthYear:
              meta.birth_year ??
              (meta.age ? new Date().getFullYear() - meta.age : null),
            gender: meta.gender ?? null,
          }
        : DEFAULT_USER_META,
    [meta],
  );

  const refreshUserMeta = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) setMetaOverride(data.user.user_metadata);
  }, []);

  // --- FAVORİLERİ YÜKLEME ---
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const initFavorites = async () => {
      let loaded: any[] = [];
      try {
        // Bu cihazda hiç kullanılmadıysa buluttan geri yükle (sırayla: ikisi de
        // aynı depo anahtarına yazar).
        await restoreIfNeverSynced(userId, "favorites");
        await restoreIfNeverSynced(userId, "hadith");
        const raw = await AsyncStorage.getItem(favoritesKey(userId));
        if (raw) loaded = JSON.parse(raw);
      } catch (error) {
        console.error("Favorileri başlatma hatası:", error);
      }
      if (cancelled) return;
      // Yükleme sürerken eklenen favoriler korunur.
      setFavoritesState((prev) => {
        const idOf = (f: any) => `${f?.item_type}:${f?.item_id}`;
        const added = new Set(prev.items.map(idOf));
        return {
          owner: userId,
          items: [...prev.items, ...loaded.filter((f) => !added.has(idOf(f)))],
        };
      });
      restoreProgressIfEmpty(userId).catch(() => {});
    };
    initFavorites();

    return () => {
      cancelled = true;
      setFavoritesState({ owner: null, items: [] });
    };
  }, [userId]);

  // --- FAVORİLERİ KAYDETME ---
  const { isPremium } = userContentState;
  useEffect(() => {
    const { owner, items } = favoritesState;
    if (!owner) return;
    AsyncStorage.setItem(favoritesKey(owner), JSON.stringify(items)).catch(
      (error) => console.error("Favoriler kaydedilemedi:", error),
    );
    if (!isPremium) return;
    const timeoutId = setTimeout(() => {
      backupUserData(owner, ["favorites", "hadith"]);
    }, 3000);
    return () => clearTimeout(timeoutId);
  }, [favoritesState, isPremium]);

  // Premium: uygulama arka plana geçince tümünü yedekle.
  useEffect(() => {
    if (!isPremium || !userId) return;
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") backupUserData(userId);
    });
    return () => subscription.remove();
  }, [userId, isPremium]);

  const syncCloudManualWithAd = useCallback(async (): Promise<BackupResult> => {
    if (!userId) return { ok: false, failed: [] };
    const result = await backupUserData(userId);
    if (result.ok) updateUserContentState({ hasUnsyncedChanges: false });
    return result;
  }, [userId, updateUserContentState]);

  const contextValue = useMemo(
    () => ({
      userContentState,
      loading,
      displayName,
      email,
      userId,
      userMeta,
      favorites,
      setFavorites,
      updateUserContentState,
      refreshUserMeta,
      syncCloudManualWithAd,
      useAiToken,
      refundAiToken,
      rewardAiTokensWithAd,
    }),
    [
      userContentState,
      loading,
      displayName,
      email,
      userId,
      userMeta,
      favorites,
      setFavorites,
      updateUserContentState,
      refreshUserMeta,
      syncCloudManualWithAd,
      useAiToken,
      refundAiToken,
      rewardAiTokensWithAd,
    ],
  );

  return (
    <UserContentContext.Provider value={contextValue}>
      {children}
    </UserContentContext.Provider>
  );
};

export const useUserContent = () => useContext(UserContentContext);
