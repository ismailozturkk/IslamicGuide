package com.smlztrkk.IslamicGuide.widget

import java.util.Calendar
import java.util.TimeZone
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class PrayerTimeCalculatorTest {
  private lateinit var originalTimeZone: TimeZone

  private val today = mapOf(
    "Fajr" to "05:30",
    "Sunrise" to "07:00",
    "Dhuhr" to "13:00",
    "Asr" to "16:30",
    "Maghrib" to "19:15",
    "Isha" to "20:45",
  )

  @Before
  fun setUp() {
    originalTimeZone = TimeZone.getDefault()
    TimeZone.setDefault(TimeZone.getTimeZone("Europe/Istanbul"))
  }

  @After
  fun tearDown() {
    TimeZone.setDefault(originalTimeZone)
  }

  private fun at(y: Int, mo: Int, d: Int, h: Int, mi: Int, s: Int = 0, ms: Int = 0): Long =
    Calendar.getInstance().apply {
      clear()
      set(y, mo - 1, d, h, mi, s)
      set(Calendar.MILLISECOND, ms)
    }.timeInMillis

  private fun wallClock(millis: Long): List<Int> =
    Calendar.getInstance().apply { timeInMillis = millis }.let {
      listOf(
        it.get(Calendar.YEAR),
        it.get(Calendar.MONTH) + 1,
        it.get(Calendar.DAY_OF_MONTH),
        it.get(Calendar.HOUR_OF_DAY),
        it.get(Calendar.MINUTE),
      )
    }

  @Test
  fun midday_currentDhuhr_nextAsrToday() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 19, 13, 30))!!
    assertEquals("Dhuhr", r.currentKey)
    assertEquals("Asr", r.nextKey)
    assertEquals(listOf(2026, 9, 19, 16, 30), wallClock(r.nextAtMillis))
    assertEquals(3 * 60 * 60_000L, r.msLeft)
  }

  @Test
  fun alarmBufferAfterTransition_switchesToNewPrayer() {
    // Alarm geçişten 600 ms sonra düşer; yeni vakit başlamış sayılmalı.
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 19, 16, 30, 0, 600))!!
    assertEquals("Asr", r.currentKey)
    assertEquals("Maghrib", r.nextKey)
  }

  @Test
  fun afterIsha_usesTomorrowsRealFajrTime() {
    val tomorrow = today + ("Fajr" to "05:31")
    val r = PrayerTimeCalculator.compute(today, tomorrow, now = at(2026, 9, 19, 22, 0))!!
    assertEquals("Isha", r.currentKey)
    assertEquals("Fajr", r.nextKey)
    assertEquals("05:31", r.nextTime)
    assertEquals(listOf(2026, 9, 20, 5, 31), wallClock(r.nextAtMillis))
  }

  @Test
  fun afterMidnight_currentIsYesterdaysIsha_nextIsTodaysFajr() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 20, 2, 0))!!
    assertEquals("Isha", r.currentKey)
    assertEquals("Fajr", r.nextKey)
    assertEquals(listOf(2026, 9, 20, 5, 30), wallClock(r.nextAtMillis))
    // 20:45 → 05:30 aralığı 525 dk; 02:00'de 315 dk geçmiş.
    assertEquals(60, r.progress)
  }

  @Test
  fun daylightSavingNight_nextFajrKeepsLocalWallTime() {
    // Berlin 2026-03-29 02:00 → 03:00. Sabit +24 saat eklemek 06:30 verirdi.
    TimeZone.setDefault(TimeZone.getTimeZone("Europe/Berlin"))
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 3, 28, 22, 0))!!
    assertEquals(listOf(2026, 3, 29, 5, 30), wallClock(r.nextAtMillis))
  }

  @Test
  fun invalidTimes_returnNull() {
    val broken = today.mapValues { "--:--" }
    assertNull(PrayerTimeCalculator.compute(broken, now = at(2026, 9, 19, 12, 0)))
  }

  @Test
  fun wholeDay_countdownNeverNegative_progressInRange() {
    val start = at(2026, 9, 19, 0, 0)
    var t = start
    while (t < start + 24 * 60 * 60_000L) {
      val r = PrayerTimeCalculator.compute(today, now = t)!!
      assertTrue("msLeft <= 0 @ ${wallClock(t)}", r.msLeft > 0)
      assertTrue("progress out of range @ ${wallClock(t)}", r.progress in 0..100)
      t += 60_000L
    }
  }

  // 2026-09-18 Cuma, 2026-09-17 Perşembe, 2026-09-19 Cumartesi.

  @Test
  fun labelFor_dhuhrIsJumuahOnlyOnFriday() {
    assertEquals("Cuma", PrayerTimeCalculator.labelFor("Dhuhr", at(2026, 9, 18, 13, 0)))
    assertEquals("Öğle", PrayerTimeCalculator.labelFor("Dhuhr", at(2026, 9, 17, 13, 0)))
    assertEquals("Öğle", PrayerTimeCalculator.labelFor("Dhuhr", at(2026, 9, 19, 13, 0)))
    assertEquals("İkindi", PrayerTimeCalculator.labelFor("Asr", at(2026, 9, 18, 16, 30)))
  }

  @Test
  fun fridayMorning_nextPrayerIsJumuah() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 18, 10, 0))!!
    assertEquals("Dhuhr", r.nextKey)
    assertEquals("Cuma", r.nextLabel)
    assertEquals("Güneş", r.currentLabel)
  }

  @Test
  fun fridayAfternoon_currentPrayerIsJumuah() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 18, 14, 0))!!
    assertEquals("Dhuhr", r.currentKey)
    assertEquals("Cuma", r.currentLabel)
    assertEquals("İkindi", r.nextLabel)
  }

  @Test
  fun thursdayNight_nextIsFridayFajr_notJumuah() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 17, 22, 0))!!
    assertEquals("Fajr", r.nextKey)
    assertEquals("İmsak", r.nextLabel)
  }

  @Test
  fun saturdayNoon_dhuhrIsOgleAgain() {
    val r = PrayerTimeCalculator.compute(today, now = at(2026, 9, 19, 14, 0))!!
    assertEquals("Öğle", r.currentLabel)
  }

  @Test
  fun formatRemaining_neverNegative() {
    assertEquals("Vakit girdi", PrayerTimeCalculator.formatRemaining(0))
    assertEquals("Vakit girdi", PrayerTimeCalculator.formatRemaining(-5_000))
    assertEquals("<1 dk", PrayerTimeCalculator.formatRemaining(59_000))
    assertEquals("2 sa 5 dk", PrayerTimeCalculator.formatRemaining((2 * 60 + 5) * 60_000L))
  }
}
