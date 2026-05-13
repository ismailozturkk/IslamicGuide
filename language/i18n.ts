// language/i18n.ts
// Kullanım: const { t, isRTL } = useTranslation();
//           t.settings.title  →  "Ayarlar" / "Settings" / "الإعدادات" …

import { useSettings } from "@/context/SettingsContext";
import ar from "./ar";
import bn from "./bn";
import en from "./en";
import fa from "./fa";
import fr from "./fr";
import id from "./id";
import tr from "./tr";
import ur from "./ur";

export type LanguageCode = "tr" | "en" | "ar" | "id" | "ur" | "bn" | "fa" | "fr";

export const RTL_LANGUAGES: LanguageCode[] = ["ar", "ur", "fa"];

const translations: Record<LanguageCode, typeof tr> = {
  tr,
  en,
  ar,
  id,
  ur,
  bn,
  fa,
  fr,
};

export function useTranslation() {
  const { settingsState } = useSettings();
  const lang = (settingsState.language as LanguageCode) ?? "tr";
  const t = translations[lang] ?? translations.tr;
  const isRTL = RTL_LANGUAGES.includes(lang);
  return { t, isRTL, lang };
}

/** Context dışı kullanım için (servisler, bildirimler vb.) */
export function getTranslations(lang: LanguageCode) {
  return translations[lang] ?? translations.tr;
}
