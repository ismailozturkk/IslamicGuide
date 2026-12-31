import { getAyahAudioUrl, QuranAudioReciter } from "@/data/quran-audio";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import { useSettings } from "@/context/SettingsContext";
import * as FileSystem from "expo-file-system/legacy";
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import Toast from "react-native-toast-message";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type PlaybackStatus = "idle" | "loading" | "playing" | "paused";
type QuranAudioSource = "recitation" | "translation";
export type QuranAudioOrigin =
  | { screen: "sura" }
  | { screen: "juz"; cuzNo: number }
  | { screen: "mushaf"; pageIndex: number };

export interface QuranAudioTrack {
  suraIndex: number;
  ayahIndex: number;
  suraName: string;
  source: QuranAudioSource;
  reciter?: QuranAudioReciter;
  text?: string;
  origin?: QuranAudioOrigin;
}

interface PlayAyahOptions {
  suraIndex: number;
  ayahIndex: number;
  continuous?: boolean;
  origin?: QuranAudioOrigin;
}

interface PlayTranslationOptions extends PlayAyahOptions {
  text: string;
}

interface QuranAudioPlayerContextType {
  currentTrack: QuranAudioTrack | null;
  status: PlaybackStatus;
  rate: number;
  playAyah: (options: PlayAyahOptions) => Promise<void>;
  playTranslation: (options: PlayTranslationOptions) => Promise<void>;
  registerTranslations: (
    suraIndex: number,
    translations: { ayahIndex: number; text: string | null | undefined }[],
  ) => void;
  togglePlayback: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  closePlayer: () => Promise<void>;
  cycleRate: () => Promise<void>;
  focusRequestId: number;
  requestFocusCurrentTrack: () => void;
}

const QuranAudioPlayerContext = createContext<QuranAudioPlayerContextType>({
  currentTrack: null,
  status: "idle",
  rate: 1,
  playAyah: async () => {},
  playTranslation: async () => {},
  registerTranslations: () => {},
  togglePlayback: async () => {},
  playNext: async () => {},
  playPrevious: async () => {},
  closePlayer: async () => {},
  cycleRate: async () => {},
  focusRequestId: 0,
  requestFocusCurrentTrack: () => {},
});

/** Ses bu sürede yüklenmezse bağlantı hatası gösterilir. */
const LOAD_TIMEOUT_MS = 20000;

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const getSuraInfo = (suraIndex: number) =>
  quranInfo.sura.find((sura) => sura.index === suraIndex);

const getTranslationLanguage = (translationId: string) => {
  if (translationId.includes("saheeh") || translationId.includes("yusuf")) {
    return "en-US";
  }
  if (translationId.startsWith("fr.")) return "fr-FR";
  if (translationId.startsWith("ar.")) return "ar-SA";
  return "tr-TR";
};

