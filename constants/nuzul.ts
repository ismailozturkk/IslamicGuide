/* Nüzul Sırası ekranında kaldığı yeri (0 tabanlı index) saklamak için
   ortak AsyncStorage anahtarı. Hem ekran hem ana sayfa widget'ı kullanır.
   NOT: Bu dosya bilerek `app/` dışında tutulur; aksi halde Expo Router onu
   bir route sanıp "missing the required default export" uyarısı verir. */
export const NUZUL_STORAGE_KEY = "nuzul_last_index";
