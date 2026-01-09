import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HzMuhammetLife = () => {
  const [tabs, setTabs] = useState(0);
  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 15 }}>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>1</Text>
      <Text style={{ color: "#aaa", fontSize: 14, fontWeight: "500" }}>2</Text>
      <View
        style={{
          flexDirection: "row",
          marginTop: 20,
          backgroundColor: "#94a3b8",
          padding: 5,
          justifyContent: "space-between",
          borderRadius: 15,
          alignItems: "center",
          gap: 5,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: tabs === 0 ? "#0F172A" : "#94a3b8",
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
          onPress={() => {
            setTabs(0);
          }}
        >
          <Text style={{ color: tabs === 1 ? "#0F172A" : "#94a3b8" }}>
            Hayatı
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            backgroundColor: tabs === 1 ? "#0F172A" : "#94a3b8",
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            paddingHorizontal: 20,
          }}
          onPress={() => {
            setTabs(1);
          }}
        >
          <Text style={{ color: tabs === 0 ? "#0F172A" : "#94a3b8" }}>
            Sünnetleri
          </Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 10,
              height: 10,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
          <View
            style={{
              width: 3,
              height: 50,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
        </View>
        <View>
          <Text>1</Text>
          <Text>2</Text>
          <Text>3</Text>
          <Text>4</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 10,
              height: 10,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
          <View
            style={{
              width: 3,
              height: 50,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
        </View>
        <View>
          <Text>1</Text>
          <Text>2</Text>
          <Text>3</Text>
          <Text>4</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 10,
              height: 10,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
          <View
            style={{
              width: 3,
              height: 50,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
        </View>
        <View>
          <Text>1</Text>
          <Text>2</Text>
          <Text>3</Text>
          <Text>4</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 10,
              height: 10,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
          <View
            style={{
              width: 3,
              height: 50,
              backgroundColor: "#73dd65ff",
              borderRadius: 10,
              shadowColor: "#73dd65ff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 10,
              marginTop: 6,
              marginRight: 10,
              elevation: 10,
            }}
          />
        </View>
        <View>
          <Text>1</Text>
          <Text>2</Text>
          <Text>3</Text>
          <Text>4</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
