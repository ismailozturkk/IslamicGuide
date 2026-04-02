import { Feather, FontAwesome6, Octicons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useWorship } from "../../../context/WorshipContext";

interface MiniCompassProps {
  size?: number;
  color?: string;
}

const MiniCompassTicks = memo(
  ({ size, isAligned }: { size: number; isAligned: boolean }) => {
    return (
      <>
        {Array.from({ length: 60 }).map((_, i) => {
          const angle = (360 / 60) * i;
          const isMajor = i % 5 === 0;
          return (
            <View
              key={i}
              style={{
                position: "absolute",
                width: isMajor ? 1 : 0.5,
                height: isMajor ? 8 : 4,
                backgroundColor: isAligned ? "#2ce6a8" : "#94a3b8",
                transform: [
                  { rotate: `${angle}deg` },
                  { translateY: -(size / 2) + 2 },
                ],
              }}
            />
          );
        })}
      </>
    );
  },
);

const MiniQiblaCompass = ({
  size = 90,
  color = "#10b981",
}: MiniCompassProps) => {
  const { worshipState } = useWorship();
  const [subscription, setSubscription] = useState<any>(null);

  // ✅ deviceHeading artık ref'te tutuluyor, display için ayrı state
  const [displayHeading, setDisplayHeading] = useState(0);
  const [isAligned, setIsAligned] = useState(false);

  const isAlignedRef = useRef(false);
  const qiblaAngleRef = useRef(worshipState.qiblaAngle || 0);
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const lastTargetValue = useRef(0);
  const headingRef = useRef(0);
  const animationRef = useRef<any>(null); // ✅ Animasyon referansı

  // ✅ Heading display'i throttle etmek için
  const lastHeadingUpdateRef = useRef(0);

  useEffect(() => {
    qiblaAngleRef.current = worshipState.qiblaAngle || 0;
  }, [worshipState.qiblaAngle]);

  useEffect(() => {
    _subscribe();
    return () => _unsubscribe();
  }, []);

  const _subscribe = () => {
    // ✅ Update interval'i biraz artır — 100ms yeterli, 50ms fazla
    Magnetometer.setUpdateInterval(100);
    setSubscription(Magnetometer.addListener(_handleMagnetometerData));
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const _handleMagnetometerData = (data: any) => {
    let angle = Math.atan2(data.x, data.y) * (180 / Math.PI);
    angle = (360 - angle) % 360;

    // Low-pass filter
    const alpha = 0.15; // ✅ Biraz artırıldı — daha responsive
    let diff = angle - smoothedAngle.current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    smoothedAngle.current = smoothedAngle.current + alpha * diff;
    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    // Hizalama kontrolü
    const qibla = qiblaAngleRef.current;
    let alignmentDiff = Math.abs(smoothedAngle.current - qibla);
    if (alignmentDiff > 180) alignmentDiff = 360 - alignmentDiff;
    const isAlignedNow = alignmentDiff < 5;

    if (isAlignedNow !== isAlignedRef.current) {
      isAlignedRef.current = isAlignedNow;
      setIsAligned(isAlignedNow);
    }

    // ✅ Heading display'i 200ms'de bir güncelle (animasyonu etkilemez)
    const now = Date.now();
    if (now - lastHeadingUpdateRef.current > 200) {
      lastHeadingUpdateRef.current = now;
      setDisplayHeading(smoothedAngle.current);
    }

    // En kısa yol animasyonu
    let targetRotation = -smoothedAngle.current;
    let rotationDiff = targetRotation - (lastTargetValue.current % 360);
    if (rotationDiff > 180) rotationDiff -= 360;
    if (rotationDiff < -180) rotationDiff += 360;
    lastTargetValue.current += rotationDiff;

    // ✅ Önceki animasyonu iptal et, yenisini başlat
    if (animationRef.current) {
      animationRef.current.stop();
    }

    // ✅ spring yerine timing — ama stop/start ile düzgün yönetilmiş
    animationRef.current = Animated.timing(compassAnim, {
      toValue: lastTargetValue.current,
      duration: 150, // ✅ Biraz uzatıldı — daha smooth
      useNativeDriver: true,
    });
    animationRef.current.start();
  };

  const handleRecalibrate = useCallback(() => {
    if (animationRef.current) animationRef.current.stop();
    _unsubscribe();
    smoothedAngle.current = 0;
    lastTargetValue.current = 0;
    compassAnim.setValue(0);
    _subscribe();
  }, []);

  const qiblaAngle = worshipState.qiblaAngle || 0;
  const hasData = worshipState.qiblaAngle !== undefined;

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

  const qiblaArrowStyle = {
    transform: [{ rotate: `${qiblaAngle}deg` }],
  };

  const borderColor = "#334155";
  const backgroundColor = isAligned ? "#2ce6a831" : "#334155";

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[styles.compassCard, { width: size, height: size }, rotateStyle]}
      >
        <View style={[styles.borderRing, { backgroundColor, borderColor }]}>
          <Text
            allowFontScaling={false}
            style={[
              styles.directionText,
              { top: 3, color: isAligned ? "#2ce6a8" : "#f87171" },
            ]}
          >
            N
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.directionText,
              { bottom: 3, color: isAligned ? "#2ce6a8" : "#94a3b8" },
            ]}
          >
            S
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.directionText,
              { right: 3, color: isAligned ? "#2ce6a8" : "#94a3b8" },
            ]}
          >
            E
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.directionText,
              { left: 3, color: isAligned ? "#2ce6a8" : "#94a3b8" },
            ]}
          >
            W
          </Text>

          <View style={styles.northTriangle} />

          <MiniCompassTicks size={size} isAligned={isAligned} />

          {hasData && (
            <View style={[styles.qiblaPointerContainer, qiblaArrowStyle]}>
              <Octicons
                name="arrow-up"
                size={18}
                color={isAligned ? "#2ce6a8" : "#fbbf24"}
              />
            </View>
          )}
        </View>
      </Animated.View>

      <View style={styles.fixedIndicatorContainer}>
        <FontAwesome6
          name="kaaba"
          size={14}
          color={isAligned ? "#10b981" : "#fbbf24"}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          gap: 5,
          marginTop: 15,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text allowFontScaling={false} style={styles.headingText}>
          {displayHeading.toFixed(1)}°
        </Text>
        <Octicons
          name="arrow-right"
          size={14}
          color={isAligned ? "#10b981" : color}
        />
        <Text allowFontScaling={false} style={styles.headingText}>
          {worshipState.qiblaAngle?.toFixed(1)}°
        </Text>
        <TouchableOpacity onPress={handleRecalibrate} style={{ marginLeft: 5 }}>
          <Feather name="refresh-cw" size={16} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      {!hasData && (
        <Text allowFontScaling={false} style={styles.noDataText}>
          Veri Yok
        </Text>
      )}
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
    zIndex: 1,
  },
  borderRing: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    borderWidth: 2,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  directionText: {
    position: "absolute",
    fontSize: 10,
    fontWeight: "bold",
  },
  northTriangle: {
    position: "absolute",
    top: 14,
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
    zIndex: 2,
  },
  fixedIndicatorContainer: {
    position: "absolute",
    top: -39,
    zIndex: 10,
    alignItems: "center",
  },
  headingText: {
    color: "white",
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 12,
  },
  noDataText: {
    position: "absolute",
    fontSize: 10,
    color: "#ef4444",
    bottom: -25,
    width: "100%",
    textAlign: "center",
  },
});

export default MiniQiblaCompass;
