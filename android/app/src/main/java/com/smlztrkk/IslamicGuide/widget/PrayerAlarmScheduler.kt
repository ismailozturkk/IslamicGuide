package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent

/**
 * Widget'ları ve kalıcı bildirimi bir sonraki durum değişiminde (sıradaki vakit
 * geçişi ya da gece yarısı, hangisi önceyse) yeniden çizmek için TEK bir alarm
 * tutar. Alarm [PrayerAlarmReceiver]'a düşer; o [PrayerWidgetRefresher.refresh]
 * çağırır ve refresh bir sonraki alarmı kurar — zincir kendini sürdürür.
 *
 * AlarmManager'dan bağımsız ikinci güvenlik ağı [PrayerSyncWorker]'dır
 * (WorkManager/JobScheduler): alarm herhangi bir nedenle düşerse zinciri en geç
 * yaklaşık bir saat içinde yeniden kurar. Aynı alt sisteme dayanan ikinci bir
 * AlarmManager zinciri aynı hatayla birlikte düşeceği için kullanılmaz.
 */
object PrayerAlarmScheduler {
  const val ACTION_TICK = "com.smlztrkk.IslamicGuide.widget.PRAYER_TICK"
  private const val REQUEST_CODE = 7011

  /**
   * Geçişten ~600ms SONRA tetiklenir: Android Chronometer tamsayı bölme yaptığı
   * için 0–999ms penceresinde hâlâ "00:00" gösterir; yeniden çizim bu aralıkta
   * gerçekleşir ve geri sayım asla eksiye düşmez.
   */
  private const val POST_TRANSITION_BUFFER_MS = 600L

  /** @return Alarmın kurulduğu an (tampon dahil); geçersiz girdide null. */
  fun scheduleAt(context: Context, triggerAtMillis: Long): Long? {
    if (triggerAtMillis <= 0L) return null
    val at = triggerAtMillis + POST_TRANSITION_BUFFER_MS
    ExactAlarms.setWakeup(context, at, pendingIntent(context))
    return at
  }

  private fun pendingIntent(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      REQUEST_CODE,
      Intent(context, PrayerAlarmReceiver::class.java).setAction(ACTION_TICK),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
}
