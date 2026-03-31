// components/FloatingAssistant.tsx
import LottieView from "lottie-react-native";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
  onPress: () => void;
  size?: number;
  color?: string;
};

export default function FloatingAssistant({
  onPress,
  size = 90,
  color = "#1e293b8e",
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
            overflow: "hidden",
          },
        ]}
      >
        <LottieView
          autoPlay
          loop
          style={{
            width: 160,
            height: 160,
          }}
          // Yerel dosya (Önerilen)
          source={require("../lottie/Chatbot.json")}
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
  },
});
