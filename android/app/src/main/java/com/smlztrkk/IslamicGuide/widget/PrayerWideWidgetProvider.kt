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
import java.util.Locale

class PrayerWideWidgetProvider : AppWidgetProvider() {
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
        ComponentName(context, PrayerWideWidgetProvider::class.java)
      )
      ids.forEach { widgetId ->
        manager.updateAppWidget(widgetId, buildRemoteViews(context))
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      val currentLabel = prefs.getString("currentLabel", "Namaz") ?: "Namaz"
      val currentTime = prefs.getString("currentTime", "--:--") ?: "--:--"
      val nextLabel = prefs.getString("nextLabel", "Sıradaki") ?: "Sıradaki"
      val nextTime = prefs.getString("nextTime", "--:--") ?: "--:--"
      val nextAtMillis = prefs.getLong("nextAtMillis", 0L)

      val views = RemoteViews(context.packageName, R.layout.prayer_compact_widget_3x1)
      views.setTextViewText(R.id.compactCurrentText, currentLabel)
      views.setTextViewText(R.id.compactCurrentTime, currentTime)
      views.setTextViewText(R.id.compactNextText, nextLabel)
      views.setTextViewText(R.id.compactNextTime, nextTime)
      views.setTextViewText(R.id.compactFajrText, "İmsak ${prefs.getString("fajr", "--:--")}")
      views.setTextViewText(R.id.compactSunriseText, "Güneş ${prefs.getString("sunrise", "--:--")}")
      views.setTextViewText(R.id.compactDhuhrText, "${PrayerTimeCalculator.labelFor("Dhuhr")} ${prefs.getString("dhuhr", "--:--")}")
      views.setTextViewText(R.id.compactAsrText, "İkindi ${prefs.getString("asr", "--:--")}")
      views.setTextViewText(R.id.compactMaghribText, "Akşam ${prefs.getString("maghrib", "--:--")}")
      views.setTextViewText(R.id.compactIshaText, "Yatsı ${prefs.getString("isha", "--:--")}")
      setCountdown(views, nextAtMillis)
      applyTheme(context, views, currentLabel, nextLabel)
      views.setOnClickPendingIntent(
        R.id.compactWidgetRoot,
        openAppIntent(context, "islamicguide://prayer-times")
      )

      return views
    }

    private fun applyTheme(
      context: Context,
      views: RemoteViews,
      currentLabel: String,
      nextLabel: String
    ) {
      val tPrimary = WidgetTheme.textPrimary(context)
      val tSecondary = WidgetTheme.textSecondary(context)
      val tAccent = WidgetTheme.accent(context)
      val tGold = WidgetTheme.gold(context)

      views.tintBackground(R.id.compactWidgetRoot, WidgetTheme.surface(context))
      views.tintBackground(R.id.compactCurrentPanel, WidgetTheme.surface2(context))
      views.tintBackground(R.id.compactNextPanel, WidgetTheme.withAlpha(tGold, 34))
      views.tintBackground(R.id.compactCountdownBox, WidgetTheme.surface2(context))
      views.tintBackground(R.id.compactSchedulePanel, WidgetTheme.surface2(context))

      views.setTextColor(R.id.compactCurrentLabel, tAccent)
      views.setTextColor(R.id.compactCurrentText, tPrimary)
      views.setTextColor(R.id.compactCurrentTime, tSecondary)
      views.setTextColor(R.id.compactNextLabel, tAccent)
      views.setTextColor(R.id.compactNextText, tPrimary)
      views.setTextColor(R.id.compactNextTime, tSecondary)
      views.setTextColor(R.id.compactCountdownLabel, tGold)
      views.setTextColor(R.id.compactCountdown, tGold)

      listOf(
        R.id.compactFajrText to listOf("imsak", "sabah"),
        R.id.compactSunriseText to listOf("güneş", "gunes"),
        R.id.compactDhuhrText to listOf("öğle", "ogle", "cuma"),
        R.id.compactAsrText to listOf("ikindi"),
        R.id.compactMaghribText to listOf("akşam", "aksam"),
        R.id.compactIshaText to listOf("yatsı", "yatsi")
      ).forEach { (id, aliases) ->
        val isCurrent = prayerLabelMatches(currentLabel, aliases)
        val isNext = prayerLabelMatches(nextLabel, aliases)
        views.setTextColor(
          id,
          when {
            isNext -> tGold
            isCurrent -> tAccent
            else -> tSecondary
          }
        )
      }
    }

    private fun prayerLabelMatches(label: String, aliases: List<String>): Boolean {
      val normalized = label.lowercase(Locale.forLanguageTag("tr"))
      return aliases.any { normalized.contains(it) }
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
        22,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
