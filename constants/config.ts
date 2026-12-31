import Constants from "expo-constants";

// app.config.js → extra üzerinden derleme anında gömülen değerler (birincil kaynak).
// process.env.EXPO_PUBLIC_* ise Metro bundler tarafından satır içi eklenen yedek.
// İki katmanlı bu yapı hem geliştirme hem de APK/AAB derlemelerinde çalışır.

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string>;

export const Config = {
  opencageApiKey:  extra["opencageApiKey"]  || process.env.EXPO_PUBLIC_OPENCAGE_API_KEY || "",
  supabaseUrl:     extra["supabaseUrl"]     || process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: extra["supabaseAnonKey"] || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
} as const;
