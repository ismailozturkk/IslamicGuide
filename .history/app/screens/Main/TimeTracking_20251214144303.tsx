import IconSymbol from "@/components/IconSymbol";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const TimeTracking = () => {
  const [timeTrack, setTimeTrack] = useState({});
  const add = (number) => {
    // Eğer aynı sayının tekrar eklenmesini istemiyorsan kontrol koyabilirsin:
    if (timeTrack.includes(number)) return;

    setTimeTrack((prev) => [...prev, number]);
  };
  const dell = (number) => {
    setTimeTrack((prev) => prev.filter((item) => item !== number));
  };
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
        <TouchableOpacity
          style={{
            justifyContent: "center",
            alignItems: "center",

            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 15,
            backgroundColor: "#334155",
          }}
          onPress={() => {
            add(1);
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(0) ? "#ff5e5eff" : "#41ffc0c5"}

            //color="#            color="#41ffc0c5"
          />
          <Text style={{ color: "white" }}>Sabah</Text>
        </TouchableOpacity>
      </View>
      <Text>TimeTracking</Text>
    </View>
  );
};

export default TimeTracking;

const styles = StyleSheet.create({});
