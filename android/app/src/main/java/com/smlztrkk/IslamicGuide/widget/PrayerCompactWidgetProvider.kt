package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.widget.RemoteViews
import com.smlztrkk.IslamicGuide.R

class PrayerCompactWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    PrayerWidgetRefresher.refresh(context)
  }

  companion object {
    fun updateAllWidgets(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(
        ComponentName(context, PrayerCompactWidgetProvider::class.java)
      )
      ids.forEach { widgetId ->
        manager.updateAppWidget(widgetId, buildRemoteViews(context))
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      val nextLabel = prefs.getString("nextLabel", "Sıradaki") ?: "Sıradaki"
      val nextTime = prefs.getString("nextTime", "--:--") ?: "--:--"
      val nextAtMillis = prefs.getLong("nextAtMillis", 0L)
      val locationName = prefs.getString("locationName", "Konum") ?: "Konum"

      val views = RemoteViews(context.packageName, R.layout.prayer_compact_widget)
      views.setTextViewText(R.id.compactLocationText, locationName)
      views.setTextViewText(R.id.compactNextText, nextLabel)
      views.setTextViewText(R.id.compactNextTime, nextTime)
      setCountdown(views, nextAtMillis)
      applyTheme(context, views)
      views.setOnClickPendingIntent(
        R.id.compactWidgetRoot,
        openAppIntent(context, "islamicguide://prayer-times")
      )

      return views
    }

    private fun applyTheme(context: Context, views: RemoteViews) {
      val tPrimary = WidgetTheme.textPrimary(context)
      val tSecondary = WidgetTheme.textSecondary(context)
      val tAccent = WidgetTheme.accent(context)
      val tGold = WidgetTheme.gold(context)

      views.tintBackground(R.id.compactWidgetRoot, WidgetTheme.surface(context))
      views.tintBackground(R.id.compactInfoPanel, WidgetTheme.surface2(context))
      views.tintBackground(R.id.compactCountdownBox, WidgetTheme.surface2(context))

      views.setTextColor(R.id.compactLocationText, tAccent)
      views.setTextColor(R.id.compactNextLabel, tAccent)
      views.setTextColor(R.id.compactNextText, tPrimary)
      views.setTextColor(R.id.compactNextTime, tSecondary)
      views.setTextColor(R.id.compactCountdownLabel, tGold)
      views.setTextColor(R.id.compactCountdown, tGold)
    }

    private fun setCountdown(views: RemoteViews, nextAtMillis: Long) {
      val remainingMs = (nextAtMillis - System.currentTimeMillis()).coerceAtLeast(0L)
      val base = SystemClock.elapsedRealtime() + remainingMs

      views.setChronometer(R.id.compactCountdown, base, "%s", remainingMs > 0L)
      views.setBoolean(R.id.compactCountdown, "setCountDown", true)

      if (remainingMs <= 0L) {
        views.setTextViewText(R.id.compactCountdown, "00:00:00")
      }
    }

    private fun openAppIntent(context: Context, uri: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }

      return PendingIntent.getActivity(
        context,
        21,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
