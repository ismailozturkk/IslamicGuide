package com.smlztrkk.IslamicGuide.widget

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap

class PrayerWidgetModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "PrayerWidgetModule"

  @ReactMethod
  fun updatePrayerWidget(data: ReadableMap) {
    // JS yalnızca HAM vakitleri + konum/tarih yazar. Şimdiki/sıradaki/kalan
    // süre ve nextAtMillis artık native (PrayerWidgetRefresher) tarafından
    // hesaplanır ki vakit geçişinde devretme arka planda da çalışsın.
    val prefs = reactContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
    prefs.edit()
      .putString("locationName", data.getStringOrDefault("locationName", "Konum"))
      .putString("fajr", data.getStringOrDefault("fajr", "--:--"))
      .putString("sunrise", data.getStringOrDefault("sunrise", "--:--"))
      .putString("dhuhr", data.getStringOrDefault("dhuhr", "--:--"))
      .putString("asr", data.getStringOrDefault("asr", "--:--"))
      .putString("maghrib", data.getStringOrDefault("maghrib", "--:--"))
      .putString("isha", data.getStringOrDefault("isha", "--:--"))
      .putString("dateReadable", data.getStringOrDefault("dateReadable", ""))
      .putString("dateHijri", data.getStringOrDefault("dateHijri", ""))
      .putLong("updatedAt", System.currentTimeMillis())
      .apply()

    // Native hesapla → türetilmiş alanları yaz → widget'ları çiz →
    // (açıksa) bildirimi göster → bir sonraki geçişe alarm kur.
    PrayerWidgetRefresher.refresh(reactContext)
  }

  /**
   * Kalıcı namaz bildirimini aç/kapatır. Açıkken içerik, vakitlerle birlikte
   * updatePrayerWidget üzerinden tazelenir ve AlarmManager geçişlerde devreder.
   */
  @ReactMethod
  fun setPersistentNotificationEnabled(enabled: Boolean, promise: com.facebook.react.bridge.Promise) {
    try {
      val prefs = reactContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      prefs.edit().putBoolean("persistentEnabled", enabled).apply()
      if (enabled) {
        PrayerWidgetRefresher.refresh(reactContext)
      } else {
        PrayerPersistentService.stop(reactContext)
        PrayerNotificationManager.cancel(reactContext)
        // Alarmı widget'lar için açık tutuyoruz; bildirim kapalı olsa da
        // widget devretmesi sürmeli. Bir sonraki refresh alarmı yeniden kurar.
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("PERSISTENT_NOTIFICATION_ERROR", e)
    }
  }

  /**
   * Kalıcı bildirim görünüm seçeneklerini prefs'e yazar ve bildirimi tazeler
   * (açıksa anında uygulanır).
   */
  @ReactMethod
  fun setNotificationOptions(data: ReadableMap, promise: com.facebook.react.bridge.Promise) {
    try {
      val prefs = reactContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      prefs.edit()
        .putBoolean("notifShowChronometer", data.getBooleanOrDefault("notifShowChronometer", true))
        .putBoolean("notifShowProgress", data.getBooleanOrDefault("notifShowProgress", true))
        .putBoolean("notifShowSchedule", data.getBooleanOrDefault("notifShowSchedule", true))
        .putBoolean("notifShowLocationDate", data.getBooleanOrDefault("notifShowLocationDate", true))
        .putString("notifAccentMode", data.getStringOrDefault("notifAccentMode", "dynamic"))
        .apply()
      PrayerWidgetRefresher.refresh(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("NOTIFICATION_OPTIONS_ERROR", e)
    }
  }

  /**
   * Sistem koyu mod durumunu JS'ten (React Native Appearance) alır. Native config
   * algılaması bazı cihazlarda gece modunu güvenilir vermediğinden, kesin kaynak
   * budur. Bildirim rengi açık/koyu uyarlaması bu bayrağı kullanır.
   */
  @ReactMethod
  fun setNotificationDarkMode(isDark: Boolean, promise: com.facebook.react.bridge.Promise) {
    try {
      val prefs = reactContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
      prefs.edit()
        .putBoolean("notifSystemDark", isDark)
        .putLong("notifSystemDarkUpdatedAt", System.currentTimeMillis())
        .apply()
      PrayerWidgetRefresher.refresh(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("DARK_MODE_ERROR", e)
    }
  }

  /** Mevcut prefs verisiyle bildirimi + widget'ları zorla tazeler. */
  @ReactMethod
  fun refreshPersistentNotification(promise: com.facebook.react.bridge.Promise) {
    try {
      PrayerWidgetRefresher.refresh(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("REFRESH_ERROR", e)
    }
  }

  @ReactMethod
  fun updateWidgetTheme(data: ReadableMap) {
    val prefs = reactContext.getSharedPreferences(WidgetTheme.PREFS, 0)
    val editor = prefs.edit()
    val keys = listOf(
      "bg", "surface", "surface2", "border",
      "textPrimary", "textSecondary", "textMuted",
      "accent", "emerald", "gold"
    )
    for (key in keys) {
      val value = data.getStringOrDefault(key, "")
      if (value.isNotEmpty()) editor.putString(key, value)
    }
    editor.apply()

    // Tüm widget'ları yeni temayla yeniden çiz.
    PrayerWidgetProvider.updateAllWidgets(reactContext)
    PrayerCompactWidgetProvider.updateAllWidgets(reactContext)
    PrayerWideWidgetProvider.updateAllWidgets(reactContext)
    PrayerModernWidgetProvider.updateAllWidgets(reactContext)
    PrayerTimelineWidgetProvider.updateAllWidgets(reactContext)
    PrayerTrackingWidgetProvider.updateAllWidgets(reactContext)
    HadithWidgetProvider.updateAllWidgets(reactContext)
  }

  @ReactMethod
  fun syncPrayerTrackingWindow(data: ReadableMap) {
    val prefs = reactContext.getSharedPreferences(PrayerTrackingWidgetProvider.PREFS_NAME, 0)
    val editor = prefs.edit()
    
    // Geçmiş verileri temizleyip yenilerini ekleyebiliriz veya sadece üzerine yazabiliriz.
    // Şimdilik gelen verileri doğrudan prefs'e basıyoruz.
    val map = data.toHashMap()
    for ((key, value) in map) {
      if (key.startsWith("track_") && value is Boolean) {
        editor.putBoolean(key, value)
      }
    }
    editor.apply()
      
    PrayerTrackingWidgetProvider.updateAllWidgets(reactContext)
  }

  @ReactMethod
  fun getPendingTrackingUpdates(promise: com.facebook.react.bridge.Promise) {
    val prefs = reactContext.getSharedPreferences(PrayerTrackingWidgetProvider.PREFS_NAME, 0)
    val map = com.facebook.react.bridge.Arguments.createMap()
    val editor = prefs.edit()
    var hasPending = false
    
    prefs.all.forEach { (key, value) ->
      if (key.startsWith("pending_") && value == true) {
        map.putBoolean(key, true)
        editor.remove(key) // Okuduktan sonra temizle
        hasPending = true
      }
    }
    
    if (hasPending) {
      editor.apply()
    }
    
    promise.resolve(map)
  }
}

private fun ReadableMap.getBooleanOrDefault(key: String, fallback: Boolean): Boolean {
  if (!hasKey(key) || isNull(key)) return fallback
  return getBoolean(key)
}

private fun ReadableMap.getStringOrDefault(key: String, fallback: String): String {
  if (!hasKey(key) || isNull(key)) return fallback
  return getString(key) ?: fallback
}

private fun ReadableMap.getLongOrDefault(key: String, fallback: Long): Long {
  if (!hasKey(key) || isNull(key)) return fallback
  return getDouble(key).toLong()
}
