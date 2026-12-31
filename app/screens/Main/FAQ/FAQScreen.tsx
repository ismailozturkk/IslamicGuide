import IconSymbol from "@/components/IconSymbol";
import AssistantSheet from "@/components/AssistantSheet";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import { normalizeSearch } from "@/utils/searchText";
import faqData from "@/json/data/faq-data.json";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  LayoutAnimation,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const H_PAD = 15;

interface FAQItem {
  q: string;
  a: string;
}

const FAQScreen = () => {
  const theme = useTheme();
  const categories = faqData.categories;

  const [selectedCat, setSelectedCat] = useState<string>(categories[0].id);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantQuestion, setAssistantQuestion] = useState("");

  const currentCat = categories.find((c) => c.id === selectedCat)!;

  const filteredItems: FAQItem[] = useMemo(() => {
    if (!search.trim()) return currentCat.items;
    const q = normalizeSearch(search);
    // Arama tüm kategorilerde yapılır; cevabın hangi başlıkta olduğunu
    // kullanıcının bilmesi gerekmez.
    const all = categories.flatMap((category) => category.items);
    const inQuestion = all.filter((item) => normalizeSearch(item.q).includes(q));
    const inAnswer = all.filter(
      (item) => !inQuestion.includes(item) && normalizeSearch(item.a).includes(q),
    );
    return [...inQuestion, ...inAnswer]; // sorusu eşleşenler önce
  }, [search, currentCat, categories]);

  const toggleFaq = (idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const handleCatSelect = (id: string) => {
    setSelectedCat(id);
    setOpenIdx(null);
    setSearch("");
  };

  const openAssistantWithQuestion = (question: string) => {
    setAssistantQuestion(question);
    setAssistantOpen(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      <RamadanPattern opacity={0.25} />

      {/* Header */}
      <View
        style={{
          paddingTop: 55,
          paddingBottom: 14,
          paddingHorizontal: H_PAD,
          backgroundColor: `${theme.ui.level2}CC`,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          elevation: 6,
          marginBottom: 10,
          gap: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TouchableOpacity onPress={router.back} activeOpacity={0.7}>
            <IconSymbol
              family="MaterialCommunityIcons"
              name="keyboard-backspace"
              size={26}
              color={theme.text.level2}
            />
          </TouchableOpacity>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.accent,
              fontSize: 22,
              fontWeight: "800",
              letterSpacing: -0.5,
            }}
          >
            Sıkça Sorulan Sorular
          </Text>
          <View style={{ width: 26 }} />
        </View>

        {/* Arama */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: theme.ui.level3,
            borderRadius: 14,
            paddingHorizontal: 12,
            gap: 8,
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="search-outline"
            size={16}
            color={theme.text.level4}
          />
          <TextInput
            allowFontScaling={false}
            placeholder="Soru ara..."
            placeholderTextColor={theme.text.level4}
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              setOpenIdx(null);
            }}
            style={{
              flex: 1,
              color: theme.text.level1,
              fontSize: 14,
              paddingVertical: 10,
            }}
          />
          {search.length > 0 && (
            <TouchableOpacity
              accessibilityLabel="Aramayı temizle"
              onPress={() => {
                setSearch("");
                setOpenIdx(null);
              }}
            >
              <IconSymbol
                family="Ionicons"
                name="close-circle"
                size={16}
                color={theme.text.level4}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Kategori sayısı badge */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level4, fontSize: 12 }}
          >
            {categories.length} kategori ·{" "}
            {categories.reduce((acc, c) => acc + c.items.length, 0)} soru
          </Text>
        </View>
      </View>

      {/* Kategori chipler */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0, height: 54, marginBottom: 4 }}
        contentContainerStyle={{
          paddingHorizontal: H_PAD,
          gap: 8,
          alignItems: "center",
        }}
      >
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => handleCatSelect(cat.id)}
            activeOpacity={0.75}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 22,
              borderWidth: 1.5,
              borderColor: selectedCat === cat.id ? cat.color : theme.ui.level3,
              backgroundColor:
                selectedCat === cat.id ? cat.color + "20" : theme.ui.level2,
            }}
          >
            <Text style={{ fontSize: 14 }}>{cat.emoji}</Text>
            <Text
              allowFontScaling={false}
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: selectedCat === cat.id ? cat.color : theme.text.level3,
              }}
            >
              {cat.label}
            </Text>
            <View
              style={{
                backgroundColor:
                  selectedCat === cat.id ? cat.color + "30" : theme.ui.level4,
                borderRadius: 10,
                paddingHorizontal: 6,
                paddingVertical: 1,
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: selectedCat === cat.id ? cat.color : theme.text.level5,
                }}
              >
                {cat.items.length}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Kategori başlığı */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: H_PAD,
          paddingVertical: 10,
          gap: 8,
        }}
      >
        <Text style={{ fontSize: 22 }}>{currentCat.emoji}</Text>
        <Text
          allowFontScaling={false}
          style={{
            color: currentCat.color,
            fontSize: 17,
            fontWeight: "800",
          }}
        >
          {search.trim() ? "Tüm Kategoriler" : currentCat.label}
        </Text>
        {search.trim() && (
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level4, fontSize: 12 }}
          >
            — {filteredItems.length} sonuç
          </Text>
        )}
      </View>

      {/* SSS Listesi */}
      <FlatList
        data={filteredItems}
        keyExtractor={(_, idx) => String(idx)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: H_PAD,
          gap: 10,
          paddingBottom: 50,
        }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingTop: 40, gap: 8 }}>
            <Text style={{ fontSize: 36 }}>🔍</Text>
            <Text
              allowFontScaling={false}
              style={{ color: theme.text.level4, fontSize: 14 }}
            >
              Aramanızla eşleşen soru bulunamadı.
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => toggleFaq(index)}
            style={{
              backgroundColor: theme.ui.level2,
              borderRadius: 18,
              borderWidth: 1.5,
              borderColor:
                openIdx === index ? currentCat.color + "70" : theme.ui.level3,
              overflow: "hidden",
              elevation: openIdx === index ? 4 : 1,
              shadowColor: currentCat.color,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: openIdx === index ? 0.15 : 0,
              shadowRadius: 8,
            }}
          >
            {/* Sol accent şerit */}
            <View
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: 4,
                backgroundColor: currentCat.color,
                opacity: openIdx === index ? 0.8 : 0.2,
              }}
            />

            {/* Soru satırı */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingLeft: 16,
                paddingRight: 14,
                paddingVertical: 14,
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: currentCat.color + "20",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: currentCat.color,
                  }}
                >
                  {index + 1}
                </Text>
              </View>
              <Text
                allowFontScaling={false}
                style={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "700",
                  color: theme.text.level1,
                  lineHeight: 19,
                }}
              >
                {item.q}
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={(event) => {
                  event.stopPropagation();
                  openAssistantWithQuestion(item.q);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 9,
                  height: 28,
                  borderRadius: 10,
                  backgroundColor: theme.accent + "18",
                  borderWidth: 1,
                  borderColor: theme.accent + "35",
                }}
              >
                <IconSymbol
                  family="Ionicons"
                  name="sparkles"
                  size={13}
                  color={theme.accent}
                />
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.accent,
                    fontSize: 10,
                    fontWeight: "900",
                  }}
                >
                  AI
                </Text>
              </TouchableOpacity>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  backgroundColor:
                    openIdx === index
                      ? currentCat.color + "20"
                      : theme.ui.level3,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconSymbol
                  family="Ionicons"
                  name={openIdx === index ? "chevron-up" : "chevron-down"}
                  size={14}
                  color={
                    openIdx === index ? currentCat.color : theme.text.level4
                  }
                />
              </View>
            </View>

            {/* Cevap */}
            {openIdx === index && (
              <View
                style={{
                  paddingLeft: 16,
                  paddingRight: 14,
                  paddingBottom: 16,
                  paddingTop: 4,
                  borderTopWidth: 1,
                  borderTopColor: currentCat.color + "25",
                  marginLeft: 4,
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 14,
                    color: theme.text.level2,
                    lineHeight: 22,
                  }}
                >
                  {item.a}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      />
      <AssistantSheet
        visible={assistantOpen}
        initialInput={assistantQuestion}
        onClose={() => setAssistantOpen(false)}
      />
    </View>
  );
};

export default FAQScreen;
