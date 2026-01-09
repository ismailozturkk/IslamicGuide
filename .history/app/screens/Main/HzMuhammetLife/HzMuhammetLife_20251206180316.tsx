import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Siyer from "../HzMuhammetLife/Siyer.json";
const HzMuhammetLife = () => {
  const [tabs, setTabs] = useState(0);
  const [detail, setDetail] = useState(false);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 15 }}>
      <View style={{}}>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>
          1 Hz. Muhammed (s.a.v)
        </Text>
        <Text style={{ color: "#aaa", fontSize: 14, fontWeight: "500" }}>
          2 Hayatı ve Sünnetleri
        </Text>
      </View>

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
          marginBottom: 10,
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

      {Siyer.map((item, index) => {
        <Text>{item.yil}</Text>;
      })}
      {tabs === 0 &&
        Siyer.map((item, index) => (
          <View style={{ flexDirection: "row" }} key={item.id || index}>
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
                  marginRight: 5,
                  elevation: 10,
                }}
              />
              <View
                style={{
                  width: 3,
                  flex: 1,
                  backgroundColor: "#73dd65ff",
                  borderRadius: 10,
                  shadowColor: "#73dd65ff",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.8,
                  shadowRadius: 10,
                  marginRight: 5,
                  elevation: 10,
                }}
              />
            </View>
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: "#1e293b",
                borderRadius: 15,
                padding: 10,
                marginVertical: 10,
                overflow: "hidden",
              }}
              onPress={() => {
                setSelectedItem(selectedItem === index ? null : index);
              }}
            >
              <Text
                style={{
                  marginTop: 5,
                  color: "#94a3b8",
                  fontSize: 22,
                  fontWeight: "bold",
                }}
              >
                {item.baslik}
              </Text>
              <Text
                style={{
                  marginTop: 5,
                  color: "#94a3b8",
                  fontSize: 16,
                  fontWeight: "bold",
                }}
              >
                {item.ozet}
              </Text>
              <Text
                style={{ marginTop: 5, color: "#94a3b8" }}
                numberOfLines={selectedItem === index ? undefined : 2}
              >
                {item.aciklama}
              </Text>

              <View style={{ flexDirection: "row" }}>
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
                      marginRight: 5,
                      elevation: 10,
                    }}
                  />
                  <View
                    style={{
                      width: 3,
                      flex: 1,
                      backgroundColor: "#73dd65ff",
                      borderRadius: 10,
                      shadowColor: "#73dd65ff",
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: 0.8,
                      shadowRadius: 10,
                      marginRight: 5,

                      elevation: 10,
                    }}
                  />
                </View>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: "#1e293b",
                    borderRadius: 15,
                    padding: 10,
                    marginVertical: 10,
                    overflow: "hidden",
                  }}
                  onPress={() => {
                    setDetail(!detail);
                  }}
                >
                  <Text
                    style={{
                      marginTop: 5,
                      color: "#94a3b8",
                      fontSize: 22,
                      fontWeight: "bold",
                    }}
                  >
                    Kutlu Doğum
                  </Text>
                  <Text
                    style={{
                      marginTop: 5,
                      color: "#94a3b8",
                      fontSize: 16,
                      fontWeight: "bold",
                    }}
                  >
                    Hz. Muhammed'in (s.a.v.) dünyaya gelişi.
                  </Text>
                  <Text
                    style={{ marginTop: 5, color: "#94a3b8" }}
                    numberOfLines={detail ? undefined : 2}
                  >
                    Rebiülevvel ayının 12. gecesi (20 Nisan) Mekke'de dünyaya
                    teşrif ettiler. Babası Abdullah doğumdan önce vefat etmişti.
                    Bu yıl aynı zamanda Kabe'yi yıkmaya gelen Ebrehe ordusunun
                    helak olduğu Fil Vakası yılıdır.
                  </Text>

                  <Text
                    style={{
                      position: "absolute",
                      top: -20,
                      right: -10,
                      color: "#73dd655d",
                      fontSize: 64,
                      fontWeight: "bold",
                    }}
                  >
                    571
                  </Text>
                </TouchableOpacity>
              </View>
              <Text
                style={{
                  position: "absolute",
                  top: -20,
                  right: -10,
                  color: "#73dd655d",
                  fontSize: 64,
                  fontWeight: "bold",
                }}
              >
                {item.yil}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
    </SafeAreaView>
  );
};

export default HzMuhammetLife;

const styles = StyleSheet.create({});
