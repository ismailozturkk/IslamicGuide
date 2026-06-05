import { useTheme } from "@/hooks/useTheme";
import { Feather, FontAwesome6, Octicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { Magnetometer } from "expo-sensors";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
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
  size?: number;
  color?: string;
  compactMode?: boolean; // true: sadece pusula halkası, heading satırı gizli
  live?: boolean;
}

const SENSOR_UPDATE_INTERVAL_MS = 220;
const DISPLAY_UPDATE_INTERVAL_MS = 600;
const HEADING_DEADZONE_DEG = 1.2;

const normalizeDegrees = (value: number) => ((value % 360) + 360) % 360;

const shortestDegreeDiff = (from: number, to: number) => {
  let diff = to - from;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
};

// ─── Kadran çizgileri ─────────────────────────────────────────────────────────

const MiniCompassTicks = memo(
  ({ size, isAligned }: { size: number; isAligned: boolean }) => {
    const tickColor = isAligned ? "#34D399" : "#475569";
    return (
      <>
        {Array.from({ length: 36 }).map((_, i) => {
          const angle = (360 / 36) * i;
          const isMajor = i % 3 === 0;
          return (
            <View
              key={i}
              style={{
                position: "absolute",
                width: isMajor ? 1.5 : 0.7,
                height: isMajor ? 9 : 5,
                backgroundColor: isMajor ? tickColor : tickColor + "88",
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
MiniCompassTicks.displayName = "MiniCompassTicks";

// ─── Ana bileşen ──────────────────────────────────────────────────────────────

const MiniQiblaCompass = ({
  size = 90,
  color = "#10b981",
  compactMode = false,
  live = true,
}: MiniCompassProps) => {
  const { worshipState } = useWorship();
  const theme = useTheme();

  const [displayHeading, setDisplayHeading] = useState(0);
  const [isAligned, setIsAligned] = useState(false);

  const subscriptionRef = useRef<ReturnType<typeof Magnetometer.addListener> | null>(
    null,
  );
  const isAlignedRef = useRef(false);
  const qiblaAngleRef = useRef(worshipState.qiblaAngle || 0);
  const compassAnim = useRef(new Animated.Value(0)).current;
  const smoothedAngle = useRef(0);
  const hasHeadingRef = useRef(false);
  const lastTargetValue = useRef(0);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  const lastHeadingUpdateRef = useRef(0);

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
        setDisplayHeading(angle);
        return;
      }

      const diff = shortestDegreeDiff(smoothedAngle.current, angle);
      const absDiff = Math.abs(diff);

      if (absDiff < HEADING_DEADZONE_DEG) return;

      const alpha = absDiff < 4 ? 0.08 : absDiff < 18 ? 0.15 : 0.26;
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
        setDisplayHeading(smoothedAngle.current);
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
        duration: SENSOR_UPDATE_INTERVAL_MS + 120,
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

  useFocusEffect(
    useCallback(() => {
      if (!live) {
        unsubscribe();
        return unsubscribe;
      }

      subscribe();
      return unsubscribe;
    }, [live, subscribe, unsubscribe]),
  );

  const handleRecalibrate = useCallback(() => {
    if (!live) return;

    unsubscribe();
    smoothedAngle.current = 0;
    hasHeadingRef.current = false;
    lastTargetValue.current = 0;
    animationRef.current?.stop();
    animationRef.current = null;
    compassAnim.setValue(0);
    subscribe();
  }, [compassAnim, live, subscribe, unsubscribe]);

  const qiblaAngle = worshipState.qiblaAngle || 0;
  const hasData = worshipState.qiblaAngle !== undefined;

  // Renk paletleri
  const emerald = "#34D399";
  const gold = theme.brand.gold;
  const slate = "#475569";
  const alignedBg = "#34D39912";
  const defaultBg = theme.ui.level2;
  const ringColor = isAligned ? emerald : theme.ui.level4;
  const bgColor = isAligned ? alignedBg : defaultBg;

  const kaabaSize = Math.round(size * 0.18);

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

  return (
    <View style={styles.wrapper}>
      {/* ── Pusula küresi ── */}
      <View
        style={[
          styles.outerGlow,
          { shadowColor: isAligned ? emerald : "transparent" },
        ]}
      >
        {/* Kaaba simgesi — container üstünde sabit, dönmeyen */}
        <View
          pointerEvents="none"
          style={[styles.fixedKaabaIcon, { top: -(kaabaSize / 1 + 5) }]}
        >
          <FontAwesome6
            name="kaaba"
            size={kaabaSize}
            color={isAligned ? emerald : gold}
          />
        </View>

        <View style={[styles.container, { width: size, height: size }]}>
          <Animated.View
            style={[
              styles.compassCard,
              { width: size, height: size },
              rotateStyle,
            ]}
          >
            {/* Ana halka */}
            <View
              style={[
                styles.borderRing,
                { backgroundColor: bgColor, borderColor: ringColor + "77" },
              ]}
            >
              {/* Yön harfleri */}
              {(["N", "S", "E", "W"] as const).map((dir) => {
                const pos: any = {};
                if (dir === "N") pos.top = 4;
                if (dir === "S") pos.bottom = 4;
                if (dir === "E") pos.right = 4;
                if (dir === "W") pos.left = 4;
                return (
                  <Text
                    key={dir}
                    allowFontScaling={false}
                    style={[
                      styles.directionText,
                      pos,
                      {
                        color:
                          dir === "N"
                            ? isAligned
                              ? emerald
                              : "#F87171"
                            : isAligned
                              ? emerald + "99"
                              : slate,
                        fontWeight: dir === "N" ? "800" : "600",
                      },
                    ]}
                  >
                    {dir}
                  </Text>
                );
              })}

              {/* Kuzey üçgeni */}
              <View
                style={[
                  styles.northTriangle,
                  {
                    borderBottomColor: isAligned ? emerald : "#F87171",
                  },
                ]}
              />

              {/* Kadran çizgileri */}
              <MiniCompassTicks size={size} isAligned={isAligned} />

              {/* Kıble oku */}
              {hasData && (
                <View style={[styles.qiblaPointerContainer, qiblaArrowStyle]}>
                  <Octicons
                    name="arrow-up"
                    size={Math.round(size * 0.2)}
                    color={isAligned ? emerald : gold}
                  />
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </View>

      {/* ── Bilgi satırı — compact modda gizli ── */}
      {!compactMode && live && (
        <View style={styles.infoRow}>
          {/* Mevcut derece */}
          <View style={styles.infoChip}>
            <Text allowFontScaling={false} style={styles.infoLabel}>
              Yön
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.infoValue, { color: theme.text.level1 }]}
            >
              {displayHeading.toFixed(0)}°
            </Text>
          </View>

          {/* Hizalama göstergesi */}
          <View
            style={[
              styles.alignBadge,
              {
                backgroundColor: isAligned ? emerald + "22" : slate + "22",
                borderColor: isAligned ? emerald + "66" : slate + "33",
              },
            ]}
          >
            <View
              style={[
                styles.alignDot,
                { backgroundColor: isAligned ? emerald : slate },
              ]}
            />
            <Text
              allowFontScaling={false}
              style={[styles.alignText, { color: isAligned ? emerald : slate }]}
            >
              {isAligned ? "Hizalı" : "Hizasız"}
            </Text>
          </View>

          {/* Kıble derece */}
          <View style={styles.infoChip}>
            <Text allowFontScaling={false} style={styles.infoLabel}>
              Kıble
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.infoValue, { color: gold }]}
            >
              {worshipState.qiblaAngle?.toFixed(0) ?? "--"}°
            </Text>
          </View>

          {/* Yenile */}
          <TouchableOpacity
            onPress={handleRecalibrate}
            style={[
              styles.refreshBtn,
              {
                backgroundColor: theme.ui.level3,
                borderColor: theme.ui.level4,
              },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="refresh-cw" size={14} color={slate} />
          </TouchableOpacity>
        </View>
      )}

      {!compactMode && !live && (
        <View style={styles.infoRow}>
          <View style={styles.infoChip}>
            <Text allowFontScaling={false} style={styles.infoLabel}>
              Kıble
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.infoValue, { color: gold }]}
            >
              {worshipState.qiblaAngle?.toFixed(0) ?? "--"}°
            </Text>
          </View>
          <View
            style={[
              styles.alignBadge,
              {
                backgroundColor: slate + "22",
                borderColor: slate + "33",
              },
            ]}
          >
            <Text allowFontScaling={false} style={[styles.alignText, { color: slate }]}>
              Tam pusula için dokun
            </Text>
          </View>
        </View>
      )}

      {/* Veri yok uyarısı */}
      {!hasData && (
        <Text allowFontScaling={false} style={styles.noDataText}>
          Konum verisi yok
        </Text>
      )}

      {/* Konum chip'i — compact modda da göster */}
      {!compactMode && (
        <View
          style={[
            styles.locationChip,
            {
              backgroundColor: worshipState.locationName
                ? `${theme.ui.level3}`
                : `${theme.ui.level3}88`,
              borderColor: worshipState.locationName
                ? theme.ui.level4
                : `${theme.ui.level4}55`,
            },
          ]}
        >
          <Feather
            name="map-pin"
            size={10}
            color={worshipState.locationName ? theme.text.level3 : theme.text.level5}
          />
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.locationChipText,
              {
                color: worshipState.locationName
                  ? theme.text.level3
                  : theme.text.level5,
              },
            ]}
          >
            {worshipState.locationName ?? "Konum alınıyor..."}
          </Text>
        </View>
      )}
    </View>
  );
};

export default MiniQiblaCompass;

// ─── Stiller ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    gap: 12,
  },

  // Dış glow halka
  outerGlow: {
    alignItems: "center",
    borderRadius: 999,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 8,
  },

  // Kaaba — container üstünde sabit, dönmeyen
  fixedKaabaIcon: {
    position: "absolute",
    zIndex: 20,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },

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
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  directionText: {
    position: "absolute",
    fontSize: 9,
    letterSpacing: 0.5,
  },
  northTriangle: {
    position: "absolute",
    top: 16,
    width: 0,
    height: 0,
    borderLeftWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  qiblaPointerContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 4,
    zIndex: 2,
  },

  // Bilgi satırı
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoChip: {
    alignItems: "center",
    gap: 1,
  },
  infoLabel: {
    fontSize: 9,
    color: "#475569",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  alignBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
    minWidth: 82, // "Hizasız" ↔ "Hizalı" geçişinde layout kaymasını önler
  },
  alignDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alignText: {
    fontSize: 11,
    fontWeight: "700",
  },
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  noDataText: {
    fontSize: 10,
    color: "#EF4444",
    textAlign: "center",
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 200,
  },
  locationChipText: {
    fontSize: 11,
    fontWeight: "500",
  },
});
