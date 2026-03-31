import RamadanPattern from "@/components/RamadanPattern";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

const ComunityScreen = () => {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0F172A",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <RamadanPattern opacity={0.3} />

      <Text style={{ color: "#334155", fontSize: 48, fontWeight: "bold" }}>
        Çok Yakında...
      </Text>
    </View>
  );
};

export default ComunityScreen;

const styles = StyleSheet.create({});
