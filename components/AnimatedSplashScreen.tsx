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
  ViewStyle,
} from "react-native";

const { width, height } = Dimensions.get("window");

// ─── Yıldız Bileşeni ───────────────────────────────────────────────────────────
const Star = ({ style }: { style: any }) => {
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
const RotatingRing = ({
  size,
  duration,
  reverse = false,
  opacity = 0.15,
}: {
  size: number;
  duration: number;
  reverse?: boolean;
  opacity?: number;
}) => {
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

// ─── Ana Bileşen ────────────────────────────────────────────────────────────────
interface AnimatedSplashScreenProps {
  isLoaded: boolean;
  onFinish: () => void;
}

export default function AnimatedSplashScreen({
  isLoaded,
  onFinish,
}: AnimatedSplashScreenProps) {
  const theme = useTheme();

  const GOLD = theme.brand.gold;
  const GOLD_LIGHT = theme.brand.goldLight;
  const BG = theme.ui.level1;

  // ── Animasyon değerleri ──────────────────────────────────────────────────
  const bismillahOpacity = useRef(new Animated.Value(0)).current;
  const bismillahY = useRef(new Animated.Value(-16)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(16)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // ── Giriş Animasyon Sekansı (Intro) ───────────────────────────────────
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
    ]).start();
  }, []);

  // ── İçerik yüklendiğinde çıkış animasyonunu tetikleme ────────────────────
  useEffect(() => {
    if (isLoaded) {
      // Giriş animasyonunun bitmesi ve premium hissin korunması için min display süresi
      const minTimer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(exitOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(exitScale, {
            toValue: 1.08,
            duration: 400,
            useNativeDriver: true,
          }),
        ]).start(() => onFinish());
      }, 600);
      return () => clearTimeout(minTimer);
    }
  }, [isLoaded]);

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
      </Animated.View>
    </View>
  );
}

// ─── Köşe Süsü ─────────────────────────────────────────────────────────────────
const CornerDecor = ({
  position,
  color,
}: {
  position: "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
  color: string;
}) => {
  const posStyle = {
    topLeft: { top: 16, left: 16 },
    topRight: { top: 16, right: 16 },
    bottomLeft: { bottom: 16, left: 16 },
    bottomRight: { bottom: 16, right: 16 },
  }[position] as ViewStyle;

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
