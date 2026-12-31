package com.smlztrkk.IslamicGuide.widget

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationChannelGroup
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.content.res.Resources
import android.graphics.Color
import android.os.Build
import android.os.SystemClock
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import androidx.annotation.ColorRes
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.smlztrkk.IslamicGuide.R

/**
 * Kalıcı namaz vakti bildirimi — hiçbir servise bağlı OLMAYAN düz "ongoing"
 * bildirim. Güncellemeleri [PrayerWidgetRefresher] olay güdümlü yapar.
 *
 *  - Sahiplik sistemde: bildirim bir foreground service'e bağlı olmadığı için
 *    uygulama süreci öldürülse de NotificationManager'da kalır.
 *  - Tema sistem tarafından çözülür: temel metin renkleri values /
 *    values-night-v29 kaynaklarından, vurgu renkleri Android 12+'da gündüz/gece
 *    çifti olarak verilir. Açık/koyu geçişinde SystemUI bildirimi kendisi yeniden
 *    çizer; uygulamanın çalışıyor olması gerekmez.
 *  - Kendi grubunda durur: ezan uyarılarıyla otomatik gruplanıp (aynı uygulamadan
 *    4+ bildirim) katlanmış demetin içinde "kaybolması" engellenir.
 *  - Kaydırılıp kapatılırsa (Android 14+) deleteIntent ile hemen geri gelir.
 *  - Aynı içerik tekrar basılmaz: arka arkaya gelen senkronizasyonlar sistemin
 *    bildirim hız sınırına takılıp güncelleme kaybettirmez.
 */
object PrayerNotificationManager {
  const val CHANNEL_ID = "prayer_persistent_native"
  const val NOTIF_ID = 7001
  private const val CHANNEL_NAME = "Namaz Vakti Durumu"
  private const val CHANNEL_DESCRIPTION = "Bildirim çubuğunda güncel vakit ve geri sayım"
  private const val CHANNEL_GROUP_ID = "prayer_group"
  private const val CHANNEL_GROUP_NAME = "Namaz"
  private const val GROUP_KEY = "com.smlztrkk.IslamicGuide.PRAYER_STATUS"
  private const val DISMISS_REQUEST_CODE = 7002
  private const val DEFAULT_ACCENT = "#10b981"
  private const val TAG = "PrayerNotification"

  /** Eski sürümlerden kalan kanallar: ayarlarda aynı adla ikinci bir satır görünmesin. */
  private val LEGACY_CHANNEL_IDS = listOf("prayer_persistent", "manual_test_notifications")

  private val ORDER = PrayerPrefs.PRAYER_KEYS

  private val LABEL_IDS = intArrayOf(
    R.id.notifLabelFajr, R.id.notifLabelSunrise, R.id.notifLabelDhuhr,
    R.id.notifLabelAsr, R.id.notifLabelMaghrib, R.id.notifLabelIsha
  )
  private val TIME_IDS = intArrayOf(
    R.id.notifTimeFajr, R.id.notifTimeSunrise, R.id.notifTimeDhuhr,
    R.id.notifTimeAsr, R.id.notifTimeMaghrib, R.id.notifTimeIsha
  )

  @Volatile
  private var channelReady = false

  /** Son basılan içeriğin imzası; aynıysa ve bildirim duruyorsa yeniden basılmaz. */
  @Volatile
  private var lastSignature: String? = null

  /**
   * Son notify() anı (elapsedRealtime). NotificationManager kuyruğu asenkron
   * işlediğinden bildirim birkaç ms "aktif" listede görünmeyebilir; bu pencerede
   * art arda gelen senkronizasyonlar aynı içeriği tekrar basmasın.
   */
  @Volatile
  private var lastPostedAt = 0L
  private const val POST_SETTLE_MS = 2_000L

  /**
   * Bildirimi gösterir/günceller. [force] true ise içerik aynı olsa da yeniden
   * basılır (kullanıcının "Yenile" dokunuşu).
   */
  fun post(
    context: Context,
    prefs: SharedPreferences,
    r: PrayerTimeCalculator.Result,
    force: Boolean = false,
  ) {
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) {
      // İzin yok ya da uygulama bildirimleri kapalı. Açıldığında
      // APP_BLOCK_STATE_CHANGED / uygulama açılışı yeniden senkronlar.
      lastSignature = null
      return
    }
    ensureChannel(context)
    val rendered = render(context, prefs, r)
    if (!force && rendered.signature == lastSignature) {
      val justPosted = SystemClock.elapsedRealtime() - lastPostedAt < POST_SETTLE_MS
      if (justPosted || isShowing(context)) return
    }

