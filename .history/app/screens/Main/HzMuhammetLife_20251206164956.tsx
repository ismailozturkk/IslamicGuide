import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const HzMuhammetLife = () => {
  return (
    <View style={{ flex: 1 }}>
      <Text>HzMuhammetLife</Text>
      <View
        style={{
          flexDirection: "row",
          marginTop: 20,
          backgroundColor: "#1e293b",
          padding: 5,
          justifyContent: "space-between",
          borderRadius: 20,
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          style={{
            width: "33%",
            height: 50,
            backgroundColor: "#94a3b8",
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
          }}
        ></TouchableOpacity>
        <TouchableOpacity></TouchableOpacity>
      </View>
    </View>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
