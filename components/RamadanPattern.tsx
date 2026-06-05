import { useSettings } from "@/context/SettingsContext";
import React, { useMemo } from "react";
import { Dimensions, Image, View } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const clampOpacity = (value: number) => Math.min(1, Math.max(0.1, value));

const RamadanPattern = ({ opacity = 0.5 }) => {
  const { settingsState } = useSettings();
  const patternImages = [
    require("../assets/backgroundIcon/1.png"),
    require("../assets/backgroundIcon/2.png"),
    require("../assets/backgroundIcon/3.png"),
    require("../assets/backgroundIcon/4.png"),
    require("../assets/backgroundIcon/5.png"),
    require("../assets/backgroundIcon/6.png"),
    require("../assets/backgroundIcon/7.png"),
    require("../assets/backgroundIcon/8.png"),
    require("../assets/backgroundIcon/9.png"),
    require("../assets/backgroundIcon/10.png"),
    require("../assets/backgroundIcon/11.png"),
    require("../assets/backgroundIcon/12.png"),
    require("../assets/backgroundIcon/13.png"),
    require("../assets/backgroundIcon/14.png"),
    require("../assets/backgroundIcon/15.png"),
    require("../assets/backgroundIcon/16.png"),
    require("../assets/backgroundIcon/17.png"),
    require("../assets/backgroundIcon/18.png"),
    require("../assets/backgroundIcon/19.png"),
    require("../assets/backgroundIcon/20.png"),
    require("../assets/backgroundIcon/21.png"),
    require("../assets/backgroundIcon/22.png"),
    require("../assets/backgroundIcon/23.png"),
    require("../assets/backgroundIcon/24.png"),
    require("../assets/backgroundIcon/25.png"),
    require("../assets/backgroundIcon/26.png"),
    require("../assets/backgroundIcon/27.png"),
    require("../assets/backgroundIcon/28.png"),
    require("../assets/backgroundIcon/29.png"),
    require("../assets/backgroundIcon/30.png"),
    require("../assets/backgroundIcon/31.png"),
    require("../assets/backgroundIcon/32.png"),
    require("../assets/backgroundIcon/33.png"),
    require("../assets/backgroundIcon/34.png"),
    require("../assets/backgroundIcon/35.png"),
    require("../assets/backgroundIcon/36.png"),
    require("../assets/backgroundIcon/37.png"),
    require("../assets/backgroundIcon/38.png"),
    require("../assets/backgroundIcon/39.png"),
    require("../assets/backgroundIcon/40.png"),
    require("../assets/backgroundIcon/41.png"),
    require("../assets/backgroundIcon/42.png"),
    require("../assets/backgroundIcon/43.png"),
    require("../assets/backgroundIcon/44.png"),
    require("../assets/backgroundIcon/45.png"),
    require("../assets/backgroundIcon/46.png"),
    require("../assets/backgroundIcon/47.png"),
    require("../assets/backgroundIcon/48.png"),
    require("../assets/backgroundIcon/49.png"),
    require("../assets/backgroundIcon/50.png"),
    require("../assets/backgroundIcon/51.png"),
    require("../assets/backgroundIcon/52.png"),
    require("../assets/backgroundIcon/53.png"),
    require("../assets/backgroundIcon/54.png"),
    require("../assets/backgroundIcon/55.png"),
    require("../assets/backgroundIcon/56.png"),
    require("../assets/backgroundIcon/57.png"),
    require("../assets/backgroundIcon/58.png"),
    require("../assets/backgroundIcon/59.png"),
    require("../assets/backgroundIcon/60.png"),
    require("../assets/backgroundIcon/61.png"),
    require("../assets/backgroundIcon/62.png"),
    require("../assets/backgroundIcon/63.png"),
    require("../assets/backgroundIcon/64.png"),
    require("../assets/backgroundIcon/65.png"),
    require("../assets/backgroundIcon/66.png"),
    require("../assets/backgroundIcon/67.png"),
    require("../assets/backgroundIcon/68.png"),
    require("../assets/backgroundIcon/69.png"),
    require("../assets/backgroundIcon/70.png"),
    require("../assets/backgroundIcon/71.png"),
    require("../assets/backgroundIcon/72.png"),
    require("../assets/backgroundIcon/73.png"),
    require("../assets/backgroundIcon/74.png"),
    require("../assets/backgroundIcon/75.png"),
    require("../assets/backgroundIcon/76.png"),
    require("../assets/backgroundIcon/77.png"),
    require("../assets/backgroundIcon/78.png"),
    require("../assets/backgroundIcon/79.png"),
    require("../assets/backgroundIcon/80.png"),
    require("../assets/backgroundIcon/81.png"),
  ];

  const opacityValue = opacity * clampOpacity(settingsState.backgroundIconOpacity);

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

        const imgIndex = Math.floor(Math.random() * patternImages.length);

        generatedItems.push({ top, left, size, imgIndex });
      }
    }
    // Diziyi karıştırıyoruz ki görsel sıralama tamamen rastgele görünsün
    return generatedItems.sort(() => Math.random() - 0.5);
  }, [patternImages.length]);

  if (!settingsState.showRamadanPattern) return null;

  return (
    <View
      pointerEvents="none"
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
