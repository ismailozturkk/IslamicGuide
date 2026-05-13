// language/tr.ts — Türkçe
const tr = {
  // Genel
  appName: "Islamic Guide",

  // Ayarlar Ekranı
  settings: {
    title: "Ayarlar",
    language: "Dil Seçimi",
    languageSubtitle: "Uygulama dilini seçin",
    calculationMethod: "Vakit Hesaplama Yöntemi",
    calculationMethodSelected: "Seçili",
    theme: "Tema Ayarı",
    hadith: "Hadis Ayarı",
    hadithDesc: "Her gün 1 tane veya her girişte rastgele 1 tane",
    hadithDaily: "Günlük",
    hadithRandom: "Rast.",
    updateLocation: "Konumu Güncelle",
    updateLocationDesc: "Namaz, kıble ve cami verilerini yenile",
    quranSource: "Kur'an-ı ses Kaynağını seçin (çok yakında…)",
    mealSource: "Meal Kaynağını seçin (çok yakında…)",
    contact: "Bize ulaşın",
    logout: "Çıkış Yap",
    languageChanged: "dili seçildi.",
    locationUpdated: "Konum Güncellendi ✓",
    locationUpdatedDesc: "Namaz vakitleri ve kıble yönü yenilendi.",
    locationError: "Konum Alınamadı",
    noMailApp: "Cihazınızda mail uygulaması kurulu değil.",
  },

  // Namaz Vakitleri
  prayer: {
    fajr: "İmsak",
    sunrise: "Güneş",
    dhuhr: "Öğle",
    asr: "İkindi",
    maghrib: "Akşam",
    isha: "Yatsı",
    current: "ŞU AN",
    remaining: "KALAN SÜRE",
  },

  // Ana Ekran
  home: {
    greeting: "Hoş geldiniz",
    today: "Bugün",
  },

  // Genel UI
  ui: {
    loading: "Yükleniyor…",
    error: "Bir hata oluştu.",
    retry: "Tekrar Dene",
    save: "Kaydet",
    cancel: "İptal",
    close: "Kapat",
    back: "Geri",
    done: "Tamam",
    search: "Ara…",
    noData: "Veri bulunamadı.",
  },
};

export default tr;
export type Translations = typeof tr;
