// components/AssistantSheet.tsx
import { imamRobo } from "@/lib/gemini";
import { LinearGradient } from "expo-linear-gradient";
import LottieView from "lottie-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Keyboard,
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
const SHEET_HEIGHT = height * 0.95; // Ekranın %60'ı
const SHEET_HEIGHT_KEYBOARD = height * 0.55; // Ekranın %60'ı

type Message = { id: string; from: "user" | "assistant"; text: string };

export default function AssistantSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [loadingMessage, setLoadingMessage] = useState(false);
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "m1",
      from: "assistant",
      text: "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?",
    },
  ]);
  const flatRef = useRef<FlatList>(null);

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    // Klavye açılınca tetiklenir
    const showListener = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });

    // Klavye kapanınca tetiklenir
    const hideListener = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    // Component ekrandan gidince dinlemeyi bırak (Cleanup)
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  const sendMessage = async () => {
    if (!input.trim()) return;
    setLoadingMessage(true);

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
      setLoadingMessage(false);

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
      setLoadingMessage(false);
    } finally {
      setLoadingMessage(false);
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
        style={{ flex: 1, justifyContent: "flex-end" }}
      >
        {/* Arka plandaki boşluğa tıklayınca kapatma */}
        <TouchableWithoutFeedback onPress={onClose}>
          <LinearGradient
            colors={["#00000000", "#000000aa", "#000000dd", "#000000ff"]}
            style={{
              flex: 1,
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
        </TouchableWithoutFeedback>

        {/* Asıl Bottom Sheet Alanı */}
        <View
          style={[
            styles.sheet,
            {
              maxHeight: isKeyboardVisible
                ? SHEET_HEIGHT_KEYBOARD
                : SHEET_HEIGHT,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          {/* Sürükleme Çubuğu (Görsel) */}

          {/* Başlık Alanı */}
          <View style={styles.headerRow}>
            <View style={styles.handle} />
            <View
              style={{
                flex: 1,
                height: 50,
                width: "100%",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setMessages([
                    {
                      id: "m1",
                      from: "assistant",
                      text: "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?",
                    },
                  ]);
                }}
              >
                <IconSymbol
                  family="AntDesign"
                  name="clear"
                  size={24}
                  color="#ffffff4d"
                />
              </TouchableOpacity>
              <Text style={styles.title}>Yapay Zeka Asistanı</Text>
              <TouchableOpacity activeOpacity={0.8} onPress={onClose}>
                <IconSymbol
                  family="FontAwesome"
                  name="close"
                  size={24}
                  color="#ffffff4d"
                />
              </TouchableOpacity>
            </View>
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
            ListFooterComponent={() =>
              loadingMessage && (
                <View
                  style={{
                    backgroundColor: "#2e3b55", // Biraz daha açık ton, okunabilirlik için
                    alignSelf: "flex-start",

                    borderRadius: 16,
                    borderBottomLeftRadius: 2,
                  }}
                >
                  <LottieView
                    autoPlay
                    loop
                    style={{
                      width: 64,
                      height: 48,
                    }}
                    // Yerel dosya (Önerilen)
                    source={require("../lottie/ChatTypingIndicator.json")}
                  />
                </View>
              )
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
  sheet: {
    margin: 10,
    backgroundColor: "#16213bff",
    borderRadius: 30,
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
    borderRadius: 5,
    backgroundColor: "#ffffff4d",
    alignSelf: "center",
  },
  headerRow: {
    flex: 1,
    height: 55,
    gap: 10,
    paddingVertical: 10,

    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 15,

    borderRadius: 30,

    backgroundColor: "#1c2b4eff",
  },
  title: {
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
    borderRadius: 30,
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: "#0F172A",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 20,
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
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
  },
});
