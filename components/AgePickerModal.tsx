import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from "react-native";

const ITEM_HEIGHT = 52;
const VISIBLE_ITEMS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

interface DateValue {
  day: number;
  month: number;
  year: number;
}

interface AgePickerModalProps {
  visible: boolean;
  value?: DateValue;
  onConfirm: (date: DateValue) => void;
  onClose: () => void;
  theme: any;
}

const MONTHS = [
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
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 100 }, (_, i) => currentYear - i);

function getDaysInMonth(month: number, year: number) {
  return new Date(year, month, 0).getDate();
}

// ── Tek sütun bileşeni ──────────────────────────────────────────────
interface ColumnProps {
  data: (number | string)[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  theme: any;
  formatter: (v: number | string) => string;
  flex: number;
}

const Column: React.FC<ColumnProps> = ({
  data,
  selectedIndex,
  onSelect,
  theme,
  formatter,
  flex,
}) => {
  const flatListRef = useRef<FlatList>(null);
  const paddedData = [null, null, ...data, null, null];

  const handleViewable = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length >= 3) {
        const mid = viewableItems[Math.floor(viewableItems.length / 2)];
        if (mid && mid.item !== null && mid.index !== null) {
          const realIndex = (mid.index as number) - 2;
          if (realIndex >= 0 && realIndex < data.length) {
            onSelect(realIndex);
          }
        }
      }
    },
    [data, onSelect],
  );

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 });

  const renderItem = ({
    item,
  }: {
    item: number | string | null;
    index: number;
  }) => {
    if (item === null) return <View style={{ height: ITEM_HEIGHT }} />;

    const realIndex = (data as any[]).findIndex((d) => d === item);
    const distance = Math.abs(realIndex - selectedIndex);
    const isSelected = realIndex === selectedIndex;
    const opacity =
      distance === 0 ? 1 : distance === 1 ? 0.5 : distance === 2 ? 0.22 : 0.08;
    const fontSize = distance === 0 ? 21 : distance === 1 ? 16 : 13;

    return (
      <Pressable
        onPress={() => {
          onSelect(realIndex);
          flatListRef.current?.scrollToIndex({
            index: realIndex + 2,
            animated: true,
          });
        }}
        style={styles.itemContainer}
      >
        <Text
          allowFontScaling={false}
          style={{
            color: isSelected ? theme.accent : theme.text.level2,
            opacity,
            fontSize,
            fontWeight: isSelected ? "800" : "400",
            letterSpacing: isSelected ? -0.5 : 0,
            textAlign: "center",
          }}
        >
          {formatter(item as any)}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex }}>
      <FlatList
        ref={flatListRef}
        data={paddedData}
        keyExtractor={(_, idx) => String(idx)}
        renderItem={renderItem as any}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        initialScrollIndex={selectedIndex}
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        onViewableItemsChanged={handleViewable}
        viewabilityConfig={viewabilityConfig.current}
        style={{ height: PICKER_HEIGHT }}
      />
    </View>
  );
};

