package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap

/**
 * JS ↔ native köprüsü. JS yalnızca HAM veriyi (vakitler, konum, ayarlar) yazar;
 * şimdiki/sıradaki vakit, bildirim içeriği ve tüm zamanlama native tarafta
 * [PrayerWidgetRefresher] tarafından yürütülür. Böylece uygulama kapalıyken de
 * durum doğru kalır ve JS ile native hiçbir zaman çelişen veri üretmez.
 */
class PrayerWidgetModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "PrayerWidgetModule"

  @ReactMethod
  fun updatePrayerWidget(data: ReadableMap) {
    val prefs = PrayerPrefs.of(reactContext)
    prefs.edit()
      .putString(PrayerPrefs.LOCATION_NAME, data.getStringOrDefault("locationName", "Konum"))
      .putString("fajr", data.getStringOrDefault("fajr", "--:--"))
      .putString("sunrise", data.getStringOrDefault("sunrise", "--:--"))
      .putString("dhuhr", data.getStringOrDefault("dhuhr", "--:--"))
      .putString("asr", data.getStringOrDefault("asr", "--:--"))
      .putString("maghrib", data.getStringOrDefault("maghrib", "--:--"))
      .putString("isha", data.getStringOrDefault("isha", "--:--"))
      .putString("dateReadable", data.getStringOrDefault("dateReadable", ""))
      .putString(PrayerPrefs.DATE_HIJRI, data.getStringOrDefault("dateHijri", ""))
      .putLong("updatedAt", System.currentTimeMillis())
      .apply()

    if (
      data.hasKey("latitude") && !data.isNull("latitude") &&
      data.hasKey("longitude") && !data.isNull("longitude")
    ) {
      PrayerScheduleStore.saveConfiguration(
        prefs = prefs,
        latitude = data.getDouble("latitude"),
        longitude = data.getDouble("longitude"),
        method = data.getIntOrDefault("calculationMethod", 13),
        scheduleJson = if (data.hasKey("scheduleJson") && !data.isNull("scheduleJson")) {
          data.getString("scheduleJson")
        } else {
          null
        },
      )
      // Takvim yalnızca eksikse ya da kapsamı azaldıysa indirilir; JS taze takvim
      // gönderdiyse ağa hiç çıkılmaz.
      if (PrayerScheduleStore.daysCovered(prefs) < PrayerScheduleWorker.MIN_COVERAGE_DAYS) {
        PrayerScheduleWorker.refreshNow(reactContext)
      }
    }

    PrayerWidgetRefresher.refresh(reactContext)
  }

  /** Kalıcı namaz bildirimini aç/kapatır; kapatınca bildirim hemen kaldırılır. */
  @ReactMethod
  fun setPersistentNotificationEnabled(enabled: Boolean, promise: Promise) {
    try {
      PrayerPrefs.of(reactContext).edit().putBoolean(PrayerPrefs.PERSISTENT_ENABLED, enabled).apply()
      PrayerWidgetRefresher.refresh(reactContext, forceNotification = enabled)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("PERSISTENT_NOTIFICATION_ERROR", e)
    }
  }

  /**
   * Ezan (namaz vakti) uyarı bildirimlerinin ayarını native'e yazar.
   *
   * Zamanlama JS'te değil [PrayerAlertScheduler]'dadır: önbellekteki takvimden
   * beslenen, kendini yenileyen tek bir exact alarm zinciri. JS'in görevi yalnızca
   * aç/kapat + "kaç dakika önce" bilgisini iletmek.
   */
  @ReactMethod
  fun setPrayerAlertConfig(data: ReadableMap, promise: Promise) {
    try {
      PrayerAlertScheduler.setConfig(
        context = reactContext,
        enabled = data.getBooleanOrDefault("enabled", true),
        minutesBefore = data.getIntOrDefault("minutesBefore", 10),
      )
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("PRAYER_ALERT_CONFIG_ERROR", e)
    }
  }

  /** Bekleyen (kurulu) ezan uyarısı — ayar ekranındaki durum satırı için. */
  @ReactMethod
  fun getNextPrayerAlert(promise: Promise) {
    try {
      val prefs = PrayerPrefs.of(reactContext)
      val map = Arguments.createMap()
      map.putBoolean("enabled", PrayerAlertScheduler.isEnabled(prefs))
      map.putInt("minutesBefore", PrayerAlertScheduler.minutesBefore(prefs))

      val armed = PrayerAlertScheduler.armedAlert(prefs)
      if (armed == null) {
        map.putNull("prayerKey")
        map.putNull("prayerLabel")
        map.putNull("prayerTime")
        map.putNull("alertAtMillis")
      } else {
        map.putString("prayerKey", armed.prayerKey)
        map.putString("prayerLabel", PrayerTimeCalculator.labelFor(armed.prayerKey, armed.prayerAtMillis))
        map.putString("prayerTime", armed.prayerTime)
        map.putDouble("alertAtMillis", armed.alertAtMillis.toDouble())
      }
      promise.resolve(map)
    } catch (e: Exception) {
      promise.reject("PRAYER_ALERT_STATUS_ERROR", e)
    }
  }

  /**
   * Kalıcı bildirimin GERÇEK durumu — ayar ekranı "neden görünmüyor?" sorusunu
   * tahmin etmek yerine buradan cevaplar (izin, kanal, tam alarm, görünürlük).
   */
  @ReactMethod
  fun getPersistentNotificationStatus(promise: Promise) {
    try {
      val prefs = PrayerPrefs.of(reactContext)
      val nextSyncAt = prefs.getLong(PrayerPrefs.NEXT_SYNC_AT, 0L)
      val map = Arguments.createMap()
      map.putBoolean("enabled", PrayerPrefs.isPersistentEnabled(prefs))
      map.putBoolean("showing", PrayerNotificationManager.isShowing(reactContext))
      map.putBoolean(
        "notificationsAllowed",
        NotificationManagerCompat.from(reactContext).areNotificationsEnabled(),
      )
      map.putBoolean("channelEnabled", PrayerNotificationManager.isChannelEnabled(reactContext))
      map.putBoolean("exactAlarmsAllowed", ExactAlarms.canScheduleExact(reactContext))
      map.putBoolean(
        "hasPrayerTimes",
        PrayerTimeCalculator.compute(PrayerPrefs.rawTimes(prefs)) != null,
      )
      if (nextSyncAt > System.currentTimeMillis()) {
        map.putDouble("nextUpdateAtMillis", nextSyncAt.toDouble())
      } else {
        map.putNull("nextUpdateAtMillis")
      }
      promise.resolve(map)
    } catch (e: Exception) {
      promise.reject("PERSISTENT_STATUS_ERROR", e)
    }
  }

  /**
   * Bildirim ayarlarını açar: uygulama bildirimleri kapalıysa uygulama ekranına,
   * yalnızca "Namaz Vakti Durumu" kanalı kapalıysa doğrudan o kanala gider.
   */
  @ReactMethod
  fun openNotificationSettings(promise: Promise) {
    try {
      val pkg = reactContext.packageName
      val appNotificationsOn = NotificationManagerCompat.from(reactContext).areNotificationsEnabled()
      val intent = when {
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
          appNotificationsOn &&
          !PrayerNotificationManager.isChannelEnabled(reactContext) ->
          Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
            .putExtra(Settings.EXTRA_CHANNEL_ID, PrayerNotificationManager.CHANNEL_ID)
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ->
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
        else ->
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg"))
      }
      startSettingsActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("OPEN_NOTIFICATION_SETTINGS_ERROR", e)
    }
  }

  /** Android 12+: "Alarmlar ve hatırlatıcılar" (tam alarm) izin ekranını açar. */
  @ReactMethod
  fun openExactAlarmSettings(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        promise.resolve(false)
        return
      }
      startSettingsActivity(
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${reactContext.packageName}")),
      )
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("OPEN_EXACT_ALARM_SETTINGS_ERROR", e)
    }
  }

  /**
   * Uygulama pil optimizasyonundan muaf mı?
   *
   * Muaf DEĞİLSE, üretici pil yönetimi (özellikle Xiaomi/Oppo/Huawei/Samsung)
   * uygulamayı kısıtlı kovaya atıp exact alarm zincirlerini ve WorkManager
   * işlerini durdurabilir. Android 6 öncesinde böyle bir kısıt yok → daima true.
   */
  @ReactMethod
  fun isIgnoringBatteryOptimizations(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
        promise.resolve(true)
        return
      }
      val pm = reactContext.getSystemService(Context.POWER_SERVICE) as? PowerManager
      promise.resolve(pm?.isIgnoringBatteryOptimizations(reactContext.packageName) ?: true)
    } catch (e: Exception) {
      promise.reject("BATTERY_OPTIMIZATION_STATUS_ERROR", e)
    }
  }

  /**
   * Pil optimizasyonu muafiyeti ister. Önce sistemin tek dokunuşluk onay
   * diyaloğu denenir ("dialog"); cihaz bunu desteklemiyorsa muafiyet listesi
   * ekranına düşülür ("settings"). Kararı yalnızca kullanıcı verir.
   */
  @ReactMethod
  fun requestIgnoreBatteryOptimizations(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
        promise.resolve("unsupported")
        return
      }
      val direct = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
        .setData(Uri.parse("package:${reactContext.packageName}"))
      try {
        startSettingsActivity(direct)
        promise.resolve("dialog")
        return
      } catch (_: Exception) {
        // Bazı ROM'lar bu intent'i kaldırmış oluyor; listeye düş.
      }
      startSettingsActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
      promise.resolve("settings")
    } catch (e: Exception) {
      promise.reject("BATTERY_OPTIMIZATION_REQUEST_ERROR", e)
    }
  }

  /** Kalıcı bildirim görünüm seçeneklerini yazar ve bildirimi anında tazeler. */
  @ReactMethod
  fun setNotificationOptions(data: ReadableMap, promise: Promise) {
    try {
      PrayerPrefs.of(reactContext).edit()
        .putBoolean(PrayerPrefs.SHOW_CHRONOMETER, data.getBooleanOrDefault("notifShowChronometer", true))
        .putBoolean(PrayerPrefs.SHOW_PROGRESS, data.getBooleanOrDefault("notifShowProgress", true))
        .putBoolean(PrayerPrefs.SHOW_SCHEDULE, data.getBooleanOrDefault("notifShowSchedule", true))
        .putBoolean(PrayerPrefs.SHOW_LOCATION_DATE, data.getBooleanOrDefault("notifShowLocationDate", true))
        .putString(PrayerPrefs.ACCENT_MODE, data.getStringOrDefault("notifAccentMode", "dynamic"))
        .apply()
      PrayerWidgetRefresher.refresh(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("NOTIFICATION_OPTIONS_ERROR", e)
    }
  }

  /** Kalıcı bildirimi içerik aynı olsa bile yeniden basar + widget'ları tazeler. */
  @ReactMethod
  fun refreshPersistentNotification(promise: Promise) {
    try {
      PrayerWidgetRefresher.refresh(reactContext, forceNotification = true)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("REFRESH_ERROR", e)
    }
  }

  @ReactMethod
  fun updateWidgetTheme(data: ReadableMap) {
    val editor = reactContext.getSharedPreferences(WidgetTheme.PREFS, 0).edit()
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

    // Namaz + takip widget'ları ve kalıcı bildirim (vurgu/altın rengi temadan gelir).
    PrayerWidgetRefresher.refresh(reactContext)
    runCatching { HadithWidgetProvider.updateAllWidgets(reactContext) }
  }

  @ReactMethod
  fun syncPrayerTrackingWindow(data: ReadableMap) {
    val prefs = reactContext.getSharedPreferences(PrayerTrackingWidgetProvider.PREFS_NAME, 0)
    val editor = prefs.edit()
    for ((key, value) in data.toHashMap()) {
      if (key.startsWith("track_") && value is Boolean) {
        // Widget'tan yapılıp uygulamaya henüz işlenmemiş işaretlemeyi ezme.
        if (prefs.getBoolean(key.replaceFirst("track_", "pending_"), false)) continue
        editor.putBoolean(key, value)
      }
    }
    editor.apply()
    PrayerTrackingWidgetProvider.updateAllWidgets(reactContext)
  }

  /**
   * Widget'tan yapılan işaretlemeleri "pending_<gün>_<vakit>" → güncel durum
   * olarak döner. Değer bir "değiştir" komutu değil DURUMDUR: aynı vakte iki kez
   * dokunulsa bile uygulama ile widget aynı sonuca varır.
   */
  @ReactMethod
  fun getPendingTrackingUpdates(promise: Promise) {
    val prefs = reactContext.getSharedPreferences(PrayerTrackingWidgetProvider.PREFS_NAME, 0)
    val map = Arguments.createMap()
    val editor = prefs.edit()
    var hasPending = false

    prefs.all.forEach { (key, value) ->
      if (key.startsWith("pending_") && value == true) {
        map.putBoolean(key, prefs.getBoolean(key.replaceFirst("pending_", "track_"), false))
        editor.remove(key) // Okuduktan sonra temizle
        hasPending = true
      }
    }

    if (hasPending) {
      editor.apply()
    }

    promise.resolve(map)
  }

  /** Activity varsa onun üzerinden, yoksa (arka plan) yeni görevde açar. */
  private fun startSettingsActivity(intent: Intent) {
    val activity = reactContext.currentActivity
    if (activity != null) {
      activity.startActivity(intent)
    } else {
      reactContext.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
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

// JS sayıları köprüde daima Double geldiği için getInt() yerine getDouble kullanılır.
private fun ReadableMap.getIntOrDefault(key: String, fallback: Int): Int {
  if (!hasKey(key) || isNull(key)) return fallback
  return getDouble(key).toInt()
}
