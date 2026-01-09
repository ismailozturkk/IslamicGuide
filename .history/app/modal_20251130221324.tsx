import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function Modal() {
  return (
    <View style={styles.container}>
      <View style={styles.modalContent}>
        <View style={styles.headerBar} />

        <Text style={styles.title}>Yorumlar</Text>

        {/* Modal içerikleri buraya */}
        <Text style={{ marginTop: 20 }}>
          Buraya istediğin komponentleri koy.
        </Text>

        <Pressable
          style={styles.closeBtn}
          onPress={() => router.push("/(tabs)/ProfilScreen")}
        >
          <Text style={{ fontSize: 16 }}>Kapat</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end", // alttan gelsin
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  modalContent: {
    height: "50%", // YARIM EKRAN!
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  headerBar: {
    width: 60,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ccc",
    alignSelf: "center",
    marginBottom: 15,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
  },
  closeBtn: {
    marginTop: 40,
    alignSelf: "flex-end",
    padding: 10,
  },
});
