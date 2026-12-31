import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer, AudioPlayer } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import elifbaData from "../../../../json/data/elifba_data.json";
import practiceData from "../../../../json/data/practice_data.json";

/* ─── Interfaces ────────────────────────────────────────────────── */

interface LetterForm {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

interface LetterVowels {
  fetha?: string;
  kesra?: string;
  damme?: string;
  tenvin_fetha?: string;
  tenvin_kesra?: string;
  tenvin_damme?: string;
}

interface LetterRules {
  shedde?: string;
  cezm?: string;
  med?: string;
  tecvid?: string;
  tecvid_label?: string;
}

interface Letter {
  id: number;
  name: string;
  type: string;
  forms: LetterForm;
  vowels: LetterVowels;
  rules?: LetterRules;
  audio?: string;
}

interface PracticeExample {
  id: string;
  word: string;
  transliteration: string;
  audio?: string;
  tags: string[];
}

interface LessonExample {
  word: string;
  translit: string;
  audio?: string;
}

interface Lesson {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  difficulty: "Başlangıç" | "Orta" | "İleri";
  tips: string[];
  examples: LessonExample[];
}

interface QuizQuestion {
  id: number;
  type: "text_identify" | "sound_identify" | "rule_identify" | "word_read";
  questionText: string;
  audio?: string;
  arabicDisplay?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/* ─── Constants & Layout Math ───────────────────────────────────── */

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CONTAINER_PADDING = 16;
const LETTER_GAP = 10;
const PRACTICE_GAP = 12;

// Mathematically calculated column widths to prevent any layout shifting
const LETTER_CARD_WIDTH = (SCREEN_WIDTH - (CONTAINER_PADDING * 2) - (LETTER_GAP * 3)) / 4;
const PRACTICE_CARD_WIDTH = (SCREEN_WIDTH - (CONTAINER_PADDING * 2) - PRACTICE_GAP) / 2;

const VOWEL_LABELS: Record<string, string> = {
  fetha: "Fetha (Üstün - E/A)",
  kesra: "Kesra (Esre - I/İ)",
  damme: "Damme (Ötre - U/Ü)",
  tenvin_fetha: "Tenvin Fetha (En/An)",
  tenvin_kesra: "Tenvin Kesra (In/İn)",
  tenvin_damme: "Tenvin Damme (Un/Ün)",
};

const TAG_LABELS: Record<string, string> = {
  fetha: "Fetha",
  kesra: "Kesra",
  damme: "Damme",
  tenvin_fetha: "Tenvin Fetha",
  tenvin_kesra: "Tenvin Kesra",
  tenvin_damme: "Tenvin Damme",
  shedde: "Şedde",
  cezm: "Cezm",
  med: "Med (Uzatma)",
  kalin: "Kalın Harf",
  peltek: "Peltek Harf",
};

const VOWEL_KEYS = [
  "fetha",
  "kesra",
  "damme",
  "tenvin_fetha",
  "tenvin_kesra",
  "tenvin_damme",
] as const;

type VowelKey = (typeof VOWEL_KEYS)[number];

/* ─── Static Cüz Lessons Dataset ────────────────────────────────── */

const elifbaLessons: Lesson[] = [
  {
    id: 1,
    title: "Harfler ve Mahreçler",
    subtitle: "Ders 1: Arap Alfabesinin Temelleri",
    description: "Kur'an-ı Kerim alfabesi 28 harften oluşur. Arapçada harfler ses tonlarına göre Kalın, İnce ve Peltek olmak üzere üç ana gruba ayrılır.",
    badge: "ا ب ت",
    difficulty: "Başlangıç",
    tips: [
      "Peltek harfleri okurken dil ucu hafifçe dişlerin arasından çıkarılır.",
      "Kalın harfleri okurken ağız içi dolgunlaştırılır ve ses tok çıkarılır.",
      "İnce harflerde ise ses telleri yumuşak tutulur ve tebessüm eder gibi okunur."
    ],
    examples: [
      { word: "أ", translit: "Elif (İnce)", audio: "https://api.islamicguide.com/sounds/01_elif.mp3" },
      { word: "ب", translit: "Be (İnce)", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "خ", translit: "Hı (Kalın)", audio: "https://api.islamicguide.com/sounds/07_hi.mp3" },
      { word: "ث", translit: "Se (Peltek İnce)", audio: "https://api.islamicguide.com/sounds/04_se.mp3" }
    ]
  },
  {
    id: 2,
    title: "Harekeler: Fetha, Kesra, Damme",
    subtitle: "Ders 2: Harflere Ses Veren İşaretler",
    description: "Arapçada harflerin seslendirilmesini sağlayan işaretlere hareke denir. Üç temel hareke vardır: Üstün (Fetha), Esre (Kesra) ve Ötre (Damme).",
    badge: "َ  ِ  ُ",
    difficulty: "Başlangıç",
    tips: [
      "Fetha (Üstün): Harfin üzerine konur. İnce harfleri 'e', kalın harfleri 'a' sesiyle okutur.",
      "Kesra (Esre): Harfin altına konur. İnce harfleri 'i', kalın harfleri 'ı/i' arası bir sesle okutur.",
      "Damme (Ötre): Harfin üzerine konan küçük 'vav' şeklidir. İnce harfleri 'ü', kalın harfleri 'u' sesiyle okutur."
    ],
    examples: [
      { word: "دَ", translit: "De (Fetha)", audio: "https://api.islamicguide.com/sounds/08_dal.mp3" },
      { word: "دِ", translit: "Di (Kesra)", audio: "https://api.islamicguide.com/sounds/08_dal.mp3" },
      { word: "دُ", translit: "Dü (Damme)", audio: "https://api.islamicguide.com/sounds/08_dal.mp3" }
    ]
  },
  {
    id: 3,
    title: "Tenvinler",
    subtitle: "Ders 3: 'N' Sesi Veren Çift Harekeler",
    description: "Kelime sonundaki harflerin üzerine veya altına konan çift harekelerdir. Harfe kendiliğinden 'n' sesi kazandırırlar.",
    badge: "ً  ٍ  ٌ",
    difficulty: "Orta",
    tips: [
      "İki Üstün (Tenvin Fetha): İnce harflere 'en', kalın harflere 'an' sesi verir.",
      "İki Esre (Tenvin Kesra): İnce harflere 'in', kalın harflere 'ın/ın' arası ses verir.",
      "İki Ötre (Tenvin Damme): İnce harflere 'ün', kalın harflere 'un' sesi verir."
    ],
    examples: [
      { word: "بً", translit: "Ben", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "بٍ", translit: "Bin", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "بٌ", translit: "Bün", audio: "https://api.islamicguide.com/sounds/02_be.mp3" }
    ]
  },
  {
    id: 4,
    title: "Med (Uzatma) Harfleri",
    subtitle: "Ders 4: Harfleri Uzatarak Okuma",
    description: "Kendinden önceki harfi uzatarak okutan hareketsiz üç harf vardır: Elif (ا), Vav (و) ve Ya (ي). Bunlara Med Harfleri denir.",
    badge: "ا و ي",
    difficulty: "Orta",
    tips: [
      "Elif (ا): Öncesinde fetha (üstün) olan harfi bir elif miktarı uzatır.",
      "Vav (و): Öncesinde damme (ötre) olan harfi bir elif miktarı uzatır.",
      "Ya (ي): Öncesinde kesra (esre) olan harfi bir elif miktarı uzatır."
    ],
    examples: [
      { word: "بَا", translit: "Bâ", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "بُو", translit: "Bû", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "بِي", translit: "Bî", audio: "https://api.islamicguide.com/sounds/02_be.mp3" }
    ]
  },
  {
    id: 5,
    title: "Cezm ve Şedde",
    subtitle: "Ders 5: Tutturma ve Çift Okuma Kuralları",
    description: "Cezm (ْ), üzerine konduğu harfi sessiz okutur (tutturur). Şedde (ّ) ise üzerine konduğu harfi iki defa (ilki sessiz, ikincisi harekeli) okutur.",
    badge: "ْ  ّ",
    difficulty: "İleri",
    tips: [
      "Cezm: Harfin harekesiz olduğunu ve önceki harfe bağlanacağını belirtir. (ör: el, er)",
      "Şedde: Kelimedeki harfin çift okunmasını sağlar, harfi kuvvetlendirir. (ör: rab-bi, teb-be)"
    ],
    examples: [
      { word: "أَبْ", translit: "Eb", audio: "https://api.islamicguide.com/sounds/02_be.mp3" },
      { word: "رَبِّ", translit: "Rabbi", audio: "sounds/ex_rabbi.mp3" },
      { word: "تَبَّ", translit: "Tebbe", audio: "sounds/ex_kelame.mp3" }
    ]
  },
  {
    id: 6,
    title: "Temel Tecvid Kuralları",
    subtitle: "Ders 6: Kur'an'ı Güzel Okuma Sanatı",
    description: "Tecvid, Kur'an harflerinin mahreçlerine ve kurallarına uygun olarak en güzel şekilde okunmasını sağlayan ilimdir.",
    badge: "تَجْوِيد",
    difficulty: "İleri",
    tips: [
      "İzhar: Sakin nun veya tenvinden sonra boğaz harflerinin gelmesiyle sesin net olarak çıkarılmasıdır.",
      "İhfa: Sesi genizden (geniz boşluğundan) getirerek gizli ve hafif peltekçe okuma kuralıdır.",
      "Kalkale: Kuvvetli ses çıkarmak için harfin mahrecinde sesin sarsılarak okutulmasıdır (Kaf, Tı, Be, Cim, Dal)."
    ],
    examples: [
      { word: "مِنْ حَيْثُ", translit: "Min Haysü (İzhar)", audio: "sounds/ex_yuvesvisu.mp3" },
      { word: "مِنْ قَبْلُ", translit: "Min Kablü (İhfa)", audio: "sounds/ex_kutubun.mp3" }
    ]
  }
];

/* ─── Helpers ───────────────────────────────────────────────────── */

const getTypeColor = (type: string, theme: any): string => {
  if (type.includes("peltek")) return theme.brand.green;
  if (type.includes("kalin")) return theme.brand.red;
  if (type.includes("ince")) return theme.brand.cyan;
  return theme.brand.gold;
};

const getTypeLabel = (type: string): string => {
  const map: Record<string, string> = {
    ince: "İnce",
    kalin: "Kalın",
    ince_peltek: "İnce Peltek",
    kalin_peltek: "Kalın Peltek",
    ince_keskin: "İnce Keskin",
    kalin_bogaz: "Boğaz (Kalın)",
    ozel: "Özel",
  };
  return map[type] ?? type;
};

const getTypeExplanation = (type: string): string => {
  const map: Record<string, string> = {
    ince: "Yumuşak, ince ve hafif bir ses tonuyla okunur.",
    kalin: "Tok, dolgun ve kalın bir ses tonuyla okunur.",
    ince_peltek: "Dil ucu üst ön dişlerin arasına hafifçe değdirilerek ince telaffuz edilir.",
    kalin_peltek: "Dil ucu üst ön dişlerin arasına değdirilerek tok ve kalın telaffuz edilir.",
    ince_keskin: "Keskin ve net bir ses ile telaffuz edilir.",
    kalin_bogaz: "Boğazın ortasından veya gerisinden gelen derin bir ses tonuyla telaffuz edilir.",
    ozel: "Özel mahrece veya tecvid kuralına tabi harf grubu.",
  };
  return map[type] ?? "Bu harf grubunun kendine has tecvid ve mahreç özellikleri mevcuttur.";
};

const letters: Letter[] = elifbaData.alphabet as Letter[];
const practices: PracticeExample[] = practiceData.practice_examples as PracticeExample[];

/* ─── Dynamic Soru Üretici Algoritma (Quiz Question Generator) ───── */

const generateQuizQuestions = (): QuizQuestion[] => {
  const generated: QuizQuestion[] = [];
  
  // 1. Görsel Harf Tanıma Soruları (3 adet)
  const shuffledLetters = [...letters].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 3; i++) {
    const target = shuffledLetters[i];
    const choices = [target.name];
    const wrongLetters = letters.filter(l => l.id !== target.id);
    const shuffledWrong = wrongLetters.sort(() => Math.random() - 0.5);
    for (let j = 0; j < 3; j++) {
      choices.push(shuffledWrong[j].name);
    }
    const shuffledChoices = [...choices].sort(() => Math.random() - 0.5);
    const correctIdx = shuffledChoices.indexOf(target.name);
    generated.push({
      id: i + 1,
      type: "text_identify",
      questionText: "Görseldeki Arapça harfin adı nedir?",
      arabicDisplay: target.forms.isolated,
      options: shuffledChoices,
      correctIndex: correctIdx,
      explanation: `Harfin adı "${target.name}"'dir ve telaffuzu "${getTypeLabel(target.type)}" sınıfına dahildir.`
    });
  }

