import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity } from "react-native";

interface SwitchToggleProps {
  text?: string;
  text1?: string;
  onPress?: () => void;
  value?: boolean;
  onValueChange?: (val: boolean) => void;
}

const SwitchToggle = ({
  text = "",
  text1 = "",
  onPress,
  value,
  onValueChange,
}: SwitchToggleProps) => {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(true);
  const current = isControlled ? value! : uncontrolledValue;

  const slideAnim = useRef(new Animated.Value(current ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const runAnimation = useCallback((toValue: number) => {
    Animated.spring(slideAnim, {
      toValue,
      useNativeDriver: false,
      tension: 90,
      friction: 5,
    }).start();

    // Daire: hafif büyü → orijinal boyuta geri dön (zıplama)
    // useNativeDriver: false — slideAnim ile aynı node paylaşıldığından zorunlu
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.3,
        duration: 90,
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: false,
        tension: 200,
        friction: 5,
      }),
    ]).start();
  }, [scaleAnim, slideAnim]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (isControlled) runAnimation(value ? 1 : 0);
  }, [isControlled, runAnimation, value]);

  const handlePress = () => {
    if (isControlled) {
      onValueChange?.(!value);
    } else {
      const next = !uncontrolledValue;
      runAnimation(next ? 1 : 0);
      setUncontrolledValue(next);
    }
    onPress?.();
  };

  // OFF=sol (0), ON=sağ (28) — düzeltilmiş yön
  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 28],
  });

  const bgColor = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#d1d5db", "#4ade80"],
  });

  const circleBg = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#676b74ff", "#ceffe1ff"],
  });

  const circleBorder = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#9ca3af", "#22c55e"],
  });

  return (
    <TouchableOpacity activeOpacity={1} onPress={handlePress}>
      <Animated.View style={[styles.container, { backgroundColor: bgColor }]}>
        <Animated.View
          style={[
            styles.circle,
            {
              transform: [{ translateX }, { scale: scaleAnim }],
              borderColor: circleBorder,
              backgroundColor: circleBg,
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={{ color: current ? "#22c55e" : "#ffffff", fontSize: 10 }}
          >
            {current ? text : text1}
          </Text>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
};

export default SwitchToggle;

const styles = StyleSheet.create({
  container: {
    width: 64,
    borderRadius: 30,
    padding: 2,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
  },
  circle: {
    justifyContent: "center",
    alignItems: "center",
    width: 32,
    height: 32,
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
  },
});
