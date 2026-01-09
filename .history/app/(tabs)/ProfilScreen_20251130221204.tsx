import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const ProfilScreen = () => {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#0F172A",
      }}
    >
      <TouchableOpacity>
        <Text>ProfilScreen</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => router.push("/modal")}
        style={{ marginTop: 20, color: "blue" }}
      >
        Open modal
      </TouchableOpacity>
    </View>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({});
