import IconSymbol from "@/components/IconSymbol";
import * as Location from "expo-location";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Progress from "react-native-progress";
import { useAppSettings } from "../../context/AppProvider";

// --- TİP TANIMLAMALARI ---
interface PrayerTimesData {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  [key: string]: string;
}

interface TimeValue {
  current: string;
  next: string;
  nextTime: string;
}

interface DateData {
  readable: string;
  hijri: {
    date: string;
    // Gerekirse diğer hijri alanları eklenebilir
    [key: string]: any;
  };
}

// --- SABİTLER VE YARDIMCI FONKSİYONLAR ---

// AlAdhan API fetch fonksiyonu
async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  const data = await resp.json();

  if (!data || !data.data || !data.data.timings)
    throw new Error("Namaz vakitleri alınamadı");
  return data.data;
}

const PRAYER_MAPPING = [
  {
    key: "Fajr",
    label: "İMSAK",
    icon: "moon-outline",
    family: "Ionicons",
    size: 16,
  },
  {
    key: "Sunrise",
    label: "GÜNEŞ",
    icon: "sunrise",
    family: "Feather",
    size: 16,
  },
  {
    key: "Dhuhr",
    label: "ÖĞLE",
    icon: "white-balance-sunny",
    family: "MaterialCommunityIcons",
    size: 16,
  },
  {
    key: "Asr",
    label: "İKİNDİ",
    icon: "weather-sunset",
    family: "MaterialCommunityIcons",
    size: 16,
  },
  {
    key: "Maghrib",
    label: "AKŞAM",
    icon: "sunset",
    family: "Feather",
    size: 16,
  },
  { key: "Isha", label: "YATSI", icon: "moon", family: "Ionicons", size: 16 },
];

