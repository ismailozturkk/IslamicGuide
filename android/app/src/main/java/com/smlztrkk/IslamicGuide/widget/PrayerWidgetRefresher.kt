package com.smlztrkk.IslamicGuide.widget

import android.content.Context

/**
 * Kalıcı bildirim + tüm namaz widget'ları için tek "tazele" giriş noktası.
 *
 * Akış:
 *   1. prefs'ten HAM vakitleri oku (JS yalnızca bunları yazar).
 *   2. Native şimdiki/sıradaki/kalan süreyi hesapla, prefs'in türetilmiş
 *      alanlarını (currentLabel, nextLabel, nextAtMillis, msLeft) tazele.
 *   3. Tüm widget sağlayıcılarını yeniden çiz.
 *   4. Kalıcı bildirim açıksa native bildirimi göster/güncelle.
 *   5. Bir sonraki vakit geçişine exact alarm kur (devretme zinciri).
 */
object PrayerWidgetRefresher {

  fun refresh(context: Context) {
    val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)

    val times = mapOf(
      "Fajr" to prefs.getString("fajr", null),
      "Sunrise" to prefs.getString("sunrise", null),
      "Dhuhr" to prefs.getString("dhuhr", null),
      "Asr" to prefs.getString("asr", null),
      "Maghrib" to prefs.getString("maghrib", null),
      "Isha" to prefs.getString("isha", null)
    )

    val result = PrayerTimeCalculator.compute(times)

    if (result != null) {
      prefs.edit()
        .putString("currentLabel", result.currentLabel)
        .putString("currentTime", result.currentTime)
        .putString("nextLabel", result.nextLabel)
        .putString("nextTime", result.nextTime)
        .putLong("nextAtMillis", result.nextAtMillis)
        .putLong("msLeft", result.msLeft)
        .apply()
    }

    updateAllWidgets(context)

    val persistentEnabled = prefs.getBoolean("persistentEnabled", false)
    if (persistentEnabled && result != null) {
      PrayerPersistentService.ensureRunning(context)
      val handledByService = PrayerPersistentService.updateIfRunning(prefs, result)
      if (!handledByService) {
        PrayerNotificationManager.show(context, prefs, result)
      }
    }

    // Bir sonraki geçişe alarm kur (yalnızca geçerli veri varsa).
    if (result != null && result.nextAtMillis > 0) {
      PrayerAlarmScheduler.scheduleAt(context, result.nextAtMillis)
    }
  }

  fun updateAllWidgets(context: Context) {
    runCatching { PrayerWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerCompactWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerWideWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerModernWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerTimelineWidgetProvider.updateAllWidgets(context) }
  }
}
