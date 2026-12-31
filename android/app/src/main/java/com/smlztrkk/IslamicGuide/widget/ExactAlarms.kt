package com.smlztrkk.IslamicGuide.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build

/**
 * Uygulamadaki tüm "zamanı gelince uyan" alarmlarının ortak kurulum noktası.
 *
 * setExactAndAllowWhileIdle Doze'da da zamanında tetiklenir ve App Standby
 * kotalarından muaftır. Tam alarm izni yoksa (Android 12+'da kullanıcı
 * kapattıysa) yine Doze'a dayanıklı ama yaklaşık bir alarma düşülür; izin geri
 * verildiğinde [PrayerAlarmReceiver] alarmları tam alarm olarak yeniden kurar.
 */
internal object ExactAlarms {
  fun canScheduleExact(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    val am = context.getSystemService(AlarmManager::class.java) ?: return false
    return runCatching { am.canScheduleExactAlarms() }.getOrDefault(false)
  }

  /** Aynı [operation] ile önceden kurulmuş alarmın yerini alır. */
  fun setWakeup(context: Context, triggerAtMillis: Long, operation: PendingIntent) {
    val am = context.getSystemService(AlarmManager::class.java) ?: return
    if (canScheduleExact(context)) {
      try {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, operation)
        return
      } catch (_: SecurityException) {
        // İzin, kontrol ile çağrı arasında geri alındı: yaklaşık alarma düş.
      }
    }
    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, operation)
  }

  fun cancel(context: Context, operation: PendingIntent) {
    context.getSystemService(AlarmManager::class.java)?.cancel(operation)
  }
}
