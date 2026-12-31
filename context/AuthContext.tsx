/**
 * AuthContext
 * ───────────
 * Oturum (session) bilgisinin TEK kaynağı.
 *
 * Neden var? Supabase, erişim jetonunun süresi dolduğunda (~1 saat) önce ağdan
 * yenilemeye çalışır; internet yoksa `getSession()` / `INITIAL_SESSION` null,
 * `getUser()` ise hata döner. Bunları doğrudan kullanan ekranlar çevrimdışı
 * açılışta kullanıcıyı "çıkış yapmış" sanıyor, giriş ekranına atıyor ve namaz
 * geçmişi/not gibi yerel verileri "anonymous" anahtarında arıyordu.
 *
 * Kural: cihazda kayıtlı oturum durduğu sürece kullanıcı giriş yapmıştır.
 * Supabase kayıtlı oturumu yalnızca gerçekten geçersizse (iptal edilmiş jeton,
 * çıkış) siler; ağ hatasında silmez.
 */
import {
  readStoredSession,
  signOutEverywhere,
  supabase,
} from "@/database/supabase";
import type { Session } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState } from "react-native";

export const ANONYMOUS_USER = "anonymous";

interface AuthContextType {
  session: Session | null;
  /** Cihazdaki oturum okundu mu? false iken "çıkış yapılmış" sayılmamalıdır. */
  ready: boolean;
  /** Giriş yapılmadıysa null. */
  userId: string | null;
  /** Yerel depolama anahtarlarında kullanılan kimlik (giriş yoksa "anonymous"). */
  storageUserId: string;
  /** Çevrimdışıyken de çalışan çıkış. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  ready: false,
  userId: null,
  storageUserId: ANONYMOUS_USER,
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    // Supabase'den gelen olaylar, geç tamamlanan depo okumasından önceliklidir.
    let revision = 0;

    const syncFromStorage = async () => {
      const current = ++revision;
      const stored = await readStoredSession();
      if (!mounted || current !== revision) return;
      setSession(stored);
      setReady(true);
    };

    syncFromStorage();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      if (!mounted) return;
      if (next || event === "SIGNED_OUT") {
        revision++;
        setSession(next);
        setReady(true);
        return;
      }
      // INITIAL_SESSION + null: gerçekten oturum yok ya da çevrimdışıyken jeton
      // yenilenemedi. Ayrımı cihazdaki kayıt belirler.
      syncFromStorage();
    });

    // React Native'de jeton yenileme zamanlayıcısı ön/arka plana göre yönetilir.
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  const signOut = useCallback(async () => {
    await signOutEverywhere();
    // Ağ yoksa Supabase SIGNED_OUT olayı yayınlamaz; durumu burada kapat.
    setSession(null);
  }, []);

  const userId = session?.user?.id ?? null;
  const value = useMemo(
    () => ({
      session,
      ready,
      userId,
      storageUserId: userId ?? ANONYMOUS_USER,
      signOut,
    }),
    [session, ready, userId, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
