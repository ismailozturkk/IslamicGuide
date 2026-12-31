// components/AssistantSheet.tsx
import { trUpper } from "@/utils/turkishText";
import { askImamRobo } from "@/lib/gemini";
import { AIResponse } from "@/lib/aiTypes";
import { aiResponseToText, friendlyError, parseQuranReference } from "@/lib/aiHelpers";
import AIResponseRenderer from "./ai-cards/AIResponseRenderer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import LottieView from "lottie-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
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

import { AD_REWARD_TOKENS, useUserContent } from "@/context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";
import { useHaptics } from "@/hooks/useHaptics";
import AdaptiveBlurView from "@/components/common/AdaptiveBlurView";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";

const { height } = Dimensions.get("window");

type Message = {
  id: string;
  from: "user" | "assistant";
  text: string;
  question?: string;
  aiResponse?: AIResponse | null;
  ayahContexts?: AyahInfo[];
  hadithContexts?: HadithInfo[];
};

type AnimatedMessageBubbleProps = {
  item: Message;
  theme: any;
  markdownStyles: any;
  favorites: any[];
  copiedId: string | null;
  setCopiedId: React.Dispatch<React.SetStateAction<string | null>>;
  triggerHaptic: () => void;
  toggleChatbotFavorite: (messageText: string, questionText?: string, aiResponse?: AIResponse | null, ayahContexts?: AyahInfo[], hadithContexts?: HadithInfo[]) => void;
};

const WELCOME_TEXT = "Merhaba! Ben imam Robo, Nasıl yardımcı olabilirim?";

const extractQuranReferences = (text: string) => {
  const refs = new Map<string, { label: string; suraIndex: string; targetAyah: string }>();
  const patterns = [
    /([A-Za-zÇĞİÖŞÜÂÎÛâîûçğıöşü'’\-\s]+?)\s+(?:sure|suresi|surah)\s*[,.:;]?\s*(\d{1,3})(?:\.\s*)?(?:ayet|ayeti|ayah)?/gi,
    /([A-Za-zÇĞİÖŞÜÂÎÛâîûçğıöşü'’\-\s]+?)\s*[,.:;]\s*(\d{1,3})(?:\.\s*)?(?:ayet|ayeti)?/gi,
    /\b\d{1,3}\s*\.?\s*(?:sure|suresi|surah)\b(?:[^\d\n;)]*\d{1,3}\s*\.?\s*(?:ayet|ayeti|ayah)?)?/gi,
    /\b(?:sure|suresi|surah)\s*\d{1,3}\b(?:[^\d\n;)]*\d{1,3}\s*\.?\s*(?:ayet|ayeti|ayah)?)?/gi,
    /\b(?:ayet|ayeti|ayah)\s*\d{1,3}\b[^\d\n;)]*(?:sure|suresi|surah)\s*\d{1,3}\b/gi,
    /\b(\d{1,3})\s*[:/]\s*(\d{1,3})\b/g,
    /(ayet[-\s]?el[-\s]?k[üu]rs[iî]|amenerras[uü]l[uü]|amenerres[uü]l[uü])/gi,
  ];

  patterns.forEach((pattern) => {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const raw = match[0].trim();
      const parsed = parseQuranReference(raw);
      if (!parsed) continue;
      const key = `${parsed.suraIndex}:${parsed.targetAyah}`;
      if (!refs.has(key)) {
        refs.set(key, {
          label: raw.replace(/\s+/g, " "),
          ...parsed,
        });
      }
    }
  });

  return Array.from(refs.values()).slice(0, 4);
};

