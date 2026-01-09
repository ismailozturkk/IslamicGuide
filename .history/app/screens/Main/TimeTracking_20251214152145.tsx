import IconSymbol from "@/components/IconSymbol";
import React, { useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const TimeTracking = () => {
  const [timeTrack, setTimeTrack] = useState([]);
  const toggleSayi = (number) => {
    setTimeTrack((prev) => {
      if (prev.includes(number)) {
        // Sayı varsa çıkar (Silme)
        return prev.filter((item) => item !== number);
      } else {
        // Sayı yoksa ekle (Ekleme)
        return [...prev, number];
      }
    });
  };

  const scaleValue = useRef(new Animated.Value(1)).current;

  // Basmaya başladığında çalışır (Küçült)
  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.9, // %90 boyutuna in
      useNativeDriver: true, // Performans için true olmalı
      speed: 50, // Animasyon hızı
      bounciness: 4, // Yaylanma efekti miktarı
    }).start();
  };

  // Basmayı bıraktığında çalışır (Eski haline dön)
  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1, // Tekrar %100 boyutuna dön
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();

    // Asıl işlevi tetikle (Seç/Bırak)
    //onToggle(num);
  };
  return (
    <View>
      <View style={styles.container}>
        <TouchableOpacity
          style={[
            {
              borderColor: timeTrack.includes(0) ? "#41ffc0c5" : "#ff5e5eff",
            },
            styles.touc,
          ]}
          onPress={() => {
            toggleSayi(0);
          }}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(0) ? "#41ffc0c5" : "#ff5e5eff"}
          />
          <Text style={{ color: "white" }}>Sabah</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            {
              borderColor: timeTrack.includes(1) ? "#41ffc0c5" : "#ff5e5eff",
            },
            styles.touc,
          ]}
          onPress={() => {
            toggleSayi(1);
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(1) ? "#41ffc0c5" : "#ff5e5eff"}
          />
          <Text style={{ color: "white" }}>Öğle</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            {
              borderColor: timeTrack.includes(2) ? "#41ffc0c5" : "#ff5e5eff",
            },
            styles.touc,
          ]}
          onPress={() => {
            toggleSayi(2);
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(2) ? "#41ffc0c5" : "#ff5e5eff"}
          />
          <Text style={{ color: "white" }}>İkindi</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            {
              borderColor: timeTrack.includes(3) ? "#41ffc0c5" : "#ff5e5eff",
            },
            styles.touc,
          ]}
          onPress={() => {
            toggleSayi(3);
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(3) ? "#41ffc0c5" : "#ff5e5eff"}
          />
          <Text style={{ color: "white" }}>Akşam</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            {
              borderColor: timeTrack.includes(4) ? "#41ffc0c5" : "#ff5e5eff",
            },
            styles.touc,
          ]}
          onPress={() => {
            toggleSayi(4);
          }}
        >
          <IconSymbol
            family="Ionicons"
            name="radio-button-on"
            size={24}
            color={timeTrack.includes(4) ? "#41ffc0c5" : "#ff5e5eff"}
          />
          <Text style={{ color: "white" }}>Yatsı</Text>
        </TouchableOpacity>
      </View>
      <Text>TimeTracking</Text>
    </View>
  );
};

export default TimeTracking;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1e293b",
    marginHorizontal: 15,
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRadius: 25,
    gap: 5,
  },
  touc: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#334155",
    borderWidth: 1,
  },
});
