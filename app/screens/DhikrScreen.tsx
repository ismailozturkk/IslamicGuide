import { useTheme } from "@/hooks/useTheme";
import React, { useRef, useState } from "react";
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Progress from "react-native-progress";

const DHIKRS = [
  { id: 0, name: "Sübhanallah", arabic: "سُبْحَانَ اللهِ", limit: 33 },
  { id: 1, name: "Elhamdülillah", arabic: "الحَمْدُ للهِ", limit: 33 },
  { id: 2, name: "Allahu Ekber", arabic: "اللهُ أَكْبَرُ", limit: 33 },
  { id: 3, name: "La ilahe illallah", arabic: "لَا إِلَهَ إِلَّا اللهُ", limit: 100 },
];

const COLORS = ["#6366F1", "#10B981", "#F59E0B", "#EC4899"];

export default function DhikrScreen() {
  const theme = useTheme();
  const [count, setCount] = useState(0);
  const [selectedId, setSelectedId] = useState(0);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const current = DHIKRS[selectedId];
  const color = COLORS[selectedId];
  const limit = current.limit;
  const progress = Math.min(count / limit, 1);

  const handlePress = () => {
    const next = count + 1;
    if (next > limit) {
      setCount(0);
      return;
    }
    setCount(next);

    // Tık animasyonu
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.88, duration: 60, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();

    // Ripple
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();

    // Glow pulse
    glowAnim.setValue(0);
    Animated.timing(glowAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  };

  const handleReset = () => {
    setCount(0);
    rippleAnim.setValue(0);
    glowAnim.setValue(0);
  };

  const handleSelect = (id: number) => {
    setSelectedId(id);
    setCount(0);
  };

  const isDone = count >= limit;

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      {/* ── Zikir seçici ─────────────────────────────────── */}
      <FlatList
        data={DHIKRS}
        keyExtractor={(item) => item.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        renderItem={({ item }) => {
          const isActive = item.id === selectedId;
          return (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleSelect(item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive ? COLORS[item.id] + "22" : theme.ui.level3,
                  borderColor: isActive ? COLORS[item.id] : "transparent",
                },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[
                  styles.chipText,
                  { color: isActive ? COLORS[item.id] : theme.text.level4 },
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* ── Arapça metin ─────────────────────────────────── */}
      <Text
        allowFontScaling={false}
        style={[styles.arabicText, { color: color }]}
      >
        {current.arabic}
      </Text>

      {/* ── Ana buton ─────────────────────────────────────── */}
      <View style={styles.buttonArea}>
        {/* Ripple halkası */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ripple,
            {
              backgroundColor: color,
              opacity: rippleAnim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
              transform: [{ scale: rippleAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 3.2] }) }],
            },
          ]}
        />

        {/* Buton */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handlePress}
          onLongPress={handleReset}
          style={styles.touchArea}
        >
          <Animated.View
            style={[
              styles.mainBtn,
              {
                backgroundColor: isDone ? color + "18" : theme.ui.level1,
                borderColor: color + "55",
                shadowColor: color,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <Progress.Circle
              progress={progress}
              borderWidth={0}
              thickness={4}
              color={color}
              size={148}
              style={styles.progressCircle}
            />
            {isDone ? (
              <Text allowFontScaling={false} style={[styles.doneText, { color }]}>
                ✓ Tamam
              </Text>
            ) : (
              <>
                <Text allowFontScaling={false} style={[styles.countText, { color: theme.text.level1 }]}>
                  {count}
                </Text>
                <Text allowFontScaling={false} style={[styles.limitText, { color: color }]}>
                  / {limit}
                </Text>
              </>
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* ── Alt bilgi ─────────────────────────────────────── */}
      <Text
        allowFontScaling={false}
        style={[styles.hintText, { color: theme.text.level5 }]}
      >
        {isDone ? "Yeni tur için dokun" : "Uzun bas → Sıfırla"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 12,
    gap: 6,
  },
  chipList: {
    paddingHorizontal: 12,
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  arabicText: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 4,
    letterSpacing: 0.5,
  },
  buttonArea: {
    width: 170,
    height: 170,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  ripple: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
  },
  touchArea: {
    zIndex: 10,
  },
  mainBtn: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  progressCircle: {
    position: "absolute",
    zIndex: 1,
  },
  countText: {
    fontSize: 52,
    fontWeight: "800",
    lineHeight: 56,
  },
  limitText: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: -4,
  },
  doneText: {
    fontSize: 20,
    fontWeight: "800",
  },
  hintText: {
    fontSize: 10,
    marginTop: 2,
  },
});
