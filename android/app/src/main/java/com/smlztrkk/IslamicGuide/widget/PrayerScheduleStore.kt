package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * Günlük namaz vakitlerini cihazda saklar. Takvim önceden indirildiği için
 * uygulama açılmasa ve o gün internet olmasa bile yerel tarih değiştiğinde
 * bildirim/widget doğru günün vakitlerine geçebilir.
 */
object PrayerScheduleStore {
  private const val KEY_SCHEDULE = "prayerScheduleJson"
  private const val KEY_LATITUDE = "scheduleLatitude"
  private const val KEY_LONGITUDE = "scheduleLongitude"
  private const val KEY_METHOD = "scheduleMethod"
  private const val KEY_LAST_FETCH = "scheduleLastFetchAt"
  private const val CONNECT_TIMEOUT_MS = 15_000
  private const val READ_TIMEOUT_MS = 20_000

  private val PRAYER_KEYS = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  fun saveConfiguration(
    prefs: SharedPreferences,
    latitude: Double,
    longitude: Double,
    method: Int,
    scheduleJson: String? = null,
  ) {
    val previousLatitude = prefs.getString(KEY_LATITUDE, null)?.toDoubleOrNull()
    val previousLongitude = prefs.getString(KEY_LONGITUDE, null)?.toDoubleOrNull()
    // Varsayılan olarak gelen `method` kullanılırsa, KEY_METHOD henüz yazılmamışken
    // (ör. eski bir kısmi yazım) gerçek bir yöntem değişikliği "değişmedi" sayılıp
    // eski takvim yanlışlıkla korunurdu. Gerçek bir yöntem id'si asla olamayacak bir
    // sentinel kullanılır ki "kayıtlı değer yok" her zaman "değişti" sayılsın.
    val previousMethod = prefs.getInt(KEY_METHOD, Int.MIN_VALUE)
    val configurationChanged =
      previousLatitude == null || previousLongitude == null ||
        kotlin.math.abs(previousLatitude - latitude) > 0.0001 ||
        kotlin.math.abs(previousLongitude - longitude) > 0.0001 ||
        previousMethod != method
    val validSchedule = !scheduleJson.isNullOrBlank() && isValidSchedule(scheduleJson)
    val editor = prefs.edit()
      .putString(KEY_LATITUDE, latitude.toString())
      .putString(KEY_LONGITUDE, longitude.toString())
      .putInt(KEY_METHOD, method)
    if (validSchedule) {
      editor.putString(KEY_SCHEDULE, scheduleJson)
    } else if (configurationChanged) {
      // Eski konum/yönteme ait takvimin yeni günlük veriyi ezmesini önle.
      editor.remove(KEY_SCHEDULE)
    }
    editor.apply()
  }

  fun hasConfiguration(prefs: SharedPreferences): Boolean =
    prefs.contains(KEY_LATITUDE) && prefs.contains(KEY_LONGITUDE)

  /**
   * Bugünün kayıtlı vakitlerini aktif widget/bildirim alanlarına uygular.
   * [schedule] verilirse takvim JSON'u yeniden ayrıştırılmaz.
   */
  fun applyToday(
    prefs: SharedPreferences,
    schedule: JSONObject? = openSchedule(prefs),
    now: Date = Date(),
  ): Boolean {
    val key = dateKey(now)
    val day = schedule?.optJSONObject(key) ?: return false

    val fajr = cleanTime(day.optString("Fajr")) ?: return false
    val sunrise = cleanTime(day.optString("Sunrise")) ?: return false
    val dhuhr = cleanTime(day.optString("Dhuhr")) ?: return false
    val asr = cleanTime(day.optString("Asr")) ?: return false
    val maghrib = cleanTime(day.optString("Maghrib")) ?: return false
    val isha = cleanTime(day.optString("Isha")) ?: return false

    prefs.edit()
      .putString("fajr", fajr)
      .putString("sunrise", sunrise)
      .putString("dhuhr", dhuhr)
      .putString("asr", asr)
      .putString("maghrib", maghrib)
      .putString("isha", isha)
      .putString("dateReadable", day.optString("readable"))
      .putString("dateHijri", day.optString("hijri"))
      .putString("activeScheduleDate", key)
      .apply()
    return true
  }

  /**
   * Kayıtlı takvimi TEK SEFERDE ayrıştırır. Çok günlü sorgularda (ör. ezan uyarı
   * zinciri sıradaki adayı ararken günleri tarar) aynı JSON'u tekrar tekrar parse
   * etmemek için ayrıştırılmış nesne çağırana verilir.
   */
  fun openSchedule(prefs: SharedPreferences): JSONObject? =
    prefs.getString(KEY_SCHEDULE, null)
      ?.let { runCatching { JSONObject(it) }.getOrNull() }

  /** "yyyy-MM-dd" anahtarına ait ham vakitler; o gün takvimde yoksa null. */
  fun timesFor(schedule: JSONObject?, dateKey: String): Map<String, String>? {
    val day = schedule?.optJSONObject(dateKey) ?: return null
    val out = HashMap<String, String>(PRAYER_KEYS.size)
    PRAYER_KEYS.forEach { prayer -> cleanTime(day.optString(prayer))?.let { out[prayer] = it } }
    return if (out.size == PRAYER_KEYS.size) out else null
  }

