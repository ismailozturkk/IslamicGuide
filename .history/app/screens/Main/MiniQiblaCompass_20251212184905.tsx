import { Octicons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useAppConfig } from "../../../context/AppProvider";

interface MiniCompassProps {
  size?: number;
  color?: string;
}

const MiniQiblaCompass = ({
  size = 100,
  color = "#10b981",
}: MiniCompassProps) => {
  const { settings } = useAppConfig();

  const qiblaAngle = settings.qiblaAngle ?? 0;
  const hasData = settings.qiblaAngle !== undefined;

  const [isAligned, setIsAligned] = useState(false);

  // Refs
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const subscriptionRef = useRef<any>(null);
  const qiblaAngleRef = useRef(qiblaAngle);
  const isAlignedRef = useRef(false);

  // Güncel kıble açısını ref’e aktar
  useEffect(() => {
    qiblaAngleRef.current = qiblaAngle;
  }, [qiblaAngle]);

  // Sensör verisini işle
  const handleMagnetometer = useCallback((data: any) => {
    let { x, y } = data;

    let angle = Math.atan2(y, x) * (180 / Math.PI);
    angle -= 90;

    if (angle < 0) angle += 360;

    // Yumuşatma
    const alpha = 0.15;
    let diff = angle - smoothedAngle.current;

    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    smoothedAngle.current += alpha * diff;

    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    // Hizalama kontrolü
    const qibla = qiblaAngleRef.current;
    let alignmentDiff = Math.abs(smoothedAngle.current - qibla);

    if (alignmentDiff > 180) alignmentDiff = 360 - alignmentDiff;

    const nowAligned = alignmentDiff < 5;

    if (nowAligned !== isAlignedRef.current) {
      isAlignedRef.current = nowAligned;
      setIsAligned(nowAligned);
    }

    // Pürüzsüz animasyon
    Animated.timing(compassAnim, {
      toValue: -smoothedAngle.current,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, []);

  // Sensör aboneliği
  useEffect(() => {
    Magnetometer.setUpdateInterval(60);

    subscriptionRef.current = Magnetometer.addListener(handleMagnetometer);

    return () => {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, []);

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

  const qiblaArrowStyle = {
    transform: [{ rotate: `${qiblaAngle}deg` }],
  };

  const borderColor = !hasData ? "#ef4444" : isAligned ? "#10b981" : "#334155";

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[styles.compassCard, { width: size, height: size }, rotateStyle]}
      >
        {/* Ana çember */}
        <View style={[styles.borderRing, { borderColor }]}>
          {/* Yön Harfleri */}
          <Text style={[styles.directionText, { top: 5, color: "#f87171" }]}>
            N
          </Text>
          <Text style={[styles.directionText, { bottom: 5, color: "#94a3b8" }]}>
            S
          </Text>
          <Text style={[styles.directionText, { right: 8, color: "#94a3b8" }]}>
            E
          </Text>
          <Text style={[styles.directionText, { left: 8, color: "#94a3b8" }]}>
            W
          </Text>

          {/* Kuzey işareti */}
          <View style={styles.northTriangle} />

          {/* Kıble Oku */}
          {hasData && (
            <View style={[styles.qiblaPointerContainer, qiblaArrowStyle]}>
              <View style={{ marginTop: 12 }}>
                <Octicons
                  name="arrow-up"
                  size={size * 0.28}
                  color={isAligned ? "#10b981" : color}
                />
              </View>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Üst hizalama göstergesi */}
      <View style={styles.fixedIndicatorContainer}>
        <View
          style={[
            styles.fixedIndicator,
            { backgroundColor: isAligned ? "#10b981" : "#fff" },
          ]}
        />
      </View>

      {!hasData && <Text style={styles.noDataText}>Veri Yok</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  compassCard: {
    justifyContent: "center",
    alignItems: "center",
  },
  borderRing: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    borderWidth: 4,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
  },
  directionText: {
    position: "absolute",
    fontSize: 10,
    fontWeight: "bold",
  },
  northTriangle: {
    position: "absolute",
    top: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#f87171",
  },
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start",
    alignItems: "center",
  },
  fixedIndicatorContainer: {
    position: "absolute",
    top: -4,
    zIndex: 10,
  },
  fixedIndicator: {
    width: 4,
    height: 12,
    borderRadius: 2,
    shadowColor: "#fff",
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  noDataText: {
    position: "absolute",
    fontSize: 10,
    color: "#ef4444",
    bottom: -15,
    width: "100%",
    textAlign: "center",
  },
});

export default MiniQiblaCompass;
