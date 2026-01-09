import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ModalScreen from "../ModalScreen";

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
      <ModalScreen />
    </View>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({});
