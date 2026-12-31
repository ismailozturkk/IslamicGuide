package com.smlztrkk.IslamicGuide.widget

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.graphics.Color
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.smlztrkk.IslamicGuide.R

/**
 * Ezan (namaz vakti) uyarı bildirimini basar. [PrayerAlertScheduler] tarafından,
 * kurulan exact alarm tetiklendiğinde çağrılır.
 *
 * Kanal kimliği bilerek NotifeeService'teki [CHANNEL_ID] ile aynıdır: kullanıcı
 * sistem ayarlarından bu kanalın sesini/önemini değiştirdiyse ayarları korunur ve
 * bildirim ayarlarında ikinci bir "Namaz Vakti Uyarısı" satırı oluşmaz.
 */
object PrayerAlertNotificationManager {
  const val CHANNEL_ID = "prayer_alert"
  private const val CHANNEL_NAME = "Namaz Vakti Uyarısı"
  private const val CHANNEL_GROUP_ID = "prayer_group"
  private const val CHANNEL_GROUP_NAME = "Namaz"

  /** Kalıcı bildirimin NOTIF_ID'si (7001) ile çakışmayacak taban. */
  private const val BASE_NOTIF_ID = 7100

  private val ORDER = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  /**
   * @param prayerAtMillis Vaktin kendisi; etiket o güne göre seçilir (cuma
   *   günü öğle → "Cuma").
   * @param msUntilPrayer Bildirimin gösterildiği andan vakte kalan süre. Metin
   *   bu GERÇEK kalan süreden türetilir; alarm geç düştüyse "10 dakika kaldı"
   *   yerine kalan asıl süre (ya da "vakti girdi") yazılır.
   */
  fun show(
    context: Context,
    prayerKey: String,
    prayerTime: String,
    prayerAtMillis: Long,
    msUntilPrayer: Long,
  ) {
    ensureChannel(context)

    val label = PrayerTimeCalculator.labelFor(prayerKey, prayerAtMillis)
    // Yukarı yuvarlama: alarm hedeften birkaç yüz ms sonra düştüğünde
    // "10 dakika kaldı" yerine "9 dakika" yazmasın.
    val minutesLeft = if (msUntilPrayer <= 0L) 0 else ((msUntilPrayer + 59_999L) / 60_000L).toInt()

    val title: String
    val body: String
    if (minutesLeft <= 0) {
      title = "🕌 $label vakti girdi"
      body = "$label namazı başladı"
    } else {
      title = "🕌 $label $minutesLeft dakika kaldı"
      body = "$label namazı $prayerTime'de başlayacak"
    }

    val notifId = BASE_NOTIF_ID + ORDER.indexOf(prayerKey).coerceAtLeast(0)
    val accent = runCatching { Color.parseColor(PrayerTimeCalculator.colorOf(prayerKey)) }
      .getOrDefault(Color.parseColor("#10b981"))

    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.notification_icon)
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setColor(accent)
      .setAutoCancel(true)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      // Android 8 öncesinde önem/ses kanaldan değil bildirimden gelir.
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setContentIntent(PrayerIntents.openApp(context, notifId))
      .build()

    try {
      NotificationManagerCompat.from(context).notify(notifId, notification)
    } catch (_: SecurityException) {
      // POST_NOTIFICATIONS izni yoksa sessizce geç; zincir kurulu kalır.
    }
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    // Kanal varsa dokunma: kullanıcının (veya Notifee'nin) ayarları geçerli kalsın.
    if (mgr.getNotificationChannel(CHANNEL_ID) != null) return

    runCatching {
      mgr.createNotificationChannelGroup(
        android.app.NotificationChannelGroup(CHANNEL_GROUP_ID, CHANNEL_GROUP_NAME)
      )
    }

    val channel = NotificationChannel(
      CHANNEL_ID,
      CHANNEL_NAME,
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      group = CHANNEL_GROUP_ID
      setShowBadge(true)
      enableVibration(true)
      setSound(
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
        AudioAttributes.Builder()
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
          .build(),
      )
    }
    mgr.createNotificationChannel(channel)
  }
}
