// language/bn.ts — বাংলা
import { Translations } from "./tr";

const bn: Translations = {
  appName: "ইসলামিক গাইড",

  settings: {
    title: "সেটিংস",
    language: "ভাষা",
    languageSubtitle: "অ্যাপের ভাষা বেছে নিন",
    calculationMethod: "নামাজের সময় গণনা পদ্ধতি",
    calculationMethodSelected: "নির্বাচিত",
    theme: "থিম সেটিং",
    hadith: "হাদিস সেটিং",
    hadithDesc: "প্রতিদিন ১টি বা প্রতিবার চালু হলে এলোমেলো",
    hadithDaily: "দৈনিক",
    hadithRandom: "এলো.",
    updateLocation: "লোকেশন আপডেট করুন",
    updateLocationDesc: "নামাজের সময়, কিবলা ও মসজিদ ডেটা রিফ্রেশ করুন",
    quranSource: "কুরআনের অডিও উৎস বেছে নিন (শীঘ্রই আসছে…)",
    mealSource: "তাফসির উৎস বেছে নিন (শীঘ্রই আসছে…)",
    contact: "আমাদের সাথে যোগাযোগ করুন",
    logout: "লগ আউট",
    languageChanged: "ভাষা নির্বাচিত হয়েছে।",
    locationUpdated: "লোকেশন আপডেট হয়েছে ✓",
    locationUpdatedDesc: "নামাজের সময় ও কিবলার দিক রিফ্রেশ হয়েছে।",
    locationError: "লোকেশন পাওয়া যায়নি",
    noMailApp: "এই ডিভাইসে কোনো মেইল অ্যাপ নেই।",
  },

  prayer: {
    fajr: "ফজর",
    sunrise: "সূর্যোদয়",
    dhuhr: "যোহর",
    asr: "আসর",
    maghrib: "মাগরিব",
    isha: "এশা",
    current: "এখন",
    remaining: "বাকি সময়",
  },

  home: {
    greeting: "স্বাগতম",
    today: "আজ",
  },

  ui: {
    loading: "লোড হচ্ছে…",
    error: "কিছু একটা ভুল হয়েছে।",
    retry: "আবার চেষ্টা করুন",
    save: "সংরক্ষণ করুন",
    cancel: "বাতিল",
    close: "বন্ধ করুন",
    back: "পিছনে",
    done: "সম্পন্ন",
    search: "খুঁজুন…",
    noData: "কোনো ডেটা পাওয়া যায়নি।",
  },
};

export default bn;
