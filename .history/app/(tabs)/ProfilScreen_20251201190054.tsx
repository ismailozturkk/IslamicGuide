import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const ProfilScreen = () => {
  return (
    <View
      style={{
        flex: 1,

        alignItems: "center",
        backgroundColor: "#0F172A",
      }}
    >
      <View
        style={{
          width: "100%",
          height: 200,
          backgroundColor: "#94a3b8",
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
        }}
      ></View>
      <TouchableOpacity>
        <Text>ProfilScreen</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({});
