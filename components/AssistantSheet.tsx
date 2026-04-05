// components/AssistantSheet.tsx
import { askImamRobo } from "@/lib/gemini"; // 🌟 YENİ: Akıllı fonksiyonumuzu çekiyoruz
import LottieView from "lottie-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Markdown from "react-native-markdown-display";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconSymbol from "./IconSymbol";

import { useUserContent } from "@/context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";
import { BlurView } from "expo-blur";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";

const { height } = Dimensions.get("window");

type Message = {
  id: string;
  from: "user" | "assistant";
  text: string;
  question?: string;
};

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
  const theme = useTheme();

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    userId,
    favorites,
    setFavorites,
    userContentState,
    useAiToken,
    rewardAiTokensWithAd,
  } = useUserContent();

  const generateSimpleId = () => {
    return (
      Date.now().toString() + "_" + Math.random().toString(36).substring(2, 9)
    );
  };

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
    const showListener = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });
    const hideListener = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const hasToken = useAiToken();
    if (!hasToken) {
      Alert.alert(
        "Soru Hakkınız Doldu ⏳",
        "Günlük ücretsiz yapay zeka soru hakkınız doldu. Kısa bir reklam izleyerek 5 soru hakkı daha kazanmak ister misiniz?",
        [
          { text: "İptal", style: "cancel" },
          {
            text: "Reklam İzle",
            onPress: () => {
              rewardAiTokensWithAd();
              Alert.alert("Başarılı", "5 Soru Hakkı Kazandınız!");
            },
          },
        ],
      );
      return;
    }

    setLoadingMessage(true);
    const userText = input.trim();

    const userMsg: Message = {
      id: Date.now().toString(),
      from: "user",
      text: userText,
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");

    try {
      // 🌟 YENİ: Yedek (Fallback) mekanizması olan fonksiyonu direkt çağırıyoruz
      const response = await askImamRobo(userText);

      const assistantMsg: Message = {
        id: "a" + Date.now().toString(),
        from: "assistant",
        text: response,
        question: userText,
      };

      setMessages((m) => [...m, assistantMsg]);
      setLoadingMessage(false);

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

  const toggleChatbotFavorite = (
    messageText: string,
    questionText?: string,
  ) => {
    setFavorites((prev) => {
      const existingFav = prev.find(
        (f) => f.item_type === "chatbot" && f.content?.text === messageText,
      );

      if (existingFav) {
        return prev.filter((f) => f.id !== existingFav.id);
      } else {
        return [
          {
            id: "temp-chat-" + Date.now(),
            user_id: userId,
            item_type: "chatbot",
            item_id: generateSimpleId(),
            content: {
              text: messageText,
              question: questionText || "Bilinmeyen Soru",
              source: "ai",
            },
          },
          ...prev,
        ];
      }
    });
  };
  const screenHeight = Dimensions.get("window").height;

  const markdownStyles = StyleSheet.create({
    body: { color: theme.text.level1, fontSize: 14 },
    strong: { fontWeight: "bold", color: theme.accent },
    em: { fontStyle: "italic" },
    heading1: { color: theme.text.level1, fontSize: 32, fontWeight: "800" },
    heading2: { color: theme.text.level2, fontSize: 24 },
    link: { color: theme.secondaryAccent, textDecorationLine: "underline" },
    bullet_list: {},
    list_item: { flexDirection: "row", alignItems: "flex-start" },
    code_block: {
      backgroundColor: theme.ui.level1,
      padding: 10,
      borderRadius: 5,
      fontFamily: "Courier",
    },
    hr: { borderBottomColor: theme.ui.level4, borderBottomWidth: 2 },
  });

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (isKeyboardVisible) {
            Keyboard.dismiss();
          } else {
            onClose();
          }
        }}
      >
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

      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: "flex-end" }}
        // Android'de Modal içinde çalışması için "padding" veya "height" ekleyin:
        behavior={Platform.OS === "ios" ? "padding" : "padding"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0} // Android'de 0 yetmezse burayı 20-30 yapabilirsiniz
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: screenHeight * 0.9,

              marginBottom: isKeyboardVisible
                ? 10
                : insets.bottom > 0
                  ? insets.bottom + 10
                  : 10,
            },
          ]}
        >
          {/* İçerik aynen kalıyor */}
          <BlurView
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            intensity={80}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.headerRow}>
            <View
              style={{
                width: "100%",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setMessages([
                    {
                      id: "m1",
                      from: "assistant",
                      text: "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?",
                    },
                  ])
                }
              >
                <IconSymbol
                  family="AntDesign"
                  name="clear"
                  size={18}
                  color="#ffffff4d"
                />
              </TouchableOpacity>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <LottieView
                  autoPlay
                  loop
                  style={{ width: 64, height: 64 }}
                  source={require("../lottie/Chatbot.json")}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.title, { color: theme.text.level1 }]}
                >
                  İmam Robo
                </Text>
              </View>
              <TouchableOpacity activeOpacity={0.8} onPress={onClose}>
                <IconSymbol
                  family="FontAwesome"
                  name="close"
                  size={18}
                  color="#ffffff4d"
                />
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            ref={flatRef}
            data={messages}
            keyExtractor={(i) => i.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isFav = favorites.some(
                (f) =>
                  f.item_type === "chatbot" && f.content?.text === item.text,
              );
              const isCopied = copiedId === item.id;

              return (
                <View
                  style={[
                    styles.msgRow,
                    item.from === "user"
                      ? {
                          backgroundColor: `${theme.accent}90`,
                          alignSelf: "flex-end",
                          borderBottomRightRadius: 2,
                        }
                      : {
                          backgroundColor: theme.ui.level2,
                          alignSelf: "flex-start",
                          borderBottomLeftRadius: 2,
                        },
                    item.text !==
                      "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?" &&
                      item.from !== "user" && { paddingBottom: 25 },
                  ]}
                >
                  {item.text ? (
                    <Markdown
                      style={
                        item.from === "user"
                          ? { body: { color: theme.text.level1 } }
                          : markdownStyles
                      }
                    >
                      {item.text}
                    </Markdown>
                  ) : (
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.text.level3 }}
                    >
                      Yükleniyor...
                    </Text>
                  )}
                  {item.from === "assistant" &&
                    item.text !==
                      "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?" && (
                      <View style={styles.actionButtonsContainer}>
                        <Pressable
                          onPress={async () => {
                            const textToCopy = item?.text || "";
                            if (!textToCopy) return;
                            try {
                              await Clipboard.setStringAsync(
                                String(textToCopy),
                              );
                              setCopiedId(item.id);
                              setTimeout(() => setCopiedId(null), 3000);
                            } catch (error) {
                              console.error("Kopyalama hatası:", error);
                            }
                          }}
                          style={styles.actionButton}
                        >
                          {isCopied && (
                            <Text
                              allowFontScaling={false}
                              style={{ color: theme.success, fontSize: 10 }}
                            >
                              Kopyalandı
                            </Text>
                          )}
                          <IconSymbol
                            family={isCopied ? "Feather" : "MaterialIcons"}
                            name={isCopied ? "check-circle" : "content-copy"}
                            size={16}
                            color={isCopied ? theme.success : theme.text.level3}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            toggleChatbotFavorite(item.text, item.question)
                          }
                          style={styles.actionButton}
                        >
                          <IconSymbol
                            family="MaterialIcons"
                            name={isFav ? "favorite" : "favorite-border"}
                            size={16}
                            color={isFav ? theme.error : theme.text.level3}
                          />
                        </Pressable>
                      </View>
                    )}
                </View>
              );
            }}
            onContentSizeChange={() =>
              flatRef.current?.scrollToEnd({ animated: true })
            }
            ListFooterComponent={() =>
              loadingMessage && (
                <View
                  style={{
                    backgroundColor: theme.ui.level2,
                    alignSelf: "flex-start",
                    borderRadius: 16,
                    borderBottomLeftRadius: 2,
                  }}
                >
                  <LottieView
                    autoPlay
                    loop
                    style={{ width: 48, height: 32 }}
                    source={require("../lottie/ChatTypingIndicator.json")}
                  />
                </View>
              )
            }
            showsVerticalScrollIndicator={false}
          />

          <View
            style={{
              borderRadius: 25,
              paddingHorizontal: 5,
              paddingVertical: 5,
              backgroundColor: theme.ui.level1,
              alignItems: "center",
            }}
          >
            <View
              style={[styles.inputRow, { backgroundColor: theme.ui.level2 }]}
            >
              <TextInput
                allowFontScaling={false}
                placeholder="Sorunuzu yazın..."
                value={input}
                placeholderTextColor={theme.text.level4}
                onChangeText={setInput}
                onSubmitEditing={sendMessage}
                returnKeyType="send"
                style={[styles.input, { color: theme.text.level1 }]}
              />
              {!userContentState.isPremium &&
                !userContentState.geminiApiKey && (
                  <Text
                    allowFontScaling={false}
                    style={{
                      color: theme.warning,
                      fontSize: 10,
                      marginRight: 10,
                      fontWeight: "bold",
                    }}
                  >
                    Kalan: {userContentState.aiTokensLeft}
                  </Text>
                )}
              <TouchableOpacity
                onPress={sendMessage}
                style={[styles.sendBtn, { backgroundColor: theme.success }]}
              >
                <IconSymbol
                  family="Ionicons"
                  name={userContentState.aiTokensLeft <= 0 ? "play" : "send"}
                  size={20}
                  color={theme.text.level1}
                />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Stillerin geri kalanı aynı