const AnimatedMessageBubble = ({
  item,
  theme,
  markdownStyles,
  favorites,
  copiedId,
  setCopiedId,
  triggerHaptic,
  toggleChatbotFavorite,
}: AnimatedMessageBubbleProps) => {
  const enter = useRef(new Animated.Value(0)).current;
  const isFav = favorites.some(
    (f) => f.item_type === "chatbot" && f.content?.text === item.text,
  );
  const isCopied = copiedId === item.id;

  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      speed: 18,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [enter]);

  const hasAICard = item.from === "assistant" && !!item.aiResponse;
  const quranReferences =
    item.from === "assistant" && !hasAICard && item.text !== WELCOME_TEXT
      ? extractQuranReferences(item.text)
      : [];

  return (
    <Animated.View
      style={[
        styles.msgRow,
        item.from === "user"
          ? {
              backgroundColor: `${theme.accent}90`,
              alignSelf: "flex-end",
              borderBottomRightRadius: 2,
              width: "90%",
            }
          : {
              backgroundColor: hasAICard ? "transparent" : theme.ui.level2,
              alignSelf: "flex-start",
              borderBottomLeftRadius: hasAICard ? 18 : 2,
            },
        // AI kartları tam genişlik, padding yok
        hasAICard && {
          maxWidth: "100%",
          width: "100%",
          paddingHorizontal: 0,
          borderRadius: 18,
          overflow: "hidden" as const,
        },
        item.text !== WELCOME_TEXT &&
          item.from !== "user" && !hasAICard && { paddingBottom: 25 },
        // Alıntılı kullanıcı mesajı için dikey nefes alanı
        item.from === "user" && !!(item.ayahContexts?.length || item.hadithContexts?.length) && {
          paddingTop: 8,
          paddingBottom: 10,
        },
        {
          opacity: enter,
          transform: [
            {
              translateY: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
            {
              scale: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [0.97, 1],
              }),
            },
          ],
        },
      ]}
    >
      {/* Alıntı chip'leri — blockquote stili, her ayet ayrı */}
      {item.from === "user" && item.ayahContexts && item.ayahContexts.length > 0 && (
        <View style={styles.userAyahsContainer}>
          {item.ayahContexts.map((ayah) => (
            <View key={`${ayah.suraIndex}-${ayah.ayahIndex}`} style={styles.userAyahWrap}>
              <View style={[styles.userAyahBar, { backgroundColor: theme.brand.purple }]} />
              <View style={styles.userAyahBody}>
                <View style={styles.userAyahHeaderRow}>
                  <IconSymbol family="Ionicons" name="book-outline" size={9} color={theme.brand.purple} />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.userAyahLabel, { color: theme.brand.purple }]}>
                    {trUpper(ayah.suraName
                      ? `${ayah.suraName} · ${ayah.ayahIndex}. Ayet`
                      : `${ayah.suraIndex}:${ayah.ayahIndex}`)}
                  </Text>
                </View>
                <Text allowFontScaling={false} numberOfLines={3} style={styles.userAyahArabic}>
                  {ayah.arabicText}
                </Text>
                {ayah.translation && (
                  <Text allowFontScaling={false} numberOfLines={2} style={styles.userAyahMeal}>
                    {ayah.translation}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Hadis alıntı chip'leri — gold aksanlı blockquote */}
      {item.from === "user" && item.hadithContexts && item.hadithContexts.length > 0 && (
        <View style={styles.userAyahsContainer}>
          {item.hadithContexts.map((hadith, idx) => (
            <View key={`hadith-${hadith.source}-${idx}`} style={styles.userAyahWrap}>
              <View style={[styles.userAyahBar, { backgroundColor: "#f59e0b" }]} />
              <View style={styles.userAyahBody}>
                <View style={styles.userAyahHeaderRow}>
                  <IconSymbol family="Ionicons" name="chatbubble-ellipses-outline" size={9} color="#f59e0b" />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.userAyahLabel, { color: "#f59e0b" }]}>
                    {trUpper(hadith.category)} · {trUpper(hadith.source)}
                  </Text>
                </View>
                <Text allowFontScaling={false} numberOfLines={3} style={[styles.userAyahArabic, { fontSize: 13, lineHeight: 20, letterSpacing: 0, textAlign: "left" }]}>
                  “{hadith.text}”
                </Text>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.userAyahMeal, { textAlign: "left" }]}>
                  — {hadith.rumor}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* AI yapılandırılmış cevap kartı */}
      {item.from === "assistant" && item.aiResponse ? (
        <AIResponseRenderer data={item.aiResponse} />
      ) : item.text ? (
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
        <Text allowFontScaling={false} style={{ color: theme.text.level3 }}>
          Yükleniyor...
        </Text>
      )}
      {quranReferences.length > 0 && (
        <View style={styles.quranReferenceRow}>
          {quranReferences.map((ref) => (
            <TouchableOpacity
              key={`${ref.suraIndex}:${ref.targetAyah}`}
              activeOpacity={0.78}
              onPress={() => {
                triggerHaptic();
                router.push({
                  pathname: "/screens/Quran/Sura/Sura",
                  params: {
                    index: ref.suraIndex,
                    targetAyah: ref.targetAyah,
                  },
                });
              }}
              style={[
                styles.quranReferenceChip,
                {
                  backgroundColor: `${theme.accent}16`,
                  borderColor: `${theme.accent}35`,
                },
              ]}
            >
              <IconSymbol
                family="Ionicons"
                name="book-outline"
                size={12}
                color={theme.accent}
              />
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.quranReferenceText, { color: theme.accent }]}
              >
                {ref.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {item.from === "assistant" && item.text !== WELCOME_TEXT && (
        <View style={styles.actionButtonsContainer}>
          <Pressable
            onPress={async () => {
              triggerHaptic();
              // AI kartı varsa okunabilir metin, yoksa ham metin kopyala
              const textToCopy = item.aiResponse
                ? aiResponseToText(item.aiResponse)
                : item?.text || "";
              if (!textToCopy) return;
              try {
                await Clipboard.setStringAsync(String(textToCopy));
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
            onPress={() => {
              triggerHaptic();
              toggleChatbotFavorite(item.text, item.question, item.aiResponse, item.ayahContexts, item.hadithContexts);
            }}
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
    </Animated.View>
  );
};

export interface AyahInfo {
  arabicText: string;
  translation?: string | null;
  suraIndex: string;
  ayahIndex: string;
  suraName?: string;
}

export interface HadithInfo {
  text: string;
  source: string;
  rumor: string;
  category: string;
  id?: number;
}

function buildContextPrompt(ayahs: AyahInfo[], hadiths: HadithInfo[], question: string): string {
  let p = "";

  if (ayahs.length > 0) {
    const multi = ayahs.length > 1;
    p += `Kur'an-ı Kerim'deki şu ayet${multi ? "ler" : ""} hakkında sorum var:\n\n`;
    ayahs.forEach((ayah, i) => {
      const label = ayah.suraName
        ? `${ayah.suraName} Suresi, ${ayah.ayahIndex}. Ayet`
        : `${ayah.suraIndex}. Sure, ${ayah.ayahIndex}. Ayet`;
      if (multi) p += `[${i + 1}] `;
      p += `Sure: ${label}\nArapça: ${ayah.arabicText}\n`;
      if (ayah.translation) p += `Meal: ${ayah.translation}\n`;
      p += "\n";
    });
  }

  if (hadiths.length > 0) {
    const multi = hadiths.length > 1;
    if (p) {
      p += `İlgili hadis${multi ? "ler" : ""}:\n\n`;
    } else {
      p += `Şu hadis${multi ? "ler" : ""} hakkında sorum var:\n\n`;
    }
    hadiths.forEach((hadith, i) => {
      if (multi) p += `[${i + 1}] `;
      p += `"${hadith.text}"\nKaynak: ${hadith.source} | Rivayet: ${hadith.rumor} | Sınıflandırma: ${hadith.category}\n\n`;
    });
  }

  p += `Sorum: ${question}\n\nLütfen bu içerik özelinde, sahih İslami kaynaklara dayanarak cevap ver.`;
  return p;
}

export default function AssistantSheet({
  visible,
  onClose,
  initialInput,
  ayahContext,
  hadithContext,
}: {
  visible: boolean;
  onClose: () => void;
  initialInput?: string;
  ayahContext?: AyahInfo | null;
  hadithContext?: HadithInfo | null;
}) {
  const [modalVisible, setModalVisible] = useState(visible);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [chatHistory, setChatHistory] = useState<
    { id: string; date: string; preview: string; messages: Message[] }[]
  >([]);
  const sheetAnim = useRef(new Animated.Value(0)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const inputFocusAnim = useRef(new Animated.Value(0)).current;
  const sendReadyAnim = useRef(new Animated.Value(0)).current;
  const typingAnim = useRef(new Animated.Value(0)).current;
  const contextUsedRef = useRef(false);
  const [localAyahCtxs, setLocalAyahCtxs] = useState<AyahInfo[]>([]);
  const [localHadithCtxs, setLocalHadithCtxs] = useState<HadithInfo[]>([]);

  const {
    userId,
    favorites,
    setFavorites,
    userContentState,
    useAiToken: consumeAiToken,
    refundAiToken,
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
      text: WELCOME_TEXT,
    },
  ]);
  const flatRef = useRef<FlatList>(null);

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  // ── Sohbet Geçmişi Fonksiyonları ──────────────────────────────
  const HISTORY_KEY = "imam_robo_chat_history";

  const loadChatHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem(HISTORY_KEY);
      if (stored) setChatHistory(JSON.parse(stored));
    } catch (e) {
      console.error("Geçmiş yüklenemedi:", e);
    }
  };

  const saveChatToHistory = async (msgs: Message[]) => {
    // Sadece hoşgeldin mesajı varsa kaydetme
    const realMessages = msgs.filter((m) => m.text !== WELCOME_TEXT);
    if (realMessages.length === 0) return;

    const firstUserMsg = realMessages.find((m) => m.from === "user");
    const preview = firstUserMsg?.text || "Sohbet";
    const newEntry = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      preview: preview.length > 60 ? preview.substring(0, 60) + "..." : preview,
      messages: msgs,
    };

    try {
      const stored = await AsyncStorage.getItem(HISTORY_KEY);
      const existing = stored ? JSON.parse(stored) : [];
      // En fazla 20 geçmiş sohbet tut
      const updated = [newEntry, ...existing].slice(0, 20);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      setChatHistory(updated);
    } catch (e) {
      console.error("Geçmiş kaydedilemedi:", e);
    }
  };

  const deleteChatHistoryItem = async (historyId: string) => {
    try {
      const updated = chatHistory.filter((h) => h.id !== historyId);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      setChatHistory(updated);
    } catch (e) {
      console.error("Geçmiş silinemedi:", e);
    }
  };

  const restoreChat = (historyMessages: Message[]) => {
    setMessages(historyMessages);
    setShowHistory(false);
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 200);
  };

  // Modal açıldığında geçmişi yükle
  useEffect(() => {
    if (visible) loadChatHistory();
  }, [visible]);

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

  useEffect(() => {
    if (visible) {
      if (ayahContext) {
        setLocalAyahCtxs((prev) => {
          const exists = prev.some(
            (a) => a.suraIndex === ayahContext.suraIndex && a.ayahIndex === ayahContext.ayahIndex,
          );
          if (!exists) {
            contextUsedRef.current = false;
            return [...prev, ayahContext];
          }
          return prev;
        });
      }
      if (hadithContext) {
        setLocalHadithCtxs((prev) => {
          const exists = prev.some(
            (h) => h.source === hadithContext.source && h.text === hadithContext.text,
          );
          if (!exists) {
            contextUsedRef.current = false;
            return [...prev, hadithContext];
          }
          return prev;
        });
      }
      if (initialInput) {
        setInput(initialInput);
      }
      setModalVisible(true);
      sheetAnim.setValue(0);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 1,
          speed: 16,
          bounciness: 7,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (modalVisible) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 170,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => setModalVisible(false));
    }
  }, [
    ayahContext,
    backdropAnim,
    hadithContext,
    initialInput,
    modalVisible,
    sheetAnim,
    visible,
  ]);

  useEffect(() => {
    Animated.timing(inputFocusAnim, {
      toValue: isKeyboardVisible ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [inputFocusAnim, isKeyboardVisible]);

  useEffect(() => {
    Animated.spring(sendReadyAnim, {
      toValue: input.trim() ? 1 : 0,
      speed: 18,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  }, [input, sendReadyAnim]);

  useEffect(() => {
    if (!loadingMessage) {
      typingAnim.stopAnimation();
      typingAnim.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(typingAnim, {
          toValue: 1,
          duration: 620,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(typingAnim, {
          toValue: 0,
          duration: 620,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [loadingMessage, typingAnim]);

  const closeSheet = () => {
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sheetAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      onClose();
    });
  };

  const sendMessage = async () => {
    // Yanıt beklenirken ikinci kez gönderilirse iki hak birden harcanıyordu.
    if (!input.trim() || loadingMessage) return;
    triggerHaptic();

    const hasToken = consumeAiToken();
    if (!hasToken) {
      Alert.alert(
        "Soru Hakkınız Doldu ⏳",
        "Günlük ücretsiz yapay zeka soru hakkınız doldu. Kısa bir reklam izleyerek " +
          `${AD_REWARD_TOKENS} soru hakkı daha kazanmak ister misiniz?`,
        [
          { text: "İptal", style: "cancel" },
          {
            text: "Reklam İzle",
            onPress: () => {
              rewardAiTokensWithAd();
              Alert.alert("Başarılı", `${AD_REWARD_TOKENS} Soru Hakkı Kazandınız!`);
            },
          },
        ],
      );
      return;
    }

    setLoadingMessage(true);
    const userText = input.trim();
    const currentAyahs = [...localAyahCtxs];
    const currentHadiths = [...localHadithCtxs];

    // Bağlam varsa ilk mesajda prompt'a ekle
    let promptForAI = userText;
    if ((currentAyahs.length > 0 || currentHadiths.length > 0) && !contextUsedRef.current) {
      promptForAI = buildContextPrompt(currentAyahs, currentHadiths, userText);
      contextUsedRef.current = true;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      from: "user",
      text: userText,
      ayahContexts: currentAyahs.length > 0 ? currentAyahs : undefined,
      hadithContexts: currentHadiths.length > 0 ? currentHadiths : undefined,
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLocalAyahCtxs([]);
    setLocalHadithCtxs([]);

    try {
      const { rawText, parsed } = await askImamRobo(promptForAI);

      const assistantMsg: Message = {
        id: "a" + Date.now().toString(),
        from: "assistant",
        text: rawText,
        question: userText,
        aiResponse: parsed,
        ayahContexts: currentAyahs.length > 0 ? currentAyahs : undefined,
        hadithContexts: currentHadiths.length > 0 ? currentHadiths : undefined,
      };

      setMessages((m) => [...m, assistantMsg]);
      setLoadingMessage(false);

      setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err) {
      const failMsg: Message = {
        id: "e" + Date.now().toString(),
        from: "assistant",
        text: `⚠️ ${friendlyError(err)} Soru hakkınız iade edildi.`,
      };
      if (__DEV__) console.log(err);
      refundAiToken();
      // Soru ve bağlam kaybolmasın: kullanıcı tek dokunuşla yeniden gönderebilir.
      contextUsedRef.current = false;
      setInput((current) => current || userText);
      setLocalAyahCtxs(currentAyahs);
      setLocalHadithCtxs(currentHadiths);
      setMessages((m) => [...m, failMsg]);
      setLoadingMessage(false);
    } finally {
      setLoadingMessage(false);
    }
  };

  const toggleChatbotFavorite = (
    messageText: string,
    questionText?: string,
    aiResponse?: AIResponse | null,
    ayahContexts?: AyahInfo[],
    hadithContexts?: HadithInfo[],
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
              aiResponse: aiResponse || null,
              ayahContexts: ayahContexts && ayahContexts.length > 0 ? ayahContexts : undefined,
              hadithContexts: hadithContexts && hadithContexts.length > 0 ? hadithContexts : undefined,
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
      visible={modalVisible}
      transparent={true}
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (isKeyboardVisible) {
            Keyboard.dismiss();
          } else {
            closeSheet();
          }
        }}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: backdropAnim,
            },
          ]}
        >
          <LinearGradient
            colors={["#00000000", "#000000aa", "#000000dd", "#000000ff"]}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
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
              opacity: sheetAnim,
              transform: [
                {
                  translateY: sheetAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height * 0.35, 0],
                  }),
                },
                {
                  scale: sheetAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {/* İçerik aynen kalıyor */}
          {/* Android'de Modal ayrı bir penceredir, arkası bulanıklaştırılamaz;
              yazılar birbirine karışmasın diye neredeyse opak zemin kullanılır. */}
          <AdaptiveBlurView
            tint={theme.statusBar === "dark" ? "light" : "dark"}
            intensity={80}
            fallbackColor={theme.ui.level1}
            fallbackAlpha={0.97}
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
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic();
                    setShowHistory(!showHistory);
                  }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="time-outline"
                    size={18}
                    color={showHistory ? theme.accent : theme.text.level4}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic();
                    // Mevcut sohbeti geçmişe kaydet, sonra temizle
                    saveChatToHistory(messages);
                    setMessages([
                      {
                        id: "m1",
                        from: "assistant",
                        text: WELCOME_TEXT,
                      },
                    ]);
                    setLocalAyahCtxs([]);
                    setLocalHadithCtxs([]);
                    contextUsedRef.current = false;
                    setShowHistory(false);
                  }}
                >
                  <IconSymbol
                    family="AntDesign"
                    name="clear"
                    size={18}
                    color={theme.text.level4}
                  />
                </TouchableOpacity>
              </View>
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

              <TouchableOpacity activeOpacity={0.8} onPress={closeSheet}>
                <IconSymbol
                  family="FontAwesome"
                  name="close"
                  size={18}
                  color={theme.text.level4}
                />
              </TouchableOpacity>
            </View>
          </View>

          {showHistory ? (
            /* ── Sohbet Geçmişi Paneli ────────────────────────── */
            <FlatList
              data={chatHistory}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[styles.listContent, { paddingHorizontal: 12 }]}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={{ alignItems: "center", marginTop: 40, gap: 10 }}>
                  <IconSymbol
                    family="Ionicons"
                    name="chatbubbles-outline"
                    size={40}
                    color={theme.ui.level4}
                  />
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level5, fontSize: 13, textAlign: "center" }}
                  >
                    Henüz geçmiş sohbet yok.{"\n"}Sohbet sildiğinizde buraya kaydedilir.
                  </Text>
                </View>
              }
              renderItem={({ item: historyItem }) => (
                <View
                  style={{
                    backgroundColor: theme.ui.level3,
                    borderRadius: 14,
                    padding: 14,
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: theme.ui.level4,
                  }}
                >
                  {/* Üst: tarih + sil butonu */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name="time-outline"
                        size={13}
                        color={theme.text.level5}
                      />
                      <Text
                        allowFontScaling={false}
                        style={{ color: theme.text.level5, fontSize: 11, fontWeight: "500" }}
                      >
                        {historyItem.date}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        triggerHaptic();
                        deleteChatHistoryItem(historyItem.id);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <IconSymbol
                        family="Ionicons"
                        name="trash-outline"
                        size={15}
                        color={theme.error}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Önizleme */}
                  <Text
                    allowFontScaling={false}
                    numberOfLines={2}
                    style={{ color: theme.text.level2, fontSize: 13, lineHeight: 19, marginBottom: 10 }}
                  >
                    {historyItem.preview}
                  </Text>

                  {/* Geri yükle butonu */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      triggerHaptic();
                      restoreChat(historyItem.messages);
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      paddingVertical: 8,
                      borderRadius: 10,
                      backgroundColor: `${theme.accent}18`,
                    }}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name="chatbubble-ellipses-outline"
                      size={14}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.accent, fontSize: 12, fontWeight: "700" }}
                    >
                      Sohbeti Aç
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          ) : (
            /* ── Mevcut Sohbet ────────────────────────────────── */
            <FlatList
              ref={flatRef}
              data={messages}
              keyExtractor={(i) => i.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <AnimatedMessageBubble
                  item={item}
                  theme={theme}
                  markdownStyles={markdownStyles}
                  favorites={favorites}
                  copiedId={copiedId}
                  setCopiedId={setCopiedId}
                  triggerHaptic={triggerHaptic}
                  toggleChatbotFavorite={toggleChatbotFavorite}
                />
              )}
              onContentSizeChange={() =>
                flatRef.current?.scrollToEnd({ animated: true })
              }
              ListFooterComponent={() =>
                loadingMessage && (
                  <Animated.View
                    style={{
                      backgroundColor: theme.ui.level2,
                      alignSelf: "flex-start",
                      borderRadius: 16,
                      borderBottomLeftRadius: 2,
                      opacity: typingAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.65, 1],
                      }),
                      transform: [
                        {
                          scale: typingAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.98, 1.03],
                          }),
                        },
                      ],
                    }}
                  >
                    <LottieView
                      autoPlay
                      loop
                      style={{ width: 48, height: 32 }}
                      source={require("../lottie/ChatTypingIndicator.json")}
                    />
                  </Animated.View>
                )
              }
              showsVerticalScrollIndicator={false}
            />
          )}

          <Animated.View
            style={{
              borderRadius: 25,
              paddingHorizontal: 5,
              paddingVertical: 5,
              backgroundColor: inputFocusAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [theme.ui.level1, theme.ui.level2],
              }),
              alignItems: "center",
              transform: [
                {
                  translateY: inputFocusAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -2],
                  }),
                },
              ],
            }}
          >
            {/* Ayet alıntı chip'leri — birden fazla olabilir */}
            {localAyahCtxs.length > 0 && (
              <View style={styles.ayahChipsWrap}>
                {localAyahCtxs.map((ayah, idx) => (
                  <View
                    key={`${ayah.suraIndex}-${ayah.ayahIndex}`}
                    style={[
                      styles.ayahContextChip,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: theme.brand.purple + "55",
                      },
                    ]}
                  >
                    <View style={styles.ayahChipHeaderRow}>
                      <IconSymbol
                        family="Ionicons"
                        name="book-outline"
                        size={11}
                        color={theme.brand.purple}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[styles.ayahChipLabel, { color: theme.brand.purple }]}
                        numberOfLines={1}
                      >
                        {ayah.suraName
                          ? `${ayah.suraName} · ${ayah.ayahIndex}. Ayet`
                          : `${ayah.suraIndex}:${ayah.ayahIndex}`}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setLocalAyahCtxs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <IconSymbol
                          family="Ionicons"
                          name="close"
                          size={13}
                          color={theme.text.level4}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={[styles.ayahChipArabic, { color: theme.text.level2 }]}
                    >
                      {ayah.arabicText}
                    </Text>
                    {ayah.translation && (
                      <Text
                        allowFontScaling={false}
                        numberOfLines={2}
                        style={[styles.ayahChipMeal, { color: theme.text.level4 }]}
                      >
                        {ayah.translation}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}
            {/* Hadis alıntı chip'leri — gold aksanı */}
            {localHadithCtxs.length > 0 && (
              <View style={styles.ayahChipsWrap}>
                {localHadithCtxs.map((hadith, idx) => (
                  <View
                    key={`hchip-${hadith.source}-${idx}`}
                    style={[
                      styles.ayahContextChip,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: "#f59e0b55",
                      },
                    ]}
                  >
                    <View style={styles.ayahChipHeaderRow}>
                      <IconSymbol
                        family="Ionicons"
                        name="chatbubble-ellipses-outline"
                        size={11}
                        color="#f59e0b"
                      />
                      <Text
                        allowFontScaling={false}
                        style={[styles.ayahChipLabel, { color: "#f59e0b" }]}
                        numberOfLines={1}
                      >
                        {hadith.category} · {hadith.source}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setLocalHadithCtxs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <IconSymbol
                          family="Ionicons"
                          name="close"
                          size={13}
                          color={theme.text.level4}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text
                      allowFontScaling={false}
                      numberOfLines={2}
                      style={[styles.ayahChipMeal, { color: theme.text.level2 }]}
                    >
                      “{hadith.text}”
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <View
              style={[styles.inputRow, { backgroundColor: theme.ui.level2 }]}
            >
              <TextInput
                allowFontScaling={false}
                placeholder="Sorunuzu yazın..."
                value={input}
                placeholderTextColor={theme.text.level4}
                onChangeText={setInput}
                multiline={true}
                style={[styles.input, { color: theme.text.level1, maxHeight: 120 }]}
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
                style={[styles.sendBtn, { backgroundColor: theme.success, alignSelf: "flex-end" }]}
              >
                <Animated.View
                  style={{
                    transform: [
                      {
                        scale: sendReadyAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.9, 1],
                        }),
                      },
                      {
                        rotate: sendReadyAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "-8deg"],
                        }),
                      },
                    ],
                  }}
                >
                  <IconSymbol
                    family="Ionicons"
                    name={userContentState.aiTokensLeft <= 0 ? "play" : "send"}
                    size={20}
                    color={theme.text.level1}
                  />
                </Animated.View>
              </TouchableOpacity>
            </View>
          </Animated.View>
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
    alignItems: "flex-end",
    paddingBottom: 2,
    paddingTop: 2,
  },
  input: {
    flex: 1,
    minHeight: 36,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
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
  quranReferenceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
    marginBottom: 24,
  },
  quranReferenceChip: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  quranReferenceText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "800",
  },

  // Ayet alıntı chip wrapper (birden fazla chip için)
  ayahChipsWrap: {
    alignSelf: "stretch",
    gap: 4,
    marginBottom: 4,
  },
  // Tekil chip
  ayahContextChip: {
    alignSelf: "stretch",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 3,
  },
  ayahChipHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  ayahChipLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
    flex: 1,
  },
  ayahChipArabic: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    lineHeight: 22,
  },
  ayahChipMeal: {
    fontSize: 11,
    lineHeight: 16,
  },

  // Kullanıcı mesaj balonu — alıntılar wrapper
  userAyahsContainer: {
    gap: 6,
    marginBottom: 9,
  },
  // Tekil blockquote alıntı
  userAyahWrap: {
    alignSelf: "stretch",
    minWidth: 220,
    flexDirection: "row",
    borderRadius: 11,
    overflow: "hidden",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  userAyahBar: {
    width: 3,
  },
  userAyahBody: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  userAyahHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  userAyahLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
    flex: 1,
  },
  userAyahArabic: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    lineHeight: 25,
    color: "rgba(255,255,255,0.95)",
    letterSpacing: 0.5,
  },
  userAyahMeal: {
    fontSize: 10,
    lineHeight: 15,
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
  },
});
