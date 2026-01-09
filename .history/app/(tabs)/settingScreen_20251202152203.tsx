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
      <Text style={{ color: "white", fontSize: 32, fontWeight: "bold" }}>
        Ayarlar Ekranı
      </Text>

      <View style={{ width: "90%", gap: 10 }}>
        <Text style={{ color: "white" }}>Veri Ayarları</Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            width: "100%",
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        >
          <Text style={{ color: "white" }}>Ülke Saat Ayarları</Text>
          <Text style={{ color: "white" }}>Veri Ayarları</Text>
        </View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
            borderWidth: 1,
            borderColor: "#334155",
          }}
        ></View>
        <View
          style={{
            width: "100%",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 20,
            paddingVertical: 15,
            backgroundColor: "#1E293B",
            borderRadius: 15,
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
