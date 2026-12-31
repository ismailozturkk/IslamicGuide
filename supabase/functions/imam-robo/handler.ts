import { SYSTEM_INSTRUCTION } from "./prompt.ts";

/** Ayet/hadis bağlamı eklenmiş uzun sorular için bile yeterli. */
export const MAX_MESSAGE_LENGTH = 12_000;
const MODEL_TIMEOUT_MS = 40_000;

export interface HandlerDeps {
  geminiApiKey: string;
  /** Sırayla denenir: ilki asıl, sonrakiler yedek model. */
  models: string[];
  /** Geçerli bir kullanıcı oturumuysa kullanıcı kimliği, değilse null. */
  getUserId: (accessToken: string) => Promise<string | null>;
  /** Günlük haktan bir tane düşer; hak kalmadıysa false. */
  consumeQuota: (userId: string) => Promise<boolean>;
  refundQuota: (userId: string) => Promise<void>;
  fetch: typeof fetch;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });

class GeminiError extends Error {
  constructor(
    message: string,
    /** Başka bir modelle denemeye değer mi (yoğunluk, kota, kapatılmış model)? */
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

async function generate(
  deps: HandlerDeps,
  model: string,
  message: string,
): Promise<string> {
  let response: Response;
  try {
    response = await deps.fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Anahtar adrese değil başlığa yazılır; adresler kayıtlara düşer.
          "x-goog-api-key": deps.geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
        }),
        signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
      },
    );
  } catch (error) {
    throw new GeminiError(`${model}: ${(error as Error).name}`, true);
  }

  if (!response.ok) {
    await response.body?.cancel();
    const { status } = response;
    throw new GeminiError(
      `${model}: HTTP ${status}`,
      status === 429 || status === 404 || status >= 500,
    );
  }

  const data = await response.json().catch(() => null);
  const parts: { text?: string; thought?: boolean }[] =
    data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
  if (!text.trim()) throw new GeminiError(`${model}: boş yanıt`, false);
  return text;
}

async function generateWithFallback(
  deps: HandlerDeps,
  message: string,
): Promise<string> {
  let lastError: unknown = new Error("Model tanımlı değil");
  for (const model of deps.models) {
    try {
      return await generate(deps, model, message);
    } catch (error) {
      lastError = error;
      // Soru metni bilerek yazılmaz: kullanıcının özel sorusu kayda geçmesin.
      console.warn("Gemini:", (error as Error).message);
      if (!(error instanceof GeminiError && error.retryable)) break;
    }
  }
  throw lastError;
}

/** İstek: `{ message }` — Yanıt: `{ text }` ya da `{ error: <kod> }`. */
export async function handleRequest(
  request: Request,
  deps: HandlerDeps,
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
  if (!deps.geminiApiKey) {
    console.error("GEMINI_API_KEY tanımlı değil");
    return json(500, { error: "not_configured" });
  }

  const token = /^Bearer\s+(\S+)$/i.exec(
    request.headers.get("Authorization") ?? "",
  )?.[1];

  let userId: string | null;
  try {
    userId = token ? await deps.getUserId(token) : null;
  } catch (error) {
    console.error("Oturum doğrulanamadı:", (error as Error).message);
    return json(503, { error: "unavailable" });
  }
  if (!userId) return json(401, { error: "unauthorized" });

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return json(400, { error: "empty_message" });
  if (message.length > MAX_MESSAGE_LENGTH) {
    return json(413, { error: "message_too_long" });
  }

  try {
    // Hak önce düşülür: aynı anda gönderilen istekler sınırı aşamasın.
    if (!(await deps.consumeQuota(userId))) {
      return json(429, { error: "daily_limit" });
    }
  } catch (error) {
    // Sayaç çalışmıyorsa sınırsız kullanıma izin verme.
    console.error("Kota okunamadı:", (error as Error).message);
    return json(503, { error: "unavailable" });
  }

  try {
    return json(200, { text: await generateWithFallback(deps, message) });
  } catch {
    await deps
      .refundQuota(userId)
      .catch((error) => console.error("Hak iade edilemedi:", error?.message));
    return json(502, { error: "ai_unavailable" });
  }
}
