import { NativeModules, Platform } from "react-native";
import type { ThemePalette } from "@/theme/Theme";
import { formatPrayerTime, type PrayerTimes } from "./prayerTimeUtils";

const { PrayerWidgetModule } = NativeModules;

function hasNativeMethod(name: string): boolean {
  return (
    Platform.OS === "android" &&
    !!PrayerWidgetModule &&
    typeof PrayerWidgetModule[name] === "function"
  );
}

/**
 * Namaz verisini native'e yazan TEK yol. Vakitlerin sahibi WorshipContext'tir
 * ve yalnızca o çağırır; başka bir modülün önbellekteki (eski) veriyle üzerine
 * yazması böylece mümkün olmaz.
 */
export async function updatePrayerWidget(
  times?: PrayerTimes | null,
  locationName?: string | null,
  dateMeta?: { readable?: string | null; hijri?: string | null },
  scheduleConfig?: {
    latitude: number;
    longitude: number;
    calculationMethod: number;
    schedule?: Record<string, unknown> | null;
  },
): Promise<void> {
  if (Platform.OS !== "android" || !times || !PrayerWidgetModule) return;

  // Yalnızca HAM vakitler + konum/tarih gönderilir. Şimdiki/sıradaki vakit,
  // kalan süre ve tüm zamanlama native tarafta (PrayerWidgetRefresher) yürür;
  // vakit geçişleri uygulama kapalıyken de AlarmManager ile işlenir.
  PrayerWidgetModule.updatePrayerWidget({
    locationName: locationName || "Konum",
    fajr: formatPrayerTime(times.Fajr),
    sunrise: formatPrayerTime(times.Sunrise),
    dhuhr: formatPrayerTime(times.Dhuhr),
    asr: formatPrayerTime(times.Asr),
    maghrib: formatPrayerTime(times.Maghrib),
    isha: formatPrayerTime(times.Isha),
    dateReadable: dateMeta?.readable || "",
    dateHijri: dateMeta?.hijri || "",
    ...(scheduleConfig
      ? {
          latitude: scheduleConfig.latitude,
          longitude: scheduleConfig.longitude,
          calculationMethod: scheduleConfig.calculationMethod,
          scheduleJson: scheduleConfig.schedule
            ? JSON.stringify(scheduleConfig.schedule)
            : null,
        }
      : {}),
  });
}

/**
 * Kalıcı namaz bildirimini açar/kapatır (tamamen native). İçerik, native'e
 * updatePrayerWidget ile yazılmış vakitlerden türetilir; bu çağrı vakit taşımaz.
 */
export async function setPersistentNotification(enabled: boolean): Promise<void> {
  if (!hasNativeMethod("setPersistentNotificationEnabled")) return;
  await PrayerWidgetModule.setPersistentNotificationEnabled(enabled);
}

/** Kalıcı bildirimi içerik aynı olsa bile yeniden basar + widget'ları tazeler. */
export async function refreshPersistentNotification(): Promise<void> {
  if (!hasNativeMethod("refreshPersistentNotification")) return;
  await PrayerWidgetModule.refreshPersistentNotification();
}

export interface PersistentNotificationStatus {
  /** Kullanıcı ayarı (native'deki kopya). */
  enabled: boolean;
  /** Bildirim şu an bildirim çubuğunda duruyor mu? */
  showing: boolean;
  /** Uygulama bildirimleri / POST_NOTIFICATIONS izni açık mı? */
  notificationsAllowed: boolean;
  /** "Namaz Vakti Durumu" kanalı açık mı? */
  channelEnabled: boolean;
  /** Tam zamanlı alarm izni (Android 12+) var mı? */
  exactAlarmsAllowed: boolean;
  hasPrayerTimes: boolean;
  /** Bir sonraki otomatik güncellemenin zamanı (vakit geçişi / gece yarısı). */
  nextUpdateAtMillis: number | null;
}

/** Kalıcı bildirimin gerçek durumu; desteklenmeyen platformda null. */
export async function getPersistentNotificationStatus(): Promise<PersistentNotificationStatus | null> {
  if (!hasNativeMethod("getPersistentNotificationStatus")) return null;
  try {
    return await PrayerWidgetModule.getPersistentNotificationStatus();
  } catch {
    return null;
  }
}

/** Bildirim ayarlarını açar (uygulama ya da doğrudan "Namaz Vakti Durumu" kanalı). */
export async function openNotificationSettings(): Promise<void> {
  if (!hasNativeMethod("openNotificationSettings")) return;
  await PrayerWidgetModule.openNotificationSettings();
}

/** Android 12+ "Alarmlar ve hatırlatıcılar" izin ekranını açar. */
export async function openExactAlarmSettings(): Promise<void> {
  if (!hasNativeMethod("openExactAlarmSettings")) return;
  await PrayerWidgetModule.openExactAlarmSettings();
}

// ─── Ezan (namaz vakti) uyarıları ────────────────────────────────────────────
/**
 * Ezan uyarılarını native zincirin yürütüp yürütemeyeceğini söyler.
 * Eski/native modülü olmayan derlemelerde false döner; NotificationManager o
 * durumda expo-notifications yedeğine düşer.
 */
export function hasNativePrayerAlerts(): boolean {
  return hasNativeMethod("setPrayerAlertConfig");
}

/**
 * Ezan uyarı ayarını native'e yazar. Zamanlamayı native yapar: cihazda tutulan
 * ~3 aylık takvimden beslenen, her tetiklemede kendini yeniden kuran tek bir
 * exact alarm zinciri. Uygulama açılmasa da doğru saatlerde çalışmaya devam eder.
 */
