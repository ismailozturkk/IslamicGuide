package com.smlztrkk.IslamicGuide.widget

import java.util.Calendar
import java.util.Locale

/**
 * Namaz vakti hesaplama motoru — saf Kotlin (Android API'si kullanmaz; JVM
 * birim testleriyle doğrulanır, bkz. PrayerTimeCalculatorTest).
 *
 * Kalıcı bildirim ve tüm widget'ların "şimdiki / sıradaki vakit", kalan süre ve
 * ilerleme hesabı burada toplanır. Girdi yalnızca "HH:mm" ham vakitlerdir.
 *
 * Gün kaydırmaları Calendar alanlarıyla yapılır (sabit 24 saat eklenmez); yaz
 * saati geçiş gecelerinde de sıradaki vaktin anı doğru bulunur.
 */
object PrayerTimeCalculator {
  /** Günün vakit sırası; widget'lar satır/sütun eşlemesini bu anahtarlarla yapar. */
  val ORDER = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  private val LABELS = mapOf(
    "Fajr" to "İmsak",
    "Sunrise" to "Güneş",
    "Dhuhr" to "Öğle",
    "Asr" to "İkindi",
    "Maghrib" to "Akşam",
    "Isha" to "Yatsı"
  )

  /** Cuma günleri öğle vakti Cuma namazıdır. */
  const val JUMUAH_LABEL = "Cuma"

  /**
   * Vaktin, [atMillis] anının ait olduğu güne göre adı: Cuma günleri öğle
   * vakti "Cuma"dır. Gün, "bugün"e göre değil vaktin kendi tarihine göre
   * belirlenir — ör. perşembe yatsıdan sonra sıradaki vakit cuma günü İmsak'tır.
   */
  fun labelFor(prayerKey: String, atMillis: Long = System.currentTimeMillis()): String {
    if (prayerKey == "Dhuhr" && isFriday(atMillis)) return JUMUAH_LABEL
    return LABELS[prayerKey] ?: prayerKey
  }

  private fun isFriday(atMillis: Long): Boolean =
    Calendar.getInstance().apply { timeInMillis = atMillis }
      .get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY

  private val COLORS = mapOf(
    "Fajr" to "#60a5fa",
    "Sunrise" to "#fbbf24",
    "Dhuhr" to "#34d399",
    "Asr" to "#fb923c",
    "Maghrib" to "#f472b6",
    "Isha" to "#a78bfa"
  )
  private const val DEFAULT_COLOR = "#10b981"

  private val TIME_REGEX = Regex("(\\d{1,2}):(\\d{2})")

  /** Vakte ait vurgu rengi (ezan uyarı bildirimi de bunu kullanır). */
  fun colorOf(prayerKey: String): String = COLORS[prayerKey] ?: DEFAULT_COLOR

  data class Result(
    val currentKey: String,
    val nextKey: String,
    val currentLabel: String,
    val nextLabel: String,
    val currentTime: String,
    val nextTime: String,
    val nextAtMillis: Long,
    val msLeft: Long,
    val progress: Int,
    val accentColor: String
  )

  private fun parts(timeStr: String?): Pair<Int, Int>? {
    if (timeStr == null) return null
    val m = TIME_REGEX.find(timeStr) ?: return null
    val h = m.groupValues[1].toIntOrNull() ?: return null
    val min = m.groupValues[2].toIntOrNull() ?: return null
    if (h !in 0..23 || min !in 0..59) return null
    return Pair(h, min)
  }

  private fun toMinutes(timeStr: String?): Int? =
    parts(timeStr)?.let { (h, m) -> h * 60 + m }

  fun format(timeStr: String?): String {
    val (h, m) = parts(timeStr) ?: return "--:--"
    // Cihaz dili Arapça vb. olsa da rakamlar ASCII kalsın (JS tarafıyla aynı biçim).
    return "%02d:%02d".format(Locale.US, h, m)
  }

