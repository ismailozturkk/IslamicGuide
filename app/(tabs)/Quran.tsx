import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useQuran } from "@/context/QuranContext";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Quran = () => {
  const { savedPage } = useQuran();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <RamadanPattern opacity={0.3} />
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            justifyContent: "center",
            alignItems: "center",
            paddingTop: 30,
            paddingBottom: 20,
          }}
        >
          <Text
            style={{
              color: "white",
              textAlign: "center",
              fontSize: 48,
              fontWeight: "bold",
            }}
          >
            Kur'an
          </Text>
        </View>
        <View
          style={{
            width: "70%",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 5,
            borderRadius: 25,
            borderWidth: 4,
            borderColor: "#1e293b",
          }}
        >
          {/* Üst Satır: Sayfa ve Cüz */}
          <View
            style={{
              justifyContent: "center",
              alignItems: "center",
              gap: 5,
              borderRadius: 21,
              padding: 5,
              //backgroundColor: "#0F172A",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 5,
              }}
            >
              <View
                style={{
                  flex: 1,
                  //backgroundColor: "#1e293b73",
                  borderTopLeftRadius: 15,
                  paddingVertical: 3,
                  paddingHorizontal: 6,
                }}
              >
                <Text
                  style={{
                    color: "white",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: "bold",
                  }}
                >
                  604 Sayfa
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  // backgroundColor: "#1e293b",
                  borderTopRightRadius: 15,
                  paddingVertical: 3,
                  paddingHorizontal: 6,
                }}
              >
                <Text
                  style={{
                    color: "white",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: "bold",
                  }}
                >
                  30 Cüz
                </Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 5,
              }}
            >
              <View
                style={{
                  flex: 1,
                  // backgroundColor: "#1e293b",
                  borderBottomLeftRadius: 15,
                  paddingVertical: 3,
                  paddingHorizontal: 6,
                }}
              >
                <Text
                  style={{
                    color: "white",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: "bold",
                  }}
                >
                  114 Sure
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  //backgroundColor: "#1e293b",
                  borderBottomRightRadius: 15,
                  paddingVertical: 3,
                  paddingHorizontal: 6,
                }}
              >
                <Text
                  style={{
                    color: "white",
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: "bold",
                  }}
                >
                  6236 Ayet
                </Text>
              </View>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.buttonContainer}
          activeOpacity={0.7}
          onPress={() => {
            router.push("../screens/Quran/Sura/SuraListView");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#4992ff3f",
                shadowColor: "#4992ffff",
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="FontAwesome6"
              name="list-ol"
              size={28}
              color="#84b5ffff"
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text style={{ color: "white", fontSize: 18, fontWeight: "bold" }}>
              Sureler
            </Text>
            <Text
              style={{
                color: "#4992ffff",
                fontSize: 10,
                backgroundColor: "#0F172A",
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              114 adet sure var. Arapça, meali ve okunuşunu içeriyor
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.buttonContainer}
          activeOpacity={0.7}
          onPress={() => {
            router.push("../screens/Quran/Juz/JuzListView");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#a556ff42",
                shadowColor: "#a556ffff",
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="MaterialCommunityIcons"
              name="newspaper-variant-outline"
              size={28}
              color="#c796ffff"
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text style={{ color: "white", fontSize: 18, fontWeight: "bold" }}>
              Cüzler
            </Text>
            <Text
              style={{
                color: "#a556ffff",
                fontSize: 10,
                backgroundColor: "#0F172A",
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              30 adet cüz var. Arapça, meali ve okunuşunu içeriyor
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.buttonContainer}
          activeOpacity={0.7}
          onPress={() => {
            router.push("../screens/Quran/Mushaf/FullMushaf");
          }}
        >
          <View
            style={[
              {
                backgroundColor: "#3aff4a2c",
                shadowColor: "#3aff4aff",
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="MaterialCommunityIcons"
              name="book-open-page-variant"
              size={28}
              color="#68ff54ff"
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text style={{ color: "white", fontSize: 18, fontWeight: "bold" }}>
              Kur'an
            </Text>
            <Text
              style={{
                color: "#3aff4aff",
                fontSize: 10,
                backgroundColor: "#0F172A",
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              Kur'an 604 adet sayfa arapça, meali ve okunuşunu içeriyor
            </Text>
            <Text
              style={{
                color: "#3aff4aff",
                fontSize: 10,
                backgroundColor: "#0F172A",
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              {savedPage !== null
                ? `En son kaydedilen sayfa: ${savedPage}`
                : "Henüz bir sayfa kaydetmedin"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Quran;

const styles = StyleSheet.create({
  button: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRadius: 20,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 25,
  },
  buttonContainer: {
    width: "70%",
    alignItems: "center",
    flexDirection: "row",
    gap: 15,
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 25,
    backgroundColor: "#1e293b",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
