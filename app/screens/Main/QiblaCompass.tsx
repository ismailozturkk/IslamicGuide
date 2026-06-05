import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import {
  Feather,
  FontAwesome6,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { Magnetometer } from "expo-sensors";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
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
import { useSettings } from "../../../context/SettingsContext";
import { useWorship } from "../../../context/WorshipContext";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;
const SENSOR_UPDATE_INTERVAL_MS = 160;
const DISPLAY_UPDATE_INTERVAL_MS = 500;
const HEADING_DEADZONE_DEG = 1.0;

const normalizeDegrees = (value: number) => ((value % 360) + 360) % 360;

const shortestDegreeDiff = (from: number, to: number) => {
  let diff = to - from;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
};

const CompassTicks = memo(({ tickColor }: { tickColor: string }) => {
  return (
    <>
      {Array.from({ length: 72 }).map((_, i) => {
        const angle = (360 / 72) * i;
        const isMajor = i % 6 === 0;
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
CompassTicks.displayName = "CompassTicks";

const QiblaCompass = () => {
  const theme = useTheme();
  const { worshipState, refreshLocation } = useWorship();
  const { settingsState } = useSettings();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAligned, setIsAligned] = useState(false);
  const [normalizedHeading, setNormalizedHeading] = useState(0);

  const compassAnim = useRef(new Animated.Value(0)).current;
  const subscriptionRef = useRef<ReturnType<typeof Magnetometer.addListener> | null>(
    null,
  );
  const smoothedAngle = useRef(0);
  const hasHeadingRef = useRef(false);
  const isAlignedRef = useRef(false);
  const lastTargetValue = useRef(0);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  const qiblaAngleRef = useRef(worshipState.qiblaAngle || 0);
  const lastHeadingUpdateRef = useRef(0);
  const isScreenActiveRef = useRef(false);

  useEffect(() => {
    qiblaAngleRef.current = worshipState.qiblaAngle || 0;
  }, [worshipState.qiblaAngle]);

  const unsubscribe = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    animationRef.current?.stop();
    animationRef.current = null;
  }, []);

  const handleMagnetometerData = useCallback(
    (data: { x: number; y: number }) => {
      let angle = Math.atan2(data.x, data.y) * (180 / Math.PI);
      angle = normalizeDegrees(360 - angle);

      if (!hasHeadingRef.current) {
        hasHeadingRef.current = true;
        smoothedAngle.current = angle;
        lastTargetValue.current = -angle;
        compassAnim.setValue(lastTargetValue.current);
        setNormalizedHeading(angle);
        return;
      }

      const diff = shortestDegreeDiff(smoothedAngle.current, angle);
      const absDiff = Math.abs(diff);

      if (absDiff < HEADING_DEADZONE_DEG) return;

      const alpha = absDiff < 4 ? 0.08 : absDiff < 18 ? 0.16 : 0.28;
      smoothedAngle.current = normalizeDegrees(
        smoothedAngle.current + alpha * diff,
      );

      const alignmentDiff = Math.abs(
        shortestDegreeDiff(smoothedAngle.current, qiblaAngleRef.current),
      );
      const isAlignedNow = alignmentDiff < 5;

      if (isAlignedNow !== isAlignedRef.current) {
        isAlignedRef.current = isAlignedNow;
        setIsAligned(isAlignedNow);
      }

      const now = Date.now();
      if (now - lastHeadingUpdateRef.current > DISPLAY_UPDATE_INTERVAL_MS) {
        lastHeadingUpdateRef.current = now;
        setNormalizedHeading(smoothedAngle.current);
      }

      const targetRotation = -smoothedAngle.current;
      const rotationDiff = shortestDegreeDiff(
        lastTargetValue.current % 360,
        targetRotation,
      );

      if (Math.abs(rotationDiff) < HEADING_DEADZONE_DEG) return;

      lastTargetValue.current += rotationDiff;
      animationRef.current?.stop();
      animationRef.current = Animated.timing(compassAnim, {
        toValue: lastTargetValue.current,
        duration: SENSOR_UPDATE_INTERVAL_MS + 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      animationRef.current.start(({ finished }) => {
        if (finished) animationRef.current = null;
      });
    },
    [compassAnim],
  );

  const subscribe = useCallback(() => {
    unsubscribe();
    Magnetometer.setUpdateInterval(SENSOR_UPDATE_INTERVAL_MS);
    subscriptionRef.current = Magnetometer.addListener(handleMagnetometerData);
  }, [handleMagnetometerData, unsubscribe]);

  const initCompass = useCallback(async () => {
    setError(null);

    try {
      if (worshipState.qiblaAngle !== undefined) {
        setLoading(false);
        subscribe();
        return;
      }

      const result = await refreshLocation(settingsState.calculationMethod);
      if (!isScreenActiveRef.current) return;

      if (result.success) {
        subscribe();
      } else {
        setError(result.error || "Konum alınamadı.");
      }
    } catch {
      setError("Bir hata oluştu.");
    } finally {
      if (isScreenActiveRef.current) setLoading(false);
    }
  }, [
    refreshLocation,
    settingsState.calculationMethod,
    subscribe,
    worshipState.qiblaAngle,
  ]);

  useFocusEffect(
    useCallback(() => {
      isScreenActiveRef.current = true;
      initCompass();
      return () => {
        isScreenActiveRef.current = false;
        unsubscribe();
      };
    }, [initCompass, unsubscribe]),
  );

  const handleRecalibrate = async () => {
    unsubscribe();
    smoothedAngle.current = 0;
    hasHeadingRef.current = false;
    lastTargetValue.current = 0;
    animationRef.current?.stop();
    animationRef.current = null;
    compassAnim.setValue(0);
    setError(null);
    setLoading(true);
    const result = await refreshLocation(settingsState.calculationMethod);
    if (!isScreenActiveRef.current) return;

    if (!result.success) {
      setError(result.error || "Konum alınamadı.");
    } else {
      subscribe();
    }
    setLoading(false);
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
