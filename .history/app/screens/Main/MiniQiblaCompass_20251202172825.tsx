import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import { Magnetometer } from "expo-sensors";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
// Context yolunu projenize göre düzenleyin
import { useAppConfig } from "../context/AppProvider";

interface MiniCompassProps {
  size?: number; // Varsayılan 100
  color?: string; // İkon rengi
}

const MiniQiblaCompass = ({
  size = 100,
  color = "#10b981",
}: MiniCompassProps) => {
  const { settings } = useAppConfig();
  const [subscription, setSubscription] = useState<any>(null);

  // Animasyon değerleri
  const compassAnim = useRef(new Animated.Value(0)).current;
  const lastHeading = useRef(0);

  useEffect(() => {
    _subscribe();
    return () => _unsubscribe();
  }, []);

  const _subscribe = () => {
    // Mini pusula için çok sık güncellemeye gerek yok, pil tasarrufu için 100ms ideal
    Magnetometer.setUpdateInterval(100);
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

    // --- Yumuşak Dönüş Mantığı (359 -> 1 geçişi için) ---
    let newHeading = Math.round(angle);
    const currentHeading = lastHeading.current;
    let delta = newHeading - currentHeading;

    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const targetHeading = currentHeading + delta;
    lastHeading.current = targetHeading;

    // Animasyonu başlat
    Animated.timing(compassAnim, {
      toValue: -targetHeading, // TERS YÖN (Kuzey sabit kalsın diye)
      duration: 150,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  };

  // Eğer Kıble açısı henüz yoksa (hiç fetch edilmediyse)
  const qiblaAngle = settings.qiblaAngle || 0;
  const hasData = settings.qiblaAngle !== undefined;

  // Döndürme stili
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

  // Kıble okunun pusula içindeki sabit açısı
  const qiblaArrowStyle = {
    transform: [{ rotate: `${qiblaAngle}deg` }],
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Dış Çerçeve */}
      <View
        style={[
          styles.borderRing,
          { borderColor: hasData ? "#334155" : "#ef4444" },
        ]}
      >
        {/* Dönen Pusula Kartı */}
        <Animated.View style={[styles.compassCard, rotateStyle]}>
          {/* Kuzey İşareti (Küçük Kırmızı Üçgen veya Çizgi) */}
          <View style={styles.northMark} />

          {/* Kıble Oku (Eğer veri varsa göster) */}
          {hasData && (
            <View style={[styles.qiblaPointerContainer, qiblaArrowStyle]}>
              <FontAwesome5
                name="location-arrow"
                size={size * 0.2}
                color={color}
              />
            </View>
          )}
        </Animated.View>

        {/* Ortadaki Sabit Referans Noktası (Telefonun Yönü) */}
        <View style={styles.fixedIndicator}>
          <MaterialCommunityIcons
            name="chevron-up"
            size={size * 0.3}
            color="white"
          />
        </View>
      </View>
      {!hasData && (
        <Text
          style={{
            position: "absolute",
            fontSize: 10,
            color: "#ef4444",
            bottom: -15,
          }}
        >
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
  },
  borderRing: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    borderWidth: 2,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  compassCard: {
    width: "85%",
    height: "85%",
    justifyContent: "center",
    alignItems: "center",
  },
  northMark: {
    position: "absolute",
    top: 5,
    width: 4,
    height: 8,
    backgroundColor: "#ef4444", // Kuzey kırmızı
    borderRadius: 2,
  },
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start", // Üstten hizala
    alignItems: "center",
    paddingTop: 5, // Kenardan biraz boşluk
  },
  fixedIndicator: {
    position: "absolute",
    top: 2, // En tepe
    zIndex: 10,
  },
});

export default MiniQiblaCompass;
