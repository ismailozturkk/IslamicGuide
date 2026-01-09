import IconSymbol from "@/components/IconSymbol";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const TimeTracking = () => {
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#1e293b",
          marginHorizontal: 15,
          paddingVertical: 5,
          paddingHorizontal: 5,
          borderRadius: 20,
        }}
      >
        <IconSymbol
          family="Ionicons"
          name="radio-button-on"
          size={24}
          color="#ff5e5eff"
        />
        <TouchableOpacity
          style={{
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 15,
            backgroundColor: "#334155",
          }}
        >
          <Text style={{ color: "white" }}>TimeTracking</Text>
        </TouchableOpacity>
      </View>
      <Text>TimeTracking</Text>
    </View>
  );
};

export default TimeTracking;

const styles = StyleSheet.create({});
