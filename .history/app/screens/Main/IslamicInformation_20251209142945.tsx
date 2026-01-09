import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const IslamicInformation = () => {
  return (
    <SafeAreaView>
      <View>
        <Text>IslamicInformation</Text>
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
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const styles = StyleSheet.create({});
