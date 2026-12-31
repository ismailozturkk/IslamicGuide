import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import localAsmaulHusna from "@/json/data/AsmaulHusna.json";
import { onPrayerTimesLoaded } from "@/services/NotificationManager";
import { updatePrayerWidget, syncPrayerTrackingWindow, getPendingTrackingUpdates } from "@/services/PrayerWidgetService";
import { restoreIfNeverSynced, worshipKey } from "@/services/CloudSyncService";
import { useAuth } from "@/context/AuthContext";
import {
  distanceKm,
  fetchLocationInfo,
  fetchPrayerTimes,
  fetchQiblaAngle,
  getCachedToday,
  getPrayerCalendar,
  type LocationInfo,
} from "@/services/prayerApi";
import { autoMethodFor } from "@/constants/prayerMethod";
import { mergeAppSettings } from "@/utils/appSettingsStorage";

interface PrayerTimesData {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  [key: string]: string;
}

interface DateData {
  readable: string;
  hijri: { date: string; [key: string]: any };
}

interface WorshipHistory {
  [date: string]: number[];
}

interface WorshipState {
  prayerTimes: PrayerTimesData | null;
  prayerDate: DateData | null;
  worshipHistory: WorshipHistory;
  asmaulHusna: any[];
  qiblaAngle?: number;
  lastKnownLocation?: { lat: number; lng: number };
  lastFetchDate?: string;
  locationName?: string | null;
  countryCode?: string | null;
  resolvedCalculationMethod?: number;
}

interface RefreshResult {
  success: boolean;
  error?: string;
  /** İzin kalıcı reddedilmiş: yalnızca sistem ayarlarından açılabilir. */
  needsSettings?: boolean;
}

interface WorshipContextType {
  worshipState: WorshipState;
  loading: boolean;
  loadPrayerTimes: (
    method?: number,
    coords?: { lat: number; lng: number },
  ) => Promise<boolean>;
  refreshLocation: (method?: number) => Promise<RefreshResult>;
  loadAsmaulHusna: (language?: string) => Promise<void>;
  toggleWorship: (date: string, prayerId: number) => Promise<void>;
  markRangeWorship: (dates: string[]) => Promise<void>;
  clearRangeWorship: (dates: string[]) => Promise<void>;
  markVakitRange: (vakitId: number, dates: string[]) => Promise<void>;
  clearVakitRange: (vakitId: number, dates: string[]) => Promise<void>;
  updateWorshipState: (updates: Partial<WorshipState>) => Promise<void>;
}

const DEFAULT_WORSHIP_STATE: WorshipState = {
  prayerTimes: null,
  prayerDate: null,
  worshipHistory: {},
  asmaulHusna: [],
  qiblaAngle: undefined,
  lastKnownLocation: undefined,
  lastFetchDate: undefined,
  locationName: null,
  countryCode: null,
  resolvedCalculationMethod: undefined,
};

const GPS_TIMEOUT_MS = 15000;

const finiteOr = (value: unknown, fallback: number): number =>
  value != null && Number.isFinite(Number(value)) ? Number(value) : fallback;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Zaman aşımı")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Cihaz konumu. "Konum Doğruluğu" kapalıysa Google'ın izin penceresi yerine
 * doğrudan GPS kullanılır; o pencere reddedilince hem konum alınamıyor hem de
 * her denemede yeniden açılıyordu. Pencere yalnızca konum tümüyle kapalıyken ve
 * kullanıcı kendisi istediğinde gösterilir.
 */
async function readPosition(userInitiated: boolean): Promise<{ lat: number; lng: number }> {
  const provider = await Location.getProviderStatusAsync().catch(() => null);
  const servicesOn = provider?.locationServicesEnabled ?? true;
  const gpsOnly = Platform.OS === "android" && provider?.networkAvailable === false;
  const { coords } = await withTimeout(
    Location.getCurrentPositionAsync({
      accuracy: gpsOnly ? Location.Accuracy.High : Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: userInitiated && !servicesOn,
    }),
    GPS_TIMEOUT_MS,
  );
  return { lat: coords.latitude, lng: coords.longitude };
}

/** Sistemin bildiği son konum (yeni ölçüm yapmaz). */
async function readLastPosition(): Promise<{ lat: number; lng: number } | undefined> {
  const last = await Location.getLastKnownPositionAsync().catch(() => null);
  return last ? { lat: last.coords.latitude, lng: last.coords.longitude } : undefined;
}

