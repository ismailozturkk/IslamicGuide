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

class PrayerWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    // Native yeniden hesapla + tüm widget'ları çiz + (açıksa) bildirimi göster +
    // bir sonraki vakit geçişine alarm kur. Yeni eklenen widget böylece anında
    // doğru olur ve alarm zinciri kendini onarır.
    PrayerWidgetRefresher.refresh(context)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == ACTION_REFRESH) {
      // Yenile butonu: vakitleri yeniden hesapla + alarmı tazele.
      PrayerWidgetRefresher.refresh(context)
    }
  }

  companion object {
    const val PREFS_NAME = "islamic_guide_prayer_widget"
    private const val ACTION_REFRESH = "com.smlztrkk.IslamicGuide.widget.REFRESH"

    fun updateAllWidgets(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(
        ComponentName(context, PrayerWidgetProvider::class.java)
      )
      ids.forEach { widgetId ->
        manager.updateAppWidget(widgetId, buildRemoteViews(context))
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val prefs = context.getSharedPreferences(PREFS_NAME, 0)
      val currentLabel = prefs.getString("currentLabel", "Namaz") ?: "Namaz"
      val currentTime = prefs.getString("currentTime", "--:--") ?: "--:--"
      val nextLabel = prefs.getString("nextLabel", "Sıradaki") ?: "Sıradaki"
      val nextTime = prefs.getString("nextTime", "--:--") ?: "--:--"
      val nextAtMillis = prefs.getLong("nextAtMillis", 0L)

      val views = RemoteViews(context.packageName, R.layout.prayer_widget)
      views.setTextViewText(R.id.widgetCurrentText, "$currentLabel · $currentTime")
      views.setTextViewText(R.id.widgetNextText, "$nextLabel · $nextTime")
      setCountdown(views, nextAtMillis)

      views.setTextViewText(R.id.widgetFajr, "İmsak\n${prefs.getString("fajr", "--:--")}")
      views.setTextViewText(R.id.widgetSunrise, "Güneş\n${prefs.getString("sunrise", "--:--")}")
      views.setTextViewText(R.id.widgetDhuhr, "${PrayerTimeCalculator.labelFor("Dhuhr")}\n${prefs.getString("dhuhr", "--:--")}")
      views.setTextViewText(R.id.widgetAsr, "İkindi\n${prefs.getString("asr", "--:--")}")
      views.setTextViewText(R.id.widgetMaghrib, "Akşam\n${prefs.getString("maghrib", "--:--")}")
      views.setTextViewText(R.id.widgetIsha, "Yatsı\n${prefs.getString("isha", "--:--")}")

      applyTheme(context, views, currentLabel, nextLabel)

      views.setOnClickPendingIntent(R.id.widgetRoot, openAppIntent(context, "islamicguide://prayer-times", 10))
      views.setOnClickPendingIntent(R.id.widgetRefreshButton, refreshIntent(context))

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

      views.tintBackground(R.id.widgetRoot, WidgetTheme.surface(context))
      views.tintBackground(R.id.widgetSummaryPanel, WidgetTheme.surface2(context))
      views.tintBackground(R.id.widgetRefreshButton, tAccent)

      views.setTextColor(R.id.widgetCurrentLabel, tAccent)
      views.setTextColor(R.id.widgetNextLabel, tAccent)
      views.setTextColor(R.id.widgetCountdownLabel, tGold)
      views.setTextColor(R.id.widgetCurrentText, tPrimary)
      views.setTextColor(R.id.widgetNextText, tPrimary)
      views.setTextColor(R.id.widgetCountdown, tGold)
      views.setTextColor(R.id.widgetRefreshButton, tPrimary)

      listOf(
        R.id.widgetFajr to listOf("imsak", "sabah"),
        R.id.widgetSunrise to listOf("güneş", "gunes"),
        R.id.widgetDhuhr to listOf("öğle", "ogle", "cuma"),
        R.id.widgetAsr to listOf("ikindi"),
        R.id.widgetMaghrib to listOf("akşam", "aksam"),
        R.id.widgetIsha to listOf("yatsı", "yatsi")
      ).forEach { (id, aliases) ->
        val isCurrent = prayerLabelMatches(currentLabel, aliases)
        val isNext = prayerLabelMatches(nextLabel, aliases)

        views.setInt(id, "setBackgroundResource", R.drawable.prayer_widget_chip)
        when {
          isNext -> {
            views.tintBackground(id, WidgetTheme.withAlpha(tGold, 46))
            views.setTextColor(id, tGold)
          }
          isCurrent -> {
            views.tintBackground(id, WidgetTheme.withAlpha(tAccent, 42))
            views.setTextColor(id, tAccent)
          }
          else -> {
            views.tintBackground(id, WidgetTheme.surface2(context))
            views.setTextColor(id, tSecondary)
          }
        }
      }
    }

    private fun prayerLabelMatches(label: String, aliases: List<String>): Boolean {
      val normalized = label.lowercase(Locale.forLanguageTag("tr"))
      return aliases.any { normalized.contains(it) }
    }

    private fun setCountdown(views: RemoteViews, nextAtMillis: Long) {
      val remainingMs = (nextAtMillis - System.currentTimeMillis()).coerceAtLeast(0L)
      val base = SystemClock.elapsedRealtime() + remainingMs

      views.setChronometer(R.id.widgetCountdown, base, "%s", remainingMs > 0L)
      views.setBoolean(R.id.widgetCountdown, "setCountDown", true)

      if (remainingMs <= 0L) {
        views.setTextViewText(R.id.widgetCountdown, "00:00:00")
      }
    }

    private fun openAppIntent(context: Context, uri: String, requestCode: Int): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }

      return PendingIntent.getActivity(
        context,
        requestCode,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    private fun refreshIntent(context: Context): PendingIntent {
      val intent = Intent(context, PrayerWidgetProvider::class.java).apply {
        action = ACTION_REFRESH
      }

      return PendingIntent.getBroadcast(
        context,
        13,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
