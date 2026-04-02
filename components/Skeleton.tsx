import { useTheme } from "@/hooks/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

interface Props {
  width?: number | string;
  height?: number | string;
  radius?: number;
  style?: any;
  children?: React.ReactNode;
  shimmer?: boolean; // 🔥 shimmer kontrolü
}

const Skeleton: React.FC<Props> = ({
  width,
  height,
  radius = 10,
  style,
  children,
  shimmer = true, // varsayılan: açık
}) => {
  const theme = useTheme();
  const translateX = useRef(new Animated.Value(-250)).current;

  useEffect(() => {
    if (!shimmer) return; // ❗ shimmer false ise animasyon başlamaz

    Animated.loop(
      Animated.sequence([
        Animated.timing(translateX, {
          toValue: 250,
          duration: 1300,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [shimmer]);

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: `${theme.ui.level4}80`,
        },
        style,
      ]}
    >
      {/* 🔥 Shimmer Layer - sadece shimmer true ise */}
      {shimmer && (
        <Animated.View
          style={[
            styles.shimmerWrapper,
            {
              transform: [{ translateX }],
            },
          ]}
        >
          <LinearGradient
            colors={[
              `${theme.ui.level5}00`,
              `${theme.ui.level5}50`,
              `${theme.ui.level5}00`,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.shimmer}
          />
        </Animated.View>
      )}

      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
  },
  shimmerWrapper: {
    position: "absolute",
    height: "100%",
    width: 200,
    zIndex: -1,
  },
  shimmer: {
    width: "100%",
    height: "100%",
  },
});

export default Skeleton;
