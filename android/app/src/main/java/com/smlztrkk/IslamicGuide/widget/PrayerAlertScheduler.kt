package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * Ezan (namaz vakti) uyarı bildirimlerinin TAMAMEN NATIVE zamanlayıcısı.
 *
 * Neden native? Eskiden bu bildirimler JS'ten expo-notifications ile, "bugünün
 * saatleri 7 güne kopyalanarak" planlanıyordu. İki kalıcı sorun vardı:
 *   1. Uygulama 7 gün açılmazsa planlanmış bildirim kalmıyor → ezan bildirimi
 *      tamamen susuyordu.
 *   2. 2.–7. günlere bugünün saatleri yazıldığı için vakitler her gün biraz
 *      daha kayıyordu.
 *
 * Artık kalıcı bildirimle ("Namaz Vakti Durumu") BİREBİR aynı mimari kullanılır:
 *
 *   • Kaynak veri: [PrayerScheduleStore]'un cihazda tuttuğu ~3 aylık takvim
 *     ([PrayerScheduleWorker] kapsam azalınca tazeler) → uygulama hiç açılmasa
 *     da doğru saat.
 *   • Zincir: aynı anda YALNIZCA BİR exact alarm kurulur. Alarm tetiklenince
 *     bildirim gösterilir ve bir sonraki vaktin alarmı kurulur. Böylece "N gün
 *     ileriye planla" tavanı ve saat kayması ortadan kalkar; zincir süresiz gider.
 *   • Kendini iyileştirme: zincir iki bağımsız yoldan yeniden kurulur —
 *       - [PrayerAlertReceiver] (alarmın kendisi),
 *       - [PrayerWidgetRefresher.refresh] (her vakit geçişi, gece yarısı, boot,
 *         saat/dilim değişimi ve AlarmManager'dan bağımsız [PrayerSyncWorker]).
 *     Alarm düşse bile diğer yol zinciri geri kurar.
 *   • Kaçan uyarı telafisi: cihaz kapalıyken/Doze'da alarm geç düşerse, vakit
 *     hâlâ anlamlıysa ([LATE_GRACE_MS] penceresi) bildirim yine gösterilir;
 *     çok geç kalındıysa sessizce atlanır. [KEY_LAST_FIRED] aynı uyarının iki
 *     kez gösterilmesini engeller.
 */
object PrayerAlertScheduler {
  const val ACTION_ALERT = "com.smlztrkk.IslamicGuide.widget.PRAYER_ALERT"
  private const val REQUEST_CODE = 7021

  // ── Kullanıcı ayarları (JS → PrayerWidgetModule.setPrayerAlertConfig) ──
  private const val KEY_ENABLED = "alertEnabled"
  private const val KEY_MINUTES_BEFORE = "alertMinutesBefore"

  // ── Kurulu alarmın durumu (süreç ölse de prefs'te kalır) ──
  private const val KEY_ARMED_KEY = "alertArmedKey"
  private const val KEY_ARMED_PRAYER = "alertArmedPrayerKey"
  private const val KEY_ARMED_TIME = "alertArmedPrayerTime"
  private const val KEY_ARMED_AT = "alertArmedAtMillis"
  private const val KEY_ARMED_PRAYER_AT = "alertArmedPrayerAtMillis"
  private const val KEY_LAST_FIRED = "alertLastFiredKey"

  /** Ayar ekranındaki varsayılanla aynı (SettingsContext: notifAlertMinutesBefore). */
  private const val DEFAULT_MINUTES_BEFORE = 10

  /**
   * Vakit girdikten sonra uyarıyı hâlâ göstermeye değer saydığımız pencere.
   * Alarm Doze'da gecikse veya cihaz kapalıyken kaçsa bile, vaktin üzerinden bu
   * kadardan fazla geçmediyse bildirim yine gönderilir; geçtiyse atlanır (bir
   * gün sonra "geçmiş vakit" bildirimi düşmesin).
   */
  private const val LATE_GRACE_MS = 10 * 60 * 1000L

  /** Alarm birkaç yüz ms erken düşebilir; bu toleransla "vakti geldi" sayılır. */
  private const val FIRE_TOLERANCE_MS = 1_500L

  /** Sıradaki aday aranırken kaç gün ileriye bakılır (takvimde boşluk olsa da ilerler). */
  private const val SEARCH_DAYS = 8

  /** Uyarı gönderilen vakitler — Güneş (Sunrise) namaz vakti olmadığı için dışarıda. */
  private val ALERT_ORDER = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")

  data class Alert(
    /** "2026-08-01|Fajr" — aynı uyarının tekrar gönderilmesini engelleyen kimlik. */
    val key: String,
    val prayerKey: String,
    /** Vaktin "HH:mm" gösterimi (bildirim metninde kullanılır). */
    val prayerTime: String,
    /** Bildirimin gösterileceği an (vakit − "kaç dk önce"). */
    val alertAtMillis: Long,
    /** Vaktin kendisi. */
    val prayerAtMillis: Long,
  )

  // ── Ayarlar ────────────────────────────────────────────────────────────────
  /**
   * JS'ten gelen aç/kapat + "kaç dakika önce" ayarını yazar ve zinciri tazeler.
   * Ayar gerçekten değiştiyse kurulu alarmın durumu sıfırlanır: eski uyarı anı
   * artık geçersizdir, telafi mantığının onu göndermeye çalışmaması gerekir.
   */
  fun setConfig(context: Context, enabled: Boolean, minutesBefore: Int) {
    val appContext = context.applicationContext
    val prefs = widgetPrefs(appContext)
    val minutes = minutesBefore.coerceIn(0, 180)
    val changed = !prefs.contains(KEY_ENABLED) ||
      prefs.getBoolean(KEY_ENABLED, true) != enabled ||
      prefs.getInt(KEY_MINUTES_BEFORE, DEFAULT_MINUTES_BEFORE) != minutes

    prefs.edit()
      .putBoolean(KEY_ENABLED, enabled)
      .putInt(KEY_MINUTES_BEFORE, minutes)
      .apply()

    if (changed) clearArmed(prefs)
    ensureScheduled(appContext)
  }

  fun isEnabled(prefs: SharedPreferences): Boolean = prefs.getBoolean(KEY_ENABLED, true)

  fun minutesBefore(prefs: SharedPreferences): Int =
    prefs.getInt(KEY_MINUTES_BEFORE, DEFAULT_MINUTES_BEFORE).coerceIn(0, 180)

  /** Kurulu (bekleyen) uyarı — ayar ekranındaki durum satırı için. */
  fun armedAlert(prefs: SharedPreferences): Alert? {
    val key = prefs.getString(KEY_ARMED_KEY, null)?.takeIf { it.isNotEmpty() } ?: return null
    val prayerKey = prefs.getString(KEY_ARMED_PRAYER, null) ?: return null
    val prayerTime = prefs.getString(KEY_ARMED_TIME, null) ?: return null
    val alertAt = prefs.getLong(KEY_ARMED_AT, 0L)
    val prayerAt = prefs.getLong(KEY_ARMED_PRAYER_AT, 0L)
    if (alertAt <= 0L || prayerAt <= 0L) return null
    return Alert(key, prayerKey, prayerTime, alertAt, prayerAt)
  }

  // ── Zincir ─────────────────────────────────────────────────────────────────
  /**
   * Tüm giriş noktalarının çağırdığı tek fonksiyon (alarm tetiklendiğinde de bu
   * çalışır — "tetikle" ile "onar" aynı koddur, bu yüzden zincir hangi yoldan
   * gelirse gelsin aynı sonucu verir):
   *   1. Kapalıysa alarmı iptal et.
   *   2. Kurulu uyarının vakti geldiyse/geçtiyse (ve hâlâ anlamlıysa) göster.
   *   3. Sıradaki uyarıyı hesapla ve exact alarmı (yeniden) kur.
   *
   * Farklı thread'lerden (alarm receiver'ı, senkronizasyon, JS) aynı anda
   * çağrılabildiği için kilitlidir: "vakti geldi mi / gösterildi mi" kontrolü
   * yarışa girip aynı uyarıyı iki kez çaldırmaz.
   */
  @Synchronized
  fun ensureScheduled(context: Context) {
    val appContext = context.applicationContext
    val prefs = widgetPrefs(appContext)

    if (!isEnabled(prefs)) {
      cancel(appContext)
      clearArmed(prefs)
      return
    }

    val now = System.currentTimeMillis()
    // İşi biten uyarının anı, sıradaki aday aramasının alt sınırı olur: alarm
    // birkaç yüz ms erken düştüğünde aynı uyarı tekrar kurulmasın.
    val consumedAt = deliverArmedIfDue(appContext, prefs, now)

    val next = nextAlertAfter(prefs, maxOf(now, consumedAt))
    if (next == null) {
      // Vakit verisi yok (ilk kurulum vb.). Alarmı boşuna tutma; vakitler
      // gelince refresh zinciri burayı yeniden çağırır.
      cancel(appContext)
      clearArmed(prefs)
      return
    }
    arm(appContext, prefs, next)
  }

  /**
   * Kurulu uyarının zamanı geldiyse bildirimi gösterir.
   *
   * Alarm tam zamanında düştüğünde de, Doze/kapalı cihaz yüzünden geç
   * kalındığında da aynı yol çalışır. Gösterimden ÖNCE [KEY_LAST_FIRED]
   * işaretlenir: bildirim atılamasa bile aynı uyarı ikinci kez denenmez.
   *
   * @return İşi biten uyarının anı (sıradaki aramanın alt sınırı), yoksa 0.
   */
  private fun deliverArmedIfDue(context: Context, prefs: SharedPreferences, now: Long): Long {
    val armed = armedAlert(prefs) ?: return 0L
    if (armed.key == prefs.getString(KEY_LAST_FIRED, null)) return armed.alertAtMillis
    if (now + FIRE_TOLERANCE_MS < armed.alertAtMillis) return 0L // henüz zamanı gelmedi

    prefs.edit().putString(KEY_LAST_FIRED, armed.key).apply()

    // Vaktin üzerinden çok geçtiyse (cihaz uzun süre kapalı kaldı) sessizce atla.
    if (now <= armed.prayerAtMillis + LATE_GRACE_MS) {
      PrayerAlertNotificationManager.show(
        context = context,
        prayerKey = armed.prayerKey,
        prayerTime = armed.prayerTime,
        prayerAtMillis = armed.prayerAtMillis,
        msUntilPrayer = armed.prayerAtMillis - now,
      )
    }
    return armed.alertAtMillis
  }

  /**
   * [from] anından SONRAKİ ilk uyarıyı önbellekteki takvimden bulur.
   *
   * Günler artan sırada, gün içindeki vakitler de artan sırada tarandığı ve
   * "kaç dk önce" sabit bir kaydırma olduğu için ilk bulunan aday aynı zamanda
   * en erken adaydır → bulur bulmaz döneriz (takvim JSON'u tek kez ayrıştırılır).
   */
  private fun nextAlertAfter(prefs: SharedPreferences, from: Long): Alert? {
    val offsetMs = minutesBefore(prefs) * 60_000L
    val schedule = PrayerScheduleStore.openSchedule(prefs)
    val fallback = PrayerScheduleStore.activeTimes(prefs)
    val dayFormat = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    for (dayOffset in 0 until SEARCH_DAYS) {
      val dayStart = startOfDay(dayOffset)
      val dateKey = dayFormat.format(dayStart.time)
      // Takvimde o gün yoksa (çevrimdışı / takvim hiç indirilmemiş) aktif günün
      // vakitlerine düş: birkaç dakika sapabilir ama zincir kopmaz.
      val times = PrayerScheduleStore.timesFor(schedule, dateKey) ?: fallback ?: continue

      for (prayerKey in ALERT_ORDER) {
        val time = times[prayerKey] ?: continue
        val prayerAt = instantOf(dayStart, time) ?: continue
        val alertAt = prayerAt - offsetMs
        if (alertAt <= from) continue
        return Alert(
          key = "$dateKey|$prayerKey",
          prayerKey = prayerKey,
          prayerTime = time,
          alertAtMillis = alertAt,
          prayerAtMillis = prayerAt,
        )
      }
    }
    return null
  }

  private fun arm(context: Context, prefs: SharedPreferences, alert: Alert) {
    // Kurulu uyarı değişmediyse diske yazma; alarmı yine de yeniden kur (ucuz,
    // idempotent ve bir şekilde silinmişse geri getirir).
    if (armedAlert(prefs) != alert) {
      prefs.edit()
        .putString(KEY_ARMED_KEY, alert.key)
        .putString(KEY_ARMED_PRAYER, alert.prayerKey)
        .putString(KEY_ARMED_TIME, alert.prayerTime)
        .putLong(KEY_ARMED_AT, alert.alertAtMillis)
        .putLong(KEY_ARMED_PRAYER_AT, alert.prayerAtMillis)
        .apply()
    }
    ExactAlarms.setWakeup(context, alert.alertAtMillis, pendingIntent(context))
  }

  fun cancel(context: Context) {
    runCatching { ExactAlarms.cancel(context, pendingIntent(context.applicationContext)) }
  }

  private fun clearArmed(prefs: SharedPreferences) {
    prefs.edit()
      .remove(KEY_ARMED_KEY)
      .remove(KEY_ARMED_PRAYER)
      .remove(KEY_ARMED_TIME)
      .remove(KEY_ARMED_AT)
      .remove(KEY_ARMED_PRAYER_AT)
      .apply()
  }

  // ── Yardımcılar ────────────────────────────────────────────────────────────
  private fun widgetPrefs(context: Context): SharedPreferences =
    context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)

  private fun startOfDay(dayOffset: Int): Calendar = Calendar.getInstance().apply {
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 0)
    set(Calendar.MILLISECOND, 0)
    add(Calendar.DAY_OF_YEAR, dayOffset)
  }

  /** "HH:mm" değerini verilen günün o saatine ait millis'e çevirir (yaz saati dahil). */
  private fun instantOf(dayStart: Calendar, time: String): Long? {
    val match = Regex("(\\d{1,2}):(\\d{2})").find(time) ?: return null
    val hour = match.groupValues[1].toIntOrNull() ?: return null
    val minute = match.groupValues[2].toIntOrNull() ?: return null
    if (hour !in 0..23 || minute !in 0..59) return null
    return (dayStart.clone() as Calendar).apply {
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
  }

  private fun pendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, PrayerAlertReceiver::class.java).apply {
      action = ACTION_ALERT
    }
    return PendingIntent.getBroadcast(
      context,
      REQUEST_CODE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
