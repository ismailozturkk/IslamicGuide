// components/FloatingAssistant.tsx
import React from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import IconSymbol from "./IconSymbol";

type Props = {
  onPress: () => void;
  size?: number;
  color?: string;
};

export default function FloatingAssistant({
  onPress,
  size = 64,
  color = "#22c55e5e",
}: Props) {
  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[
          styles.fab,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      >
        <IconSymbol
          family="MaterialCommunityIcons"
          name="robot"
          size={28}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    right: 18,
    bottom: Platform.OS === "ios" ? 130 : 100, // tab bar üstünde konumlandır
    zIndex: 9999,
    elevation: 8,
  },
  fab: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
