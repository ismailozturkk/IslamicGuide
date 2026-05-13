// // services/NotificationService.js
// import notifee, { AndroidImportance } from "@notifee/react-native";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { Platform } from "react-native";

// // ── Sabitler ──────────────────────────────────────────────────────────────────
// const CHANNEL_ID = "ezan_vakitleri";
// const NOTIF_ID = "ezan_surekli";
// const STORAGE_KEY = "app_settings";

// const PRAYER_LABELS = {
//   Fajr: "İmsak",
//   Sunrise: "Güneş",
//   Dhuhr: "Öğle",
//   Asr: "İkindi",
//   Maghrib: "Akşam",
//   Isha: "Yatsı",
// };

// const PRAYER_ORDER = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

// // ── Yardımcı: HH:mm → bugünün Date nesnesi ────────────────────────────────────
// function timeStrToDate(timeStr) {
//   const [h, m] = timeStr.split(":").map(Number);
//   const d = new Date();
//   d.setHours(h, m, 0, 0);
//   return d;
// }

// // ── Yardımcı: ms farkını "X sa Y dk" formatına çevir ─────────────────────────
// function formatDiff(ms) {
//   if (ms <= 0) return "az önce";
//   const totalSec = Math.floor(ms / 1000);
//   const h = Math.floor(totalSec / 3600);
//   const m = Math.floor((totalSec % 3600) / 60);
//   if (h > 0) return `${h} sa ${m} dk`;
//   return `${m} dk`;
// }

// // ── AsyncStorage'dan namaz vakitlerini oku ────────────────────────────────────
// async function getPrayerTimesFromStorage() {
//   try {
//     const raw = await AsyncStorage.getItem(STORAGE_KEY);
//     if (!raw) return null;
//     const parsed = JSON.parse(raw);
//     return parsed?.prayerTimes ?? null;
//   } catch {
//     return null;
//   }
// }

// // ── Şu anki vakti ve sıradaki vakti hesapla ──────────────────────────────────
// function computeCurrentAndNext(times) {
//   const now = new Date();
//   const nowStr = `${now.getHours().toString().padStart(2, "0")}:${now
//     .getMinutes()
//     .toString()
//     .padStart(2, "0")}`;

//   let currentKey = "Isha"; // default: geceyi Yatsı döneminde say
//   let nextKey = "Fajr";

//   for (let i = 0; i < PRAYER_ORDER.length; i++) {
//     const key = PRAYER_ORDER[i];
//     const nextIndex = (i + 1) % PRAYER_ORDER.length;
//     const nextK = PRAYER_ORDER[nextIndex];

//     const start = times[key];
//     const end = times[nextK];

//     if (!start || !end) continue;

//     if (end > start) {
//       // Normal aralık (örn. 06:00 → 13:00)
//       if (nowStr >= start && nowStr < end) {
//         currentKey = key;
//         nextKey = nextK;
//         break;
//       }
//     } else {
//       // Gece yarısı geçen Yatsı → Fajr aralığı
//       if (nowStr >= start || nowStr < end) {
//         currentKey = key;
//         nextKey = nextK;
//         break;
//       }
//     }
//   }

//   const nextTimeStr = times[nextKey];
//   let nextDate = timeStrToDate(nextTimeStr);
//   // Eğer sıradaki vakit bugün geçmişse yarına taşı (Isha→Fajr durumu)
//   if (nextDate <= new Date()) {
//     nextDate.setDate(nextDate.getDate() + 1);
//   }

//   const diffMs = nextDate.getTime() - Date.now();

//   return {
//     currentKey,
//     nextKey,
//     nextTimeStr,
//     timeLeftStr: formatDiff(diffMs),
//     currentTimeStr: times[currentKey] ?? "--:--",
//   };
// }

// // ── Bildirimi göster/güncelle ─────────────────────────────────────────────────
// async function displayPrayerNotification(channelId, times) {
//   const { currentKey, nextKey, timeLeftStr, currentTimeStr, nextTimeStr } =
//     computeCurrentAndNext(times);

//   const currentLabel = PRAYER_LABELS[currentKey] ?? currentKey;
//   const nextLabel = PRAYER_LABELS[nextKey] ?? nextKey;

//   await notifee.displayNotification({
//     id: NOTIF_ID,
//     title: `🕌 Şu an: ${currentLabel} (${currentTimeStr})`,
//     body: `Sıradaki: ${nextLabel} ${nextTimeStr} — ${timeLeftStr} kaldı`,
//     android: {
//       channelId,
//       ongoing: true, // Kullanıcı kapatamaz
//       asForegroundService: true,
//       smallIcon: "ic_notification", // android/app/src/main/res içinde olmalı, yoksa varsayılan kullanılır
//       color: "#10b981",
//       pressAction: { id: "default" },
//     },
//   });
// }

