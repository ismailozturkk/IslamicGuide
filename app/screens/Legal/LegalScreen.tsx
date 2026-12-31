import IconSymbol from "@/components/IconSymbol";
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from "@/constants/legal";
import { useTheme } from "@/hooks/useTheme";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Tek ekran, iki belge: ?doc=privacy | terms
/** Kaynak metindeki satır sonlarını kaldırır; başlık, madde ve paragraflar korunur. */
const unwrapLines = (text: string) =>
  text.replace(/^(?!\d+\))(.+)\n(?=[^\n•\d])[ \t]*/gm, "$1 ");

const LegalScreen = () => {
  const theme = useTheme();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const isTerms = doc === "terms";
  const title = isTerms ? "Kullanım Koşulları" : "Gizlilik Politikası";
  const body = isTerms ? TERMS_OF_SERVICE : PRIVACY_POLICY;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }} edges={["top"]}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: theme.ui.level3,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            backgroundColor: theme.ui.level2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconSymbol family="Ionicons" name="chevron-back" size={20} color={theme.text.level1} />
        </TouchableOpacity>
        <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, fontWeight: "800" }}>
          {title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 14, lineHeight: 23 }}>
          {unwrapLines(body)}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default LegalScreen;
