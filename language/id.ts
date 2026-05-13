// language/id.ts — Bahasa Indonesia
import { Translations } from "./tr";

const id: Translations = {
  appName: "Panduan Islam",

  settings: {
    title: "Pengaturan",
    language: "Bahasa",
    languageSubtitle: "Pilih bahasa aplikasi",
    calculationMethod: "Metode Perhitungan Waktu Salat",
    calculationMethodSelected: "Dipilih",
    theme: "Pengaturan Tema",
    hadith: "Pengaturan Hadis",
    hadithDesc: "1 per hari atau acak setiap kali dibuka",
    hadithDaily: "Harian",
    hadithRandom: "Acak",
    updateLocation: "Perbarui Lokasi",
    updateLocationDesc: "Segarkan waktu salat, kiblat & data masjid",
    quranSource: "Pilih sumber audio Al-Quran (segera hadir…)",
    mealSource: "Pilih sumber tafsir (segera hadir…)",
    contact: "Hubungi Kami",
    logout: "Keluar",
    languageChanged: "bahasa dipilih.",
    locationUpdated: "Lokasi Diperbarui ✓",
    locationUpdatedDesc: "Waktu salat dan arah kiblat telah diperbarui.",
    locationError: "Lokasi Tidak Tersedia",
    noMailApp: "Tidak ada aplikasi email di perangkat ini.",
  },

  prayer: {
    fajr: "Subuh",
    sunrise: "Syuruq",
    dhuhr: "Dzuhur",
    asr: "Ashar",
    maghrib: "Maghrib",
    isha: "Isya",
    current: "SEKARANG",
    remaining: "SISA WAKTU",
  },

  home: {
    greeting: "Selamat datang",
    today: "Hari ini",
  },

  ui: {
    loading: "Memuat…",
    error: "Terjadi kesalahan.",
    retry: "Coba Lagi",
    save: "Simpan",
    cancel: "Batal",
    close: "Tutup",
    back: "Kembali",
    done: "Selesai",
    search: "Cari…",
    noData: "Data tidak ditemukan.",
  },
};

export default id;
