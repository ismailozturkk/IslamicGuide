import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet } from "react-native";

interface Props {
  width?: number | string;
  height?: number | string;
  radius?: number;
  style?: any; // Ek style alması için
  children?: React.ReactNode;
}
const Skeleton: React.FC<Props> = ({
  width,
  height,
  radius = 10,
  style,
  children,
}) => {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius: radius, opacity },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: "#ffffff50",
  },
});

export default Skeleton;
