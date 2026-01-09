import IconSymbol from "@/components/IconSymbol";
import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Progress from "react-native-progress";
// AlAdhan API fetch fonksiyonu (Aynen korundu)
async function fetchPrayerTimes(lat: number, lng: number, method = 13) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${method}`;
  const resp = await fetch(url);
  const data = await resp.json();

  if (!data || !data.data || !data.data.timings)
    throw new Error("Namaz vakitleri alınamadı");
  return data.data.timings;
}

// Görünüm için veri haritası (Türkçe isimler ve ikonlar)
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
  const [loading, setLoading] = useState(true);
  const [times, setTimes] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0); // 0.0 ile 1.0 arası değer tutar
  const [timeValue, setTimeValue] = useState<any>({});
  const [timeLeft, setTimeLeft] = useState("00:00:00"); // Geri sayım state'i
  useEffect(() => {
    if (!times) return; // Veri gelmediyse işlem yapma

    const now = new Date();
    const formatliSaat = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    // String karşılaştırması "14:05" > "12:00" şeklinde sorunsuz çalışır
    if (formatliSaat >= times.Fajr && formatliSaat < times.Sunrise) {
      console.log("Vakit: İmsak - Güneş arası");
      setTimeValue({
        current: "Fajr",
        next: "Sunrise",
        nextTime: times.Sunrise,
      });
    } else if (formatliSaat >= times.Sunrise && formatliSaat < times.Dhuhr) {
      console.log("Vakit: Güneş - Öğle arası");
      setTimeValue({
        current: "Sunrise",
        next: "Dhuhr",
        nextTime: times.Dhuhr,
      });
    } else if (formatliSaat >= times.Dhuhr && formatliSaat < times.Asr) {
      console.log("Vakit: Öğle - İkindi arası");
      setTimeValue({ current: "Dhuhr", next: "Asr", nextTime: times.Asr });
    } else if (formatliSaat >= times.Asr && formatliSaat < times.Maghrib) {
      console.log("Vakit: İkindi - Akşam arası");
      setTimeValue({
        current: "Asr",
        next: "Maghrib",
        nextTime: times.Maghrib,
      });
    } else if (formatliSaat >= times.Maghrib && formatliSaat < times.Isha) {
      console.log("Vakit: Akşam - Yatsı arası");
      setTimeValue({ current: "Maghrib", next: "Isha", nextTime: times.Isha });
    } else {
      // Burası YATSI sonrası ve İMSAK öncesidir (Gece yarısını kapsar)
      // Örn: Saat 23:00 (Yatsıdan büyük) VEYA Saat 04:00 (İmsaktan küçük)
      console.log("Vakit: Yatsı - İmsak arası");
      setTimeValue({ current: "Isha", next: "Fajr", nextTime: times.Fajr });
    }
  }, [times]); // Sadece 'times' değiştiğinde veya bileşen yüklendiğinde çalışır

  const calculateTimeLeft = (targetTimeStr) => {
    if (!targetTimeStr) return "00:00:00";

    const now = new Date();
    const [targetHour, targetMinute] = targetTimeStr.split(":").map(Number);

    // Hedef zamanı bugünün tarihiyle oluşturuyoruz
    let targetDate = new Date();
    targetDate.setHours(targetHour, targetMinute, 0, 0);

    // Eğer hedef zaman şu andan gerideyse, demek ki hedef yarın demektir (Örn: Şu an 23:00, Hedef 05:00)
    if (targetDate < now) {
      targetDate.setDate(targetDate.getDate() + 1);
    }

    const diff = targetDate.getTime() - now.getTime();

    // Fark negatifse (süre dolduysa) sıfırla
    if (diff <= 0) return "00:00:00";

    // Milisaniyeyi Saat, Dakika, Saniyeye çevirme
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    // 00:00:00 formatı (padStart ile)
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const calculateProgress = (startTimeStr, endTimeStr) => {
    if (!startTimeStr || !endTimeStr) return 0;

    const now = new Date();

    // Saat stringlerini (HH:MM) parçala
    const [startH, startM] = startTimeStr.split(":").map(Number);
    const [endH, endM] = endTimeStr.split(":").map(Number);

    // Tarih objelerini oluştur
    let startDate = new Date();
    startDate.setHours(startH, startM, 0, 0);

    let endDate = new Date();
    endDate.setHours(endH, endM, 0, 0);

    // Vakit Gece Yarısını Geçiyorsa (Örn: Yatsı 20:00 -> İmsak 05:00)
    // Eğer Bitiş saati Başlangıçtan küçükse, Bitiş yarındır.
    if (endDate < startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    // Kritik Düzeltme: Eğer şu anki saat, başlangıç saatinden küçükse
    // (Örn: Saat 01:00, Yatsı başlangıcı dündü), startDate'i bir gün geri al.
    if (now < startDate) {
      startDate.setDate(startDate.getDate() - 1);
      endDate.setDate(endDate.getDate() - 1); // endDate zaten +1 yapılmıştı, nötrledik veya ayarladık
    }

    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedDuration = now.getTime() - startDate.getTime();

    // Bölme işlemi (0-1 arası sonuç)
    let percent = elapsedDuration / totalDuration;

    // Sınırları koru (0'dan küçük veya 1'den büyük olmasın)
    if (percent < 0) percent = 0;
    if (percent > 1) percent = 1;

    return percent;
  };
  useEffect(() => {
    // Eğer gerekli veriler yoksa başlatma
    if (!timeValue.nextTime || !timeValue.current || !times) return;

    const timer = setInterval(() => {
      // 1. Kalan Süre Metni (Mevcut kodun)
      const left = calculateTimeLeft(timeValue.nextTime);
      setTimeLeft(left);

      // 2. Progress Bar Hesabı (YENİ EKLENEN KISIM)
      // Şu anki vaktin başlama saatini alıyoruz: times[timeValue.current]
      const currentPrayerStartTime = times[timeValue.current];
      const nextPrayerStartTime = timeValue.nextTime;

      const prog = calculateProgress(
        currentPrayerStartTime,
        nextPrayerStartTime
      );
      setProgress(prog + 0.5);
      console.log("Güncellenen Progress:", prog + 0.5);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeValue, times]); // Dependency array'e 'times' ve 'timeValue' eklendi
  const loadTimes = async () => {
    try {
      setLoading(true);
      setError(null);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Konum izni verilmedi");

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const fetchedTimes = await fetchPrayerTimes(latitude, longitude);
      setTimes(fetchedTimes);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTimes();
  }, []);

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

  return (
    <View style={styles.container}>
      {/* Üst Bilgi Alanı */}
      <View style={{ marginBottom: 10 }}>
        <Progress.Bar
          progress={progress}
          width={null} // Genişlik (null verilirse tam genişlik olur)
          height={5} // Yükseklik
          color="#41ffc0c5" // Doluluk rengi (Yeşil)
          unfilledColor="#475569" // Boş kısım rengi (Açık gri)
          borderColor="transparent" // Çerçeve rengi
          borderRadius={5} // Kenar yuvarlaklığı
          animated={true}
          animationType="timing"
        />
      </View>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>ŞU AN</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <IconSymbol
              family={
                PRAYER_MAPPING.find((item) => item.key === timeValue.current)
                  ?.family || "..."
              }
              name={
                PRAYER_MAPPING.find((item) => item.key === timeValue.current)
                  ?.icon || "..."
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
            {" "}
            {PRAYER_MAPPING.find((item) => item.key === timeValue.next)
              ?.label || "..."}{" "}
            - KALAN SÜRE
          </Text>
          <Text style={styles.countdown}>{timeLeft}</Text>
        </View>
      </View>

      {/* Zaman Çizelgesi */}
      <View style={styles.timelineWrapper}>
        {/* Arkadaki Çizgi */}
        <View style={styles.timelineLine} />

        {/* Kaydırılabilir İkon ve Saatler */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {times &&
            PRAYER_MAPPING.map((item, index) => {
              const isActiveCurrent = item.key === timeValue.current;
              const isActiveNext = item.key === timeValue.next;
              const timeValue1 = times[item.key];

              return (
                <View key={item.key} style={styles.itemContainer}>
                  {/* İkon Yuvarlağı */}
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

                  {/* Yazılar */}
                  <Text
                    style={[styles.label, isActiveCurrent && styles.activeText]}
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
  );
};

export default PrayerTimes;

const styles = StyleSheet.create({
  centerContainer: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1e293b",
  },
  container: {
    overflow: "hidden",
    backgroundColor: "#1e293b", // Koyu lacivert arka plan
    borderRadius: 40,
    margin: 10,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,

      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10, // Android için gölge
  },

  // Header Stilleri
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 0,
    paddingHorizontal: 20,
  },
  headerLabel: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1,
    marginBottom: 4,
  },
  currentPrayerTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  countdown: {
    color: "#41ffc0c5", // Yeşil renk
    fontSize: 32,
    fontWeight: "300",
    fontVariant: ["tabular-nums"], // Sayıların titrememesi için
  },

  // Timeline Stilleri
  timelineWrapper: {
    position: "relative",
    height: 120, // Yeterli yükseklik
    justifyContent: "center",
  },
  timelineLine: {
    position: "absolute",
    top: 35, // İkonların ortasından geçecek şekilde ayarlandı
    left: 20,
    right: 20,
    height: 5,
    backgroundColor: "#334155", // Çizgi rengi
    zIndex: 0,
  },
  scrollContent: {
    alignItems: "center",
    paddingHorizontal: 10,
  },
  itemContainer: {
    alignItems: "center",
    marginHorizontal: 15, // Öğeler arası boşluk
    zIndex: 1,
    width: 30,
  },

  // İkon Stilleri
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1e293b", // Arka planla aynı renk (çizgiyi kesmek için)
    borderWidth: 5,
    borderColor: "#475569",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  activeIconCircle: {
    borderColor: "#10b98156", // Aktif yeşil çerçeve
    backgroundColor: "#1e293b", // İçi dolu yeşil (veya resimdeki gibi glow efekti için shadow eklenebilir)
    shadowColor: "#10b981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.2 }],
    shadowRadius: 10,
    elevation: 20, // Android için glow
  },
  nextActiveIconCircle: {
    borderColor: "#41ffc0c5", // Aktif yeşil çerçeve
    backgroundColor: "#1e293b", // İçi dolu yeşil (veya resimdeki gibi glow efekti için shadow eklenebilir)
    shadowColor: "#41ffc0c5",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    transform: [{ scale: 1.1 }],
    shadowRadius: 10,
    elevation: 20, // Android için glow
  },
  // Metin Stilleri
  label: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "bold",
    marginBottom: 4,
  },
  timeText: {
    fontSize: 12,
    color: "#94a3b8",
  },
  activeText: {
    color: "#fff", // Aktif olunca beyaz/parlak
    fontWeight: "bold",
  },
});
