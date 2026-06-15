const fs = require("fs");
const path = require("path");
const {
  createRunOncePlugin,
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require("@expo/config-plugins");

const PLUGIN_NAME = "withPersistentPrayerNotification";
const SERVICE_NAME = ".widget.PrayerPersistentService";
const RECEIVER_NAME = ".widget.PrayerAlarmReceiver";
const SERVICE_SUBTYPE =
  "Kalıcı namaz bildirimi açıkken tema değişimini anında uygulamak için";

const SERVICE_SOURCE = `package com.smlztrkk.IslamicGuide.widget

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.Configuration
import android.os.Build
import android.os.IBinder

/**
 * Keeps the persistent prayer notification alive as a real foreground service
 * while the user has enabled it. This lets Android deliver configuration changes
 * such as dark/light mode switches without requiring the app UI to be opened.
 */
class PrayerPersistentService : Service() {
  companion object {
    @Volatile
    private var instance: PrayerPersistentService? = null

    fun ensureRunning(context: Context) {
      if (instance != null) return
      val intent = Intent(context, PrayerPersistentService::class.java)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (_: Exception) {
        // Background-start limits can reject this on newer Android versions.
        // The regular ongoing notification path still works as a fallback.
      }
    }

    fun stop(context: Context) {
      runCatching {
        context.stopService(Intent(context, PrayerPersistentService::class.java))
      }
    }

    fun updateIfRunning(
      prefs: SharedPreferences,
      result: PrayerTimeCalculator.Result
    ): Boolean {
      val service = instance ?: return false
      service.showForeground(prefs, result)
      return true
    }
  }

  override fun onCreate() {
    super.onCreate()
    instance = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // Foreground service kontratı: startForegroundService() çağrıldıysa ~5sn içinde
    // startForeground() çağrılmalı; yoksa ForegroundServiceDidNotStartInTimeException
    // ile uygulama çöker. Bu yüzden burada KOŞULSUZ ve HEMEN foreground'a girip
    // içeriği sonra refresh ile tazeliyoruz.
    promoteToForeground()
    PrayerWidgetRefresher.refresh(applicationContext)
    return START_STICKY
  }

  private fun promoteToForeground() {
    val prefs = applicationContext.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, 0)
    val result = runCatching {
      PrayerTimeCalculator.compute(
        mapOf(
          "Fajr" to prefs.getString("fajr", null),
          "Sunrise" to prefs.getString("sunrise", null),
          "Dhuhr" to prefs.getString("dhuhr", null),
          "Asr" to prefs.getString("asr", null),
          "Maghrib" to prefs.getString("maghrib", null),
          "Isha" to prefs.getString("isha", null)
        )
      )
    }.getOrNull()

    val notification = if (result != null) {
      PrayerNotificationManager.build(this, prefs, result)
    } else {
      PrayerNotificationManager.buildPlaceholder(this)
    }

    try {
      startForeground(PrayerNotificationManager.NOTIF_ID, notification)
    } catch (_: Exception) {
      stopSelf()
      return
    }

    if (!prefs.getBoolean("persistentEnabled", false)) {
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
    }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    PrayerWidgetRefresher.refresh(applicationContext)
  }

  override fun onDestroy() {
    if (instance === this) instance = null
    runCatching {
      stopForeground(STOP_FOREGROUND_REMOVE)
    }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun showForeground(
    prefs: SharedPreferences,
    result: PrayerTimeCalculator.Result
  ) {
    try {
      startForeground(
        PrayerNotificationManager.NOTIF_ID,
        PrayerNotificationManager.build(this, prefs, result)
      )
    } catch (_: SecurityException) {
      stopSelf()
    }
  }
}
`;

function ensureArray(parent, key) {
  if (!Array.isArray(parent[key])) parent[key] = [];
  return parent[key];
}

function ensureUsesPermission(androidManifest, permission) {
  const permissions = ensureArray(androidManifest.manifest, "uses-permission");
  const exists = permissions.some(
    (entry) => entry?.$?.["android:name"] === permission,
  );
  if (!exists) {
    permissions.push({ $: { "android:name": permission } });
  }
}

function getApplication(androidManifest) {
  const applications = ensureArray(androidManifest.manifest, "application");
  if (!applications[0]) applications[0] = {};
  return applications[0];
}

function ensurePersistentService(application) {
  const services = ensureArray(application, "service");
  let service = services.find((item) => item?.$?.["android:name"] === SERVICE_NAME);
  if (!service) {
    service = { $: {} };
    services.push(service);
  }

  service.$["android:name"] = SERVICE_NAME;
  service.$["android:foregroundServiceType"] = "specialUse";
  service.$["android:exported"] = "false";
  service.property = [
    {
      $: {
        "android:name": "android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE",
        "android:value": SERVICE_SUBTYPE,
      },
    },
  ];
}

function ensureConfigurationChangedAction(application) {
  const receivers = ensureArray(application, "receiver");
  const receiver = receivers.find(
    (item) => item?.$?.["android:name"] === RECEIVER_NAME,
  );
  if (!receiver) return;

  const filters = ensureArray(receiver, "intent-filter");
  const filter = filters[0] || {};
  filters[0] = filter;

  const actions = ensureArray(filter, "action");
  const actionName = "android.intent.action.CONFIGURATION_CHANGED";
  const exists = actions.some((item) => item?.$?.["android:name"] === actionName);
  if (!exists) {
    actions.push({ $: { "android:name": actionName } });
  }
}

function withManifestUpdates(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    ensureUsesPermission(manifest, "android.permission.FOREGROUND_SERVICE");
    ensureUsesPermission(manifest, "android.permission.FOREGROUND_SERVICE_SPECIAL_USE");

    const application = getApplication(manifest);
    ensurePersistentService(application);
    ensureConfigurationChangedAction(application);

    return config;
  });
}

