import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Dhikr from "../screens/Dhikr";

const Quran = () => {
  return (
    <View
      style={{
        paddingTop: 50,
        flex: 1,
      }}
    >
      <Text>Quran</Text>
      <Dhikr />
    </View>
  );
};

export default Quran;

const styles = StyleSheet.create({});