  /** [now] anının takvim gününe [dayOffset] gün ekleyip saati [timeStr] yapar. */
  private fun instantOf(now: Long, dayOffset: Int, timeStr: String?): Long? {
    val (hour, minute) = parts(timeStr) ?: return null
    return Calendar.getInstance().apply {
      timeInMillis = now
      if (dayOffset != 0) add(Calendar.DAY_OF_YEAR, dayOffset)
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
  }

  /**
   * @param times Bugünün ham vakitleri.
   * @param tomorrowTimes Yarının ham vakitleri (cihazdaki takvimden). Sıradaki
   *   vakit yarına düştüğünde (yatsıdan sonra İmsak) o günün GERÇEK saati
   *   kullanılır; yoksa bugünün saati yarına taşınır.
   * @return Vakitler hesap için yetersizse null — widget/bildirim önceki hâliyle
   *   kalır, hatalı veri yazılmaz.
   */
  fun compute(
    times: Map<String, String?>,
    tomorrowTimes: Map<String, String?>? = null,
    now: Long = System.currentTimeMillis(),
  ): Result? {
    val nowCal = Calendar.getInstance().apply { timeInMillis = now }
    val nowMinutes = nowCal.get(Calendar.HOUR_OF_DAY) * 60 + nowCal.get(Calendar.MINUTE)

    var currentKey: String? = null
    var nextKey: String? = null
    for (i in ORDER.indices) {
      val key = ORDER[i]
      val following = ORDER[(i + 1) % ORDER.size]
      val start = toMinutes(times[key]) ?: continue
      val end = toMinutes(times[following]) ?: continue
      val inRange = if (end > start) {
        nowMinutes in start until end
      } else {
        // Yatsı → İmsak gibi gece yarısını aşan aralık.
        nowMinutes >= start || nowMinutes < end
      }
      if (inRange) {
        currentKey = key
        nextKey = following
        break
      }
    }
    // Vakitler sıralı değilse (bozuk veri) hiçbir aralık eşleşmeyebilir.
    val current = currentKey ?: "Isha"
    val next = nextKey ?: "Fajr"

    val nextToday = instantOf(now, 0, times[next])
    val nextTimeStr: String?
    val nextAt: Long
    if (nextToday != null && nextToday > now) {
      nextAt = nextToday
      nextTimeStr = times[next]
    } else {
      nextTimeStr = tomorrowTimes?.get(next)?.takeIf { parts(it) != null } ?: times[next]
      nextAt = instantOf(now, 1, nextTimeStr) ?: return null
    }

    // Gece yarısından sonra "şimdiki vakit" dünkü yatsıdır.
    val startToday = instantOf(now, 0, times[current]) ?: return null
    val startAt = if (startToday <= now) startToday else instantOf(now, -1, times[current]) ?: return null

    val total = nextAt - startAt
    val progress = if (total > 0) {
      (((now - startAt).toDouble() / total) * 100).toInt().coerceIn(0, 100)
    } else {
      0
    }

    return Result(
      currentKey = current,
      nextKey = next,
      currentLabel = labelFor(current, startAt),
      nextLabel = labelFor(next, nextAt),
      currentTime = format(times[current]),
      nextTime = format(nextTimeStr),
      nextAtMillis = nextAt,
      msLeft = nextAt - now,
      progress = progress,
      accentColor = colorOf(current)
    )
  }

  /** Kalan süreyi kısa okunur metne çevirir. ASLA eksiye düşmez. */
  fun formatRemaining(ms: Long): String {
    if (ms <= 0) return "Vakit girdi"
    val totalSec = ms / 1000
    if (totalSec < 60) return "<1 dk"
    val h = totalSec / 3600
    val m = (totalSec % 3600) / 60
    return when {
      h > 0 && m > 0 -> "$h sa $m dk"
      h > 0 -> "$h sa"
      else -> "$m dk"
    }
  }
}
