package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.net.Uri
import android.widget.RemoteViews
import com.smlztrkk.IslamicGuide.R
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class PrayerTrackingWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    appWidgetIds.forEach { widgetId ->
      appWidgetManager.updateAppWidget(widgetId, buildRemoteViews(context))
    }
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    
    val action = intent.action ?: return
    val prefs = context.getSharedPreferences(PREFS_NAME, 0)

    if (action.startsWith(ACTION_TOGGLE_PREFIX)) {
      val prayerId = action.removePrefix(ACTION_TOGGLE_PREFIX).toIntOrNull()
      if (prayerId != null) {
        togglePrayer(context, prayerId)
        updateAllWidgets(context)
      }
    } else if (action == ACTION_PREV_DAY) {
      val offset = readViewOffset(prefs)
      if (offset > -14) {
        saveViewOffset(prefs, offset - 1)
        updateAllWidgets(context)
      }
    } else if (action == ACTION_NEXT_DAY) {
      val offset = readViewOffset(prefs)
      if (offset < 2) {
        saveViewOffset(prefs, offset + 1)
        updateAllWidgets(context)
      }
    } else if (action == ACTION_REFRESH) {
      updateAllWidgets(context)
    }
  }

  private fun togglePrayer(context: Context, prayerId: Int) {
    val prefs = context.getSharedPreferences(PREFS_NAME, 0)
    val viewOffset = readViewOffset(prefs)
    val viewedKey = getDateKey(viewOffset)
    
    val key = "track_${viewedKey}_$prayerId"
    val isDone = prefs.getBoolean(key, false)
    
    prefs.edit()
      .putBoolean(key, !isDone)
      .putBoolean("pending_${viewedKey}_$prayerId", true)
      .apply()
  }

  companion object {
    const val PREFS_NAME = "islamic_guide_prayer_tracking"
    private const val ACTION_REFRESH = "com.smlztrkk.IslamicGuide.widget.TRACKING_REFRESH"
    private const val ACTION_TOGGLE_PREFIX = "com.smlztrkk.IslamicGuide.widget.TOGGLE_"
    private const val ACTION_PREV_DAY = "com.smlztrkk.IslamicGuide.widget.PREV_DAY"
    private const val ACTION_NEXT_DAY = "com.smlztrkk.IslamicGuide.widget.NEXT_DAY"

    /**
     * Görüntülenen günün bugüne uzaklığı. Seçimin yapıldığı günle birlikte
     * saklanır; gün değişince bugüne döner. Aksi hâlde dün "dün"e bakılıp
     * bırakılan widget, ertesi gün işaretlemeleri yanlış güne yazıyordu.
     */
    private fun readViewOffset(prefs: SharedPreferences): Int =
      if (prefs.getString("view_offset_day", null) == getDateKey(0)) prefs.getInt("view_offset", 0) else 0

    private fun saveViewOffset(prefs: SharedPreferences, offset: Int) {
      prefs.edit().putInt("view_offset", offset).putString("view_offset_day", getDateKey(0)).apply()
    }

    private fun getDateKey(offsetDays: Int): String {
      val cal = Calendar.getInstance()
      cal.add(Calendar.DAY_OF_YEAR, offsetDays)
      val format = SimpleDateFormat("yyyy-MM-dd", Locale.US)
      return format.format(cal.time)
    }

    private fun dayMillis(offsetDays: Int): Long =
      Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, offsetDays) }.timeInMillis

    private fun getFormattedDate(offsetDays: Int): String {
      if (offsetDays == 0) return "Bugün"
      val cal = Calendar.getInstance()
      cal.add(Calendar.DAY_OF_YEAR, offsetDays)
      val format = SimpleDateFormat("d MMM yyyy", Locale.forLanguageTag("tr"))
      return format.format(cal.time)
    }

    private fun getNextPrayerId(context: Context): Int? {
      val timePrefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      val fajr = timePrefs.getString("fajr", null) ?: return null
      val dhuhr = timePrefs.getString("dhuhr", null) ?: return null
      val asr = timePrefs.getString("asr", null) ?: return null
      val maghrib = timePrefs.getString("maghrib", null) ?: return null
      val isha = timePrefs.getString("isha", null) ?: return null

      val cal = Calendar.getInstance()
      val now = String.format(Locale.US, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))

      if (now in fajr..dhuhr) return 1
      if (now in dhuhr..asr) return 2
      if (now in asr..maghrib) return 3
      if (now >= maghrib && now < isha) return 4
      return 0
    }

    private fun isPrayerDisabled(prayerId: Int, offsetDays: Int, context: Context): Boolean {
      if (offsetDays > 0) return true
      if (offsetDays < 0) return false

      val timePrefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      val fajr = timePrefs.getString("fajr", null) ?: return false
      val dhuhr = timePrefs.getString("dhuhr", null) ?: return false
      val asr = timePrefs.getString("asr", null) ?: return false
      val maghrib = timePrefs.getString("maghrib", null) ?: return false
      val isha = timePrefs.getString("isha", null) ?: return false

      val cal = Calendar.getInstance()
      val now = String.format(Locale.US, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))

      return when (prayerId) {
        0 -> now < fajr
        1 -> now < dhuhr
        2 -> now < asr
        3 -> now < maghrib
        4 -> now < isha
        else -> false
      }
    }

    fun updateAllWidgets(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(
        ComponentName(context, PrayerTrackingWidgetProvider::class.java)
      )
      ids.forEach { widgetId ->
        manager.updateAppWidget(widgetId, buildRemoteViews(context))
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.prayer_tracking_widget)
      val prefs = context.getSharedPreferences(PREFS_NAME, 0)
      
      val viewOffset = readViewOffset(prefs)
      val viewedKey = getDateKey(viewOffset)
      
      val p0 = prefs.getBoolean("track_${viewedKey}_0", false)
      val p1 = prefs.getBoolean("track_${viewedKey}_1", false)
      val p2 = prefs.getBoolean("track_${viewedKey}_2", false)
      val p3 = prefs.getBoolean("track_${viewedKey}_3", false)
      val p4 = prefs.getBoolean("track_${viewedKey}_4", false)

      val count = listOf(p0, p1, p2, p3, p4).count { it }
      views.setTextViewText(R.id.trackingCountText, "$count/5")
      if (count == 5) {
        views.setTextColor(R.id.trackingCountText, WidgetTheme.emerald(context))
        views.tintBackground(R.id.trackingCountText, WidgetTheme.withAlpha(WidgetTheme.emerald(context), 42))
      } else if (count == 0) {
        views.setTextColor(R.id.trackingCountText, WidgetTheme.textMuted(context))
        views.tintBackground(R.id.trackingCountText, WidgetTheme.surface2(context))
      } else {
        views.setTextColor(R.id.trackingCountText, WidgetTheme.gold(context))
        views.tintBackground(R.id.trackingCountText, WidgetTheme.withAlpha(WidgetTheme.gold(context), 42))
      }

      views.setTextViewText(R.id.trackingDateText, "Namaz Takip · ${getFormattedDate(viewOffset)}")
      // Görüntülenen gün cuma ise öğle namazı "Cuma"dır (uygulamadaki takip ekranıyla aynı).
      views.setTextViewText(R.id.textDhuhr, PrayerTimeCalculator.labelFor("Dhuhr", dayMillis(viewOffset)))
      applyTheme(context, views)
      
      val nextPrayerId = if (viewOffset == 0) getNextPrayerId(context) else null

      setupPrayerButton(context, views, 0, R.id.btnFajr, R.id.iconFajr, R.id.textFajr, p0, viewOffset, nextPrayerId)
      setupPrayerButton(context, views, 1, R.id.btnDhuhr, R.id.iconDhuhr, R.id.textDhuhr, p1, viewOffset, nextPrayerId)
      setupPrayerButton(context, views, 2, R.id.btnAsr, R.id.iconAsr, R.id.textAsr, p2, viewOffset, nextPrayerId)
      setupPrayerButton(context, views, 3, R.id.btnMaghrib, R.id.iconMaghrib, R.id.textMaghrib, p3, viewOffset, nextPrayerId)
      setupPrayerButton(context, views, 4, R.id.btnIsha, R.id.iconIsha, R.id.textIsha, p4, viewOffset, nextPrayerId)

      views.setOnClickPendingIntent(R.id.trackingWidgetRoot, openAppIntent(context))
      setupDayNavigation(context, views, viewOffset)

      return views
    }

    private fun applyTheme(context: Context, views: RemoteViews) {
      val tSecondary = WidgetTheme.textSecondary(context)

      views.tintBackground(R.id.trackingWidgetRoot, WidgetTheme.surface(context))
      views.tintBackground(R.id.btnPrevDay, WidgetTheme.surface2(context))
      views.tintBackground(R.id.btnNextDay, WidgetTheme.surface2(context))

      views.setTextColor(R.id.trackingDateText, WidgetTheme.textPrimary(context))
      views.setTextColor(R.id.btnPrevDay, tSecondary)
      views.setTextColor(R.id.btnNextDay, tSecondary)
    }

    private fun setupDayNavigation(context: Context, views: RemoteViews, viewOffset: Int) {
      val tSecondary = WidgetTheme.textSecondary(context)
      val tMuted = WidgetTheme.textMuted(context)

      if (viewOffset > -14) {
        views.setTextColor(R.id.btnPrevDay, tSecondary)
        views.setOnClickPendingIntent(R.id.btnPrevDay, actionIntent(context, ACTION_PREV_DAY, 98))
      } else {
        views.setTextColor(R.id.btnPrevDay, tMuted)
        views.setOnClickPendingIntent(R.id.btnPrevDay, null)
      }

      if (viewOffset < 2) {
        views.setTextColor(R.id.btnNextDay, tSecondary)
        views.setOnClickPendingIntent(R.id.btnNextDay, actionIntent(context, ACTION_NEXT_DAY, 99))
      } else {
        views.setTextColor(R.id.btnNextDay, tMuted)
        views.setOnClickPendingIntent(R.id.btnNextDay, null)
      }
    }

    private fun setupPrayerButton(
      context: Context, 
      views: RemoteViews, 
      prayerId: Int, 
      btnId: Int, 
      iconId: Int, 
      textId: Int, 
      isDone: Boolean,
      offsetDays: Int,
      nextPrayerId: Int?
    ) {
      val disabled = isPrayerDisabled(prayerId, offsetDays, context)
      val isNext = (!isDone && prayerId == nextPrayerId)
      val tEmerald = WidgetTheme.emerald(context)
      val tGold = WidgetTheme.gold(context)
      val tSecondary = WidgetTheme.textSecondary(context)
      val tMuted = WidgetTheme.textMuted(context)
      val tSurface2 = WidgetTheme.surface2(context)

      if (isDone) {
        views.setInt(btnId, "setBackgroundResource", R.drawable.prayer_widget_chip_done)
        views.tintBackground(btnId, WidgetTheme.withAlpha(tEmerald, 54))
        views.setInt(iconId, "setBackgroundResource", 0)
        views.setTextViewText(iconId, "✓")
        views.setTextColor(iconId, tEmerald)
        views.setTextColor(textId, tEmerald)
      } else if (isNext) {
        views.setInt(btnId, "setBackgroundResource", R.drawable.prayer_widget_chip_next)
        views.tintBackground(btnId, WidgetTheme.withAlpha(tGold, 50))
        views.setInt(iconId, "setBackgroundResource", 0)
        views.setTextViewText(iconId, "●")
        views.setTextColor(iconId, tGold)
        views.setTextColor(textId, tGold)
      } else {
        views.setInt(btnId, "setBackgroundResource", R.drawable.prayer_widget_chip)
        views.tintBackground(btnId, tSurface2)
        views.setInt(iconId, "setBackgroundResource", 0)
        views.setTextViewText(iconId, "○")
        views.setTextColor(iconId, tSecondary)
        views.setTextColor(textId, tSecondary)
      }

      if (disabled) {
        views.tintBackground(btnId, WidgetTheme.withAlpha(tMuted, 34))
        views.setTextViewText(iconId, "○")
        views.setTextColor(iconId, tMuted)
        views.setTextColor(textId, tMuted)
        views.setOnClickPendingIntent(btnId, null) // Make unclickable
      } else {
        views.setOnClickPendingIntent(btnId, toggleIntent(context, prayerId))
      }
    }

    private fun actionIntent(context: Context, actionStr: String, requestCode: Int): PendingIntent {
      val intent = Intent(context, PrayerTrackingWidgetProvider::class.java).apply {
        action = actionStr
      }
      return PendingIntent.getBroadcast(
        context,
        requestCode,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    private fun toggleIntent(context: Context, prayerId: Int): PendingIntent {
      val intent = Intent(context, PrayerTrackingWidgetProvider::class.java).apply {
        action = "$ACTION_TOGGLE_PREFIX$prayerId"
      }
      return PendingIntent.getBroadcast(
        context,
        prayerId,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    private fun openAppIntent(context: Context): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse("islamicguide://prayer-times")).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      return PendingIntent.getActivity(
        context,
        20,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
