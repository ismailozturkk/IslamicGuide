import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import quranArabicData from "@/json/quran/core/Quran.json";
import quranInfoData from "@/json/quran/core/QuranInfo.json";
import quranTranslationData from "@/json/quran/translations/Diyanet_isleri.json";
import dailyHadithsData from "@/app/screens/Hadiths/json/dailyHadiths.json";
import { StoryDraftService } from "@/services/StoryDraftService";
// Custom slider — replaces @react-native-community/slider
import { BlurView } from "expo-blur";
import { Image as ExpoImage } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import debounce from "lodash/debounce";
import throttle from "lodash/throttle";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Image as RNImage,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { captureRef } from "react-native-view-shot";
import {
  BACKGROUND_COLORS,
  DEFAULT_BACKGROUND_RADIUS,
  FONT_PRESETS,
  IMAGE_CACHE_POLICY,
  MAX_BACKGROUND_PADDING,
  MAX_BACKGROUND_RADIUS,
  MAX_TEXT_RADIUS,
  RATIOS,
  SHARE_IMAGES,
  TEXT_COLORS,
} from "@/components/shareStory/constants";
import {
  clamp,
  createAyahStyle,
  createBlockId,
  createQuoteStyle,
  getFontStyle,
  hexWithAlpha,
} from "@/components/shareStory/helpers";
import { BackgroundImagePicker } from "@/components/shareStory/BackgroundImagePicker";
import { ColorPickerControl } from "@/components/shareStory/ColorPickerControl";
import { AyahPickerModal } from "@/components/shareStory/AyahPickerModal";
import {
  HadithPickerModal,
  type HadithPickerItem,
} from "@/components/shareStory/HadithPickerModal";
import { SaveDraftModal } from "@/components/shareStory/SaveDraftModal";
import {
  SettingsTabs,
  type ShareStorySettingsTab,
} from "@/components/shareStory/SettingsTabs";
import { ShareActionBar } from "@/components/shareStory/ShareActionBar";
import { ShareStoryHeader } from "@/components/shareStory/ShareStoryHeader";
import type {
  AyahMode,
  BorderSyncMode,
  SelectedAyah,
  SelectedHadith,
  StoryBlock,
  TextAlign,
  TextBlockStyle,
} from "@/components/shareStory/types";

const { height: SCREEN_H } = Dimensions.get("window");

// ─── Custom Slider ──────────────────────────────────────────────────────────
const SLIDER_TRACK_H = 6;
const SLIDER_THUMB_D = 22;

