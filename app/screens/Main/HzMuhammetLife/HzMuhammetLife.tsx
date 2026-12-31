import IconSymbol from "@/components/IconSymbol";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Siyer from "../HzMuhammetLife/json/Siyer.json";
import Sunnetler from "../HzMuhammetLife/json/Sunnetler.json";
import { useTheme } from "@/hooks/useTheme";

const HzMuhammetLife = () => {
  const theme = useTheme();
  const [tabs, setTabs] = useState(0);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const renderCategoryItem = (): any[] => {
    return tabs === 0 ? Siyer : Sunnetler;
  };

  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 2. Animasyon döngüsünü oluştur
    Animated.loop(
      Animated.sequence([
        // 500ms içinde kaybol
        Animated.timing(fadeAnim, {
          toValue: 0.5,
          duration: 1000,
          useNativeDriver: true,
        }),
        // 500ms içinde geri gel
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start(); // Döngüyü başlat
  }, [fadeAnim]);

  return (
    <SafeAreaView
      style={{ flex: 1, paddingHorizontal: 15, backgroundColor: theme.ui.level1 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginTop: 10,
          justifyContent: "space-between",
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level1}
          />
        </TouchableOpacity>

        <View>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, fontSize: 24, fontWeight: "bold" }}
          >
            Hz. Muhammed (s.a.v)
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level3, fontSize: 14, fontWeight: "500" }}
          >
            Hayatı ve Sünnetleri
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome6"
          name="newspaper"
          size={24}
          color={theme.success}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 20,
          backgroundColor: theme.ui.level4,
          padding: 5,
          justifyContent: "space-between",
          borderRadius: 15,
          alignItems: "center",
          gap: 5,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: tabs === 0 ? theme.accent : "transparent",
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
          onPress={() => {
            setTabs(0);
          }}
        >
          <Text
            allowFontScaling={false}
            style={{ color: tabs === 0 ? "#fff" : theme.text.level3 }}
          >
            Hayatı
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            backgroundColor: tabs === 1 ? theme.accent : "transparent",
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
          onPress={() => {
            setTabs(1);
          }}
        >
          <Text
            allowFontScaling={false}
            style={{ color: tabs === 1 ? "#fff" : theme.text.level3 }}
          >
            Sünnetleri
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={renderCategoryItem()}
        keyExtractor={(item: any, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }: { item: any, index: number }) => (
          <View style={{ flexDirection: "row" }} key={item.id || index}>
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  backgroundColor: theme.success,
                  borderRadius: 10,
                  shadowColor: theme.success,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.8,
                  shadowRadius: 10,
                  marginRight: 5,
                  elevation: 10,
                }}
              />
              <View
                style={{
                  width: 3,
                  flex: 1,
                  backgroundColor: theme.success,
                  borderRadius: 10,
                  shadowColor: theme.success,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.8,
                  shadowRadius: 10,
                  marginRight: 5,
                  elevation: 10,
                }}
              />
            </View>
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: theme.ui.level2,
                borderRadius: 15,
                padding: 10,
                marginVertical: 10,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: theme.ui.level3,
              }}
              onPress={() => {
                setSelectedItem(selectedItem === index ? null : index);
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  marginTop: 5,
                  color: theme.text.level1,
                  fontSize: 20,
                  fontWeight: "bold",
                  // Sağ üstteki yıl / kategori etiketinin altına girmesin
                  paddingRight: 96,
                }}
              >
                {item.title}
              </Text>
              {tabs === 0 && (
                <Text
                  allowFontScaling={false}
                  style={{
                    marginTop: 5,
                    color: theme.text.level2,
                    fontSize: 14,
                    fontWeight: "bold",
                  }}
                >
                  {item.summary}
                </Text>
              )}
              <Text
                allowFontScaling={false}
                style={{ marginTop: 5, color: theme.text.level3, fontSize: 12, lineHeight: 18 }}
                numberOfLines={selectedItem === index ? undefined : 1}
              >
                {item.detail}
              </Text>

              <Animated.Text
                style={{
                  position: "absolute",
                  top: tabs === 0 ? -15 : 3,
                  right: tabs === 0 ? -5 : 5,
                  color: theme.success,
                  opacity: fadeAnim,
                  fontSize: tabs === 0 ? 50 : 14,
                  fontWeight: "bold",
                }}
              >
                {tabs === 0 ? item.year : item.category}
              </Animated.Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