// // ── Foreground Service kaydı (bir kez yapılır, uygulama yaşam döngüsü boyunca) ──
// let _serviceRegistered = false;

// function registerForegroundService() {
//   if (_serviceRegistered) return;
//   _serviceRegistered = true;

//   notifee.registerForegroundService(() => {
//     return new Promise((_resolve, _reject) => {
//       // Bu Promise hiçbir zaman resolve edilmez → servis yaşamaya devam eder.
//       // Interval her dakika başı bildirimi günceller.
//       const tick = async () => {
//         try {
//           const times = await getPrayerTimesFromStorage();
//           if (!times) return;

//           // Kanalın varlığını garantile
//           const existingChannel = await notifee.getChannel(CHANNEL_ID);
//           const channelId = existingChannel
//             ? CHANNEL_ID
//             : await notifee.createChannel({
//                 id: CHANNEL_ID,
//                 name: "Ezan Vakitleri",
//                 importance: AndroidImportance.LOW,
//                 sound: "default",
//               });

//           await displayPrayerNotification(channelId, times);
//         } catch (e) {
//           console.log("[NotificationService] tick error:", e);
//         }
//       };

//       tick(); // ilk çalıştırma
//       const interval = setInterval(tick, 60_000); // her dakika

//       // Servis durdurulursa interval'ı temizle
//       // (notifee.stopForegroundService() çağrısında Promise reject edilebilir —
//       //  ama biz burada önerilen "never-resolve" pattern'ı kullanıyoruz)
//       return () => clearInterval(interval);
//     });
//   });
// }

// // ── Dışa aktarılan ana fonksiyon ──────────────────────────────────────────────
// /**
//  * Uygulamanın _layout.tsx'inden çağrılır.
//  * Android'de kalıcı foreground-service bildirimi başlatır.
//  * iOS'ta basit bir bildirim render eder (iOS'ta foreground service yoktur).
//  */
// export async function startPrayerNotification() {
//   // Sadece Android'de foreground service desteklenir
//   if (Platform.OS !== "android") return;

//   try {
//     // İzin al
//     await notifee.requestPermission();

//     // Kanal oluştur (zaten varsa günceller)
//     const channelId = await notifee.createChannel({
//       id: CHANNEL_ID,
//       name: "Ezan Vakitleri",
//       importance: AndroidImportance.LOW,
//     });

//     // Foreground service'i kaydet
//     registerForegroundService();

//     // Vakitler hazırsa hemen göster, değilse servis ilk tick'te gösterir
//     const times = await getPrayerTimesFromStorage();
//     if (times) {
//       await displayPrayerNotification(channelId, times);
//     } else {
//       // Vakitler henüz yüklenmemiş — yer tutucu bildirim
//       await notifee.displayNotification({
//         id: NOTIF_ID,
//         title: "🕌 Namaz Vakitleri",
//         body: "Vakitler yükleniyor…",
//         android: {
//           channelId,
//           ongoing: true,
//           asForegroundService: true,
//           color: "#10b981",
//           pressAction: { id: "default" },
//         },
//       });
//     }
//   } catch (e) {
//     console.log("[NotificationService] startPrayerNotification error:", e);
//   }
// }

// /**
//  * Vakitler güncellendiğinde (WorshipContext içinden) bildirimi tazele.
//  * WorshipContext'teki updateWorshipState'den sonra çağrılabilir.
//  */
// export async function refreshPrayerNotification() {
//   if (Platform.OS !== "android") return;
//   try {
//     const times = await getPrayerTimesFromStorage();
//     if (!times) return;
//     const channelId = await notifee.createChannel({
//       id: CHANNEL_ID,
//       name: "Ezan Vakitleri",
//       importance: AndroidImportance.LOW,
//     });
//     await displayPrayerNotification(channelId, times);
//   } catch (e) {
//     console.log("[NotificationService] refreshPrayerNotification error:", e);
//   }
// }

// /**
//  * Kalıcı bildirimi durdur (oturum kapatma / ayarlar gibi durumlar için).
//  */
// export async function stopPrayerNotification() {
//   try {
//     await notifee.stopForegroundService();
//     await notifee.cancelNotification(NOTIF_ID);
//   } catch (e) {
//     console.log("[NotificationService] stopPrayerNotification error:", e);
//   }
// }

// Bildirim servisi şu an devre dışı.
// Import edenler hata almasın diye no-op stub'lar export ediliyor.
export async function startPrayerNotification() {}
export async function refreshPrayerNotification() {}
export async function stopPrayerNotification() {}
