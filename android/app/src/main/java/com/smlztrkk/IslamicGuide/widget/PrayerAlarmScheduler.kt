package com.smlztrkk.IslamicGuide.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * Vakit geçişinde widget'ları ve kalıcı bildirimi yeniden çizmek için tek bir
 * "exact alarm" kurar. Alarm tetiklendiğinde [PrayerAlarmReceiver] çalışır,
 * sıradaki vakti native hesaplar ve bir sonraki alarmı kurar (zincir).
 *
 * Doze'a dayanıklılık için setExactAndAllowWhileIdle kullanılır. Android 12+'da
 * tam alarm izni yoksa (canScheduleExactAlarms=false) yaklaşık alarma düşer;
 * bu durumda geçiş birkaç dakika gecikebilir ama sistem yine de devreder.
 */
object PrayerAlarmScheduler {
  const val ACTION_TICK = "com.smlztrkk.IslamicGuide.widget.PRAYER_TICK"
  private const val REQUEST_CODE = 7011

  /**
   * Kronometrenin "00:00"ı geçip eksiye (−0:01) dönmemesi için geçişten ~600ms
   * SONRA tetikliyoruz. Android Chronometer tamsayı bölme yaptığından 0–999ms
   * penceresinde hâlâ "00:00" gösterir; bu aralıkta yeniden çizim devreye girer.
   */
  private const val POST_TRANSITION_BUFFER_MS = 600L

  fun scheduleAt(context: Context, triggerAtMillis: Long) {
    if (triggerAtMillis <= 0L) return
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = pendingIntent(context)
    val at = triggerAtMillis + POST_TRANSITION_BUFFER_MS

    try {
      val canExact =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
      if (canExact) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
      }
    } catch (e: SecurityException) {
      // Tam alarm izni runtime'da reddedilmişse yaklaşık alarma düş.
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
    }
  }

  fun cancel(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    am.cancel(pendingIntent(context))
  }

  private fun pendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, PrayerAlarmReceiver::class.java).apply {
      action = ACTION_TICK
    }
    return PendingIntent.getBroadcast(
      context,
      REQUEST_CODE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }
}
