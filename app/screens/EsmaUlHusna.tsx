import { useWorship } from "@/context/WorshipContext";
import { useTheme } from "@/hooks/useTheme";
import React, { useRef } from "react";
import { Animated, FlatList, Pressable, Text, View } from "react-native";

// Animasyonlu Kart Bileşeni — theme prop ile
const EsmaCard = ({ item, theme }: { item: any; theme: any }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: true,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          height: 130,
          maxWidth: 250,
          backgroundColor: theme.ui.level2,
          marginRight: 10,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: theme.ui.level4,
          justifyContent: "center",
          alignItems: "center",
          elevation: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
        }}
      >
        {/* Numara Rozeti */}
        <View
          style={{
            position: "absolute",
            top: 6,
            left: 6,
            borderRadius: 15,
            borderColor: `${theme.brand.cyan}8A`,
            borderWidth: 1,
            width: 25,
            height: 25,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: `${theme.brand.cyan}23`,
          }}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: theme.brand.cyan,
              fontSize: 12,
              fontWeight: "bold",
              textAlign: "center",
            }}
          >
            {item.number}
          </Text>
        </View>
        {/* Arapça İsim */}
        <Text
          allowFontScaling={false}
          style={{ fontSize: 36, color: theme.brand.gold, textAlign: "center" }}
        >
          {item.name}
        </Text>
        {/* Transliterasyon */}
        <Text
          allowFontScaling={false}
          style={{
            color: theme.text.level1,
            fontSize: 16,
            fontWeight: "bold",
            textAlign: "center",
          }}
        >
          {item.transliteration}
        </Text>
        {/* Anlam */}
        <Text
          allowFontScaling={false}
          style={{
            color: theme.text.level3,
            fontSize: 12,
            textAlign: "center",
            lineHeight: 18,
          }}
        >
          {item.meaning}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  const theme = useTheme();
  const { worshipState } = useWorship();
  const names = worshipState.asmaulHusna;

  return (
    <View style={{ paddingBottom: 20 }}>
      <FlatList
        data={names}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <EsmaCard item={item} theme={theme} />}
        keyExtractor={(item) =>
          item.number ? item.number.toString() : Math.random().toString()
        }
        contentContainerStyle={{ paddingHorizontal: 15 }}
      />
    </View>
  );
};

export default EsmaUlHusna;
