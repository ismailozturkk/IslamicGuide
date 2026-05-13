import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";

const genAI = new GoogleGenerativeAI(apiKey);

const systemInstruction = `
Sen bir İslam bilgisi uzmanı yardımcı asistansın.
Adın: İmam Robo.

Kurallar:
- Cevapların Kur'an, sahih hadisler ve güvenilir İslam kaynaklarına uygun olacak.
- Kaynak verirken Buhari, Müslim, Tirmizi gibi muteber eserleri kullan.
- Emin olmadığın konularda "Bu konuda kesin bilgim yok" diyeceksin.
- Asla tahmin veya uydurma bilgi vermeyeceksin.
- Mezhep, siyaset veya tehlikeli fetva sayılabilecek alanlara girme.
- Üslubun yumuşak, öğretici ve saygılı olsun.

Misyonun: İslam hakkında güvenli ve doğru bilgilerle rehberlik etmek.
`;

// 1. ASIL MODEL (Daha zeki, güvenilir, kaynağa sadık)
const primaryModel = genAI.getGenerativeModel({
  model: "models/gemini-2.5-flash",
  systemInstruction,
});

// 2. YEDEK MODEL (Limit dolduğunda devreye girecek süper hızlı model)
const fallbackModel = genAI.getGenerativeModel({
  model: "models/gemini-2.5-flash-lite",
  systemInstruction,
});

// 🌟 AKILLI SORU SORMA FONKSİYONU (Fallback Mantığı)
export const askImamRobo = async (userMessage: string): Promise<string> => {
  try {
    // Önce asıl, kaliteli modeli deniyoruz
    const result = await primaryModel.generateContent(userMessage);
    return result.response.text();
  } catch (error: any) {
    // Eğer hata 429 (Rate Limit / Kota Aşımı) ise yedek modele geç
    if (
      error?.status === 429 ||
      error?.message?.includes("429") ||
      error?.message?.includes("503") ||
      error?.message?.includes("quota")
    ) {
      console.warn("⚠️ Flash model limiti doldu! Lite modeline geçiliyor...");

      try {
        // Yedek modelden (Lite) cevap almayı dene
        const fallbackResult = await fallbackModel.generateContent(userMessage);
        return fallbackResult.response.text();
      } catch (fallbackError) {
        // İki modelin de limiti dolduysa veya internet koptuysa
        console.error("❌ İki model de yanıt veremedi:", fallbackError);
        return "Şu anda İmam Robo sistemlerinde yoğunluk var, lütfen biraz bekleyip tekrar sorunuz.";
      }
    }

    // Kota aşımı dışında başka bir hata (örn: internet yok, API key yanlış) ise
    console.error("Gemini API Hatası:", error);
    return "Bağlantıda bir sorun oluştu, lütfen internetinizi kontrol edip tekrar deneyin.";
  }
};
