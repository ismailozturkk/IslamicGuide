package com.smlztrkk.IslamicGuide.widget

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.smlztrkk.IslamicGuide.R

/**
 * Kalıcı namaz vakti bildirimi — TAMAMEN NATIVE + ÖZEL DÜZEN (RemoteViews).
 *
 * Neden özel düzen? Android 12+ standart bildirim şablonunda metin renk span'lerini
 * (<font color>) siler/temasıyla ezer; bu yüzden "şimdiki vakit"i vurgu renginde
 * gösteremiyorduk. Artık DecoratedCustomViewStyle + RemoteViews kullanıyoruz ve
 * renkleri doğrudan setTextColor ile veriyoruz → şimdiki vakit garantili vurgu
 * renginde. Vurgulanmayan metinler ?android:attr/textColor* ile açık/koyu temaya uyar.
 *
 * Vakit geçişleri AlarmManager ([PrayerWidgetRefresher]) ile sürülür; uygulama
 * kapalıyken/Doze'da bile çalışır. Canlı saniye geri sayımını RemoteViews içindeki
 * Chronometer (countdown) yürütür.
 */
object PrayerNotificationManager {
  const val CHANNEL_ID = "prayer_persistent_native"
  const val NOTIF_ID = 7001
  private const val CHANNEL_NAME = "Namaz Vakti Durumu"

  // NEXT_COLOR is now dynamically resolved from WidgetTheme.gold(context)
  private const val JS_DARK_HINT_MAX_AGE_MS = 60_000L

  private val ORDER = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  private val LABEL_IDS = intArrayOf(
    R.id.notifLabelFajr, R.id.notifLabelSunrise, R.id.notifLabelDhuhr,
    R.id.notifLabelAsr, R.id.notifLabelMaghrib, R.id.notifLabelIsha
  )
  private val TIME_IDS = intArrayOf(
    R.id.notifTimeFajr, R.id.notifTimeSunrise, R.id.notifTimeDhuhr,
    R.id.notifTimeAsr, R.id.notifTimeMaghrib, R.id.notifTimeIsha
  )

  fun build(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result): Notification {
    ensureChannel(context)

    // ── Kullanıcı özelleştirmeleri (varsayılan: hepsi açık, renk dinamik) ──
    val optChrono = prefs.getBoolean("notifShowChronometer", true)
    val optProgress = prefs.getBoolean("notifShowProgress", true)
    val optSchedule = prefs.getBoolean("notifShowSchedule", true)
    val optLocDate = prefs.getBoolean("notifShowLocationDate", true)
    val accentMode = prefs.getString("notifAccentMode", "dynamic") ?: "dynamic"

    val location =
      if (optLocDate) prefs.getString("locationName", "")?.trim().orEmpty() else ""
    val hijri =
      if (optLocDate) prefs.getString("dateHijri", "")?.trim().orEmpty() else ""
    val times = mapOf(
      "Fajr" to prefs.getString("fajr", "--:--"),
      "Sunrise" to prefs.getString("sunrise", "--:--"),
      "Dhuhr" to prefs.getString("dhuhr", "--:--"),
      "Asr" to prefs.getString("asr", "--:--"),
      "Maghrib" to prefs.getString("maghrib", "--:--"),
      "Isha" to prefs.getString("isha", "--:--")
    )

    // Cihaz teması: native config'i her refresh'te yeniden oku; JS Appearance
    // sadece çok yeni ise override edebilir. Böylece app kapalıyken eski prefs
    // değeri bildirimi yanlış açık/koyu modda tutmaz.
    val isDark = resolveDarkMode(context, prefs)
    val colors = notificationColors(isDark)

    val accentRaw = if (accentMode == "theme") {
      WidgetTheme.accent(context)
    } else {
      runCatching { Color.parseColor(r.accentColor) }
        .getOrDefault(Color.parseColor("#10b981"))
    }
    // Renkli kısımlar temaya göre: koyu temada açık ton, açık temada koyu ton.
    val accent = adjustForTheme(accentRaw, isDark)
    val nextColor = adjustForTheme(WidgetTheme.gold(context), isDark)

    val remaining = PrayerTimeCalculator.formatRemaining(r.msLeft)
    val title = "${r.nextLabel} ${r.nextTime}"
    val body = buildBody(remaining, location)
    val live = optChrono && r.msLeft > 1000L

    val remainingMs = (r.nextAtMillis - System.currentTimeMillis()).coerceAtLeast(0L)
    val chronoBase = SystemClock.elapsedRealtime() + remainingMs

    // ── Daraltılmış görünüm ──
    // Alt satırda yalnızca konum gösterilir (kalan süre kronometrede zaten var);
    // konum yoksa kalan süre metnine düşülür ki satır boş kalmasın.
    val collapsedSub = if (location.isNotEmpty()) location else buildBody(remaining, "")
    val small = RemoteViews(context.packageName, R.layout.notification_prayer_collapsed)
    small.setTextViewText(R.id.notifCollTitle, title)
    small.setTextViewText(R.id.notifCollSub, collapsedSub)
    applyChronometer(small, R.id.notifCollChrono, chronoBase, live)
    small.setTextColor(R.id.notifCollTitle, colors.primary)
    small.setTextColor(R.id.notifCollSub, colors.secondary)
    small.setTextColor(R.id.notifCollChrono, accent)

    // ── Genişletilmiş görünüm ──
    val big = RemoteViews(context.packageName, R.layout.notification_prayer_expanded)
    big.setTextViewText(R.id.notifExpNext, buildNextLine(r, remaining))
    big.setTextColor(R.id.notifExpNext, colors.primary)

    val locDateText = buildLocDate(location, hijri)
    if (optLocDate && locDateText.isNotEmpty()) {
      big.setTextViewText(R.id.notifExpLocDate, locDateText)
      big.setTextColor(R.id.notifExpLocDate, colors.secondary)
      big.setViewVisibility(R.id.notifExpLocDate, View.VISIBLE)
    } else {
      big.setViewVisibility(R.id.notifExpLocDate, View.GONE)
    }

    applyChronometer(big, R.id.notifExpChrono, chronoBase, live)
    big.setTextColor(R.id.notifExpChrono, accent)

    if (optProgress) {
      big.setViewVisibility(R.id.notifExpProgress, View.VISIBLE)
      big.setProgressBar(R.id.notifExpProgress, 100, r.progress, false)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        big.setColorStateList(
          R.id.notifExpProgress,
          "setProgressTintList",
          ColorStateList.valueOf(accent)
        )
      }
    } else {
      big.setViewVisibility(R.id.notifExpProgress, View.GONE)
    }

