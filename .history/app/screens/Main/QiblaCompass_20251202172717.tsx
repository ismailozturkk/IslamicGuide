import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { Magnetometer } from "expo-sensors";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAppConfig } from "../../AppProvider";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

const QiblaCompass = () => {
  // Context'ten ayarları çekiyoruz
  const { settings, updateSetting } = useAppConfig();

  const [subscription, setSubscription] = useState<any>(null);
  // Anlık değerleri Animated ile yöneteceğiz, state ile değil.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAligned, setIsAligned] = useState(false);

  const [normalizedHeading, setNormalizedHeading] = useState(0);
  // --- ANIMASYON DEĞERLERİ ---
  // Pusulanın dönüşü için Animated Value
  const compassAnim = useRef(new Animated.Value(0)).current;
  // Manyetometreden gelen ham veriyi tutmak için ref (titremeyi önlemek için)
  const lastHeading = useRef(0);

  useEffect(() => {
    _initCompass();
    return () => {
      _unsubscribe();
    };
  }, []);

  const _initCompass = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Konum izni gerekli.");
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Eğer context'te kayıtlı veri varsa ve konum çok değişmediyse onu kullan
      // (Basitlik için sadece veri var mı diye bakıyoruz, mesafe kontrolü de eklenebilir)
      if (settings.qiblaAngle) {
        // Context'te zaten varsa direkt sensörü başlat
        setLoading(false);
        _subscribe();

        // Arka planda yine de güncelleyebiliriz (isteğe bağlı)
        fetchQiblaDirection(latitude, longitude);
      } else {
        // Veri yoksa çek
        await fetchQiblaDirection(latitude, longitude);
        _subscribe();
      }
    } catch (err) {
      setError("Bir hata oluştu.");
      setLoading(false);
    }
  };

  const fetchQiblaDirection = async (lat: number, lng: number) => {
    try {
      const response = await fetch(
        `http://api.aladhan.com/v1/qibla/${lat}/${lng}`
      );
      const json = await response.json();
      if (json.data && json.data.direction) {
        // Context'e kaydet (Global State)
        await updateSetting("qiblaAngle", json.data.direction);
        await updateSetting("lastKnownLocation", { lat, lng });
      }
    } catch (error) {
      console.log("API Hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  const _subscribe = () => {
    // Güncelleme sıklığını artırıp animasyonla yumuşatacağız (örn: 60ms)
    Magnetometer.setUpdateInterval(600);
    setSubscription(
      Magnetometer.addListener((data) => {
        _handleMagnetometerData(data);
      })
    );
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const _handleMagnetometerData = (data: any) => {
    let { x, y } = data;
    // Radyan -> Derece
    let angle = Math.atan2(y, x) * (180 / Math.PI);

    // Açıyı 0-360 arasına sabitle
    angle = angle - 90;
    if (angle < 0) {
      angle += 360;
    }

    // --- YUMUŞATMA VE 360 DÖNGÜSÜ MANTIĞI ---
    // Sorun: 359° -> 1° geçişinde pusula 360 derece ters dönmemeli.
    // Çözüm: En kısa yolu bul.

    let newHeading = Math.round(angle);
    const currentHeading = lastHeading.current;

    // Açı farkı
    let delta = newHeading - currentHeading;

    // Eğer fark 180'den büyükse (örn: 350 -> 10 = fark -340), 360 ekle/çıkar
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    // Yeni hedef açı (Sürekli artan/azalan bir sayı olabilir, modülo kullanmadan)
    const targetHeading = currentHeading + delta;
    lastHeading.current = targetHeading;

    // Animasyonu Başlat
    // Ters yöne çevirmek için (360 - angle) mantığını UI tarafında (interpolate) yapacağız
    // veya burada negatife çevirebiliriz. Pusula kuzeyi göstereceği için:
    // Telefon sağa (artı açı) dönerse, pusula resmi sola (eksi açı) dönmeli.

    Animated.timing(compassAnim, {
      toValue: -targetHeading, // TERS YÖN (Kuzey sabit kalsın diye)
      duration: 100, // Sensör hızıyla eşleşmeli veya biraz yavaş olmalı
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // HİZALAMA KONTROLÜ
    // (targetHeading sürekli artabildiği için modülo alıyoruz)
    const normalizedHeading = ((targetHeading % 360) + 360) % 360;
    // Context'ten gelen qibla açısı
    const qibla = settings.qiblaAngle || 0;

    const diff = Math.abs(normalizedHeading - qibla);
    const isAlignedNow = diff < 5 || diff > 355; // 5 derece tolerans

    if (isAlignedNow && !isAligned) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setNormalizedHeading(normalizedHeading);
    setIsAligned(isAlignedNow);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={{ color: "white", marginTop: 10 }}>
          Pusula Hazırlanıyor...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={{ color: "red" }}>{error}</Text>
      </View>
    );
  }

  // Animasyon için interpolasyon (Gerekirse)
  // Şu an doğrudan açıyı veriyoruz, spin interpolation gerek yok çünkü logic içinde hallettik.
  const rotateStyle = {
    transform: [
      {
        rotate: compassAnim.interpolate({
          inputRange: [0, 360],
          outputRange: ["0deg", "360deg"], // Basit mapleme
        }),
      },
    ],
  };

  // Kıble Oku Dönüşü (Statik)
  const qiblaRotation = {
    transform: [{ rotate: `${settings.qiblaAngle || 0}deg` }],
  };
  console.log("Qibla Angle:", settings.qiblaAngle);
  return (
    <View style={styles.container}>
      {/* Üst Bilgi */}
      <View style={styles.header}>
        <Text style={styles.title}>Kıble Pusulası</Text>
        <Text style={styles.subtitle}>
          Kıble Açısı:{" "}
          {settings.qiblaAngle ? settings.qiblaAngle.toFixed(1) : "..."}°
        </Text>
        <Text style={styles.subtitle}>
          Telefon Açısı:{" "}
          {normalizedHeading ? normalizedHeading.toFixed(1) : "..."}°
        </Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: isAligned ? "#10b981" : "#334155" },
          ]}
        >
          <Text style={styles.statusText}>
            {isAligned ? "HİZALANDI" : "KABEYİ ARAYIN"}
          </Text>
        </View>
      </View>

      {/* Pusula Alanı */}
      <View style={styles.compassContainer}>
        {/* 1. Dönen Pusula Kartı (Animated View oldu) */}
        <Animated.View style={[styles.compassCard, rotateStyle]}>
          <View style={styles.cardInner}>
            <Text style={[styles.directionText, styles.northText]}>N</Text>
            <Text style={[styles.directionText, styles.eastText]}>E</Text>
            <Text style={[styles.directionText, styles.southText]}>S</Text>
            <Text style={[styles.directionText, styles.westText]}>W</Text>

            <View style={styles.crossHairVer} />
            <View style={styles.crossHairHor} />

            {/* 2. Kıble Oku (Kartın içinde, sabit açıda durur) */}
            <View style={[styles.qiblaPointerContainer, qiblaRotation]}>
              <View style={styles.kaabaIconContainer}>
                <FontAwesome5
                  name="kaaba"
                  size={24}
                  color={isAligned ? "#10b981" : "#fbbf24"}
                />
                <View
                  style={[
                    styles.arrowLine,
                    { backgroundColor: isAligned ? "#10b981" : "#fbbf24" },
                  ]}
                />
              </View>
            </View>
          </View>
        </Animated.View>

        {/* 3. Sabit Telefon Göstergesi */}
        <View style={styles.fixedIndicator}>
          <MaterialCommunityIcons
            name="arrow-up-thick"
            size={40}
            color="white"
          />
        </View>
      </View>

      <Text style={styles.instruction}>
        Telefonunuzu yere paralel tutun ve oku hizalayın.
      </Text>
    </View>
  );
};