const styles = StyleSheet.create({
  sheet: {
    // position: "absolute",  <-- BUNLARI SİLİN
    // bottom: 0,             <-- BUNLARI SİLİN
    // left: 0,               <-- BUNLARI SİLİN
    // right: 0,              <-- BUNLARI SİLİN
    margin: 10,
    borderRadius: 23,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: -5 },
    shadowRadius: 10,
    elevation: 20,
  },
  headerRow: {
    width: "100%",
    height: 55,
    gap: 10,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    borderRadius: 30,
  },
  title: { fontSize: 16, fontWeight: "600", color: "#fff" },
  listContent: { paddingHorizontal: 8, paddingVertical: 5, flexGrow: 1 },
  msgRow: {
    marginVertical: 4,
    maxWidth: "90%",
    paddingHorizontal: 8,
    borderRadius: 16,
  },
  msgUser: {
    backgroundColor: "#9ebbffff",
    alignSelf: "flex-end",
    borderBottomRightRadius: 2,
  },
  msgAssistant: {
    backgroundColor: "#2e3b55",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 2,
  },
  inputRow: {
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    height: 36,
    borderRadius: 30,
    paddingHorizontal: 16,
  },
  sendBtn: {
    width: 80,
    height: 36,
    borderRadius: 22,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
    bottom: 2,
    padding: 2,
    right: 5,
    borderRadius: 16,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    gap: 5,
    borderRadius: 16,
  },
});
