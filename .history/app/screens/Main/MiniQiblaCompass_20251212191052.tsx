import { Octicons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useAppConfig } from "../../../context/AppProvider";

interface MiniCompassProps {
  size?: number; // Varsayılan 100
  color?: string; // İkon rengi (Kıble oku)
}

const MiniQiblaCompass = ({
  size = 100,
  color = "#10b981",
}: MiniCompassProps) => {
  const { settings } = useAppConfig();
  const [subscription, setSubscription] = useState<any>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);

  // Görsel render için state
  const [isAligned, setIsAligned] = useState(false);

  // --- REFS (Listener içinde güncel değerlere erişmek için) ---
  const isAlignedRef = useRef(false); // Hizalama durumunu ref ile takip et
  const qiblaAngleRef = useRef(settings.qiblaAngle || 0); // Kıble açısını ref ile takip et
  console.log("qiblaAngleRef:", settings.qiblaAngle);
  // Animasyon değerleri
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);

  // Settings değiştiğinde ref'i güncelle (Listener her zaman güncel açıyı görsün)
  useEffect(() => {
    qiblaAngleRef.current = settings.qiblaAngle || 0;
  }, [settings.qiblaAngle]);

  useEffect(() => {
    _subscribe();
    return () => _unsubscribe();
  }, []);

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

    // Açıyı hesapla
    let angle = Math.atan2(y, x) * (180 / Math.PI);
    angle = angle - 90;
    if (angle < 0) {
      angle += 360;
    }

    // --- Low-Pass Filter (Yumuşatma) ---
    const alpha = 0.15;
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
    setDeviceHeading(smoothedAngle.current);
    // Animasyonu güncelle
    Animated.timing(compassAnim, {
      toValue: -smoothedAngle.current,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: true, // Native driver performans için true olmalı
    }).start();
  };

  const qiblaAngle = settings.qiblaAngle || 0;
  const hasData = settings.qiblaAngle !== undefined;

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

  // Çerçeve rengi: Hizalandıysa Yeşil, Veri yoksa Kırmızı, Normalse Gri
  const borderColor = !hasData
    ? "#ef4444"
    : isAligned
    ? "#10b981" // Hizalandı (Yeşil)
    : "#334155"; // Normal (Gri)

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[styles.compassCard, { width: size, height: size }, rotateStyle]}
      >
        {/* Dış Çember (Rengi duruma göre değişir) */}
        <View style={[styles.borderRing, { borderColor }]}>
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

          <View style={styles.northTriangle} />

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

      <View style={styles.fixedIndicatorContainer}>
        {/* Hizalanınca üstteki çentiği de yeşil yapalım */}
        <View
          style={[
            styles.fixedIndicator,
            { backgroundColor: isAligned ? "#10b981" : "#fff" },
          ]}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          gap: 5,
          marginTop: 6,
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
          {qiblaAngle?.toFixed(1)}°
        </Text>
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
    borderWidth: 4,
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
    zIndex: 2,
  },
  fixedIndicatorContainer: {
    position: "absolute",
    top: -4,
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
