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
import Siyer from "../HzMuhammetLife/Siyer.json";
import Sunnetler from "../HzMuhammetLife/Sunnetler.json";
const HzMuhammetLife = () => {
  const [tabs, setTabs] = useState(0);
  const [detail, setDetail] = useState(false);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const renderCategoryItem = () => {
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
          duration: 1500,
          useNativeDriver: true,
        }),
        // 500ms içinde geri gel
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start(); // Döngüyü başlat
  }, [fadeAnim]);

  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 15 }}>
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
            color="#ffffffff"
          />
        </TouchableOpacity>

        <View>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>
            Hz. Muhammed (s.a.v)
          </Text>
          <Text style={{ color: "#aaa", fontSize: 14, fontWeight: "500" }}>
            Hayatı ve Sünnetleri
          </Text>
        </View>
        <IconSymbol
          family="MaterialCommunityIcons"
          name="mosque"
          size={24}
          color="#73dd65ff"
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 20,
          backgroundColor: "#94a3b8",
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
            backgroundColor: tabs === 0 ? "#0F172A" : "#94a3b8",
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
          <Text style={{ color: tabs === 1 ? "#0F172A" : "#94a3b8" }}>
            Hayatı
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            backgroundColor: tabs === 1 ? "#0F172A" : "#94a3b8",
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
          <Text style={{ color: tabs === 0 ? "#0F172A" : "#94a3b8" }}>
            Sünnetleri
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={renderCategoryItem()}
        keyExtractor={(item, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <View style={{ flexDirection: "row" }} key={item.id || index}>
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  backgroundColor: "#73dd65ff",
                  borderRadius: 10,
                  shadowColor: "#73dd65ff",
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
                  backgroundColor: "#73dd65ff",
                  borderRadius: 10,
                  shadowColor: "#73dd65ff",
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
                backgroundColor: "#1e293b",
                borderRadius: 15,
                padding: 10,
                marginVertical: 10,
                overflow: "hidden",
              }}
              onPress={() => {
                setSelectedItem(selectedItem === index ? null : index);
              }}
            >
              <Text
                style={{
                  marginTop: 5,
                  color: "#94a3b8",
                  fontSize: 22,
                  fontWeight: "bold",
                }}
              >
                {item.title}
              </Text>
              {tabs === 0 && (
                <Text
                  style={{
                    marginTop: 5,
                    color: "#94a3b8",
                    fontSize: 16,
                    fontWeight: "bold",
                  }}
                >
                  {item.summary}
                </Text>
              )}
              <Text
                style={{ marginTop: 5, color: "#94a3b8" }}
                numberOfLines={selectedItem === index ? undefined : 1}
              >
                {item.detail}
              </Text>

              <Animated.Text
                style={{
                  position: "absolute",
                  top: tabs === 0 ? -20 : 3,
                  right: tabs === 0 ? -10 : 5,
                  color: "#73dd655d",
                  opacity: fadeAnim,
                  fontSize: tabs === 0 ? 64 : 16,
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
