import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import StatsScreen from "../screens/Profile/StatsScreen";

const ProfilScreen = () => {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-around",
            alignItems: "center",
            width: "100%",
          }}
        >
          <View
            style={{
              justifyContent: "center",
              alignItems: "center",

              width: 100,
              height: 100,
              borderRadius: 50,
              backgroundColor: "#94a3b8",
            }}
          >
            <Text
              style={{ color: "#0F172A", fontSize: 48, fontWeight: "bold" }}
            >
              İÖ
            </Text>
          </View>
          <View>
            <Text
              style={{ color: "#ffffffff", fontSize: 24, fontWeight: "bold" }}
            >
              İsmail Öztürk
            </Text>
          </View>
          <View>
            <Text
              style={{ color: "#ffd30fff", fontSize: 24, fontWeight: "bold" }}
            >
              Seri 1
            </Text>
          </View>
        </View>
        <View>
          <TouchableOpacity>
            <Text>ProfilScreen</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View>
        <StatsScreen />
      </View>
    </ScrollView>
  );
};

export default ProfilScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,

    alignItems: "center",
    backgroundColor: "#0F172A",
  },
  header: {
    width: "100%",
    height: 200,
    paddingTop: 50,

    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#1E293B",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#000",
    shadowOpacity: 1,
    shadowRadius: 3.84,
    elevation: 10,
  },
});
