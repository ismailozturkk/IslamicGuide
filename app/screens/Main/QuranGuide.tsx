import IconSymbol from "@/components/IconSymbol";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QuranProvision from "../QuranProvision.json";
const QuranGuide = () => {
  const theme = useTheme();
  const veri = QuranProvision;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 as any }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginHorizontal: 15,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.accent}
          />
        </TouchableOpacity>
        <View style={{ justifyContent: "center", alignItems: "center" }}>
          <Text
            allowFontScaling={false}
            style={{ fontSize: 36, fontWeight: "bold", color: theme.text.level1 }}
          >
            Kur'an Rehberi
          </Text>
          <Text
            allowFontScaling={false}
            style={{ fontSize: 14, fontWeight: "500", color: theme.text.level1 }}
          >
            Ayetler
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome6"
          name="scale-balanced"
          size={24}
          color={theme.accent}
        />
      </View>
      <FlatList
        data={veri}
        keyExtractor={(item, index) => item.id.toString() + index}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 15, gap: 15 }}
        renderItem={({ item, index }) => (
          <View
            style={{
              gap: 5,
              paddingHorizontal: 15,
              paddingVertical: 10,
              borderRadius: 15,

              backgroundColor: theme.ui.level2 as any,
              borderWidth: 1,
              borderColor: theme.ui.level3 as any,
              shadowColor: "#000",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,

              elevation: 5,
            }}
          >
            <View
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                paddingVertical: 3,
                paddingHorizontal: 6,
                backgroundColor: `${theme.success}33` as any,
                borderRadius: 15,
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  color: theme.success,
                }}
              >
                {item.reference}
              </Text>
            </View>
            <Text
              allowFontScaling={false}
              style={{ color: theme.success, fontWeight: "bold", fontSize: 16 }}
            >
              {item.topic}
            </Text>
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level1, fontStyle: "italic" }}
            >
              "{item.note}"
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default QuranGuide;

const styles = StyleSheet.create({});
