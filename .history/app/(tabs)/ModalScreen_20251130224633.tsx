import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import BottomSheet from "../BottomSheet";

export default function ModalScreen() {
  const [open, setOpen] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => setShowSheet(true)}
        style={styles.button}
      >
        <Text style={{ color: "white" }}>Yorumları Aç</Text>
      </TouchableOpacity>
      {showSheet && (
        <BottomSheet visible={showSheet} onClose={() => setShowSheet(false)}>
          <Text>bir</Text>
        </BottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  button: {
    backgroundColor: "black",
    padding: 15,
    borderRadius: 10,
  },

  modal: {
    justifyContent: "flex-end",
    margin: 0, // tam ekran değil
  },

  sheet: {
    height: "55%", // YARIM SAYFA!
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },

  handle: {
    width: 50,
    height: 6,
    backgroundColor: "#ccc",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 10,
  },

  title: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 10,
  },
});
