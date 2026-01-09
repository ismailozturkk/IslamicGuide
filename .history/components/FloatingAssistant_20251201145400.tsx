// components/FloatingAssistant.tsx
import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
  onPress: () => void;
  size?: number;
  color?: string;
};

export default function FloatingAssistant({
  onPress,
  size = 64,
  color = "#22c55e",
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
        <MaterialIcons name="smartphone" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    right: 18,
    bottom: Platform.OS === "ios" ? 110 : 82, // tab bar üstünde konumlandır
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
