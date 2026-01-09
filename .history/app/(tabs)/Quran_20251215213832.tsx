import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Dhikr from "../screens/Dhikr";

const Quran = () => {
  return (
    <View
      style={{
        paddingTop: 50,
        flex: 1,
        backgroundColor: "#0F172A",
      }}
    >
      <Text>Quran</Text>
      <View
        style={{
          width: "50%",
          height: 200,
          borderRadius: 50,
          backgroundColor: "red",
        }}
      >
        <Dhikr />
      </View>
    </View>
  );
};

export default Quran;

const styles = StyleSheet.create({});
