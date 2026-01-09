import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HzMuhammetLife = () => {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>1</Text>
      <Text style={{ color: "#aaa", fontSize: 14, fontWeight: "500" }}>2</Text>
      <View
        style={{
          flexDirection: "row",
          marginTop: 20,
          backgroundColor: "#94a3b8",
          padding: 5,
          justifyContent: "space-between",
          borderRadius: 20,
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          style={{
            width: "48%",
            backgroundColor: "#0F172A",
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
        >
          <Text style={{ color: "#fff" }}>Hayatı</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            width: "48%",
            backgroundColor: "#0F172A",
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
        >
          <Text style={{ color: "#fff" }}>Sünnetleri</Text>
        </TouchableOpacity>
        <TouchableOpacity></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
