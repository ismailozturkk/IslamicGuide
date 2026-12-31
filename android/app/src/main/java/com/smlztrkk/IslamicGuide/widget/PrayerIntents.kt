package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent

internal object PrayerIntents {
  /**
   * Bildirime dokununca uygulamayı launcher'dan açılmış gibi öne getirir
   * (mevcut oturum varsa onu korur).
   */
  fun openApp(context: Context, requestCode: Int): PendingIntent {
    val intent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_LAUNCHER)
        setPackage(context.packageName)
      }
    intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
