package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import android.content.SharedPreferences
import java.util.Locale

/**
 * Namaz durumu (widget + kalıcı bildirim) SharedPreferences anahtarlarının tek
 * kaynağı. JS yalnızca ham vakitleri ve ayarları yazar; türetilmiş alanlar
 * [PrayerWidgetRefresher] tarafından hesaplanır.
 */
internal object PrayerPrefs {
  const val PERSISTENT_ENABLED = "persistentEnabled"
  const val SHOW_CHRONOMETER = "notifShowChronometer"
  const val SHOW_PROGRESS = "notifShowProgress"
  const val SHOW_SCHEDULE = "notifShowSchedule"
  const val SHOW_LOCATION_DATE = "notifShowLocationDate"
  const val ACCENT_MODE = "notifAccentMode"
  const val LOCATION_NAME = "locationName"
  const val DATE_HIJRI = "dateHijri"

  /** Bir sonraki senkronizasyon alarmının kurulduğu an (ayar ekranındaki durum satırı için). */
  const val NEXT_SYNC_AT = "nextSyncAtMillis"

  val PRAYER_KEYS = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  fun of(context: Context): SharedPreferences =
    context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)

  /** "fajr".."isha" anahtarlarındaki ham "HH:mm" değerleri. */
  fun rawTimes(prefs: SharedPreferences): Map<String, String?> =
    PRAYER_KEYS.associateWith { prefs.getString(rawKey(it), null) }

  fun rawKey(prayerKey: String): String = prayerKey.lowercase(Locale.ROOT)

  fun isPersistentEnabled(prefs: SharedPreferences): Boolean =
    prefs.getBoolean(PERSISTENT_ENABLED, false)
}
