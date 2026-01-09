// components/AssistantSheet.tsx
import { imamRobo } from "@/lib/gemini";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconSymbol from "./IconSymbol";

const { height } = Dimensions.get("window");
const SHEET_HEIGHT = height * 0.6; // Ekranın %60'ı

type Message = { id: string; from: "user" | "assistant"; text: string };

export default function AssistantSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "m1",
      from: "assistant",
      text: "Merhaba! Nasıl yardımcı olabilirim?",
    },
  ]);
  const flatRef = useRef<FlatList>(null);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      from: "user",
      text: input.trim(),
    };
    setMessages((m) => [...m, userMsg]);
    const userText = input.trim();
    setInput("");

    // Klavyeyi kapatmaya gerek yok, kullanıcı ardışık yazmak isteyebilir.
    // İstersen: Keyboard.dismiss();

    try {
      const result = await imamRobo.generateContent(userText);
      const response = result.response?.text
        ? result.response.text()
        : "Cevap alınamadı.";

      const assistantMsg: Message = {
        id: "a" + Date.now().toString(),
        from: "assistant",
        text: response,
      };

      setMessages((m) => [...m, assistantMsg]);
      // Mesaj gelince listeyi aşağı kaydır
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      const failMsg: Message = {
        id: "e" + Date.now().toString(),
        from: "assistant",
        text: "⚠️ Üzgünüm, şu anda yanıt veremedim.",
      };
      console.log(err);
      setMessages((m) => [...m, failMsg]);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose} // Android geri tuşu için
      statusBarTranslucent // Android status bar arkasına geçmesi için
    >
      {/* Klavye açıldığında yukarı kayması için */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {/* Arka plandaki boşluğa tıklayınca kapatma */}
        <TouchableWithoutFeedback onPress={onClose}>
          <LinearGradient
            colors={["rgba(0, 0, 0, 0)", "#00000080", "rgba(0, 0, 0, 0)"]}
            style={{ flex: 1 }}
          />
        </TouchableWithoutFeedback>

        {/* Asıl Bottom Sheet Alanı */}
        <View
          style={[
            styles.sheet,
            { height: SHEET_HEIGHT, paddingBottom: insets.bottom },
          ]}
        >
          {/* Sürükleme Çubuğu (Görsel) */}
          <View style={styles.handle} />

          {/* Başlık Alanı */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>Yapay Zeka Asistanı</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <IconSymbol
                family="Ionicons"
                name="close"
                size={22}
                color="#999"
              />
            </TouchableOpacity>
          </View>

          {/* Mesaj Listesi */}
          <FlatList
            ref={flatRef}
            data={messages}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.msgRow,
                  item.from === "user" ? styles.msgUser : styles.msgAssistant,
                ]}
              >
                <Text
                  style={[
                    styles.msgText,
                    item.from === "user"
                      ? { color: "#111" }
                      : { color: "#fff" },
                  ]}
                >
                  {item.text}
                </Text>
              </View>
            )}
            onContentSizeChange={() =>
              flatRef.current?.scrollToEnd({ animated: true })
            }
            showsVerticalScrollIndicator={false}
          />

          {/* Input Alanı */}
          <View style={styles.inputRow}>
            <TextInput
              placeholder="Sorunuzu yazın..."
              value={input}
              placeholderTextColor={"#999"}
              onChangeText={setInput}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              style={styles.input}
            />
            <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
              <IconSymbol
                family="Ionicons"
                name="send"
                size={20}
                color="#ffffffff"
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)", // Yarı saydam arka plan
  },
  sheet: {
    backgroundColor: "#16213bff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
    // Gölge efektleri
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: -5 },
    shadowRadius: 10,
    elevation: 20,
  },
  handle: {
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 5,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  closeBtn: {
    padding: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexGrow: 1,
  },
  msgRow: {
    marginVertical: 4,
    maxWidth: "85%",
    padding: 12,
    borderRadius: 16,
  },
  msgUser: {
    backgroundColor: "#9ebbffff",
    alignSelf: "flex-end",
    borderBottomRightRadius: 2,
  },
  msgAssistant: {
    backgroundColor: "#2e3b55", // Biraz daha açık ton, okunabilirlik için
    alignSelf: "flex-start",
    borderBottomLeftRadius: 2,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  inputRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#0F172A",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    backgroundColor: "#1e293b",
    color: "#fff",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  sendBtn: {
    marginLeft: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
  },
});
