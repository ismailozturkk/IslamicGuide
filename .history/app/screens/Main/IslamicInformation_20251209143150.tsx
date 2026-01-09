import IconSymbol from "@/components/IconSymbol";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const IslamicInformation = () => {
  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 15 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginTop: 10,
          paddingHorizontal: 15,
          justifyContent: "flex-start",
        }}
      >
        <IconSymbol
          family="MaterialCommunityIcons"
          name="keyboard-backspace"
          size={24}
          color="#ffffffff"
        />
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>
          IslamicInformation
        </Text>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: "#94a3b8",
          padding: 5,
          borderRadius: 15,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity onPress={() => {}}>
          <Text>1</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const styles = StyleSheet.create({});
