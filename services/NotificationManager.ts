/**
 * NotificationManager
 * ────────────────────
 * Uygulamanın bildirim AYARLARI için tek giriş noktası.
 *
 * Android'de kalıcı namaz bildirimi ve ezan uyarıları tamamen native yürür
 * (PrayerWidgetRefresher / PrayerAlertScheduler). Bu modül yalnızca:
 *   - izin ister ve kanalları hazırlar,
 *   - kullanıcı ayarlarını (aç/kapat, "kaç dk önce") native'e iletir,
 *   - native modülü olmayan platformda (iOS) ezan uyarılarını expo ile planlar.
 *
 * Namaz VAKİTLERİNİ native'e yalnızca WorshipContext (updatePrayerWidget) yazar.
 * Bu modül vakit taşımaz; böylece önbellekteki eski vakit/konum, taze verinin
 * üzerine yazılamaz.
 *
 * Kullanım akışı:
 *   1. _layout.tsx → initNotificationManager()    (bir kez, açılışta)
 *   2. _layout.tsx → updateNotificationConfig()   (ayarlar yüklenince / değişince)
 *   3. WorshipContext → onPrayerTimesLoaded()     (vakitler her yüklendiğinde)
 *   4. RemindersContext → onReminderAdded/Removed()
 */

import { Platform } from "react-native";
import type { Reminder } from "@/context/RemindersContext";
import { createNotifeeChannels, addNotifeePressListener } from "./NotifeeService";
import type { PrayerTimes } from "./prayerTimeUtils";
import {
  getPersistentNotificationStatus,
  hasNativePrayerAlerts,
  refreshPersistentNotification,
  setPersistentNotification,
  setPrayerAlertConfig,
} from "./PrayerWidgetService";
import {
  requestExpoNotificationPermission,
  schedulePrayerAlerts,
  cancelAllPrayerAlerts,
  scheduleReminderNotification,
  cancelReminderNotification,
  addNotificationResponseListener,
  type NotificationResponseHandler,
} from "./ExpoNotificationService";

// ─── Config ───────────────────────────────────────────────────────────────────
export interface NotificationConfig {
  /** Status bar'da sürekli namaz vakti göster (Android only) */
  persistentEnabled: boolean;
  /** Her namaz vaktinden X dakika önce zamanlanmış uyarı gönder */
  prayerAlertEnabled: boolean;
  /** Uyarı kaç dakika önce çıksın */
  prayerAlertMinutesBefore: number;
}

const DEFAULT_CONFIG: NotificationConfig = {
  persistentEnabled: true,
  prayerAlertEnabled: true,
  prayerAlertMinutesBefore: 10,
};

/** notify() sonrası bildirimin sistemde "aktif" görünmesi için tanınan süre. */
export const NOTIFICATION_SETTLE_MS = 400;

// ─── Manager state ────────────────────────────────────────────────────────────
let _initialized = false;
let _initPromise: Promise<void> | null = null;
let _config: NotificationConfig = { ...DEFAULT_CONFIG };
/** Yalnızca expo yedeği (iOS) için; Android native takvimi kullanır. */
let _currentTimes: PrayerTimes | null = null;
let _responseUnsubscribe: (() => void) | null = null;
let _notifeePressUnsubscribe: (() => void) | null = null;
/** Native zincire geçişte eski expo planlarını bir kez temizledik mi? */
let _legacyExpoAlertsPurged = false;

