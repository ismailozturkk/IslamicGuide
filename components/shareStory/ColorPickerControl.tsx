import { trUpper } from "@/utils/turkishText";
import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import React, { memo, useCallback, useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { normalizeHexColor } from "./helpers";

type ColorPickerControlProps = {
  colors: string[];
  fallbackColor: string;
  inputValue: string;
  label?: string;
  placeholder: string;
  selectedColor: string;
  onInputChange: (value: string) => void;
  onSelectColor: (color: string) => void;
};

function ColorPickerControlComponent({
  colors,
  fallbackColor,
  inputValue,
  label,
  placeholder,
  selectedColor,
  onInputChange,
  onSelectColor,
}: ColorPickerControlProps) {
  const theme = useTheme();
  const [draftValue, setDraftValue] = useState(inputValue);
  const [isFocused, setIsFocused] = useState(false);
  const normalizedInput = normalizeHexColor(draftValue);
  const hasDraftValue = draftValue.trim().length > 0;

  useEffect(() => {
    if (!isFocused) {
      setDraftValue(inputValue);
    }
  }, [inputValue, isFocused]);

  const sanitizeInput = useCallback((value: string) => {
    const hasHash = value.trimStart().startsWith("#");
    const hex = value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6).toUpperCase();
    if (!hex) return hasHash ? "#" : "";
    return hasHash ? `#${hex}` : hex;
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      const nextValue = sanitizeInput(value);
      setDraftValue(nextValue);
      onInputChange(nextValue);
      const color = normalizeHexColor(nextValue);
      if (color) onSelectColor(color);
    },
    [onInputChange, onSelectColor, sanitizeInput],
  );

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    const color = normalizeHexColor(draftValue);
    if (color) {
      setDraftValue(color);
      onInputChange(color);
    }
  }, [draftValue, onInputChange]);

  return (
    <>
      <View style={styles.codeRow}>
        <View
          style={[
            styles.codePreview,
            {
              backgroundColor: normalizedInput ?? fallbackColor,
              borderColor: theme.ui.level4,
            },
          ]}
        />
        <TextInput
          value={draftValue}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          keyboardType="ascii-capable"
          maxLength={7}
          placeholder={placeholder}
          placeholderTextColor={theme.text.level5}
          onChangeText={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          style={[
            styles.codeInput,
            {
              color: theme.text.level1,
              backgroundColor: theme.ui.level2,
              borderColor:
                hasDraftValue && normalizedInput === null
                  ? theme.warning
                  : theme.ui.level3,
            },
          ]}
        />
      </View>

      {label ? (
        <Text
          allowFontScaling={false}
          style={[styles.groupLabel, { color: theme.text.level4 }]}
        >
          {trUpper(label)}
        </Text>
      ) : null}

      <View style={styles.grid}>
        {colors.map((item) => {
          const selected = selectedColor === item;
          return (
            <TouchableOpacity
              key={item}
              activeOpacity={0.78}
              onPress={() => {
                setDraftValue(item);
                onInputChange(item);
                onSelectColor(item);
              }}
              style={[
                styles.swatchButton,
                {
                  borderColor: selected ? theme.accent : theme.ui.level3,
                  backgroundColor: selected
                    ? `${theme.accent}12`
                    : theme.ui.level2,
                },
              ]}
            >
              <View
                style={[
                  styles.swatch,
                  {
                    backgroundColor: item,
                    borderColor:
                      item === "#FFFFFF"
                        ? theme.ui.level4
                        : "rgba(255,255,255,0.34)",
                  },
                ]}
              />
              {selected ? (
                <View
                  style={[
                    styles.swatchCheck,
                    { backgroundColor: theme.accent },
                  ]}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="checkmark"
                    size={10}
                    color="#fff"
                  />
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}

export const ColorPickerControl = memo(ColorPickerControlComponent);

const styles = StyleSheet.create({
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  codePreview: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
  },
  codeInput: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: "900",
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: "900",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  swatchButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
  },
  swatchCheck: {
    position: "absolute",
    right: -3,
    top: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