  /** Bugünden [dayOffset] gün sonrasının ham vakitleri; takvimde yoksa null. */
  fun timesForDay(schedule: JSONObject?, dayOffset: Int, now: Date = Date()): Map<String, String>? {
    if (schedule == null) return null
    val day = Calendar.getInstance().apply {
      time = now
      add(Calendar.DAY_OF_YEAR, dayOffset)
    }
    return timesFor(schedule, dateKey(day.time))
  }

  /**
   * Takvimin bugünden itibaren kesintisiz kaç günü kapsadığı. İndirme kararını
   * bu verir: yeterince ileriyi kapsıyorsa ağa hiç çıkılmaz.
   */
  fun daysCovered(prefs: SharedPreferences, maxDays: Int = 120): Int {
    val schedule = openSchedule(prefs) ?: return 0
    val day = Calendar.getInstance()
    var covered = 0
    while (covered < maxDays && timesFor(schedule, dateKey(day.time)) != null) {
      covered++
      day.add(Calendar.DAY_OF_YEAR, 1)
    }
    return covered
  }

  private fun dateKey(date: Date): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(date)

  /**
   * Takvim hiç indirilmemişse ya da istenen günü kapsamıyorsa kullanılan son çare:
   * prefs'teki aktif günün vakitleri. Birkaç dakikalık sapmayla da olsa bildirim
   * zincirinin tamamen kopmasını önler.
   */
  fun activeTimes(prefs: SharedPreferences): Map<String, String>? {
    val out = HashMap<String, String>(PRAYER_KEYS.size)
    PRAYER_KEYS.forEach { prayer ->
      cleanTime(prefs.getString(prayer.lowercase(Locale.US), null))?.let { out[prayer] = it }
    }
    return if (out.size == PRAYER_KEYS.size) out else null
  }

  /** İçinde bulunduğumuz ve sonraki ayı indirip tek tarih anahtarlı haritada birleştirir. */
  fun fetchAndSave(context: Context): Boolean {
    val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
    val latitude = prefs.getString(KEY_LATITUDE, null)?.toDoubleOrNull() ?: return false
    val longitude = prefs.getString(KEY_LONGITUDE, null)?.toDoubleOrNull() ?: return false
    val method = prefs.getInt(KEY_METHOD, 13)
    val calendar = Calendar.getInstance()
    // Bu ay + sonraki 2 ay indirilir. Böylece uygulama hiç açılmasa bile her zaman
    // en az ~1 ay ileriye çevrimdışı tampon kalır (ay sonunda "bu ay + gelecek ay"
    // ~28 güne inip 1 aylık kapsamı riske atıyordu).
    val months = (0..2).map { offset ->
      (calendar.clone() as Calendar).apply { add(Calendar.MONTH, offset) }
        .let { it.get(Calendar.YEAR) to it.get(Calendar.MONTH) + 1 }
    }

    val merged = JSONObject()
    months.forEach { (year, month) ->
      val url = URL(
        "https://api.aladhan.com/v1/calendar/$year/$month" +
          "?latitude=$latitude&longitude=$longitude&method=$method",
      )
      val connection = (url.openConnection() as HttpURLConnection).apply {
        requestMethod = "GET"
        connectTimeout = CONNECT_TIMEOUT_MS
        readTimeout = READ_TIMEOUT_MS
        setRequestProperty("Accept", "application/json")
      }
      try {
        if (connection.responseCode !in 200..299) {
          throw IllegalStateException("Prayer calendar HTTP ${connection.responseCode}")
        }
        val body = connection.inputStream.bufferedReader().use { it.readText() }
        val days = JSONObject(body).optJSONArray("data") ?: JSONArray()
        for (index in 0 until days.length()) {
          val source = days.optJSONObject(index) ?: continue
          val gregorian = source.optJSONObject("date")?.optJSONObject("gregorian") ?: continue
          val isoDate = toIsoDate(gregorian.optString("date")) ?: continue
          val timings = source.optJSONObject("timings") ?: continue
          val day = JSONObject()
          listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha").forEach { prayer ->
            cleanTime(timings.optString(prayer))?.let { day.put(prayer, it) }
          }
          day.put("readable", source.optJSONObject("date")?.optString("readable") ?: gregorian.optString("date"))
          day.put("hijri", source.optJSONObject("date")?.optJSONObject("hijri")?.optString("date") ?: "")
          if (day.length() >= 8) merged.put(isoDate, day)
        }
      } finally {
        connection.disconnect()
      }
    }

    if (merged.length() == 0) return false
    prefs.edit()
      .putString(KEY_SCHEDULE, merged.toString())
      .putLong(KEY_LAST_FETCH, System.currentTimeMillis())
      .apply()
    applyToday(prefs)
    return true
  }

  private fun cleanTime(value: String?): String? =
    Regex("(?:^|\\s)(\\d{1,2}):(\\d{2})").find(value.orEmpty())?.let { match ->
      val hour = match.groupValues[1].toIntOrNull() ?: return@let null
      val minute = match.groupValues[2].toIntOrNull() ?: return@let null
      if (hour !in 0..23 || minute !in 0..59) null
      else "%02d:%02d".format(Locale.US, hour, minute)
    }

  private fun toIsoDate(value: String): String? = runCatching {
    val input = SimpleDateFormat("dd-MM-yyyy", Locale.US).apply { isLenient = false }
    val output = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    output.format(input.parse(value) ?: return null)
  }.getOrNull()

  private fun isValidSchedule(raw: String): Boolean = runCatching {
    JSONObject(raw).length() > 0
  }.getOrDefault(false)
}
