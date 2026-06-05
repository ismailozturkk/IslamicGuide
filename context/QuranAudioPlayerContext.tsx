import { getAyahAudioUrl, QuranAudioReciter } from "@/app/data/quran-audio";
import quranInfo from "@/json/quran/core/QuranInfo.json";
import { useSettings } from "@/context/SettingsContext";
import * as FileSystem from "expo-file-system/legacy";
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  const continuousRef = useRef(false);
  const currentTrackRef = useRef<QuranAudioTrack | null>(null);
  const rateRef = useRef(1);
  const translationRegistryRef = useRef<Record<string, string>>({});
  const speechPausedWithStopRef = useRef(false);
  const speechSessionRef = useRef(0);
  const playSessionRef = useRef(0);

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
      const remoteUrl = getAyahAudioUrl(settingsState.quranAudioReciter, track.suraIndex, track.ayahIndex);
      const fileName = `${settingsState.quranAudioReciter}_${track.suraIndex}_${track.ayahIndex}.mp3`;
      const localUri = `${AUDIO_CACHE_DIR}${fileName}`;
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      if (!fileInfo.exists) {
        await FileSystem.downloadAsync(remoteUrl, localUri);
      }
    } catch (e) {
      // Preload failure is non-critical; playback will fall back to remote URL.
    } finally {
      isPreloadingRef.current = false;
    }
  };

  const unloadCurrentSound = useCallback(async () => {
    const sound = soundRef.current;
    soundRef.current = null;
    if (!sound) return;
    // muted = true silences the native buffer immediately without deactivating
    // the audio session (unlike pause(), which can cause the session to drop
    // and prevent the next player from producing sound on iOS/Android).
    try { sound.muted = true; } catch {}
    sound.remove();
  }, []);

  const buildTrack = useCallback(
    (
      suraIndex: number,
      ayahIndex: number,
      source: QuranAudioSource = "recitation",
      text?: string,
      origin?: QuranAudioOrigin,
    ): QuranAudioTrack | null => {
      const sura = getSuraInfo(suraIndex);
      if (!sura || ayahIndex < 1 || ayahIndex > sura.verseCount) return null;

      return {
        suraIndex,
        ayahIndex,
        suraName: sura.turkishName,
        source,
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

      continuousRef.current = continuous;
      currentTrackRef.current = track;
      setCurrentTrack(track);
      setStatus("loading");

      try {
        await unloadCurrentSound();
        await Speech.stop().catch(() => {});

        if (playSessionRef.current !== session) return;

        const uri = await getAudioUri(settingsState.quranAudioReciter, track.suraIndex, track.ayahIndex);

        // A newer call may have started while we awaited the URI
        if (playSessionRef.current !== session) return;

        const playerToPlay = createAudioPlayer({ uri });
        playerToPlay.setPlaybackRate(rateRef.current);
        playerToPlay.play();
        soundRef.current = playerToPlay;
        setStatus("playing");

        // Kick off preload for the next track
        if (continuous) {
          const nextAyahIndex = track.ayahIndex + 1;
          const sura = getSuraInfo(track.suraIndex);
          if (sura && nextAyahIndex <= sura.verseCount) {
            const nTrack = buildTrack(track.suraIndex, nextAyahIndex, track.source, track.text, track.origin);
            if (nTrack) preloadTrackAudio(nTrack);
          } else if (track.suraIndex < 114) {
            const nTrack = buildTrack(track.suraIndex + 1, 1, track.source, undefined, track.origin);
            if (nTrack) preloadTrackAudio(nTrack);
          }
        }

        playerToPlay.addListener("playbackStatusUpdate", (playbackStatus) => {
          // Ignore callbacks from a replaced player
          if (playSessionRef.current !== session) return;
          if (!playbackStatus.isLoaded) return;

          if (playbackStatus.playing) {
            setStatus("playing");
          } else if (!playbackStatus.didJustFinish) {
            setStatus("paused");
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
              nextTrack = buildTrack(activeTrack.suraIndex, nextAyahIndex, activeTrack.source, activeTrack.text, activeTrack.origin);
            } else if (activeTrack.suraIndex < 114) {
              nextTrack = buildTrack(activeTrack.suraIndex + 1, 1, activeTrack.source, undefined, activeTrack.origin);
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
    [buildTrack, settingsState.quranAudioReciter, unloadCurrentSound],
  );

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
        await unloadCurrentSound();
        await Speech.stop().catch(() => {});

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
      const track = buildTrack(suraIndex, ayahIndex, "recitation", undefined, origin);
      if (!track) return;

      const activeTrack = currentTrackRef.current;
      const isSameTrack =
        activeTrack?.source === "recitation" &&
        activeTrack?.suraIndex === suraIndex &&
        activeTrack?.ayahIndex === ayahIndex;

      if (isSameTrack && status === "playing") {
        soundRef.current?.pause();
        setStatus("paused");
        return;
      }

      if (isSameTrack && status === "paused") {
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
        if (speechPausedWithStopRef.current) {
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
    if (!sound) return;

    if (status === "playing") {
      sound.pause();
      setStatus("paused");
    } else {
      sound.play();
      setStatus("playing");
    }
  }, [playSpeechTrack, status]);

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
      soundRef.current?.pause();
      soundRef.current?.remove();
      soundRef.current = null;
      Speech.stop().catch(() => {});
    };
  }, []);

  return (
    <QuranAudioPlayerContext.Provider
      value={{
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
      }}
    >
      {children}
    </QuranAudioPlayerContext.Provider>
  );
};

export const useQuranAudioPlayer = () => useContext(QuranAudioPlayerContext);
