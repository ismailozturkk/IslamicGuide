import IconSymbol from "@/components/IconSymbol";
import React from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QuranProvision from "../QuranProvision.json";
const QuranGuide = () => {
  const veri = QuranProvision;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginHorizontal: 15,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity
          style={{
            width: "100%",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        ></TouchableOpacity>
        <IconSymbol family="Ionicons" name="arrow-back" size={24} />
        <View style={{ justifyContent: "center", alignItems: "center" }}>
          <Text style={{ fontSize: 36, fontWeight: "bold", color: "white" }}>
            Kur'an Rehberi
          </Text>
          <Text style={{ fontSize: 14, fontWeight: "500", color: "white" }}>
            Ayetler
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome6"
          name="scale-balanced"
          size={24}
          color="#ff5e5eff"
        />
      </View>
      <FlatList
        data={veri}
        keyExtractor={(item, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 15, gap: 15 }}
        renderItem={({ item, index }) => (
          <View
            style={{
              gap: 5,
              paddingHorizontal: 15,
              paddingVertical: 10,
              borderRadius: 15,

              backgroundColor: "#1e293b",
              borderWidth: 1,
              borderColor: "#334155",
              shadowColor: "#000",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 5,
            }}
          >
            <View
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                paddingVertical: 3,
                paddingHorizontal: 6,
                backgroundColor: "#113A3A",
                borderRadius: 15,
              }}
            >
              <Text
                style={{
                  color: "#34D399",
                }}
              >
                {item.reference}
              </Text>
            </View>
            <Text
              style={{ color: "#34D399", fontWeight: "bold", fontSize: 16 }}
            >
              {item.topic}
            </Text>
            <Text style={{ color: "white", fontStyle: "italic" }}>
              "{item.note}"
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default QuranGuide;

const styles = StyleSheet.create({});
