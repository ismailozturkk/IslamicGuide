import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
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
import { useAppConfig } from "../../../context/AppProvider";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

const QiblaCompass = () => {
  // Context'ten ayarları çekiyoruz
  const { settings, updateSetting } = useAppConfig();

  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Hizalama durumu (Görsel geri bildirim için)
  const [isAligned, setIsAligned] = useState(false);
  const [normalizedHeading, setNormalizedHeading] = useState(0);

  // --- ANIMASYON DEĞERLERİ ---
  const compassAnim = useRef(new Animated.Value(0)).current;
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

      if (settings.qiblaAngle) {
        setLoading(false);
        _subscribe();
        fetchQiblaDirection(latitude, longitude);
      } else {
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
    Magnetometer.setUpdateInterval(60);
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

    // --- YUMUŞATMA MANTIĞI ---
    let newHeading = Math.round(angle);
    const currentHeading = lastHeading.current;

    let delta = newHeading - currentHeading;

    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const targetHeading = currentHeading + delta;
    lastHeading.current = targetHeading;

    Animated.timing(compassAnim, {
      toValue: -targetHeading,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // HİZALAMA KONTROLÜ
    const normalized = ((targetHeading % 360) + 360) % 360;
    const qibla = settings.qiblaAngle || 0;

    const diff = Math.abs(normalized - qibla);
    const isAlignedNow = diff < 5 || diff > 355; // 5 derece tolerans

    // Titreşim kaldırıldı, sadece state güncelliyoruz
    setNormalizedHeading(normalized);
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

  const rotateStyle = {
    transform: [
      {
        rotate: compassAnim.interpolate({
          inputRange: [0, 360],
          outputRange: ["0deg", "360deg"],
        }),
      },
    ],
  };

  const qiblaRotation = {
    transform: [{ rotate: `${settings.qiblaAngle || 0}deg` }],
  };

  return (
    <View style={styles.container}>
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

      <View style={styles.compassContainer}>
        <Animated.View style={[styles.compassCard, rotateStyle]}>
          <View style={styles.cardInner}>
            <Text style={[styles.directionText, styles.northText]}>N</Text>
            <Text style={[styles.directionText, styles.eastText]}>E</Text>
            <Text style={[styles.directionText, styles.southText]}>S</Text>
            <Text style={[styles.directionText, styles.westText]}>W</Text>

            <View style={styles.crossHairVer} />
            <View style={styles.crossHairHor} />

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
