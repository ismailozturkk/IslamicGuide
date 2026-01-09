import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import QuranProvision from "../QuranProvision.json";
const QuranGuide = () => {
  const veri = QuranProvision;
  return (
    <View>
      <FlatList
        data={veri}
        keyExtractor={(item, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <View>
            <Text>{item.topic}</Text>
            <Text>{item.id}</Text>
            <Text>{item.reference}</Text>
          </View>
        )}
      />
    </View>
  );
};

export default QuranGuide;

const styles = StyleSheet.create({});
