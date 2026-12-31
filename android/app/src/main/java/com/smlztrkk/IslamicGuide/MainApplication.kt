package com.smlztrkk.IslamicGuide

import android.app.Application
import android.content.res.Configuration

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactPackage
import com.facebook.react.ReactHost
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.smlztrkk.IslamicGuide.widget.PrayerAlertScheduler
import com.smlztrkk.IslamicGuide.widget.PrayerWidgetPackage
import com.smlztrkk.IslamicGuide.widget.PrayerWidgetRefresher
import com.smlztrkk.IslamicGuide.widget.PrayerScheduleWorker
import com.smlztrkk.IslamicGuide.widget.PrayerSyncWorker

import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Autolink edilmeyen, uygulamaya özel paketler elle eklenir.
          add(PrayerWidgetPackage())
        }
    )
  }

  override fun onCreate() {
    super.onCreate()
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
    // Süreç her ayağa kalktığında (uygulama açıldı, alarm/iş/boot tetikledi,
    // force-stop sonrası ilk açılış...) arka plan işlerini ve ezan uyarı zincirini
    // güvenceye al. Application.onCreate()'te yakalanmayan istisna tüm uygulamayı
    // açılışta çökerteceği için her çağrı ayrı ayrı sarmalanır.
    runCatching { PrayerSyncWorker.ensureScheduled(applicationContext) }
    runCatching { PrayerScheduleWorker.ensureScheduled(applicationContext) }
    runCatching { PrayerAlertScheduler.ensureScheduled(applicationContext) }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
    runCatching { PrayerWidgetRefresher.refresh(applicationContext) }
  }
}