function patchMainApplication(contents) {
  let next = contents;
  const importLine =
    "import com.smlztrkk.IslamicGuide.widget.PrayerWidgetRefresher";
  if (!next.includes(importLine)) {
    next = next.replace(
      "import com.smlztrkk.IslamicGuide.widget.PrayerWidgetPackage\n",
      "import com.smlztrkk.IslamicGuide.widget.PrayerWidgetPackage\n" +
        `${importLine}\n`,
    );
  }

  const refreshLine = "    runCatching { PrayerWidgetRefresher.refresh(applicationContext) }";
  if (!next.includes(refreshLine)) {
    next = next.replace(
      "    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)\n",
      "    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)\n" +
        `${refreshLine}\n`,
    );
  }

  return next;
}

function withMainApplicationUpdates(config) {
  return withMainApplication(config, (config) => {
    config.modResults.contents = patchMainApplication(config.modResults.contents);
    return config;
  });
}

function assertFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `${PLUGIN_NAME}: expected ${label} at ${filePath}. Run this plugin after the native prayer widget sources are present.`,
    );
  }
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeText(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}

function patchPrayerNotificationManager(contents) {
  let next = contents;

  if (!next.includes("import android.app.Notification\n")) {
    next = next.replace(
      "import android.app.NotificationChannel\n",
      "import android.app.Notification\nimport android.app.NotificationChannel\n",
    );
  }

  next = next.replace(
    "  private const val NOTIF_ID = 7001",
    "  const val NOTIF_ID = 7001"
  );

  if (next.includes("private const val NEXT_COLOR = \"#F59E0B\"")) {
    next = next.replace(
      "private const val NEXT_COLOR = \"#F59E0B\" // sıradaki vakit vurgusu (açık/koyu temada okunur)",
      "// NEXT_COLOR is now dynamically resolved from WidgetTheme.gold(context)"
    );
    next = next.replace(
      "val nextColor = adjustForTheme(Color.parseColor(NEXT_COLOR), isDark)",
      "val nextColor = adjustForTheme(WidgetTheme.gold(context), isDark)"
    );
  }

  if (!next.includes("fun build(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result): Notification")) {
    next = next.replace(
      "  fun show(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result) {",
      "  fun build(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result): Notification {",
    );
    next = next.replace(
      "    val builder = NotificationCompat.Builder(context, CHANNEL_ID)",
      "    return NotificationCompat.Builder(context, CHANNEL_ID)",
    );
    next = next.replace(
      /      \.setCustomContentView\(small\)\r?\n      \.setCustomBigContentView\(big\)\r?\n\r?\n    try \{\r?\n      NotificationManagerCompat\.from\(context\)\.notify\(NOTIF_ID, builder\.build\(\)\)\r?\n    \} catch \(e: SecurityException\) \{\r?\n      \/\/ POST_NOTIFICATIONS izni yoksa sessizce geç\.\r?\n    \}\r?\n  \}/,
      `      .setCustomContentView(small)
      .setCustomBigContentView(big)
      .build()
  }

  fun show(context: Context, prefs: SharedPreferences, r: PrayerTimeCalculator.Result) {
    try {
      NotificationManagerCompat.from(context).notify(NOTIF_ID, build(context, prefs, r))
    } catch (e: SecurityException) {
      // POST_NOTIFICATIONS izni yoksa sessizce geç.
    }
  }`,
    );
  }

  if (next.includes("val builder = NotificationCompat.Builder(context, CHANNEL_ID)")) {
    throw new Error(`${PLUGIN_NAME}: failed to expose PrayerNotificationManager.build().`);
  }

  return next;
}

