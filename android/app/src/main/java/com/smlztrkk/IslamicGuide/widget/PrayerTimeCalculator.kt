package com.smlztrkk.IslamicGuide.widget

import java.util.Calendar

/**
 * Namaz vakti hesaplama motoru — TAMAMEN NATIVE.
 *
 * Kalıcı bildirim ve tüm widget'ların "şimdiki / sıradaki vakit" ve kalan süre
 * mantığı burada toplanır. Eskiden bu hesap JS tarafında (NotifeeService.ts /
 * PrayerWidgetService.ts) yapılıyor, sonuç prefs'e yazılıyordu. Sorun: vakit
 * geçişinde "sıradaki vakte devretme" yalnızca uygulama açıkken (JS çalışırken)
 * gerçekleşiyordu; arka planda kronometre eksiye düşüyor ya da donuyordu.
 *
 * Artık JS yalnızca HAM vakitleri (fajr..isha + konum/tarih) prefs'e yazar;
 * şimdiki/sıradaki/kalan süre native hesaplanır ve AlarmManager her geçişte
 * yeniden tetikleyerek devretmeyi garanti eder.
 *
 * Algoritma JS'teki computeCurrentAndNext ile birebir aynıdır.
 */
object PrayerTimeCalculator {
  private val ORDER = listOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")

  val LABELS = mapOf(
    "Fajr" to "İmsak",
    "Sunrise" to "Güneş",
    "Dhuhr" to "Öğle",
    "Asr" to "İkindi",
    "Maghrib" to "Akşam",
    "Isha" to "Yatsı"
  )

  // Vakit dönemine göre dinamik vurgu rengi (NotifeeService PRAYER_COLORS ile aynı)
  private val COLORS = mapOf(
    "Fajr" to "#60a5fa",
    "Sunrise" to "#fbbf24",
    "Dhuhr" to "#34d399",
    "Asr" to "#fb923c",
    "Maghrib" to "#f472b6",
    "Isha" to "#a78bfa"
  )

  private const val DAY_MS = 86_400_000L
  private val TIME_REGEX = Regex("(\\d{1,2}):(\\d{2})")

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
    if (h < 0 || h > 23 || min < 0 || min > 59) return null
    return Pair(h, min)
  }

  private fun toMinutes(timeStr: String?): Int? {
    val p = parts(timeStr) ?: return null
    return p.first * 60 + p.second
  }

  fun format(timeStr: String?): String {
    val p = parts(timeStr) ?: return "--:--"
    return "%02d:%02d".format(p.first, p.second)
  }

  /** Verilen "HH:mm" değerini bugünün o saatine ait millis'e çevirir. */
  private fun millisToday(timeStr: String?): Long {
    val p = parts(timeStr) ?: Pair(0, 0)
    val cal = Calendar.getInstance()
    cal.set(Calendar.HOUR_OF_DAY, p.first)
    cal.set(Calendar.MINUTE, p.second)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
  }

  /**
   * Geçerli ve sıradaki vakti, sıradaki vakte kalan süreyi ve ilerlemeyi hesaplar.
   * Vakitlerden en az biri parse edilemiyorsa null döner (widget/bildirim eski
   * değeriyle kalır, hatalı veri yazılmaz).
   */
  fun compute(times: Map<String, String?>): Result? {
    // Tüm vakitler eksik/bozuksa hesap anlamsız.
    if (ORDER.all { toMinutes(times[it]) == null }) return null

    val cal = Calendar.getInstance()
    val nowMinutes = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val now = System.currentTimeMillis()

    var currentKey = "Isha"
    var nextKey = "Fajr"

    for (i in ORDER.indices) {
      val key = ORDER[i]
      val nextK = ORDER[(i + 1) % ORDER.size]
      val start = toMinutes(times[key]) ?: continue
      val end = toMinutes(times[nextK]) ?: continue

      val inRange = if (end > start) {
        nowMinutes in start until end
      } else {
        // Yatsı -> İmsak gibi gece yarısını aşan aralık
        nowMinutes >= start || nowMinutes < end
      }
      if (inRange) {
        currentKey = key
        nextKey = nextK
        break
      }
    }

    var nextAt = millisToday(times[nextKey])
    if (nextAt <= now) nextAt += DAY_MS
    val msLeft = nextAt - now

    val progress = computeProgress(times, currentKey, nextKey, now)

    return Result(
      currentKey = currentKey,
      nextKey = nextKey,
      currentLabel = LABELS[currentKey] ?: currentKey,
      nextLabel = LABELS[nextKey] ?: nextKey,
      currentTime = format(times[currentKey]),
      nextTime = format(times[nextKey]),
      nextAtMillis = nextAt,
      msLeft = msLeft,
      progress = progress,
      accentColor = COLORS[currentKey] ?: "#10b981"
    )
  }

  /** 0–100: mevcut vakit başından sonraki vakit başına kadar geçilen oran. */
  private fun computeProgress(
    times: Map<String, String?>,
    currentKey: String,
    nextKey: String,
    now: Long
  ): Int {
    val curMin = toMinutes(times[currentKey]) ?: return 0
    val nxtMin = toMinutes(times[nextKey]) ?: return 0

    var cur = millisToday(times[currentKey])
    var nxt = millisToday(times[nextKey])

    if (nxtMin <= curMin) {
      if (now < nxt) cur -= DAY_MS else nxt += DAY_MS
    }

    val total = nxt - cur
    if (total <= 0) return 0
    val elapsed = now - cur
    return ((elapsed.toDouble() / total) * 100).toInt().coerceIn(0, 100)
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
