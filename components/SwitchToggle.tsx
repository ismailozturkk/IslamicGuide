import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity } from "react-native";

interface SwitchToggleProps {
  text?: string;
  text1?: string;
  text2?: string;
  onPress?: () => void;
  // Controlled mode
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

  // Uncontrolled internal state (sadece value prop verilmediğinde kullanılır)
  const [uncontrolledValue, setUncontrolledValue] = useState(true);
  const current = isControlled ? value! : uncontrolledValue;

  const animation = useRef(new Animated.Value(current ? 1 : 0)).current;

  // Controlled: dış value değişince animasyonu senkronize et
  useEffect(() => {
    if (isControlled) {
      Animated.timing(animation, {
        toValue: value ? 1 : 0,
        duration: 250,
        useNativeDriver: false,
      }).start();
    }
  }, [value]);

  const handlePress = () => {
    if (isControlled) {
      onValueChange?.(!value);
    } else {
      const next = !uncontrolledValue;
      Animated.timing(animation, {
        toValue: next ? 1 : 0,
        duration: 250,
        useNativeDriver: false,
      }).start();
      setUncontrolledValue(next);
    }
    onPress?.();
  };

  const circlePosition = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 0],
  });

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: current ? "#4ade80" : "#d1d5db" },
      ]}
      activeOpacity={1}
      onPress={handlePress}
    >
      <Animated.View
        style={[
          styles.circle,
          {
            transform: [{ translateX: circlePosition }],
            borderColor: current ? "#22c55e" : "#9ca3af",
            backgroundColor: current ? "#ceffe1ff" : "#676b74ff",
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
    shadowOffset: {
      width: 0,
      height: 2,
    },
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
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cccccc",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 10,
  },
});
