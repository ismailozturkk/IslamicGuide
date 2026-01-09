import React from "react";
import { StyleSheet, Text, View } from "react-native";

const SettingScreen = () => {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        //gap: 20,
        backgroundColor: "#0F172A",
      }}
    >
      <Text>SettingScreen</Text>
      <View style={{ width: "80%", gap: 20 }}>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 10,
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 10,
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 10,
          }}
        ></View>
      </View>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({});
