import { useWorship } from "@/context/WorshipContext";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const SCREEN_PAD = 15;
const CARD_GAP = 10;
const GRID_CARD_WIDTH = (width - SCREEN_PAD * 2 - CARD_GAP) / 2;

// Animasyonlu Kart Bileşeni — theme prop ile
const EsmaCard = ({ item, theme }: { item: any; theme: any }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: true,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={{
          height: 130,
          width: GRID_CARD_WIDTH,
          backgroundColor: theme.ui.level2,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: theme.ui.level4,
          justifyContent: "center",
          alignItems: "center",
          elevation: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
        }}
      >
        {/* Numara Rozeti */}
        <View
          style={{
            position: "absolute",
            top: 6,
            left: 6,
            borderRadius: 15,
            borderColor: `${theme.brand.cyan}8A`,
            borderWidth: 1,
            width: 25,
            height: 25,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: `${theme.brand.cyan}23`,
          }}
        >
          <Text
            allowFontScaling={false}
            style={{
              color: theme.brand.cyan,
              fontSize: 12,
              fontWeight: "bold",
              textAlign: "center",
            }}
          >
            {item.number}
          </Text>
        </View>
        {/* Arapça İsim */}
        <Text
          allowFontScaling={false}
          style={{ fontSize: 36, color: theme.brand.gold, textAlign: "center" }}
        >
          {item.name}
        </Text>
        {/* Transliterasyon */}
        <Text
          allowFontScaling={false}
          style={{
            color: theme.text.level1,
            fontSize: 16,
            fontWeight: "bold",
            textAlign: "center",
          }}
        >
          {item.transliteration}
        </Text>
        {/* Anlam */}
        <Text
          allowFontScaling={false}
          style={{
            color: theme.text.level3,
            fontSize: 12,
            textAlign: "center",
            lineHeight: 18,
          }}
        >
          {item.meaning}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const EsmaUlHusna = () => {
  const theme = useTheme();
  const { worshipState } = useWorship();
  const names = worshipState.asmaulHusna;
  const [query, setQuery] = useState("");

  const filteredNames = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("tr-TR");
    if (!normalizedQuery) return names;

    return names.filter((item: any) => {
      const searchable = [
        item.number?.toString(),
        item.name,
        item.transliteration,
        item.meaning,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr-TR");

      return searchable.includes(normalizedQuery);
    });
  }, [names, query]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backButton,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level4,
              },
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text.level1} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text
              allowFontScaling={false}
              style={[styles.title, { color: theme.text.level1 }]}
            >
              Esma-ül Hüsna
            </Text>
            <Text
              allowFontScaling={false}
              style={[styles.subtitle, { color: theme.text.level4 }]}
            >
              {"Allah'ın 99 güzel ismi"}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: theme.ui.level2,
              borderColor: theme.ui.level4,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.text.level5} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="İsim, anlam veya numara ara"
            placeholderTextColor={theme.text.level5}
            style={[styles.searchInput, { color: theme.text.level1 }]}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} style={styles.clearButton}>
              <Ionicons name="close" size={16} color={theme.text.level4} />
            </Pressable>
          )}
        </View>

        <FlatList
          data={filteredNames}
          numColumns={2}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => <EsmaCard item={item} theme={theme} />}
          keyExtractor={(item) =>
            item.number ? item.number.toString() : Math.random().toString()
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: theme.text.level4 }]}>
                Sonuç bulunamadı
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SCREEN_PAD,
    paddingTop: 4,
    paddingBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  searchBox: {
    height: 46,
    marginHorizontal: SCREEN_PAD,
    marginBottom: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 0,
  },
  clearButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: SCREEN_PAD,
    paddingBottom: 28,
  },
  row: {
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
  },
  emptyState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
