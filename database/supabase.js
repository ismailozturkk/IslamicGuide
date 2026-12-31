import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Config } from "@/constants/config";

export const supabase = createClient(Config.supabaseUrl, Config.supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Cihazda kayıtlı oturumu AĞA ÇIKMADAN okur (jetonun süresi dolmuş olsa bile).
 * Ekranlar kullanıcı kimliğini buradan öğrenir; sunucu yetkilendirmesi için
 * kullanılmaz — onu Supabase istemcisi ve RLS yapar.
 * @returns {Promise<import("@supabase/supabase-js").Session | null>}
 */
export async function readStoredSession() {
  try {
    // Anahtarı istemcinin kendisinden al: supabase-js'in varsayılanıyla
    // ("sb-<proje>-auth-token") her zaman birebir aynı kalır.
    const raw = await AsyncStorage.getItem(supabase.auth["storageKey"]);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.user?.id && parsed?.refresh_token ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Oturumu cihazdan kesin olarak kaldırır. supabase.auth.signOut() ağ hatasında
 * (scope "local" olsa bile) kaydı silmeden döner; çevrimdışı çıkış bu yüzden
 * yerel kaydı kendimiz sildiğimizde tamamlanır.
 */
export async function signOutEverywhere() {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ağ yok: aşağıda yerel kayıt silinir.
  }
  if (await readStoredSession()) {
    await AsyncStorage.removeItem(supabase.auth["storageKey"]);
  }
}

/** Kayıtlı oturumun kullanıcı kimliği; giriş yoksa "anonymous". */
export async function getLocalUserId() {
  return (await readStoredSession())?.user?.id ?? "anonymous";
}
