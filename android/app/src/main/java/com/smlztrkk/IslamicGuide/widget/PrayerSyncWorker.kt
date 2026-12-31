package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * AlarmManager'dan BAĞIMSIZ güvenlik ağı (WorkManager → JobScheduler).
 *
 * Asıl zamanlama [PrayerAlarmScheduler]'ın tam alarmıdır. Bu iş yalnızca o
 * zincir bir nedenle koparsa (üretici "temizleyicisi" alarmları sildi, alarm
 * teslim edilmedi, bildirim bir şekilde kaldırıldı...) durumu en geç yaklaşık bir
 * saat içinde onarır. Ağ gerektirmez; iş idempotent ve ucuzdur — değişiklik
 * yoksa bildirim yeniden basılmaz. JobScheduler işi Doze bakım pencerelerine
 * topladığı için pil maliyeti ihmal edilebilir düzeydedir.
 */
class PrayerSyncWorker(
  appContext: Context,
  workerParams: WorkerParameters,
) : Worker(appContext, workerParams) {

  override fun doWork(): Result {
    PrayerWidgetRefresher.refresh(applicationContext)
    return Result.success()
  }

  companion object {
    private const val UNIQUE_NAME = "prayer_status_watchdog"
    private const val INTERVAL_HOURS = 1L

    fun ensureScheduled(context: Context) {
      val request = PeriodicWorkRequestBuilder<PrayerSyncWorker>(INTERVAL_HOURS, TimeUnit.HOURS)
        .build()
      WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        UNIQUE_NAME,
        ExistingPeriodicWorkPolicy.UPDATE,
        request,
      )
    }
  }
}
