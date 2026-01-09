import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { Magnetometer } from "expo-sensors";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

const QiblaCompass = () => {
  const [subscription, setSubscription] = useState<any>(null);
  const [magnetometer, setMagnetometer] = useState(0); // Telefonun Kuzeyden sapması
  const [qiblaDirection, setQiblaDirection] = useState(0); // API'den gelen Kıble açısı
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAligned, setIsAligned] = useState(false); // Kıble bulundu mu?

  useEffect(() => {
    _initCompass();
    return () => {
      _unsubscribe();
    };
  }, []);

  const _initCompass = async () => {
    try {
      // 1. Konum İzni ve Verisi
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Konum izni gerekli.");
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // 2. Kıble Açısını API'den Çek
      await fetchQiblaDirection(latitude, longitude);

      // 3. Sensörü Başlat
      _subscribe();
    } catch (err) {
      setError("Bir hata oluştu.");
      setLoading(false);
    }
  };

  const fetchQiblaDirection = async (lat: number, lng: number) => {
    try {
      // AlAdhan API çağrısı
      const response = await fetch(
        `http://api.aladhan.com/v1/qibla/${lat}/${lng}`
      );
      const json = await response.json();
      if (json.data && json.data.direction) {
        setQiblaDirection(json.data.direction);
      }
    } catch (error) {
      console.log("API Hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  const _subscribe = () => {
    Magnetometer.setUpdateInterval(1000);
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
    // Açıyı hesapla (radyan -> derece)
    let angle = Math.atan2(y, x) * (180 / Math.PI);

    // Açıyı 0-360 arasına sabitle
    angle = angle - 90; // Pusula düzeltmesi
    if (angle < 0) {
      angle += 360;
    }

    // Magnetometer değerini güncelle (Düzgünleştirme yapılabilir)
    setMagnetometer(Math.round(angle));
  };

  // Kıble hizalama kontrolü
  useEffect(() => {
    // Telefonun baktığı yön (magnetometer) ile Kıble açısı (qiblaDirection) arasındaki fark
    // Ancak görselde pusulayı ters çevirdiğimiz için mantık şudur:
    // Telefonun tepesi (0 derece) tam kıbleye (qiblaDirection) denk geldiğinde hizalanmış oluruz.
    // Bu yüzden pusula açısı ile kıble açısı arasındaki farka bakıyoruz.

    const diff = Math.abs(magnetometer - qiblaDirection);
    const isAlignedNow = diff < 5 || diff > 355; // 5 derece tolerans

    if (isAlignedNow && !isAligned) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setIsAligned(isAlignedNow);
  }, [magnetometer, qiblaDirection]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={{ color: "white", marginTop: 10 }}>
          Pusula Kalibre Ediliyor...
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

  return (
    <View style={styles.container}>
      {/* Üst Bilgi */}
      <View style={styles.header}>
        <Text style={styles.title}>Kıble Pusulası</Text>
        <Text style={styles.subtitle}>
          Kıble Açısı: {qiblaDirection.toFixed(1)}°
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
        {/* 1. Dönen Pusula Kartı (Kuzeyi hep yukarıda tutmak için ters çeviriyoruz) */}
        <View
          style={[
            styles.compassCard,
            {
              transform: [{ rotate: `${360 - magnetometer}deg` }],
            },
          ]}
        >
          {/* Pusula Arka Plan Çizgileri */}
          <View style={styles.cardInner}>
            {/* Yön Harfleri */}
            <Text style={[styles.directionText, styles.northText]}>N</Text>
            <Text style={[styles.directionText, styles.eastText]}>E</Text>
            <Text style={[styles.directionText, styles.southText]}>S</Text>
            <Text style={[styles.directionText, styles.westText]}>W</Text>

            {/* Küçük Çentikler */}
            <View style={styles.crossHairVer} />
            <View style={styles.crossHairHor} />

            {/* 2. Kıble Oku (Pusula kartının içinde sabit bir açıda durur) */}
            {/* Bu ok, Kuzey'e göre `qiblaDirection` kadar sağda olmalı */}
            <View
              style={[
                styles.qiblaPointerContainer,
                { transform: [{ rotate: `${qiblaDirection}deg` }] },
              ]}
            >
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
        </View>

        {/* 3. Sabit Telefon Göstergesi (Ekranın ortasında sabit duran referans çizgisi) */}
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

  // Pusula Stilleri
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
    // Gölge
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
  northText: { top: 10, color: "#f87171" }, // Kuzey Kırmızı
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

  // Kıble Göstergesi
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start", // Üstten başlasın (Kuzey hizası)
    alignItems: "center",
    zIndex: 10,
  },
  kaabaIconContainer: {
    marginTop: 30, // Merkeze değil çembere yakın olsun
    alignItems: "center",
  },
  arrowLine: {
    width: 4,
    height: 30, // Merkeze doğru uzanan çizgi
    borderRadius: 2,
    marginTop: 5,
  },

  // Sabit Telefon Göstergesi
  fixedIndicator: {
    position: "absolute",
    top: -30,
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
