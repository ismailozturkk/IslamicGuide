package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import com.smlztrkk.IslamicGuide.MainActivity
import com.smlztrkk.IslamicGuide.R
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PrayerTimelineWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    PrayerWidgetRefresher.refresh(context)
  }

  companion object {
    const val PREFS_NAME = "islamic_guide_prayer_widget"

    fun updateAppWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val views = RemoteViews(context.packageName, R.layout.prayer_timeline_widget)

      // ── Tema renkleri ──────────────────────────────────────────────
      val tPrimary = WidgetTheme.textPrimary(context)
      val tSecondary = WidgetTheme.textSecondary(context)
      val tMuted = WidgetTheme.textMuted(context)
      val tAccent = WidgetTheme.accent(context)
      val tGold = WidgetTheme.gold(context)
      val tBorder = WidgetTheme.border(context)
      views.tintBackground(R.id.timelineWidgetRoot, WidgetTheme.surface(context))
      views.tintProgress(R.id.timelineTopProgress, tAccent)

      // Verileri Oku
      var currentLabel = prefs.getString("currentLabel", "Namaz") ?: "Namaz"
      var nextLabel = prefs.getString("nextLabel", "Sıradaki") ?: "Sıradaki"
      val nextAtMillis = prefs.getLong("nextAtMillis", 0L)
      
      val dateHijri = prefs.getString("dateHijri", "") ?: ""

      val fajr = prefs.getString("fajr", "--:--") ?: "--:--"
      val sunrise = prefs.getString("sunrise", "--:--") ?: "--:--"
      val dhuhr = prefs.getString("dhuhr", "--:--") ?: "--:--"
      val asr = prefs.getString("asr", "--:--") ?: "--:--"
      val maghrib = prefs.getString("maghrib", "--:--") ?: "--:--"
      val isha = prefs.getString("isha", "--:--") ?: "--:--"

      if (currentLabel.lowercase() == "imsak") currentLabel = "Sabah"
      if (nextLabel.lowercase() == "imsak") nextLabel = "Sabah"

      // Vakit servisinin metni İngilizce ("27 Dec 2026"); tarih Türkçe üretilir.
      val formatter = SimpleDateFormat("d MMM yyyy", Locale("tr", "TR"))
      views.setTextViewText(R.id.timelineDateReadable, formatter.format(Date()))
      views.setViewVisibility(R.id.timelineDateReadable, View.VISIBLE)

      if (dateHijri.isNotEmpty()) {
        views.setTextViewText(R.id.timelineDateHijri, dateHijri)
        views.setViewVisibility(R.id.timelineDateHijri, View.VISIBLE)
      } else {
        views.setViewVisibility(R.id.timelineDateHijri, View.GONE)
      }

      // Tarih hapları temaya göre (mavi = accent, altın = gold)
      views.setTextColor(R.id.timelineDateReadable, tAccent)
      views.tintBackground(R.id.timelineDateReadable, tAccent)
      views.setTextColor(R.id.timelineDateHijri, tGold)
      views.tintBackground(R.id.timelineDateHijri, tGold)

      // Vurgu/ikon mantığı etiket metniyle değil vakit anahtarıyla yapılır:
      // etiket cuma günü "Cuma" olur, "İkindi" gibi etiketler de Türkçe harf
      // dönüşümünde bozulmaz.
      val currentKey = prefs.getString("currentKey", null)
      val nextKey = prefs.getString("nextKey", null)

      // Üst Kısım: Şimdiki ve Sonraki
      views.setTextViewText(R.id.timelineCurrentText, currentLabel.uppercase(TURKISH))
      views.setTextColor(R.id.timelineCurrentText, tPrimary)
      views.setTextViewText(R.id.timelineNextLabel, nextLabel.uppercase(TURKISH) + " - KALAN SÜRE")
      views.setTextColor(R.id.timelineNextLabel, tMuted)
      views.setTextColor(R.id.timelineCountdown, tAccent)

      views.setImageViewResource(R.id.timelineCurrentIcon, iconForKey(currentKey))
      views.setInt(R.id.timelineCurrentIcon, "setColorFilter", tAccent)

      // Geri Sayım
      if (nextAtMillis > 0) {
        val now = System.currentTimeMillis()
        val difference = nextAtMillis - now
        val elapsedRealtimeTarget = SystemClock.elapsedRealtime() + difference
        views.setChronometer(R.id.timelineCountdown, elapsedRealtimeTarget, "%s", true)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
          views.setChronometerCountDown(R.id.timelineCountdown, true)
        }
      } else {
        views.setTextViewText(R.id.timelineCountdown, "--:--:--")
      }

      // Vakitleri Ayarla (cuma günleri öğle sütunu "CUMA")
      views.setTextViewText(
        R.id.timelineLabelDhuhr,
        PrayerTimeCalculator.labelFor("Dhuhr").uppercase(TURKISH),
      )
      views.setTextViewText(R.id.timelineTimeFajr, fajr)
      views.setTextViewText(R.id.timelineTimeSunrise, sunrise)
      views.setTextViewText(R.id.timelineTimeDhuhr, dhuhr)
      views.setTextViewText(R.id.timelineTimeAsr, asr)
      views.setTextViewText(R.id.timelineTimeMaghrib, maghrib)
      views.setTextViewText(R.id.timelineTimeIsha, isha)

      // Renklendirme: sıradaki vakit vurgulu, diğerleri normal.
      val nextIndex = PrayerTimeCalculator.ORDER.indexOf(nextKey)

      val labels = listOf(R.id.timelineLabelFajr, R.id.timelineLabelSunrise, R.id.timelineLabelDhuhr, R.id.timelineLabelAsr, R.id.timelineLabelMaghrib, R.id.timelineLabelIsha)
      val times = listOf(R.id.timelineTimeFajr, R.id.timelineTimeSunrise, R.id.timelineTimeDhuhr, R.id.timelineTimeAsr, R.id.timelineTimeMaghrib, R.id.timelineTimeIsha)
      val rings = listOf(R.id.timelineRingFajr, R.id.timelineRingSunrise, R.id.timelineRingDhuhr, R.id.timelineRingAsr, R.id.timelineRingMaghrib, R.id.timelineRingIsha)
      val icons = listOf(R.id.timelineIconFajr, R.id.timelineIconSunrise, R.id.timelineIconDhuhr, R.id.timelineIconAsr, R.id.timelineIconMaghrib, R.id.timelineIconIsha)

      for (i in labels.indices) {
        val isNext = i == nextIndex

        views.setTextColor(labels[i], tPrimary)

        if (isNext) {
          views.setTextColor(times[i], tAccent)
          views.setInt(rings[i], "setBackgroundResource", R.drawable.timeline_ring_active)
          views.tintBackground(rings[i], tAccent)
          views.setInt(icons[i], "setColorFilter", tAccent)
          views.setFloat(icons[i], "setAlpha", 1.0f)
        } else {
          // Gelecek veya geçmiş
          views.setTextColor(times[i], tSecondary)
          views.setInt(rings[i], "setBackgroundResource", R.drawable.timeline_ring_normal)
          views.tintBackground(rings[i], tBorder)
          views.setInt(icons[i], "setColorFilter", tSecondary)
          views.setFloat(icons[i], "setAlpha", 0.9f)
        }
      }

      // Top Progress Bar
      if (nextAtMillis > 0) {
        val now = System.currentTimeMillis()
        val totalDuration = 4 * 60 * 60 * 1000L // Yaklaşık tahmini tam değer, gerçek hesabı geçişle bulunur ama görsel olarak basit progress de yeter.
        // Daha doğru bir hesap için msLeft (PrayerWidgetModule'dan gelen)
        val msLeftStr = prefs.getLong("msLeft", 0L)
        if (msLeftStr > 0) {
          val passed = totalDuration - msLeftStr
          val prog = ((passed.toDouble() / totalDuration) * 100).toInt()
          views.setProgressBar(R.id.timelineTopProgress, 100, prog.coerceIn(0, 100), false)
        } else {
          views.setProgressBar(R.id.timelineTopProgress, 100, 50, false)
        }
      } else {
        views.setProgressBar(R.id.timelineTopProgress, 100, 0, false)
      }

      // Tıklama Olayı (Uygulamayı Aç)
      val intent = Intent(context, MainActivity::class.java)
      val pendingIntent = PendingIntent.getActivity(
        context, 0, intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.timelineWidgetRoot, pendingIntent)

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }

    private val TURKISH: Locale = Locale.forLanguageTag("tr")

    private fun iconForKey(prayerKey: String?): Int = when (prayerKey) {
      "Fajr" -> R.drawable.ic_widget_fajr
      "Sunrise" -> R.drawable.ic_widget_sunrise
      "Asr" -> R.drawable.ic_widget_asr
      "Maghrib" -> R.drawable.ic_widget_maghrib
      "Isha" -> R.drawable.ic_widget_isha
      else -> R.drawable.ic_widget_dhuhr
    }

    fun updateAllWidgets(context: Context) {
      val appWidgetManager = AppWidgetManager.getInstance(context)
      val componentName = ComponentName(context, PrayerTimelineWidgetProvider::class.java)
      val appWidgetIds = appWidgetManager.getAppWidgetIds(componentName)
      for (appWidgetId in appWidgetIds) {
        updateAppWidget(context, appWidgetManager, appWidgetId)
      }
    }
  }
}
