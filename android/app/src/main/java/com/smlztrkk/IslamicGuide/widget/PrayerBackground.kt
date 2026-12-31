package com.smlztrkk.IslamicGuide.widget

import android.content.BroadcastReceiver
import android.util.Log
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * BroadcastReceiver işlerini ana thread'den alan tek thread'lik yürütücü.
 *
 * Takvim JSON'unu ayrıştırmak, prefs'e yazmak, widget/bildirim IPC'leri ana
 * thread'i gereksiz yere tutmasın diye iş burada yapılır. goAsync() süreç iş
 * bitene kadar canlı tutar; tek thread olduğu için receiver kaynaklı
 * senkronizasyonlar sıraya girer. Beklenmeyen bir hata tüm süreci çökertmez.
 */
internal object PrayerBackground {
  private const val TAG = "PrayerSync"

  private val executor: ExecutorService = Executors.newSingleThreadExecutor { runnable ->
    Thread(runnable, "prayer-sync").apply { isDaemon = true }
  }

  fun runAsync(receiver: BroadcastReceiver, block: () -> Unit) {
    val pending = receiver.goAsync()
    executor.execute {
      try {
        block()
      } catch (e: Exception) {
        Log.w(TAG, "Arka plan senkronizasyonu başarısız", e)
      } finally {
        pending.finish()
      }
    }
  }
}