function _setNotificationResponseHandler(
  onNotificationTap: NotificationResponseHandler,
): void {
  _responseUnsubscribe?.();
  _notifeePressUnsubscribe?.();

  _responseUnsubscribe = addNotificationResponseListener(onNotificationTap);
  _notifeePressUnsubscribe = addNotifeePressListener((actionId, data) => {
    const type =
      actionId === "default"
        ? ((data.type as string | undefined) ?? "notifee_press")
        : actionId;

    onNotificationTap(type, { ...data, actionId });
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
export async function initNotificationManager(
  config?: Partial<NotificationConfig>,
  onNotificationTap?: NotificationResponseHandler,
): Promise<void> {
  if (config) _config = { ..._config, ...config };

  if (_initialized) {
    if (onNotificationTap) _setNotificationResponseHandler(onNotificationTap);
    return;
  }

  if (!_initPromise) {
    _initPromise = (async () => {
      const permission = await requestExpoNotificationPermission();
      await createNotifeeChannels();
      _initialized = true;
      // İzin bu açılışta verildiyse kalıcı bildirim bir sonraki vakit geçişini
      // beklemeden hemen görünsün (izinsiz yapılan ilk senkronizasyon atlanmıştı).
      if (permission === "granted") {
        await refreshPersistentNotification().catch(() => {});
      }
    })();
  }

  try {
    await _initPromise;
  } catch (error) {
    _initPromise = null;
    _initialized = false;
    throw error;
  }

  if (onNotificationTap) _setNotificationResponseHandler(onNotificationTap);
}

// ─── Ezan (namaz vakti) uyarıları ────────────────────────────────────────────
/**
 * Android'de zamanlama TAMAMEN NATIVE'dir (PrayerAlertScheduler): cihazdaki
 * ~3 aylık takvimden beslenen, her tetiklemede kendini yeniden kuran tek bir
 * exact alarm zinciri. JS yalnızca aç/kapat + "kaç dakika önce" bilgisini iletir.
 * Expo yolu yalnızca iOS ve native modülü olmayan derlemeler için yedektir.
 */
async function _syncPrayerAlerts(times: PrayerTimes | null): Promise<void> {
  if (hasNativePrayerAlerts()) {
    // Native zincire geçiş: daha önce expo ile planlanmış uyarılar hâlâ
    // kuyrukta olabilir → çift bildirim olmaması için bir kez temizle.
    if (!_legacyExpoAlertsPurged) {
      _legacyExpoAlertsPurged = true;
      await cancelAllPrayerAlerts().catch(() => {});
    }
    await setPrayerAlertConfig(
      _config.prayerAlertEnabled,
      _config.prayerAlertMinutesBefore,
    ).catch(() => {});
    return;
  }

  if (!_config.prayerAlertEnabled) {
    await cancelAllPrayerAlerts().catch(() => {});
    return;
  }
  if (!times) return;
  await schedulePrayerAlerts(times, _config.prayerAlertMinutesBefore, 7);
}

// ─── Vakitler yüklendiğinde ───────────────────────────────────────────────────
/**
 * Vakitler (depodan ya da API'den) her yüklendiğinde çağrılır. Kalıcı bildirim
 * için bir şey yapmaz: vakitler native'e zaten updatePrayerWidget ile yazılır ve
 * native bildirimi kendisi günceller.
 */
export async function onPrayerTimesLoaded(times: PrayerTimes): Promise<void> {
  if (!_initialized) await initNotificationManager();
  _currentTimes = times;
  await _syncPrayerAlerts(times);
}

/**
 * Ayar ekranındaki "Yenile": kalıcı bildirimi zorla yeniden basar.
 * @returns Bildirim şu an görünüyor mu (native'in gerçek durumu).
 */
export async function refreshPersistentPrayerNotification(): Promise<boolean> {
  if (Platform.OS !== "android" || !_config.persistentEnabled) return false;
  if (!_initialized) await initNotificationManager();
  await refreshPersistentNotification();
  // Sistem bildirimi kuyruktan işleyip "aktif" listesine birkaç yüz ms içinde alır.
  await new Promise((resolve) => setTimeout(resolve, NOTIFICATION_SETTLE_MS));
  const status = await getPersistentNotificationStatus();
  return status?.showing ?? false;
}

// ─── Config güncelleme ────────────────────────────────────────────────────────
export async function updateNotificationConfig(
  updates: Partial<NotificationConfig>,
): Promise<void> {
  if (!_initialized) await initNotificationManager();
  _config = { ..._config, ...updates };

  // Native bayrak kalıcıdır; açıkken içerik native'deki vakitlerden türetilir.
  if (Platform.OS === "android") {
    await setPersistentNotification(_config.persistentEnabled).catch(() => {});
  }

  // Ezan uyarıları vakitlerden bağımsız senkronlanır: native zincir saatleri
  // kendi önbelleğinden okur.
  await _syncPrayerAlerts(_currentTimes);
}

// ─── Hatırlatıcılar ───────────────────────────────────────────────────────────
export async function onReminderAdded(reminder: Reminder): Promise<void> {
  if (!_initialized) await initNotificationManager();
  await scheduleReminderNotification(reminder);
}

export async function onReminderRemoved(reminderId: string): Promise<void> {
  if (!_initialized) await initNotificationManager();
  await cancelReminderNotification(reminderId);
}

// ─── Temizlik ─────────────────────────────────────────────────────────────────
export async function cleanupNotificationManager(): Promise<void> {
  _responseUnsubscribe?.();
  _notifeePressUnsubscribe?.();
  _responseUnsubscribe = null;
  _notifeePressUnsubscribe = null;
  // Kalıcı bildirimi burada KAPATMIYORUZ — uygulama kapansa da native onu
  // sürdürür. Yalnızca kullanıcı ayardan kapatınca kaldırılır.
  _initialized = false;
  _initPromise = null;
}
