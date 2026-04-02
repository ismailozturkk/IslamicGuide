import React, { useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity } from "react-native";

const SwitchToggle = ({ text = "", text1 = "", text2 = "", onPress }) => {
  const [toggleSelect, setToggleSelect] = useState(true);

  // Topu kaydırmak için Animated Value
  const animation = useRef(new Animated.Value(0)).current;

  const handleToggle = () => {
    const toValue = toggleSelect ? 1 : 0;

    // Animasyon
    Animated.timing(animation, {
      toValue,
      duration: 300,
      useNativeDriver: false, // left/right için zorunlu
    }).start();

    setToggleSelect(!toggleSelect);
  };

  // Küçük topun soldan-sağa animasyonu
  const circlePosition = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 0], // topun yol uzunluğu (genişlik - top genişliği  -padding * 2)
  });

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: toggleSelect ? "#4ade80" : "#d1d5db" },
      ]}
      activeOpacity={1}
      onPressIn={handleToggle}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.circle,
          {
            transform: [{ translateX: circlePosition }],
            borderColor: toggleSelect ? "#22c55e" : "#9ca3af",
            backgroundColor: toggleSelect ? "#ceffe1ff" : "#676b74ff",
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={{ color: toggleSelect ? "#22c55e" : "#ffffff", fontSize: 10 }}
        >
          {toggleSelect ? text : text1}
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
