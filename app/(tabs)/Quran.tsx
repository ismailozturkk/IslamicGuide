import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useQuran } from "@/context/QuranContext";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Quran = () => {
  const theme = useTheme();
  const { savedPage } = useQuran();

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.ui.level1, paddingBottom: 100 }}
    >
      <RamadanPattern opacity={0.3} />
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        {/* Başlık */}
        <View
          style={{
            justifyContent: "center",
            alignItems: "center",
            paddingBottom: 20,
          }}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              textAlign: "center",
              fontSize: 48,
              fontWeight: "bold",
            }}
          >
            Kur'an
          </Text>
        </View>

        {/* İstatistik Kartı */}
        <View
          style={{
            width: "70%",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 5,
            borderRadius: 25,
            borderWidth: 4,
            borderColor: theme.ui.level2,
          }}
        >
          {[
            ["604 Sayfa", "30 Cüz"],
            ["114 Sure", "6236 Ayet"],
          ].map((row, ri) => (
            <View
              key={ri}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 5,
              }}
            >
              {row.map((label) => (
                <View
                  key={label}
                  style={{ flex: 1, paddingVertical: 3, paddingHorizontal: 6 }}
                >
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.text.level1,
                      textAlign: "center",
                      fontSize: 12,
                      fontWeight: "bold",
                    }}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        {/* Sureler */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2 }]}
          activeOpacity={0.7}
          onPress={() => router.push("../screens/Quran/Sura/SuraListView")}
        >
          <View
            style={[
              {
                backgroundColor: `${theme.accent}26`,
                shadowColor: theme.accent,
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="FontAwesome6"
              name="list-ol"
              size={28}
              color={theme.accent}
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 18,
                fontWeight: "bold",
              }}
            >
              Sureler
            </Text>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.accent,
                fontSize: 10,
                backgroundColor: theme.ui.level1,
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              114 adet sure var. Arapça, meali ve okunuşunu içeriyor
            </Text>
          </View>
        </TouchableOpacity>

        {/* Cüzler */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2 }]}
          activeOpacity={0.7}
          onPress={() => router.push("../screens/Quran/Juz/JuzListView")}
        >
          <View
            style={[
              {
                backgroundColor: `${theme.brand.purple}26`,
                shadowColor: theme.brand.purple,
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="MaterialCommunityIcons"
              name="newspaper-variant-outline"
              size={28}
              color={theme.brand.purple}
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 18,
                fontWeight: "bold",
              }}
            >
              Cüzler
            </Text>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.brand.purple,
                fontSize: 10,
                backgroundColor: theme.ui.level1,
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              30 adet cüz var. Arapça, meali ve okunuşunu içeriyor
            </Text>
          </View>
        </TouchableOpacity>

        {/* Elif-Ba */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2 }]}
          activeOpacity={0.7}
          onPress={() => router.push("../screens/Quran/ElifBa/ElifBa")}
        >
          <View
            style={[
              {
                backgroundColor: `${theme.brand.gold}26`,
                shadowColor: theme.brand.gold,
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="Ionicons"
              name="language"
              size={28}
              color={theme.brand.gold}
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 18,
                fontWeight: "bold",
              }}
            >
              Elif-Ba
            </Text>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.brand.gold,
                fontSize: 10,
                backgroundColor: theme.ui.level1,
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              28 Arap harfini öğren, harekeleri ve yazılış şekillerini keşfet
            </Text>
          </View>
        </TouchableOpacity>

        {/* Mushaf */}
        <TouchableOpacity
          style={[styles.buttonContainer, { backgroundColor: theme.ui.level2 }]}
          activeOpacity={0.7}
          onPress={() => router.push("../screens/Quran/Mushaf/FullMushaf")}
        >
          <View
            style={[
              {
                backgroundColor: `${theme.brand.green}1F`,
                shadowColor: theme.brand.green,
              },
              styles.button,
            ]}
          >
            <IconSymbol
              family="MaterialCommunityIcons"
              name="book-open-page-variant"
              size={28}
              color={theme.brand.green}
            />
          </View>
          <View style={{ width: "70%" }}>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.text.level1,
                fontSize: 18,
                fontWeight: "bold",
              }}
            >
              Kur'an
            </Text>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.brand.green,
                fontSize: 10,
                backgroundColor: theme.ui.level1,
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 10,
              }}
            >
              Kur'an 604 adet sayfa arapça, meali ve okunuşunu içeriyor
            </Text>
            <Text
              allowFontScaling={false}
              style={{
                color: theme.brand.green,
                fontSize: 10,
                backgroundColor: theme.ui.level1,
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
    shadowOffset: { width: 0, height: 2 },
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