const PrayerTimes = () => {
  const { settings } = useAppSettings();

  const [loading, setLoading] = useState(true);
  const [times, setTimes] = useState<PrayerTimesData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<DateData | null>(null);

  // timeValue başlangıçta boş olabilir
  const [timeValue, setTimeValue] = useState<TimeValue>({
    current: "",
    next: "",
    nextTime: "",
  });
  const [timeLeft, setTimeLeft] = useState("00:00:00");
  const [progress, setProgress] = useState(0);

  // Anlık referans tutmak için (useEffect kapanlarında stale state sorununu önlemek için)
  const timeValueRef = useRef(timeValue);

  // timeValue state'i değişince ref'i güncelle
  useEffect(() => {
    timeValueRef.current = timeValue;
  }, [timeValue]);

  // --- ANA MANTIK: HANGİ VAKİTTEYİZ? ---
  // Bu fonksiyonu useEffect dışına aldık ki her saniye kontrol edebilelim.
  const getCurrentPeriod = (
    currentTimes: PrayerTimesData
  ): TimeValue | null => {
    if (!currentTimes) return null;

    const now = new Date();
    const formatliSaat = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    if (
      formatliSaat >= currentTimes.Fajr &&
      formatliSaat < currentTimes.Sunrise
    ) {
      return {
        current: "Fajr",
        next: "Sunrise",
        nextTime: currentTimes.Sunrise,
      };
    } else if (
      formatliSaat >= currentTimes.Sunrise &&
      formatliSaat < currentTimes.Dhuhr
    ) {
      return {
        current: "Sunrise",
        next: "Dhuhr",
        nextTime: currentTimes.Dhuhr,
      };
    } else if (
      formatliSaat >= currentTimes.Dhuhr &&
      formatliSaat < currentTimes.Asr
    ) {
      return { current: "Dhuhr", next: "Asr", nextTime: currentTimes.Asr };
    } else if (
      formatliSaat >= currentTimes.Asr &&
      formatliSaat < currentTimes.Maghrib
    ) {
      return {
        current: "Asr",
        next: "Maghrib",
        nextTime: currentTimes.Maghrib,
      };
    } else if (
      formatliSaat >= currentTimes.Maghrib &&
      formatliSaat < currentTimes.Isha
    ) {
      return { current: "Maghrib", next: "Isha", nextTime: currentTimes.Isha };
    } else {
      // Yatsı - İmsak arası (Gece yarısı geçişi)
      return { current: "Isha", next: "Fajr", nextTime: currentTimes.Fajr };
    }
  };

  const calculateTimeLeft = (targetTimeStr: string) => {
    if (!targetTimeStr) return "00:00:00";

    const now = new Date();
    const [targetHour, targetMinute] = targetTimeStr.split(":").map(Number);
    let targetDate = new Date();
    targetDate.setHours(targetHour, targetMinute, 0, 0);

    // Eğer hedef saat şu andan küçükse VE şu anki vakit Yatsı ise hedef yarın demektir.
    // Ancak basit kıyaslama bazen yanıltır, o yüzden period kontrolüyle yapmak daha güvenlidir.
    // Burada timeValueRef.current.current kontrolü yaparak Yatsı'daysak ve hedef İmsak ise +1 gün ekle diyoruz.
    if (targetDate < now && timeValueRef.current.current === "Isha") {
      targetDate.setDate(targetDate.getDate() + 1);
    }
    // Diğer durumlarda (örn: saat 10:00, hedef 13:00) normal işlem yapılır.
    // Eğer saat 13:01 olduysa ve hedef hala 13:00 ise (period güncellenmediyse) negatif çıkar,
    // bu durumda period güncelleme mantığı devreye girmeli (aşağıdaki useEffect'te).

    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return "00:00:00";

    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const calculateProgress = (startTimeStr: string, endTimeStr: string) => {
    if (!startTimeStr || !endTimeStr) return 0;

    const now = new Date();
    const [startH, startM] = startTimeStr.split(":").map(Number);
    const [endH, endM] = endTimeStr.split(":").map(Number);

    let startDate = new Date();
    startDate.setHours(startH, startM, 0, 0);

    let endDate = new Date();
    endDate.setHours(endH, endM, 0, 0);

    // Gece yarısı geçişi (Yatsı -> İmsak)
    if (endDate < startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    // Eğer şu an startDate'den küçükse (örn: Gece 01:00, Yatsı dündü)
    if (now < startDate) {
      startDate.setDate(startDate.getDate() - 1);
      endDate.setDate(endDate.getDate() - 1);
    }

    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedDuration = now.getTime() - startDate.getTime();
    let percent = elapsedDuration / totalDuration;

    if (percent < 0) percent = 0;
    if (percent > 1) percent = 1;
    return percent;
  };

  // --- TIMER EFFECT ---
  useEffect(() => {
    if (!times) return;

    // İlk açılışta periodu belirle
    const initialPeriod = getCurrentPeriod(times);
    if (initialPeriod) setTimeValue(initialPeriod);

    const timer = setInterval(() => {
      // 1. Her saniye "Hangi vakitteyiz?" kontrolü yap (DÜZELTME BURADA)
      const newPeriod = getCurrentPeriod(times);

      if (newPeriod) {
        // Eğer vakit değiştiyse (örn: Öğle -> İkindi olduysa) state'i güncelle
        // timeValueRef.current kullanarak closure sorununu aşıyoruz
        if (newPeriod.current !== timeValueRef.current.current) {
          console.log(
            `Vakit değişti: ${timeValueRef.current.current} -> ${newPeriod.current}`
          );
          setTimeValue(newPeriod);
        }

        // 2. Geri sayım ve Progress hesapla (Güncel period ile)
        // Not: Burada newPeriod kullanıyoruz ki anlık doğru veriyi alalım
        const left = calculateTimeLeft(newPeriod.nextTime);
        setTimeLeft(left);

        const currentPrayerStartTime = times[newPeriod.current];
        const nextPrayerStartTime = newPeriod.nextTime;
        const prog = calculateProgress(
          currentPrayerStartTime,
          nextPrayerStartTime
        );
        setProgress(prog);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [times]);

  // --- VERİ YÜKLEME ---
  const loadTimes = async () => {
    try {
      setLoading(true);
      setError(null);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Konum izni verilmedi");

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      const fetchedTimes = await fetchPrayerTimes(
        latitude,
        longitude,
        settings.calculationMethod
      );
      setTimes(fetchedTimes.timings);
      setDate(fetchedTimes.date);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimes();
  }, [settings.calculationMethod]);

  if (loading)
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );

  if (error)
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: "red" }}>Hata: {error}</Text>
        <Button title="Tekrar dene" onPress={loadTimes} />
      </View>
    );

  // Veri henüz oturmadıysa
  if (!timeValue.current) return null;

  return (
    <View>
      <View style={styles.container}>
        {/* Progress Bar */}
        <View style={{ marginBottom: 10 }}>
          <Progress.Bar
            progress={progress}
            width={null}
            height={5}
            color="#41ffc0c5"
            unfilledColor="#475569"
            borderColor="transparent"
            borderRadius={5}
            animated={true}
            animationType="timing"
          />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-around",
                alignItems: "center",
                marginBottom: 5,
                gap: 5,
              }}
            >
              <Text style={styles.headerLabel}>ŞU AN</Text>
              <View
                style={{
                  alignItems: "center",
                  backgroundColor: "#41ffc034",
                  paddingVertical: 1,
                  paddingHorizontal: 3,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: "#41ffc0c5",
                }}
              >
                <Text style={{ color: "#41ffc0c5", fontSize: 10 }}>
                  {date?.readable}
                </Text>
              </View>
              <View
                style={{
                  alignItems: "center",
                  backgroundColor: "#41ffc034",
                  paddingVertical: 1,
                  paddingHorizontal: 3,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: "#41ffc0c5",
                }}
              >
                <Text style={{ color: "white", fontSize: 10 }}>
                  {date?.hijri.date}
                </Text>
              </View>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <IconSymbol
                family={
                  (PRAYER_MAPPING.find((item) => item.key === timeValue.current)
                    ?.family as any) || "Ionicons"
                }
                name={
                  (PRAYER_MAPPING.find((item) => item.key === timeValue.current)
                    ?.icon as any) || "help"
                }
                size={20}
                color="#41ffc0c5"
              />
              <Text style={styles.currentPrayerTitle}>
                {PRAYER_MAPPING.find((item) => item.key === timeValue.current)
                  ?.label || "..."}
              </Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.headerLabel}>
              {PRAYER_MAPPING.find((item) => item.key === timeValue.next)
                ?.label || "..."}{" "}
              - KALAN SÜRE
            </Text>
            <Text style={styles.countdown}>{timeLeft}</Text>
          </View>
        </View>

        {/* Zaman Çizelgesi */}
        <View style={styles.timelineWrapper}>
          <View style={styles.timelineLine} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {times &&
              PRAYER_MAPPING.map((item) => {
                const isActiveCurrent = item.key === timeValue.current;
                const isActiveNext = item.key === timeValue.next;
                const timeValue1 = times[item.key];

                return (
                  <View key={item.key} style={styles.itemContainer}>
                    <View
                      style={[
                        styles.iconCircle,
                        isActiveCurrent && styles.activeIconCircle,
                        isActiveNext && styles.nextActiveIconCircle,
                      ]}
                    >
                      <IconSymbol
                        family={item.family as any}
                        name={item.icon as any}
                        size={item.size as 20}
                        color={
                          isActiveCurrent
                            ? "#ffffffff"
                            : isActiveNext
                            ? "#41ffc0c5"
                            : "#64748b"
                        }
                      />
                    </View>

                    <Text
                      style={[
                        styles.label,
                        isActiveCurrent && styles.activeText,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[
                        styles.timeText,
                        isActiveCurrent && styles.activeText,
                      ]}
                    >
                      {timeValue1}
                    </Text>
                  </View>
                );
              })}
          </ScrollView>
        </View>
      </View>
    </View>
  );
};