/** GPS konumu; izin yoksa ya da GPS yanıt vermezse bilinen son konum. */
async function getCoords(
  lastKnown?: { lat: number; lng: number },
): Promise<{ lat: number; lng: number } | undefined> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return lastKnown;
    return await readPosition(false);
  } catch {
    return (await readLastPosition()) ?? lastKnown;
  }
}

const WorshipContext = createContext<WorshipContextType>({
  worshipState: DEFAULT_WORSHIP_STATE,
  loading: true,
  loadPrayerTimes: async () => false,
  refreshLocation: async () => ({ success: false }),
  loadAsmaulHusna: async () => {},
  toggleWorship: async () => {},
  markRangeWorship: async () => {},
  clearRangeWorship: async () => {},
  markVakitRange: async () => {},
  clearVakitRange: async () => {},
  updateWorshipState: async () => {},
});

export const WorshipProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { ready: authReady, userId: authUserId, storageUserId } = useAuth();
  const [worshipState, setWorshipState] = useState<WorshipState>(
    DEFAULT_WORSHIP_STATE,
  );
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  // Bellekteki namaz geçmişinin sahibi; null = henüz yüklenmedi.
  const [historyOwner, setHistoryOwner] = useState<string | null>(null);
  const loading = !settingsLoaded || historyOwner !== storageUserId;

  // State'in her zaman güncel kopyası: kaydetme/senkronizasyon gibi yan etkiler
  // setState güncelleyicisinin içinde değil, buradan hesaplanan değerle yapılır.
  const stateRef = useRef<WorshipState>(DEFAULT_WORSHIP_STATE);
  const historyOwnerRef = useRef<string | null>(null);
  const applyState = useCallback((updates: Partial<WorshipState>) => {
    stateRef.current = { ...stateRef.current, ...updates };
    setWorshipState(stateRef.current);
  }, []);

  // Namaz geçmişini değiştirmenin tek yolu: bellek + depo + widget.
  const persistHistory = useCallback(
    (updater: (prevHistory: WorshipHistory) => WorshipHistory) => {
      const owner = historyOwnerRef.current;
      if (!owner) return;
      const nextHistory = updater(stateRef.current.worshipHistory);
      applyState({ worshipHistory: nextHistory });
      AsyncStorage.setItem(worshipKey(owner), JSON.stringify(nextHistory)).catch(
        (e) => console.error("Namaz takibi kaydedilemedi:", e),
      );
      syncPrayerTrackingWindow(nextHistory).catch(() => {});
    },
    [applyState],
  );

  // Widget'tan yapılan işaretlemeleri geçmişe işle. Native taraf okunanları
  // sildiği için yalnızca geçmiş yüklendikten SONRA çağrılmalıdır.
  const applyWidgetUpdates = useCallback(async () => {
    if (!historyOwnerRef.current) return;
    try {
      const pending = await getPendingTrackingUpdates();
      if (pending.length === 0) return;
      persistHistory((prevHistory) => {
        const history = { ...prevHistory };
        for (const { date, prayerId, done } of pending) {
          const rest = (history[date] ?? []).filter((id) => id !== prayerId);
          history[date] = done ? [...rest, prayerId] : rest;
        }
        return history;
      });
    } catch (e) {
      if (__DEV__) console.log("Widget güncellemeleri alınamadı", e);
    }
  }, [persistHistory]);

  const updateWorshipState = useCallback(
    async (updates: Partial<WorshipState>) => {
      const { worshipHistory, asmaulHusna, ...settingsFields } = updates;
      if (asmaulHusna) applyState({ asmaulHusna });
      if (worshipHistory) persistHistory(() => worshipHistory);
      if (Object.keys(settingsFields).length === 0) return;
      applyState(settingsFields);
      await mergeAppSettings(settingsFields).catch((error) =>
        console.error("İbadet verileri kaydedilemedi:", error),
      );
    },
    [applyState, persistHistory],
  );

  // Kullanılacak hesaplama yöntemini çöz:
  //  • method açıkça verildiyse onu kullan (manuel seçim).
  //  • değilse ayarlara bak: otomatik mod açıksa konumdan (ülke kodu/ad) türet,
  //    türetilemezse kayıtlı yönteme düş; otomatik kapalıysa kayıtlı yöntemi kullan.
  const resolveCalcMethod = useCallback(
    async (
      method?: number,
      info?: { countryCode?: string | null; locationName?: string | null },
    ): Promise<number> => {
      if (method != null) return method;
      try {
        const stored = await AsyncStorage.getItem("app_settings");
        const parsed = stored ? JSON.parse(stored) : null;
        const fallback = finiteOr(parsed?.calculationMethod, 13);
        if (!(parsed?.calculationMethodAuto ?? true)) return fallback;
        return autoMethodFor(info ?? {}) ?? fallback;
      } catch {
        return 13;
      }
    },
    [],
  );

  // Aynı anda birden çok istek (açılış + konum takibi + yöntem değişimi)
  // çalışabilir; yalnızca en son başlatılanın sonucu yazılır.
  const requestIdRef = useRef(0);

  const loadPrayerTimes = useCallback(
    async (
      method?: number,
      coords?: { lat: number; lng: number },
    ): Promise<boolean> => {
      const requestId = ++requestIdRef.current;
      const isStale = () => requestId !== requestIdRef.current;
      try {
        const previous = stateRef.current;
        const place = coords ?? (await getCoords(previous.lastKnownLocation));
        if (!place) return false;
        // Daha yeni bir istek başladıysa sonucu o yazar.
        if (isStale()) return true;

        // Konum adı: aynı yerdeysek yeniden sorma. Servis yanıt vermezse yakın
        // çevrede eski adı koru, uzaktaysak yanlış şehir göstermektense boş bırak.
        const moved = previous.lastKnownLocation
          ? distanceKm(previous.lastKnownLocation, place)
          : Infinity;
        const known: LocationInfo = {
          name: previous.locationName ?? null,
          countryCode: previous.countryCode ?? null,
        };
        let info = known;
        if (moved > 1 || !known.name || !known.countryCode) {
          const fresh = await fetchLocationInfo(place.lat, place.lng);
          const nearby = moved < 25;
          info = {
            name: fresh.name ?? (nearby ? known.name : null),
            countryCode: fresh.countryCode ?? (nearby ? known.countryCode : null),
          };
        }

        const resolvedMethod = await resolveCalcMethod(method, {
          countryCode: info.countryCode,
          locationName: info.name,
        });

        const [fetched, qibla, calendar] = await Promise.all([
          fetchPrayerTimes(place.lat, place.lng, resolvedMethod).catch(() => null),
          moved < 1 && previous.qiblaAngle !== undefined
            ? previous.qiblaAngle
            : fetchQiblaAngle(place.lat, place.lng),
          getPrayerCalendar(place.lat, place.lng, resolvedMethod).catch(() => null),
        ]);
        // İnternet yoksa cihazdaki ~3 aylık takvimden devam et.
        const today =
          fetched ?? (await getCachedToday(place.lat, place.lng, resolvedMethod));
        if (isStale()) return true;
        if (!today) return false;

        const updates: Partial<WorshipState> = {
          prayerTimes: today.timings,
          prayerDate: today.date,
          lastKnownLocation: place,
          lastFetchDate: new Date().toDateString(),
          locationName: info.name,
          countryCode: info.countryCode,
          resolvedCalculationMethod: resolvedMethod,
        };
        if (qibla !== undefined) updates.qiblaAngle = qibla;
        await updateWorshipState(updates);
        // Native (widget + kalıcı bildirim + alarmlar) için TEK veri yazımı.
        updatePrayerWidget(
          today.timings,
          info.name,
          {
            readable: today.date?.readable ?? null,
            hijri: today.date?.hijri?.date ?? null,
          },
          {
            latitude: place.lat,
            longitude: place.lng,
            calculationMethod: resolvedMethod,
            schedule: calendar,
          },
        ).catch(() => {});
        onPrayerTimesLoaded(today.timings).catch(() => {});
        return true;
      } catch (e) {
        if (__DEV__) console.log("Namaz vakitleri yüklenemedi:", e);
        return false;
      }
    },
    [resolveCalcMethod, updateWorshipState],
  );

  // Kayıtlı vakitleri yükle (kullanıcıdan bağımsız, bir kez)
  useEffect(() => {
    const loadStoredTimes = async () => {
      try {
        const raw = await AsyncStorage.getItem("app_settings");
        const parsed = raw ? JSON.parse(raw) : {};
        const location = parsed.lastKnownLocation;
        const method = finiteOr(
          parsed.resolvedCalculationMethod,
          finiteOr(parsed.calculationMethod, 13),
        );
        let prayerTimes = parsed.prayerTimes || null;
        let prayerDate = parsed.prayerDate || null;
        // Kayıt önceki bir güne aitse, ağ yanıtını beklemeden takvim
        // önbelleğindeki bugünün vakitlerini göster.
        if (location && parsed.lastFetchDate !== new Date().toDateString()) {
          const today = await getCachedToday(location.lat, location.lng, method);
          if (today) {
            prayerTimes = today.timings;
            prayerDate = today.date;
          }
        }
        // Bu sırada taze vakit geldiyse üzerine yazma.
        if (!stateRef.current.prayerTimes) {
          applyState({
            prayerTimes,
            prayerDate,
            qiblaAngle: parsed.qiblaAngle,
            lastKnownLocation: location,
            lastFetchDate: parsed.lastFetchDate,
            locationName: parsed.locationName ?? null,
            countryCode: parsed.countryCode ?? null,
            resolvedCalculationMethod: parsed.resolvedCalculationMethod,
          });
          if (prayerTimes) {
            updatePrayerWidget(
              prayerTimes,
              parsed.locationName ?? null,
              {
                readable: prayerDate?.readable ?? null,
                hijri: prayerDate?.hijri?.date ?? null,
              },
              location
                ? {
                    latitude: location.lat,
                    longitude: location.lng,
                    calculationMethod: method,
                  }
                : undefined,
            ).catch(() => {});
            onPrayerTimesLoaded(prayerTimes).catch(() => {});
          }
        }
      } catch (e) {
        console.error("İbadet verileri yüklenemedi:", e);
      } finally {
        applyState({ asmaulHusna: localAsmaulHusna });
        setSettingsLoaded(true);
      }
    };
    loadStoredTimes();
  }, [applyState]);

  // Namaz geçmişini kullanıcıya göre yükle. Oturum okunmadan başlanmaz: aksi
  // hâlde widget işaretlemeleri "anonymous" geçmişine yazılıp kayboluyordu.
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const loadHistory = async () => {
      let history: WorshipHistory = {};
      try {
        await restoreIfNeverSynced(storageUserId, "worship");
        const raw = await AsyncStorage.getItem(worshipKey(storageUserId));
        history = raw ? JSON.parse(raw) : {};
      } catch (e) {
        console.error("Namaz takibi yüklenemedi:", e);
      }
      if (cancelled) return;
      historyOwnerRef.current = storageUserId;
      applyState({ worshipHistory: history });
      setHistoryOwner(storageUserId);
      await applyWidgetUpdates();
      syncPrayerTrackingWindow(stateRef.current.worshipHistory).catch(() => {});
    };
    loadHistory();

    return () => {
      cancelled = true;
      historyOwnerRef.current = null;
      setHistoryOwner(null);
      applyState({ worshipHistory: {} });
    };
  }, [authReady, storageUserId, applyState, applyWidgetUpdates]);

  // Uygulama öne gelince: widget işaretlemelerini al, gün değiştiyse yenile.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      applyWidgetUpdates();
      const { lastFetchDate } = stateRef.current;
      if (lastFetchDate && lastFetchDate !== new Date().toDateString()) {
        loadPrayerTimes();
      }
    });
    return () => subscription.remove();
  }, [applyWidgetUpdates, loadPrayerTimes]);

  // Konum takibi (1 km değişim) — yalnızca giriş yapılmışken ve uygulama öndeyken.
  // İzin burada İSTENMEZ (loadPrayerTimes ister); verilmişse takip başlar.
  useEffect(() => {
    if (!authUserId) return;
    let subscription: Location.LocationSubscription | null = null;
    // Her başlat/durdur çağrısı önceki yarım kalmış başlatmayı geçersiz kılar.
    let generation = 0;

    const stopTracking = () => {
      generation++;
      subscription?.remove();
      subscription = null;
    };

    const startTracking = async () => {
      stopTracking();
      const current = generation;
      try {
        const { granted } = await Location.getForegroundPermissionsAsync();
        if (!granted || current !== generation) return;
        const next = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 1000,
            mayShowUserSettingsDialog: false,
          },
          ({ coords }) => {
            const place = { lat: coords.latitude, lng: coords.longitude };
            const { lastKnownLocation, lastFetchDate } = stateRef.current;
            // Takip her açılışta mevcut konumu bildirir; yer ve gün aynıysa
            // vakitler zaten güncel, ağa çıkma.
            if (
              lastKnownLocation &&
              lastFetchDate === new Date().toDateString() &&
              distanceKm(lastKnownLocation, place) < 1
            )
              return;
            loadPrayerTimes(undefined, place);
          },
        );
        if (current !== generation) next.remove();
        else subscription = next;
      } catch (e) {
        if (__DEV__) console.log("Konum takibi başlatılamadı:", e);
      }
    };

    if (AppState.currentState === "active") startTracking();
    const appSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") startTracking();
      else stopTracking();
    });

    return () => {
      appSub.remove();
      stopTracking();
    };
  }, [authUserId, loadPrayerTimes]);

  // Tek vakit toggle
  const toggleWorship = useCallback(
    async (date: string, prayerId: number) => {
      persistHistory((prevHistory) => {
        const currentHistory = { ...prevHistory };
        const dayData = currentHistory[date] || [];
        const newDayData = dayData.includes(prayerId)
          ? dayData.filter((id) => id !== prayerId)
          : [...dayData, prayerId];
        return { ...currentHistory, [date]: newDayData };
      });
    },
    [persistHistory],
  );

  // Verilen günlerin tümünü 5 vakit olarak işaretle
  const markRangeWorship = useCallback(
    async (dates: string[]) => {
      persistHistory((prevHistory) => {
        const h = { ...prevHistory };
        dates.forEach((d) => {
          h[d] = [0, 1, 2, 3, 4];
        });
        return h;
      });
    },
    [persistHistory],
  );

  // Verilen günlerin tümünü temizle
  const clearRangeWorship = useCallback(
    async (dates: string[]) => {
      persistHistory((prevHistory) => {
        const h = { ...prevHistory };
        dates.forEach((d) => {
          delete h[d];
        });
        return h;
      });
    },
    [persistHistory],
  );

  // Belirli bir vakiti verilen günlerin tümüne işaretle
  const markVakitRange = useCallback(
    async (vakitId: number, dates: string[]) => {
      persistHistory((prevHistory) => {
        const h = { ...prevHistory };
        dates.forEach((d) => {
          const arr = [...(h[d] || [])];
          if (!arr.includes(vakitId)) arr.push(vakitId);
          h[d] = arr;
        });
        return h;
      });
    },
    [persistHistory],
  );

  // Belirli bir vakiti verilen günlerin tümünden kaldır
  const clearVakitRange = useCallback(
    async (vakitId: number, dates: string[]) => {
      persistHistory((prevHistory) => {
        const h = { ...prevHistory };
        dates.forEach((d) => {
          const arr = [...(h[d] || [])];
          const idx = arr.indexOf(vakitId);
          if (idx >= 0) arr.splice(idx, 1);
          h[d] = arr;
        });
        return h;
      });
    },
    [persistHistory],
  );

  const loadAsmaulHusna = useCallback(
    async (_language = "tr") => {
      if (stateRef.current.asmaulHusna.length > 0) return;
      applyState({ asmaulHusna: localAsmaulHusna });
    },
    [applyState],
  );

  // GPS'den taze konum çekip tüm bağımlı verileri güncelle.
  // Not: yöntem parametresi artık zorlanmaz; hesaplama yöntemi loadPrayerTimes
  // içinde (otomatik mod açıksa konuma göre, değilse kayıtlı yönteme göre) çözülür.
  const refreshLocation = useCallback(
    async (_method?: number): Promise<RefreshResult> => {
      let place: { lat: number; lng: number };
      try {
        const { granted, canAskAgain } =
          await Location.requestForegroundPermissionsAsync();
        if (!granted) {
          return {
            success: false,
            error: "Konum izni verilmedi. Ayarlardan izin verebilirsiniz.",
            needsSettings: !canAskAgain,
          };
        }
        place = await readPosition(true).catch(async (error) => {
          const last = await readLastPosition();
          if (last) return last;
          throw error;
        });
      } catch (e) {
        if (__DEV__) console.log("Konum güncellenemedi:", e);
        return {
          success: false,
          error: "Konum alınamadı. GPS'in açık olduğundan emin olun.",
        };
      }
      return (await loadPrayerTimes(undefined, place))
        ? { success: true }
        : {
            success: false,
            error: "Vakitler alınamadı. İnternet bağlantınızı kontrol edin.",
          };
    },
    [loadPrayerTimes],
  );

  const contextValue = useMemo(
    () => ({
      worshipState,
      loading,
      loadPrayerTimes,
      refreshLocation,
      loadAsmaulHusna,
      toggleWorship,
      markRangeWorship,
      clearRangeWorship,
      markVakitRange,
      clearVakitRange,
      updateWorshipState,
    }),
    [
      worshipState,
      loading,
      loadPrayerTimes,
      refreshLocation,
      loadAsmaulHusna,
      toggleWorship,
      markRangeWorship,
      clearRangeWorship,
      markVakitRange,
      clearVakitRange,
      updateWorshipState,
    ],
  );

  return (
    <WorshipContext.Provider value={contextValue}>
      {children}
    </WorshipContext.Provider>
  );
};

export const useWorship = () => useContext(WorshipContext);
