// components/AssistantSheet.tsx
import { imamRobo } from "@/lib/gemini";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height } = Dimensions.get("window");
const SNAP_POINT = height * 0.45; // sheet açıldığında kapladığı yükseklik

type Message = { id: string; from: "user" | "assistant"; text: string };

export default function AssistantSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const translateY = useRef(new Animated.Value(height)).current;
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

  useEffect(() => {
    if (visible) {
      Animated.timing(translateY, {
        toValue: height - (SNAP_POINT + 130),
        duration: 280,
        useNativeDriver: true,
      }).start(() => {
        // focus input istenirse
      });
    } else {
      Animated.timing(translateY, {
        toValue: height,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  // basit gönderme: mesaj ekle ve fake cevap (burayı gerçek AI çağrısına çevir)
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
    Keyboard.dismiss();

    try {
      // Streaming yoksa direkt response:
      const result = await imamRobo.generateContent(userText);
      const response = result.response.text();

      const assistantMsg: Message = {
        id: "a" + Date.now().toString(),
        from: "assistant",
        text: response,
      };

      setMessages((m) => [...m, assistantMsg]);

      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (err) {
      const failMsg: Message = {
        id: "e" + Date.now().toString(),
        from: "assistant",
        text: "⚠️ Üzgünüm, şu anda yanıt veremedim.",
      };

      setMessages((m) => [...m, failMsg]);
    }
  };

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={[
        styles.overlay,
        {
          transform: [{ translateY }],
          paddingBottom: insets.bottom || 16,
        },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 30 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>Yapay Zeka Asistanı</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#333" />
            </TouchableOpacity>
          </View>

          <FlatList
            ref={flatRef}
            data={messages}
            keyExtractor={(i) => i.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}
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
                      ? { color: "#fff" }
                      : { color: "#111" },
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
            style={{ flex: 1 }}
          />

          <View style={styles.inputRow}>
            <TextInput
              placeholder="Sorunuzu yazın..."
              value={input}
              onChangeText={setInput}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              style={styles.input}
            />
            <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "flex-end",
    zIndex: 9999,
  },
  sheet: {
    height: height * 0.6,
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 10,
    elevation: 10,
  },
  handle: {
    width: 48,
    height: 6,
    borderRadius: 4,
    backgroundColor: "#eee",
    alignSelf: "center",
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  title: { flex: 1, fontSize: 16, fontWeight: "600" },
  closeBtn: { padding: 6 },
  msgRow: {
    marginVertical: 6,
    maxWidth: "85%",
    padding: 10,
    borderRadius: 12,
  },
  msgUser: {
    backgroundColor: "#0f172a",
    alignSelf: "flex-end",
  },
  msgAssistant: {
    backgroundColor: "#f1f5f9",
    alignSelf: "flex-start",
  },
  msgText: { fontSize: 14, lineHeight: 20 },
  inputRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#f8fafc",
  },
  sendBtn: {
    marginLeft: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
  },
});
