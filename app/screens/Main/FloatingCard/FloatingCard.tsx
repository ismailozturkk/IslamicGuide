import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ayet from "./Ayet.json";
const { width } = Dimensions.get("window");
// Kart genişliğini ayarlıyoruz: Ekranın yarısı - kenar boşlukları
const CARD_WIDTH = width / 2 - 20;
export default function App() {
  const [ayetItem, setAyetItem] = React.useState<any>(null);
  const theme = useTheme();

  const FloatingCard = ({ item, index }: { item: any; index: number }) => {
    // index'i aldık (farklı animasyon süresi için)
    const floatY = useRef(new Animated.Value(0)).current;
    const floatX = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const durationY = 3000 + Math.random() * 2000;
      const durationX = 4000 + Math.random() * 3000;
      const delay = Math.random() * 1000;

      const loopY = Animated.loop(
        Animated.sequence([
          Animated.timing(floatY, {
            toValue: 1,
            duration: durationY,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(floatY, {
            toValue: 0,
            duration: durationY,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );

      const loopX = Animated.loop(
        Animated.sequence([
          Animated.timing(floatX, {
            toValue: 1,
            duration: durationX,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(floatX, {
            toValue: 0,
            duration: durationX,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );

      setTimeout(() => {
        if (ayetItem) {
          loopY.stop();
          loopX.stop();
        } else {
          loopY.start();
          loopX.start();
        }
      }, delay);
    }, [ayetItem]);

    // İkili görünümde kartlar birbirine girmesin diye hareket aralığını biraz azalttım
    const translateY = floatY.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -15], // 20 yerine 15 yaptım
    });

    const translateX = floatX.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 10, -10], // 20 yerine 10 yaptım (yan yana çarpışmasınlar)
    });

    return (
      <Animated.View
        style={[
          styles.cardContainer,
          {
            transform: [{ translateY }, { translateX }],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.glassCard}
          activeOpacity={0.9}
          onPress={() => setAyetItem(item)}
        >
          <Text
            allowFontScaling={false}
            style={[styles.ayetText, { color: theme.text.level1 }]}
          >
            "{item.text}"
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.surahText, { color: theme.text.level3 }]}
          >
            — {item.surah}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderHeader = () => (
    <View style={{ marginBottom: 20 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          paddingHorizontal: 5,
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={28}
            color={theme.accent}
          />
        </TouchableOpacity>
        <View>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: theme.text.level1 }]}
          >
            Huzur Ayetleri
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.headerSubtitle, { color: theme.text.level3 }]}
          >
            Allah'a iman, Allah'a güven...
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome6"
          name="newspaper"
          size={28}
          color={theme.accent}
        />
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.ui.level1 }]}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[theme.ui.level5, theme.ui.level3, theme.ui.level1]}
        style={styles.background}
      />
      <FlatList
        // HATA ÇÖZÜMÜ BURADA:
        // key prop'u ekleyerek FlatList'in kendini yenilemesini sağlıyoruz.
        key={"grid-view"}
        data={Ayet}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => (
          <FloatingCard item={item} index={index} />
        )}
        numColumns={2} // İkili Sütun
        columnWrapperStyle={styles.row} // Sütunların yatay hizalaması
        ListHeaderComponent={renderHeader}
        ListFooterComponent={<View style={{ height: 50 }} />}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      />

      {ayetItem && (
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setAyetItem(null)}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            top: 0,
            backgroundColor: "rgba(0, 0, 0, 0)",
            justifyContent: "center",
            alignItems: "center",
            padding: 50,
            gap: 10,
          }}
        >
          <BlurView
            tint="dark"
            intensity={50}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              textAlign: "center",
              fontSize: 24,
              fontStyle: "italic",
            }}
          >
            " {ayetItem?.text} "
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level3,
              textAlign: "center",
              fontSize: 16,
            }}
          >
            — {ayetItem?.surah}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: "100%",
  },
  scrollContent: {
    paddingTop: 40,
    paddingHorizontal: 10,
    paddingBottom: 40,
  },
  // --- YENİ STİL: SATIR DÜZENİ ---
  row: {
    justifyContent: "space-between", // Kartları iki yana yaslar
    paddingHorizontal: 0, // Kenarlardan hafif boşluk
  },
  headerTitle: {
    fontSize: 28,
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
    opacity: 0.9,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#aaccff",
    textAlign: "center",
    fontStyle: "italic",
  },
  cardContainer: {
    marginBottom: 20,
    alignItems: "center",
  },
  glassCard: {
    // --- GÜNCELLENEN STİL: GENİŞLİK ---
    width: CARD_WIDTH, // Dinamik genişlik (Yarım ekran)
    //height: 180, // Sabit yükseklik vermek, ikili düzende hizalamayı düzeltir
    justifyContent: "center", // İçindeki yazıyı ortala
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
  },
  ayetText: {
    fontSize: 14, // Yazı boyutunu biraz küçülttüm sığması için
    color: "#fff",
    fontStyle: "italic",
    textAlign: "center",
    fontWeight: "500",
    lineHeight: 20,
  },
  surahText: {
    fontSize: 12,
    color: "#aaccff",
    textAlign: "right",
    marginTop: 10,
    fontWeight: "bold",
  },
});
