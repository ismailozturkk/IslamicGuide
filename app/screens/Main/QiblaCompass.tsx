import IconSymbol from "@/components/IconSymbol";
import {
  Feather,
  FontAwesome6,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import { DeviceMotion } from "expo-sensors";
import React, { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSettings } from "../../../context/SettingsContext"; // settingsState'e ihtiyacınız olursa
import { useWorship } from "../../../context/WorshipContext";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

// Performans için çizgileri memoize ediyoruz
const CompassTicks = memo(() => {
  return (
    <>
      {Array.from({ length: 120 }).map((_, i) => {
        const angle = (360 / 120) * i;
        const isMajor = i % 10 === 0;

        return (
          <View
            key={i}
            style={{
              position: "absolute",
              width: isMajor ? 2 : 1,
              height: isMajor ? 25 : 10,
              backgroundColor: "#94a3b8",
              transform: [
                { rotate: `${angle}deg` },
                { translateY: -(COMPASS_SIZE / 2) + 5 },
              ],
            }}
          />
        );
      })}
    </>
  );
});

const QiblaCompass = () => {
  // Context'ten ayarları çekiyoruz
  const { worshipState, updateWorshipState } = useWorship();
  const { settingsState } = useSettings(); // Genel ayarlar için, eğer gerekirse

  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Hizalama durumu (Görsel geri bildirim için)
  const [isAligned, setIsAligned] = useState(false);
  const [normalizedHeading, setNormalizedHeading] = useState(0);

  // --- ANIMASYON DEĞERLERİ ---
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const isAlignedRef = useRef(false);
  const headingRef = useRef(0);
  const lastTargetValue = useRef(0); // Animasyonun sıçramasını önlemek için kümülatif değer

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

      if (worshipState.qiblaAngle) {
        setLoading(false);
        _subscribe();
        fetchQiblaDirection(latitude, longitude);
      } else if (!worshipState.qiblaAngle) {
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
        `http://api.aladhan.com/v1/qibla/${lat}/${lng}`,
      );
      const json = await response.json();
      if (json.data && json.data.direction) {
        await updateWorshipState({
          qiblaAngle: json.data.direction,
          lastKnownLocation: { lat, lng },
        });
      }
    } catch (error) {
      console.log("API Hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecalibrate = async () => {
    _unsubscribe();
    smoothedAngle.current = 0;
    lastTargetValue.current = 0;
    compassAnim.setValue(0);

    // Sensörü ve konumu yeniden başlat
    await _initCompass();

    Alert.alert(
      "Pusula Sıfırlandı",
      "En doğru sonuç için telefonunuzu havada '8' çizecek şekilde hareket ettirin ve metal nesnelerden uzak tutun.",
    );
  };

  const _subscribe = () => {
    DeviceMotion.setUpdateInterval(60);
    setSubscription(DeviceMotion.addListener(_handleMotionData));
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const _handleMotionData = (data: any) => {
    if (!data.rotation) return;

    // DeviceMotion radyan cinsinden alpha (Z ekseni) verir.
    // alpha: 0 (Kuzey), saat yönünün tersine artar.
    let angle = data.rotation.alpha * (180 / Math.PI);

    // Bazı cihazlarda yönü düzeltmek gerekebilir
    if (angle < 0) angle += 360;

    // --- LOW-PASS FILTER (TİTREME ENGELLEME) ---
    const alpha = 0.15; // 0.1 ile 0.2 arası en idealidir
    let diff = angle - smoothedAngle.current;

    // 360 derece geçişlerindeki sıçramayı düzelt
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    smoothedAngle.current = smoothedAngle.current + alpha * diff;

    // Değeri 0-360 arasına normalize et
    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    Animated.timing(compassAnim, {
      toValue: -smoothedAngle.current,
      duration: 60, // Sensör intervali ile aynı (daha akıcı)
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // HİZALAMA KONTROLÜ
    const normalized = smoothedAngle.current; // Cihazın yönü
    const qibla = worshipState.qiblaAngle || 0; // Kıble yönü

    let alignmentDiff = Math.abs(normalized - qibla);
    if (alignmentDiff > 180) alignmentDiff = 360 - alignmentDiff;

    const isAlignedNow = alignmentDiff < 5; // 5 derece tolerans

    // Titremeyi önlemek için sadece tam sayı değiştiğinde state güncelle
    const roundedHeading = Math.round(normalized);
    if (roundedHeading !== headingRef.current) {
      headingRef.current = roundedHeading;
      setNormalizedHeading(normalized);
    }

    if (isAlignedNow !== isAlignedRef.current) {
      isAlignedRef.current = isAlignedNow;
      setIsAligned(isAlignedNow);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <LinearGradient
          // Background Linear Gradient
          colors={["#000000e0", "#000000bd", "#00000080", "#0F172A"]}
          style={styles.background}
        />
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={{ color: "white", marginTop: 10, textAlign: "center" }}>
          Pusula Hazırlanıyor lütfen telefonu zemine düz tutun...{"\n"}{" "}
          Telefonunuzun manyetik sensörünün doğru çalışması için çevresinde
          güçlü manyetik alanlar olmadığından ve doğru çalıştığından emin olun.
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
          inputRange: [0, 1],
          outputRange: ["0deg", "1deg"],
        }),
      },
    ],
  };

  const qiblaRotation = {
    transform: [{ rotate: `${worshipState.qiblaAngle || 0}deg` }],
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        // Background Linear Gradient
        colors={[
          isAligned ? "#23ff77" : "#000000e0",
          "#000000bd",
          "#00000080",
          "#0F172A",
        ]}
        style={styles.background}
      />
      <View style={styles.header}>
        <View
          style={{
            width: "90%",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            paddingHorizontal: 5,
          }}
        >
          <TouchableOpacity onPress={router.back}>
            <IconSymbol
              family="MaterialCommunityIcons"
              name="keyboard-backspace"
              size={28}
              color="#23447cff"
            />
          </TouchableOpacity>
          <Text style={styles.title}>Kıble Pusulası</Text>
          <TouchableOpacity onPress={handleRecalibrate}>
            <MaterialCommunityIcons
              name="compass-rose"
              size={32}
              color="#23447cff"
            />
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>
          Kıble Açısı:
          {worshipState.qiblaAngle ? worshipState.qiblaAngle.toFixed(1) : "..."}
          °
        </Text>
        <Text style={styles.subtitle}>
          Telefon Açısı:
          {normalizedHeading ? normalizedHeading.toFixed(1) : "..."}°
        </Text>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: isAligned ? "#10b981" : "#334155" },
          ]}
        >
          <Text style={styles.statusText}>
            {isAligned // Cihaz yönü ve Kıble açısına göre hizalama kontrolü
              ? "HİZALANDI"
              : (() => {
                  const qibla = worshipState.qiblaAngle;
                  if (qibla === undefined || qibla === null) return "...";

                  let diff = normalizedHeading - qibla;
                  // En kısa dönüş yönünü hesaplamak için 360 derece düzeltmesi
                  if (diff > 180) diff -= 360;
                  if (diff < -180) diff += 360;

                  return diff > 0 ? "Sola Dönün" : "Sağa Dönün";
                })()}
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
            <CompassTicks />

            <View style={styles.crossHairVer} />
            <View style={styles.crossHairHor} />

            <View style={[styles.qiblaPointerContainer, qiblaRotation]}>
              <View style={styles.kaabaIconContainer}>
                <FontAwesome6
                  name="arrow-up"
                  size={40}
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
          <FontAwesome6
            name="kaaba"
            size={32}
            color={isAligned ? "#10b981" : "#fbbf24"}
          />
          <MaterialIcons
            name="keyboard-arrow-down"
            size={24}
            color={isAligned ? "#10b981" : "#fbbf24"}
          />
        </View>
      </View>

      <Text style={styles.instruction}>
        Telefonunuzu yere paralel tutun ve oku hizalayın.{"\n"} Telefonunuzun
        manyetik sensörünün doğru çalışması için çevresinde güçlü manyetik
        alanlar olmadığından ve doğru çalıştığından emin olun.
      </Text>

      <TouchableOpacity
        style={styles.recalibrateButton}
        onPress={handleRecalibrate}
      >
        <Feather name="refresh-cw" size={18} color="#10b981" />
        <Text style={styles.recalibrateText}>Pusulayı Yeniden Başlat</Text>
      </TouchableOpacity>
    </View>
  );
};

export default QiblaCompass;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-around",
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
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
    borderWidth: 1,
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
    width: "100%",
    height: "100%",
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 0,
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
  northText: { top: 20, color: "#f87171" },
  southText: { bottom: 20 },
  eastText: { right: 20 },
  westText: { left: 20 },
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
    marginTop: 15,
    alignItems: "center",
  },
  arrowLine: {
    width: 4,
    height: 30,
    borderRadius: 2,
  },
  fixedIndicator: {
    position: "absolute",
    top: -80,
    zIndex: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#fff",
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  instruction: {
    color: "#64748b",
    textAlign: "center",
    width: "80%",
    fontSize: 12,
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  recalibrateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1e293b",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  recalibrateText: {
    color: "#10b981",
    fontSize: 13,
    fontWeight: "600",
  },
});