function patchPrayerWidgetRefresher(contents) {
  if (contents.includes("PrayerPersistentService.ensureRunning(context)")) {
    return contents;
  }

  return contents.replace(
    "      PrayerNotificationManager.show(context, prefs, result)",
    `      PrayerPersistentService.ensureRunning(context)
      val handledByService = PrayerPersistentService.updateIfRunning(prefs, result)
      if (!handledByService) {
        PrayerNotificationManager.show(context, prefs, result)
      }`,
  );
}

function patchPrayerWidgetModule(contents) {
  let next = contents;

  if (!next.includes("PrayerPersistentService.stop(reactContext)")) {
    next = next.replace(
      "        PrayerNotificationManager.cancel(reactContext)",
      "        PrayerPersistentService.stop(reactContext)\n        PrayerNotificationManager.cancel(reactContext)",
    );
  }

  if (!next.includes("notifSystemDarkUpdatedAt")) {
    next = next.replace(
      '      prefs.edit().putBoolean("notifSystemDark", isDark).apply()',
      `      prefs.edit()
        .putBoolean("notifSystemDark", isDark)
        .putLong("notifSystemDarkUpdatedAt", System.currentTimeMillis())
        .apply()`,
    );
  }

  return next;
}

function patchAndroidSources(androidRoot, packageName) {
  const javaRoot = path.join(
    androidRoot,
    "app",
    "src",
    "main",
    "java",
    ...packageName.split("."),
  );
  const widgetRoot = path.join(javaRoot, "widget");

  const notificationManagerPath = path.join(widgetRoot, "PrayerNotificationManager.kt");
  const widgetRefresherPath = path.join(widgetRoot, "PrayerWidgetRefresher.kt");
  const widgetModulePath = path.join(widgetRoot, "PrayerWidgetModule.kt");
  const servicePath = path.join(widgetRoot, "PrayerPersistentService.kt");

  assertFileExists(notificationManagerPath, "PrayerNotificationManager.kt");
  assertFileExists(widgetRefresherPath, "PrayerWidgetRefresher.kt");
  assertFileExists(widgetModulePath, "PrayerWidgetModule.kt");

  writeText(servicePath, SERVICE_SOURCE);
  writeText(notificationManagerPath, patchPrayerNotificationManager(readText(notificationManagerPath)));
  writeText(widgetRefresherPath, patchPrayerWidgetRefresher(readText(widgetRefresherPath)));
  writeText(widgetModulePath, patchPrayerWidgetModule(readText(widgetModulePath)));
}

function withAndroidSourceUpdates(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const androidRoot = config.modRequest.platformProjectRoot;
      const packageName = config.android?.package || "com.smlztrkk.IslamicGuide";
      patchAndroidSources(androidRoot, packageName);
      return config;
    },
  ]);
}

function withPersistentPrayerNotification(config) {
  config = withManifestUpdates(config);
  config = withMainApplicationUpdates(config);
  config = withAndroidSourceUpdates(config);
  return config;
}

module.exports = createRunOncePlugin(
  withPersistentPrayerNotification,
  PLUGIN_NAME,
  "1.0.0",
);
