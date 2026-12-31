import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

/** Eski ya da hatalı bir bağlantıyla açılan adresler için. */
export default function NotFound() {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <IconSymbol
        family="Ionicons"
        name="compass-outline"
        size={56}
        color={theme.accent}
      />
      <Text style={[styles.title, { color: theme.text.level1 }]}>
        Sayfa bulunamadı
      </Text>
      <Text style={[styles.body, { color: theme.text.level3 }]}>
        Açmak istediğiniz bağlantı artık geçerli olmayabilir.
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={() => router.replace("/")}
        style={[styles.button, { backgroundColor: theme.accent }]}
      >
        <Text style={[styles.buttonText, { color: theme.ui.level1 }]}>
          Ana Sayfaya Dön
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 12 },
  title: { fontSize: 22, fontWeight: "800" },
  body: { fontSize: 15, lineHeight: 22, textAlign: "center" },
  button: { marginTop: 12, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
  buttonText: { fontSize: 15, fontWeight: "700" },
});
