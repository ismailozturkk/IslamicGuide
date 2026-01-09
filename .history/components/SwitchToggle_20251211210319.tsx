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
          padding: 5,
        }}
      >
        <View
          style={{
            width: 25,
            height: 25,
            borderRadius: 25,
            backgroundColor: "#ffffffff",
          }}
        />
      </TouchableOpacity>
    </View>
  );
};

export default SwitchToggle;

const styles = StyleSheet.create({});
