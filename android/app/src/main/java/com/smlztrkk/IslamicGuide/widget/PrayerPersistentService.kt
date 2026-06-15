package com.smlztrkk.IslamicGuide.widget

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.Configuration
import android.os.Build
import android.os.IBinder

/**
 * Keeps the persistent prayer notification alive as a real foreground service
 * while the user has enabled it. This lets Android deliver configuration changes
 * such as dark/light mode switches without requiring the app UI to be opened.
 */
class PrayerPersistentService : Service() {
  companion object {
    @Volatile
    private var instance: PrayerPersistentService? = null

    fun ensureRunning(context: Context) {
      if (instance != null) return
      val intent = Intent(context, PrayerPersistentService::class.java)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (_: Exception) {
        // Background-start limits can reject this on newer Android versions.
        // The regular ongoing notification path still works as a fallback.
      }
    }

    fun stop(context: Context) {
      runCatching {
        context.stopService(Intent(context, PrayerPersistentService::class.java))
      }
    }

    fun updateIfRunning(
      prefs: SharedPreferences,
      result: PrayerTimeCalculator.Result
    ): Boolean {
      val service = instance ?: return false
      service.showForeground(prefs, result)
      return true
    }
  }

  override fun onCreate() {
    super.onCreate()
    instance = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Foreground service kontratı: startForegroundService() çağrıldıysa ~5sn içinde
    // startForeground() çağrılmalı; yoksa ForegroundServiceDidNotStartInTimeException
    // ile uygulama çöker. Bu yüzden burada KOŞULSUZ ve HEMEN foreground'a girip
    // içeriği sonra refresh ile tazeliyoruz.
    promoteToForeground()
    PrayerWidgetRefresher.refresh(applicationContext)
    return START_STICKY
  }

  private fun promoteToForeground() {
    val prefs = applicationContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
    val result = runCatching {
      PrayerTimeCalculator.compute(
        mapOf(
          "Fajr" to prefs.getString("fajr", null),
          "Sunrise" to prefs.getString("sunrise", null),
          "Dhuhr" to prefs.getString("dhuhr", null),
          "Asr" to prefs.getString("asr", null),
          "Maghrib" to prefs.getString("maghrib", null),
          "Isha" to prefs.getString("isha", null)
        )
      )
    }.getOrNull()

    val notification = if (result != null) {
      PrayerNotificationManager.build(this, prefs, result)
    } else {
      PrayerNotificationManager.buildPlaceholder(this)
    }

    try {
      startForeground(PrayerNotificationManager.NOTIF_ID, notification)
    } catch (_: Exception) {
      stopSelf()
      return
    }

    // Kullanıcı kalıcı bildirimi kapattıysa (ör. START_STICKY ile null intent'le
    // yeniden başlatıldıysa) kontratı sağladıktan sonra temiz kapan.
    if (!prefs.getBoolean("persistentEnabled", false)) {
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
    }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    PrayerWidgetRefresher.refresh(applicationContext)
  }

  override fun onDestroy() {
    if (instance === this) instance = null
    runCatching {
      stopForeground(STOP_FOREGROUND_REMOVE)
    }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun showForeground(
    prefs: SharedPreferences,
    result: PrayerTimeCalculator.Result
  ) {
    try {
      startForeground(
        PrayerNotificationManager.NOTIF_ID,
        PrayerNotificationManager.build(this, prefs, result)
      )
    } catch (_: SecurityException) {
      stopSelf()
    }
  }
}
