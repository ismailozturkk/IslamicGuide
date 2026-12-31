package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Cihazdaki çevrimdışı namaz takvimini (bu ay + 2 ay) tazeler.
 *
 * Yalnızca ağ varken çalışır (constraint); bağlantı yokken sessizce bekler,
 * boşuna deneme yapmaz. Takvim önümüzdeki [MIN_COVERAGE_DAYS] günü zaten
 * kapsıyorsa indirme atlanır. Durum senkronizasyonunun güvenlik ağı bu iş
 * değil, ağdan bağımsız [PrayerSyncWorker]'dır.
 */
class PrayerScheduleWorker(
  appContext: Context,
  workerParams: WorkerParameters,
) : Worker(appContext, workerParams) {

  override fun doWork(): Result {
    val prefs = PrayerPrefs.of(applicationContext)
    if (!PrayerScheduleStore.hasConfiguration(prefs)) return Result.success()
    if (PrayerScheduleStore.daysCovered(prefs) >= MIN_COVERAGE_DAYS) return Result.success()

    return try {
      if (PrayerScheduleStore.fetchAndSave(applicationContext)) {
        PrayerWidgetRefresher.refresh(applicationContext)
        Result.success()
      } else {
        Result.retry()
      }
    } catch (_: Exception) {
      Result.retry()
    }
  }

  companion object {
    /** İndirilen takvim ~60–90 günü kapsar; bunun altına inince yenilenir. */
    const val MIN_COVERAGE_DAYS = 30

    private const val PERIODIC_WORK = "prayer_schedule_periodic_refresh"
    private const val IMMEDIATE_WORK = "prayer_schedule_immediate_refresh"
    private val networkConstraint = Constraints.Builder()
      .setRequiredNetworkType(NetworkType.CONNECTED)
      .build()

    fun ensureScheduled(context: Context) {
      val request = PeriodicWorkRequestBuilder<PrayerScheduleWorker>(12, TimeUnit.HOURS)
        .setConstraints(networkConstraint)
        .build()
      WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        PERIODIC_WORK,
        ExistingPeriodicWorkPolicy.UPDATE,
        request,
      )
    }

    fun refreshNow(context: Context) {
      val request = OneTimeWorkRequestBuilder<PrayerScheduleWorker>()
        .setConstraints(networkConstraint)
        .build()
      WorkManager.getInstance(context).enqueueUniqueWork(
        IMMEDIATE_WORK,
        ExistingWorkPolicy.REPLACE,
        request,
      )
    }
  }
}
