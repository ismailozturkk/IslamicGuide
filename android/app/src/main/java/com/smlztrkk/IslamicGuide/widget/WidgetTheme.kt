package com.smlztrkk.IslamicGuide.widget

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Build
import android.widget.RemoteViews

/**
 * Tüm widget'ların ortak tema kaynağı.
 *
 * Uygulamadaki seçili temanın (11 hazır + custom) çözülmüş renkleri JS tarafından
 * [PREFS] içine yazılır (PrayerWidgetModule.updateWidgetTheme). Provider'lar buradan
 * okuyup RemoteViews'a uygular.
 *
 * Varsayılanlar "blue" (uygulama varsayılan teması) ile aynı; böylece tema henüz
 * yazılmadıysa widget yine de tutarlı görünür.
 */
object WidgetTheme {
  const val PREFS = "islamic_guide_widget_theme"

  private fun color(context: Context, key: String, def: String): Int {
    val raw = context.getSharedPreferences(PREFS, 0).getString(key, def) ?: def
    return try {
      Color.parseColor(raw)
    } catch (e: Exception) {
      Color.parseColor(def)
    }
  }

  fun bg(c: Context) = color(c, "bg", "#0F172A")              // ui.level1
  fun surface(c: Context) = color(c, "surface", "#1E293B")    // ui.level2
  fun surface2(c: Context) = color(c, "surface2", "#2C3D57")  // ui.level3
  fun border(c: Context) = color(c, "border", "#334155")      // ui.level4
  fun textPrimary(c: Context) = color(c, "textPrimary", "#FFFFFF")   // text.level1
  fun textSecondary(c: Context) = color(c, "textSecondary", "#CBD5E1") // text.level3
  fun textMuted(c: Context) = color(c, "textMuted", "#64748B")  // text.level5
  fun accent(c: Context) = color(c, "accent", "#84B5FF")        // accent
  fun emerald(c: Context) = color(c, "emerald", "#41FFC0")      // brand.emerald
  fun gold(c: Context) = color(c, "gold", "#FFC232")            // brand.gold

  fun withAlpha(color: Int, alpha: Int): Int {
    return Color.argb(
      alpha.coerceIn(0, 255),
      Color.red(color),
      Color.green(color),
      Color.blue(color)
    )
  }
}

/**
 * Bir view'ın arka plan (shape) drawable'ını, yuvarlak köşe/şekli koruyarak renklendirir.
 * backgroundTintList yalnızca Android 12+ (API 31) RemoteViews'da çağrılabildiğinden,
 * eski sürümlerde varsayılan arka plan korunur.
 */
fun RemoteViews.tintBackground(viewId: Int, color: Int) {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
    setColorStateList(viewId, "setBackgroundTintList", ColorStateList.valueOf(color))
  }
}

/** ProgressBar dolu kısmını temaya göre renklendirir (API 31+). */
fun RemoteViews.tintProgress(viewId: Int, color: Int) {
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
    setColorStateList(viewId, "setProgressTintList", ColorStateList.valueOf(color))
  }
}
