import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

const SwitchToggle = () => {
  const [toggleSelect, setToggleSelect] = useState(false);
  return (
    <View style={{}}>
      <TouchableOpacity
        style={{
          width: 60,

          borderRadius: 30,
          backgroundColor: "#93ff8fff",
          justifyContent: "flex-end",
          alignItems: toggleSelect ? "flex-end" : "flex-start",
          padding: 5,
        }}
        onPress={() => {
          setToggleSelect(!toggleSelect);
        }}
      >
        <View
          style={{
            width: 25,
            height: 25,
            borderRadius: 25,
            backgroundColor: "#ffffffff",
          }}
        />
      </TouchableOpacity>
    </View>
  );
};

export default SwitchToggle;

const styles = StyleSheet.create({});
