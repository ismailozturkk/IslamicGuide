import { supabase } from "@/database/supabase";
import { parseAIResponse } from "./aiHelpers";
import { AIResponse } from "./aiTypes";

// Gemini anahtarı ve yönerge uygulamada DEĞİL sunucudadır:
// supabase/functions/imam-robo. Uygulama yalnızca o işlevi çağırır.
const FUNCTION_NAME = "imam-robo";
/** Sunucu iki modeli sırayla deneyebilir (her biri en çok 40 sn). */
const REQUEST_TIMEOUT_MS = 95_000;

export interface AskImamRoboResult {
  rawText: string;
  parsed: AIResponse | null;
}

/** Sunucunun hata kodu; işleve hiç ulaşılamadıysa SDK'nın kendi mesajı. */
async function errorCode(error: any): Promise<string> {
  const body = await error?.context?.json?.().catch(() => null);
  if (typeof body?.error === "string") return body.error;
  const status = error?.context?.status;
  return status === 401 ? "unauthorized" : String(status ?? error?.message ?? error);
}

/**
 * Soruyu İmam Robo'ya iletir.
 * Hata durumunda exception fırlatır: çağıran, hata metnini cevapmış gibi
 * göstermek yerine kullanıcıyı bilgilendirir ve soru hakkını iade eder.
 */
export const askImamRobo = async (
  userMessage: string,
): Promise<AskImamRoboResult> => {
  const { data, error } = await supabase.functions.invoke<{ text: string }>(
    FUNCTION_NAME,
    { body: { message: userMessage }, timeout: REQUEST_TIMEOUT_MS },
  );
  if (error) throw new Error(await errorCode(error));
  if (!data?.text) throw new Error("ai_unavailable");
  return { rawText: data.text, parsed: parseAIResponse(data.text) };
};
