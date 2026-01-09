import IconSymbol from "@/components/IconSymbol";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import hanefi from "./json/hanefi.json";
const NamazContent = () => {
  const [selectedTab, setSelectedTab] = useState(0);
  const [showDetail, setShowDetail] = useState(0);
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
          gap: 10,
          marginBottom: 5,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: selectedTab === 0 ? "#41ffc03b" : "#2c3d57ff",
            padding: 10,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: selectedTab === 0 ? "#41ffc0c5" : "#2c3d57ff",
            shadowColor: selectedTab === 0 ? "#41ffc0c5" : "#2c3d57ff",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,

            elevation: 20,
          }}
          onPress={() => setSelectedTab(0)}
        >
          <Text
            style={{ color: selectedTab === 0 ? "#41ffc0c5" : "#ffffffff" }}
          >
            Vakit Namazları
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: selectedTab === 1 ? "#5e4322ff" : "#2c3d57ff",
            padding: 10,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: selectedTab === 1 ? "#f3af55ff" : "#2c3d57ff",
            shadowColor: selectedTab === 1 ? "#f3af55ff" : "#2c3d57ff",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,

            elevation: 20,
          }}
          onPress={() => setSelectedTab(1)}
        >
          <Text
            style={{ color: selectedTab === 1 ? "#f3af55ff" : "#ffffffff" }}
          >
            Özel Namazlar
          </Text>
        </TouchableOpacity>
      </View>
      <View>
        {selectedTab === 0 && (
          <View>
            <FlatList
              data={hanefi.hanefi}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
              renderItem={({ item }) => (
                <View>
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: 10,
                      backgroundColor: "#2c3d57ff",
                      marginVertical: 5,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#3a4b6eff",
                    }}
                    onPress={() =>
                      setShowDetail(item.id === showDetail ? 0 : item.id)
                    }
                  >
                    <IconSymbol
                      family={
                        item.id === 1
                          ? "Feather"
                          : item.id === 2
                          ? "MaterialCommunityIcons"
                          : item.id === 3
                          ? "MaterialCommunityIcons"
                          : item.id === 4
                          ? "Feather"
                          : "Ionicons"
                      }
                      name={
                        item.id === 1
                          ? "sunrise"
                          : item.id === 2
                          ? "white-balance-sunny"
                          : item.id === 3
                          ? "weather-sunset"
                          : item.id === 4
                          ? "sunset"
                          : "moon"
                      }
                      size={16}
                      color="#41ffc0c5"
                    />
                    <Text style={{ color: "#ffffffff" }}>{item.title}</Text>

                    <IconSymbol
                      family="Feather"
                      name={
                        item.id === showDetail ? "chevron-up" : "chevron-down"
                      }
                      size={16}
                      color="#41ffc0c5"
                    />
                  </TouchableOpacity>
                  {item.id === showDetail && (
                    <View style={{}}>
                      {item.details.map((detail) => (
                        <View
                          key={detail.type}
                          style={{
                            marginBottom: 5,
                            backgroundColor: "#065f465b",
                            borderRadius: 10,
                            paddingVertical: 10,
                            borderWidth: 1,
                            borderColor: "#A7F3D0",

                            gap: 5,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                              paddingHorizontal: 10,
                            }}
                          >
                            <Text style={{ color: "#A7F3D0" }}>
                              {detail.type}
                            </Text>
                            <Text style={{ color: "#A7F3D0" }}>
                              {detail.rakahs.length} Rekat
                            </Text>
                          </View>
                          {detail.rakahs.map((rakah) => (
                            <View
                              key={rakah.rakah}
                              style={{
                                gap: 5,
                                //backgroundColor: "#A7F3D0",
                                paddingVertical: 5,
                                paddingHorizontal: 10,
                                borderRadius: 10,
                              }}
                            >
                              <View
                                style={{
                                  width: 60,
                                  borderRadius: 10,
                                  justifyContent: "center",
                                  alignItems: "center",
                                  paddingHorizontal: 5,
                                  paddingVertical: 2,
                                  backgroundColor: "#A7F3D0",
                                }}
                              >
                                <Text
                                  style={{
                                    color: "#000000ff",
                                  }}
                                >
                                  {rakah.rakah}. Rekat
                                </Text>
                              </View>
                              {rakah.steps.map((step) => (
                                <View
                                  key={step}
                                  style={{
                                    gap: 5,
                                    backgroundColor: "#065f465b",
                                    paddingVertical: 5,
                                    paddingHorizontal: 10,
                                    borderRadius: 10,
                                  }}
                                >
                                  <Text style={{ color: "#A7F3D0" }}>
                                    {step}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            />
          </View>
        )}
        {selectedTab === 1 && (
          <View>
            <Text>Özel Namazlar İçeriği</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const SurelerContent = () => {
  return (
    <View>
      <Text>SurelerContent</Text>
    </View>
  );
};

const AbdestContent = () => {
  return (
    <View>
      <Text>AbdestContent</Text>
    </View>
  );
};

const IslamicInformation = () => {
  const [category, setCategory] = useState(0);
  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 15 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginVertical: 10,
          justifyContent: "space-between",
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color="#ffffffff"
          />
        </TouchableOpacity>
        <View>
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold" }}>
            İslami Bilgiler
          </Text>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }}>
            Namaz, Sure Ve Abdest
          </Text>
        </View>

        <IconSymbol
          family="FontAwesome5"
          name="graduation-cap"
          size={24}
          color="#84b5ffff"
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          backgroundColor: "#2c3d57ff",
          padding: 5,
          borderRadius: 15,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(0);
          }}
        >
          <IconSymbol
            family="FontAwesome5"
            name="pray"
            size={14}
            color={category === 0 ? "#7cec6dff" : "#ffffffff"}
          />
          <Text style={{ color: category === 0 ? "#7cec6dff" : "#ffffffff" }}>
            Namaz
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(1);
          }}
        >
          <IconSymbol
            family="Entypo"
            name="open-book"
            size={14}
            color={category === 1 ? "#00f7ffff" : "#ffffffff"}
          />
          <Text style={{ color: category === 1 ? "#00f7ffff" : "#ffffffff" }}>
            Sureler
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(2);
          }}
        >
          <IconSymbol
            family="FontAwesome5"
            name="hand-holding-water"
            size={14}
            color={category === 2 ? "#aca2ffff" : "#ffffffff"}
          />
          <Text style={{ color: category === 2 ? "#aca2ffff" : "#ffffffff" }}>
            Abdest
          </Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        {category === 0 && <NamazContent />}
        {category === 1 && <SurelerContent />}
        {category === 2 && <AbdestContent />}
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const styles = StyleSheet.create({});
