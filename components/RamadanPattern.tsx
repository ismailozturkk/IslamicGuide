import { useSettings } from "@/context/SettingsContext";
import React, { useMemo } from "react";
import { Dimensions, Image, View } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const RamadanPattern = ({ opacity = 0.5 }) => {
  const { settingsState } = useSettings();
  const patternImages = [
    require("../assets/ramadanPattern/1.png"),
    require("../assets/ramadanPattern/2.png"),
    require("../assets/ramadanPattern/3.png"),
    require("../assets/ramadanPattern/4.png"),
    require("../assets/ramadanPattern/5.png"),
    require("../assets/ramadanPattern/6.png"),
    require("../assets/ramadanPattern/7.png"),
    require("../assets/ramadanPattern/8.png"),
    require("../assets/ramadanPattern/9.png"),
    require("../assets/ramadanPattern/10.png"),
    require("../assets/ramadanPattern/11.png"),
    require("../assets/ramadanPattern/12.png"),
    require("../assets/ramadanPattern/13.png"),
    require("../assets/ramadanPattern/14.png"),
    require("../assets/ramadanPattern/15.png"),
    require("../assets/ramadanPattern/16.png"),
    require("../assets/ramadanPattern/17.png"),
    require("../assets/ramadanPattern/18.png"),
    require("../assets/ramadanPattern/19.png"),
    require("../assets/ramadanPattern/20.png"),
    require("../assets/ramadanPattern/21.png"),
    require("../assets/ramadanPattern/22.png"),
    require("../assets/ramadanPattern/23.png"),
    require("../assets/ramadanPattern/24.png"),
    require("../assets/ramadanPattern/25.png"),
    require("../assets/ramadanPattern/26.png"),
    require("../assets/ramadanPattern/27.png"),
    require("../assets/ramadanPattern/28.png"),
    require("../assets/ramadanPattern/29.png"),
    require("../assets/ramadanPattern/30.png"),
    require("../assets/ramadanPattern/31.png"),
    require("../assets/ramadanPattern/32.png"),
    require("../assets/ramadanPattern/33.png"),
    require("../assets/ramadanPattern/34.png"),
    require("../assets/ramadanPattern/35.png"),
    require("../assets/ramadanPattern/36.png"),
    require("../assets/ramadanPattern/37.png"),
    require("../assets/ramadanPattern/38.png"),
    require("../assets/ramadanPattern/39.png"),
    require("../assets/ramadanPattern/40.png"),
    require("../assets/ramadanPattern/41.png"),
    require("../assets/ramadanPattern/42.png"),
    require("../assets/ramadanPattern/43.png"),
    require("../assets/ramadanPattern/44.png"),
    require("../assets/ramadanPattern/45.png"),
    require("../assets/ramadanPattern/46.png"),
    require("../assets/ramadanPattern/47.png"),
    require("../assets/ramadanPattern/48.png"),
    require("../assets/ramadanPattern/49.png"),
    require("../assets/ramadanPattern/50.png"),
    require("../assets/ramadanPattern/51.png"),
    require("../assets/ramadanPattern/52.png"),
    require("../assets/ramadanPattern/53.png"),
    require("../assets/ramadanPattern/54.png"),
    require("../assets/ramadanPattern/55.png"),
    require("../assets/ramadanPattern/56.png"),
    require("../assets/ramadanPattern/57.png"),
    require("../assets/ramadanPattern/58.png"),
    require("../assets/ramadanPattern/59.png"),
    require("../assets/ramadanPattern/60.png"),
    require("../assets/ramadanPattern/61.png"),
    require("../assets/ramadanPattern/62.png"),
    require("../assets/ramadanPattern/63.png"),
    require("../assets/ramadanPattern/64.png"),
    require("../assets/ramadanPattern/65.png"),
    require("../assets/ramadanPattern/66.png"),
    require("../assets/ramadanPattern/67.png"),
    require("../assets/ramadanPattern/68.png"),
    require("../assets/ramadanPattern/69.png"),
    require("../assets/ramadanPattern/70.png"),
    require("../assets/ramadanPattern/71.png"),
    require("../assets/ramadanPattern/72.png"),
    require("../assets/ramadanPattern/73.png"),
    require("../assets/ramadanPattern/74.png"),
    require("../assets/ramadanPattern/75.png"),
    require("../assets/ramadanPattern/76.png"),
    require("../assets/ramadanPattern/77.png"),
    require("../assets/ramadanPattern/78.png"),
    require("../assets/ramadanPattern/79.png"),
    require("../assets/ramadanPattern/80.png"),
    require("../assets/ramadanPattern/81.png"),
  ];

  const opacityValue = opacity;

  // Izgara (Grid) mantığı ile öğeleri dağıtıyoruz (Üst üste binmeyi önlemek ve boşlukları doldurmak için)
  const items = useMemo(() => {
    const cols = 5; // Ekranı yatayda 5 bölmeye ayırıyoruz
    const rows = 9; // Ekranı dikeyde 9 bölmeye ayırıyoruz
    const cellWidth = SCREEN_WIDTH / cols;
    const cellHeight = SCREEN_HEIGHT / rows;
    const generatedItems = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const size = Math.random() * 15 + 25; // 25px - 40px arası daha küçük ve zarif boyutlar

        // Her hücrenin (cell) sol üst köşesini baz alıp, hücre içinde rastgele kaydırıyoruz
        // Hücre sınırları dışına çıkmaması için 'size' değerini hesaba katıyoruz
        const top = r * cellHeight + Math.random() * (cellHeight - size);
        const left = c * cellWidth + Math.random() * (cellWidth - size);

        const opacity = opacityValue; // Arka planda çok hafif ve derinlikli durması için
        const imgIndex = Math.floor(Math.random() * patternImages.length);

        generatedItems.push({ top, left, size, opacity, imgIndex });
      }
    }
    // Diziyi karıştırıyoruz ki görsel sıralama tamamen rastgele görünsün
    return generatedItems.sort(() => Math.random() - 0.5);
  }, []);

  if (!settingsState.showRamadanPattern) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      {/* <View
        style={{
          width: "100%",
          height: 50,
          flexDirection: "row",
          justifyContent: "center",
          position: "absolute",
          top: 0,
          left: 0,
        }}
      >
        {[...Array(10)].map((_, index) => (
          <Image
            key={index}
            source={patternImages[1]}
            style={{ width: "10%", height: "100%", opacity: 0.15 }}
          />
        ))}
      </View> */}

      {/* Rastgele dağıtılmış desenler */}
      {items.map((item, index) => (
        <View
          key={index}
          style={{
            width: item.size,
            height: item.size,
            position: "absolute",
            top: item.top,
            left: item.left,
            opacity: opacityValue,
          }}
        >
          <Image
            source={patternImages[item.imgIndex]}
            style={{ width: "100%", height: "100%" }}
            resizeMode="contain"
          />
        </View>
      ))}
    </View>
  );
};

export default RamadanPattern;