    try {
      notify(manager, rendered.notification)
      lastSignature = rendered.signature
      lastPostedAt = SystemClock.elapsedRealtime()
    } catch (e: RuntimeException) {
      // İzin yarış hâlinde geri alındı ya da bazı OEM'lerde RemoteViews/binder
      // hatası: bu turu atla, sonraki senkronizasyon yeniden dener.
      lastSignature = null
      Log.w(TAG, "Kalıcı bildirim gösterilemedi", e)
    }
  }

  fun cancel(context: Context) {
    lastSignature = null
    NotificationManagerCompat.from(context).cancel(NOTIF_ID)
  }

  fun isShowing(context: Context): Boolean = runCatching {
    context.getSystemService(NotificationManager::class.java)
      ?.activeNotifications
      ?.any { it.id == NOTIF_ID } == true
  }.getOrDefault(false)

  /** "Namaz Vakti Durumu" kanalı (ya da ait olduğu grup) kullanıcı tarafından kapatıldı mı? */
  fun isChannelEnabled(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true
    val mgr = context.getSystemService(NotificationManager::class.java) ?: return false
    // Henüz oluşturulmadıysa ilk gösterimde varsayılan (açık) ayarlarla oluşur.
    val channel = mgr.getNotificationChannel(CHANNEL_ID) ?: return true
    if (channel.importance == NotificationManager.IMPORTANCE_NONE) return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      val groupId = channel.group ?: return true
      val group = runCatching { mgr.getNotificationChannelGroup(groupId) }.getOrNull()
      if (group?.isBlocked == true) return false
    }
    return true
  }

  @SuppressLint("MissingPermission") // post() areNotificationsEnabled() ile kontrol ediyor.
  private fun notify(manager: NotificationManagerCompat, notification: Notification) {
    manager.notify(NOTIF_ID, notification)
  }

  private class Rendered(val notification: Notification, val signature: String)

  /** Gündüz/gece renk çifti; Android 12+'da o anki sistem moduna göre sistem seçer. */
  private class DayNight(val day: Int, val night: Int)

  private fun render(
    context: Context,
    prefs: SharedPreferences,
    r: PrayerTimeCalculator.Result,
  ): Rendered {
    val showChrono = prefs.getBoolean(PrayerPrefs.SHOW_CHRONOMETER, true)
    val showProgress = prefs.getBoolean(PrayerPrefs.SHOW_PROGRESS, true)
    val showSchedule = prefs.getBoolean(PrayerPrefs.SHOW_SCHEDULE, true)
    val showLocDate = prefs.getBoolean(PrayerPrefs.SHOW_LOCATION_DATE, true)
    val accentMode = prefs.getString(PrayerPrefs.ACCENT_MODE, "dynamic") ?: "dynamic"

    val location =
      if (showLocDate) prefs.getString(PrayerPrefs.LOCATION_NAME, "")?.trim().orEmpty() else ""
    val hijri =
      if (showLocDate) prefs.getString(PrayerPrefs.DATE_HIJRI, "")?.trim().orEmpty() else ""
    val now = System.currentTimeMillis()
    val scheduleTimes = ORDER.map {
      PrayerTimeCalculator.format(prefs.getString(PrayerPrefs.rawKey(it), null))
    }
    // Cetvel bugünün vakitleridir: cuma günleri öğle satırı "Cuma" olur.
    val scheduleLabels = ORDER.map { PrayerTimeCalculator.labelFor(it, now) }

    val accentRaw = if (accentMode == "theme") WidgetTheme.accent(context) else parseColor(r.accentColor)
    val nextRaw = WidgetTheme.gold(context)
    val accent = dayNight(accentRaw)
    val nextColor = dayNight(nextRaw)
    val legacyNight = legacySystemNight()
    val legacyTheme =
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) themedContext(context, legacyNight) else null

    val remainingMs = (r.nextAtMillis - now).coerceAtLeast(0L)
    val live = showChrono && remainingMs > 1000L
    val chronoBase = SystemClock.elapsedRealtime() + remainingMs
    val remaining = PrayerTimeCalculator.formatRemaining(remainingMs)

    val title = "${r.nextLabel} ${r.nextTime}"
    val body = buildBody(remaining, location)
    // Daraltılmış alt satır: kalan süre kronometrede olduğundan konum gösterilir;
    // konum yoksa satır boş kalmasın diye kalan süre metni.
    val collapsedSub = location.ifEmpty { buildBody(remaining, "") }
    val nextLine = "${r.currentLabel} ${r.currentTime} → ${r.nextLabel} ${r.nextTime}"
    val locDate = buildLocDate(location, hijri)

    // SystemUI aynı layout'a sahip bildirimi yeniden şişirmek yerine eski
    // görünümün üzerine "reapply" edebilir; bu yüzden her görünümün rengi ve
    // görünürlüğü HER seferinde açıkça verilir (önceki vurgu rengi kalmasın).
    val small = RemoteViews(context.packageName, R.layout.notification_prayer_collapsed)
    small.setTextViewText(R.id.notifCollTitle, title)
    small.setTextViewText(R.id.notifCollSub, collapsedSub)
    setBaseTextColor(small, R.id.notifCollTitle, R.color.prayer_notif_text_primary, legacyTheme)
    setBaseTextColor(small, R.id.notifCollSub, R.color.prayer_notif_text_secondary, legacyTheme)
    applyChronometer(small, R.id.notifCollChrono, chronoBase, live)
    setAccentTextColor(small, R.id.notifCollChrono, accent, legacyNight)

    val big = RemoteViews(context.packageName, R.layout.notification_prayer_expanded)
    big.setTextViewText(R.id.notifExpNext, nextLine)
    setBaseTextColor(big, R.id.notifExpNext, R.color.prayer_notif_text_primary, legacyTheme)
    if (locDate.isNotEmpty()) {
      big.setTextViewText(R.id.notifExpLocDate, locDate)
      setBaseTextColor(big, R.id.notifExpLocDate, R.color.prayer_notif_text_secondary, legacyTheme)
      big.setViewVisibility(R.id.notifExpLocDate, View.VISIBLE)
    } else {
      big.setViewVisibility(R.id.notifExpLocDate, View.GONE)
    }
    applyChronometer(big, R.id.notifExpChrono, chronoBase, live)
    setAccentTextColor(big, R.id.notifExpChrono, accent, legacyNight)

    if (showProgress) {
      big.setViewVisibility(R.id.notifExpProgress, View.VISIBLE)
      big.setProgressBar(R.id.notifExpProgress, 100, r.progress, false)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        big.setColorStateList(
          R.id.notifExpProgress,
          "setProgressTintList",
          ColorStateList.valueOf(accent.day),
          ColorStateList.valueOf(accent.night),
        )
      }
    } else {
      big.setViewVisibility(R.id.notifExpProgress, View.GONE)
    }

    if (showSchedule) {
      big.setViewVisibility(R.id.notifExpSchedule, View.VISIBLE)
      ORDER.forEachIndexed { i, key ->
        big.setTextViewText(LABEL_IDS[i], scheduleLabels[i])
        big.setTextViewText(TIME_IDS[i], scheduleTimes[i])
        when (key) {
          r.currentKey -> {
            setAccentTextColor(big, LABEL_IDS[i], accent, legacyNight)
            setAccentTextColor(big, TIME_IDS[i], accent, legacyNight)
          }
          r.nextKey -> {
            setAccentTextColor(big, LABEL_IDS[i], nextColor, legacyNight)
            setAccentTextColor(big, TIME_IDS[i], nextColor, legacyNight)
          }
          else -> {
            setBaseTextColor(big, LABEL_IDS[i], R.color.prayer_notif_text_primary, legacyTheme)
            setBaseTextColor(big, TIME_IDS[i], R.color.prayer_notif_text_secondary, legacyTheme)
          }
        }
      }
    } else {
      big.setViewVisibility(R.id.notifExpSchedule, View.GONE)
    }

    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.notification_icon)
      .setContentTitle(title)
      .setContentText(body)
      .setColor(accent.day)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setLocalOnly(true)
      .setShowWhen(false)
      .setGroup(GROUP_KEY)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(PrayerIntents.openApp(context, NOTIF_ID))
      .setDeleteIntent(dismissIntent(context))
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(small)
      .setCustomBigContentView(big)
      .build()

    val signature = listOf(
      title, body, collapsedSub, nextLine, locDate,
      scheduleTimes.joinToString(","), scheduleLabels.joinToString(","),
      r.currentKey, r.nextKey, if (showProgress) r.progress else -1,
      // Saniye kovası: duvar saati ileri/geri alındığında geri sayım yeniden kurulur.
      live, if (live) chronoBase / 1000 else 0L,
      showChrono, showProgress, showSchedule, showLocDate,
      accentRaw, nextRaw, legacyNight,
    ).joinToString("|")

    return Rendered(notification, signature)
  }

  /**
   * Temel metin rengi. Android 12+'da kaynak, SystemUI'nin (sistem temasının)
   * yapılandırmasıyla çözülür; öncesinde o anki sistem moduna göre sabitlenir.
   */
  private fun setBaseTextColor(rv: RemoteViews, viewId: Int, @ColorRes res: Int, legacyTheme: Context?) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      rv.setColor(viewId, "setTextColor", res)
    } else if (legacyTheme != null) {
      rv.setTextColor(viewId, legacyTheme.getColor(res))
    }
  }

  private fun setAccentTextColor(rv: RemoteViews, viewId: Int, colors: DayNight, legacyNight: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      rv.setColorInt(viewId, "setTextColor", colors.day, colors.night)
    } else {
      rv.setTextColor(viewId, if (legacyNight) colors.night else colors.day)
    }
  }

  /**
   * Geri sayım kronometresi. Canlı saniye akışını SystemUI yürütür; uygulama
   * çalışmasa da ilerler. Eksiye düşmemesi için yalnızca >1sn kala kurulur;
   * geçişte [PrayerAlarmScheduler] bildirimi sıradaki vakte taşır.
   */
  private fun applyChronometer(rv: RemoteViews, viewId: Int, base: Long, live: Boolean) {
    if (!live) {
      rv.setViewVisibility(viewId, View.GONE)
      return
    }
    rv.setViewVisibility(viewId, View.VISIBLE)
    // Geri sayım bayrağı base'den ÖNCE uygulanmalı; aksi halde ilk karede ileri
    // sayım değeri (negatif) çizilebilir.
    rv.setChronometerCountDown(viewId, true)
    rv.setChronometer(viewId, base, null, true)
  }

  private fun dismissIntent(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      DISMISS_REQUEST_CODE,
      Intent(context, PrayerAlarmReceiver::class.java)
        .setAction(PrayerAlarmReceiver.ACTION_NOTIFICATION_DISMISSED),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  private fun ensureChannel(context: Context) {
    if (channelReady || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val mgr = context.getSystemService(NotificationManager::class.java) ?: return
    runCatching {
      mgr.createNotificationChannelGroup(NotificationChannelGroup(CHANNEL_GROUP_ID, CHANNEL_GROUP_NAME))
    }
    // Kanal zaten varsa sistem yalnızca ad/açıklama/grubu günceller; önem ve ses
    // gibi kullanıcının değiştirdiği ayarlara dokunulmaz.
    mgr.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_LOW).apply {
        description = CHANNEL_DESCRIPTION
        group = CHANNEL_GROUP_ID
        setShowBadge(false)
        enableVibration(false)
        setSound(null, null)
      }
    )
    LEGACY_CHANNEL_IDS.forEach { id -> runCatching { mgr.deleteNotificationChannel(id) } }
    channelReady = true
  }

  private fun buildBody(remaining: String, location: String): String {
    val left = if (remaining == "Vakit girdi") remaining else "$remaining kaldı"
    return if (location.isNotEmpty()) "$left · $location" else left
  }

  private fun buildLocDate(location: String, hijri: String): String = when {
    location.isNotEmpty() && hijri.isNotEmpty() -> "$location  ·  $hijri"
    location.isNotEmpty() -> location
    else -> hijri
  }

  private fun parseColor(hex: String): Int =
    runCatching { Color.parseColor(hex) }.getOrDefault(Color.parseColor(DEFAULT_ACCENT))

  private fun dayNight(color: Int) =
    DayNight(day = adjustForTheme(color, isDark = false), night = adjustForTheme(color, isDark = true))

  /**
   * Sistemin gece modu (uygulamanın kendi tema tercihinden bağımsız). Bildirim
   * gölgesi yalnızca Android 10+'da koyu temaya uyar; öncesinde daima açıktır.
   */
  private fun legacySystemNight(): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
      (Resources.getSystem().configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
      Configuration.UI_MODE_NIGHT_YES

  /** Android 11 ve öncesi için renk kaynaklarını belirli bir gece modu ile çözen context. */
  private fun themedContext(context: Context, night: Boolean): Context {
    val config = Configuration(context.resources.configuration)
    config.uiMode = (config.uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or
      (if (night) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO)
    return context.createConfigurationContext(config)
  }

  /**
   * Vurgu rengini bildirim arka planında okunur tona çeker: koyu temada daha
   * açık/parlak, açık temada daha koyu. Renk tonu (hue) korunur.
   */
  private fun adjustForTheme(color: Int, isDark: Boolean): Int {
    val hsv = FloatArray(3)
    Color.colorToHSV(color, hsv)
    if (isDark) {
      hsv[2] = maxOf(hsv[2], 0.88f)
      hsv[1] = minOf(hsv[1], 0.80f)
    } else {
      hsv[2] = minOf(hsv[2], 0.50f)
      hsv[1] = minOf(1f, hsv[1] + 0.15f)
    }
    return Color.HSVToColor(hsv)
  }
}
