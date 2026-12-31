package com.smlztrkk.IslamicGuide.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Durum senkronizasyonunun tüm alarm/sistem tetikleyicileri için tek giriş noktası:
 *  - PRAYER_TICK: vakit geçişi / gece yarısı alarmı ([PrayerAlarmScheduler]).
 *  - [ACTION_NOTIFICATION_DISMISSED]: kullanıcı kalıcı bildirimi kaydırıp kapattı
 *    (Android 14+ "ongoing" bildirimlerde buna izin veriyor) → hemen geri getir.
 *  - BOOT_COMPLETED / QUICKBOOT_POWERON / MY_PACKAGE_REPLACED: alarmlar silindi.
 *  - TIME_SET / TIMEZONE_CHANGED: tüm zaman hesabı değişti.
 *  - SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED: tam alarm izni verildi →
 *    yaklaşık alarm tam alarmla değiştirilir.
 *  - APP_BLOCK_STATE_CHANGED / NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED:
 *    bildirimler yeniden açıldıysa kalıcı bildirim beklemeden geri gelir.
 *
 * Hepsi aynı idempotent işi yapar ([PrayerWidgetRefresher.refresh]) ve iş ana
 * thread'i tutmamak için arka planda yürütülür.
 */
class PrayerAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val appContext = context.applicationContext
    // Kullanıcı kaydırıp kapattıysa içerik aynı olsa da yeniden basılmalı.
    val forceNotification = intent.action == ACTION_NOTIFICATION_DISMISSED
    PrayerBackground.runAsync(this) {
      PrayerWidgetRefresher.refresh(appContext, forceNotification)
    }
  }

  companion object {
    const val ACTION_NOTIFICATION_DISMISSED =
      "com.smlztrkk.IslamicGuide.widget.PERSISTENT_NOTIFICATION_DISMISSED"
  }
}
