import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  FlatList, // ScrollView yerine FlatList eklendi
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ayet from "../screens/Main/FloatingCard/Ayet.json";

const { width } = Dimensions.get("window");

// --- YÜZEN KART BİLEŞENİ (AYNEN KORUNDU) ---
const FloatingCard = ({ item }) => {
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
      ])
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
      ])
    );

    setTimeout(() => {
      loopY.start();
      loopX.start();
    }, delay);
  }, []);

  const translateY = floatY.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  const translateX = floatX.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 20, -20],
  });

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        { transform: [{ translateY }, { translateX }] },
      ]}
    >
      <View style={styles.glassCard}>
        <Text style={styles.ayetText}>"{item.text}"</Text>
        <Text style={styles.surahText}>— {item.surah}</Text>
      </View>
    </Animated.View>
  );
};

// --- ANA UYGULAMA (FLATLIST GÜNCELLEMESİ) ---
export default function App() {
  // Başlık Kısmını Buraya Ayırdık (Header Component)
  const renderHeader = () => (
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.headerTitle}>Huzur Ayetleri</Text>
      <Text style={styles.headerSubtitle}>
        Allah'a iman, Allah'a güven, Kalplere şifa...
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Arka Plan */}
      <LinearGradient
        colors={["#83b3faff", "#2b5194ff", "#1b3463ff", "#0f1d36ff", "#000000"]}
        style={styles.background}
      />

      <FlatList
        data={Ayet} // Veri kaynağı
        keyExtractor={(item) => item.id.toString()} // Her öğe için benzersiz anahtar
        renderItem={({ item }) => <FloatingCard item={item} />} // Her öğenin nasıl çizileceği
        // Listenin en üstündeki Başlık Kısmı
        numColumns={2}
        ListHeaderComponent={renderHeader}
        // Listenin en altındaki boşluk (Footer)
        ListFooterComponent={<View style={{ height: 50 }} />}
        // İçerik stilleri (Padding vb.)
        contentContainerStyle={styles.scrollContent}
        // Performans ayarları (isteğe bağlı)
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
      />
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
    paddingTop: 60,
    paddingHorizontal: 10,
    paddingBottom: 40,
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
    // marginBottom'ı renderHeader içindeki View'a taşıdım
    // ama burada kalsa da sorun olmazdı.
    fontStyle: "italic",
  },
  cardContainer: {
    marginBottom: 25,
    alignItems: "center",
  },
  glassCard: {
    width: width * 0.85,
    paddingHorizontal: 15, // Biraz artırdım, yazı kenara yapışmasın
    paddingVertical: 15, // Biraz artırdım
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
  },
  ayetText: {
    fontSize: 18,
    color: "#fff",
    fontStyle: "italic",
    textAlign: "center",
    fontWeight: "500",
    lineHeight: 26, // Okunabilirliği artırmak için satır aralığı ekledim
  },
  surahText: {
    fontSize: 14,
    color: "#aaccff",
    textAlign: "right",
    marginTop: 15,
    fontWeight: "bold",
  },
});
