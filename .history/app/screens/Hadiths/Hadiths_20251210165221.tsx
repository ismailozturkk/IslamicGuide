import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import dailyHadiths from "./json/dailyHadiths.json";
const Hadiths = () => {
  const dateDay = new Date().getDate();
  const dateMonth = new Date().getMonth() + 1;
  const dateYear = new Date().getFullYear();
  return (
    <View
      style={{
        width: "100%",
        paddingHorizontal: 15,
      }}
    >
      <FlatList
        data={dailyHadiths}
        keyExtractor={(item) => item.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => {
          return (
            <View
              style={{
                width: "100%",
                backgroundColor: "#1e293b",
                paddingVertical: 10,
                paddingHorizontal: 15,
                borderRadius: 20,
                gap: 10,
              }}
            >
              <View>
                <Text style={styles.text}>
                  {dateMonth}. ayın {dateDay}. Günün Hadisi
                </Text>
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  position: "absolute",
                  right: 15,
                  top: 10,
                }}
              >
                <Text style={styles.text}>Kategori {item.kategori}</Text>
              </View>
              <View>
                <Text style={styles.text}>metin</Text>
              </View>
              <View>
                <Text style={styles.text}>kaynak</Text>
              </View>
              <View>
                <Text style={styles.text}>metin</Text>
              </View>
              <View>
                <Text style={styles.text}>ravi</Text>
              </View>
              <View>
                <Text style={styles.text}>Hadiths</Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
};

export default Hadiths;

const styles = StyleSheet.create({ text: { color: "white" } });
