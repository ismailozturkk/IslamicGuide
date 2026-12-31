import React, { useRef } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

interface EsmaData {
  arabic: string;
  transliteration: string;
  translation: string;
  audio: string;
}

interface EsmaItemProps {
  item: EsmaData;
  playAudio: (audio: string) => void;
}

const EsmaItem = ({ item, playAudio }: EsmaItemProps) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.93,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();

    playAudio(item.audio);
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.card}
      >
        <Text allowFontScaling={false} style={styles.arabic}>
          {item.arabic}
        </Text>
        <Text allowFontScaling={false} style={styles.name}>
          {item.transliteration}
        </Text>
        <Text allowFontScaling={false} style={styles.meaning}>
          {item.translation}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

export default EsmaItem;

const styles = StyleSheet.create({
  card: {
    width: 180,
    backgroundColor: "#1f2937",
    marginRight: 12,
    padding: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  arabic: {
    fontSize: 32,
    color: "#93ff8f",
    marginBottom: 6,
  },
  name: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  meaning: {
    color: "#d1d5db",
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
  },
});
