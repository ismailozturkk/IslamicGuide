import React from "react";
import { StyleSheet, Text, View } from "react-native";

const SettingScreen = () => {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
        backgroundColor: "#0F172A",
      }}
    >
      <Text style={{ color: "white", fontSize: 48, fontWeight: "bold" }}>
        Ayarlar Ekranı
      </Text>

      <View style={{ width: "90%" }}>
        <Text style={{ color: "white" }}>SettingScreen</Text>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,

            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            // borderRadius: 10,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            //borderRadius: 10,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
      </View>
      <View style={{ width: "90%", gap: 10 }}>
        <Text style={{ color: "white" }}>SettingScreen</Text>

        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,

            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            height: 50,
            backgroundColor: "#1E293B",
            borderRadius: 20,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
      </View>
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({});
