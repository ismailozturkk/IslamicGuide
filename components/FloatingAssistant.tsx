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
  size = 72,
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
            width: 132,
            height: 132,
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
    right: 48,
    bottom: Platform.OS === "ios" ? 110 : 80, // tab bar üstünde konumlandır
    zIndex: 9999,
    elevation: 8,
  },
  fab: {
    alignItems: "center",
    justifyContent: "center",
  },
});
