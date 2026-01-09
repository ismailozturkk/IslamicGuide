import { MaterialIcons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useAppConfig } from "../../AppProvider";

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

  // Animasyon değerleri
  const compassAnim = useRef(new Animated.Value(0)).current;
  // Filtreleme için önceki açıyı tut
  const smoothedAngle = useRef(0);

  useEffect(() => {
    _subscribe();
    return () => _unsubscribe();
  }, []);

  const _subscribe = () => {
    // 60ms daha akıcı ama performanslı bir aralık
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

    // Açıyı hesapla (Derece cinsinden)
    let angle = Math.atan2(y, x) * (180 / Math.PI);
    angle = angle - 90; // 0 dereceyi Kuzey yapmak için düzeltme
    if (angle < 0) {
      angle += 360;
    }

    // --- Low-Pass Filter (Yumuşatma) ---
    // Alpha değeri (0 ile 1 arası): Küçüldükçe daha yumuşak ama gecikmeli, büyüdükçe daha hassas ama titrek.
    const alpha = 0.15;

    // 360-0 geçişindeki sorunu çözmek için sin/cos bileşenlerini filtrele (daha sağlam yöntem)
    // Ancak basitlik için burada yön farkını alıp filtreleyeceğiz:
    let diff = angle - smoothedAngle.current;

    // En kısa yolu bul (Örn: 350 -> 10 geçişi -340 değil +20 olmalı)
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    // Filtrelenmiş yeni açı
    smoothedAngle.current = smoothedAngle.current + alpha * diff;

    // Normalize et (0-360 arası)
    if (smoothedAngle.current >= 360) smoothedAngle.current -= 360;
    if (smoothedAngle.current < 0) smoothedAngle.current += 360;

    // Animasyonu güncelle
    Animated.timing(compassAnim, {
      toValue: -smoothedAngle.current, // TERS YÖN (Kuzey sabit kalsın diye)
      duration: 100, // Sensör hızına yakın
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  };

  const qiblaAngle = settings.qiblaAngle || 0;
  const hasData = settings.qiblaAngle !== undefined;

  // Döndürme stili (Pusula kartı için)
  const rotateStyle = {
    transform: [
      {
        rotate: compassAnim.interpolate({
          inputRange: [0, 360],
          outputRange: ["0deg", "360deg"], // Doğrusal mapleme
        }),
      },
    ],
  };

  // Kıble oku stili (Pusula kartı içinde sabit açıda)
  const qiblaArrowStyle = {
    transform: [{ rotate: `${qiblaAngle}deg` }],
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Pusula Kartı (Dönen Kısım) */}
      <Animated.View
        style={[styles.compassCard, { width: size, height: size }, rotateStyle]}
      >
        {/* Dış Çember Çizgisi */}
        <View
          style={[
            styles.borderRing,
            { borderColor: hasData ? "#334155" : "#ef4444" },
          ]}
        >
          {/* Yön Harfleri (Referans için) */}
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

          {/* Kuzey İşareti (Üçgen) */}
          <View style={styles.northTriangle} />

          {/* Kıble Oku */}
          {hasData && (
            <View style={[styles.qiblaPointerContainer, qiblaArrowStyle]}>
              {/* Okun ucu dışarı baksın diye container içinde yukarı itiyoruz */}
              <View style={{ marginTop: 8 }}>
                <View style={styles.northTriangle} />
                <MaterialIcons
                  name="arrow-drop-up"
                  size={size * 0.38}
                  color={color}
                />
              </View>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Sabit Telefon Göstergesi (En Üstte, Sabit) */}
      <View style={styles.fixedIndicatorContainer}>
        <View style={styles.fixedIndicator} />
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
  // Yön Harfleri
  directionText: {
    position: "absolute",
    fontSize: 10,
    fontWeight: "bold",
  },
  // Kuzey Üçgeni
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
  // Kıble Oku Container'ı (Merkezden döner)
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start", // En tepeden başlat (Kuzey hizası)
    alignItems: "center",
    zIndex: 2,
  },
  // Sabit Gösterge (Telefonun Tepesi)
  fixedIndicatorContainer: {
    position: "absolute",
    top: -4,
    zIndex: 10,
    alignItems: "center",
  },
  fixedIndicator: {
    width: 4,
    height: 12,
    backgroundColor: "#fff",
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
    bottom: -15,
    width: "100%",
    textAlign: "center",
  },
});

export default MiniQiblaCompass;