  // 2. İşitsel Ses Eşleştirme Soruları (3 adet)
  const audioTargets = [...letters].filter(l => !!l.audio).sort(() => Math.random() - 0.5);
  for (let i = 0; i < 3; i++) {
    const target = audioTargets[i];
    const choices = [target.forms.isolated];
    const wrongLetters = letters.filter(l => l.id !== target.id);
    const shuffledWrong = wrongLetters.sort(() => Math.random() - 0.5);
    for (let j = 0; j < 3; j++) {
      choices.push(shuffledWrong[j].forms.isolated);
    }
    const shuffledChoices = [...choices].sort(() => Math.random() - 0.5);
    const correctIdx = shuffledChoices.indexOf(target.forms.isolated);
    generated.push({
      id: i + 4,
      type: "sound_identify",
      questionText: "Seslendirilen harf hangisidir? (Harfi dinlemek için üstteki hoparlöre dokunun)",
      audio: target.audio,
      options: shuffledChoices,
      correctIndex: correctIdx,
      explanation: `Duyduğunuz ses "${target.name}" (${target.forms.isolated}) harfine aittir.`
    });
  }

  // 3. Mahreç / Telaffuz Kural Soruları (2 adet)
  for (let i = 0; i < 2; i++) {
    const target = shuffledLetters[i + 5];
    const correctLabel = getTypeLabel(target.type) + " Harf";
    const choices = [correctLabel];
    const allGroups = ["İnce Harf", "Kalın Harf", "İnce Peltek Harf", "Kalın Peltek Harf", "Boğaz (Kalın) Harf"];
    const wrongGroups = allGroups.filter(g => g !== correctLabel);
    const shuffledWrong = wrongGroups.sort(() => Math.random() - 0.5);
    for (let j = 0; j < 3; j++) {
      choices.push(shuffledWrong[j]);
    }
    const shuffledChoices = [...choices].sort(() => Math.random() - 0.5);
    const correctIdx = shuffledChoices.indexOf(correctLabel);
    generated.push({
      id: i + 7,
      type: "rule_identify",
      questionText: `"${target.name}" (${target.forms.isolated}) harfi telaffuz edilirken hangi mahreç grubundadır?`,
      arabicDisplay: target.forms.isolated,
      options: shuffledChoices,
      correctIndex: correctIdx,
      explanation: `"${target.name}" harfi ${correctLabel} grubundadır. ${getTypeExplanation(target.type)}`
    });
  }

  // 4. Kelime Okuma Soruları (2 adet)
  const shuffledPractices = [...practices].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 2; i++) {
    const target = shuffledPractices[i];
    const choices = [target.transliteration];
    const wrongPractices = practices.filter(p => p.id !== target.id);
    const shuffledWrong = wrongPractices.sort(() => Math.random() - 0.5);
    for (let j = 0; j < 3; j++) {
      choices.push(shuffledWrong[j].transliteration);
    }
    const shuffledChoices = [...choices].sort(() => Math.random() - 0.5);
    const correctIdx = shuffledChoices.indexOf(target.transliteration);
    generated.push({
      id: i + 9,
      type: "word_read",
      questionText: "Görseldeki Arapça kelimenin doğru Türkçe okunuşu hangisidir?",
      arabicDisplay: target.word,
      audio: target.audio,
      options: shuffledChoices,
      correctIndex: correctIdx,
      explanation: `Kelimenin yazılışı "${target.word}" olup, Türkçe telaffuzu "${target.transliteration}" şeklindedir.`
    });
  }

  return generated.sort(() => Math.random() - 0.5).map((q, idx) => ({
    ...q,
    id: idx + 1
  }));
};

/* ─── Memoized Letter Grid Card ─────────────────────────────────── */

interface LetterCardProps {
  item: Letter;
  theme: any;
  onPress: () => void;
  onPlaySound: () => void;
  isPlaying: boolean;
  isLearned: boolean;
  arabicFontSize: number;
  styles: any;
}

const LetterCard = React.memo(function LetterCard({
  item,
  theme,
  onPress,
  onPlaySound,
  isPlaying,
  isLearned,
  arabicFontSize,
  styles,
}: LetterCardProps) {
  const typeColor = getTypeColor(item.type, theme);
  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          borderColor: isPlaying ? theme.borderHighlight : theme.ui.level4,
          shadowColor: isPlaying ? theme.borderHighlight : theme.shadow,
        },
        isPlaying && styles.activeCardGlow,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.cardBar, { backgroundColor: typeColor }]} />
      
      {item.audio && (
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            onPlaySound();
          }}
          style={styles.speakerIconContainer}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.6}
        >
          <Ionicons
            name={isPlaying ? "volume-medium" : "volume-medium-outline"}
            size={15}
            color={isPlaying ? theme.accent : theme.text.level4}
          />
        </TouchableOpacity>
      )}

      {/* learned indicator mark checkmark */}
      {isLearned && (
        <View style={styles.learnedCheckIndicator}>
          <Ionicons name="checkmark-circle" size={14} color={theme.success} />
        </View>
      )}

      <Text style={[styles.arabicChar, { color: typeColor, fontSize: arabicFontSize - 4 }]}>
        {item.forms.isolated}
      </Text>
      <Text style={styles.letterName}>{item.name}</Text>
      
      <View style={[styles.typeBadge, { backgroundColor: typeColor + "15" }]}>
        <Text style={[styles.typeLabel, { color: typeColor }]}>
          {getTypeLabel(item.type)}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

/* ─── Memoized Practice Card ────────────────────────────────────── */

interface PracticeCardProps {
  item: PracticeExample;
  theme: any;
  onPlaySound: () => void;
  isPlaying: boolean;
  arabicFontSize: number;
  styles: any;
}

const PracticeCard = React.memo(function PracticeCard({
  item,
  theme,
  onPlaySound,
  isPlaying,
  arabicFontSize,
  styles,
}: PracticeCardProps) {
  return (
    <TouchableOpacity
      style={[
        styles.practiceCard,
        {
          borderColor: isPlaying ? theme.borderHighlight : theme.ui.level4,
          shadowColor: isPlaying ? theme.borderHighlight : theme.shadow,
        },
        isPlaying && styles.activeCardGlow,
      ]}
      onPress={onPlaySound}
      activeOpacity={0.7}
    >
      {item.audio && (
        <View style={styles.practiceSpeakerIcon}>
          <Ionicons
            name={isPlaying ? "volume-high" : "volume-medium-outline"}
            size={16}
            color={isPlaying ? theme.accent : theme.text.level4}
          />
        </View>
      )}
      
      <Text style={[styles.practiceWord, { fontSize: arabicFontSize }]}>
        {item.word}
      </Text>
      <Text style={styles.practiceTranslit}>{item.transliteration}</Text>
      
      <View style={styles.tagsRow}>
        {item.tags.map((tag) => (
          <View
            key={tag}
            style={[styles.tagChip, { backgroundColor: theme.accent + "15" }]}
          >
            <Text style={[styles.tagText, { color: theme.accent }]}>
              {TAG_LABELS[tag] ?? tag}
            </Text>
          </View>
        ))}
      </View>
    </TouchableOpacity>
  );
});

