import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppConfig } from "../AppProvider";
import PrayerTimes from "../screens/PrayerTimes";
const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.2;
const MainScreen = () => {
  const lastHeading = useRef(0);

  const _handleMagnetometerData = (data: any) => {
    let { x, y } = data;
    // Radyan -> Derece
    let angle = Math.atan2(y, x) * (180 / Math.PI);

    // Açıyı 0-360 arasına sabitle
    angle = angle - 90;
    if (angle < 0) {
      angle += 360;
    }

    // --- YUMUŞATMA VE 360 DÖNGÜSÜ MANTIĞI ---
    // Sorun: 359° -> 1° geçişinde pusula 360 derece ters dönmemeli.
    // Çözüm: En kısa yolu bul.

    let newHeading = Math.round(angle);
    const currentHeading = lastHeading.current;

    // Açı farkı
    let delta = newHeading - currentHeading;

    // Eğer fark 180'den büyükse (örn: 350 -> 10 = fark -340), 360 ekle/çıkar
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    // Yeni hedef açı (Sürekli artan/azalan bir sayı olabilir, modülo kullanmadan)
    const targetHeading = currentHeading + delta;
    lastHeading.current = targetHeading;

    // Animasyonu Başlat
    // Ters yöne çevirmek için (360 - angle) mantığını UI tarafında (interpolate) yapacağız
    // veya burada negatife çevirebiliriz. Pusula kuzeyi göstereceği için:
    // Telefon sağa (artı açı) dönerse, pusula resmi sola (eksi açı) dönmeli.

    Animated.timing(compassAnim, {
      toValue: -targetHeading, // TERS YÖN (Kuzey sabit kalsın diye)
      duration: 100, // Sensör hızıyla eşleşmeli veya biraz yavaş olmalı
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // HİZALAMA KONTROLÜ
    // (targetHeading sürekli artabildiği için modülo alıyoruz)
    const normalizedHeading = ((targetHeading % 360) + 360) % 360;
    // Context'ten gelen qibla açısı
    const qibla = settings.qiblaAngle || 0;

    const diff = Math.abs(normalizedHeading - qibla);
    const isAlignedNow = diff < 5 || diff > 355; // 5 derece tolerans

    setIsAligned(isAlignedNow);
  };
  const [isAligned, setIsAligned] = useState(false);

  const { settings } = useAppConfig();
  const compassAnim = useRef(new Animated.Value(0)).current;

  const rotateStyle = {
    transform: [
      {
        rotate: compassAnim.interpolate({
          inputRange: [0, 360],
          outputRange: ["0deg", "360deg"], // Basit mapleme
        }),
      },
    ],
  };
  const qiblaRotation = {
    transform: [{ rotate: `${settings.qiblaAngle || 0}deg` }],
  };
  return (
    <View
      style={{
        flex: 1,
        //justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#0F172A",
      }}
    >
      <View style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}>
        <Text style={styles.text}>Namaz Vakitleri</Text>
      </View>
      <PrayerTimes />
      <View style={{ alignSelf: "flex-start", marginLeft: 20, marginTop: 10 }}>
        <Text style={styles.text}>Hızlı menü</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/HzMuhammetLife");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#3aff4a2c",
                shadowColor: "#3aff4aff",
              },
              styles.button,
            ]}
          >
            <FontAwesome6 name="newspaper" size={24} color="#68ff54ff" />
          </View>
          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>Hz Muhammet (s.a.v) 'in Hayatı</Text>
            <Text style={styles.text2}>Siyer ve Sünnetler</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/QuranGuide");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#ff28282f",
                shadowColor: "#ff2828ff",
              },
              styles.button,
            ]}
          >
            <FontAwesome6 name="scale-balanced" size={24} color="#ff5e5eff" />
          </View>
          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>Kur'an Rehberi</Text>
            <Text style={styles.text2}>Konulu Ayetler</Text>
          </View>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <TouchableOpacity
          style={styles.MainTouch}
          onPress={() => {
            router.push("/screens/Main/IslamicInformation");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#4992ff3f",
                shadowColor: "#4992ffff",
              },
              styles.button,
            ]}
          >
            <FontAwesome6 name="graduation-cap" size={24} color="#84b5ffff" />
          </View>

          <View style={{ width: "60%" }}>
            <Text style={styles.text1}>İslami Bilgiler</Text>
            <Text style={styles.text2}>Namaz,Abdest...</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.MainTouch,
            { flexDirection: "column", height: "100%" },
          ]}
          onPress={() => {
            router.push("/screens/Main/QiblaCompass");
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={[
                {
                  backgroundColor: "#a556ff42",
                  shadowColor: "#a556ffff",
                },
                styles.button,
              ]}
            >
              <FontAwesome6 name="compass" size={24} color="#c796ffff" />
            </View>
            <View style={{ width: "60%" }}>
              <Text style={styles.text1}>Kıble</Text>
            </View>
          </View>
          <View style={styles.compassContainer}>
            {/* 1. Dönen Pusula Kartı (Animated View oldu) */}
            <Animated.View style={[styles.compassCard, rotateStyle]}>
              <View style={styles.cardInner}>
                <Text style={[styles.directionText, styles.northText]}>N</Text>
                <Text style={[styles.directionText, styles.eastText]}>E</Text>
                <Text style={[styles.directionText, styles.southText]}>S</Text>
                <Text style={[styles.directionText, styles.westText]}>W</Text>

                <View style={styles.crossHairVer} />
                <View style={styles.crossHairHor} />

                {/* 2. Kıble Oku (Kartın içinde, sabit açıda durur) */}
                <View style={[styles.qiblaPointerContainer, qiblaRotation]}>
                  <View style={styles.kaabaIconContainer}>
                    <FontAwesome5
                      name="kaaba"
                      size={12}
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

            {/* 3. Sabit Telefon Göstergesi */}
            <View style={styles.fixedIndicator}>
              <MaterialCommunityIcons
                name="arrow-up-thick"
                size={12}
                color="white"
              />
            </View>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  text: {
    color: "white",
    fontFamily: "System",
    fontSize: 12,
    marginBottom: 10,
    fontWeight: "bold",
  },
  text1: { color: "white" },
  text2: { color: "gray" },
  MainTouch: {
    margin: 3,
    flexDirection: "row",
    overflow: "hidden",
    gap: 10,
    width: "45%",
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1E293B",
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,

    elevation: 5,
  },
  button: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRadius: 15,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,

    elevation: 20,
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
});
