import IconSymbol from "@/components/IconSymbol";
import React, { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
// Lütfen AppProvider dosyanız nerede kayıtlıysa oradan import edin:
import { useAppConfig } from "@/context/AppProvider";

// --- TAKVİM TÜRKÇELEŞTİRME ---
LocaleConfig.locales["tr"] = {
  monthNames: [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ],
  monthNamesShort: [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
  ],
  dayNames: [
    "Pazar",
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
  ],
  dayNamesShort: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"],
  today: "Bugün",
};
LocaleConfig.defaultLocale = "tr";

// --- BUTON BİLEŞENİ (Senin UI Tasarımın) ---
const TimeButton = ({ id, label, isSelected, onToggle, index }: any) => {
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.9,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
    }).start();
    onToggle(id);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ flex: 1 }}
    >
      <Animated.View
        style={[
          styles.touc,
          {
            borderColor: isSelected ? "#41ffc0c5" : "#ff5e5eff",
            transform: [{ scale: scaleValue }],
            borderTopRightRadius: index === 4 ? 10 : 20,
            borderBottomRightRadius: index === 4 ? 10 : 20,
            borderTopLeftRadius: index === 0 ? 10 : 20,
            borderBottomLeftRadius: index === 0 ? 10 : 20,
          },
        ]}
      >
        <IconSymbol
          family="Ionicons"
          name="radio-button-on"
          size={24}
          color={isSelected ? "#41ffc0c5" : "#ff5e5eff"}
        />
        <Text style={{ color: "white", fontSize: 11 }}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
};

// --- ANA EKRAN ---
const CalendarTrackerScreen = () => {
  // 1. CONTEXT BAĞLANTISI: Verileri ve fonksiyonu buradan alıyoruz
  const { settings, toggleWorship } = useAppConfig();

  // Local state sadece UI (takvim görünürlüğü ve seçili gün) için kaldı
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [calendarVisible, setCalendarVisible] = useState(false);

  // Veritabanındaki geçmişi alıyoruz
  const history = settings.worshipHistory || {};

  const vakitler = [
    { id: 0, label: "Sabah" },
    { id: 1, label: "Öğle" },
    { id: 2, label: "İkindi" },
    { id: 3, label: "Akşam" },
    { id: 4, label: "Yatsı" },
  ];

  // Seçili günün verisini getir
  const currentData = history[selectedDate] || [];

  // Toggle işlemi artık Context'teki fonksiyonu çağırıyor (Kalıcı Kayıt)
  const handleToggleVakit = (vakitId: number) => {
    toggleWorship(selectedDate, vakitId);
  };

  // Takvimde işaretlenecek günleri hazırla
  const getMarkedDates = () => {
    const marks: any = {};

    // Geçmiş verileri işaretle
    Object.keys(history).forEach((date) => {
      const count = history[date].length;
      if (count > 0) {
        marks[date] = {
          marked: true,
          dotColor: count === 5 ? "#41ffc0c5" : "#ff5e5eff",
        };
      }
    });

    // Seçili günü ayrıca belirt
    marks[selectedDate] = {
      ...marks[selectedDate],
      selected: true,
      selectedColor: "#334155",
      selectedTextColor: "#41ffc0c5",
    };

    return marks;
  };

  return (
    <View style={styles.screen}>
      {/* 1. ÜST BİLGİ ALANI */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
          backgroundColor: "#334155",
          borderRadius: 20,
          marginHorizontal: 15,
        }}
      >
        <Text style={styles.dateTitle}>
          {selectedDate === today ? "Bugün" : selectedDate + " İbadetleri"}
        </Text>

        <Text style={styles.summaryText}>
          {currentData.length === 5
            ? "Maşallah! 🎉"
            : `${5 - currentData.length} vakit Kılınacak.`}
        </Text>
      </View>

      {/* 2. BUTONLAR VE TAKVİM BUTONU */}
      <View style={styles.trackerContainer}>
        {/* Takvim Aç/Kapa Butonu */}
        <Pressable
          style={{
            justifyContent: "center",
            alignItems: "center",
            gap: 5,
            paddingVertical: 8,
            paddingHorizontal: 8,
            borderRadius: 20,
            backgroundColor: "#334155",
          }}
          onPress={() => setCalendarVisible(!calendarVisible)}
        >
          <IconSymbol
            family="Ionicons"
            name="calendar"
            size={48}
            color={calendarVisible ? "#41ffc0c5" : "#b6c1cd"}
          />
        </Pressable>

        {/* Vakit Butonları */}
        {vakitler.map((vakit, index) => (
          <TimeButton
            key={vakit.id}
            id={vakit.id}
            label={vakit.label}
            isSelected={currentData.includes(vakit.id)}
            onToggle={handleToggleVakit}
            index={index}
          />
        ))}
      </View>

      {/* 3. TAKVİM (Görünürlük toggle'a bağlı) */}
      {calendarVisible && (
        <Calendar
          current={selectedDate}
          onDayPress={(day: any) => {
            setSelectedDate(day.dateString);
          }}
          markedDates={getMarkedDates()}
          theme={{
            backgroundColor: "#1e293b",
            calendarBackground: "#1e293b",
            textSectionTitleColor: "#b6c1cd",
            selectedDayBackgroundColor: "#00adf5",
            selectedDayTextColor: "#ffffff",
            todayTextColor: "#41ffc0c5",
            dayTextColor: "#ffffff",
            textDisabledColor: "#444",
            monthTextColor: "#ffffff",
            arrowColor: "#41ffc0c5",
          }}
          style={{ borderRadius: 15, marginTop: 10 }}
        />
      )}
    </View>
  );
};

export default CalendarTrackerScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0f172a",
    paddingHorizontal: 15,
  },
  dateTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
    textAlign: "center",
  },
  trackerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1e293b",
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRadius: 25,
    gap: 5,
  },
  touc: {
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#334155",
    borderWidth: 1,
    width: "100%",
  },
  summaryText: {
    color: "#94a3b8",
    textAlign: "center",
    fontSize: 14,
  },
});
