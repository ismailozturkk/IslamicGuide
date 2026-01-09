import React, { useRef, useState } from "react";
import { Animated, StyleSheet, TouchableOpacity } from "react-native";

const SwitchToggle = () => {
  const [toggleSelect, setToggleSelect] = useState(false);

  // Topu kaydırmak için Animated Value
  const animation = useRef(new Animated.Value(0)).current;

  const handleToggle = () => {
    const toValue = toggleSelect ? 0 : 1;

    // Animasyon
    Animated.timing(animation, {
      toValue,
      duration: 200,
      useNativeDriver: false, // left/right için zorunlu
    }).start();

    setToggleSelect(!toggleSelect);
  };

  // Küçük topun soldan-sağa animasyonu
  const circlePosition = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 35], // topun yol uzunluğu (genişlik - top genişliği)
  });

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handleToggle}
      activeOpacity={0.8}
    >
      <Animated.View
        style={[
          styles.circle,
          {
            transform: [{ translateX: circlePosition }],
          },
        ]}
      />
    </TouchableOpacity>
  );
};

export default SwitchToggle;

const styles = StyleSheet.create({
  container: {
    width: 60,
    height: 30,
    borderRadius: 30,
    backgroundColor: "#93ff8fff",
    padding: 5,
    justifyContent: "center",
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 24,
    backgroundColor: "#ffffff",
  },
});
