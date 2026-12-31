import IconSymbol from "@/components/IconSymbol";
import SwitchToggle from "@/components/SwitchToggle";
import { useSettings } from "@/context/SettingsContext";
import { useWorship } from "@/context/WorshipContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import {
  NOTIFICATION_SETTLE_MS,
  refreshPersistentPrayerNotification,
  updateNotificationConfig,
} from "@/services/NotificationManager";
import {
  getNextPrayerAlert,
  getPersistentNotificationStatus,
  isIgnoringBatteryOptimizations,
  openExactAlarmSettings,
  openNotificationSettings,
  requestIgnoreBatteryOptimizations,
  type NextPrayerAlert,
  type PersistentNotificationStatus,
} from "@/services/PrayerWidgetService";
import Collapsible from "react-native-collapsible";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Platform, Text, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";

const SliderRow = ({
  theme,
  value,
  min,
  max,
  onDecrement,
  onIncrement,
  label,
  valueLabel,
}: {
  theme: any;
  value: number;
  min: number;
  max: number;
  onDecrement: () => void;
  onIncrement: () => void;
  label: string;
  valueLabel: string;
}) => (
  <View style={{ gap: 10 }}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "700" }}>{label}</Text>
      <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 13, fontWeight: "800" }}>{valueLabel}</Text>
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <TouchableOpacity onPress={onDecrement} disabled={value <= min}
        style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: value <= min ? 0.45 : 1 }}>
        <IconSymbol name="remove" family="Ionicons" size={18} color={theme.text.level2} />
      </TouchableOpacity>
      <View style={{ flex: 1, height: 8, borderRadius: 999, overflow: "hidden", backgroundColor: theme.ui.level3 }}>
        <View style={{ width: `${((value - min) / (max - min)) * 100}%`, height: "100%", borderRadius: 999, backgroundColor: theme.accent }} />
      </View>
      <TouchableOpacity onPress={onIncrement} disabled={value >= max}
        style={{ width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.ui.level3, opacity: value >= max ? 0.45 : 1 }}>
        <IconSymbol name="add" family="Ionicons" size={18} color={theme.text.level2} />
      </TouchableOpacity>
    </View>
  </View>
);

const OptionRow = ({
  theme,
  icon,
  title,
  desc,
  value,
  onValueChange,
}: {
  theme: any;
  icon: string;
  title: string;
  desc: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) => (
  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
      <IconSymbol name={icon as any} family="Ionicons" size={18} color={theme.accent} />
      <View style={{ flex: 1 }}>
        <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "700" }}>{title}</Text>
        <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 1, lineHeight: 14 }}>{desc}</Text>
      </View>
    </View>
    <SwitchToggle value={value} onValueChange={onValueChange} />
  </View>
);

/** "14:35" — kurulu uyarının saati. Farklı bir güne düşüyorsa "yarın 04:50". */
const formatAlertClock = (millis: number): string => {
  const target = new Date(millis);
  const clock = `${String(target.getHours()).padStart(2, "0")}:${String(target.getMinutes()).padStart(2, "0")}`;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const dayDiff = Math.floor((target.getTime() - startOfToday.getTime()) / 86400000);
  if (dayDiff <= 0) return clock;
  if (dayDiff === 1) return `yarın ${clock}`;
  return `${dayDiff} gün sonra ${clock}`;
};

type PersistentProblem = "notifications" | "channel" | "exactAlarm";

/** Native'in bildirdiği gerçek durumu tek satırda anlatır; çözülebilir sorunu işaretler. */
const describePersistentStatus = (
  status: PersistentNotificationStatus | null,
  hasPrayerTimes: boolean,
): { text: string; problem?: PersistentProblem } => {
  if (!status) {
    return {
      text: hasPrayerTimes
        ? "Aktif, mevcut namaz vakitleriyle çalışıyor"
        : "Aktif, vakitler yüklenince başlayacak",
    };
  }
  if (!status.notificationsAllowed) {
    return { text: "Bildirim izni kapalı — kalıcı bildirim gösterilemiyor", problem: "notifications" };
  }
  if (!status.channelEnabled) {
    return { text: "“Namaz Vakti Durumu” bildirim kanalı kapalı", problem: "channel" };
  }
  if (!status.hasPrayerTimes) return { text: "Aktif, vakitler yüklenince başlayacak" };
  if (!status.exactAlarmsAllowed) {
    return { text: "Tam zamanlı alarm izni yok — vakit geçişleri gecikebilir", problem: "exactAlarm" };
  }
  if (!status.showing) return { text: "Bildirim şu an görünmüyor — Yenile'ye dokunun" };
  return {
    text: status.nextUpdateAtMillis
      ? `Aktif · sonraki güncelleme ${formatAlertClock(status.nextUpdateAtMillis)}`
      : "Aktif",
  };
};

const NotificationSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { settingsState: settings, updateSetting } = useSettings();
  const { worshipState } = useWorship();
  const { triggerHaptic, triggerNotification } = useHaptics();
  const [refreshing, setRefreshing] = useState(false);
  const [persistentOpen, setPersistentOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [nextAlert, setNextAlert] = useState<NextPrayerAlert | null>(null);
  /** null = platform/derleme desteklemiyor → satır gizlenir. */
  const [batteryExempt, setBatteryExempt] = useState<boolean | null>(null);
  /** Native'den okunan gerçek kalıcı bildirim durumu (null = henüz okunmadı / desteklenmiyor). */
  const [persistentStatus, setPersistentStatus] = useState<PersistentNotificationStatus | null>(null);

  const isAndroid = Platform.OS === "android";
  const hasPrayerTimes = Boolean(worshipState.prayerTimes);
  const persistentEnabled = settings.notifPersistentEnabled && isAndroid;
  const statusInfo = describePersistentStatus(persistentStatus, hasPrayerTimes);

  const loadPersistentStatus = useCallback((delayMs = 0) => {
    setTimeout(() => {
      getPersistentNotificationStatus()
        .then(setPersistentStatus)
        .catch(() => setPersistentStatus(null));
    }, delayMs);
  }, []);

  const handleTogglePersistent = async (enabled: boolean) => {
    if (enabled && !isAndroid) {
      Toast.show({ type: "warning", text1: "Kalıcı bildirim yalnızca Android'de desteklenir." });
      return;
    }
    triggerHaptic();
    try {
      await updateSetting("notifPersistentEnabled", enabled);
      // Native bayrağı yazar ve bildirimi hemen gösterir/kaldırır.
      await updateNotificationConfig({ persistentEnabled: enabled });
      setPersistentOpen(enabled);
      loadPersistentStatus(NOTIFICATION_SETTLE_MS);
      Toast.show({ type: "success", text1: enabled ? "Kalıcı bildirim açıldı." : "Kalıcı bildirim kapatıldı." });
    } catch {
      Toast.show({ type: "error", text1: "Bildirim ayarı güncellenemedi." });
    }
  };

  const handleFixPersistentProblem = async () => {
    triggerHaptic();
    try {
      if (statusInfo.problem === "exactAlarm") {
        await openExactAlarmSettings();
      } else {
        await openNotificationSettings();
      }
    } catch {
      Toast.show({ type: "error", text1: "Ayarlar ekranı açılamadı." });
    }
  };

  const handleToggleAlerts = async (enabled: boolean) => {
    triggerHaptic();
    try {
      await updateSetting("notifAlertEnabled", enabled);
      await updateNotificationConfig({ prayerAlertEnabled: enabled });
      if (enabled) {
         setAlertOpen(true);
      } else {
         setAlertOpen(false);
      }
      Toast.show({ type: "success", text1: enabled ? "Ezan bildirimleri açıldı." : "Ezan bildirimleri kapatıldı." });
    } catch {
      Toast.show({ type: "error", text1: "Bildirim ayarı güncellenemedi." });
    }
  };

  // Native ezan zincirinin kurduğu sıradaki uyarıyı oku. Ayar değiştikten hemen
  // sonra native'in yeni alarmı kurması için kısa bir gecikme bırakılır.
  const refreshNextAlert = useCallback(() => {
    if (!settings.notifAlertEnabled) {
      setNextAlert(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      getNextPrayerAlert()
        .then(setNextAlert)
        .catch(() => setNextAlert(null));
    }, 400);
    return () => clearTimeout(timer);
  }, [settings.notifAlertEnabled]);

  useEffect(
    () => refreshNextAlert(),
    [refreshNextAlert, settings.notifAlertMinutesBefore, alertOpen],
  );

  // Pil optimizasyonu ve kalıcı bildirim durumu. Kullanıcı sistem ekranından
  // döndüğünde (AppState "active") yeniden okunur ki satırlar anında güncel olsun.
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      isIgnoringBatteryOptimizations()
        .then((value) => { if (!cancelled) setBatteryExempt(value); })
        .catch(() => {});
      getPersistentNotificationStatus()
        .then((value) => { if (!cancelled) setPersistentStatus(value); })
        .catch(() => {});
    };
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => { cancelled = true; sub.remove(); };
  }, []);

  const handleBatteryExemption = async () => {
    triggerHaptic();
    try {
      const result = await requestIgnoreBatteryOptimizations();
      if (result === "settings") {
        Toast.show({
          type: "warning",
          text1: "Listeden Islamic Guide'ı seçip kısıtlamayı kaldırın.",
        });
      }
    } catch {
      Toast.show({ type: "error", text1: "Pil ayarları ekranı açılamadı." });
    }
  };

  const handleMinutesChange = async (minutes: number) => {
    try {
      await updateSetting("notifAlertMinutesBefore", minutes);
      await updateNotificationConfig({ prayerAlertMinutesBefore: minutes });
    } catch {
      Toast.show({ type: "error", text1: "Ayar güncellenemedi." });
    }
  };

  const handleToggleOption = async (
    settingKey:
      | "notifShowChronometer"
      | "notifShowProgress"
      | "notifShowSchedule"
      | "notifShowLocationDate",
    value: boolean,
  ) => {
    triggerHaptic();
    try {
      await updateSetting(settingKey, value);
    } catch {
      Toast.show({ type: "error", text1: "Ayar güncellenemedi." });
    }
  };

  const handleAccentMode = async (mode: "dynamic" | "theme") => {
    triggerHaptic();
    try {
      await updateSetting("notifAccentMode", mode);
    } catch {
      Toast.show({ type: "error", text1: "Ayar güncellenemedi." });
    }
  };

  const handleRefreshPersistent = async () => {
    if (!persistentEnabled || !worshipState.prayerTimes) return;
    triggerHaptic();
    setRefreshing(true);
    try {
      const showing = await refreshPersistentPrayerNotification();
      if (showing) {
        triggerNotification();
        Toast.show({ type: "success", text1: "Kalıcı bildirim yenilendi." });
      } else {
        Toast.show({ type: "warning", text1: "Kalıcı bildirim gösterilemedi — durum satırına bakın." });
      }
    } catch {
      Toast.show({ type: "error", text1: "Kalıcı bildirim yenilenemedi." });
    } finally {
      loadPersistentStatus();
      setRefreshing(false);
    }
  };

  const refreshDisabled = !persistentEnabled || !hasPrayerTimes || refreshing;

  return (
    <>
      <View style={sectionStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity
            onPress={() => { if (!persistentEnabled) return; triggerHaptic(); setPersistentOpen((p) => !p); }}
            disabled={!persistentEnabled}
            activeOpacity={0.75}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: persistentEnabled ? 1 : 0.72 }}
          >
            <IconSymbol name="notifications-outline" family="Ionicons" size={20} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                Kalıcı Namaz Bildirimi
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1, lineHeight: 15 }}>
                {isAndroid ? "Bildirim çubuğunda güncel vakit ve geri sayımı gösterir" : "Kalıcı bildirim yalnızca Android cihazlarda desteklenir"}
              </Text>
            </View>
            {persistentEnabled && (
              <View style={{ marginRight: 12 }}>
                <IconSymbol name={persistentOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
              </View>
            )}
          </TouchableOpacity>
          <SwitchToggle value={persistentEnabled} onValueChange={handleTogglePersistent} />
        </View>

        <Collapsible collapsed={!(persistentEnabled && persistentOpen)}>
          <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 12, fontWeight: "700" }}>
                  Durum
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{
                    color: statusInfo.problem ? theme.brand.gold : theme.text.level4,
                    fontSize: 11,
                    marginTop: 2,
                    lineHeight: 15,
                  }}
                >
                  {statusInfo.text}
                </Text>
                {statusInfo.problem && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleFixPersistentProblem}
                    style={{ alignSelf: "flex-start", marginTop: 6, flexDirection: "row", alignItems: "center", gap: 4 }}
                  >
                    <IconSymbol name="settings-outline" family="Ionicons" size={13} color={theme.accent} />
                    <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 12, fontWeight: "800" }}>
                      {statusInfo.problem === "exactAlarm" ? "İzin Ver" : "Ayarları Aç"}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                activeOpacity={0.75}
                disabled={refreshDisabled}
                onPress={handleRefreshPersistent}
                style={{
                  minWidth: 96,
                  height: 38,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                  backgroundColor: refreshDisabled ? theme.ui.level3 : theme.accent,
                  opacity: refreshDisabled ? 0.55 : 1,
                }}
              >
                {refreshing ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <IconSymbol name="refresh" family="Ionicons" size={16} color={refreshDisabled ? theme.text.level4 : "#fff"} />
                )}
                <Text allowFontScaling={false} style={{ color: refreshDisabled ? theme.text.level4 : "#fff", fontSize: 12, fontWeight: "800" }}>
                  Yenile
                </Text>
              </TouchableOpacity>
            </View>

            {/* ── Görünüm özelleştirme ── */}
            <View style={{ marginTop: 4, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.ui.level3, gap: 14 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, fontWeight: "800", letterSpacing: 0.4 }}>
                GÖRÜNÜM
              </Text>

              <OptionRow
                theme={theme}
                icon="timer-outline"
                title="Canlı geri sayım"
                desc="Saniye saniye geri sayan kronometre"
                value={settings.notifShowChronometer}
                onValueChange={(v) => handleToggleOption("notifShowChronometer", v)}
              />
              <OptionRow
                theme={theme}
                icon="cellular-outline"
                title="İlerleme çubuğu"
                desc="Sonraki vakte kalan ilerleme"
                value={settings.notifShowProgress}
                onValueChange={(v) => handleToggleOption("notifShowProgress", v)}
              />
              <OptionRow
                theme={theme}
                icon="list-outline"
                title="Geniş vakit cetveli"
                desc="Açıldığında 6 vaktin tam listesi"
                value={settings.notifShowSchedule}
                onValueChange={(v) => handleToggleOption("notifShowSchedule", v)}
              />
              <OptionRow
                theme={theme}
                icon="location-outline"
                title="Konum & hicri tarih"
                desc="Bildirimde konum adı ve hicri tarih"
                value={settings.notifShowLocationDate}
                onValueChange={(v) => handleToggleOption("notifShowLocationDate", v)}
              />

              {/* Vurgu rengi seçimi */}
              <View style={{ gap: 8 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "700" }}>
                  Vurgu Rengi
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {([
                    { key: "dynamic", label: "Vakte göre" },
                    { key: "theme", label: "Tema rengi" },
                  ] as const).map((opt) => {
                    const active = settings.notifAccentMode === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        activeOpacity={0.8}
                        onPress={() => handleAccentMode(opt.key)}
                        style={{
                          flex: 1,
                          height: 38,
                          borderRadius: 12,
                          alignItems: "center",
                          justifyContent: "center",
                          borderWidth: 1,
                          backgroundColor: active ? `${theme.accent}1E` : theme.ui.level3,
                          borderColor: active ? theme.accent : theme.ui.level4,
                        }}
                      >
                        <Text
                          allowFontScaling={false}
                          style={{ color: active ? theme.accent : theme.text.level3, fontSize: 12, fontWeight: "800" }}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </Collapsible>
      </View>

      <View style={{ height: 1, backgroundColor: theme.ui.level3, marginLeft: 14 }} />

      <View style={sectionStyle}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity
            onPress={() => { if (!settings.notifAlertEnabled) return; triggerHaptic(); setAlertOpen((p) => !p); }}
            disabled={!settings.notifAlertEnabled}
            activeOpacity={0.75}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1, opacity: settings.notifAlertEnabled ? 1 : 0.72 }}
          >
            <IconSymbol name="volume-high-outline" family="Ionicons" size={20} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                Ezan Vakti Bildirimleri
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1, lineHeight: 15 }}>
                Vakit girdiğinde veya öncesinde bildirim gönderir
              </Text>
            </View>
            {settings.notifAlertEnabled && (
              <View style={{ marginRight: 12 }}>
                <IconSymbol name={alertOpen ? "chevron-up" : "chevron-down"} family="Ionicons" size={16} color={theme.text.level4} />
              </View>
            )}
          </TouchableOpacity>
          <SwitchToggle value={settings.notifAlertEnabled} onValueChange={handleToggleAlerts} />
        </View>

        <Collapsible collapsed={!(settings.notifAlertEnabled && alertOpen)}>
          <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.ui.level3, gap: 14 }}>
            <SliderRow
              theme={theme}
              label="Uyarı Zamanı"
              value={settings.notifAlertMinutesBefore ?? 10}
              min={0}
              max={60}
              onDecrement={() => { triggerHaptic(); handleMinutesChange(Math.max(0, (settings.notifAlertMinutesBefore ?? 10) - 5)); }}
              onIncrement={() => { triggerHaptic(); handleMinutesChange(Math.min(60, (settings.notifAlertMinutesBefore ?? 10) + 5)); }}
              valueLabel={(settings.notifAlertMinutesBefore ?? 10) === 0 ? "Tam vaktinde" : `${settings.notifAlertMinutesBefore ?? 10} dk önce`}
            />

            {isAndroid && (
              <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 12, fontWeight: "700" }}>
                  Sıradaki Uyarı
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 2, lineHeight: 15 }}>
                  {nextAlert?.prayerLabel && nextAlert.alertAtMillis
                    ? `${nextAlert.prayerLabel} ${nextAlert.prayerTime} · ${formatAlertClock(nextAlert.alertAtMillis)} bildirilecek`
                    : "Vakitler yüklenince kurulacak"}
                </Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10, marginTop: 6, lineHeight: 14 }}>
                  Uyarılar cihazda saklanan takvimden çalışır; uygulamayı açmasanız da devam eder.
                </Text>
              </View>
            )}
          </View>
        </Collapsible>
      </View>

      {/* Pil optimizasyonu — hem kalıcı bildirimi hem ezan uyarılarını etkiler.
          Kısıtlıyken üretici pil yönetimi exact alarm zincirlerini ve WorkManager
          işlerini durdurabildiği için bildirimler günler içinde susabilir. */}
      {isAndroid && batteryExempt !== null && (
        <>
          <View style={{ height: 1, backgroundColor: theme.ui.level3, marginLeft: 14 }} />

          <View style={sectionStyle}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                <IconSymbol
                  name={batteryExempt ? "battery-charging-outline" : "warning-outline"}
                  family="Ionicons"
                  size={20}
                  color={batteryExempt ? theme.brand.emerald : theme.brand.gold}
                />
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>
                    Pil Optimizasyonu
                  </Text>
                  <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1, lineHeight: 15 }}>
                    {batteryExempt
                      ? "Kısıtlanmıyor — bildirimler arka planda kesintisiz çalışır"
                      : "Kısıtlı — sistem, vakit alarmlarını ve bildirimleri durdurabilir"}
                  </Text>
                </View>
              </View>

              {batteryExempt ? (
                <IconSymbol name="checkmark-circle" family="Ionicons" size={22} color={theme.brand.emerald} />
              ) : (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleBatteryExemption}
                  style={{
                    minWidth: 92,
                    height: 38,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: theme.accent,
                  }}
                >
                  <Text allowFontScaling={false} style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>
                    İzin Ver
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {!batteryExempt && (
              <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 10, marginTop: 10, lineHeight: 14 }}>
                Xiaomi, Oppo, Huawei gibi cihazlarda ayrıca uygulama ayarlarından
                "otomatik başlatma" iznini de açmanız gerekebilir.
              </Text>
            )}
          </View>
        </>
      )}
    </>
  );
};

export default NotificationSection;
