package com.smlztrkk.IslamicGuide.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Tüm "yeniden çiz + devret" tetikleyicilerinin tek giriş noktası:
 *  - PRAYER_TICK  : AlarmManager'ın kurduğu vakit-geçişi alarmı.
 *  - BOOT_COMPLETED / LOCKED_BOOT_COMPLETED / MY_PACKAGE_REPLACED : yeniden
 *    başlatma/güncelleme sonrası alarmı yeniden kur (yoksa cihaz açılınca
 *    geri sayım donar).
 *  - TIME_SET / TIMEZONE_CHANGED : saat/dilim değişiminde tüm hesabı tazele.
 *
 * Hepsi aynı işi yapar: native hesapla → prefs'i tazele → widget'ları çiz →
 * (açıksa) bildirimi güncelle → bir sonraki alarmı kur.
 */
class PrayerAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    // Uzun iş yapmıyoruz; refresh senkron ve hızlı. Yine de uygulama context'i
    // kullanıp receiver'ın kısa ömründen etkilenmeyelim.
    val appContext = context.applicationContext
    val pending = goAsync()
    try {
      PrayerWidgetRefresher.refresh(appContext)
    } finally {
      pending.finish()
    }
  }
}
