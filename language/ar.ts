// language/ar.ts — العربية (RTL)
import { Translations } from "./tr";

const ar: Translations = {
  appName: "الدليل الإسلامي",

  settings: {
    title: "الإعدادات",
    language: "اللغة",
    languageSubtitle: "اختر لغة التطبيق",
    calculationMethod: "طريقة حساب أوقات الصلاة",
    calculationMethodSelected: "المحدد",
    theme: "إعداد المظهر",
    hadith: "إعداد الحديث",
    hadithDesc: "حديث واحد يومياً أو عشوائي عند كل تشغيل",
    hadithDaily: "يومي",
    hadithRandom: "عشوائي",
    updateLocation: "تحديث الموقع",
    updateLocationDesc: "تحديث أوقات الصلاة والقبلة والمساجد",
    quranSource: "اختر مصدر صوت القرآن (قريباً…)",
    mealSource: "اختر مصدر التفسير (قريباً…)",
    contact: "تواصل معنا",
    logout: "تسجيل الخروج",
    languageChanged: "تم تحديد اللغة.",
    locationUpdated: "تم تحديث الموقع ✓",
    locationUpdatedDesc: "تم تحديث أوقات الصلاة واتجاه القبلة.",
    locationError: "تعذّر تحديد الموقع",
    noMailApp: "لا يوجد تطبيق بريد على هذا الجهاز.",
  },

  prayer: {
    fajr: "الفجر",
    sunrise: "الشروق",
    dhuhr: "الظهر",
    asr: "العصر",
    maghrib: "المغرب",
    isha: "العشاء",
    current: "الآن",
    remaining: "الوقت المتبقي",
  },

  home: {
    greeting: "أهلاً وسهلاً",
    today: "اليوم",
  },

  ui: {
    loading: "جارٍ التحميل…",
    error: "حدث خطأ ما.",
    retry: "إعادة المحاولة",
    save: "حفظ",
    cancel: "إلغاء",
    close: "إغلاق",
    back: "رجوع",
    done: "تم",
    search: "بحث…",
    noData: "لا توجد بيانات.",
  },
};

export default ar;
