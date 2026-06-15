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
    PrayerWidgetRefresher.refresh(applicationContext)
    return START_STICKY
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
