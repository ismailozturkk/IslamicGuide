import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ayah from "./screens/Main/FloatingCard/Ayet.json";

const { width, height } = Dimensions.get("window");

// ─── Toplam splash süresi (ms)
// Paralel giriş (800) + bekleme (2500) + çıkış (600) = 3900
const TOTAL_DURATION = 3900;

// ─── Yıldız Bileşeni ───────────────────────────────────────────────────────────
const Star = ({ style }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 1500 + Math.random() * 2000,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0.1,
          duration: 1500 + Math.random() * 2000,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={[styles.star, style, { opacity: anim }]} />;
};

// ─── Dönen Halka ────────────────────────────────────────────────────────────────
const RotatingRing = ({ size, duration, reverse = false, opacity = 0.15 }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  const rotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: reverse ? ["360deg", "0deg"] : ["0deg", "360deg"],
  });
  return (
    <Animated.View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: `rgba(196, 160, 80, ${opacity})`,
          transform: [{ rotate }],
          borderStyle: "dashed",
        },
      ]}
      pointerEvents="none"
    />
  );
};

// ─── Ay-Yıldız ikonu (View tabanlı) ────────────────────────────────────────────
const CrescentIcon = ({ color }) => (
  <View style={styles.crescentWrapper}>
    <View
      style={[styles.glowRing, { borderColor: color, shadowColor: color }]}
    />
    <View style={[styles.glowRingOuter, { borderColor: color }]} />
    <View style={[styles.moonOuter, { backgroundColor: color }]}>
      <View style={styles.moonInner} />
    </View>
    <View style={[styles.starDot, { backgroundColor: color }]} />
  </View>
);

