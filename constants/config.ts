import Constants from "expo-constants";

// app.config.js → extra üzerinden derleme anında gömülen değerler (birincil kaynak).
// process.env.EXPO_PUBLIC_* ise Metro bundler tarafından satır içi eklenen yedek.
// İki katmanlı bu yapı hem geliştirme hem de APK/AAB derlemelerinde çalışır.

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string>;

const get = (extraKey: string, envKey: string): string =>
  extra[extraKey] || (process.env as any)[envKey] || "";

export const Config = {
  geminiApiKey:    get("geminiApiKey",    "EXPO_PUBLIC_GEMINI_API_KEY"),
  opencageApiKey:  get("opencageApiKey",  "EXPO_PUBLIC_OPENCAGE_API_KEY"),
  supabaseUrl:     get("supabaseUrl",     "EXPO_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: get("supabaseAnonKey", "EXPO_PUBLIC_SUPABASE_ANON_KEY"),
} as const;
