import * as ExpoNotifications from "expo-notifications";
import type { DateTriggerInput } from "expo-notifications";
import type { Reminder } from "@/context/RemindersContext";
import { Platform } from "react-native";
import {
  CHANNEL_PRAYER_ALERT,
  CHANNEL_REMINDER,
} from "./NotifeeService";
import { isJumuahPrayer, parseTimeParts, type PrayerTimes } from "./prayerTimeUtils";

// ─── Identifier prefix'leri ───────────────────────────────────────────────────
const PRAYER_ALERT_PREFIX = "prayer_alert_";
const REMINDER_PREFIX     = "reminder_";

// ─── Sabitler ─────────────────────────────────────────────────────────────────
const PRAYER_LABELS: Record<string, string> = {
  Fajr: "İmsak",
  Sunrise: "Güneş",
  Dhuhr: "Öğle",
  Asr: "İkindi",
  Maghrib: "Akşam",
  Isha: "Yatsı",
};

const PRAYER_ALERT_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

// ─── Ön plan bildirimleri de göster ──────────────────────────────────────────
ExpoNotifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── İzin ─────────────────────────────────────────────────────────────────────
/**
 * Bildirim iznini ister. "already" = zaten vardı, "granted" = bu çağrıda verildi
 * (bildirimlerin hemen tazelenmesi gerekir), "denied" = verilmedi.
 */
export async function requestExpoNotificationPermission(): Promise<
  "already" | "granted" | "denied"
> {
  const { status: existing } = await ExpoNotifications.getPermissionsAsync();
  if (existing === "granted") return "already";
  const { status } = await ExpoNotifications.requestPermissionsAsync();
  return status === "granted" ? "granted" : "denied";
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createDateTrigger(date: Date, channelId: string): DateTriggerInput {
  return {
    type: ExpoNotifications.SchedulableTriggerInputTypes.DATE,
    date,
    ...(Platform.OS === "android" ? { channelId } : {}),
  };
}

// ─── Namaz Vakti Uyarıları ────────────────────────────────────────────────────
/**
 * Her namaz vakti için minutesBefore dakika önce zamanlanmış bildirim oluşturur.
 * Varsayılan olarak yalnızca bugünün namazlarını planlar; bu fonksiyona tek günün
 * vakitleri geldiği için gelecek günlere aynı saatleri kopyalamaz.
 * Çağrılmadan önce eski prayer_alert_* bildirimleri otomatik iptal edilir.
 */
export async function schedulePrayerAlerts(
  times: PrayerTimes,
  minutesBefore: number,
  daysAhead = 1,
): Promise<void> {
  await cancelAllPrayerAlerts();

  const now = new Date();
  const normalizedDaysAhead = Math.max(1, Math.floor(daysAhead));

  for (let dayOffset = 0; dayOffset < normalizedDaysAhead; dayOffset++) {
    for (const prayerKey of PRAYER_ALERT_ORDER) {
      const timeStr = times[prayerKey];
      if (!timeStr) continue;

      const parts = parseTimeParts(timeStr);
      if (!parts) continue;

      const prayerDate = new Date();
      prayerDate.setDate(prayerDate.getDate() + dayOffset);
      prayerDate.setHours(parts.hours, parts.minutes, 0, 0);

      // minutesBefore = 0 ise tam vakit saatinde; JS negatif dk'yı otomatik saate taşır
      const triggerDate = new Date(prayerDate);
      triggerDate.setMinutes(triggerDate.getMinutes() - minutesBefore);

      if (triggerDate <= now) continue; // Geçmiş vakitleri atla

      const dateKey = formatLocalDateKey(triggerDate);
      // Etiket vaktin kendi gününe göre: cuma günü öğle → "Cuma".
      const label = isJumuahPrayer(prayerKey, prayerDate)
        ? "Cuma"
        : (PRAYER_LABELS[prayerKey] ?? prayerKey);

      const titleSuffix =
        minutesBefore > 0 ? `${minutesBefore} dakika kaldı` : "vakti girdi";
      const bodySuffix =
        minutesBefore > 0 ? `${timeStr}'de başlayacak` : "başladı";

      await ExpoNotifications.scheduleNotificationAsync({
        identifier: `${PRAYER_ALERT_PREFIX}${prayerKey}_${dateKey}`,
        content: {
          title: `🕌 ${label} ${titleSuffix}`,
          body: `${label} namazı ${bodySuffix}`,
          sound: true,
          data: { type: "prayer_alert", prayerKey },
        },
        trigger: createDateTrigger(triggerDate, CHANNEL_PRAYER_ALERT),
      });
    }
  }
}

export async function cancelAllPrayerAlerts(): Promise<void> {
  const scheduled = await ExpoNotifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(PRAYER_ALERT_PREFIX))
      .map((n) => ExpoNotifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

// ─── Hatırlatıcı Bildirimleri ─────────────────────────────────────────────────
/**
 * Reminder'ın date + time'ına göre zamanlanmış bildirim oluşturur.
 * time alanı yoksa (sadece tarih) bildirim planlanmaz.
 */
export async function scheduleReminderNotification(reminder: Reminder): Promise<void> {
  if (!reminder.time) return;

  const reminderTime = parseTimeParts(reminder.time);
  if (!reminderTime) return;

  const [year, month, day] = reminder.date.split("-").map(Number);
  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day)
  ) {
    return;
  }

  const triggerDate = new Date(
    year,
    month - 1,
    day,
    reminderTime.hours,
    reminderTime.minutes,
    0,
    0,
  );

  if (triggerDate <= new Date()) return; // Geçmiş tarihleri atla

  await ExpoNotifications.scheduleNotificationAsync({
    identifier: `${REMINDER_PREFIX}${reminder.id}`,
    content: {
      title: "📅 Hatırlatıcı",
      body: reminder.title,
      sound: true,
      data: { type: "reminder", reminderId: reminder.id },
    },
    trigger: createDateTrigger(triggerDate, CHANNEL_REMINDER),
  });
}

export async function cancelReminderNotification(reminderId: string): Promise<void> {
  await ExpoNotifications.cancelScheduledNotificationAsync(
    `${REMINDER_PREFIX}${reminderId}`,
  ).catch(() => {});
}

export async function cancelAllReminderNotifications(): Promise<void> {
  const scheduled = await ExpoNotifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(REMINDER_PREFIX))
      .map((n) => ExpoNotifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

// ─── Bildirime Tıklama Listener ───────────────────────────────────────────────
export type NotificationResponseHandler = (
  type: string,
  data: Record<string, unknown>,
) => void;

/**
 * Kullanıcı bir bildirimi tıkladığında çağrılır.
 * Dönen fonksiyon çağrıldığında listener kaldırılır (cleanup için kullan).
 */
export function addNotificationResponseListener(
  handler: NotificationResponseHandler,
): () => void {
  const handle = (response: ExpoNotifications.NotificationResponse) => {
    const data = (response.notification.request.content.data ?? {}) as Record<string, unknown>;
    // Aynı dokunuş, dinleyici yeniden kurulunca ikinci kez işlenmesin.
    ExpoNotifications.clearLastNotificationResponse();
    handler((data.type as string) ?? "unknown", data);
  };
  // Uygulama kapalıyken bildirime dokunulduysa olay, dinleyici kurulmadan önce
  // gerçekleşmiştir; kaçırmamak için son yanıt ayrıca okunur.
  const last = ExpoNotifications.getLastNotificationResponse();
  if (last) handle(last);
  const sub = ExpoNotifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