export default QiblaCompass;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: 50,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    gap: 5,
  },
  title: {
    color: "white",
    fontSize: 28,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 16,
  },
  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 10,
  },
  statusText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 12,
    letterSpacing: 1,
  },
  compassContainer: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  compassCard: {
    width: "100%",
    height: "100%",
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 4,
    borderColor: "#334155",
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  cardInner: {
    width: "90%",
    height: "90%",
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 2,
    borderColor: "#475569",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  directionText: {
    position: "absolute",
    fontSize: 18,
    fontWeight: "bold",
    color: "#64748b",
  },
  northText: { top: 10, color: "#f87171" },
  southText: { bottom: 10 },
  eastText: { right: 15 },
  westText: { left: 15 },
  crossHairVer: {
    position: "absolute",
    width: 1,
    height: "100%",
    backgroundColor: "#334155",
    opacity: 0.5,
  },
  crossHairHor: {
    position: "absolute",
    width: "100%",
    height: 1,
    backgroundColor: "#334155",
    opacity: 0.5,
  },
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start",
    alignItems: "center",
    zIndex: 10,
  },
  kaabaIconContainer: {
    marginTop: 25,
    alignItems: "center",
  },
  arrowLine: {
    width: 4,
    height: 30,
    borderRadius: 2,
    marginTop: 5,
  },
  fixedIndicator: {
    position: "absolute",
    top: -40,
    zIndex: 20,
    shadowColor: "#fff",
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  instruction: {
    color: "#64748b",
    textAlign: "center",
    width: "80%",
    fontSize: 14,
  },
});
