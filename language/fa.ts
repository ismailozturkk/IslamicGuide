// language/fa.ts — فارسی (RTL)
import { Translations } from "./tr";

const fa: Translations = {
  appName: "راهنمای اسلامی",

  settings: {
    title: "تنظیمات",
    language: "زبان",
    languageSubtitle: "زبان برنامه را انتخاب کنید",
    calculationMethod: "روش محاسبه اوقات نماز",
    calculationMethodSelected: "انتخاب‌شده",
    theme: "تنظیم پوسته",
    hadith: "تنظیم حدیث",
    hadithDesc: "یک حدیث در روز یا تصادفی در هر بار اجرا",
    hadithDaily: "روزانه",
    hadithRandom: "تصادفی",
    updateLocation: "به‌روزرسانی موقعیت",
    updateLocationDesc: "تازه‌سازی اوقات نماز، قبله و مساجد",
    quranSource: "انتخاب منبع صوت قرآن (به زودی…)",
    mealSource: "انتخاب منبع تفسیر (به زودی…)",
    contact: "تماس با ما",
    logout: "خروج",
    languageChanged: "زبان انتخاب شد.",
    locationUpdated: "موقعیت به‌روز شد ✓",
    locationUpdatedDesc: "اوقات نماز و جهت قبله به‌روز شدند.",
    locationError: "موقعیت در دسترس نیست",
    noMailApp: "هیچ برنامه ایمیلی روی این دستگاه وجود ندارد.",
  },

  prayer: {
    fajr: "فجر",
    sunrise: "طلوع آفتاب",
    dhuhr: "ظهر",
    asr: "عصر",
    maghrib: "مغرب",
    isha: "عشاء",
    current: "اکنون",
    remaining: "زمان باقی‌مانده",
  },

  home: {
    greeting: "خوش آمدید",
    today: "امروز",
  },

  ui: {
    loading: "در حال بارگذاری…",
    error: "مشکلی پیش آمد.",
    retry: "تلاش مجدد",
    save: "ذخیره",
    cancel: "لغو",
    close: "بستن",
    back: "بازگشت",
    done: "تمام",
    search: "جستجو…",
    noData: "داده‌ای یافت نشد.",
  },
};

export default fa;
