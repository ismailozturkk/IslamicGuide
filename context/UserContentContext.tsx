import { supabase } from "@/database/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";

// ------------------ TİPLER ------------------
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
  favorites: any[];

  setFavorites: React.Dispatch<React.SetStateAction<any[]>>;
  updateUserContentState: (updates: Partial<UserContentState>) => Promise<void>;

  syncCloudManualWithAd: () => Promise<boolean>;
  useAiToken: () => boolean;
  rewardAiTokensWithAd: () => void;
}

const DEFAULT_USER_CONTENT_STATE: UserContentState = {
  isPremium: false,
  hasUnsyncedChanges: false,
  geminiApiKey: null,
  aiTokensLeft: 3,
  lastAiResetDate: null,
};

// ------------------ CONTEXT ------------------
const UserContentContext = createContext<UserContentContextType>({
  userContentState: DEFAULT_USER_CONTENT_STATE,
  loading: true,
  displayName: "",
  email: "",
  userId: "",
  favorites: [],
  setFavorites: () => {},
  updateUserContentState: async () => {},
  syncCloudManualWithAd: async () => false,
  useAiToken: () => false,
  rewardAiTokensWithAd: () => {},
});

// ------------------ PROVIDER ------------------
export const UserContentProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [userContentState, setUserContentState] = useState<UserContentState>(
    DEFAULT_USER_CONTENT_STATE,
  );
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [favorites, setFavorites] = useState<any[]>([]);

  // --- BAŞLANGIÇTA AYARLARI YÜKLE ---
  useEffect(() => {
    const loadUserContentData = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem("app_settings");
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          setUserContentState({
            isPremium: parsed.isPremium || false,
            hasUnsyncedChanges: parsed.hasUnsyncedChanges || false,
            geminiApiKey: parsed.geminiApiKey || null,
            aiTokensLeft: parsed.aiTokensLeft ?? 3,
            lastAiResetDate: parsed.lastAiResetDate || null,
          });
        }
      } catch (e) {
        console.error("Kullanıcı verileri yüklenemedi:", e);
      } finally {
        setLoading(false);
      }
    };
    loadUserContentData();
  }, []);

  // --- GÜNLÜK AI TOKEN SIFIRLAMA ---
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    if (userContentState.lastAiResetDate !== today && !loading) {
      updateUserContentState({ aiTokensLeft: 3, lastAiResetDate: today });
    }
  }, [userContentState.lastAiResetDate, loading]);

  const updateUserContentState = async (updates: Partial<UserContentState>) => {
    setUserContentState((prev) => {
      const newState = { ...prev, ...updates };
      AsyncStorage.getItem("app_settings").then((stored) => {
        const currentSettings = stored ? JSON.parse(stored) : {};
        const mergedSettings = { ...currentSettings, ...newState };
        AsyncStorage.setItem("app_settings", JSON.stringify(mergedSettings));
      });
      return newState;
    });
  };

  // --- AI (YAPAY ZEKA) MANTIĞI ---
  const useAiToken = (): boolean => {
    if (userContentState.isPremium || userContentState.geminiApiKey)
      return true;
    if (userContentState.aiTokensLeft > 0) {
      updateUserContentState({
        aiTokensLeft: userContentState.aiTokensLeft - 1,
      });
      return true;
    }
    return false;
  };

  const rewardAiTokensWithAd = () => {
    updateUserContentState({ aiTokensLeft: userContentState.aiTokensLeft + 3 });
  };

  // --- SUPABASE AUTH (OTURUM) ---
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        setUserId(session.user.id);
        setDisplayName(
          session.user.user_metadata?.display_name || "İsimsiz Kullanıcı",
        );
        setEmail(session.user.email || "E-posta bulunamadı");
      } else {
        setUserId("");
        setDisplayName("");
        setEmail("");
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // --- FAVORİLERİ YÜKLEME ---
  const getAllFavoritesFromSupabase = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });
      if (error) return [];
      return data;
    } catch (error) {
      return [];
    }
  };

  useEffect(() => {
    const initFavorites = async () => {
      if (!userId) return;
      try {
        const localFavs = await AsyncStorage.getItem(`favorites_${userId}`);
        if (localFavs) {
          setFavorites(JSON.parse(localFavs));
        } else {
          const data = await getAllFavoritesFromSupabase(userId);
          setFavorites(data);
          await AsyncStorage.setItem(
            `favorites_${userId}`,
            JSON.stringify(data),
          );
        }
      } catch (error) {
        console.error("Favorileri başlatma hatası:", error);
      }
    };
    initFavorites();
  }, [userId]);

  // --- FAVORİLERİ SENKRONİZE ETME (OFFLINE-FIRST) ---
  const syncFavoritesToSupabase = async (dataToSync: any[]) => {
    if (!userId || dataToSync.length === 0) return;
    try {
      const cleanData = dataToSync.map((fav) => ({
        user_id: userId,
        item_type: fav.item_type,
        item_id: String(fav.item_id),
        content: fav.content,
      }));
      await supabase.from("favorites").delete().eq("user_id", userId);
      await supabase.from("favorites").insert(cleanData);

      updateUserContentState({ hasUnsyncedChanges: false });
    } catch (error) {
      console.error("Buluta yedekleme hatası:", error);
    }
  };

  const syncCloudManualWithAd = async (): Promise<boolean> => {
    await syncFavoritesToSupabase(favorites);
    return true;
  };

  useEffect(() => {
    if (!userId) return;
    if (favorites.length > 0) {
      AsyncStorage.setItem(`favorites_${userId}`, JSON.stringify(favorites));
    } else {
      AsyncStorage.removeItem(`favorites_${userId}`);
    }

    if (userContentState.isPremium) {
      const timeoutId = setTimeout(() => {
        syncFavoritesToSupabase(favorites);
      }, 3000);
      return () => clearTimeout(timeoutId);
    } else {
      if (!userContentState.hasUnsyncedChanges && favorites.length > 0) {
        updateUserContentState({ hasUnsyncedChanges: true });
      }
    }
  }, [favorites, userId, userContentState.isPremium]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      async (nextAppState) => {
        if (
          userContentState.isPremium &&
          (nextAppState === "background" || nextAppState === "inactive")
        ) {
          await syncFavoritesToSupabase(favorites);
        }
      },
    );
    return () => subscription.remove();
  }, [favorites, userId, userContentState.isPremium]);

  return (
    <UserContentContext.Provider
      value={{
        userContentState,
        loading,
        displayName,
        email,
        userId,
        favorites,
        setFavorites,
        updateUserContentState,
        syncCloudManualWithAd,
        useAiToken,
        rewardAiTokensWithAd,
      }}
    >
      {children}
    </UserContentContext.Provider>
  );
};

export const useUserContent = () => useContext(UserContentContext);
