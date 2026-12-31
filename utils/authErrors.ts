/** Supabase kimlik doğrulama hatalarını kullanıcıya Türkçe ve anlaşılır gösterir. */
export function authErrorMessage(error: unknown, fallback: string): string {
  const { message = "", code = "" } = (error ?? {}) as { message?: string; code?: string };
  const text = `${code} ${message}`.toLowerCase();
  if (/invalid.*credentials/.test(text)) return "E-posta veya şifre hatalı.";
  if (/email.not.confirmed/.test(text))
    return "E-postanız henüz doğrulanmadı. Gelen kutunuzdaki bağlantıya dokunun.";
  if (/already.(registered|exists)|user_already/.test(text))
    return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.";
  if (/rate.limit|too many|security purposes/.test(text))
    return "Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.";
  if (/same.password|different from the old/.test(text))
    return "Yeni şifreniz eskisinden farklı olmalı.";
  if (/weak.password|password should/.test(text))
    return "Şifre yeterince güçlü değil. Daha uzun bir şifre deneyin.";
  if (/network|fetch|timeout/.test(text))
    return "Bağlantı kurulamadı. İnternetinizi kontrol edin.";
  return fallback;
}