// ── Ana modal ──────────────────────────────────────────────────────
const AgePickerModal: React.FC<AgePickerModalProps> = ({
  visible,
  value,
  onConfirm,
  onClose,
  theme,
}) => {
  const today = new Date();
  const initDay = value?.day ?? today.getDate();
  const initMonth = value?.month ?? today.getMonth() + 1;
  const initYear = value?.year ?? today.getFullYear() - 18;

  const [dayIdx, setDayIdx] = useState(Math.max(0, initDay - 1));
  const [monthIdx, setMonthIdx] = useState(Math.max(0, initMonth - 1));
  const [yearIdx, setYearIdx] = useState(
    Math.max(0, YEARS.indexOf(initYear) >= 0 ? YEARS.indexOf(initYear) : 18),
  );

  useEffect(() => {
    if (!visible) return;
    const now = new Date();
    const d = value?.day ?? now.getDate();
    const m = value?.month ?? now.getMonth() + 1;
    const y = value?.year ?? now.getFullYear() - 18;
    setDayIdx(Math.max(0, d - 1));
    setMonthIdx(Math.max(0, m - 1));
    setYearIdx(Math.max(0, YEARS.indexOf(y) >= 0 ? YEARS.indexOf(y) : 18));
  }, [visible, value?.day, value?.month, value?.year]);

  const selectedYear = YEARS[yearIdx];
  const selectedMonth = monthIdx + 1;
  const maxDay = getDaysInMonth(selectedMonth, selectedYear);
  const validDays = Array.from({ length: maxDay }, (_, i) => i + 1);

  // Seçili günü ayın max günüyle sınırla
  const selectedDay = Math.min(dayIdx + 1, maxDay);
  const safeDayIdx = selectedDay - 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.ui.level2 }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Handle */}
          <View style={[styles.handle, { backgroundColor: theme.ui.level4 }]} />

          <Text
            allowFontScaling={false}
            style={[styles.title, { color: theme.text.level1 }]}
          >
            Doğum Tarihi
          </Text>

          {/* Kolon başlıkları */}
          <View style={styles.labelsRow}>
            {(
              [
                { label: "GÜN", flex: 1 },
                { label: "AY", flex: 1.8 },
                { label: "YIL", flex: 1.2 },
              ] as const
            ).map((l) => (
              <View
                key={l.label}
                style={{ flex: l.flex, alignItems: "center" }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.text.level4,
                    fontSize: 10,
                    fontWeight: "700",
                    letterSpacing: 1.2,
                  }}
                >
                  {l.label}
                </Text>
              </View>
            ))}
          </View>

          {/* Picker kapsayıcı */}
          <View
            style={[styles.pickerWrapper, { borderColor: theme.ui.level4 }]}
          >
            {/* Seçim bandı */}
            <View
              pointerEvents="none"
              style={[
                styles.selectionBand,
                {
                  backgroundColor: theme.accent + "18",
                  borderColor: theme.accent + "55",
                  top: ITEM_HEIGHT * 2,
                  height: ITEM_HEIGHT,
                },
              ]}
            />
            {/* Üst/Alt fade */}
            <View
              pointerEvents="none"
              style={[styles.fadeTop, { backgroundColor: theme.ui.level2 }]}
            />
            <View
              pointerEvents="none"
              style={[styles.fadeBottom, { backgroundColor: theme.ui.level2 }]}
            />

            {/* Kolonlar */}
            <View style={styles.columnsRow}>
              <Column
                data={validDays}
                selectedIndex={safeDayIdx}
                onSelect={(i) => setDayIdx(i)}
                theme={theme}
                formatter={(v) => String(v).padStart(2, "0")}
                flex={1}
              />
              <View
                style={[styles.divider, { backgroundColor: theme.ui.level4 }]}
              />
              <Column
                data={Array.from({ length: 12 }, (_, i) => i + 1)}
                selectedIndex={monthIdx}
                onSelect={setMonthIdx}
                theme={theme}
                formatter={(v) => MONTHS[Number(v) - 1]}
                flex={1.8}
              />
              <View
                style={[styles.divider, { backgroundColor: theme.ui.level4 }]}
              />
              <Column
                data={YEARS}
                selectedIndex={yearIdx}
                onSelect={setYearIdx}
                theme={theme}
                formatter={(v) => String(v)}
                flex={1.2}
              />
            </View>
          </View>

          {/* Onayla butonu */}
          <Pressable
            onPress={() =>
              onConfirm({
                day: selectedDay,
                month: selectedMonth,
                year: selectedYear,
              })
            }
            style={[styles.confirmBtn, { backgroundColor: theme.accent }]}
          >
            <Text allowFontScaling={false} style={styles.confirmText}>
              {`${String(selectedDay).padStart(2, "0")} ${MONTHS[monthIdx]} ${selectedYear}`}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default AgePickerModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#00000088",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 44,
    alignItems: "center",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  labelsRow: {
    flexDirection: "row",
    width: "100%",
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  pickerWrapper: {
    width: "100%",
    height: PICKER_HEIGHT,
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    position: "relative",
    marginBottom: 24,
  },
  selectionBand: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    zIndex: 2,
    borderRadius: 10,
  },
  fadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT * 2,
    zIndex: 3,
    opacity: 0.78,
  },
  fadeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT * 2,
    zIndex: 3,
    opacity: 0.78,
  },
  columnsRow: {
    flexDirection: "row",
    height: PICKER_HEIGHT,
  },
  divider: {
    width: 1,
    height: PICKER_HEIGHT,
    opacity: 0.35,
  },
  itemContainer: {
    height: ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  confirmBtn: {
    width: "100%",
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
  },
  confirmText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
});
