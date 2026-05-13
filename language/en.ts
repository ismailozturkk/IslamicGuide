// language/en.ts — English
import { Translations } from "./tr";

const en: Translations = {
  appName: "Islamic Guide",

  settings: {
    title: "Settings",
    language: "Language",
    languageSubtitle: "Choose app language",
    calculationMethod: "Prayer Calculation Method",
    calculationMethodSelected: "Selected",
    theme: "Theme",
    hadith: "Hadith Setting",
    hadithDesc: "1 per day or random on each launch",
    hadithDaily: "Daily",
    hadithRandom: "Rand.",
    updateLocation: "Update Location",
    updateLocationDesc: "Refresh prayer times, qibla & mosque data",
    quranSource: "Choose Quran audio source (coming soon…)",
    mealSource: "Choose Tafsir source (coming soon…)",
    contact: "Contact Us",
    logout: "Log Out",
    languageChanged: "language selected.",
    locationUpdated: "Location Updated ✓",
    locationUpdatedDesc: "Prayer times and qibla direction refreshed.",
    locationError: "Location Unavailable",
    noMailApp: "No mail app found on this device.",
  },

  prayer: {
    fajr: "Fajr",
    sunrise: "Sunrise",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
    current: "NOW",
    remaining: "REMAINING",
  },

  home: {
    greeting: "Welcome",
    today: "Today",
  },

  ui: {
    loading: "Loading…",
    error: "Something went wrong.",
    retry: "Retry",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    back: "Back",
    done: "Done",
    search: "Search…",
    noData: "No data found.",
  },
};

export default en;
