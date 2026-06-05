import React from "react";
import { Text, View } from "react-native";

interface NumberBadgeProps {
  index: number | string;
  isFullyMemorized?: boolean;
  theme: any;
  size?: "sm" | "md" | "lg";
}

const SIZES = {
  sm: { outer: 24, inner: 19, fontSize: 11 },
  md: { outer: 30, inner: 24, fontSize: 14 },
  lg: { outer: 36, inner: 29, fontSize: 17 },
};

const NumberBadge = ({
  index,
  isFullyMemorized = false,
  theme,
  size = "md",
}: NumberBadgeProps) => {
  const { outer, inner, fontSize } = SIZES[size];
  const borderColor = isFullyMemorized ? theme.success : theme.ui.level5;
  const bg = theme.ui.level3;

  const squareBase = {
    position: "absolute" as const,
    borderWidth: 1.5,
    borderColor,
    backgroundColor: bg,
  };

  return (
    <View
      style={{
        width: outer,
        height: outer,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View style={[squareBase, { width: outer, height: outer, transform: [{ rotate: "45deg" }] }]} />
      <View style={[squareBase, { width: outer, height: outer }]} />
      <View style={[squareBase, { width: inner, height: inner, transform: [{ rotate: "45deg" }] }]} />
      <View style={[squareBase, { width: inner, height: inner }]} />
      <Text
        allowFontScaling={false}
        style={{
          color: isFullyMemorized ? theme.success : theme.text.level1,
          fontSize,
          fontWeight: "bold",
          zIndex: 10,
        }}
      >
        {index}
      </Text>
    </View>
  );
};

export default NumberBadge;
