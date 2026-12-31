import { useTheme } from "@/hooks/useTheme";
import React, { memo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { AnimatedBottomSheet } from "./AnimatedBottomSheet";

type SaveDraftModalProps = {
  draftName: string;
  saving: boolean;
  visible: boolean;
  onChangeDraftName: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
};

function SaveDraftModalComponent({
  draftName,
  saving,
  visible,
  onChangeDraftName,
  onClose,
  onSave,
}: SaveDraftModalProps) {
  const theme = useTheme();

  return (
    <AnimatedBottomSheet
      visible={visible}
      onClose={onClose}
      keyboardAvoiding
      closeDisabled={saving}
    >
      <View style={[styles.dialogBox, { backgroundColor: theme.ui.level1 }]}>
        <Text
          allowFontScaling={false}
          style={[styles.dialogTitle, { color: theme.text.level1 }]}
        >
          Taslağı Kaydet
        </Text>
        <TextInput
          style={[
            styles.dialogInput,
            {
              backgroundColor: theme.ui.level2,
              color: theme.text.level1,
              borderColor: theme.ui.level3,
            },
          ]}
          placeholder="Taslak Adı (örn: Cuma Mesajı)"
          placeholderTextColor={theme.text.level4}
          value={draftName}
          onChangeText={onChangeDraftName}
          autoFocus
          editable={!saving}
        />
        <View style={styles.dialogActions}>
          <TouchableOpacity
            onPress={onClose}
            disabled={saving}
            style={[styles.dialogButton, { opacity: saving ? 0.4 : 1 }]}
          >
            <Text
              allowFontScaling={false}
              style={[styles.dialogButtonText, { color: theme.text.level3 }]}
            >
              İptal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onSave}
            disabled={saving}
            style={[
              styles.dialogButton,
              {
                backgroundColor: theme.accent,
                borderRadius: 8,
                opacity: saving ? 0.6 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text
                allowFontScaling={false}
                style={[styles.dialogButtonText, { color: "#fff" }]}
              >
                Kaydet
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </AnimatedBottomSheet>
  );
}

export const SaveDraftModal = memo(SaveDraftModalComponent);

const styles = StyleSheet.create({
  dialogBox: {
    margin: 20,
    borderRadius: 20,
    padding: 20,
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 16,
  },
  dialogInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 20,
  },
  dialogActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  dialogButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    minWidth: 80,
    alignItems: "center",
  },
  dialogButtonText: {
    fontSize: 14,
    fontWeight: "800",
  },
});
