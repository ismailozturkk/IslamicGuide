// İmam Robo: Gemini anahtarını uygulamadan uzak tutan aracı.
// Kurulum: README.md → "Yapay Zeka Asistanı (Edge Function)".
import { createClient } from "npm:@supabase/supabase-js@2";
import { handleRequest } from "./handler.ts";

/** Yeni "secret" anahtar varsa o, yoksa eski service_role anahtarı. */
function serverKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (keys.default) return keys.default;
  } catch {
    // Beklenmeyen biçim: eski anahtara düş.
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", serverKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const configuredLimit = Number(Deno.env.get("AI_DAILY_LIMIT") || 20);
const dailyLimit = Number.isInteger(configuredLimit) ? configuredLimit : 20;

const models = [
  Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite",
  Deno.env.get("GEMINI_FALLBACK_MODEL") || "gemini-3.6-flash",
];

Deno.serve((request) =>
  handleRequest(request, {
    geminiApiKey: Deno.env.get("GEMINI_API_KEY") ?? "",
    models,
    fetch,
    getUserId: async (accessToken) => {
      const { data, error } = await admin.auth.getUser(accessToken);
      if (!error) return data.user.id;
      // Yalnızca geçersiz jeton "giriş yapın" demektir; ağ/yoğunluk değil.
      const { status } = error;
      if (status && status < 500 && status !== 429) return null;
      throw error;
    },
    consumeQuota: async (userId) => {
      const { data, error } = await admin.rpc("consume_ai_quota", {
        p_user_id: userId,
        p_limit: dailyLimit,
      });
      if (error) throw error;
      return data === true;
    },
    refundQuota: async (userId) => {
      const { error } = await admin.rpc("refund_ai_quota", {
        p_user_id: userId,
      });
      if (error) throw error;
    },
  }),
);