function CustomSlider({
  value,
  minimumValue,
  maximumValue,
  step = 1,
  onValueChange,
  onSlidingComplete,
  disabled = false,
  style,
  accentColor,
  trackColor,
}: {
  value: number;
  minimumValue: number;
  maximumValue: number;
  step?: number;
  onValueChange?: (v: number) => void;
  onSlidingComplete?: (v: number) => void;
  disabled?: boolean;
  style?: import("react-native").ViewStyle;
  accentColor: string;
  trackColor: string;
}) {
  const widthRef = useRef(0);
  const dragStartXRef = useRef(0); // locationX at grant — for delta calculation
  const [isDragging, setIsDragging] = useState(false);

  // Keep all mutable state in refs so the panResponder never needs to recreate.
  // Recreating mid-gesture (because an inline callback changed reference) drops the gesture.
  const stableRef = useRef({
    minimumValue,
    maximumValue,
    step,
    disabled,
    onValueChange,
    onSlidingComplete,
  });
  useEffect(() => {
    stableRef.current = { minimumValue, maximumValue, step, disabled, onValueChange, onSlidingComplete };
  });

  const snap = useCallback((x: number): number => {
    const { minimumValue: min, maximumValue: max, step: s } = stableRef.current;
    const pct = Math.max(0, Math.min(1, x / Math.max(1, widthRef.current)));
    const raw = pct * (max - min) + min;
    const snapped = s > 0 ? Math.round((raw - min) / s) * s + min : raw;
    return Math.max(min, Math.min(max, snapped));
  }, []); // stable — reads only refs

  // Created ONCE — accesses live data via stableRef and snap.
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !stableRef.current.disabled,
      onMoveShouldSetPanResponder: () => !stableRef.current.disabled,
      onPanResponderGrant: (e) => {
        setIsDragging(true);
        dragStartXRef.current = e.nativeEvent.locationX;
        stableRef.current.onValueChange?.(snap(e.nativeEvent.locationX));
      },
      // gestureState.dx = cumulative delta from grant (page coords).
      // dragStartXRef = locationX at grant (view-local).
      // Since the track is static, page delta ≈ local delta → stable position.
      onPanResponderMove: (_, g) => {
        stableRef.current.onValueChange?.(snap(dragStartXRef.current + g.dx));
      },
      onPanResponderRelease: (_, g) => {
        setIsDragging(false);
        const v = snap(dragStartXRef.current + g.dx);
        stableRef.current.onValueChange?.(v);
        stableRef.current.onSlidingComplete?.(v);
      },
      onPanResponderTerminate: () => setIsDragging(false),
    }),
  ).current;

  const pct = Math.max(
    0,
    Math.min(1, (value - minimumValue) / Math.max(1, maximumValue - minimumValue)),
  );

  return (
    <View
      style={[{ flex: 1, height: 36, justifyContent: "center", opacity: disabled ? 0.38 : 1 }, style]}
      onLayout={(e) => { widthRef.current = e.nativeEvent.layout.width; }}
      {...panResponder.panHandlers}
    >
      {/* Track background + fill */}
      <View
        style={{
          height: SLIDER_TRACK_H,
          borderRadius: SLIDER_TRACK_H / 2,
          backgroundColor: trackColor,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${pct * 100}%`,
            borderRadius: SLIDER_TRACK_H / 2,
            backgroundColor: accentColor,
          }}
        />
      </View>

      {/* Thumb */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: `${pct * 100}%` as any,
          marginLeft: -(SLIDER_THUMB_D / 2),
          width: SLIDER_THUMB_D,
          height: SLIDER_THUMB_D,
          borderRadius: SLIDER_THUMB_D / 2,
          backgroundColor: "#FFFFFF",
          borderWidth: 2.5,
          borderColor: accentColor,
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: isDragging ? 0.65 : 0.3,
          shadowRadius: isDragging ? 14 : 5,
          elevation: isDragging ? 10 : 3,
          transform: [{ scale: isDragging ? 1.22 : 1 }],
        }}
      />
    </View>
  );
}

// ────────────────────────────────────────────────────────────────────────────

export default function ShareStoryScreen() {
  const theme = useTheme();
  const previewRef = useRef<View>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const blockPositionsRef = useRef<Record<string, Animated.ValueXY>>({});
  const panRespondersRef = useRef<
    Record<string, import("react-native").PanResponderInstance>
  >({});
  const gridOpacity = useRef(new Animated.Value(0)).current;
  const pendingAyahBlockIdRef = useRef<string | null>(null);
  const pendingHadithBlockIdRef = useRef<string | null>(null);
  const draftAyahBlockIdsRef = useRef<Set<string>>(new Set());
  const draftHadithBlockIdsRef = useRef<Set<string>>(new Set());

  const [activeSettingsTab, setActiveSettingsTab] = useState<
    ShareStorySettingsTab
  >("background");
  const [selectedImageId, setSelectedImageId] = useState("000");
  const [galleryImageUri, setGalleryImageUri] = useState<string | null>(null);
  const [ratioId, setRatioId] = useState("story");
  // Panel açıkken tuvalin küçüleceği oran (transform: scale ile)
  const compactPreviewScale = ratioId === "square" ? 0.62 : 0.5;
  const [ayahEditTarget, setAyahEditTarget] = useState<
    "all" | "arabic" | "meal" | "ref"
  >("all");
  const [hadithEditTarget, setHadithEditTarget] = useState<
    "all" | "text" | "source"
  >("all");
  const [blocks, setBlocks] = useState<StoryBlock[]>([
    {
      id: "quote-initial",
      type: "quote",
      text: "Kalbin Allah ile olduğunda, yol da aydınlanır.",
      ayahs: [],
      ayahMode: "both",
      style: createQuoteStyle(),
    },
  ]);
  const [activeBlockId, setActiveBlockId] = useState("quote-initial");
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [resizingBlockId, setResizingBlockId] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1, height: 1 });
  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  // Panel kapanış animasyonu biterken içeriğin mount'ta kalması için
  const [panelMounted, setPanelMounted] = useState(false);
  // 0 = kapalı, 1 = açık — tuval küçülme + panel kayma animasyonunu sürer
  const panelAnim = useRef(new Animated.Value(0)).current;
  const [sharing, setSharing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [backgroundBlur, setBackgroundBlur] = useState(0);
  const [backgroundBlurInput, setBackgroundBlurInput] = useState(0);
  const [scrimOpacity, setScrimOpacity] = useState(0.22);
  const [scrimOpacityInput, setScrimOpacityInput] = useState(0.22);
  const [imagePadding, setImagePadding] = useState(8);
  const [imagePaddingInput, setImagePaddingInput] = useState(8);
  const [backgroundBorderRadius, setBackgroundBorderRadius] = useState(
    DEFAULT_BACKGROUND_RADIUS,
  );
  const [backgroundBorderRadiusInput, setBackgroundBorderRadiusInput] =
    useState(DEFAULT_BACKGROUND_RADIUS);
  const [backgroundImageFailed, setBackgroundImageFailed] = useState(false);
  const [borderSyncMode, setBorderSyncMode] =
    useState<BorderSyncMode>("off");
  const [textColorInput, setTextColorInput] = useState("#FFFFFF");
  const [blockBackgroundColorInput, setBlockBackgroundColorInput] =
    useState("#000000");
  const [watermarkPosition, setWatermarkPosition] = useState<
    "bottom-right" | "bottom-left" | "top-right" | "top-left"
  >("bottom-right");
  const params = useLocalSearchParams<{ draftId?: string }>();
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);

  useEffect(() => {
    const loadDraft = async () => {
      if (params.draftId) {
        const draft = await StoryDraftService.getDraftById(params.draftId);
        if (draft) {
          setBlocks(draft.blocks);
          setRatioId(
            RATIOS.some((ratio) => ratio.id === draft.ratioId)
              ? draft.ratioId
              : "story",
          );
          setSelectedImageId(draft.selectedImageId);
          setGalleryImageUri(draft.galleryImageUri);
          setBackgroundBlur(draft.backgroundBlur);
          setBackgroundBlurInput(draft.backgroundBlur);
          setScrimOpacity(draft.scrimOpacity);
          setScrimOpacityInput(draft.scrimOpacity);
          const nextImagePadding = clamp(
            draft.imagePadding,
            0,
            MAX_BACKGROUND_PADDING,
          );
          setImagePadding(nextImagePadding);
          setImagePaddingInput(nextImagePadding);
          const nextBackgroundRadius = clamp(
            draft.backgroundBorderRadius ?? DEFAULT_BACKGROUND_RADIUS,
            0,
            MAX_BACKGROUND_RADIUS,
          );
          setBackgroundBorderRadius(nextBackgroundRadius);
          setBackgroundBorderRadiusInput(nextBackgroundRadius);
          setBorderSyncMode(draft.borderSyncMode ?? "off");
          setWatermarkPosition(draft.watermarkPosition);
          setCurrentDraftId(draft.id);
          setDraftName(draft.name);
          setActiveBlockId(draft.blocks[0]?.id || "quote-initial");
        } else {
          setCurrentDraftId(null);
          Toast.show({
            type: "warning",
            text1: "Taslak bulunamadı",
            text2: "Bu taslak silinmiş olabilir.",
          });
        }
      }
    };
    loadDraft();
  }, [params.draftId]);

  const prepareForCapture = useCallback((): (() => void) => {
    const prevFocused = focusedBlockId;
    const prevEditing = editingBlockId;
    const prevResizing = resizingBlockId;

    setFocusedBlockId(null);
    setEditingBlockId(null);
    setResizingBlockId(null);
    setExporting(true);

    // Force grid overlay hidden (it uses Animated.Value, not state)
    gridOpacity.stopAnimation();
    gridOpacity.setValue(0);

    return () => {
      setFocusedBlockId(prevFocused);
      setEditingBlockId(prevEditing);
      setResizingBlockId(prevResizing);
      setExporting(false);
    };
  }, [focusedBlockId, editingBlockId, resizingBlockId, gridOpacity]);

  const waitForRender = useCallback(async () => {
    for (let i = 0; i < 4; i++) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
  }, []);

  const captureWithRetry = useCallback(
    async (
      ref: React.RefObject<View | null>,
      options: {
        format: "png" | "jpg";
        quality: number;
        result?: "tmpfile" | "data-uri";
      },
      maxRetries = 2,
    ): Promise<string> => {
      let lastError: unknown;
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const uri = await Promise.race([
            captureRef(ref, options),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("Capture timeout")), 8000),
            ),
          ]);
          return uri;
        } catch (error) {
          lastError = error;
          if (attempt < maxRetries) {
            await new Promise<void>((resolve) => setTimeout(resolve, 300));
            await waitForRender();
          }
        }
      }
      throw lastError;
    },
    [waitForRender],
  );

  const handleSaveDraft = async () => {
    if (!draftName.trim()) {
      Toast.show({
        type: "warning",
        text1: "Taslak adı gerekli",
        text2: "Lütfen taslak için bir isim girin.",
      });
      return;
    }

    if (savingDraft) return;
    setSavingDraft(true);

    let restoreState: (() => void) | null = null;
    try {
      let thumbnailUri: string | undefined;
      if (previewRef.current) {
        restoreState = prepareForCapture();
        await waitForRender();
        try {
          thumbnailUri = await captureWithRetry(previewRef, {
            format: "jpg",
            quality: 0.3,
            result: "data-uri",
          });
        } catch (captureError) {
          console.warn(
            "Thumbnail yakalanamadı, kayıt devam ediyor:",
            captureError,
          );
        }
        restoreState();
        restoreState = null;
      }

      const draftData = {
        name: draftName.trim(),
        blocks,
        ratioId,
        selectedImageId,
        galleryImageUri,
        backgroundBlur,
        scrimOpacity,
        imagePadding,
        backgroundBorderRadius,
        borderSyncMode,
        watermarkPosition,
        thumbnailUri,
      };

      if (currentDraftId) {
        const updated = await StoryDraftService.updateDraft(
          currentDraftId,
          draftData,
        );
        if (updated) {
          Toast.show({
            type: "success",
            text1: "Taslak güncellendi",
            text2: draftName.trim(),
          });
        } else {
          const newDraft = await StoryDraftService.saveDraft(draftData);
          setCurrentDraftId(newDraft.id);
          Toast.show({
            type: "success",
            text1: "Taslak kaydedildi",
            text2: "Silinen taslak yerine yeni kayıt oluşturuldu.",
          });
        }
      } else {
        const newDraft = await StoryDraftService.saveDraft(draftData);
        setCurrentDraftId(newDraft.id);
        Toast.show({
          type: "success",
          text1: "Taslak kaydedildi",
          text2: draftName.trim(),
        });
      }
      setSaveModalVisible(false);
    } catch {
      restoreState?.();
      Toast.show({
        type: "error",
        text1: "Taslak kaydedilemedi",
        text2: "Taslak kaydedilirken bir sorun oluştu.",
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const [ayahModalVisible, setAyahModalVisible] = useState(false);
  const [ayahPickerStep, setAyahPickerStep] = useState<"sura" | "ayah">("sura");
  const [hadithModalVisible, setHadithModalVisible] = useState(false);
  const [suraSearchInput, setSuraSearchInput] = useState("");
  const [ayahSearchInput, setAyahSearchInput] = useState("");
  const [hadithSearchInput, setHadithSearchInput] = useState("");
  const [suraSearch, setSuraSearch] = useState("");
  const [ayahSearch, setAyahSearch] = useState("");
  const [hadithSearch, setHadithSearch] = useState("");
  const [activeSuraIndex, setActiveSuraIndex] = useState(1);
  const [selectedAyahIndexes, setSelectedAyahIndexes] = useState<number[]>([]);

  const debouncedSetSuraSearch = useMemo(
    () => debounce((text: string) => setSuraSearch(text), 350),
    [],
  );

  const debouncedSetAyahSearch = useMemo(
    () => debounce((text: string) => setAyahSearch(text), 350),
    [],
  );
  const debouncedSetHadithSearch = useMemo(
    () => debounce((text: string) => setHadithSearch(text), 250),
    [],
  );

  useEffect(() => {
    return () => {
      debouncedSetSuraSearch.cancel();
      debouncedSetAyahSearch.cancel();
      debouncedSetHadithSearch.cancel();
    };
  }, [debouncedSetSuraSearch, debouncedSetAyahSearch, debouncedSetHadithSearch]);

  const bringToFront = useCallback((blockId: string) => {
    setActiveBlockId(blockId);
    setFocusedBlockId(blockId);
    setBlocks((prev) => {
      const target = prev.find((b) => b.id === blockId);
      if (!target) return prev;
      return [...prev.filter((b) => b.id !== blockId), target];
    });
  }, []);
  const [blockSizes, setBlockSizes] = useState<
    Record<string, { width: number; height: number }>
  >({});

  const dragStateRef = useRef({
    canvasSize,
    blockSizes,
    blocks,
    imagePadding,
    editingBlockId,
    resizingBlockId,
    canvasScale: 1,
  });
  useEffect(() => {
    dragStateRef.current = {
      canvasSize,
      blockSizes,
      blocks,
      imagePadding,
      editingBlockId,
      resizingBlockId,
      canvasScale: settingsPanelOpen ? compactPreviewScale : 1,
    };
  });

  const selectedImage = useMemo(
    () => SHARE_IMAGES.find((img) => img.id === selectedImageId),
    [selectedImageId],
  );
  const selectedBackgroundSource = useMemo(
    () =>
      selectedImageId === "gallery" && galleryImageUri
        ? { uri: galleryImageUri }
        : (selectedImage?.source ?? SHARE_IMAGES[0].source),
    [galleryImageUri, selectedImage?.source, selectedImageId],
  );
  const renderedBackgroundSource = backgroundImageFailed
    ? SHARE_IMAGES[0].source
    : selectedBackgroundSource;

  useEffect(() => {
    setBackgroundImageFailed(false);
  }, [galleryImageUri, selectedImageId]);

  useEffect(() => {
    const selectedIndex = SHARE_IMAGES.findIndex(
      (image) => image.id === selectedImageId,
    );
    const preloadTargets = [
      selectedImage?.source ?? SHARE_IMAGES[0].source,
      ...SHARE_IMAGES.slice(
        Math.max(0, selectedIndex - 2),
        Math.min(SHARE_IMAGES.length, selectedIndex + 5),
      ).map((image) => image.source),
    ];
    const preloadUris = Array.from(
      new Set(
        preloadTargets
          .map((source) => RNImage.resolveAssetSource(source)?.uri)
          .filter((uri): uri is string => Boolean(uri)),
      ),
    );

    if (galleryImageUri) preloadUris.unshift(galleryImageUri);
    if (preloadUris.length) {
      ExpoImage.prefetch(preloadUris, { cachePolicy: IMAGE_CACHE_POLICY }).catch(
        () => undefined,
      );
    }
  }, [galleryImageUri, selectedImage?.source, selectedImageId]);
  const selectedRatio =
    RATIOS.find((ratio) => ratio.id === ratioId) ?? RATIOS[0];
  const activeBlock =
    blocks.find((block) => block.id === activeBlockId) ?? blocks[0]!;
  const currentStyle = activeBlock.style;

  useEffect(() => {
    const safeImagePadding = clamp(imagePadding, 0, MAX_BACKGROUND_PADDING);
    if (borderSyncMode === "background") {
      const nextRadius = clamp(
        Math.round(backgroundBorderRadius - safeImagePadding),
        0,
        MAX_TEXT_RADIUS,
      );
      setBlocks((prev) => {
        let changed = false;
        const nextBlocks = prev.map((block) => {
          if (block.style.borderRadius === nextRadius) return block;
          changed = true;
          return {
            ...block,
            style: { ...block.style, borderRadius: nextRadius },
          };
        });
        return changed ? nextBlocks : prev;
      });
      return;
    }

    if (borderSyncMode === "text" && activeBlock) {
      const nextRadius = clamp(
        Math.round((activeBlock.style.borderRadius ?? 0) + safeImagePadding),
        0,
        MAX_BACKGROUND_RADIUS,
      );
      setBackgroundBorderRadius((prev) => {
        if (prev === nextRadius) return prev;
        setBackgroundBorderRadiusInput(nextRadius);
        return nextRadius;
      });
    }
  }, [
    activeBlock,
    backgroundBorderRadius,
    borderSyncMode,
    imagePadding,
  ]);

  const suraList = (quranInfoData as any).sura as any[];
  const translationSuras = (quranTranslationData as any).quran.sura as any[];
  const arabicSuras = (quranArabicData as any).sura as any[];

  const getTranslationSura = useCallback(
    (suraIndex: number) =>
      translationSuras.find((sura: any) => Number(sura._index) === suraIndex) ??
      translationSuras[suraIndex - 1],
    [translationSuras],
  );

  const getArabicSura = useCallback(
    (suraIndex: number) =>
      arabicSuras.find((sura: any) => Number(sura.index) === suraIndex) ??
      arabicSuras[suraIndex - 1],
    [arabicSuras],
  );

  const filteredSuras = useMemo(() => {
    const query = suraSearch.trim().toLowerCase();
    if (!query) return suraList;
    return suraList.filter((sura) => {
      const haystack =
        `${sura.index} ${sura.turkishName} ${sura.arabicName} ${sura.meaning}`.toLowerCase();
      if (haystack.includes(query)) return true;

      if (query.length < 3) return false;

      const translation = getTranslationSura(Number(sura.index));
      const arabic = getArabicSura(Number(sura.index));
      return (translation?.aya ?? []).some((ayah: any) => {
        const ayahIndex = Number(ayah._index);
        const arabicText =
          arabic?.aya?.find((item: any) => Number(item.index) === ayahIndex)
            ?.text ?? "";
        return `${ayah._index} ${ayah._text} ${arabicText}`
          .toLowerCase()
          .includes(query);
      });
    });
  }, [getArabicSura, getTranslationSura, suraList, suraSearch]);

  const activeSura = suraList.find((sura) => sura.index === activeSuraIndex);
  const activeSuraTranslation = getTranslationSura(activeSuraIndex);
  const activeSuraArabic = getArabicSura(activeSuraIndex);

  const filteredAyahs = useMemo(() => {
    const query = ayahSearch.trim().toLowerCase();
    const ayahs = activeSuraTranslation?.aya ?? [];
    if (!query) return ayahs;

    return ayahs.filter((ayah: any) => {
      const ayahIndex = Number(ayah._index);
      const arabicText =
        activeSuraArabic?.aya?.find(
          (item: any) => Number(item.index) === ayahIndex,
        )?.text ?? "";
      return `${ayah._index} ${ayah._text} ${arabicText}`
        .toLowerCase()
        .includes(query);
    });
  }, [activeSuraArabic, activeSuraTranslation, ayahSearch]);

  const hadithList = dailyHadithsData as HadithPickerItem[];

  const filteredHadiths = useMemo(() => {
    const query = hadithSearch.trim().toLowerCase();
    if (!query) return hadithList;

    return hadithList.filter((hadith) =>
      [
        hadith.id,
        hadith.category,
        hadith.rumor,
        hadith.source,
        hadith.hadith_text,
        hadith.explanation,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [hadithList, hadithSearch]);

  const getSuraAyahMatchCount = useCallback(
    (suraIndex: number) => {
      const query = suraSearch.trim().toLowerCase();
      if (!query) return 0;
      const translation = getTranslationSura(suraIndex);
      const arabic = getArabicSura(suraIndex);
      return (translation?.aya ?? []).filter((ayah: any) => {
        const ayahIndex = Number(ayah._index);
        const arabicText =
          arabic?.aya?.find((item: any) => Number(item.index) === ayahIndex)
            ?.text ?? "";
        return `${ayah._index} ${ayah._text} ${arabicText}`
          .toLowerCase()
          .includes(query);
      }).length;
    },
    [getArabicSura, getTranslationSura, suraSearch],
  );

  const getBlockPosition = useCallback((id: string) => {
    if (!blockPositionsRef.current[id]) {
      blockPositionsRef.current[id] = new Animated.ValueXY();
    }
    return blockPositionsRef.current[id];
  }, []);

  const updateActiveBlock = (patch: Partial<StoryBlock>) => {
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === activeBlockId ? { ...block, ...patch } : block,
      ),
    );
  };

  const updateActiveStyle = (patch: Partial<TextBlockStyle>) => {
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === activeBlockId
          ? { ...block, style: { ...block.style, ...patch } }
          : block,
      ),
    );
  };

  const getActiveStyleValues = () => {
    const style = activeBlock.style;
    if (activeBlock.type === "hadith") {
      if (hadithEditTarget === "text") {
        return {
          size: style.mealSize ?? style.size,
          color: style.mealColor ?? style.color,
          bold: style.mealBold ?? style.bold,
          italic: style.mealItalic ?? style.italic,
          underline: style.mealUnderline ?? style.underline,
        };
      }
      if (hadithEditTarget === "source") {
        return {
          size: style.refSize ?? Math.max(10, style.size - 4),
          color: style.refColor ?? style.color,
          bold: style.refBold ?? style.bold,
          italic: style.refItalic ?? style.italic,
          underline: style.refUnderline ?? style.underline,
        };
      }
    }
    if (activeBlock.type !== "ayah" || ayahEditTarget === "all") {
      return {
        size: style.size,
        color: style.color,
        bold: style.bold,
        italic: style.italic,
        underline: style.underline,
      };
    }
    if (ayahEditTarget === "arabic") {
      return {
        size: style.arabicSize ?? style.size + 4,
        color: style.arabicColor ?? style.color,
        bold: style.arabicBold ?? style.bold,
        italic: style.arabicItalic ?? style.italic,
        underline: style.arabicUnderline ?? style.underline,
      };
    }
    if (ayahEditTarget === "meal") {
      return {
        size: style.mealSize ?? style.size,
        color: style.mealColor ?? style.color,
        bold: style.mealBold ?? style.bold,
        italic: style.mealItalic ?? style.italic,
        underline: style.mealUnderline ?? style.underline,
      };
    }
    if (ayahEditTarget === "ref") {
      return {
        size: style.refSize ?? Math.max(10, style.size - 4),
        color: style.refColor ?? style.color,
        bold: style.refBold ?? style.bold,
        italic: style.refItalic ?? style.italic,
        underline: style.refUnderline ?? style.underline,
      };
    }
    return {
      size: style.size,
      color: style.color,
      bold: style.bold,
      italic: style.italic,
      underline: style.underline,
    };
  };

  useEffect(() => {
    const nextTextColor =
      activeBlock.type === "hadith" && hadithEditTarget === "text"
        ? (currentStyle.mealColor ?? currentStyle.color)
        : activeBlock.type === "hadith" && hadithEditTarget === "source"
          ? (currentStyle.refColor ?? currentStyle.color)
          : activeBlock.type !== "ayah" || ayahEditTarget === "all"
        ? currentStyle.color
        : ayahEditTarget === "arabic"
          ? (currentStyle.arabicColor ?? currentStyle.color)
          : ayahEditTarget === "meal"
            ? (currentStyle.mealColor ?? currentStyle.color)
            : (currentStyle.refColor ?? currentStyle.color);
    setTextColorInput(nextTextColor);
    setBlockBackgroundColorInput(currentStyle.background);
  }, [
    activeBlock.type,
    activeBlockId,
    ayahEditTarget,
    currentStyle,
    hadithEditTarget,
  ]);

  const updateTargetedStyle = (
    updates: Partial<{
      size: number;
      color: string;
      bold: boolean;
      italic: boolean;
      underline: boolean;
    }>,
  ) => {
    if (activeBlock.type === "hadith" && hadithEditTarget !== "all") {
      const patch: Partial<TextBlockStyle> = {};
      if (hadithEditTarget === "text") {
        if (updates.size !== undefined) patch.mealSize = updates.size;
        if (updates.color !== undefined) patch.mealColor = updates.color;
        if (updates.bold !== undefined) patch.mealBold = updates.bold;
        if (updates.italic !== undefined) patch.mealItalic = updates.italic;
        if (updates.underline !== undefined)
          patch.mealUnderline = updates.underline;
      } else if (hadithEditTarget === "source") {
        if (updates.size !== undefined) patch.refSize = updates.size;
        if (updates.color !== undefined) patch.refColor = updates.color;
        if (updates.bold !== undefined) patch.refBold = updates.bold;
        if (updates.italic !== undefined) patch.refItalic = updates.italic;
        if (updates.underline !== undefined)
          patch.refUnderline = updates.underline;
      }
      updateActiveStyle(patch);
      return;
    }

    if (activeBlock.type !== "ayah" || ayahEditTarget === "all") {
      const syncPatch: Partial<TextBlockStyle> = { ...updates };
      if (updates.size !== undefined) {
        syncPatch.arabicSize = updates.size + 4;
        syncPatch.mealSize = updates.size;
        syncPatch.refSize = Math.max(10, updates.size - 4);
      }
      if (updates.color !== undefined) {
        syncPatch.arabicColor = updates.color;
        syncPatch.mealColor = updates.color;
        syncPatch.refColor = updates.color;
      }
      if (updates.bold !== undefined) {
        syncPatch.arabicBold = updates.bold;
        syncPatch.mealBold = updates.bold;
        syncPatch.refBold = updates.bold;
      }
      if (updates.italic !== undefined) {
        syncPatch.arabicItalic = updates.italic;
        syncPatch.mealItalic = updates.italic;
        syncPatch.refItalic = updates.italic;
      }
      if (updates.underline !== undefined) {
        syncPatch.arabicUnderline = updates.underline;
        syncPatch.mealUnderline = updates.underline;
        syncPatch.refUnderline = updates.underline;
      }
      updateActiveStyle(syncPatch);
      return;
    }

    const patch: Partial<TextBlockStyle> = {};
    if (ayahEditTarget === "arabic") {
      if (updates.size !== undefined) patch.arabicSize = updates.size;
      if (updates.color !== undefined) patch.arabicColor = updates.color;
      if (updates.bold !== undefined) patch.arabicBold = updates.bold;
      if (updates.italic !== undefined) patch.arabicItalic = updates.italic;
      if (updates.underline !== undefined)
        patch.arabicUnderline = updates.underline;
    } else if (ayahEditTarget === "meal") {
      if (updates.size !== undefined) patch.mealSize = updates.size;
      if (updates.color !== undefined) patch.mealColor = updates.color;
      if (updates.bold !== undefined) patch.mealBold = updates.bold;
      if (updates.italic !== undefined) patch.mealItalic = updates.italic;
      if (updates.underline !== undefined)
        patch.mealUnderline = updates.underline;
    } else if (ayahEditTarget === "ref") {
      if (updates.size !== undefined) patch.refSize = updates.size;
      if (updates.color !== undefined) patch.refColor = updates.color;
      if (updates.bold !== undefined) patch.refBold = updates.bold;
      if (updates.italic !== undefined) patch.refItalic = updates.italic;
      if (updates.underline !== undefined)
        patch.refUnderline = updates.underline;
    }
    updateActiveStyle(patch);
  };

  const getBlockLimits = useCallback((blockId: string) => {
    const { blocks, blockSizes, canvasSize, imagePadding } =
      dragStateRef.current;
    const block = blocks.find((item) => item.id === blockId);
    const measured = blockSizes[blockId] ?? { width: 0, height: 0 };
    const fallbackWidth = canvasSize.width * (block?.style.boxWidth ?? 0.5);
    const fallbackHeight =
      canvasSize.height * (block?.style.boxMinHeight ?? 0.12);
    const width = measured.width || fallbackWidth;
    const height = measured.height || fallbackHeight;

    return {
      minX: imagePadding,
      minY: imagePadding,
      maxX: Math.max(imagePadding, canvasSize.width - width - imagePadding),
      maxY: Math.max(imagePadding, canvasSize.height - height - imagePadding),
    };
  }, []);

  const syncBlockPosition = useCallback(
    (blockId: string, style: TextBlockStyle) => {
      const limits = getBlockLimits(blockId);
      const x = clamp(canvasSize.width * style.x, limits.minX, limits.maxX);
      const y = clamp(canvasSize.height * style.y, limits.minY, limits.maxY);
      getBlockPosition(blockId).setValue({ x, y });
    },
    [canvasSize.height, canvasSize.width, getBlockLimits, getBlockPosition],
  );

  useEffect(() => {
    blocks.forEach((block) => {
      syncBlockPosition(block.id, block.style);
    });
  }, [blocks, canvasSize, blockSizes, syncBlockPosition]);

  const updateBlockSize = useCallback(
    (blockId: string, width: number, height: number) => {
      setBlockSizes((prev) => {
        const current = prev[blockId] ?? { width: 0, height: 0 };
        if (
          Math.abs(current.width - width) < 1 &&
          Math.abs(current.height - height) < 1
        ) {
          return prev;
        }
        return {
          ...prev,
          [blockId]: { width, height },
        };
      });
    },
    [],
  );

  const resizeRespondersRef = useRef<
    Record<string, import("react-native").PanResponderInstance>
  >({});
  const resizeStartRef = useRef({
    boxWidth: 0,
    boxMinHeight: 0,
    maxBoxWidth: 1,
    maxBoxMinHeight: 1,
  });

  const throttledResizeUpdate = useRef(
    throttle(
      (blockId: string, nextBoxWidth: number, nextBoxMinHeight: number) => {
        setBlocks((prev) =>
          prev.map((b) =>
            b.id === blockId
              ? {
                  ...b,
                  style: {
                    ...b.style,
                    boxWidth: nextBoxWidth,
                    boxMinHeight: nextBoxMinHeight,
                  },
                }
              : b,
          ),
        );
      },
      45,
    ),
  ).current;

  useEffect(() => {
    return () => {
      throttledResizeUpdate.cancel();
    };
  }, [throttledResizeUpdate]);

  const makeResizeResponder = useCallback(
    (blockId: string) => {
      if (!resizeRespondersRef.current[blockId]) {
        resizeRespondersRef.current[blockId] = PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderGrant: () => {
            const { blockSizes, canvasSize, imagePadding } =
              dragStateRef.current;
            const block = dragStateRef.current.blocks.find(
              (b) => b.id === blockId,
            );
            if (block) {
              const blockX = clamp(
                block.style.x * canvasSize.width,
                imagePadding,
                canvasSize.width - imagePadding,
              );
              const blockY = clamp(
                block.style.y * canvasSize.height,
                imagePadding,
                canvasSize.height - imagePadding,
              );
              const availableWidth = Math.max(
                1,
                canvasSize.width - blockX - imagePadding,
              );
              const availableHeight = Math.max(
                1,
                canvasSize.height - blockY - imagePadding,
              );
              const measuredHeight =
                blockSizes[blockId]?.height ??
                canvasSize.height * Math.max(block.style.boxMinHeight, 0.12);
              const fixedHeightPart = Math.max(
                0,
                measuredHeight -
                  2 * canvasSize.height * block.style.boxMinHeight,
              );
              const maxBoxWidth = clamp(
                availableWidth / canvasSize.width,
                0.05,
                1,
              );
              const maxBoxMinHeight = clamp(
                (availableHeight - fixedHeightPart) /
                  (2 * canvasSize.height),
                0,
                1,
              );

              resizeStartRef.current = {
                boxWidth: block.style.boxWidth,
                boxMinHeight: block.style.boxMinHeight,
                maxBoxWidth,
                maxBoxMinHeight,
              };
            }
          },
          onPanResponderMove: (_, gestureState) => {
            const { canvasSize, canvasScale } = dragStateRef.current;
            const deltaWidth = gestureState.dx / canvasScale / canvasSize.width;
            const deltaHeight =
              gestureState.dy / canvasScale / canvasSize.height;

            const nextBoxWidth = clamp(
              resizeStartRef.current.boxWidth + deltaWidth,
              Math.min(0.2, resizeStartRef.current.maxBoxWidth),
              resizeStartRef.current.maxBoxWidth,
            );
            const nextBoxMinHeight = clamp(
              resizeStartRef.current.boxMinHeight + deltaHeight,
              0,
              resizeStartRef.current.maxBoxMinHeight,
            );

            throttledResizeUpdate(blockId, nextBoxWidth, nextBoxMinHeight);
          },
        });
      }
      return resizeRespondersRef.current[blockId];
    },
    [throttledResizeUpdate],
  );

  const makeDragResponder = useCallback(
    (blockId: string) => {
      if (!panRespondersRef.current[blockId]) {
        panRespondersRef.current[blockId] = PanResponder.create({
          onStartShouldSetPanResponder: () =>
            dragStateRef.current.editingBlockId !== blockId &&
            dragStateRef.current.resizingBlockId !== blockId,
          onMoveShouldSetPanResponder: () =>
            dragStateRef.current.editingBlockId !== blockId &&
            dragStateRef.current.resizingBlockId !== blockId,
          onPanResponderGrant: () => {
            bringToFront(blockId);
            getBlockPosition(blockId).stopAnimation((value) => {
              dragStartRef.current = value;
            });
            Animated.timing(gridOpacity, {
              toValue: 1,
              duration: 150,
              useNativeDriver: true,
            }).start();
          },
          onPanResponderMove: (_, gestureState) => {
            const limits = getBlockLimits(blockId);
            const { canvasScale } = dragStateRef.current;
            let nextX = clamp(
              dragStartRef.current.x + gestureState.dx / canvasScale,
              limits.minX,
              limits.maxX,
            );
            let nextY = clamp(
              dragStartRef.current.y + gestureState.dy / canvasScale,
              limits.minY,
              limits.maxY,
            );

            getBlockPosition(blockId).setValue({ x: nextX, y: nextY });
          },
          onPanResponderRelease: (_, gestureState) => {
            const limits = getBlockLimits(blockId);
            const { canvasSize, canvasScale } = dragStateRef.current;
            let nextX = clamp(
              dragStartRef.current.x + gestureState.dx / canvasScale,
              limits.minX,
              limits.maxX,
            );
            let nextY = clamp(
              dragStartRef.current.y + gestureState.dy / canvasScale,
              limits.minY,
              limits.maxY,
            );

            const patch = {
              x: nextX / canvasSize.width,
              y: nextY / canvasSize.height,
            };
            getBlockPosition(blockId).setValue({ x: nextX, y: nextY });
            setBlocks((prev) =>
              prev.map((block) =>
                block.id === blockId
                  ? { ...block, style: { ...block.style, ...patch } }
                  : block,
              ),
            );
            Animated.timing(gridOpacity, {
              toValue: 0,
              duration: 150,
              useNativeDriver: true,
            }).start();
          },
          onPanResponderTerminate: () => {
            Animated.timing(gridOpacity, {
              toValue: 0,
              duration: 150,
              useNativeDriver: true,
            }).start();
          },
          onPanResponderReject: () => {
            Animated.timing(gridOpacity, {
              toValue: 0,
              duration: 150,
              useNativeDriver: true,
            }).start();
          },
        });
      }
      return panRespondersRef.current[blockId];
    },
    [bringToFront, getBlockLimits, getBlockPosition, gridOpacity],
  );

  const addQuoteBlock = () => {
    const quoteCount = blocks.filter((block) => block.type === "quote").length;
    const id = createBlockId("quote");
    const nextBlock: StoryBlock = {
      id,
      type: "quote",
      text: "Yeni özlü söz...",
      ayahs: [],
      ayahMode: "both",
      style: createQuoteStyle(quoteCount * 0.05),
    };
    setBlocks((prev) => [...prev, nextBlock]);
    bringToFront(id);
  };

  const addAyahBlock = () => {
    const ayahCount = blocks.filter((block) => block.type === "ayah").length;
    const id = createBlockId("ayah");
    const nextBlock: StoryBlock = {
      id,
      type: "ayah",
      text: "",
      ayahs: [],
      ayahMode: "both",
      style: createAyahStyle(ayahCount * 0.05),
    };
    setBlocks((prev) => [...prev, nextBlock]);
    bringToFront(id);
    draftAyahBlockIdsRef.current.add(id);
    pendingAyahBlockIdRef.current = id;
    setAyahPickerStep("sura");
    setSuraSearch("");
    setSuraSearchInput("");
    setAyahSearch("");
    setAyahSearchInput("");
    setSelectedAyahIndexes([]);
    setAyahModalVisible(true);
  };

  const addHadithBlock = () => {
    const hadithCount = blocks.filter((block) => block.type === "hadith").length;
    const id = createBlockId("hadith");
    const nextBlock: StoryBlock = {
      id,
      type: "hadith",
      text: "",
      ayahs: [],
      hadith: null,
      ayahMode: "meal",
      style: createQuoteStyle(hadithCount * 0.05),
    };
    setBlocks((prev) => [...prev, nextBlock]);
    bringToFront(id);
    draftHadithBlockIdsRef.current.add(id);
    pendingHadithBlockIdRef.current = id;
    setHadithSearch("");
    setHadithSearchInput("");
    setHadithModalVisible(true);
  };

  const openHadithPicker = () => {
    if (activeBlock.type !== "hadith") {
      addHadithBlock();
      return;
    }
    setFocusedBlockId(activeBlock.id);
    pendingHadithBlockIdRef.current = activeBlock.id;
    setHadithSearch("");
    setHadithSearchInput("");
    setHadithModalVisible(true);
  };

  const openAyahPicker = () => {
    if (activeBlock.type !== "ayah") {
      addAyahBlock();
      return;
    }
    setFocusedBlockId(activeBlock.id);
    pendingAyahBlockIdRef.current = activeBlock.id;
    const firstAyah = activeBlock.ayahs[0];
    if (firstAyah) {
      setActiveSuraIndex(firstAyah.suraIndex);
      setSelectedAyahIndexes(
        activeBlock.ayahs
          .filter((ayah) => ayah.suraIndex === firstAyah.suraIndex)
          .map((ayah) => ayah.ayahIndex),
      );
    } else {
      setSelectedAyahIndexes([]);
    }
    setAyahPickerStep("sura");
    setSuraSearch("");
    setSuraSearchInput("");
    setAyahSearch("");
    setAyahSearchInput("");
    setAyahModalVisible(true);
  };

  const removeActiveBlock = useCallback(() => {
    if (blocks.length <= 1) {
      return;
    }

    const activeIndex = blocks.findIndex((block) => block.id === activeBlockId);
    if (activeIndex === -1) {
      return;
    }

    const remainingBlocks = blocks.filter(
      (block) => block.id !== activeBlockId,
    );
    const nextActiveBlock =
      remainingBlocks[Math.max(0, activeIndex - 1)] ?? remainingBlocks[0];

    setBlocks(remainingBlocks);
    setActiveBlockId(nextActiveBlock.id);
    setFocusedBlockId(nextActiveBlock.id);

    if (pendingAyahBlockIdRef.current === activeBlockId) {
      pendingAyahBlockIdRef.current = null;
    }
    if (pendingHadithBlockIdRef.current === activeBlockId) {
      pendingHadithBlockIdRef.current = null;
    }
    draftAyahBlockIdsRef.current.delete(activeBlockId);
    draftHadithBlockIdsRef.current.delete(activeBlockId);
    delete blockPositionsRef.current[activeBlockId];
    delete panRespondersRef.current[activeBlockId];
    delete resizeRespondersRef.current[activeBlockId];
  }, [activeBlockId, blocks]);

  const closeAyahPicker = useCallback(() => {
    const pendingBlockId = pendingAyahBlockIdRef.current;
    pendingAyahBlockIdRef.current = null;
    setAyahModalVisible(false);

    if (!pendingBlockId || !draftAyahBlockIdsRef.current.has(pendingBlockId)) {
      return;
    }

    draftAyahBlockIdsRef.current.delete(pendingBlockId);
    setBlocks((prev) => {
      const targetIndex = prev.findIndex(
        (block) => block.id === pendingBlockId,
      );
      const targetBlock = prev[targetIndex];

      if (!targetBlock || targetBlock.ayahs.length > 0 || prev.length <= 1) {
        return prev;
      }

      const nextBlocks = prev.filter((block) => block.id !== pendingBlockId);
      const nextActiveBlock =
        nextBlocks[Math.max(0, targetIndex - 1)] ?? nextBlocks[0];

      if (activeBlockId === pendingBlockId) {
        setActiveBlockId(nextActiveBlock.id);
      }
      if (focusedBlockId === pendingBlockId) {
        setFocusedBlockId(nextActiveBlock.id);
      }

      delete blockPositionsRef.current[pendingBlockId];
      delete panRespondersRef.current[pendingBlockId];
      delete resizeRespondersRef.current[pendingBlockId];
      return nextBlocks;
    });
  }, [activeBlockId, focusedBlockId]);

  const closeHadithPicker = useCallback(() => {
    const pendingBlockId = pendingHadithBlockIdRef.current;
    pendingHadithBlockIdRef.current = null;
    setHadithModalVisible(false);

    if (
      !pendingBlockId ||
      !draftHadithBlockIdsRef.current.has(pendingBlockId)
    ) {
      return;
    }

    draftHadithBlockIdsRef.current.delete(pendingBlockId);
    setBlocks((prev) => {
      const targetIndex = prev.findIndex(
        (block) => block.id === pendingBlockId,
      );
      const targetBlock = prev[targetIndex];

      if (!targetBlock || targetBlock.hadith || prev.length <= 1) {
        return prev;
      }

      const nextBlocks = prev.filter((block) => block.id !== pendingBlockId);
      const nextActiveBlock =
        nextBlocks[Math.max(0, targetIndex - 1)] ?? nextBlocks[0];

      if (activeBlockId === pendingBlockId) {
        setActiveBlockId(nextActiveBlock.id);
      }
      if (focusedBlockId === pendingBlockId) {
        setFocusedBlockId(nextActiveBlock.id);
      }

      delete blockPositionsRef.current[pendingBlockId];
      delete panRespondersRef.current[pendingBlockId];
      delete resizeRespondersRef.current[pendingBlockId];
      return nextBlocks;
    });
  }, [activeBlockId, focusedBlockId]);

  const buildSelectedAyah = (ayahIndex: number): SelectedAyah => {
    const meal = activeSuraTranslation?.aya?.find(
      (ayah: any) => Number(ayah._index) === ayahIndex,
    );
    const arabic = activeSuraArabic?.aya?.find(
      (ayah: any) => Number(ayah.index) === ayahIndex,
    );
    return {
      suraIndex: activeSuraIndex,
      ayahIndex,
      suraName: activeSura?.turkishName ?? `${activeSuraIndex}. Sure`,
      meal: meal?._text ?? "",
      arabic: arabic?.text ?? "",
    };
  };

  const toggleAyahSelection = (ayahIndex: number) => {
    setSelectedAyahIndexes((prev) =>
      prev.includes(ayahIndex)
        ? prev.filter((item) => item !== ayahIndex)
        : [...prev, ayahIndex].sort((a, b) => a - b),
    );
  };

  const handleSelectSura = useCallback(
    (suraIndex: number) => {
      const targetBlock = blocks.find(
        (block) =>
          block.id === (pendingAyahBlockIdRef.current ?? activeBlockId),
      );
      setActiveSuraIndex(suraIndex);
      setSelectedAyahIndexes(
        targetBlock?.ayahs
          .filter((ayah) => ayah.suraIndex === suraIndex)
          .map((ayah) => ayah.ayahIndex) ?? [],
      );
      setAyahSearch("");
      setAyahSearchInput("");
      setAyahPickerStep("ayah");
    },
    [activeBlockId, blocks],
  );

  const confirmAyahSelection = () => {
    if (selectedAyahIndexes.length === 0) {
      Alert.alert(
        "Ayet seçilmedi",
        "Tasarıma eklemek için en az bir ayet seç.",
      );
      return;
    }
    const ayahs = selectedAyahIndexes.map(buildSelectedAyah);
    const targetBlockId = pendingAyahBlockIdRef.current ?? activeBlockId;
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === targetBlockId ? { ...block, type: "ayah", ayahs } : block,
      ),
    );
    bringToFront(targetBlockId);
    draftAyahBlockIdsRef.current.delete(targetBlockId);
    pendingAyahBlockIdRef.current = null;
    setAyahModalVisible(false);
  };

  const selectHadith = (hadith: HadithPickerItem) => {
    const selectedHadith: SelectedHadith = {
      id: hadith.id,
      category: hadith.category,
      rumor: hadith.rumor,
      source: hadith.source,
      text: hadith.hadith_text,
      explanation: hadith.explanation,
    };
    const targetBlockId = pendingHadithBlockIdRef.current ?? activeBlockId;
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === targetBlockId
          ? {
              ...block,
              type: "hadith",
              text: hadith.hadith_text,
              hadith: selectedHadith,
              ayahs: [],
            }
          : block,
      ),
    );
    bringToFront(targetBlockId);
    draftHadithBlockIdsRef.current.delete(targetBlockId);
    pendingHadithBlockIdRef.current = null;
    setHadithModalVisible(false);
  };

  const pickBackgroundFromGallery = useCallback(async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Galeri izni gerekli",
          "Arka plan resmi seçebilmek için galeri erişimine izin vermelisin.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.88,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      setGalleryImageUri(result.assets[0].uri);
      setSelectedImageId("gallery");
      setBackgroundImageFailed(false);
      setFocusedBlockId(null);
    } catch (error) {
      console.warn("Galeri görseli seçilemedi:", error);
      Alert.alert(
        "Görsel seçilemedi",
        "Galeriden arka plan alınırken bir sorun oluştu.",
      );
    }
  }, []);

  const shareDesign = async () => {
    if (!previewRef.current || sharing) return;
    if (settingsPanelOpen) {
      setSettingsPanelOpen(false);
      // Yakalama tam boyutlu tuvalde olsun diye animasyonu anında sıfırla
      panelAnim.setValue(0);
      setPanelMounted(false);
      await waitForRender();
    }
    setSharing(true);

    let restored = false;
    const restoreState = prepareForCapture();
    try {
      await waitForRender();
      const uri = await captureWithRetry(previewRef, {
        format: "png",
        quality: 1,
      });

      restoreState();
      restored = true;

      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(uri, {
          dialogTitle: "İçerik tasarımını paylaş",
          mimeType: "image/png",
          UTI: "public.png",
        });
      } else {
        const firstQuote = blocks.find((block) => block.type === "quote")?.text;
        await Share.share({
          message: `${firstQuote ?? "İslami Rehber"}\n\nİslami Rehber`,
        });
      }
    } catch (error) {
      if (!restored) restoreState();
      console.warn("İçerik paylaşımı başarısız:", error);
      Alert.alert(
        "Paylaşım yapılamadı",
        "Görsel hazırlanırken bir sorun oluştu. Lütfen tekrar deneyin.",
      );
    } finally {
      setSharing(false);
    }
  };

  const getFormatStyle = (
    bold?: boolean,
    italic?: boolean,
    underline?: boolean,
  ) => ({
    fontWeight: bold ? ("bold" as const) : undefined,
    fontStyle: italic ? ("italic" as const) : undefined,
    textDecorationLine: underline ? ("underline" as const) : undefined,
  });

  const renderTextBlock = (block: StoryBlock) => {
    const isQuote = block.type === "quote";
    const isHadith = block.type === "hadith";
    const isFocused = focusedBlockId === block.id && !exporting;
    const style = block.style;
    // Tuval bütün olarak transform: scale ile küçüldüğü için burada ek ölçek yok
    const displayScale = 1;
    const scaledPadding = style.padding * displayScale;
    const scaledBorderRadius = style.borderRadius * displayScale;
    const fontStyle = getFontStyle(style.font);
    const backgroundColor = hexWithAlpha(
      style.background,
      style.backgroundOpacity,
    );
    const position = getBlockPosition(block.id);
    const panResponder = makeDragResponder(block.id);
    const ayahReference =
      block.ayahs.length === 1
        ? `${block.ayahs[0].suraName} ${block.ayahs[0].ayahIndex}`
        : block.ayahs.length > 1
          ? `${block.ayahs[0].suraName} ${block.ayahs
              .map((ayah) => ayah.ayahIndex)
              .join(", ")}`
          : "";

    if (block.type === "ayah" && block.ayahs.length === 0) return null;
    if (isHadith && !block.hadith) return null;

    return (
      <Animated.View
        key={block.id}
        onLayout={(event) => {
          updateBlockSize(
            block.id,
            event.nativeEvent.layout.width,
            event.nativeEvent.layout.height,
          );
        }}
        style={[
          position.getLayout(),
          {
            position: "absolute",
            maxWidth: canvasSize.width * style.boxWidth,
          },
        ]}
      >
        <View {...panResponder.panHandlers}>
          <View
            style={[
              styles.textBlock,
              {
                paddingHorizontal: scaledPadding,
                paddingVertical:
                  scaledPadding + canvasSize.height * style.boxMinHeight,
                borderRadius: scaledBorderRadius,
                borderColor: isFocused ? `${theme.accent}AA` : "transparent",
              },
            ]}
          >
            {style.backgroundBlur > 0 && (
              <BlurView
                pointerEvents="none"
                blurMethod="dimezisBlurViewSdk31Plus"
                intensity={style.backgroundBlur}
                tint={style.background === "#FFFFFF" ? "light" : "dark"}
                style={[
                  StyleSheet.absoluteFill,
                  { borderRadius: scaledBorderRadius, overflow: "hidden" },
                ]}
              />
            )}
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor, borderRadius: scaledBorderRadius },
              ]}
            />
            <View style={[styles.textBlockContent]}>
              {isQuote ? (
                editingBlockId === block.id ? (
                  <TextInput
                    multiline
                    autoFocus
                    value={block.text}
                    onChangeText={(text) => updateActiveBlock({ text })}
                    style={[
                      styles.quoteText,
                      fontStyle,
                      {
                        color: style.color,
                        fontSize: style.size * displayScale,
                        lineHeight: style.size * displayScale * 1.22,
                        textAlign: style.align,
                        padding: 0,
                        margin: 0,
                      },
                    ]}
                  />
                ) : (
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.quoteText,
                      fontStyle,
                      getFormatStyle(style.bold, style.italic, style.underline),
                      {
                        color: style.color,
                        fontSize: style.size * displayScale,
                        lineHeight: style.size * displayScale * 1.22,
                        textAlign: style.align,
                      },
                    ]}
                  >
                    {block.text}
                  </Text>
                )
              ) : isHadith ? (
                <>
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.quoteText,
                      fontStyle,
                      getFormatStyle(
                        style.mealBold ?? style.bold,
                        style.mealItalic ?? style.italic,
                        style.mealUnderline ?? style.underline,
                      ),
                      {
                        color: style.mealColor ?? style.color,
                        fontSize: (style.mealSize ?? style.size) * displayScale,
                        lineHeight:
                          (style.mealSize ?? style.size) * displayScale * 1.28,
                        textAlign: style.align,
                      },
                    ]}
                  >
                    {block.hadith?.text}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.ayahRef,
                      getFormatStyle(
                        style.refBold ?? style.bold,
                        style.refItalic ?? style.italic,
                        style.refUnderline ?? style.underline,
                      ),
                      {
                        color: style.refColor ?? style.color,
                        fontSize:
                          (style.refSize ?? Math.max(10, style.size - 4)) *
                          displayScale,
                        marginTop: 8 * displayScale,
                        textAlign: style.refAlign ?? style.align,
                      },
                    ]}
                  >
                    {[
                      block.hadith?.rumor,
                      block.hadith?.source,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </>
              ) : (
                <>
                  {(block.ayahMode === "both" ||
                    block.ayahMode === "arabic") && (
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.ayahArabic,
                        getFormatStyle(
                          style.arabicBold ?? style.bold,
                          style.arabicItalic ?? style.italic,
                          style.arabicUnderline ?? style.underline,
                        ),
                        {
                          color: style.arabicColor ?? style.color,
                          fontSize:
                            (style.arabicSize ?? style.size + 4) *
                            displayScale,
                          lineHeight:
                            (style.arabicSize ?? style.size + 4) *
                            displayScale *
                            1.45,
                          textAlign:
                            style.align === "left" ? "right" : style.align,
                        },
                      ]}
                    >
                      {block.ayahs.map((ayah) => ayah.arabic).join("\n")}
                    </Text>
                  )}
                  {(block.ayahMode === "both" || block.ayahMode === "meal") && (
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.ayahMeal,
                        fontStyle,
                        getFormatStyle(
                          style.mealBold ?? style.bold,
                          style.mealItalic ?? style.italic,
                          style.mealUnderline ?? style.underline,
                        ),
                        {
                          color: style.mealColor ?? style.color,
                          fontSize:
                            (style.mealSize ?? style.size) * displayScale,
                          lineHeight:
                            (style.mealSize ?? style.size) *
                            displayScale *
                            1.32,
                          textAlign: style.align,
                          marginTop:
                            block.ayahMode === "both" ? 8 * displayScale : 0,
                        },
                      ]}
                    >
                      {block.ayahs
                        .map((ayah) =>
                          block.ayahs.length > 1
                            ? `${ayah.ayahIndex}. ${ayah.meal}`
                            : ayah.meal,
                        )
                        .join("\n")}
                    </Text>
                  )}
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.ayahRef,
                      getFormatStyle(
                        style.refBold ?? style.bold,
                        style.refItalic ?? style.italic,
                        style.refUnderline ?? style.underline,
                      ),
                      {
                        color: style.refColor ?? style.color,
                        fontSize:
                          (style.refSize ?? Math.max(10, style.size - 4)) *
                          displayScale,
                        marginTop: 8 * displayScale,
                        textAlign: style.refAlign ?? style.align,
                      },
                    ]}
                  >
                    {ayahReference}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>

        {isFocused &&
          editingBlockId !== block.id &&
          resizingBlockId !== block.id && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.cornerDeleteButton}
              onPress={() => {
                if (blocks.length > 1) {
                  removeActiveBlock();
                }
              }}
            >
              <IconSymbol
                family="Feather"
                name="trash-2"
                size={12}
                color="#fff"
              />
            </TouchableOpacity>
          )}

        {isFocused &&
          isQuote &&
          editingBlockId !== block.id &&
          resizingBlockId !== block.id && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.cornerEditButton}
              onPress={() => setEditingBlockId(block.id)}
            >
              <IconSymbol
                family="Feather"
                name="edit-2"
                size={12}
                color="#fff"
              />
            </TouchableOpacity>
          )}

        {editingBlockId === block.id && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cornerSaveButton}
            onPress={() => setEditingBlockId(null)}
          >
            <IconSymbol
              family="Ionicons"
              name="checkmark"
              size={16}
              color="#fff"
            />
          </TouchableOpacity>
        )}

        {isFocused &&
          editingBlockId !== block.id &&
          resizingBlockId !== block.id && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.cornerResizeButton}
              onPress={() => setResizingBlockId(block.id)}
            >
              <IconSymbol
                family="Feather"
                name="maximize-2"
                size={12}
                color="#fff"
              />
            </TouchableOpacity>
          )}

        {resizingBlockId === block.id && (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cornerResizeDoneButton}
            onPress={() => setResizingBlockId(null)}
          >
            <IconSymbol
              family="Ionicons"
              name="checkmark"
              size={16}
              color="#fff"
            />
          </TouchableOpacity>
        )}

        {resizingBlockId === block.id && (
          <View
            {...makeResizeResponder(block.id).panHandlers}
            style={styles.resizeHandle}
          >
            <View style={styles.resizeHandleInner} />
            <View style={styles.resizeHandleInner2} />
          </View>
        )}
      </Animated.View>
    );
  };

  const getWatermarkPositionStyle = () => {
    const displayScale = 1;
    const inset = clamp(
      Math.round((12 + backgroundBorderRadius * 0.35) * displayScale),
      6,
      34,
    );
    switch (watermarkPosition) {
      case "bottom-right":
        return { bottom: inset, right: inset };
      case "bottom-left":
        return { bottom: inset, left: inset };
      case "top-right":
        return { top: inset, right: inset };
      case "top-left":
        return { top: inset, left: inset };
    }
  };

  const openDraftsScreen = useCallback(() => {
    router.push("/screens/Main/StoryDraftsScreen");
  }, []);

  const goBack = useCallback(() => {
    router.back();
  }, []);

  const openSaveModal = useCallback(() => {
    setSaveModalVisible(true);
  }, []);

  const closeSaveModal = useCallback(() => {
    setSaveModalVisible(false);
  }, []);

  const openSettingsPanel = useCallback(() => {
    setSettingsPanelOpen(true);
  }, []);

  const closeSettingsPanel = useCallback(() => {
    setSettingsPanelOpen(false);
  }, []);

  // Tuval küçülme + panel kayma animasyonu (Fabric'te native driver güvenilir)
  useEffect(() => {
    if (settingsPanelOpen) {
      setPanelMounted(true);
      Animated.spring(panelAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 20,
        stiffness: 170,
        mass: 0.9,
      }).start();
    } else {
      Animated.timing(panelAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setPanelMounted(false);
      });
    }
  }, [settingsPanelOpen, panelAnim]);

  const selectBackgroundImage = useCallback((imageId: string) => {
    setBackgroundImageFailed(false);
    setSelectedImageId(imageId);
    setFocusedBlockId(null);
  }, []);

  const backToSuraPicker = useCallback(() => {
    setAyahPickerStep("sura");
  }, []);

  const changeAyahSearchInput = useCallback(
    (text: string) => {
      setAyahSearchInput(text);
      debouncedSetAyahSearch(text);
    },
    [debouncedSetAyahSearch],
  );

  const changeSuraSearchInput = useCallback(
    (text: string) => {
      setSuraSearchInput(text);
      debouncedSetSuraSearch(text);
    },
    [debouncedSetSuraSearch],
  );

  const changeHadithSearchInput = useCallback(
    (text: string) => {
      setHadithSearchInput(text);
      debouncedSetHadithSearch(text);
    },
    [debouncedSetHadithSearch],
  );

  const currentStyleValues =
    activeSettingsTab === "style" ? getActiveStyleValues() : null;
  const isRefStyleTarget =
    (activeBlock.type === "ayah" && ayahEditTarget === "ref") ||
    (activeBlock.type === "hadith" && hadithEditTarget === "source");
  const activeAlignValue = isRefStyleTarget
    ? (currentStyle.refAlign ?? currentStyle.align)
    : currentStyle.align;
  // Tuval artık layout (genişlik) ile değil, transform: scale ile küçülür;
  // böylece canvasSize sabit kalır ve metin blokları tuvalle birlikte ölçeklenir.
  const previewDisplayScale = 1;
  const previewBorderRadius = backgroundBorderRadius;
  const canvasScaleAnim = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, compactPreviewScale],
  });
  const canvasTranslateY = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -(canvasSize.height * (1 - compactPreviewScale)) / 2],
  });
  const panelTranslateY = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_H, 0],
  });
  const actionBarOpacity = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  return (
    <View style={[styles.screen, { backgroundColor: theme.ui.level1 }]}>
      <RamadanPattern opacity={0.22} />
      <SafeAreaView style={styles.safeArea}>
        <ShareStoryHeader
          disabled={sharing || savingDraft}
          onBack={goBack}
          onOpenDrafts={openDraftsScreen}
          onOpenSave={openSaveModal}
        />

        <View style={styles.content}>
          <Animated.View
            ref={previewRef}
            collapsable={false}
            style={[
              styles.previewShell,
              {
                width: "100%",
                aspectRatio: selectedRatio.ratio,
                backgroundColor: theme.ui.level2,
                borderRadius: previewBorderRadius,
                transform: [
                  { translateY: canvasTranslateY },
                  { scale: canvasScaleAnim },
                ],
              },
            ]}
            onLayout={(event) => {
              const nextWidth = event.nativeEvent.layout.width;
              const nextHeight = event.nativeEvent.layout.height;
              setCanvasSize((prev) => {
                if (
                  Math.abs(prev.width - nextWidth) < 1 &&
                  Math.abs(prev.height - nextHeight) < 1
                ) {
                  return prev;
                }
                return { width: nextWidth, height: nextHeight };
              });
            }}
          >
            <View style={styles.previewImage}>
              <ExpoImage
                source={renderedBackgroundSource}
                contentFit="cover"
                blurRadius={backgroundBlur}
                cachePolicy={IMAGE_CACHE_POLICY}
                decodeFormat="rgb"
                priority="high"
                transition={120}
                onError={() => setBackgroundImageFailed(true)}
                style={StyleSheet.absoluteFill}
              />
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setFocusedBlockId(null)}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.imageScrim,
                  { backgroundColor: `rgba(0,0,0,${scrimOpacity})` },
                ]}
              />
              <Animated.View
                pointerEvents="none"
                style={[styles.gridContainer, { opacity: gridOpacity }]}
              >
                <View style={styles.gridLineV} />
                <View style={styles.gridLineV} />
                <View style={[styles.gridLineH, { top: "33.33%" }]} />
                <View style={[styles.gridLineH, { top: "66.66%" }]} />
              </Animated.View>
              {blocks.map(renderTextBlock)}
              <View
                style={[
                  styles.brandStamp,
                  getWatermarkPositionStyle(),
                  {
                    gap: 5 * previewDisplayScale,
                    paddingHorizontal: 4 * previewDisplayScale,
                    paddingVertical: 2 * previewDisplayScale,
                  },
                ]}
              >
                <BlurView
                  pointerEvents="none"
                  blurMethod="dimezisBlurViewSdk31Plus"
                  intensity={30}
                  tint={"dark"}
                  style={StyleSheet.absoluteFill}
                />
                <ExpoImage
                  source={require("@/assets/images/android-icon-foreground.png")}
                  contentFit="cover"
                  cachePolicy={IMAGE_CACHE_POLICY}
                  style={[
                    styles.brandIcon,
                    {
                      width: 32 * previewDisplayScale,
                      height: 32 * previewDisplayScale,
                      borderRadius: 5 * previewDisplayScale,
                    },
                  ]}
                />
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.brandText,
                    { fontSize: 12 * previewDisplayScale },
                  ]}
                >
                  İslami Rehber
                </Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View
            pointerEvents={settingsPanelOpen ? "none" : "auto"}
            style={{ opacity: actionBarOpacity }}
          >
            <ShareActionBar
              disabled={sharing || savingDraft}
              sharing={sharing}
              onOpenSettings={openSettingsPanel}
              onShare={shareDesign}
            />
          </Animated.View>

          {panelMounted && (
            <Animated.View
              pointerEvents={settingsPanelOpen ? "auto" : "none"}
              style={[
                styles.editorPanel,
                {
                  top: canvasSize.height * compactPreviewScale + 12,
                  backgroundColor: theme.ui.level1,
                  borderColor: theme.ui.level3,
                  transform: [{ translateY: panelTranslateY }],
                },
              ]}
            >
              {/* Drag handle */}
              <View style={styles.editorPanelHandleRow}>
                <View style={[styles.editorPanelHandle, { backgroundColor: theme.ui.level4 }]} />
              </View>

              <View style={styles.editorPanelHeader}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={[styles.editorPanelAccentDot, { backgroundColor: theme.accent }]} />
                  <View>
                    <Text
                      allowFontScaling={false}
                      style={[styles.editorPanelTitle, { color: theme.text.level1 }]}
                    >
                      Tasarım Araçları
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[styles.editorPanelSub, { color: theme.text.level4 }]}
                    >
                      Katman, renk ve şekil kontrolü
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={closeSettingsPanel}
                  style={[
                    styles.editorPanelClose,
                    {
                      backgroundColor: theme.ui.level2,
                      borderWidth: 1,
                      borderColor: theme.ui.level3,
                    },
                  ]}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="close"
                    size={16}
                    color={theme.text.level3}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={styles.editorPanelScroll}
                contentContainerStyle={styles.editorPanelScrollContent}
              >
              <SettingsTabs
                activeTab={activeSettingsTab}
                onChangeTab={setActiveSettingsTab}
              />

          {activeSettingsTab === "background" && (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <View style={styles.sectionTop}>
                <View style={styles.sectionTitleRow}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: `${theme.accent}18` }]}>
                    <IconSymbol family="Ionicons" name="image-outline" size={13} color={theme.accent} />
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionTitle, { color: theme.text.level1 }]}
                  >
                    Arka Plan
                  </Text>
                </View>
                <View style={styles.ratioRow}>
                  {RATIOS.map((ratio) => {
                    const selected = ratio.id === ratioId;
                    return (
                      <TouchableOpacity
                        key={ratio.id}
                        activeOpacity={0.78}
                        onPress={() => setRatioId(ratio.id)}
                        style={[
                          styles.ratioChip,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.ratioText,
                            {
                              color: selected
                                ? theme.accent
                                : theme.text.level4,
                            },
                          ]}
                        >
                          {ratio.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
              <BackgroundImagePicker
                galleryImageUri={galleryImageUri}
                selectedImageId={selectedImageId}
                onPickGallery={pickBackgroundFromGallery}
                onSelectImage={selectBackgroundImage}
              />
              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  GÖRSEL BLUR
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={18}
                  step={1}
                  value={backgroundBlurInput}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={setBackgroundBlurInput}
                  onSlidingComplete={(value) => {
                    setBackgroundBlurInput(value);
                    setBackgroundBlur(value);
                  }}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {backgroundBlurInput}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  KARARTMA
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={0.8}
                  step={0.05}
                  value={scrimOpacityInput}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={setScrimOpacityInput}
                  onSlidingComplete={(value) => {
                    setScrimOpacityInput(value);
                    setScrimOpacity(value);
                  }}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(scrimOpacityInput * 100)}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  İÇ BOŞLUK
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={MAX_BACKGROUND_PADDING}
                  step={4}
                  value={clamp(
                    imagePaddingInput,
                    0,
                    MAX_BACKGROUND_PADDING,
                  )}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(padding) =>
                    setImagePaddingInput(
                      clamp(padding, 0, MAX_BACKGROUND_PADDING),
                    )
                  }
                  onSlidingComplete={(padding) => {
                    const nextPadding = clamp(
                      padding,
                      0,
                      MAX_BACKGROUND_PADDING,
                    );
                    setImagePaddingInput(nextPadding);
                    setImagePadding(nextPadding);
                  }}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(
                    clamp(imagePaddingInput, 0, MAX_BACKGROUND_PADDING),
                  )}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  KÖŞE
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={MAX_BACKGROUND_RADIUS}
                  step={2}
                  value={clamp(
                    backgroundBorderRadiusInput,
                    0,
                    MAX_BACKGROUND_RADIUS,
                  )}
                  disabled={borderSyncMode === "text"}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(radius) =>
                    setBackgroundBorderRadiusInput(
                      clamp(radius, 0, MAX_BACKGROUND_RADIUS),
                    )
                  }
                  onSlidingComplete={(radius) => {
                    const nextRadius = clamp(
                      radius,
                      0,
                      MAX_BACKGROUND_RADIUS,
                    );
                    setBackgroundBorderRadiusInput(nextRadius);
                    setBackgroundBorderRadius(nextRadius);
                  }}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(
                    clamp(
                      backgroundBorderRadiusInput,
                      0,
                      MAX_BACKGROUND_RADIUS,
                    ),
                  )}
                </Text>
              </View>

              <View
                style={[
                  styles.syncPanel,
                  {
                    backgroundColor: theme.ui.level1,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <View style={styles.syncPanelHeader}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.syncPanelTitle, { color: theme.text.level2 }]}
                  >
                    Senkron radius
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.syncPanelSub, { color: theme.text.level4 }]}
                  >
                    Padding farkına göre köşeleri eşler
                  </Text>
                </View>
                <View style={styles.controlRow}>
                  {(
                    [
                      { id: "off", label: "Kapalı" },
                      { id: "background", label: "Arka plana göre" },
                      { id: "text", label: "Metne göre" },
                    ] as const
                  ).map((mode) => {
                    const selected = borderSyncMode === mode.id;
                    return (
                      <TouchableOpacity
                        key={mode.id}
                        activeOpacity={0.78}
                        onPress={() => setBorderSyncMode(mode.id)}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? theme.accent
                                : theme.text.level4,
                            },
                          ]}
                        >
                          {mode.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  FİLİGRAN
                </Text>
                <View style={[styles.controlRow, { flex: 1 }]}>
                  {(
                    [
                      "top-left",
                      "top-right",
                      "bottom-left",
                      "bottom-right",
                    ] as const
                  ).map((pos) => {
                    const selected = watermarkPosition === pos;
                    const icons = {
                      "top-left": "arrow-up-left",
                      "top-right": "arrow-up-right",
                      "bottom-left": "arrow-down-left",
                      "bottom-right": "arrow-down-right",
                    } as const;
                    return (
                      <TouchableOpacity
                        key={pos}
                        activeOpacity={0.78}
                        onPress={() => setWatermarkPosition(pos)}
                        style={[
                          styles.alignButton,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                            width: 36,
                            height: 34,
                          },
                        ]}
                      >
                        <IconSymbol
                          family="Feather"
                          name={icons[pos]}
                          size={16}
                          color={selected ? theme.accent : theme.text.level4}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {activeSettingsTab === "content" && (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <View style={styles.sectionTop}>
                <View style={styles.sectionTitleRow}>
                  <View style={[styles.sectionIconBadge, { backgroundColor: `${theme.accent}18` }]}>
                    <IconSymbol family="Ionicons" name="layers-outline" size={13} color={theme.accent} />
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[styles.sectionTitle, { color: theme.text.level1 }]}
                  >
                    İçerikler
                  </Text>
                </View>
                <View style={styles.contentActionRow}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={addQuoteBlock}
                    style={[
                      styles.addBlockButton,
                      {
                        backgroundColor: `${theme.accent}16`,
                        borderColor: `${theme.accent}44`,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="Ionicons"
                      name="text"
                      size={15}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.addBlockText, { color: theme.accent }]}
                    >
                      Söz Ekle
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={addAyahBlock}
                    style={[
                      styles.addBlockButton,
                      {
                        backgroundColor: `${theme.accent}16`,
                        borderColor: `${theme.accent}44`,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="FontAwesome5"
                      name="book-open"
                      size={13}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.addBlockText, { color: theme.accent }]}
                    >
                      Ayet Ekle
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={addHadithBlock}
                    style={[
                      styles.addBlockButton,
                      {
                        backgroundColor: `${theme.accent}16`,
                        borderColor: `${theme.accent}44`,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name="book-open-variant"
                      size={14}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.addBlockText, { color: theme.accent }]}
                    >
                      Hadis Ekle
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.blockTabs}>
                  {blocks.map((block, index) => {
                    const selected = activeBlockId === block.id;
                    const sameTypeIndex = blocks
                      .slice(0, index + 1)
                      .filter((item) => item.type === block.type).length;
                    return (
                      <TouchableOpacity
                        key={block.id}
                        activeOpacity={0.78}
                        onPress={() => {
                          bringToFront(block.id);
                        }}
                        style={[
                          styles.blockTab,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.blockTabText,
                            {
                              color: selected
                                ? theme.accent
                                : theme.text.level4,
                            },
                          ]}
                        >
                          {block.type === "quote"
                            ? `Söz ${sameTypeIndex}`
                            : block.type === "ayah"
                              ? `Ayet ${sameTypeIndex}`
                              : `Hadis ${sameTypeIndex}`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {activeBlock.type === "ayah" && (
                <View style={styles.ayahPanel}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={openAyahPicker}
                    style={[
                      styles.ayahSelectButton,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: theme.ui.level3,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="FontAwesome5"
                      name="book-open"
                      size={15}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.ayahSelectText,
                        { color: theme.text.level2 },
                      ]}
                    >
                      {activeBlock.ayahs.length > 0
                        ? activeBlock.ayahs.length === 1
                          ? `${activeBlock.ayahs[0].suraName} ${activeBlock.ayahs[0].ayahIndex}`
                          : `${activeBlock.ayahs[0].suraName} · ${activeBlock.ayahs.length} ayet`
                        : "Ayet seç"}
                    </Text>
                    <IconSymbol
                      family="Ionicons"
                      name="chevron-forward"
                      size={15}
                      color={theme.text.level5}
                    />
                  </TouchableOpacity>
                  <View style={styles.ratioRow}>
                    {(["both", "meal", "arabic"] as AyahMode[]).map((mode) => {
                      const selected = activeBlock.ayahMode === mode;
                      const label =
                        mode === "both"
                          ? "Arapça + Meal"
                          : mode === "meal"
                            ? "Meal"
                            : "Arapça";
                      return (
                        <TouchableOpacity
                          key={mode}
                          activeOpacity={0.78}
                          onPress={() => updateActiveBlock({ ayahMode: mode })}
                          style={[
                            styles.modeChip,
                            {
                              backgroundColor: selected
                                ? `${theme.accent}18`
                                : theme.ui.level2,
                              borderColor: selected
                                ? theme.accent
                                : theme.ui.level3,
                            },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.ratioText,
                              {
                                color: selected
                                  ? theme.accent
                                  : theme.text.level4,
                              },
                            ]}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}
              {activeBlock.type === "hadith" && (
                <View style={styles.ayahPanel}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={openHadithPicker}
                    style={[
                      styles.ayahSelectButton,
                      {
                        backgroundColor: theme.ui.level2,
                        borderColor: theme.ui.level3,
                      },
                    ]}
                  >
                    <IconSymbol
                      family="MaterialCommunityIcons"
                      name="book-open-variant"
                      size={16}
                      color={theme.accent}
                    />
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={[
                        styles.ayahSelectText,
                        { color: theme.text.level2 },
                      ]}
                    >
                      {activeBlock.hadith
                        ? `${activeBlock.hadith.id}. ${activeBlock.hadith.source}`
                        : "Hadis seç"}
                    </Text>
                    <IconSymbol
                      family="Ionicons"
                      name="chevron-forward"
                      size={15}
                      color={theme.text.level5}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {activeSettingsTab === "style" && currentStyleValues && (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              <View style={styles.sectionTitleRow}>
                <View style={[styles.sectionIconBadge, { backgroundColor: `${theme.accent}18` }]}>
                  <IconSymbol family="Ionicons" name="text-outline" size={13} color={theme.accent} />
                </View>
                <Text
                  allowFontScaling={false}
                  style={[styles.sectionTitle, { color: theme.text.level1 }]}
                >
                  Yazı Stili
                </Text>
              </View>

              {activeBlock.type === "ayah" && (
                <View style={[styles.controlRow, { marginBottom: 16 }]}>
                  {(["all", "arabic", "meal", "ref"] as const).map((target) => {
                    const selected = ayahEditTarget === target;
                    const labels = {
                      all: "Tümü",
                      arabic: "Arapça",
                      meal: "Meal",
                      ref: "Kaynak",
                    };
                    return (
                      <TouchableOpacity
                        key={target}
                        activeOpacity={0.78}
                        onPress={() => setAyahEditTarget(target)}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                            flex: 1,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? theme.accent
                                : theme.text.level4,
                              fontSize: 11,
                            },
                          ]}
                        >
                          {labels[target]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
              {activeBlock.type === "hadith" && (
                <View style={[styles.controlRow, { marginBottom: 16 }]}>
                  {(["all", "text", "source"] as const).map((target) => {
                    const selected = hadithEditTarget === target;
                    const labels = {
                      all: "Tümü",
                      text: "Hadis Metni",
                      source: "Kaynak",
                    };
                    return (
                      <TouchableOpacity
                        key={target}
                        activeOpacity={0.78}
                        onPress={() => setHadithEditTarget(target)}
                        style={[
                          styles.optionChip,
                          {
                            backgroundColor: selected
                              ? `${theme.accent}18`
                              : theme.ui.level2,
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level3,
                            flex: 1,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.optionChipText,
                            {
                              color: selected
                                ? theme.accent
                                : theme.text.level4,
                              fontSize: 11,
                            },
                          ]}
                        >
                          {labels[target]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <View style={styles.controlRow}>
                {FONT_PRESETS.map((font) => {
                  const selected = currentStyle.font === font.id;
                  return (
                    <TouchableOpacity
                      key={font.id}
                      activeOpacity={0.78}
                      onPress={() => updateActiveStyle({ font: font.id })}
                      style={[
                        styles.optionChip,
                        {
                          backgroundColor: selected
                            ? `${theme.accent}18`
                            : theme.ui.level2,
                          borderColor: selected
                            ? theme.accent
                            : theme.ui.level3,
                        },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.optionChipText,
                          getFontStyle(font.id),
                          {
                            color: selected ? theme.accent : theme.text.level4,
                          },
                        ]}
                      >
                        {font.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  BOYUT
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={10}
                  maximumValue={52}
                  step={1}
                  value={currentStyleValues.size}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(size) => updateTargetedStyle({ size })}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(currentStyleValues.size)}
                </Text>
              </View>

              <View
                style={[
                  styles.colorPanel,
                  {
                    backgroundColor: theme.ui.level1,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <View style={styles.colorPanelHeader}>
                  <View>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.colorPanelTitle,
                        { color: theme.text.level2 },
                      ]}
                    >
                      Renkler
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.colorPanelSub,
                        { color: theme.text.level5 },
                      ]}
                    >
                      Yazı ve zemin seçimi
                    </Text>
                  </View>
                  <View style={styles.selectedColorPair}>
                    <View
                      style={[
                        styles.selectedColorPreview,
                        {
                          backgroundColor: currentStyleValues.color,
                          borderColor: theme.ui.level4,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.selectedColorPreview,
                        {
                          backgroundColor: currentStyle.background,
                          borderColor: theme.ui.level4,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.colorGroup}>
                  <ColorPickerControl
                    colors={TEXT_COLORS}
                    fallbackColor={currentStyleValues.color}
                    inputValue={textColorInput}
                    label="Yazı Rengi"
                    placeholder="#FFFFFF"
                    selectedColor={currentStyleValues.color}
                    onInputChange={setTextColorInput}
                    onSelectColor={(color) => updateTargetedStyle({ color })}
                  />
                </View>
              </View>

              <View style={[styles.formatToolbarWrapper, { backgroundColor: theme.ui.level2, borderColor: theme.ui.level3 }]}>
              <View style={styles.controlRow}>
                {(["left", "center", "right"] as TextAlign[]).map((align) => {
                  const selected = activeAlignValue === align;
                  return (
                    <TouchableOpacity
                      key={align}
                      activeOpacity={0.78}
                      onPress={() =>
                        updateActiveStyle(
                          isRefStyleTarget ? { refAlign: align } : { align },
                        )
                      }
                      style={[
                        styles.alignButton,
                        {
                          backgroundColor: selected
                            ? `${theme.accent}18`
                            : theme.ui.level2,
                          borderColor: selected
                            ? theme.accent
                            : theme.ui.level3,
                        },
                      ]}
                    >
                      <IconSymbol
                        family="Feather"
                        name={`align-${align}`}
                        size={16}
                        color={selected ? theme.accent : theme.text.level4}
                      />
                    </TouchableOpacity>
                  );
                })}

                <View
                  style={{
                    width: 1,
                    height: 24,
                    backgroundColor: theme.ui.level4,
                    marginHorizontal: 8,
                  }}
                />

                {(["bold", "italic", "underline"] as const).map((format) => {
                  const selected = currentStyleValues[format];
                  return (
                    <TouchableOpacity
                      key={format}
                      activeOpacity={0.78}
                      onPress={() =>
                        updateTargetedStyle({ [format]: !selected })
                      }
                      style={[
                        styles.alignButton,
                        {
                          backgroundColor: selected
                            ? `${theme.accent}18`
                            : theme.ui.level3,
                          borderColor: selected
                            ? theme.accent
                            : theme.ui.level4,
                        },
                      ]}
                    >
                      <IconSymbol
                        family="Feather"
                        name={format}
                        size={16}
                        color={selected ? theme.accent : theme.text.level4}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
              </View>

              <View
                style={[
                  styles.colorPanel,
                  {
                    backgroundColor: theme.ui.level1,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                <View style={styles.colorPanelHeader}>
                  <View>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.colorPanelTitle,
                        { color: theme.text.level2 },
                      ]}
                    >
                      Arka Plan Rengi
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.colorPanelSub,
                        { color: theme.text.level5 },
                      ]}
                    >
                      Metin kutusu zemini
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.selectedColorPreview,
                      {
                        backgroundColor: currentStyle.background,
                        borderColor: theme.ui.level4,
                      },
                    ]}
                  />
                </View>

                <ColorPickerControl
                  colors={BACKGROUND_COLORS}
                  fallbackColor={currentStyle.background}
                  inputValue={blockBackgroundColorInput}
                  placeholder="#000000"
                  selectedColor={currentStyle.background}
                  onInputChange={setBlockBackgroundColorInput}
                  onSelectColor={(background) =>
                    updateActiveStyle({ background })
                  }
                />
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  İÇ BOŞLUK
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={48}
                  step={2}
                  value={currentStyle.padding}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(padding) => updateActiveStyle({ padding })}
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(currentStyle.padding)}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  OVALLİK
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={MAX_TEXT_RADIUS}
                  step={2}
                  value={clamp(
                    currentStyle.borderRadius ?? 0,
                    0,
                    MAX_TEXT_RADIUS,
                  )}
                  disabled={borderSyncMode === "background"}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(borderRadius) =>
                    updateActiveStyle({
                      borderRadius: clamp(borderRadius, 0, MAX_TEXT_RADIUS),
                    })
                  }
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(
                    clamp(currentStyle.borderRadius ?? 0, 0, MAX_TEXT_RADIUS),
                  )}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  ZEMİN
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={0.85}
                  step={0.05}
                  value={currentStyle.backgroundOpacity}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(backgroundOpacity) =>
                    updateActiveStyle({ backgroundOpacity })
                  }
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(currentStyle.backgroundOpacity * 100)}
                </Text>
              </View>

              <View style={styles.controlLine}>
                <Text
                  allowFontScaling={false}
                  style={[styles.controlLabel, { color: theme.text.level4 }]}
                >
                  METİN BLUR
                </Text>
                <CustomSlider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={100}
                  step={5}
                  value={currentStyle.backgroundBlur}
                  accentColor={theme.accent}
                  trackColor={theme.ui.level4}
                  onValueChange={(backgroundBlur) =>
                    updateActiveStyle({ backgroundBlur })
                  }
                />
                <Text
                  allowFontScaling={false}
                  style={[styles.valueText, { color: theme.accent }]}
                >
                  {Math.round(currentStyle.backgroundBlur)}
                </Text>
              </View>
            </View>
          )}
              </ScrollView>
            </Animated.View>
          )}
        </View>
      </SafeAreaView>

      <AyahPickerModal
        activeSuraName={activeSura?.turkishName}
        ayahSearchInput={ayahSearchInput}
        filteredAyahs={filteredAyahs}
        filteredSuras={filteredSuras}
        selectedAyahIndexes={selectedAyahIndexes}
        step={ayahPickerStep}
        suraSearchInput={suraSearchInput}
        visible={ayahModalVisible}
        getSuraAyahMatchCount={getSuraAyahMatchCount}
        onBackToSura={backToSuraPicker}
        onChangeAyahSearch={changeAyahSearchInput}
        onChangeSuraSearch={changeSuraSearchInput}
        onClose={closeAyahPicker}
        onConfirm={confirmAyahSelection}
        onSelectSura={handleSelectSura}
        onToggleAyah={toggleAyahSelection}
      />
      <HadithPickerModal
        hadithSearchInput={hadithSearchInput}
        hadiths={filteredHadiths}
        selectedHadithId={activeBlock.hadith?.id}
        visible={hadithModalVisible}
        onChangeSearch={changeHadithSearchInput}
        onClose={closeHadithPicker}
        onSelectHadith={selectHadith}
      />
      <SaveDraftModal
        draftName={draftName}
        saving={savingDraft}
        visible={saveModalVisible}
        onChangeDraftName={setDraftName}
        onClose={closeSaveModal}
        onSave={handleSaveDraft}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 14,
    paddingBottom: 16,
    gap: 12,
  },
  previewShell: {
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    alignSelf: "center",
  },
  previewImage: {
    flex: 1,
    position: "relative",
  },
  imageScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#00000022",
  },
  textBlock: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  textBlockContent: {
    position: "relative",
    justifyContent: "center",
  },
  quoteText: {
    letterSpacing: 0.1,
  },
  ayahArabic: {
    fontWeight: "800",
    writingDirection: "rtl",
  },
  ayahMeal: {
    letterSpacing: 0.05,
  },
  ayahRef: {
    fontSize: 10,
    fontWeight: "800",
    marginTop: 8,
    opacity: 0.82,
  },
  brandStamp: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 5,
  },
  brandText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },
  editorPanel: {
    // WatchFlix'teki gibi: kenardan kenara, küçülen tuvalin altından ekran
    // altına kadar uzanan, yukarı kayarak açılan alt sheet.
    position: "absolute",
    left: -14, // content paddingHorizontal'ı iptal et → tam genişlik
    right: -14,
    bottom: -16, // content paddingBottom'u iptal et → ekran altına kadar
    borderTopWidth: 1,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 6,
    gap: 10,
  },
  editorPanelScroll: {
    flex: 1,
  },
  editorPanelHandleRow: {
    alignItems: "center",
    paddingVertical: 4,
  },
  editorPanelHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  editorPanelAccentDot: {
    width: 4,
    height: 36,
    borderRadius: 2,
  },
  editorPanelScrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  editorPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 2,
  },
  editorPanelTitle: {
    fontSize: 15,
    fontWeight: "900",
  },
  editorPanelSub: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
  },
  editorPanelClose: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  sectionTop: {
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionIconBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  formatToolbarWrapper: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  ratioRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  ratioChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  ratioText: {
    fontSize: 11,
    fontWeight: "800",
  },
  blockTabs: {
    flexDirection: "row",
    gap: 8,
  },
  blockTab: {
    minWidth: 92,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  blockTabText: {
    fontSize: 12,
    fontWeight: "900",
  },
  contentActionRow: {
    flexDirection: "row",
    gap: 8,
  },
  addBlockButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  addBlockText: {
    fontSize: 12,
    fontWeight: "900",
  },
  ayahPanel: {
    gap: 10,
  },
  ayahSelectButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  ayahSelectText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
  },
  modeChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  controlRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  optionChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionChipText: {
    fontSize: 11,
    fontWeight: "800",
  },
  controlLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  controlLabel: {
    width: 64,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  slider: {
    flex: 1,
  },
  valueText: {
    width: 30,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "900",
  },
  colorPanel: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 12,
  },
  syncPanel: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  syncPanelHeader: {
    gap: 2,
  },
  syncPanelTitle: {
    fontSize: 12,
    fontWeight: "900",
  },
  syncPanelSub: {
    fontSize: 10,
    fontWeight: "700",
  },
  colorPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  colorPanelTitle: {
    fontSize: 12,
    fontWeight: "900",
  },
  colorPanelSub: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
  },
  selectedColorPair: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  selectedColorPreview: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
  },
  colorGroup: {
    gap: 8,
  },
  alignButton: {
    width: 44,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gridContainer: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    justifyContent: "space-evenly",
  },
  gridLineV: {
    width: 0,
    height: "100%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    borderStyle: "dotted",
    borderRadius: 1,
  },
  gridLineH: {
    width: "100%",
    height: 0,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    borderStyle: "dotted",
    borderRadius: 1,
    position: "absolute",
    left: 0,
  },
  cornerDeleteButton: {
    position: "absolute",
    top: -10,
    left: -10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 3,
  },
  cornerEditButton: {
    position: "absolute",
    top: -10,
    right: -10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#3b82f6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 3,
  },
  cornerSaveButton: {
    position: "absolute",
    bottom: -14,
    right: -14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 4,
  },
  cornerResizeButton: {
    position: "absolute",
    bottom: -10,
    left: -10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f59e0b",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 3,
  },
  cornerResizeDoneButton: {
    position: "absolute",
    bottom: -14,
    left: -14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 4,
  },
  resizeHandle: {
    position: "absolute",
    bottom: -16,
    right: -16,
    width: 48,
    height: 48,
    backgroundColor: "transparent",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    padding: 12,
  },
  resizeHandleInner: {
    width: 14,
    height: 3,
    backgroundColor: "#fff",
    marginBottom: 3,
    borderRadius: 1.5,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.8,
    shadowRadius: 1,
  },
  resizeHandleInner2: {
    width: 7,
    height: 3,
    backgroundColor: "#fff",
    borderRadius: 1.5,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.8,
    shadowRadius: 1,
  },
});
