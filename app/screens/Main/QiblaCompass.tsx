import IconSymbol from "@/components/IconSymbol";
import { useCompass } from "@/components/useCompass";
import { useTheme } from "@/hooks/useTheme";
import {
  Feather,
  FontAwesome6,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { memo, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useWorship } from "../../../context/WorshipContext";

const { width } = Dimensions.get("window");
const COMPASS_SIZE = width * 0.8;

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsSettings, setNeedsSettings] = useState(false);
  const [focused, setFocused] = useState(false);

  const isScreenActiveRef = useRef(false);

  // Yön motoru: pürüzsüz dönüş + gerçek kuzey (declination düzeltilmiş) hizalama.
  // Sensörler yalnızca ekran odaktayken ve yükleme/hata yokken çalışır.
  const {
    rotation: compassAnim,
    heading: normalizedHeading,
    isAligned,
    accuracy,
    recalibrate,
  } = useCompass(worshipState.qiblaAngle, focused && !loading && !error);

  const needsCalibration = accuracy >= 0 && accuracy < 2;

  const initCompass = useCallback(async () => {
    setError(null);

    try {
      if (worshipState.qiblaAngle !== undefined) {
        setLoading(false);
        return;
      }

      const result = await refreshLocation();
      if (!isScreenActiveRef.current) return;

      if (!result.success) {
        setNeedsSettings(!!result.needsSettings);
        setError(result.error || "Konum alınamadı.");
      }
    } catch {
      setError("Bir hata oluştu.");
    } finally {
      if (isScreenActiveRef.current) setLoading(false);
    }
  }, [
    refreshLocation,
    worshipState.qiblaAngle,
  ]);

  useFocusEffect(
    useCallback(() => {
      isScreenActiveRef.current = true;
      setFocused(true);
      initCompass();
      return () => {
        isScreenActiveRef.current = false;
        setFocused(false);
      };
    }, [initCompass]),
  );

  const retry = () => {
    setLoading(true);
    initCompass();
  };

  const handleRecalibrate = async () => {
    recalibrate();
    setError(null);
    setLoading(true);
    const result = await refreshLocation();
    if (!isScreenActiveRef.current) return;

    setLoading(false);
    if (!result.success) {
      setNeedsSettings(!!result.needsSettings);
      setError(result.error || "Konum alınamadı.");
      return;
    }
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
        <MaterialCommunityIcons name="map-marker-off-outline" size={44} color={theme.text.level4} />
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level1, fontSize: 15, lineHeight: 22, textAlign: "center", marginVertical: 16, paddingHorizontal: 32 }}
        >
          {error}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={needsSettings ? () => Linking.openSettings() : retry}
          style={{ minHeight: 46, paddingHorizontal: 28, borderRadius: 14, justifyContent: "center", backgroundColor: theme.accent }}
        >
          <Text allowFontScaling={false} style={{ color: theme.ui.level1, fontWeight: "800" }}>
            {needsSettings ? "Ayarları Aç" : "Tekrar Dene"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={router.back} style={{ padding: 16 }}>
          <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
            Geri Dön
          </Text>
        </TouchableOpacity>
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

        {needsCalibration && (
          <View style={styles.calibrationChip}>
            <MaterialCommunityIcons name="rotate-3d-variant" size={13} color="#f59e0b" />
            <Text allowFontScaling={false} style={styles.calibrationText} numberOfLines={1}>
              Düşük pusula doğruluğu — telefonu havada 8 çizerek kalibre edin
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
              K
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.eastText]}
            >
              D
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.southText]}
            >
              G
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.directionText, styles.westText]}
            >
              B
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
  calibrationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#f59e0b1a",
    borderWidth: 1,
    borderColor: "#f59e0b55",
    maxWidth: 300,
  },
  calibrationText: {
    color: "#f59e0b",
    fontSize: 11,
    fontWeight: "600",
  },
});
