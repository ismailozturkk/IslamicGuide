import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import QuranProvision from "../QuranProvision.json";
const QuranGuide = () => {
  const veri = QuranProvision;
  return (
    <View>
      <FlatList
        data={veri}
        keyExtractor={(item, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => <></>}
      />
    </View>
  );
};

export default QuranGuide;

const styles = StyleSheet.create({});
