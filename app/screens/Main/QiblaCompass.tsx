import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import {
  Feather,
  FontAwesome6,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import { Magnetometer } from "expo-sensors";
import React, { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSettings } from "../../../context/SettingsContext";
import { useWorship } from "../../../context/WorshipContext";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

const CompassTicks = memo(({ tickColor }: { tickColor: string }) => {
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
              backgroundColor: tickColor,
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
  const theme = useTheme();
  const { worshipState, refreshLocation } = useWorship();
  const { settingsState } = useSettings();

  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAligned, setIsAligned] = useState(false);
  const [normalizedHeading, setNormalizedHeading] = useState(0);

  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const isAlignedRef = useRef(false);
  const headingRef = useRef(0);
  const lastTargetValue = useRef(0);
  const animationRef = useRef<any>(null); // ✅ Animasyon ref
  const qiblaAngleRef = useRef(worshipState.qiblaAngle || 0); // ✅ Closure sorununu önle
  const lastHeadingUpdateRef = useRef(0); // ✅ Throttle için

  // qiblaAngle değiştiğinde ref'i güncelle
  useEffect(() => {
    qiblaAngleRef.current = worshipState.qiblaAngle || 0;
  }, [worshipState.qiblaAngle]);

  useEffect(() => {
    _initCompass();
    return () => _unsubscribe();
  }, []);

  const _initCompass = async () => {
    try {
      if (worshipState.qiblaAngle) {
        setLoading(false);
        _subscribe();
      } else {
        const result = await refreshLocation(settingsState.calculationMethod);
        if (result.success) {
          _subscribe();
        } else {
          setError(result.error || "Konum alınamadı.");
        }
        setLoading(false);
      }
    } catch (err) {
      setError("Bir hata oluştu.");
      setLoading(false);
    }
  };

  const _subscribe = () => {
    Magnetometer.setUpdateInterval(100); // ✅ 100ms yeterli
    setSubscription(Magnetometer.addListener(_handleMagnetometerData));
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
    if (animationRef.current) animationRef.current.stop();
  };

  // ✅ Magnetometer ile doğru açı hesabı
  const _handleMagnetometerData = (data: any) => {
    // Manyetometre verisinden kuzey açısı
    let angle = Math.atan2(data.x, data.y) * (180 / Math.PI);
    angle = (360 - angle) % 360; // Kuzey = 0°, saat yönü pozitif

    // Low-pass filter (titreme engelleme)
    const alpha = 0.15;
    let diff = angle - smoothedAngle.current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    smoothedAngle.current = smoothedAngle.current + alpha * diff;
    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    // Hizalama kontrolü — ref ile closure sorunu yok
    const qibla = qiblaAngleRef.current;
    let alignmentDiff = Math.abs(smoothedAngle.current - qibla);
    if (alignmentDiff > 180) alignmentDiff = 360 - alignmentDiff;
    const isAlignedNow = alignmentDiff < 5;

    if (isAlignedNow !== isAlignedRef.current) {
      isAlignedRef.current = isAlignedNow;
      setIsAligned(isAlignedNow);
    }

    // Heading display'i 200ms throttle ile güncelle
    const now = Date.now();
    if (now - lastHeadingUpdateRef.current > 200) {
      lastHeadingUpdateRef.current = now;
      setNormalizedHeading(smoothedAngle.current);
    }

    // En kısa yol animasyonu (sıçrama yok)
    let targetRotation = -smoothedAngle.current;
    let rotationDiff = targetRotation - (lastTargetValue.current % 360);
    if (rotationDiff > 180) rotationDiff -= 360;
    if (rotationDiff < -180) rotationDiff += 360;
    lastTargetValue.current += rotationDiff;

    // ✅ Önceki animasyonu durdur — kasma/çakışma yok
    if (animationRef.current) animationRef.current.stop();
    animationRef.current = Animated.timing(compassAnim, {
      toValue: lastTargetValue.current,
      duration: 150,
      useNativeDriver: true,
    });
    animationRef.current.start();
  };

  const handleRecalibrate = async () => {
    _unsubscribe();
    smoothedAngle.current = 0;
    lastTargetValue.current = 0;
    compassAnim.setValue(0);
    setLoading(true);
    await refreshLocation(settingsState.calculationMethod);
    await _initCompass();
    Alert.alert(
      "Pusula Sıfırlandı",
      "En doğru sonuç için telefonunuzu havada '8' çizecek şekilde hareket ettirin.",
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.ui.level1 }]}>
        <LinearGradient
          colors={["#000000e0", "#000000bd", "#00000080", theme.ui.level1 as any]}
          style={styles.background}
        />
        <ActivityIndicator size="large" color={theme.success} />
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level1, marginTop: 10, textAlign: "center" }}
        >
          Pusula Hazırlanıyor, lütfen telefonu zemine düz tutun.{"\n"}
          Manyetik sensörün doğru çalışması için metal nesnelerden uzak tutun.
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.ui.level1 }]}>
        <Text allowFontScaling={false} style={{ color: theme.error }}>
          {error}
        </Text>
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
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <LinearGradient
        colors={[
          isAligned ? "#23ff7780" : `${theme.ui.level1}E0`,
          `${theme.ui.level1}BD`,
          `${theme.ui.level1}80`,
          theme.ui.level1 as any,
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
              color={theme.accent}
            />
          </TouchableOpacity>
          <Text allowFontScaling={false} style={styles.title}>
            Kıble Pusulası
          </Text>
          <TouchableOpacity onPress={handleRecalibrate}>
            <MaterialCommunityIcons
              name="compass-rose"
              size={32}
              color={theme.accent}
            />
          </TouchableOpacity>
        </View>

        <Text
          allowFontScaling={false}
          style={[
            styles.subtitle,
            { color: isAligned ? theme.success : theme.text.level3 },
          ]}
        >
          Kıble Açısı: {worshipState.qiblaAngle?.toFixed(1) ?? "..."}°
        </Text>
        <Text
          allowFontScaling={false}
          style={[
            styles.subtitle,
            { color: isAligned ? theme.success : theme.text.level3 },
          ]}
        >
          Telefon Açısı: {normalizedHeading.toFixed(1)}°
        </Text>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: isAligned ? "#10b981" : "#334155" },
          ]}
        >
          <Text allowFontScaling={false} style={styles.statusText}>
            {isAligned
              ? "HİZALANDI"
              : (() => {
                  const qibla = worshipState.qiblaAngle;
                  if (qibla == null) return "...";
                  let diff = normalizedHeading - qibla;
                  if (diff > 180) diff -= 360;
                  if (diff < -180) diff += 360;
                  return diff > 0 ? "Sola Dönün" : "Sağa Dönün";
                })()}
          </Text>
        </View>

        {/* Konum chip'i */}
        {worshipState.locationName ? (
          <View style={styles.locationChip}>
            <MaterialCommunityIcons name="map-marker" size={12} color="#94a3b8" />
            <Text allowFontScaling={false} style={styles.locationChipText} numberOfLines={1}>
              {worshipState.locationName}
            </Text>
          </View>
        ) : (
          <View style={[styles.locationChip, { opacity: 0.5 }]}>
            <MaterialCommunityIcons name="map-marker-off-outline" size={12} color="#94a3b8" />
            <Text allowFontScaling={false} style={styles.locationChipText}>
              Konum alınıyor...
            </Text>
          </View>
        )}
      </View>

      <View style={styles.compassContainer}>
        <Animated.View style={[styles.compassCard, rotateStyle]}>
          <View style={styles.cardInner}>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.northText]}
            >
              N
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.eastText]}
            >
              E
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.southText]}
            >
              S
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.westText]}
            >
              W
            </Text>
            <CompassTicks tickColor={theme.text.level5} />
            <View style={styles.crossHairVer} />
            <View style={styles.crossHairHor} />
            <View style={[styles.qiblaPointerContainer, qiblaRotation]}>
              <View style={styles.kaabaIconContainer}>
                <FontAwesome6
                  name="arrow-up"
                  size={40}
                  color={isAligned ? theme.success : theme.brand.gold}
                />
                <View
                  style={[
                    styles.arrowLine,
                    { backgroundColor: isAligned ? theme.success : theme.brand.gold },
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
            color={isAligned ? theme.success : theme.brand.gold}
          />
          <MaterialIcons
            name="keyboard-arrow-down"
            size={24}
            color={isAligned ? theme.success : theme.brand.gold}
          />
        </View>
      </View>

      <Text allowFontScaling={false} style={styles.instruction}>
        Telefonunuzu yere paralel tutun ve oku hizalayın.{"\n"}
        Metal nesnelerden ve güçlü manyetik alanlardan uzak tutun.
      </Text>

      <TouchableOpacity
        style={[styles.recalibrateButton, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level4 }]}
        onPress={handleRecalibrate}
      >
        <Feather name="refresh-cw" size={18} color={theme.success} />
        <Text allowFontScaling={false} style={[styles.recalibrateText, { color: theme.success }]}>
          Pusulayı Yeniden Başlat
        </Text>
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
    backgroundColor: "#1d2c50",
  },
  centerContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  header: { alignItems: "center", gap: 5 },
  title: { color: "white", fontSize: 28, fontWeight: "bold" },
  subtitle: { color: "#94a3b8", fontSize: 16 },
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
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  directionText: {
    position: "absolute",
    fontSize: 18,
    fontWeight: "bold",
    color: "#64748b", // overridden individually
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
  kaabaIconContainer: { marginTop: 15, alignItems: "center" },
  arrowLine: { width: 4, height: 30, borderRadius: 2 },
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
  recalibrateText: { color: "#10b981", fontSize: 13, fontWeight: "600" },

  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    maxWidth: 260,
  },
  locationChipText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "500",
  },
});
