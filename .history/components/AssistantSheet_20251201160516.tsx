// components/AssistantSheet.tsx
import { imamRobo } from "@/lib/gemini";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  EmitterSubscription,
  FlatList,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconSymbol from "./IconSymbol";

const { height } = Dimensions.get("window");
const SHEET_HEIGHT = height * 0.6; // sheet yüksekliği
const SNAP_POINT = SHEET_HEIGHT; // mantıksal isimlendirme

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
  const keyboardHeightRef = useRef(0);
  const keyboardShowSub = useRef<EmitterSubscription | null>(null);
  const keyboardHideSub = useRef<EmitterSubscription | null>(null);

  // Helper: hedef translateY hesapla
  const getOpenTranslateY = (keyboardHeight = 0) => {
    // sheet üst kenarının ekran içindeki Y konumu
    const openY = height - SHEET_HEIGHT - keyboardHeight;
    // sınır: 0'dan küçük olmasın
    return Math.max(0, openY);
  };

  useEffect(() => {
    // Klavye listener'ları
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    keyboardShowSub.current = Keyboard.addListener(showEvent, (ev: any) => {
      const kH = ev.endCoordinates ? ev.endCoordinates.height : 0;
      keyboardHeightRef.current = kH;
      if (visible) {
        Animated.timing(translateY, {
          toValue: getOpenTranslateY(kH),
          duration: 200,
          useNativeDriver: true,
        }).start();
      }
    });

    keyboardHideSub.current = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      if (visible) {
        Animated.timing(translateY, {
          toValue: getOpenTranslateY(350),
          duration: 180,
          useNativeDriver: true,
        }).start();
      }
    });

    return () => {
      keyboardShowSub.current?.remove();
      keyboardHideSub.current?.remove();
    };
  }, [visible, translateY]);

  useEffect(() => {
    if (visible) {
      // Açılırken klavye açıksa onu hesaba kat
      const target = getOpenTranslateY(keyboardHeightRef.current);
      Animated.timing(translateY, {
        toValue: target - 350,
        duration: 260,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: height,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, translateY]);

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
      // Gemini çağrısı (senin lib/gemini adaptörüne göre çalışır)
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
      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 50);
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
  const [autoScroll, setAutoScroll] = useState(true);
  const flatListRef = useRef(null);

  // Kullanıcı kaydırdığında çalışır
  const handleScroll = (event) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;

    const isAtBottom =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - 80;

    // En alta yakınsa auto-scroll aktif olsun
    if (isAtBottom) {
      setAutoScroll(true);
    } else {
      // Yukarı kaydırıyorsa kapat
      setAutoScroll(false);
    }
  };

  // Yeni mesaj geldiğinde
  useEffect(() => {
    if (autoScroll && flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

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
      <View style={[styles.sheet, { height: SHEET_HEIGHT }]}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <Text style={styles.title}>Yapay Zeka Asistanı</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <IconSymbol family="Ionicons" name="close" size={22} color="#999" />
          </TouchableOpacity>
        </View>

        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 12,
            flexGrow: 1,
          }}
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
                  item.from === "user" ? { color: "#111" } : { color: "#fff" },
                ]}
              >
                {item.text}
              </Text>
            </View>
          )}
          onContentSizeChange={() =>
            flatRef.current?.scrollToEnd({ animated: true })
          }
          onScroll={handleScroll}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
        />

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
    backgroundColor: "#16213bff",

    //backgroundColor: "#0F172A",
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
    backgroundColor: "#0F172A",
    alignSelf: "center",
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  title: { flex: 1, fontSize: 16, fontWeight: "600", color: "#fff" },
  closeBtn: { padding: 6 },
  msgRow: {
    marginVertical: 6,
    maxWidth: "85%",
    padding: 10,
    borderRadius: 12,
  },
  msgUser: {
    backgroundColor: "#9ebbffff",
    alignSelf: "flex-end",
  },
  msgAssistant: {
    backgroundColor: "#0F172A",
    alignSelf: "flex-start",
  },
  msgText: { fontSize: 14, lineHeight: 20 },
  inputRow: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    backgroundColor: "#0F172A",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#16213bff",
    color: "#fff",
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