/* ─── Main Component ────────────────────────────────────────────── */

type Tab = "lessons" | "alphabet" | "practice" | "quiz";

const ElifBa = () => {
  const theme = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  // Navigational & State Management
  const [activeTab, setActiveTab] = useState<Tab>("alphabet");
  const [selected, setSelected] = useState<Letter | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [activeVowel, setActiveVowel] = useState<VowelKey>("fetha");
  const [practiceFilter, setPracticeFilter] = useState<string | null>(null);
  
  // Search & Font Management
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [arabicFontSize, setArabicFontSize] = useState<number>(38);
  const [playingId, setPlayingId] = useState<string | number | null>(null);

  // Kalıcı İlerleme ve Ezber Durumu State'leri
  const [learnedLetters, setLearnedLetters] = useState<number[]>([]);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [quizHighScore, setQuizHighScore] = useState<number>(0);

  // Sınav (Quiz) Motoru State'leri
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizActive, setQuizActive] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Audio Playback Ref
  const activeSoundRef = useRef<AudioPlayer | null>(null);
  const activeSoundSubRef = useRef<{ remove: () => void } | null>(null);

  // Her çalma isteği yeni numara alır; indirme sürerken pencere kapanırsa ya da
  // başka harfe dokunulursa eski isteğin sesi çalmaz.
  const playRequestRef = useRef(0);

  const cleanupActiveSound = useCallback(() => {
    playRequestRef.current += 1;
    try {
      activeSoundSubRef.current?.remove();
    } catch {}
    activeSoundSubRef.current = null;
    if (activeSoundRef.current) {
      try {
        activeSoundRef.current.remove();
      } catch {}
      activeSoundRef.current = null;
    }
  }, []);

  // CACHING LOGIC
  const ELIFBA_CACHE_DIR = `${FileSystem.documentDirectory}elifba_audio/`;

  const ensureElifBaAudioDir = useCallback(async () => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(ELIFBA_CACHE_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(ELIFBA_CACHE_DIR, { intermediates: true });
      }
    } catch {}
  }, [ELIFBA_CACHE_DIR]);

  useEffect(() => {
    ensureElifBaAudioDir();
  }, [ensureElifBaAudioDir]);

  // Kalıcı İlerleme Verilerini Yükleme
  useEffect(() => {
    const loadProgress = async () => {
      try {
        const lettersStr = await AsyncStorage.getItem("elifba_learned_letters");
        const lessonsStr = await AsyncStorage.getItem("elifba_completed_lessons");
        const scoreStr = await AsyncStorage.getItem("elifba_quiz_highscore");
        
        if (lettersStr) setLearnedLetters(JSON.parse(lettersStr));
        if (lessonsStr) setCompletedLessons(JSON.parse(lessonsStr));
        if (scoreStr) setQuizHighScore(parseInt(scoreStr, 10) || 0);
      } catch (error) {
        console.warn("Kalıcı ilerleme verileri yüklenirken hata oluştu:", error);
      }
    };
    loadProgress();
  }, []);

  // Clean audio on unmount
  useEffect(() => {
    return () => {
      cleanupActiveSound();
    };
  }, [cleanupActiveSound]);

  const getCachedAudioUri = async (audioPath: string) => {
    // If running on Web where documentDirectory is null, fallback immediately
    if (!FileSystem.documentDirectory) {
      return audioPath.startsWith("http") ? audioPath : `https://api.islamicguide.com/${audioPath}`;
    }

    await ensureElifBaAudioDir();
    const fullUri = audioPath.startsWith("http")
      ? audioPath
      : `https://api.islamicguide.com/${audioPath}`;
      
    const fileName = fullUri.split('/').pop() || "audio.mp3";
    const localUri = `${ELIFBA_CACHE_DIR}${fileName}`;
    const tmpUri = `${ELIFBA_CACHE_DIR}tmp_${fileName}`;
    
    try {
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      if (fileInfo.exists && fileInfo.size && fileInfo.size > 100) {
        return localUri;
      }
      
      // Download to a temporary file first
      const downloadResult = await FileSystem.downloadAsync(fullUri, tmpUri);
      
      if (downloadResult.status === 200) {
        // Move temp file to final destination
        await FileSystem.moveAsync({ from: tmpUri, to: localUri });
        return localUri;
      } else {
        // Clean up failed download
        await FileSystem.deleteAsync(tmpUri, { idempotent: true });
        return fullUri;
      }
    } catch (e) {
      console.warn("Failed to cache elifba audio", e);
      // Clean up temp file just in case
      FileSystem.deleteAsync(tmpUri, { idempotent: true }).catch(()=>{});
      return fullUri;
    }
  };

  // Safe sound player implementation
  const playSound = async (audioPath: string | undefined, id: string | number) => {
    if (!audioPath) return;
    try {
      cleanupActiveSound();
      const request = playRequestRef.current;

      setPlayingId(id);

      const uriToPlay = await getCachedAudioUri(audioPath);
      if (playRequestRef.current !== request) return;

      const player = createAudioPlayer({ uri: uriToPlay });
      player.play();
      activeSoundRef.current = player;

      activeSoundSubRef.current = player.addListener("playbackStatusUpdate", (status) => {
        if (status.didJustFinish) {
          setPlayingId(null);
        }
      });
    } catch (error) {
      console.warn("Audio playback failed:", error);
      setPlayingId(null);
    }
  };

  // Harf Öğrenilme Durumunu Değiştirme ve Kaydetme
  const toggleLetterLearned = async (letterId: number) => {
    try {
      setLearnedLetters((prev) => {
        const updated = prev.includes(letterId)
          ? prev.filter((id) => id !== letterId)
          : [...prev, letterId];
        AsyncStorage.setItem("elifba_learned_letters", JSON.stringify(updated)).catch((error) =>
          console.warn("Harf ezber durumu kaydedilemedi:", error),
        );
        return updated;
      });
    } catch (error) {
      console.warn("Harf ezber durumu kaydedilemedi:", error);
    }
  };

  // Ders Tamamlanma Durumunu Değiştirme ve Kaydetme
  const toggleLessonCompleted = async (lessonId: number) => {
    try {
      setCompletedLessons((prev) => {
        const updated = prev.includes(lessonId)
          ? prev.filter((id) => id !== lessonId)
          : [...prev, lessonId];
        AsyncStorage.setItem("elifba_completed_lessons", JSON.stringify(updated)).catch((error) =>
          console.warn("Ders tamamlama durumu kaydedilemedi:", error),
        );
        return updated;
      });
    } catch (error) {
      console.warn("Ders tamamlama durumu kaydedilemedi:", error);
    }
  };

  // Sınav Sonucu ve Rekor Kaydetme
  const handleQuizCompletion = async (score: number) => {
    if (score > quizHighScore) {
      setQuizHighScore(score);
      await AsyncStorage.setItem("elifba_quiz_highscore", score.toString());
    }
    setQuizActive(false);
    setQuizCompleted(true);
  };

  // Font adjustments
  const incrementFont = () => setArabicFontSize((prev) => Math.min(56, prev + 4));
  const decrementFont = () => setArabicFontSize((prev) => Math.max(28, prev - 4));

  const openModal = (letter: Letter) => {
    setSelected(letter);
    const first = VOWEL_KEYS.find((k) => !!letter.vowels[k]);
    setActiveVowel(first ?? "fetha");
    if (letter.audio) {
      playSound(letter.audio, `modal-${letter.id}`);
    }
  };

  const closeModal = () => {
    setSelected(null);
    cleanupActiveSound();
    setPlayingId(null);
  };

  const openLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    if (lesson.examples.length > 0 && lesson.examples[0].audio) {
      playSound(lesson.examples[0].audio, `lesson-example-0`);
    }
  };

  const closeLesson = () => {
    setSelectedLesson(null);
    cleanupActiveSound();
    setPlayingId(null);
  };

  /* ─── Quiz Engine Functions ─────────────────────────────────────── */

  const startQuiz = () => {
    const questions = generateQuizQuestions();
    setQuizQuestions(questions);
    setCurrentQuestionIndex(0);
    setSelectedAnswerIndex(null);
    setIsAnswerCorrect(null);
    setQuizScore(0);
    setQuizActive(true);
    setQuizCompleted(false);
    
    if (questions[0].audio) {
      playSound(questions[0].audio, `quiz-q-0`);
    }
  };

  const handleAnswerSelection = (optionIndex: number) => {
    if (selectedAnswerIndex !== null) return;
    
    const question = quizQuestions[currentQuestionIndex];
    const isCorrect = optionIndex === question.correctIndex;
    setSelectedAnswerIndex(optionIndex);
    setIsAnswerCorrect(isCorrect);
    
    if (isCorrect) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const advanceQuiz = () => {
    const nextIdx = currentQuestionIndex + 1;
    if (nextIdx < quizQuestions.length) {
      setCurrentQuestionIndex(nextIdx);
      setSelectedAnswerIndex(null);
      setIsAnswerCorrect(null);
      const nextQ = quizQuestions[nextIdx];
      if (nextQ.audio) {
        playSound(nextQ.audio, `quiz-q-${nextIdx}`);
      }
    } else {
      handleQuizCompletion(quizScore);
    }
  };

  /* ── Derived States (useMemo optimized) ────────────────────────── */

  // Dinamik Ustalık Seviyesi ve Toplam Gelişim Hesabı
  const { masteryTitle, masteryProgress, masteryColor } = useMemo(() => {
    const totalLetters = letters.length; // 28
    const totalLessons = elifbaLessons.length; // 6
    
    const lettersCompleted = learnedLetters.length;
    const lessonsCompleted = completedLessons.length;
    
    const completedItems = lettersCompleted + lessonsCompleted;
    const totalItems = totalLetters + totalLessons;
    
    const progressPercent = Math.round((completedItems / totalItems) * 100);
    
    let title = "Yeni Başlayan";
    let color = theme.text.level3;
    
    if (progressPercent >= 90) {
      title = "Hafız Adayı (Usta)";
      color = theme.brand.gold;
    } else if (progressPercent >= 50) {
      title = "Kari (Okuyucu)";
      color = theme.brand.cyan;
    } else if (progressPercent >= 15) {
      title = "Talebe (Öğrenci)";
      color = theme.brand.green;
    }
    
    return {
      masteryTitle: title,
      masteryProgress: progressPercent,
      masteryColor: color
    };
  }, [learnedLetters, completedLessons, theme]);

  const filteredLetters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return letters;
    return letters.filter(
      (l) =>
        l.name.toLowerCase().includes(query) ||
        getTypeLabel(l.type).toLowerCase().includes(query) ||
        l.type.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const allTags = useMemo(() => {
    return Array.from(new Set(practices.flatMap((p) => p.tags))).sort();
  }, []);

  const filteredPractices = useMemo(() => {
    let items = practices;
    if (practiceFilter) {
      items = items.filter((p) => p.tags.includes(practiceFilter));
    }
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      items = items.filter(
        (p) =>
          p.word.includes(query) ||
          p.transliteration.toLowerCase().includes(query) ||
          p.tags.some((t) => (TAG_LABELS[t] || t).toLowerCase().includes(query))
      );
    }
    return items;
  }, [practiceFilter, searchQuery]);

  const vowelKeys = useMemo(() => {
    return selected ? VOWEL_KEYS.filter((k) => !!selected.vowels[k]) : [];
  }, [selected]);

  /* ── FlatList Performance Callbacks ────────────────────────────── */

  const handleLetterPress = useCallback((item: Letter) => {
    openModal(item);
  }, [openModal]);

  const handleLetterAudio = useCallback((item: Letter) => {
    playSound(item.audio, item.id);
  }, [playSound]);

  const handlePracticeAudio = useCallback((item: PracticeExample) => {
    playSound(item.audio, item.id);
  }, [playSound]);

  const renderLetterItem = useCallback(({ item }: { item: Letter }) => {
    const isPlaying = playingId === item.id;
    const isLearned = learnedLetters.includes(item.id);
    return (
      <LetterCard
        item={item}
        theme={theme}
        onPress={() => handleLetterPress(item)}
        onPlaySound={() => handleLetterAudio(item)}
        isPlaying={isPlaying}
        isLearned={isLearned}
        arabicFontSize={arabicFontSize}
        styles={styles}
      />
    );
  }, [playingId, learnedLetters, arabicFontSize, theme, styles, handleLetterPress, handleLetterAudio]);

  const renderPracticeItem = useCallback(({ item }: { item: PracticeExample }) => {
    const isPlaying = playingId === item.id;
    return (
      <PracticeCard
        item={item}
        theme={theme}
        onPlaySound={() => handlePracticeAudio(item)}
        isPlaying={isPlaying}
        arabicFontSize={arabicFontSize}
        styles={styles}
      />
    );
  }, [playingId, arabicFontSize, theme, styles, handlePracticeAudio]);

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.7}
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: theme.ui.level3,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="arrow-back" size={20} color={theme.text.level1} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Elif-Ba Akademisi</Text>
              <Text style={styles.subtitle}>
                Cüz Dersleri, İnteraktif Sınavlar ve Pratikler
              </Text>
            </View>
          </View>
          
          {/* Erişilebilirlik Yazı Boyutu Butonları */}
          <View style={styles.fontSizeControls}>
            <TouchableOpacity
              style={styles.fontBtn}
              onPress={decrementFont}
              activeOpacity={0.7}
            >
              <Text style={styles.fontBtnText}>A-</Text>
            </TouchableOpacity>
            <View style={styles.fontIndicator}>
              <Text style={styles.fontIndicatorText}>
                {Math.round((arabicFontSize / 38) * 100)}%
              </Text>
            </View>
            <TouchableOpacity
              style={styles.fontBtn}
              onPress={incrementFont}
              activeOpacity={0.7}
            >
              <Text style={styles.fontBtnText}>A+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Gamified Mastery Badge Row */}
        <View style={styles.masteryBadgeRow}>
          <View style={[styles.masteryBadge, { backgroundColor: masteryColor + "15", borderColor: masteryColor }]}>
            <Ionicons name="sparkles" size={12} color={masteryColor} style={{ marginRight: 4 }} />
            <Text style={[styles.masteryBadgeText, { color: masteryColor }]}>
              Ustalık: {masteryTitle}
            </Text>
          </View>
          <Text style={styles.masteryProgressText}>
            Tamamlama: %{masteryProgress}
          </Text>
        </View>

        {/* Legend */}
        {activeTab === "alphabet" && (
          <View style={styles.legend}>
            {[
              { label: "Kalın", color: theme.brand.red },
              { label: "İnce", color: theme.brand.cyan },
              { label: "Peltek", color: theme.brand.green },
              { label: "Özel", color: theme.brand.gold },
            ].map((item) => (
              <View key={item.label} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: item.color }]}
                />
                <Text style={styles.legendText}>{item.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Canlı Filtreleme Arama Çubuğu */}
        {(activeTab === "alphabet" || activeTab === "practice") && (
          <View
            style={[
              styles.searchContainer,
              {
                borderColor: searchFocused ? theme.borderHighlight : theme.ui.level4,
                shadowColor: searchFocused ? theme.borderHighlight : theme.shadow,
              },
              searchFocused && styles.activeSearchGlow,
            ]}
          >
            <Ionicons name="search-outline" size={18} color={theme.text.level3} />
            <TextInput
              style={styles.searchInput}
              placeholder={activeTab === "alphabet" ? "Harf adı, türü veya kural ara..." : "Kelime veya kural ara..."}
              placeholderTextColor={theme.text.level4}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery("")}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={18} color={theme.text.level3} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* 4 Sekmeli Navigasyon Bar */}
        <View style={styles.tabBar}>
          {[
            { id: "alphabet", label: "Harfler" },
            { id: "lessons", label: "Dersler" },
            { id: "practice", label: "Pratikler" },
            { id: "quiz", label: "Sınav Mode" },
          ].map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.tabBarBtn,
                activeTab === t.id && {
                  backgroundColor: theme.accent,
                },
              ]}
              onPress={() => {
                setActiveTab(t.id as Tab);
                setSearchQuery("");
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabBarText,
                  { color: activeTab === t.id ? "#fff" : theme.text.level3 },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── 1. HARFLER (Alphabet) Sekmesi ── */}
      {activeTab === "alphabet" && (
        <View style={{ flex: 1 }}>
          {/* Harf Ezber İlerleme Kartı */}
          <View style={styles.progressContainer}>
            <View style={styles.progressHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons name="bookmark-outline" size={15} color={theme.brand.gold} style={{ marginRight: 6 }} />
                <Text style={styles.progressTitle}>Harf Ezber Durumunuz</Text>
              </View>
              <Text style={styles.progressText}>
                {learnedLetters.length} / {letters.length} Harf (%{Math.round((learnedLetters.length / letters.length) * 100)})
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: theme.brand.gold,
                    width: `${(learnedLetters.length / letters.length) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>

          <FlatList
            data={filteredLetters}
            keyExtractor={(item) => item.id.toString()}
            numColumns={4}
            contentContainerStyle={styles.grid}
            renderItem={renderLetterItem}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="alert-circle-outline" size={48} color={theme.text.level4} />
                <Text style={styles.emptyText}>Aradığınız harf bulunamadı.</Text>
              </View>
            }
          />
        </View>
      )}

      {/* ── 2. DERSLER (Lessons) Sekmesi ── */}
      {activeTab === "lessons" && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.lessonsScroll}>
          {/* Cüz Ders İlerleme Kartı */}
          <View style={[styles.progressContainer, { marginHorizontal: 0, marginBottom: 18 }]}>
            <View style={styles.progressHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons name="ribbon-outline" size={15} color={theme.brand.cyan} style={{ marginRight: 6 }} />
                <Text style={styles.progressTitle}>Ders Tamamlama İlerlemeniz</Text>
              </View>
              <Text style={styles.progressText}>
                {completedLessons.length} / {elifbaLessons.length} Ders (%{Math.round((completedLessons.length / elifbaLessons.length) * 100)})
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: theme.brand.cyan,
                    width: `${(completedLessons.length / elifbaLessons.length) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>

          <Text style={styles.sectionHeaderTitle}>Cüz Eğitim Haritası</Text>
          <Text style={styles.sectionHeaderSubtitle}>
            Sıfırdan başlayarak Kur’an okumaya giden yapılandırılmış adım adım rehber.
          </Text>
          
          {elifbaLessons.map((lesson) => {
            const isLessonCompleted = completedLessons.includes(lesson.id);
            return (
              <TouchableOpacity
                key={lesson.id}
                style={[styles.lessonCard, { shadowColor: theme.shadow }]}
                onPress={() => openLesson(lesson)}
                activeOpacity={0.85}
              >
                <View style={styles.lessonCardHeader}>
                  <View style={styles.lessonBadgeContainer}>
                    <Text style={[styles.lessonBadgeText, { color: theme.brand.gold }]}>{lesson.badge}</Text>
                  </View>
                  <View style={styles.lessonInfoText}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={styles.lessonCardTitle}>{lesson.title}</Text>
                      {/* Completed lesson mark checkmark */}
                      {isLessonCompleted && (
                        <View style={[styles.completedLessonBadge, { backgroundColor: theme.success + "15" }]}>
                          <Ionicons name="checkmark-done" size={11} color={theme.success} style={{ marginRight: 3 }} />
                          <Text style={[styles.completedLessonText, { color: theme.success }]}>Tamamlandı</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.lessonCardSubtitle}>{lesson.subtitle}</Text>
                  </View>
                </View>
                
                <Text style={styles.lessonCardDesc} numberOfLines={2}>
                  {lesson.description}
                </Text>
                
                <View style={styles.lessonCardFooter}>
                  <View style={[styles.difficultyBadge, { backgroundColor: theme.accent + "15" }]}>
                    <Text style={[styles.difficultyLabel, { color: theme.accent }]}>{lesson.difficulty}</Text>
                  </View>
                  <View style={styles.learnMoreRow}>
                    <Text style={[styles.learnMoreText, { color: theme.brand.gold }]}>Dersi İncele</Text>
                    <Ionicons name="chevron-forward" size={14} color={theme.brand.gold} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* ── 3. PRATİKLER (Practices) Sekmesi ── */}
      {activeTab === "practice" && (
        <View style={{ flex: 1 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={styles.filterRow}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                !practiceFilter && {
                  backgroundColor: theme.accent,
                  borderColor: theme.accent,
                },
              ]}
              onPress={() => setPracticeFilter(null)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: !practiceFilter ? "#fff" : theme.text.level3 },
                ]}
              >
                Tümü
              </Text>
            </TouchableOpacity>
            {allTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.filterChip,
                  practiceFilter === tag && {
                    backgroundColor: theme.accent,
                    borderColor: theme.accent,
                  },
                ]}
                onPress={() =>
                  setPracticeFilter(practiceFilter === tag ? null : tag)
                }
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: practiceFilter === tag ? "#fff" : theme.text.level3,
                    },
                  ]}
                >
                  {TAG_LABELS[tag] ?? tag}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FlatList
            data={filteredPractices}
            keyExtractor={(item) => item.id}
            numColumns={2}
            contentContainerStyle={styles.practiceGrid}
            renderItem={renderPracticeItem}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="alert-circle-outline" size={48} color={theme.text.level4} />
                <Text style={styles.emptyText}>Aradığınız kriterde pratik bulunamadı.</Text>
              </View>
            }
          />
        </View>
      )}

      {/* ── 4. SINAV / QUIZ Sekmesi ── */}
      {activeTab === "quiz" && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.quizScroll}>
          {!quizActive && !quizCompleted && (
            <View style={[styles.quizIntroCard, { shadowColor: theme.shadow }]}>
              <View style={styles.quizIntroHeaderIcon}>
                <Ionicons name="trophy" size={54} color={theme.brand.gold} />
              </View>
              <Text style={styles.quizIntroTitle}>İnteraktif Sınav Modu</Text>
              <Text style={styles.quizIntroDesc}>
                Elif-Ba harf bilgisini, tecvid kurallarını ve kelime okunuşlarını anlık olarak ölçen 10 soruluk eğlenceli ve öğretici sınava hoş geldiniz!
              </Text>

              {/* Sınav Rekoru Göstergesi */}
              {quizHighScore > 0 && (
                <View style={styles.highscoreRow}>
                  <Ionicons name="star" size={16} color={theme.brand.gold} />
                  <Text style={[styles.highscoreText, { color: theme.brand.gold }]}>
                    En Yüksek Skorunuz: {quizHighScore} / 10
                  </Text>
                </View>
              )}
              
              <View style={styles.quizBenefitGrid}>
                {[
                  { icon: "infinite-outline", text: "Rastgele Üretilen Sorular" },
                  { icon: "volume-high-outline", text: "Ses Eşleştirme ve Soru Sorma" },
                  { icon: "school-outline", text: "Öğretici Kural ve Mahreç Açıklamaları" },
                ].map((item, idx) => (
                  <View key={idx} style={styles.quizBenefitRow}>
                    <Ionicons name={item.icon as any} size={20} color={theme.accent} style={{ marginRight: 10 }} />
                    <Text style={styles.quizBenefitText}>{item.text}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.quizStartBtn, { shadowColor: theme.accent }]}
                onPress={startQuiz}
                activeOpacity={0.8}
              >
                <Text style={styles.quizStartBtnText}>Sınavı Başlat</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

          {/* Sınav Devam Ederken Soru Ekranı */}
          {quizActive && quizQuestions.length > 0 && (
            <View style={styles.activeQuizContainer}>
              <View style={styles.quizHeaderMetrics}>
                <Text style={styles.quizCounterText}>
                  Soru {currentQuestionIndex + 1} / {quizQuestions.length}
                </Text>
                <View style={styles.quizProgressBarBg}>
                  <View
                    style={[
                      styles.quizProgressBarFill,
                      {
                        backgroundColor: theme.accent,
                        width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Soru İçerik Kartı */}
              <View style={[styles.quizQuestionCard, { shadowColor: theme.shadow }]}>
                <Text style={styles.quizQuestionPrompt}>
                  {quizQuestions[currentQuestionIndex].questionText}
                </Text>

                {quizQuestions[currentQuestionIndex].arabicDisplay && (
                  <Text
                    style={[
                      styles.quizArabicDisplay,
                      { fontSize: arabicFontSize + 20 },
                    ]}
                  >
                    {quizQuestions[currentQuestionIndex].arabicDisplay}
                  </Text>
                )}

                {quizQuestions[currentQuestionIndex].audio && (
                  <TouchableOpacity
                    style={[
                      styles.quizAudioTriggerBtn,
                      {
                        backgroundColor: theme.accent + "15",
                        borderColor: playingId === `quiz-q-${currentQuestionIndex}` ? theme.borderHighlight : theme.ui.level4,
                      },
                    ]}
                    onPress={() => playSound(quizQuestions[currentQuestionIndex].audio, `quiz-q-${currentQuestionIndex}`)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={playingId === `quiz-q-${currentQuestionIndex}` ? "volume-high" : "volume-high-outline"}
                      size={32}
                      color={theme.accent}
                    />
                    <Text style={[styles.quizAudioTriggerText, { color: theme.accent }]}>
                      Sesi Dinle
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* 4 Şıklı Seçenek Paneli */}
              <View style={styles.choicesGrid}>
                {quizQuestions[currentQuestionIndex].options.map((option, idx) => {
                  const isCorrectAnswer = idx === quizQuestions[currentQuestionIndex].correctIndex;
                  const isSelected = selectedAnswerIndex === idx;
                  const hasAnswered = selectedAnswerIndex !== null;

                  let optionStyle: any[] = [styles.choiceBtn];
                  let choiceTextColors = theme.text.level1;

                  if (hasAnswered) {
                    if (isCorrectAnswer) {
                      optionStyle.push(styles.choiceCorrectBtn);
                      choiceTextColors = "#FFF";
                    } else if (isSelected) {
                      optionStyle.push(styles.choiceIncorrectBtn);
                      choiceTextColors = "#FFF";
                    } else {
                      optionStyle.push(styles.choiceDimmedBtn);
                      choiceTextColors = theme.text.level4;
                    }
                  }

                  return (
                    <TouchableOpacity
                      key={idx}
                      style={optionStyle}
                      onPress={() => handleAnswerSelection(idx)}
                      disabled={hasAnswered}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.choiceBtnText, { color: choiceTextColors }]}>
                        {option}
                      </Text>
                      {hasAnswered && isCorrectAnswer && (
                        <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                      )}
                      {hasAnswered && isSelected && !isCorrectAnswer && (
                        <Ionicons name="close-circle" size={20} color="#FFF" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedAnswerIndex !== null && (
                <View style={styles.feedbackAndNav}>
                  <View
                    style={[
                      styles.feedbackBox,
                      {
                        borderLeftColor: isAnswerCorrect ? theme.success : theme.error,
                        backgroundColor: theme.ui.level3,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.feedbackTitleText,
                        { color: isAnswerCorrect ? theme.success : theme.error },
                      ]}
                    >
                      {isAnswerCorrect ? "✓ Harika! Doğru Cevap" : "✗ Dikkat! Yanlış Cevap"}
                    </Text>
                    <Text style={styles.feedbackDescText}>
                      {quizQuestions[currentQuestionIndex].explanation}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.quizNextBtn, { shadowColor: theme.accent }]}
                    onPress={advanceQuiz}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.quizNextBtnText}>
                      {currentQuestionIndex + 1 === quizQuestions.length ? "Sınavı Bitir" : "Sonraki Soru"}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* Sınav Tamamlandığında Skor Paneli */}
          {quizCompleted && (
            <View style={[styles.scorePanelCard, { shadowColor: theme.shadow }]}>
              <Ionicons name="ribbon-outline" size={64} color={theme.brand.gold} />
              <Text style={styles.scoreTitle}>Sınav Başarıyla Bitti!</Text>
              
              <View style={[styles.scoreCircularContainer, { borderColor: theme.brand.gold }]}>
                <Text style={styles.scoreScoreText}>{quizScore}</Text>
                <Text style={styles.scoreSlashText}>/ 10</Text>
              </View>

              <Text style={styles.scorePercentText}>
                Başarı Oranı: %{Math.round((quizScore / 10) * 100)}
              </Text>

              <Text style={styles.scoreMotivationText}>
                {quizScore >= 8
                  ? "Tebrikler! Elif-Ba harf ve kural eğitimini mükemmel derecede tamamladınız. Kur'an okumaya hazırsınız!"
                  : quizScore >= 5
                  ? "Güzel Sonuç! Genel olarak çok başarılısınız. Eksiklerinizi tamamlamak için dersler sekmesini tekrar gözden geçirebilirsiniz."
                  : "Güzel Deneme! Dersler sekmesinde harflerin ve harekelerin üzerine tıklayarak sesli telaffuzları dinleyebilir ve kendinizi geliştirebilirsiniz."}
              </Text>

              <View style={styles.scoreButtonRow}>
                <TouchableOpacity
                  style={[styles.scoreRetryBtn, { backgroundColor: theme.ui.level3 }]}
                  onPress={startQuiz}
                  activeOpacity={0.7}
                >
                  <Ionicons name="refresh" size={16} color={theme.text.level1} style={{ marginRight: 6 }} />
                  <Text style={[styles.scoreRetryText, { color: theme.text.level1 }]}>Tekrar Çöz</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.scoreReturnBtn, { backgroundColor: theme.accent }]}
                  onPress={() => {
                    setQuizCompleted(false);
                    setActiveTab("alphabet");
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.scoreReturnText}>Harflere Dön</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* ── Ders Detay Modalı (Lesson Bottom Sheet) ── */}
      <Modal
        visible={!!selectedLesson}
        transparent
        animationType="slide"
        onRequestClose={closeLesson}
        statusBarTranslucent
      >
        <View style={styles.overlay}>
          {/* Arka plan kapatıcı katman */}
          <Pressable style={StyleSheet.absoluteFill} onPress={closeLesson} />
          
          <View style={[styles.sheet, { shadowColor: theme.shadow }]}>
            {selectedLesson && (
              <>
                <View style={styles.handle} />

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.modalHeader}>
                    <View style={[styles.lessonBadgeContainer, { width: 64, height: 64, borderRadius: 32 }]}>
                      <Text style={[styles.lessonBadgeText, { color: theme.brand.gold, fontSize: 20 }]}>
                        {selectedLesson.badge}
                      </Text>
                    </View>
                    <Text style={styles.modalName}>{selectedLesson.title}</Text>
                    <Text style={styles.modalExplanation}>{selectedLesson.description}</Text>
                  </View>

                  {/* Önemli İpuçları */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>EĞİTSEL İPUÇLARI & KURALLAR</Text>
                    <View style={styles.tipsContainer}>
                      {selectedLesson.tips.map((tip, idx) => (
                        <View key={idx} style={styles.tipRow}>
                          <Ionicons name="bulb" size={14} color={theme.brand.gold} style={{ marginRight: 8, marginTop: 2 }} />
                          <Text style={styles.tipText}>{tip}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Sesli Örnek Kelimeler */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>UYGULAMALI SESLİ ÖRNEKLER</Text>
                    <View style={styles.lessonExamplesGrid}>
                      {selectedLesson.examples.map((example, idx) => {
                        const isPlaying = playingId === `lesson-example-${idx}`;
                        return (
                          <TouchableOpacity
                            key={idx}
                            style={[
                              styles.lessonExampleCard,
                              {
                                borderColor: isPlaying ? theme.borderHighlight : theme.ui.level4,
                                backgroundColor: theme.ui.level3,
                              },
                            ]}
                            onPress={() => playSound(example.audio, `lesson-example-${idx}`)}
                            activeOpacity={0.7}
                          >
                            <Text style={[styles.lessonExampleWord, { fontSize: arabicFontSize - 2 }]}>
                              {example.word}
                            </Text>
                            <Text style={styles.lessonExampleTranslit}>{example.translit}</Text>
                            <Ionicons
                              name={isPlaying ? "volume-high" : "volume-medium-outline"}
                              size={16}
                              color={isPlaying ? theme.accent : theme.text.level4}
                            />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Tamamlama Butonu */}
                  <TouchableOpacity
                    style={[
                      styles.closeLessonBtn,
                      {
                        backgroundColor: completedLessons.includes(selectedLesson.id) ? theme.success : theme.accent,
                      },
                    ]}
                    onPress={async () => {
                      if (!completedLessons.includes(selectedLesson.id)) {
                        await toggleLessonCompleted(selectedLesson.id);
                      }
                      closeLesson();
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.closeLessonBtnText}>
                      {completedLessons.includes(selectedLesson.id) ? "Dersi Tekrarla (Tamamlandı)" : "Dersi Tamamla ve Bitir"}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Harf Detay Modalı (Letter Bottom Sheet) ── */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
        statusBarTranslucent
      >
        <View style={styles.overlay}>
          {/* Arka plan kapatıcı katman */}
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          
          <View style={[styles.sheet, { shadowColor: theme.shadow }]}>
            {selected && (
              <>
                <View style={styles.handle} />

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.modalHeader}>
                    <View style={styles.modalHeaderTopBar}>
                      {/* Mark as learned toggle checkbox button */}
                      <TouchableOpacity
                        style={[
                          styles.learnedToggleBtn,
                          {
                            backgroundColor: learnedLetters.includes(selected.id) ? theme.success + "15" : theme.ui.level3,
                            borderColor: learnedLetters.includes(selected.id) ? theme.success : theme.ui.level4,
                          },
                        ]}
                        onPress={() => toggleLetterLearned(selected.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={learnedLetters.includes(selected.id) ? "checkmark-circle" : "checkmark-circle-outline"}
                          size={15}
                          color={learnedLetters.includes(selected.id) ? theme.success : theme.text.level3}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={[
                            styles.learnedToggleText,
                            { color: learnedLetters.includes(selected.id) ? theme.success : theme.text.level2 },
                          ]}
                        >
                          {learnedLetters.includes(selected.id) ? "Öğrendim (Tikli)" : "Öğrendim Yap"}
                        </Text>
                      </TouchableOpacity>
                      
                      {selected.audio && (
                        <TouchableOpacity
                          style={[
                            styles.modalPlayButton,
                            {
                              backgroundColor: theme.accent + "15",
                              borderColor: playingId === `modal-${selected.id}` ? theme.borderHighlight : "transparent",
                            },
                          ]}
                          onPress={() => playSound(selected.audio, `modal-${selected.id}`)}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name={playingId === `modal-${selected.id}` ? "volume-high" : "volume-high-outline"}
                            size={18}
                            color={theme.accent}
                            style={{ marginRight: 4 }}
                          />
                          <Text style={[styles.modalPlayText, { color: theme.accent }]}>Seslendir</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text
                      style={[
                        styles.modalArabic,
                        {
                          color: getTypeColor(selected.type, theme),
                          fontSize: arabicFontSize + 24,
                        },
                      ]}
                    >
                      {selected.forms.isolated}
                    </Text>
                    <Text style={styles.modalName}>{selected.name}</Text>
                    
                    <View
                      style={[
                        styles.typeBadge,
                        {
                          backgroundColor: getTypeColor(selected.type, theme) + "15",
                          alignSelf: "center",
                          marginTop: 6,
                          paddingHorizontal: 12,
                          paddingVertical: 4,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typeLabel,
                          { color: getTypeColor(selected.type, theme), fontSize: 11 },
                        ]}
                      >
                        {getTypeLabel(selected.type)} Harf
                      </Text>
                    </View>

                    <Text style={styles.modalExplanation}>
                      {getTypeExplanation(selected.type)}
                    </Text>
                  </View>

                  {/* Forms Section */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>KELİME İÇİNDEKİ YAZILIŞ ŞEKİLLERİ</Text>
                    <View style={styles.formsRow}>
                      {(
                        [
                          { key: "isolated", label: "Yalın Hali" },
                          { key: "initial", label: "Başta" },
                          { key: "medial", label: "Ortada" },
                          { key: "final", label: "Sonda" },
                        ] as const
                      ).map(({ key, label }) => (
                        <View key={key} style={styles.formCard}>
                          <Text
                            style={[
                              styles.formChar,
                              {
                                color: getTypeColor(selected.type, theme),
                                fontSize: arabicFontSize - 8,
                              },
                            ]}
                          >
                            {selected.forms[key]}
                          </Text>
                          <Text style={styles.formLabel}>{label}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Vowels (Diacritics) Section */}
                  {vowelKeys.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>HAREKELER VE OKUNUŞ FARKLARI</Text>

                      <View style={styles.tabs}>
                        {vowelKeys.map((k) => {
                          const isActive = activeVowel === k;
                          return (
                            <TouchableOpacity
                              key={k}
                              style={[
                                styles.tab,
                                isActive && {
                                  backgroundColor: theme.accent + "15",
                                  borderColor: theme.accent,
                                },
                              ]}
                              onPress={() => setActiveVowel(k)}
                            >
                              <Text
                                style={[
                                  styles.tabText,
                                  {
                                    color: isActive ? theme.accent : theme.text.level3,
                                  },
                                ]}
                              >
                                {TAG_LABELS[k] || k}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {selected.vowels[activeVowel] && (
                        <View style={styles.vowelCard}>
                          <Text
                            style={[
                              styles.vowelChar,
                              {
                                color: theme.brand.gold,
                                fontSize: arabicFontSize + 16,
                              },
                            ]}
                          >
                            {selected.vowels[activeVowel]}
                          </Text>
                          <View style={styles.vowelSoundBadge}>
                            <Ionicons name="musical-notes-outline" size={14} color={theme.brand.gold} style={{ marginRight: 4 }} />
                            <Text style={styles.vowelSoundText}>
                              {VOWEL_LABELS[activeVowel]}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Kurallar & Şedde Cezm Vurguları */}
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>TEMEL TECVİD VE UYGULAMA KURALLARI</Text>
                    <View style={styles.rulesRow}>
                      {selected.rules?.shedde && (
                        <View style={styles.ruleCard}>
                          <Text
                            style={[
                              styles.ruleChar,
                              { color: theme.brand.green, fontSize: arabicFontSize - 2 },
                            ]}
                          >
                            {selected.rules.shedde}
                          </Text>
                          <Text style={styles.ruleLabel}>Şedde (Çift Okutur)</Text>
                          <Text style={styles.ruleSubtext}>Harfi önce cezm ile sessiz, sonra harekesiyle okutur.</Text>
                        </View>
                      )}
                      
                      {selected.rules?.cezm && (
                        <View style={styles.ruleCard}>
                          <Text
                            style={[
                              styles.ruleChar,
                              { color: theme.brand.red, fontSize: arabicFontSize - 2 },
                            ]}
                          >
                            {selected.rules.cezm}
                          </Text>
                          <Text style={styles.ruleLabel}>Cezm (Tutturma)</Text>
                          <Text style={styles.ruleSubtext}>Harfi bir önceki harfe sessizce bağlar, durdurur.</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.tajweedGuideCard}>
                      <View style={styles.tajweedHeader}>
                        <Ionicons name="book-outline" size={16} color={theme.brand.gold} />
                        <Text style={styles.tajweedTitle}>Eğitsel Mahreç Rehberi</Text>
                      </View>
                      <Text style={styles.tajweedBody}>
                        {selected.type.includes("peltek")
                          ? "Peltek harfler telaffuz edilirken sesin net ve keskin çıkmamasına, dil ucunun üst ve alt ön dişler arasına hafifçe sıkıştırılmasına dikkat edilmelidir."
                          : selected.type.includes("kalin")
                          ? "Kalın harfler ağız içi kubbeleştirilerek, sesin yankılanması sağlanarak ve dil kökü boğaza doğru hafifçe yükseltilerek okunmalıdır."
                          : "İnce harfler telaffuz edilirken ses telleri yumuşak tutulmalı, dudaklar düzleştirilerek sesin ince ve zarif çıkması hedeflenmelidir."}
                      </Text>
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ElifBa;

/* ─── Styles & Custom Elevation Design ──────────────────────────── */

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.ui.level1,
    },

    /* Header styling with frosted semi-transparency & theme drop-shadows */
    header: {
      paddingTop: 52,
      paddingBottom: 16,
      paddingHorizontal: CONTAINER_PADDING,
      backgroundColor: theme.ui.level2 + "E6",
      borderBottomWidth: 1,
      borderBottomColor: theme.ui.level4,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
      elevation: 4,
    },
    headerTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    title: {
      fontSize: 21,
      fontWeight: "800",
      color: theme.text.level1,
      letterSpacing: 0.4,
    },
    subtitle: {
      fontSize: 10,
      color: theme.text.level3,
      marginTop: 1,
    },

    /* Gamified Mastery Header Elements */
    masteryBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 8,
      marginBottom: 10,
    },
    masteryBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
    },
    masteryBadgeText: {
      fontSize: 10,
      fontWeight: "800",
    },
    masteryProgressText: {
      fontSize: 10,
      fontWeight: "700",
      color: theme.text.level3,
    },

    /* Accessibility scale widget */
    fontSizeControls: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.ui.level3,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      padding: 3,
    },
    fontBtn: {
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: theme.ui.level2,
      alignItems: "center",
      justifyContent: "center",
    },
    fontBtnText: {
      fontSize: 10,
      fontWeight: "800",
      color: theme.accent,
    },
    fontIndicator: {
      paddingHorizontal: 6,
    },
    fontIndicatorText: {
      fontSize: 9,
      fontWeight: "700",
      color: theme.text.level2,
    },

    /* Color indicators */
    legend: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 12,
      flexWrap: "wrap",
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    legendDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
    },
    legendText: {
      fontSize: 10,
      color: theme.text.level3,
      fontWeight: "600",
    },

    /* Active Search Box styling */
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.ui.level3,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 12,
      height: 44,
      marginBottom: 12,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    searchInput: {
      flex: 1,
      color: theme.text.level1,
      fontSize: 13,
      paddingHorizontal: 8,
      height: "100%",
    },
    activeSearchGlow: {
      shadowOpacity: 0.15,
      shadowRadius: 6,
      elevation: 3,
    },

    /* Tab Layout options */
    tabBar: {
      flexDirection: "row",
      backgroundColor: theme.ui.level3,
      borderRadius: 12,
      padding: 3,
      gap: 2,
    },
    tabBarBtn: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 10,
      alignItems: "center",
    },
    tabBarText: {
      fontSize: 11,
      fontWeight: "700",
    },

    /* Progress indicators containers */
    progressContainer: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 16,
      padding: 14,
      marginHorizontal: CONTAINER_PADDING,
      marginTop: 14,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 2,
    },
    progressHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    progressTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: theme.text.level1,
    },
    progressText: {
      fontSize: 11,
      fontWeight: "700",
      color: theme.brand.gold,
    },
    progressBarBg: {
      width: "100%",
      height: 7,
      borderRadius: 3.5,
      backgroundColor: theme.ui.level3,
      overflow: "hidden",
      borderWidth: 0.5,
      borderColor: theme.ui.level4,
    },
    progressBarFill: {
      height: "100%",
      borderRadius: 3.5,
    },

    /* Dynamic Grid dimensions layout values */
    grid: {
      paddingHorizontal: CONTAINER_PADDING,
      paddingVertical: 12,
      paddingBottom: 80,
    },
    card: {
      width: LETTER_CARD_WIDTH,
      marginHorizontal: LETTER_GAP / 2,
      marginVertical: LETTER_GAP / 2,
      borderRadius: 16,
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 4,
      overflow: "hidden",
      position: "relative",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 5,
      elevation: 2,
    },
    cardBar: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 3.5,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    },
    speakerIconContainer: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: theme.ui.level3,
      alignItems: "center",
      justifyContent: "center",
    },
    learnedCheckIndicator: {
      position: "absolute",
      bottom: 8,
      right: 8,
    },
    arabicChar: {
      fontFamily: "Amiri",
      fontWeight: "700",
      marginTop: 8,
      includeFontPadding: false,
      textAlign: "center",
    },
    letterName: {
      fontSize: 12,
      color: theme.text.level1,
      fontWeight: "700",
      marginTop: 4,
    },
    typeBadge: {
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginTop: 6,
    },
    typeLabel: {
      fontSize: 9,
      fontWeight: "700",
    },
    activeCardGlow: {
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },

    /* Dersler (Lessons) tab styles */
    lessonsScroll: {
      padding: CONTAINER_PADDING,
      paddingBottom: 80,
    },
    sectionHeaderTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: theme.text.level1,
    },
    sectionHeaderSubtitle: {
      fontSize: 11,
      color: theme.text.level3,
      marginTop: 3,
      marginBottom: 14,
      lineHeight: 15,
    },
    lessonCard: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 20,
      padding: 16,
      marginBottom: 14,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 3,
    },
    lessonCardHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
    },
    lessonBadgeContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.ui.level3,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      alignItems: "center",
      justifyContent: "center",
    },
    lessonBadgeText: {
      fontSize: 16,
      fontWeight: "800",
      textAlign: "center",
    },
    lessonInfoText: {
      marginLeft: 12,
      flex: 1,
    },
    lessonCardTitle: {
      fontSize: 15,
      fontWeight: "800",
      color: theme.text.level1,
    },
    completedLessonBadge: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    completedLessonText: {
      fontSize: 9,
      fontWeight: "800",
    },
    lessonCardSubtitle: {
      fontSize: 11,
      color: theme.brand.gold,
      fontWeight: "600",
      marginTop: 2,
    },
    lessonCardDesc: {
      fontSize: 12,
      color: theme.text.level3,
      lineHeight: 16,
      marginBottom: 12,
    },
    lessonCardFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: theme.ui.level3,
      paddingTop: 10,
    },
    difficultyBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    difficultyLabel: {
      fontSize: 10,
      fontWeight: "800",
    },
    learnMoreRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    learnMoreText: {
      fontSize: 12,
      fontWeight: "700",
      marginRight: 4,
    },

    /* Quiz Intro Card */
    quizScroll: {
      padding: CONTAINER_PADDING,
      paddingBottom: 80,
    },
    quizIntroCard: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 24,
      padding: 24,
      alignItems: "center",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    quizIntroHeaderIcon: {
      width: 90,
      height: 90,
      borderRadius: 45,
      backgroundColor: theme.ui.level3,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    quizIntroTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: theme.text.level1,
      marginBottom: 8,
    },
    quizIntroDesc: {
      fontSize: 12,
      color: theme.text.level3,
      textAlign: "center",
      lineHeight: 18,
      marginBottom: 14,
    },
    highscoreRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.brand.gold + "15",
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.brand.gold + "33",
    },
    highscoreText: {
      fontSize: 12,
      fontWeight: "800",
      marginLeft: 6,
    },
    quizBenefitGrid: {
      width: "100%",
      gap: 12,
      marginBottom: 24,
      backgroundColor: theme.ui.level3,
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    quizBenefitRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    quizBenefitText: {
      fontSize: 12,
      color: theme.text.level2,
      fontWeight: "700",
    },
    quizStartBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.accent,
      paddingHorizontal: 28,
      paddingVertical: 14,
      borderRadius: 16,
      gap: 8,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
    },
    quizStartBtnText: {
      fontSize: 14,
      fontWeight: "800",
      color: "#FFF",
    },

    /* Active Quiz Screen */
    activeQuizContainer: {
      width: "100%",
    },
    quizHeaderMetrics: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 14,
      backgroundColor: theme.ui.level2,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    quizCounterText: {
      fontSize: 12,
      fontWeight: "800",
      color: theme.text.level2,
    },
    quizProgressBarBg: {
      width: "60%",
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.ui.level4,
      overflow: "hidden",
    },
    quizProgressBarFill: {
      height: "100%",
      borderRadius: 3,
    },
    quizQuestionCard: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 20,
      padding: 20,
      alignItems: "center",
      marginBottom: 16,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 3,
    },
    quizQuestionPrompt: {
      fontSize: 14,
      fontWeight: "800",
      color: theme.text.level1,
      textAlign: "center",
      lineHeight: 20,
      marginBottom: 16,
    },
    quizArabicDisplay: {
      fontFamily: "Amiri",
      fontWeight: "700",
      color: theme.brand.gold,
      textAlign: "center",
      includeFontPadding: false,
      marginVertical: 10,
    },
    quizAudioTriggerBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 30,
      borderWidth: 1.5,
      gap: 8,
      marginVertical: 10,
    },
    quizAudioTriggerText: {
      fontSize: 13,
      fontWeight: "800",
    },
    choicesGrid: {
      gap: 10,
      marginBottom: 16,
    },
    choiceBtn: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    choiceBtnText: {
      fontSize: 13,
      fontWeight: "700",
    },
    choiceCorrectBtn: {
      backgroundColor: theme.success,
      borderColor: theme.success,
    },
    choiceIncorrectBtn: {
      backgroundColor: theme.error,
      borderColor: theme.error,
    },
    choiceDimmedBtn: {
      opacity: 0.5,
      backgroundColor: theme.ui.level3,
    },
    feedbackAndNav: {
      gap: 14,
      marginBottom: 40,
    },
    feedbackBox: {
      borderLeftWidth: 4,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    feedbackTitleText: {
      fontSize: 12,
      fontWeight: "800",
      marginBottom: 4,
    },
    feedbackDescText: {
      fontSize: 11,
      color: theme.text.level2,
      lineHeight: 15,
    },
    quizNextBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.accent,
      paddingVertical: 14,
      borderRadius: 16,
      gap: 8,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.15,
      shadowRadius: 5,
      elevation: 3,
    },
    quizNextBtnText: {
      fontSize: 13,
      fontWeight: "800",
      color: "#FFF",
    },

    /* Quiz Score Panel */
    scorePanelCard: {
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 24,
      padding: 24,
      alignItems: "center",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    scoreTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: theme.text.level1,
      marginVertical: 10,
    },
    scoreCircularContainer: {
      width: 100,
      height: 100,
      borderRadius: 50,
      borderWidth: 3,
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 12,
      flexDirection: "row",
    },
    scoreScoreText: {
      fontSize: 28,
      fontWeight: "900",
      color: theme.brand.gold,
    },
    scoreSlashText: {
      fontSize: 14,
      color: theme.text.level3,
      fontWeight: "700",
      marginTop: 8,
    },
    scorePercentText: {
      fontSize: 13,
      fontWeight: "800",
      color: theme.text.level2,
      marginBottom: 10,
    },
    scoreMotivationText: {
      fontSize: 12,
      color: theme.text.level3,
      textAlign: "center",
      lineHeight: 16,
      paddingHorizontal: 10,
      marginBottom: 20,
    },
    scoreButtonRow: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
    },
    scoreRetryBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    scoreRetryText: {
      fontSize: 12,
      fontWeight: "700",
    },
    scoreReturnBtn: {
      flex: 1.2,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 12,
    },
    scoreReturnText: {
      fontSize: 12,
      fontWeight: "800",
      color: "#FFF",
    },

    /* Lesson detail modal extra styles */
    tipsContainer: {
      backgroundColor: theme.ui.level3,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      borderRadius: 16,
      padding: 12,
      gap: 10,
    },
    tipRow: {
      flexDirection: "row",
      alignItems: "flex-start",
    },
    tipText: {
      fontSize: 11,
      color: theme.text.level2,
      lineHeight: 15,
      flex: 1,
    },
    lessonExamplesGrid: {
      gap: 8,
    },
    lessonExampleCard: {
      borderRadius: 14,
      borderWidth: 1,
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    lessonExampleWord: {
      fontFamily: "Amiri",
      fontWeight: "700",
      color: theme.text.level1,
      includeFontPadding: false,
    },
    lessonExampleTranslit: {
      fontSize: 11,
      color: theme.brand.gold,
      fontWeight: "700",
    },
    closeLessonBtn: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      borderRadius: 14,
      marginTop: 20,
      marginBottom: 10,
      width: "100%",
    },
    closeLessonBtnText: {
      fontSize: 13,
      fontWeight: "800",
      color: "#FFF",
    },

    /* Word Practice Styling */
    filterRow: {
      paddingHorizontal: CONTAINER_PADDING,
      paddingVertical: 10,
      gap: 8,
      flexDirection: "row",
      alignItems: "center",
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      backgroundColor: theme.ui.level2,
      alignSelf: "center",
    },
    filterChipText: {
      fontSize: 11,
      fontWeight: "700",
    },
    practiceGrid: {
      paddingHorizontal: CONTAINER_PADDING,
      paddingBottom: 80,
    },
    practiceCard: {
      width: PRACTICE_CARD_WIDTH,
      marginHorizontal: PRACTICE_GAP / 2,
      marginVertical: PRACTICE_GAP / 2,
      backgroundColor: theme.ui.level2,
      borderRadius: 16,
      padding: 14,
      alignItems: "center",
      borderWidth: 1,
      position: "relative",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 5,
      elevation: 2,
    },
    practiceSpeakerIcon: {
      position: "absolute",
      top: 10,
      left: 10,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: theme.ui.level3,
      alignItems: "center",
      justifyContent: "center",
    },
    practiceWord: {
      fontFamily: "Amiri",
      fontWeight: "700",
      color: theme.text.level1,
      includeFontPadding: false,
      marginVertical: 10,
      textAlign: "center",
    },
    practiceTranslit: {
      fontSize: 13,
      color: theme.text.level2,
      fontWeight: "700",
      marginBottom: 8,
    },
    tagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 4,
      justifyContent: "center",
    },
    tagChip: {
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    tagText: {
      fontSize: 9,
      fontWeight: "700",
    },

    /* Modal / Slide-up Sheet */
    overlay: {
      flex: 1,
      backgroundColor: "#000000A0",
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: theme.ui.level2,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      paddingHorizontal: 20,
      paddingBottom: 36,
      maxHeight: "85%",
      elevation: 16,
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.15,
      shadowRadius: 15,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.ui.level4,
      alignSelf: "center",
      marginTop: 10,
      marginBottom: 16,
    },

    /* Modal layout typography details */
    modalHeader: {
      alignItems: "center",
      marginBottom: 20,
      position: "relative",
      paddingTop: 10,
      width: "100%",
    },
    modalHeaderTopBar: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
      marginBottom: 12,
    },
    learnedToggleBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
    },
    learnedToggleText: {
      fontSize: 11,
      fontWeight: "700",
    },
    modalPlayButton: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
    },
    modalPlayText: {
      fontSize: 12,
      fontWeight: "700",
    },
    modalArabic: {
      fontFamily: "Amiri",
      fontWeight: "700",
      includeFontPadding: false,
      textAlign: "center",
    },
    modalName: {
      fontSize: 20,
      fontWeight: "800",
      color: theme.text.level1,
      marginTop: 4,
    },
    modalExplanation: {
      fontSize: 12,
      color: theme.text.level3,
      textAlign: "center",
      paddingHorizontal: 16,
      marginTop: 8,
      lineHeight: 16,
    },

    /* Sections */
    section: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "800",
      color: theme.text.level4,
      letterSpacing: 0.8,
      marginBottom: 10,
    },

    /* Forms */
    formsRow: {
      flexDirection: "row",
      gap: 8,
    },
    formCard: {
      flex: 1,
      backgroundColor: theme.ui.level3,
      borderRadius: 12,
      alignItems: "center",
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    formChar: {
      fontFamily: "Amiri",
      fontWeight: "700",
      includeFontPadding: false,
    },
    formLabel: {
      fontSize: 9,
      color: theme.text.level3,
      marginTop: 6,
      fontWeight: "700",
    },

    /* Vowel pills controls */
    tabs: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 12,
      flexWrap: "wrap",
    },
    tab: {
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.ui.level4,
      backgroundColor: theme.ui.level3,
    },
    tabText: {
      fontSize: 11,
      fontWeight: "700",
    },
    vowelCard: {
      backgroundColor: theme.ui.level3,
      borderRadius: 16,
      alignItems: "center",
      paddingVertical: 20,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    vowelChar: {
      fontFamily: "Amiri",
      fontWeight: "700",
      includeFontPadding: false,
    },
    vowelSoundBadge: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
      backgroundColor: theme.brand.gold + "15",
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    vowelSoundText: {
      color: theme.brand.gold,
      fontSize: 11,
      fontWeight: "700",
    },

    /* Rules layout */
    rulesRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 12,
    },
    ruleCard: {
      flex: 1,
      backgroundColor: theme.ui.level3,
      borderRadius: 16,
      alignItems: "center",
      paddingVertical: 16,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.ui.level4,
    },
    ruleChar: {
      fontFamily: "Amiri",
      fontWeight: "700",
      includeFontPadding: false,
    },
    ruleLabel: {
      fontSize: 11,
      color: theme.text.level1,
      marginTop: 6,
      fontWeight: "700",
    },
    ruleSubtext: {
      fontSize: 9,
      color: theme.text.level3,
      textAlign: "center",
      marginTop: 2,
      lineHeight: 12,
    },

    /* Tajweed specific box guidance card */
    tajweedGuideCard: {
      backgroundColor: theme.ui.level3,
      borderRadius: 16,
      padding: 14,
      borderLeftWidth: 3,
      borderLeftColor: theme.brand.gold,
      marginTop: 8,
    },
    tajweedHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 4,
    },
    tajweedTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: theme.brand.gold,
      marginLeft: 6,
    },
    tajweedBody: {
      fontSize: 11,
      color: theme.text.level2,
      lineHeight: 15,
    },

    /* Empty states */
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 80,
      gap: 8,
    },
    emptyText: {
      fontSize: 13,
      color: theme.text.level3,
      fontWeight: "600",
    },
  });