    if (optSchedule) {
      big.setViewVisibility(R.id.notifExpSchedule, View.VISIBLE)
      for (i in ORDER.indices) {
        val key = ORDER[i]
        big.setTextViewText(LABEL_IDS[i], PrayerTimeCalculator.LABELS[key] ?: key)
        big.setTextViewText(TIME_IDS[i], PrayerTimeCalculator.format(times[key]))
        big.setTextColor(LABEL_IDS[i], colors.primary)
        big.setTextColor(TIME_IDS[i], colors.secondary)
        // Şimdiki vakit → vurgu rengi; sıradaki → amber; diğerleri XML'deki tema-uyumlu renk.
        when (key) {
          r.currentKey -> {
            big.setTextColor(LABEL_IDS[i], accent)
            big.setTextColor(TIME_IDS[i], accent)
          }
          r.nextKey -> {
            big.setTextColor(LABEL_IDS[i], nextColor)
            big.setTextColor(TIME_IDS[i], nextColor)
          }
        }
      }
    } else {
      big.setViewVisibility(R.id.notifExpSchedule, View.GONE)
    }

    return NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.notification_icon)
      .setContentTitle(title)
      .setContentText(body)
      .setColor(accent)
      .setColorized(false)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setLocalOnly(true)
      .setShowWhen(false)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(openAppIntent(context))
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(small)
      .setCustomBigContentView(big)
      .build()
  }

  /**
   * result hesaplanamadığında (vakitler henüz prefs'te yokken) foreground service
   * kontratını sağlamak için minimal "yer tutucu" bildirim. Servis ilk açılışta
   * ~5sn içinde startForeground() çağırmak zorunda; gerçek içerik bir sonraki
   * refresh'te yerine geçer.
   */
  fun buildPlaceholder(context: Context): Notification {
    ensureChannel(context)
    return NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.notification_icon)
      .setContentTitle("Namaz vakitleri")
      .setContentText("Güncelleniyor…")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setLocalOnly(true)
      .setShowWhen(false)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(openAppIntent(context))
      .build()
  }

  fun show(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result) {
    try {
      NotificationManagerCompat.from(context).notify(NOTIF_ID, build(context, prefs, r))
    } catch (e: SecurityException) {
      // POST_NOTIFICATIONS izni yoksa sessizce geç.
    }
  }

  fun cancel(context: Context) {
    NotificationManagerCompat.from(context).cancel(NOTIF_ID)
  }

  /**
   * RemoteViews içindeki Chronometer'ı geri sayım modunda kurar. Kapalıysa gizler.
   * Eksiye düşmemesi: yalnızca >1sn kala başlatılır; geçişte AlarmManager bildirimi
   * yeniden basıp sıradaki vakte geçirir (widget'larla aynı mantık).
   */
  private fun applyChronometer(rv: RemoteViews, viewId: Int, base: Long, live: Boolean) {
    if (!live) {
      rv.setViewVisibility(viewId, View.GONE)
      return
    }
    rv.setViewVisibility(viewId, View.VISIBLE)
    rv.setChronometer(viewId, base, null, true)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      rv.setChronometerCountDown(viewId, true)
    }
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (mgr.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      CHANNEL_NAME,
      NotificationManager.IMPORTANCE_LOW
    ).apply {
      setShowBadge(false)
      enableVibration(false)
      setSound(null, null)
    }
    mgr.createNotificationChannel(channel)
  }

  private fun buildBody(remaining: String, location: String): String {
    val left = if (remaining == "Vakit girdi") remaining else "$remaining kaldı"
    return if (location.isNotEmpty()) "$left · $location" else left
  }

  private fun buildNextLine(r: PrayerTimeCalculator.Result, remaining: String): String =
    if (remaining == "Vakit girdi") {
      "Sıradaki: ${r.nextLabel} ${r.nextTime}"
    } else {
      "Sıradaki: ${r.nextLabel} ${r.nextTime} · $remaining kaldı"
    }

  private fun buildLocDate(location: String, hijri: String): String {
    val loc = location.trim()
    val hij = hijri.trim()
    return when {
      loc.isNotEmpty() && hij.isNotEmpty() -> "$loc  ·  $hij"
      loc.isNotEmpty() -> loc
      else -> hij
    }
  }

  private data class NotificationColors(
    val primary: Int,
    val secondary: Int
  )

  private fun notificationColors(isDark: Boolean): NotificationColors =
    if (isDark) {
      NotificationColors(
        primary = Color.parseColor("#F8FAFC"),
        secondary = Color.parseColor("#CBD5E1")
      )
    } else {
      NotificationColors(
        primary = Color.parseColor("#111827"),
        secondary = Color.parseColor("#475569")
      )
    }

  private fun resolveDarkMode(context: Context, prefs: SharedPreferences): Boolean {
    val nativeDark = isDarkMode(context)
    if (!prefs.contains("notifSystemDark")) return nativeDark

    val updatedAt = prefs.getLong("notifSystemDarkUpdatedAt", 0L)
    val jsHintFresh = updatedAt > 0L &&
      System.currentTimeMillis() - updatedAt <= JS_DARK_HINT_MAX_AGE_MS

    return if (jsHintFresh) {
      prefs.getBoolean("notifSystemDark", nativeDark)
    } else {
      nativeDark
    }
  }

  /**
   * Cihazın koyu mod durumunu güvenilir biçimde okur. Yalnızca verilen context'in
   * configuration'ına bakmak yetmez: application/alarm context'i bazı cihazlarda
   * gece modu değişimini geç yansıtır. Bu yüzden hem context hem de sistem-genel
   * configuration (Resources.getSystem) kontrol edilir.
   */
  private fun isDarkMode(context: Context): Boolean {
    fun night(c: Configuration) =
      (c.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
    return night(context.resources.configuration) ||
      night(android.content.res.Resources.getSystem().configuration)
  }

  /**
   * Vurgu/tema rengini bildirim arka planına göre okunur tona çeker:
   *  - Koyu tema → daha açık/parlak ton (koyu zeminde görünür)
   *  - Açık tema → daha koyu ton (beyaz zeminde okunur)
   * Renk tonu (hue) korunur; yalnızca parlaklık/doygunluk ayarlanır.
   */
  private fun adjustForTheme(color: Int, isDark: Boolean): Int {
    val hsv = FloatArray(3)
    Color.colorToHSV(color, hsv)
    if (isDark) {
      hsv[2] = maxOf(hsv[2], 0.88f) // value: koyu zeminde net görünecek kadar parlak
      hsv[1] = minOf(hsv[1], 0.80f) // hafif pastel → okunur
    } else {
      hsv[2] = minOf(hsv[2], 0.50f) // value: beyaz zeminde okunacak kadar koyu
      hsv[1] = minOf(1f, hsv[1] + 0.15f) // daha doygun
    }
    return Color.HSVToColor(hsv)
  }

  private fun openAppIntent(context: Context): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("islamicguide://prayer-times")).apply {
      setPackage(context.packageName)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    return PendingIntent.getActivity(
      context,
      NOTIF_ID,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }
}
