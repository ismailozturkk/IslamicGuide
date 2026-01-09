import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const HzMuhammetLife = () => {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>HzMuhammetLife</Text>
      <View
        style={{ flexDirection: "row", marginTop: 20, backgroundColor: "#fff" }}
      >
        <TouchableOpacity style={{ flex: 1 }}></TouchableOpacity>
        <TouchableOpacity></TouchableOpacity>
      </View>
    </View>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
