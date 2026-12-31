package com.smlztrkk.IslamicGuide.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * [PrayerAlertScheduler]'ın kurduğu ezan uyarı alarmını alır.
 *
 * Tek iş yapar: [PrayerAlertScheduler.ensureScheduled] çağırır. O fonksiyon hem
 * vakti gelen uyarıyı gösterir hem de sıradaki vaktin alarmını kurar — yani
 * "tetikle" ile "onar" aynı koddur ve zincir kendi kendini sürdürür.
 */
class PrayerAlertReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val appContext = context.applicationContext
    PrayerBackground.runAsync(this) {
      PrayerAlertScheduler.ensureScheduled(appContext)
    }
  }
}
