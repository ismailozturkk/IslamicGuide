import { Link } from "expo-router";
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
      <Link href="/modal" style={{ marginTop: 20, color: "blue" }} asChild>
        Open modal
      </Link>
    </View>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({});
