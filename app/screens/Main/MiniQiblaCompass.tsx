import { Feather, FontAwesome6, Octicons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { memo, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useWorship } from "../../../context/WorshipContext";

interface MiniCompassProps {
  size?: number; // Varsayılan 100
  color?: string; // İkon rengi (Kıble oku)
}

// Performans için çizgileri memoize ediyoruz
const MiniCompassTicks = memo(
  ({ size, isAligned }: { size: number; isAligned: boolean }) => {
    // Mini pusula için 60 çizgi (her 6 derece) yeterli ve çok daha performanslıdır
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
  const [deviceHeading, setDeviceHeading] = useState(0);

  // Görsel render için state
  const [isAligned, setIsAligned] = useState(false);

  // --- REFS (Listener içinde güncel değerlere erişmek için) ---
  const isAlignedRef = useRef(false); // Hizalama durumunu ref ile takip et
  const qiblaAngleRef = useRef(worshipState.qiblaAngle || 0); // Kıble açısını ref ile takip et
  // Animasyon değerleri
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const lastTargetValue = useRef(0);
  const headingRef = useRef(0);

  // Settings değiştiğinde ref'i güncelle (Listener her zaman güncel açıyı görsün)
  useEffect(() => {
    qiblaAngleRef.current = worshipState.qiblaAngle || 0;
  }, [worshipState.qiblaAngle]);

  useEffect(() => {
    _subscribe();
    return () => _unsubscribe();
  }, []);

  const _subscribe = () => {
    Magnetometer.setUpdateInterval(100);
    setSubscription(Magnetometer.addListener(_handleMagnetometerData));
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const _handleMagnetometerData = (data: any) => {
    // 1. Ham açıyı hesapla
    let angle = Math.atan2(data.x, data.y) * (180 / Math.PI);
    angle = (360 - angle) % 360;

    // --- Low-Pass Filter (Yumuşatma) ---
    const alpha = 0.1;
    let diff = angle - smoothedAngle.current;

    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    smoothedAngle.current = smoothedAngle.current + alpha * diff;

    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    // --- HİZALAMA KONTROLÜ ---
    // Ref'ten güncel kıble açısını al
    const qibla = qiblaAngleRef.current;

    // Şu anki yön (smoothedAngle) ile Kıble açısı arasındaki fark
    let alignmentDiff = Math.abs(smoothedAngle.current - qibla);
    // 360 derece döngüsü için fark düzeltmesi
    if (alignmentDiff > 180) alignmentDiff = 360 - alignmentDiff;

    // Tolerans (5 derece)
    const isAlignedNow = alignmentDiff < 5;

    // Ref kontrolü: Eğer durum DEĞİŞTİYSE güncelle
    // (Burası closure sorununu çözer: ref her zaman günceldir)
    if (isAlignedNow !== isAlignedRef.current) {
      isAlignedRef.current = isAlignedNow;
      setIsAligned(isAlignedNow); // Render tetikler
    }

    // Performans için sadece tam sayı değiştiğinde state güncelle
    const roundedHeading = Math.round(smoothedAngle.current);
    if (roundedHeading !== headingRef.current) {
      headingRef.current = roundedHeading;
      setDeviceHeading(smoothedAngle.current);
    }

    // --- EN KISA YOL ANİMASYONU ---
    let targetRotation = -smoothedAngle.current;
    let rotationDiff = targetRotation - (lastTargetValue.current % 360);
    if (rotationDiff > 180) rotationDiff -= 360;
    if (rotationDiff < -180) rotationDiff += 360;
    lastTargetValue.current += rotationDiff;

    // Animasyonu güncelle
    Animated.timing(compassAnim, {
      toValue: lastTargetValue.current,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: true, // Native driver performans için true olmalı
    }).start();
  };

  const handleRecalibrate = () => {
    _unsubscribe();
    smoothedAngle.current = 0;
    lastTargetValue.current = 0;
    compassAnim.setValue(0);
    _subscribe();
  };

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
    transform: [{ rotate: `${worshipState.qiblaAngle}deg` }],
  };

  // Çerçeve rengi: Hizalandıysa Yeşil, Veri yoksa Kırmızı, Normalse Gri
  const borderColor = !hasData
    ? "#ef4444"
    : isAligned
      ? "#2ce6a8" // Hizalandı (Yeşil)
      : "#334155"; // Normal (Gri)
  const backgroundColor = !hasData
    ? "#334155"
    : isAligned
      ? "#2ce6a852" // Hizalandı (Yeşil)
      : "#334155"; // Normal (Gri)

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[styles.compassCard, { width: size, height: size }, rotateStyle]}
      >
        {/* Dış Çember (Rengi duruma göre değişir) */}
        <View
          style={[
            styles.borderRing,
            { backgroundColor: backgroundColor, borderColor: borderColor },
          ]}
        >
          <Text
            style={[
              styles.directionText,
              { top: 3, color: isAligned ? "#2ce6a8" : "#f87171" },
            ]}
          >
            N
          </Text>
          <Text
            style={[
              styles.directionText,
              { bottom: 3, color: isAligned ? "#2ce6a8" : "#94a3b8" },
            ]}
          >
            S
          </Text>
          <Text
            style={[
              styles.directionText,
              { right: 3, color: isAligned ? "#2ce6a8" : "#94a3b8" },
            ]}
          >
            E
          </Text>
          <Text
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
              <View style={{ marginTop: 0 }}>
                <Octicons
                  name="arrow-up"
                  size={18}
                  color={isAligned ? "#2ce6a8" : "#fbbf24"}
                />
              </View>
            </View>
          )}
        </View>
      </Animated.View>

      <View style={styles.fixedIndicatorContainer}>
        {/* Hizalanınca üstteki çentiği de yeşil yapalım */}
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
        <Text
          style={{
            color: "white",
            borderWidth: 1,
            borderColor: "#334155",
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 12,
            fontSize: 12,
          }}
        >
          {deviceHeading.toFixed(1)}°
        </Text>
        <Octicons
          name="arrow-right"
          size={14}
          color={isAligned ? "#10b981" : color}
        />
        <Text
          style={{
            color: "white",
            borderWidth: 1,
            borderColor: "#334155",
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 12,
            fontSize: 12,
          }}
        >
          {worshipState.qiblaAngle?.toFixed(1)}°
        </Text>
        <TouchableOpacity onPress={handleRecalibrate} style={{ marginLeft: 5 }}>
          <Feather name="refresh-cw" size={16} color="#94a3b8" />
        </TouchableOpacity>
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
  fixedIndicator: {
    width: 4,
    height: 12,
    borderRadius: 2,
    shadowColor: "#fff",
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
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
