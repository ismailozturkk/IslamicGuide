import React, { useState } from "react";
import { Animated, Pressable } from "react-native";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ScalePressableProps {
  children: React.ReactNode;
  onPress: () => void;
  style: any;
  pressedStyle?: any;
  scaleTo?: number;
}

const ScalePressable: React.FC<ScalePressableProps> = ({
  children,
  onPress,
  style,
  pressedStyle,
  scaleTo = 0.97,
}) => {
  const scale = React.useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

  const animateScale = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 28,
      bounciness: 5,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => { setPressed(true); animateScale(scaleTo); }}
      onPressOut={() => { setPressed(false); animateScale(1); }}
      style={[style, pressed && pressedStyle, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

export default ScalePressable;