// ─── Ana Bileşen ────────────────────────────────────────────────────────────────
export default function AnimatedSplashScreen({ onFinish }) {
  const theme = useTheme();
  const isDark = theme.ui.level1;

  const GOLD = theme.brand.gold;
  const GOLD_LIGHT = theme.brand.goldLight;
  const BG = theme.ui.level1;

  const RandomAyah = useMemo(
    () => Ayah[Math.floor(Math.random() * Ayah.length)],
    [],
  );

  // ── Animasyon değerleri ──────────────────────────────────────────────────
  const bismillahOpacity = useRef(new Animated.Value(0)).current;
  const bismillahY = useRef(new Animated.Value(-16)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(16)).current;
  const dividerWidth = useRef(new Animated.Value(0)).current;
  const ayahOpacity = useRef(new Animated.Value(0)).current;
  const ayahY = useRef(new Animated.Value(16)).current;
  const barOpacity = useRef(new Animated.Value(0)).current;
  const barProgress = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Progress bar ekranın ilk anından itibaren dolmaya başlar
    Animated.timing(barProgress, {
      toValue: 1,
      duration: TOTAL_DURATION,
      useNativeDriver: false,
    }).start();

    // ── Ana sekans ────────────────────────────────────────────────────────
    Animated.sequence([
      // 1. Tüm elementler paralel açılır (800ms)
      Animated.parallel([
        // Bismillah
        Animated.timing(bismillahOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(bismillahY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        // Logo
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 5,
          tension: 50,
          useNativeDriver: true,
        }),
        // Başlık
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(titleY, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        // Ayırıcı
        Animated.timing(dividerWidth, {
          toValue: 120,
          duration: 700,
          useNativeDriver: false,
        }),
        // Ayet — 100ms stagger
        Animated.sequence([
          Animated.delay(100),
          Animated.parallel([
            Animated.timing(ayahOpacity, {
              toValue: 1,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(ayahY, {
              toValue: 0,
              duration: 600,
              useNativeDriver: true,
            }),
          ]),
        ]),
        // Bar görünür — 200ms stagger
        Animated.sequence([
          Animated.delay(200),
          Animated.timing(barOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // 2. Okuma süresi
      Animated.delay(2500),

      // 3. Kapanış
      Animated.parallel([
        Animated.timing(exitOpacity, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(exitScale, {
          toValue: 1.08,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => onFinish());
  }, []);

  const stars = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        id: i,
        top: Math.random() * height,
        left: Math.random() * width,
        size: Math.random() * 2.5 + 0.5,
      })),
    [],
  );

  return (
    // masterOpacity yok — ekran anında görünür
    <View style={[styles.container, { backgroundColor: BG }]}>
      <StatusBar hidden />

      {/* ── Yıldızlar ────────────────────────────────────────────────────── */}
      {stars.map((s) => (
        <Star
          key={s.id}
          style={{ top: s.top, left: s.left, width: s.size, height: s.size }}
        />
      ))}

      {/* ── Köşe süslemeleri ─────────────────────────────────────────────── */}
      <CornerDecor position="topLeft" color={GOLD} />
      <CornerDecor position="topRight" color={GOLD} />
      <CornerDecor position="bottomLeft" color={GOLD} />
      <CornerDecor position="bottomRight" color={GOLD} />

      {/* ── Dönen halkalar ───────────────────────────────────────────────── */}
      <View style={styles.ringsWrapper} pointerEvents="none">
        <RotatingRing size={440} duration={80000} opacity={0.08} />
        <RotatingRing size={320} duration={50000} reverse opacity={0.12} />
        <RotatingRing size={220} duration={35000} opacity={0.16} />
      </View>

      {/* ── Ana içerik ───────────────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.content,
          { opacity: exitOpacity, transform: [{ scale: exitScale }] },
        ]}
      >
        {/* Bismillah */}
        <Animated.Text
          allowFontScaling={false}
          style={[
            styles.bismillah,
            {
              color: GOLD,
              opacity: bismillahOpacity,
              transform: [{ translateY: bismillahY }],
            },
          ]}
        >
          ﷽
        </Animated.Text>

        {/* Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Image
            source={require("../assets/images/android-icon-foreground.png")}
            style={{ width: width * 0.4, height: width * 0.4 }}
          />
        </Animated.View>

        {/* Başlık */}
        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleY }],
            alignItems: "center",
          }}
        >
          <Text
            allowFontScaling={false}
            style={[styles.appTitle, { color: GOLD_LIGHT }]}
          >
            İSLAM REHBERİ
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.appSubtitle, { color: `${GOLD}99` }]}
          >
            Huzura Yolculuk
          </Text>
        </Animated.View>

        {/* Ayırıcı çizgi */}
        <Animated.View
          style={[
            styles.divider,
            { width: dividerWidth, backgroundColor: `${GOLD}55` },
          ]}
        />

        {/* Ayet */}
        <Animated.View
          style={[
            styles.ayahContainer,
            { opacity: ayahOpacity, transform: [{ translateY: ayahY }] },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={[styles.ayahText, { color: `${GOLD_LIGHT}CC` }]}
          >
            " {RandomAyah.text} "
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.ayahRef, { color: `${GOLD}88` }]}
          >
            — {RandomAyah.surah}
          </Text>
        </Animated.View>

        {/* ── Progress Bar ─────────────────────────────────────────────── */}
        <Animated.View
          style={[
            styles.barWrapper,
            { borderColor: `${GOLD}40`, opacity: barOpacity },
          ]}
        >
          <Animated.View
            style={[
              styles.barFill,
              {
                backgroundColor: GOLD,
                width: barProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
          {/* Parlayan uç nokta */}
          <Animated.View
            style={[
              styles.barGlow,
              {
                backgroundColor: GOLD_LIGHT,
                shadowColor: GOLD,
                left: barProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "95%"],
                }),
              },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// ─── Köşe Süsü ─────────────────────────────────────────────────────────────────
const CornerDecor = ({ position, color }) => {
  const posStyle = {
    topLeft: { top: 16, left: 16 },
    topRight: { top: 16, right: 16 },
    bottomLeft: { bottom: 16, left: 16 },
    bottomRight: { bottom: 16, right: 16 },
  }[position];

  const flipX = position.includes("Right");
  const flipY = position.includes("bottom");

  return (
    <View
      style={[
        styles.corner,
        posStyle,
        { transform: [{ scaleX: flipX ? -1 : 1 }, { scaleY: flipY ? -1 : 1 }] },
      ]}
      pointerEvents="none"
    >
      <View style={[styles.cornerLineV, { backgroundColor: `${color}55` }]} />
      <View style={[styles.cornerLineH, { backgroundColor: `${color}55` }]} />
      <View style={[styles.cornerInnerV, { backgroundColor: `${color}25` }]} />
      <View style={[styles.cornerInnerH, { backgroundColor: `${color}25` }]} />
      <View style={[styles.cornerDot, { backgroundColor: `${color}88` }]} />
    </View>
  );
};

// ─── Stiller ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  star: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    borderRadius: 99,
  },
  ringsWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
  },
  ring: {
    position: "absolute",
    borderWidth: 1,
    borderStyle: "dashed",
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  bismillah: {
    fontSize: 36,
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: 2,
  },
  crescentWrapper: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  glowRing: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 4,
  },
  glowRingOuter: {
    position: "absolute",
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 0.5,
    opacity: 0.4,
  },
  moonOuter: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "flex-start",
    justifyContent: "center",
    overflow: "hidden",
  },
  moonInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#08080F",
    marginLeft: 8,
    marginTop: -4,
  },
  starDot: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    top: 16,
    right: 18,
  },
  logoContainer: {
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  appTitle: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 5,
    textAlign: "center",
    marginTop: 4,
  },
  appSubtitle: {
    fontSize: 13,
    fontWeight: "400",
    textAlign: "center",
    letterSpacing: 3,
    marginTop: 6,
  },
  divider: {
    height: 1,
    marginVertical: 18,
  },
  ayahContainer: {
    paddingHorizontal: 28,
    alignItems: "center",
    maxWidth: 320,
  },
  ayahText: {
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
    lineHeight: 24,
    letterSpacing: 0.5,
    fontStyle: "italic",
  },
  ayahRef: {
    fontSize: 12,
    textAlign: "center",
    letterSpacing: 1.5,
    marginTop: 8,
  },
  barWrapper: {
    width: 180,
    height: 3,
    borderRadius: 99,
    borderWidth: 0.5,
    backgroundColor: "rgba(196,160,80,0.08)",
    marginTop: 28,
    overflow: "visible",
  },
  barFill: {
    height: "100%",
    borderRadius: 99,
  },
  barGlow: {
    position: "absolute",
    top: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  corner: {
    position: "absolute",
    width: 44,
    height: 44,
  },
  cornerLineV: {
    position: "absolute",
    left: 10,
    top: 10,
    width: 1.5,
    height: 40,
  },
  cornerLineH: {
    position: "absolute",
    left: 10,
    top: 10,
    width: 40,
    height: 1.5,
  },
  cornerInnerV: {
    position: "absolute",
    left: 16,
    top: 16,
    width: 1,
    height: 24,
  },
  cornerInnerH: {
    position: "absolute",
    left: 16,
    top: 16,
    width: 24,
    height: 1,
  },
  cornerDot: {
    position: "absolute",
    left: 8,
    top: 8,
    width: 5,
    height: 5,
    borderRadius: 3,
  },
});
