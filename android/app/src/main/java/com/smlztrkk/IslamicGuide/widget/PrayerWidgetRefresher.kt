package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import android.util.Log
import java.util.Calendar

/**
 * Namaz durumunun (widget'lar + kalıcı bildirim + alarm zincirleri) TEK
 * senkronizasyon noktası.
 *
 * Durumsuz ve idempotenttir: yalnızca kalıcı veriden (prefs + cihazdaki takvim)
 * "olması gereken" durumu hesaplar ve sistemi ona getirir. Bu yüzden hangi
 * tetikleyiciden (alarm, boot, WorkManager, JS, widget) kaç kez çağrıldığının
 * önemi yoktur; her çağrı aynı doğru sonuca varır.
 *
 *   1. Gün değiştiyse takvimden bugünün ham vakitlerini seç.
 *   2. Şimdiki/sıradaki vakti hesapla (yarının gerçek İmsak'ı dahil); türetilmiş
 *      alanları widget'lar için prefs'e yaz.
 *   3. Widget'ları çiz.
 *   4. Kalıcı bildirim açıksa göster/güncelle (içerik aynıysa dokunma), kapalıysa kaldır.
 *   5. Bir sonraki vakit geçişine ya da gece yarısına (hangisi önceyse) alarm kur.
 *   6. Ezan uyarı zincirini onar.
 *
 * Aynı anda JS modül thread'i, ana thread (widget) ve arka plan (receiver/worker)
 * çağırabildiği için işlem kilitlidir; prefs okuma-yazma sırası karışmaz.
 */
object PrayerWidgetRefresher {
  private const val TAG = "PrayerSync"

  @Synchronized
  fun refresh(context: Context, forceNotification: Boolean = false) {
    val appContext = context.applicationContext
    val prefs = PrayerPrefs.of(appContext)

    val schedule = PrayerScheduleStore.openSchedule(prefs)
    PrayerScheduleStore.applyToday(prefs, schedule)

    val result = PrayerTimeCalculator.compute(
      times = PrayerPrefs.rawTimes(prefs),
      tomorrowTimes = PrayerScheduleStore.timesForDay(schedule, dayOffset = 1),
    )

    if (result != null) {
      // Widget'lar mantığı (vurgu, ikon) anahtarla, görüntüyü etiketle yapar:
      // etiket metni değişse de (ör. cuma günü "Öğle" → "Cuma") eşleşme bozulmaz.
      prefs.edit()
        .putString("currentKey", result.currentKey)
        .putString("nextKey", result.nextKey)
        .putString("currentLabel", result.currentLabel)
        .putString("currentTime", result.currentTime)
        .putString("nextLabel", result.nextLabel)
        .putString("nextTime", result.nextTime)
        .putLong("nextAtMillis", result.nextAtMillis)
        .putLong("msLeft", result.msLeft)
        .apply()
    }

    updateAllWidgets(appContext)

    if (PrayerPrefs.isPersistentEnabled(prefs)) {
      if (result != null) {
        PrayerNotificationManager.post(appContext, prefs, result, forceNotification)
      }
    } else {
      PrayerNotificationManager.cancel(appContext)
    }

    if (result != null) {
      val nextSyncAt = PrayerAlarmScheduler.scheduleAt(
        appContext,
        minOf(result.nextAtMillis, nextDayStartMillis()),
      )
      if (nextSyncAt != null) prefs.edit().putLong(PrayerPrefs.NEXT_SYNC_AT, nextSyncAt).apply()
    }

    // Bağımsız ikinci kurtarma yolu; hata bu senkronizasyonu kesmesin.
    runCatching { PrayerAlertScheduler.ensureScheduled(appContext) }
      .onFailure { Log.w(TAG, "Ezan uyarı zinciri kurulamadı", it) }
  }

  /** Ertesi günün ilk saniyesi: gün değişimi (takvim, tarih, Hicri) gece yarısı işlenir. */
  private fun nextDayStartMillis(): Long = Calendar.getInstance().apply {
    add(Calendar.DAY_OF_YEAR, 1)
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 1)
    set(Calendar.MILLISECOND, 0)
  }.timeInMillis

  fun updateAllWidgets(context: Context) {
    runCatching { PrayerWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerCompactWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerWideWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerModernWidgetProvider.updateAllWidgets(context) }
    runCatching { PrayerTimelineWidgetProvider.updateAllWidgets(context) }
    // Takip widget'ı da güne bağlı ("Bugün", cuma etiketi, sıradaki vakit):
    // gece yarısı senkronizasyonunda o da yeni güne geçsin.
    runCatching { PrayerTrackingWidgetProvider.updateAllWidgets(context) }
    // Günün hadisi gece yarısı değişir.
    runCatching { HadithWidgetProvider.updateAllWidgets(context) }
  }
}