export const QuranAudioPlayerProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { settingsState } = useSettings();
  const soundRef = useRef<AudioPlayer | null>(null);
  const soundSubRef = useRef<{ remove?: () => void } | null>(null);
  const continuousRef = useRef(false);
  const currentTrackRef = useRef<QuranAudioTrack | null>(null);
  const rateRef = useRef(1);
  const translationRegistryRef = useRef<Record<string, string>>({});
  const speechPausedWithStopRef = useRef(false);
  const speechSessionRef = useRef(0);
  const playSessionRef = useRef(0);
  // Kullanıcı mı duraklattı, yoksa ses arabelleğe mi alınıyor?
  const userPausedRef = useRef(false);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [currentTrack, setCurrentTrack] = useState<QuranAudioTrack | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [rate, setRate] = useState(1);
  const [focusRequestId, setFocusRequestId] = useState(0);

  // FILE CACHE REFS (player preloading removed — caused native audio session conflicts)
  const isPreloadingRef = useRef(false);
  const AUDIO_CACHE_DIR = `${FileSystem.documentDirectory}quran_audio/`;

  const ensureAudioDir = async () => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(AUDIO_CACHE_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(AUDIO_CACHE_DIR, { intermediates: true });
      }
    } catch (e) {}
  };

  useEffect(() => {
    ensureAudioDir();
  }, []);

  const getAudioUri = async (reciter: QuranAudioReciter, suraIndex: number, ayahIndex: number) => {
    await ensureAudioDir();
    const remoteUrl = getAyahAudioUrl(reciter, suraIndex, ayahIndex);
    const fileName = `${reciter}_${suraIndex}_${ayahIndex}.mp3`;
    const localUri = `${AUDIO_CACHE_DIR}${fileName}`;
    
    try {
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      if (fileInfo.exists) {
        return localUri;
      }
      return remoteUrl;
    } catch {
      return remoteUrl;
    }
  };

  // Only caches the audio file — no player creation (pre-creating players caused
  // native audio session conflicts that silenced subsequent playback).
  const preloadTrackAudio = async (track: QuranAudioTrack) => {
    if (isPreloadingRef.current) return;
    isPreloadingRef.current = true;
    try {
      await ensureAudioDir();
      const reciter = track.reciter ?? settingsState.quranAudioReciter;
      const remoteUrl = getAyahAudioUrl(reciter, track.suraIndex, track.ayahIndex);
      const fileName = `${reciter}_${track.suraIndex}_${track.ayahIndex}.mp3`;
      const localUri = `${AUDIO_CACHE_DIR}${fileName}`;
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      if (!fileInfo.exists) {
        // Önce geçici dosyaya indir: yarım kalan indirme ya da 404 sayfası
        // kalıcı olarak "ayet sesi" diye önbelleğe girmesin.
        const tempUri = `${localUri}.part`;
        const { status: httpStatus } = await FileSystem.downloadAsync(remoteUrl, tempUri);
        if (httpStatus === 200) {
          await FileSystem.moveAsync({ from: tempUri, to: localUri });
        } else {
          await FileSystem.deleteAsync(tempUri, { idempotent: true });
        }
      }
    } catch (e) {
      // Preload failure is non-critical; playback will fall back to remote URL.
    } finally {
      isPreloadingRef.current = false;
    }
  };

  const clearLoadTimeout = useCallback(() => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    loadTimeoutRef.current = null;
  }, []);

  const unloadCurrentSound = useCallback(async () => {
    clearLoadTimeout();
    soundSubRef.current?.remove?.();
    soundSubRef.current = null;
    const sound = soundRef.current;
    soundRef.current = null;
    if (!sound) return;
    // muted = true silences the native buffer immediately without deactivating
    // the audio session (unlike pause(), which can cause the session to drop
    // and prevent the next player from producing sound on iOS/Android).
    try { sound.muted = true; } catch {}
    sound.remove();
  }, [clearLoadTimeout]);

  const buildTrack = useCallback(
    (
      suraIndex: number,
      ayahIndex: number,
      source: QuranAudioSource = "recitation",
      text?: string,
      origin?: QuranAudioOrigin,
      reciter?: QuranAudioReciter,
    ): QuranAudioTrack | null => {
      const sura = getSuraInfo(suraIndex);
      if (!sura || ayahIndex < 1 || ayahIndex > sura.verseCount) return null;

      return {
        suraIndex,
        ayahIndex,
        suraName: sura.turkishName,
        source,
        reciter,
        text,
        origin,
      };
    },
    [],
  );

  const getRegisteredTranslation = useCallback(
    (suraIndex: number, ayahIndex: number) =>
      translationRegistryRef.current[`${suraIndex}:${ayahIndex}`],
    [],
  );

  const registerTranslations = useCallback(
    (
      suraIndex: number,
      translations: { ayahIndex: number; text: string | null | undefined }[],
    ) => {
      translations.forEach(({ ayahIndex, text }) => {
        if (!text?.trim()) return;
        translationRegistryRef.current[`${suraIndex}:${ayahIndex}`] = text;
      });
    },
    [],
  );

  const playTrack = useCallback(
    async (track: QuranAudioTrack, continuous: boolean) => {
      // Each call gets a unique session. Any previous in-flight call will see
      // its session is stale and bail out, preventing overlapping audio.
      const session = ++playSessionRef.current;
      speechSessionRef.current += 1; // çalan meal seslendirmesinin olaylarını yok say
      userPausedRef.current = false;
      const activeReciter = track.reciter ?? settingsState.quranAudioReciter;
      const resolvedTrack: QuranAudioTrack = { ...track, reciter: activeReciter };

      continuousRef.current = continuous;
      currentTrackRef.current = resolvedTrack;
      setCurrentTrack(resolvedTrack);
      setStatus("loading");

      try {
        await unloadCurrentSound();
        await Speech.stop().catch(() => {});

        if (playSessionRef.current !== session) return;

        const uri = await getAudioUri(activeReciter, resolvedTrack.suraIndex, resolvedTrack.ayahIndex);

        // A newer call may have started while we awaited the URI
        if (playSessionRef.current !== session) return;

        const playerToPlay = createAudioPlayer({ uri });
        playerToPlay.setPlaybackRate(rateRef.current);
        playerToPlay.play();
        soundRef.current = playerToPlay;
        // Ses yüklenince "playing" olur. İnternet yoksa oynatıcı hata olayı
        // yayınlamadan sessiz kalabildiği için süre sınırı konur.
        clearLoadTimeout();
        loadTimeoutRef.current = setTimeout(() => {
          if (playSessionRef.current !== session) return;
          unloadCurrentSound().catch(() => {});
          setStatus("idle");
          Toast.show({
            type: "error",
            text1: "Ses yüklenemedi",
            text2: "İnternet bağlantınızı kontrol edip tekrar deneyin.",
          });
        }, LOAD_TIMEOUT_MS);

        // Kick off preload for the next track
        if (continuous) {
          const nextAyahIndex = resolvedTrack.ayahIndex + 1;
          const sura = getSuraInfo(resolvedTrack.suraIndex);
          if (sura && nextAyahIndex <= sura.verseCount) {
            const nTrack = buildTrack(resolvedTrack.suraIndex, nextAyahIndex, resolvedTrack.source, undefined, resolvedTrack.origin, activeReciter);
            if (nTrack) preloadTrackAudio(nTrack);
          } else if (resolvedTrack.suraIndex < 114) {
            const nTrack = buildTrack(resolvedTrack.suraIndex + 1, 1, resolvedTrack.source, undefined, resolvedTrack.origin, activeReciter);
            if (nTrack) preloadTrackAudio(nTrack);
          }
        }

        soundSubRef.current = playerToPlay.addListener("playbackStatusUpdate", (playbackStatus) => {
          // Ignore callbacks from a replaced player
          if (playSessionRef.current !== session) return;
          if (!playbackStatus.isLoaded) return;
          clearLoadTimeout();

          if (playbackStatus.playing) {
            setStatus("playing");
          } else if (!playbackStatus.didJustFinish) {
            setStatus(
              playbackStatus.isBuffering && !userPausedRef.current
                ? "loading"
                : "paused",
            );
          }

          if (playbackStatus.didJustFinish) {
            const activeTrack = currentTrackRef.current;
            if (!activeTrack || !continuousRef.current) {
              unloadCurrentSound().catch(() => {});
              setStatus("idle");
              return;
            }

            const sura = getSuraInfo(activeTrack.suraIndex);
            const nextAyahIndex = activeTrack.ayahIndex + 1;
            let nextTrack: QuranAudioTrack | null = null;

            if (sura && nextAyahIndex <= sura.verseCount) {
              nextTrack = buildTrack(activeTrack.suraIndex, nextAyahIndex, activeTrack.source, undefined, activeTrack.origin, activeTrack.reciter);
            } else if (activeTrack.suraIndex < 114) {
              nextTrack = buildTrack(activeTrack.suraIndex + 1, 1, activeTrack.source, undefined, activeTrack.origin, activeTrack.reciter);
            }

            if (!nextTrack) {
              unloadCurrentSound().catch(() => {});
              setStatus("idle");
              return;
            }

            setTimeout(() => {
              playTrack(nextTrack!, true).catch(() => setStatus("idle"));
            }, 10);
          }
        });
      } catch (error) {
        if (playSessionRef.current !== session) return;
        console.warn("Ayet sesi çalınamadı:", error);
        setStatus("idle");
      }
    },
    [buildTrack, clearLoadTimeout, settingsState.quranAudioReciter, unloadCurrentSound],
  );

  // Reciter değiştiğinde aktif tilavet parçasını yeni kari ile yeniden yükle
  const prevReciterRef = useRef(settingsState.quranAudioReciter);
  useEffect(() => {
    if (prevReciterRef.current === settingsState.quranAudioReciter) return;
    prevReciterRef.current = settingsState.quranAudioReciter;
    const active = currentTrackRef.current;
    if (active && active.source === "recitation" && (status === "playing" || status === "loading")) {
      playTrack({ ...active, reciter: settingsState.quranAudioReciter }, continuousRef.current).catch(() => {});
    }
  }, [settingsState.quranAudioReciter, status, playTrack]);

  const playSpeechTrack = useCallback(
    async (track: QuranAudioTrack, continuous: boolean) => {
      if (!track.text?.trim()) return;

      continuousRef.current = continuous;
      speechPausedWithStopRef.current = false;
      currentTrackRef.current = track;
      setCurrentTrack(track);
      setStatus("loading");

      try {
        const speechSession = speechSessionRef.current + 1;
        speechSessionRef.current = speechSession;
        playSessionRef.current += 1; // yüklenmekte olan tilaveti iptal et
        await unloadCurrentSound();
        await Speech.stop().catch(() => {});
        if (speechSessionRef.current !== speechSession) return;

        Speech.speak(track.text, {
          language: getTranslationLanguage(settingsState.quranTranslation),
          rate: rateRef.current,
          onStart: () => {
            if (speechSessionRef.current === speechSession) {
              setStatus("playing");
            }
          },
          onStopped: () => {
            if (
              speechSessionRef.current === speechSession &&
              !speechPausedWithStopRef.current
            ) {
              setStatus("idle");
            }
          },
          onError: () => {
            if (speechSessionRef.current === speechSession) {
              setStatus("idle");
            }
          },
          onDone: () => {
            if (speechSessionRef.current !== speechSession) return;

            const activeTrack = currentTrackRef.current;
            if (
              !activeTrack ||
              activeTrack.source !== "translation" ||
              !continuousRef.current
            ) {
              setStatus("idle");
              return;
            }

            const nextAyahIndex = activeTrack.ayahIndex + 1;
            const nextText = getRegisteredTranslation(
              activeTrack.suraIndex,
              nextAyahIndex,
            );
            const nextTrack = nextText
              ? buildTrack(
                  activeTrack.suraIndex,
                  nextAyahIndex,
                  "translation",
                  nextText,
                  activeTrack.origin,
                )
              : null;

            if (nextTrack) {
              setTimeout(() => {
                playSpeechTrack(nextTrack, true).catch(() =>
                  setStatus("idle"),
                );
              }, 160);
            } else {
              setStatus("idle");
            }
          },
        });
      } catch (error) {
        console.warn("Meal sesi çalınamadı:", error);
        setStatus("idle");
      }
    },
    [
      buildTrack,
      getRegisteredTranslation,
      settingsState.quranTranslation,
      unloadCurrentSound,
    ],
  );

  const playAyah = useCallback(
    async ({ suraIndex, ayahIndex, continuous, origin }: PlayAyahOptions) => {
      const track = buildTrack(
        suraIndex,
        ayahIndex,
        "recitation",
        undefined,
        origin,
        settingsState.quranAudioReciter,
      );
      if (!track) return;

      const activeTrack = currentTrackRef.current;
      const isSameTrack =
        activeTrack?.source === "recitation" &&
        activeTrack?.suraIndex === suraIndex &&
        activeTrack?.ayahIndex === ayahIndex &&
        activeTrack?.reciter === settingsState.quranAudioReciter;

      if (isSameTrack && status === "playing") {
        userPausedRef.current = true;
        soundRef.current?.pause();
        setStatus("paused");
        return;
      }

      if (isSameTrack && status === "paused") {
        userPausedRef.current = false;
        soundRef.current?.play();
        setStatus("playing");
        return;
      }

      await playTrack(track, continuous ?? settingsState.quranAudioContinuous);
    },
    [
      buildTrack,
      playTrack,
      settingsState.quranAudioContinuous,
      settingsState.quranAudioReciter,
      status,
    ],
  );

  const playTranslation = useCallback(
    async ({
      suraIndex,
      ayahIndex,
      text,
      continuous,
      origin,
    }: PlayTranslationOptions) => {
      const track = buildTrack(suraIndex, ayahIndex, "translation", text, origin);
      if (!track) return;

      translationRegistryRef.current[`${suraIndex}:${ayahIndex}`] = text;

      const activeTrack = currentTrackRef.current;
      const isSameTrack =
        activeTrack?.source === "translation" &&
        activeTrack.suraIndex === suraIndex &&
        activeTrack.ayahIndex === ayahIndex;

      if (isSameTrack && status === "playing") {
        try {
          await Speech.pause();
          speechPausedWithStopRef.current = false;
        } catch {
          await Speech.stop().catch(() => {});
          speechPausedWithStopRef.current = true;
        }
        setStatus("paused");
        return;
      }

      if (isSameTrack && status === "paused") {
        if (speechPausedWithStopRef.current) {
          await playSpeechTrack(track, continuousRef.current);
        } else {
          await Speech.resume().catch(() => playSpeechTrack(track, continuousRef.current));
          setStatus("playing");
        }
        return;
      }

      await playSpeechTrack(
        track,
        continuous ?? settingsState.quranAudioContinuous,
      );
    },
    [
      buildTrack,
      playSpeechTrack,
      settingsState.quranAudioContinuous,
      status,
    ],
  );

  const togglePlayback = useCallback(async () => {
    const activeTrack = currentTrackRef.current;

    if (activeTrack?.source === "translation") {
      if (status === "playing") {
        try {
          await Speech.pause();
          speechPausedWithStopRef.current = false;
        } catch {
          await Speech.stop().catch(() => {});
          speechPausedWithStopRef.current = true;
        }
        setStatus("paused");
      } else if (activeTrack.text) {
        // "idle" = meal bitti: baştan oku.
        if (speechPausedWithStopRef.current || status === "idle") {
          await playSpeechTrack(activeTrack, continuousRef.current);
        } else {
          await Speech.resume().catch(() =>
            playSpeechTrack(activeTrack, continuousRef.current),
          );
          setStatus("playing");
        }
      }
      return;
    }

    const sound = soundRef.current;
    if (!sound) {
      // Ayet bitince ses serbest bırakılır; oynat tuşu aynı ayeti baştan çalar.
      if (activeTrack && status === "idle") {
        await playTrack(activeTrack, continuousRef.current);
      }
      return;
    }

    if (status === "playing" || status === "loading") {
      userPausedRef.current = true;
      clearLoadTimeout();
      sound.pause();
      setStatus("paused");
    } else {
      userPausedRef.current = false;
      sound.play();
      setStatus("playing");
    }
  }, [clearLoadTimeout, playSpeechTrack, playTrack, status]);

  const playNext = useCallback(async () => {
    const activeTrack = currentTrackRef.current;
    if (!activeTrack) return;

    const sura = getSuraInfo(activeTrack.suraIndex);
    if (!sura) return;

    let nextTrack: QuranAudioTrack | null = null;

    if (activeTrack.source === "translation") {
      const nextText = getRegisteredTranslation(
        activeTrack.suraIndex,
        activeTrack.ayahIndex + 1,
      );
      nextTrack = nextText
        ? buildTrack(
            activeTrack.suraIndex,
            activeTrack.ayahIndex + 1,
            "translation",
            nextText,
            activeTrack.origin,
          )
        : null;
      if (nextTrack) await playSpeechTrack(nextTrack, continuousRef.current);
      return;
    }

    nextTrack = buildTrack(
      activeTrack.suraIndex,
      activeTrack.ayahIndex + 1,
      "recitation",
      undefined,
      activeTrack.origin,
    );
    if (!nextTrack && activeTrack.suraIndex < 114) {
      nextTrack = buildTrack(
        activeTrack.suraIndex + 1,
        1,
        "recitation",
        undefined,
        activeTrack.origin,
      );
    }

    if (nextTrack) {
      await playTrack(nextTrack, continuousRef.current);
    }
  }, [buildTrack, getRegisteredTranslation, playSpeechTrack, playTrack]);

  const playPrevious = useCallback(async () => {
    const activeTrack = currentTrackRef.current;
    if (!activeTrack) return;

    let previousTrack: QuranAudioTrack | null = null;

    if (activeTrack.source === "translation") {
      const previousText = getRegisteredTranslation(
        activeTrack.suraIndex,
        activeTrack.ayahIndex - 1,
      );
      previousTrack = previousText
        ? buildTrack(
            activeTrack.suraIndex,
            activeTrack.ayahIndex - 1,
            "translation",
            previousText,
            activeTrack.origin,
          )
        : null;
      if (previousTrack) {
        await playSpeechTrack(previousTrack, continuousRef.current);
      }
      return;
    }

    previousTrack = buildTrack(
      activeTrack.suraIndex,
      activeTrack.ayahIndex - 1,
      "recitation",
      undefined,
      activeTrack.origin,
    );

    if (!previousTrack && activeTrack.suraIndex > 1) {
      const previousSura = getSuraInfo(activeTrack.suraIndex - 1);
      if (previousSura) {
        previousTrack = buildTrack(
          previousSura.index,
          previousSura.verseCount,
          "recitation",
          undefined,
          activeTrack.origin,
        );
      }
    }

    if (previousTrack) {
      await playTrack(previousTrack, continuousRef.current);
    }
  }, [buildTrack, getRegisteredTranslation, playSpeechTrack, playTrack]);

  const closePlayer = useCallback(async () => {
    playSessionRef.current += 1; // cancel any in-flight playTrack
    continuousRef.current = false;
    currentTrackRef.current = null;
    speechPausedWithStopRef.current = false;
    speechSessionRef.current += 1;
    await unloadCurrentSound();
    await Speech.stop().catch(() => {});
    setCurrentTrack(null);
    setStatus("idle");
  }, [unloadCurrentSound]);

  const cycleRate = useCallback(async () => {
    const currentIndex = PLAYBACK_RATES.indexOf(rateRef.current);
    const nextRate =
      PLAYBACK_RATES[(currentIndex + 1) % PLAYBACK_RATES.length] ?? 1;

    rateRef.current = nextRate;
    setRate(nextRate);

    const activeTrack = currentTrackRef.current;
    if (activeTrack?.source === "translation" && activeTrack.text) {
      await playSpeechTrack(activeTrack, continuousRef.current);
      return;
    }

    soundRef.current?.setPlaybackRate(nextRate);
  }, [playSpeechTrack]);

  const requestFocusCurrentTrack = useCallback(() => {
    setFocusRequestId((prev) => prev + 1);
  }, []);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'duckOthers',
    }).catch(() => {});

    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
      soundSubRef.current?.remove?.();
      soundSubRef.current = null;
      soundRef.current?.pause();
      soundRef.current?.remove();
      soundRef.current = null;
      Speech.stop().catch(() => {});
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      currentTrack,
      status,
      rate,
      playAyah,
      playTranslation,
      registerTranslations,
      togglePlayback,
      playNext,
      playPrevious,
      closePlayer,
      cycleRate,
      focusRequestId,
      requestFocusCurrentTrack,
    }),
    [
      currentTrack,
      status,
      rate,
      playAyah,
      playTranslation,
      registerTranslations,
      togglePlayback,
      playNext,
      playPrevious,
      closePlayer,
      cycleRate,
      focusRequestId,
      requestFocusCurrentTrack,
    ],
  );

  return (
    <QuranAudioPlayerContext.Provider value={contextValue}>
      {children}
    </QuranAudioPlayerContext.Provider>
  );
};

export const useQuranAudioPlayer = () => useContext(QuranAudioPlayerContext);
