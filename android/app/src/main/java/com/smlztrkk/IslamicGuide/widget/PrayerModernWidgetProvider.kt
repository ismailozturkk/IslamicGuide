package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import com.smlztrkk.IslamicGuide.R

class PrayerModernWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    PrayerWidgetRefresher.refresh(context)
  }

  companion object {
    const val PREFS_NAME = "islamic_guide_prayer_widget"

    fun updateAllWidgets(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(
        ComponentName(context, PrayerModernWidgetProvider::class.java)
      )
      ids.forEach { widgetId ->
        manager.updateAppWidget(widgetId, buildRemoteViews(context))
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val prefs = context.getSharedPreferences(PREFS_NAME, 0)
      
      // Verileri Oku
      var nextLabel = prefs.getString("nextLabel", "Sıradaki") ?: "Sıradaki"
      if (nextLabel.lowercase() == "imsak") nextLabel = "Sabah" // Görseldeki gibi Sabah yapalım

      val nextTime = prefs.getString("nextTime", "--:--") ?: "--:--"
      val locationName = prefs.getString("locationName", "Konum") ?: "Konum"
      
      val fajr = prefs.getString("fajr", "--:--") ?: "--:--"
      val sunrise = prefs.getString("sunrise", "--:--") ?: "--:--"
      val dhuhr = prefs.getString("dhuhr", "--:--") ?: "--:--"
      val asr = prefs.getString("asr", "--:--") ?: "--:--"
      val maghrib = prefs.getString("maghrib", "--:--") ?: "--:--"
      val isha = prefs.getString("isha", "--:--") ?: "--:--"

      val views = RemoteViews(context.packageName, R.layout.prayer_modern_widget)
      
      // Sol Taraf Güncellemeleri
      views.setTextViewText(R.id.modernNextText, nextLabel)
      views.setTextViewText(R.id.modernCountdownText, nextTime) // Saat olarak

      views.setTextViewText(R.id.modernLocationText, locationName)

      // Sağ Taraf Vakitleri (cuma günleri öğle satırı "Cuma")
      views.setTextViewText(R.id.modernLabelDhuhr, PrayerTimeCalculator.labelFor("Dhuhr"))
      views.setTextViewText(R.id.modernTimeFajr, fajr)
      views.setTextViewText(R.id.modernTimeSunrise, sunrise)
      views.setTextViewText(R.id.modernTimeDhuhr, dhuhr)
      views.setTextViewText(R.id.modernTimeAsr, asr)
      views.setTextViewText(R.id.modernTimeMaghrib, maghrib)
      views.setTextViewText(R.id.modernTimeIsha, isha)

      // ── Tema renkleri ──────────────────────────────────────────────
      val tPrimary = WidgetTheme.textPrimary(context)
      val tSecondary = WidgetTheme.textSecondary(context)
      val tMuted = WidgetTheme.textMuted(context)
      val tAccent = WidgetTheme.accent(context)
      val tSurface2 = WidgetTheme.surface2(context)

      views.tintBackground(R.id.modernWidgetRoot, WidgetTheme.surface(context))
      views.tintBackground(R.id.modernNextLabel, tSurface2)

      views.setTextColor(R.id.modernNextLabel, tMuted)
      views.setTextColor(R.id.modernNextText, tPrimary)
      views.setTextColor(R.id.modernCountdownText, tAccent)
      views.setTextColor(R.id.modernLocationText, tSecondary)
      views.setInt(R.id.modernLocationIcon, "setColorFilter", tSecondary)

      // Satırlar: sıradaki vakit accent + vurgulu zemin, diğerleri normal renk.
      // Eşleşme etiket metniyle değil vakit anahtarıyla yapılır (etiket cuma
      // günü "Cuma" olur).
      val rowIds = listOf(R.id.modernRowFajr, R.id.modernRowSunrise, R.id.modernRowDhuhr, R.id.modernRowAsr, R.id.modernRowMaghrib, R.id.modernRowIsha)
      val labelIds = listOf(R.id.modernLabelFajr, R.id.modernLabelSunrise, R.id.modernLabelDhuhr, R.id.modernLabelAsr, R.id.modernLabelMaghrib, R.id.modernLabelIsha)
      val iconIds = listOf(R.id.modernIconFajr, R.id.modernIconSunrise, R.id.modernIconDhuhr, R.id.modernIconAsr, R.id.modernIconMaghrib, R.id.modernIconIsha)
      val timeIds = listOf(R.id.modernTimeFajr, R.id.modernTimeSunrise, R.id.modernTimeDhuhr, R.id.modernTimeAsr, R.id.modernTimeMaghrib, R.id.modernTimeIsha)
      val nextIndex = PrayerTimeCalculator.ORDER.indexOf(prefs.getString("nextKey", null))
      for (i in rowIds.indices) {
        if (i == nextIndex) {
          views.setInt(rowIds[i], "setBackgroundResource", R.drawable.prayer_modern_row_highlight)
          views.tintBackground(rowIds[i], tSurface2)
          views.setTextColor(labelIds[i], tAccent)
          views.setTextColor(timeIds[i], tAccent)
          views.setInt(iconIds[i], "setColorFilter", tAccent)
        } else {
          views.setInt(rowIds[i], "setBackgroundResource", 0)
          views.setTextColor(labelIds[i], tPrimary)
          views.setTextColor(timeIds[i], tSecondary)
          views.setInt(iconIds[i], "setColorFilter", tSecondary)
        }
      }

      // Tıklama Olayları
      val appIntent = openAppIntent(context, "islamicguide://prayer-times")
      views.setOnClickPendingIntent(R.id.modernWidgetRoot, appIntent)

      return views
    }

    private fun openAppIntent(context: Context, uri: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }

      return PendingIntent.getActivity(
        context,
        (Math.random() * 1000).toInt(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