export async function setPrayerAlertConfig(
  enabled: boolean,
  minutesBefore: number,
): Promise<void> {
  if (!hasNativePrayerAlerts()) return;
  await PrayerWidgetModule.setPrayerAlertConfig({ enabled, minutesBefore });
}

export interface NextPrayerAlert {
  enabled: boolean;
  minutesBefore: number;
  prayerKey: string | null;
  prayerLabel: string | null;
  prayerTime: string | null;
  alertAtMillis: number | null;
}

/** Bekleyen (kurulu) ezan uyarısı — ayar ekranındaki durum satırı için. */
export async function getNextPrayerAlert(): Promise<NextPrayerAlert | null> {
  if (!hasNativeMethod("getNextPrayerAlert")) return null;
  try {
    return await PrayerWidgetModule.getNextPrayerAlert();
  } catch {
    return null;
  }
}

// ─── Pil optimizasyonu muafiyeti ─────────────────────────────────────────────
/**
 * Uygulama pil optimizasyonundan muaf mı? Muaf değilse üretici pil yönetimi
 * exact alarm zincirlerini ve WorkManager işlerini durdurabilir — yani kalıcı
 * bildirim donar, ezan uyarıları düşmez.
 *
 * Desteklenmeyen platform/derlemede null döner (UI satırı gizlenir).
 */
export async function isIgnoringBatteryOptimizations(): Promise<boolean | null> {
  if (!hasNativeMethod("isIgnoringBatteryOptimizations")) return null;
  try {
    return await PrayerWidgetModule.isIgnoringBatteryOptimizations();
  } catch {
    return null;
  }
}

/**
 * Muafiyet için sistem ekranını açar. Kararı kullanıcı verir; dönen değer
 * hangi ekranın açıldığını söyler ("dialog" = tek dokunuşluk onay,
 * "settings" = muafiyet listesi, "unsupported" = Android 6 öncesi).
 */
export async function requestIgnoreBatteryOptimizations(): Promise<
  "dialog" | "settings" | "unsupported" | null
> {
  if (!hasNativeMethod("requestIgnoreBatteryOptimizations")) return null;
  return await PrayerWidgetModule.requestIgnoreBatteryOptimizations();
}

export interface PersistentNotificationOptions {
  showChronometer: boolean;
  showProgress: boolean;
  showSchedule: boolean;
  showLocationDate: boolean;
  accentMode: "dynamic" | "theme";
}

/**
 * Kalıcı bildirim görünüm seçeneklerini native'e yazar ve (açıksa) bildirimi
 * anında tazeler. Seçenekler prefs'te saklanır; native render bunlara bakar.
 */
export async function setNotificationOptions(
  opts: PersistentNotificationOptions,
): Promise<void> {
  if (!hasNativeMethod("setNotificationOptions")) return;
  await PrayerWidgetModule.setNotificationOptions({
    notifShowChronometer: opts.showChronometer,
    notifShowProgress: opts.showProgress,
    notifShowSchedule: opts.showSchedule,
    notifShowLocationDate: opts.showLocationDate,
    notifAccentMode: opts.accentMode,
  });
}

export async function syncPrayerTrackingWindow(
  history: Record<string, number[]>
): Promise<void> {
  if (Platform.OS !== "android" || !PrayerWidgetModule) return;

  const data: Record<string, boolean> = {};

  // Son 14 gün ve gelecek 2 gün (toplam 16 gün)
  for (let offset = -14; offset <= 2; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const dateKey = `${y}-${m}-${day}`;
    
    const dayHistory = history[dateKey] || [];
    data[`track_${dateKey}_0`] = dayHistory.includes(0);
    data[`track_${dateKey}_1`] = dayHistory.includes(1);
    data[`track_${dateKey}_2`] = dayHistory.includes(2);
    data[`track_${dateKey}_3`] = dayHistory.includes(3);
    data[`track_${dateKey}_4`] = dayHistory.includes(4);
  }

  PrayerWidgetModule.syncPrayerTrackingWindow(data);
}

export interface PendingTrackingUpdate {
  /** "YYYY-MM-DD" */
  date: string;
  prayerId: number;
  /** Widget'taki güncel durum (kılındı mı). */
  done: boolean;
}

/**
 * Widget'tan yapılıp uygulamaya henüz işlenmemiş işaretlemeler. Native taraf
 * okunanları temizler; dönen kayıtlar mutlaka geçmişe yazılmalıdır.
 */
export async function getPendingTrackingUpdates(): Promise<PendingTrackingUpdate[]> {
  if (!hasNativeMethod("getPendingTrackingUpdates")) return [];
  const pending: Record<string, boolean> =
    (await PrayerWidgetModule.getPendingTrackingUpdates()) ?? {};
  return Object.entries(pending).flatMap(([key, done]) => {
    const match = key.match(/^pending_(\d{4}-\d{2}-\d{2})_([0-4])$/);
    return match ? [{ date: match[1], prayerId: Number(match[2]), done }] : [];
  });
}

/**
 * Uygulamadaki seçili temanın çözülmüş paletini widget'lara ve kalıcı bildirime
 * aktarır. Native taraf renkleri yazıp hepsini yeniden çizer.
 */
export async function updateWidgetTheme(theme: ThemePalette): Promise<void> {
  if (!hasNativeMethod("updateWidgetTheme")) return;

  PrayerWidgetModule.updateWidgetTheme({
    bg: theme.ui.level1,
    surface: theme.ui.level2,
    surface2: theme.ui.level3,
    border: theme.ui.level4,
    textPrimary: theme.text.level1,
    textSecondary: theme.text.level3,
    textMuted: theme.text.level5,
    accent: theme.accent,
    emerald: theme.brand.emerald,
    gold: theme.brand.gold,
  });
}
