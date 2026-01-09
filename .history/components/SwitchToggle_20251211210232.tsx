import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

const SwitchToggle = () => {
  return (
    <View style={{}}>
      <TouchableOpacity
        style={{
          width: 50,
          height: 30,
          borderRadius: 15,
          backgroundColor: "#93ff8fff",
          justifyContent: "center",
          padding: 2,
        }}
      >
        <View
          style={{
            width: 25,
            height: 25,
            borderRadius: 15,
            backgroundColor: "#10b98156",
          }}
        />
      </TouchableOpacity>
    </View>
  );
};

export default SwitchToggle;

const styles = StyleSheet.create({});