export default PrayerTimes;

const styles = StyleSheet.create({
  centerContainer: {
    overflow: "hidden",
    backgroundColor: "#1e293b",
    borderRadius: 40,
    marginHorizontal: 10,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
    paddingTop: 0,
  },
  container: {
    overflow: "hidden",
    backgroundColor: "#1e293b",
    borderRadius: 40,
    marginHorizontal: 10,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
    paddingTop: 0,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 0,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  headerLabel: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1,
  },
  currentPrayerTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  countdown: {
    color: "#41ffc0c5",
    fontSize: 32,
    fontWeight: "300",
    fontVariant: ["tabular-nums"],
  },
  timelineWrapper: {
    position: "relative",
    height: 120,
    justifyContent: "center",
  },
  timelineLine: {
    position: "absolute",
    top: 35,
    left: 20,
    right: 20,
    height: 5,
    backgroundColor: "#334155",
    zIndex: 0,
  },
  scrollContent: {
    alignItems: "center",
    paddingHorizontal: 10,
  },
  itemContainer: {
    alignItems: "center",
    marginHorizontal: 15,
    zIndex: 1,
    width: 30,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1e293b",
    borderWidth: 5,
    borderColor: "#475569",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  activeIconCircle: {
    borderColor: "#10b98156",
    backgroundColor: "#1e293b",
    shadowColor: "#10b981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.1 }],
    shadowRadius: 10,
    elevation: 20,
  },
  nextActiveIconCircle: {
    borderColor: "#41ffc0c5",
    backgroundColor: "#1e293b",
    shadowColor: "#41ffc0c5",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.1 }],
    shadowRadius: 10,
    elevation: 20,
  },
  label: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "bold",
    marginBottom: 4,
  },
  timeText: {
    fontSize: 12,
    color: "#41ffc0c5",
  },
  activeText: {
    fontSize: 12,
    color: "#fff",
    //fontWeight: "bold",
  },
});
