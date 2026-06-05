import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

// ------------------ TİPLER ------------------
interface Bookmark {
  cuzNo: number;
  suraIndex: number;
  ayahIndex: number;
}

interface MemorizeBookmark {
  suraIndex: number;
  ayahIndex: number;
}

interface QuranState {
  readJuzList: number[];
  lastReadBookmark: Bookmark | null;
  memorizedAyahs: { [suraIndex: string]: number[] };
  hifzRepetitions: { [suraIndex: string]: { [ayahIndex: string]: number } };
  lastMemorizeBookmark: MemorizeBookmark | null;
}

interface QuranContextType {
  quranState: QuranState;
  loading: boolean;

  // Mushaf (Sayfa) State'leri
  currentPage: number;
  savedPage: number | null;
  isLoaded: boolean;

  // Fonksiyonlar
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  setSavedPage: React.Dispatch<React.SetStateAction<number | null>>;
  loadSavedPage: () => Promise<void>;

  toggleJuzRead: (cuzNo: number) => Promise<void>;
  setBookmark: (
    cuzNo: number | null,
    suraIndex: number | null,
    ayahIndex: number | null,
  ) => Promise<void>;
  toggleAyahMemorized: (suraIndex: number, ayahIndex: number) => Promise<void>;
  toggleSuraMemorized: (suraIndex: number, totalAyahs: number) => Promise<void>;
  incrementHifzRepeat: (suraIndex: number, ayahIndex: number) => Promise<void>;
  resetHifzRepeat: (suraIndex: number, ayahIndex: number) => Promise<void>;
  setMemorizeBookmark: (
    suraIndex: number | null,
    ayahIndex: number | null,
  ) => Promise<void>;
}

const DEFAULT_QURAN_STATE: QuranState = {
  readJuzList: [],
  lastReadBookmark: null,
  memorizedAyahs: {},
  hifzRepetitions: {},
  lastMemorizeBookmark: null,
};

// ------------------ CONTEXT ------------------
const QuranContext = createContext<QuranContextType>({
  quranState: DEFAULT_QURAN_STATE,
  loading: true,
  currentPage: 1,
  savedPage: null,
  isLoaded: false,
  setCurrentPage: () => {},
  setSavedPage: () => {},
  loadSavedPage: async () => {},
  toggleJuzRead: async () => {},
  setBookmark: async () => {},
  toggleAyahMemorized: async () => {},
  toggleSuraMemorized: async () => {},
  incrementHifzRepeat: async () => {},
  resetHifzRepeat: async () => {},
  setMemorizeBookmark: async () => {},
});

// ------------------ PROVIDER ------------------
export const QuranProvider = ({ children }: { children: React.ReactNode }) => {
  const [quranState, setQuranState] = useState<QuranState>(DEFAULT_QURAN_STATE);
  const [loading, setLoading] = useState(true);

  // Mushaf (Sayfa Modu) State'leri
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [savedPage, setSavedPage] = useState<number | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // --- BAŞLANGIÇTA VERİLERİ YÜKLE ---
  useEffect(() => {
    const loadQuranData = async () => {
      try {
        // Eski app_settings içindeki verileri kaybetmemek için oradan okuyoruz
        const storedSettings = await AsyncStorage.getItem("app_settings");
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          setQuranState({
            readJuzList: parsed.readJuzList || [],
            lastReadBookmark: parsed.lastReadBookmark || null,
            memorizedAyahs: parsed.memorizedAyahs || {},
            hifzRepetitions: parsed.hifzRepetitions || {},
            lastMemorizeBookmark: parsed.lastMemorizeBookmark || null,
          });
        }
      } catch (e) {
        console.error("Kuran verileri yüklenemedi:", e);
      } finally {
        setLoading(false);
      }
    };
    loadQuranData();
  }, []);

  // --- MUSHAF SAYFA YÜKLEME ---
  const loadSavedPage = async () => {
    try {
      const saved = await AsyncStorage.getItem("mushaf_saved_page");
      if (saved) {
        setCurrentPage(parseInt(saved, 10));
        setSavedPage(parseInt(saved, 10));
      }
    } catch (error) {
      console.error("Kayıtlı sayfa yüklenemedi:", error);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    loadSavedPage();
  }, []);

  // --- DURUM GÜNCELLEME VE KAYDETME YARDIMCISI ---
  const updateQuranState = async (updates: Partial<QuranState>) => {
    setQuranState((prev) => {
      const newState = { ...prev, ...updates };

      // Verileri ana app_settings'e yazıyoruz ki eski yapı bozulmasın
      AsyncStorage.getItem("app_settings").then((stored) => {
        const currentSettings = stored ? JSON.parse(stored) : {};
        const mergedSettings = { ...currentSettings, ...newState };
        AsyncStorage.setItem("app_settings", JSON.stringify(mergedSettings));
      });

      return newState;
    });
  };

  // --- FONKSİYONLAR ---
  const toggleJuzRead = async (cuzNo: number) => {
    const isRead = quranState.readJuzList.includes(cuzNo);
    const newList = isRead
      ? quranState.readJuzList.filter((n) => n !== cuzNo)
      : [...quranState.readJuzList, cuzNo];
    await updateQuranState({ readJuzList: newList });
  };

  const setBookmark = async (
    cuzNo: number | null,
    suraIndex: number | null,
    ayahIndex: number | null,
  ) => {
    const newBookmark =
      cuzNo && suraIndex && ayahIndex ? { cuzNo, suraIndex, ayahIndex } : null;
    await updateQuranState({ lastReadBookmark: newBookmark });
  };

  const toggleAyahMemorized = async (suraIndex: number, ayahIndex: number) => {
    const currentMem = quranState.memorizedAyahs || {};
    const suraMem = currentMem[suraIndex] || [];
    const isMem = suraMem.includes(ayahIndex);
    const newSuraMem = isMem
      ? suraMem.filter((a) => a !== ayahIndex)
      : [...suraMem, ayahIndex];
    await updateQuranState({
      memorizedAyahs: { ...currentMem, [suraIndex]: newSuraMem },
    });
  };

  const toggleSuraMemorized = async (suraIndex: number, totalAyahs: number) => {
    const currentMem = quranState.memorizedAyahs || {};
    const suraMem = currentMem[suraIndex] || [];
    const isFullyMemorized = suraMem.length === totalAyahs;
    const newSuraMem = isFullyMemorized
      ? []
      : Array.from({ length: totalAyahs }, (_, i) => i + 1);
    await updateQuranState({
      memorizedAyahs: { ...currentMem, [suraIndex]: newSuraMem },
    });
  };

  const incrementHifzRepeat = async (suraIndex: number, ayahIndex: number) => {
    const currentRepetitions = quranState.hifzRepetitions || {};
    const suraRepetitions = currentRepetitions[suraIndex] || {};
    const nextCount = (suraRepetitions[ayahIndex] || 0) + 1;

    await updateQuranState({
      hifzRepetitions: {
        ...currentRepetitions,
        [suraIndex]: {
          ...suraRepetitions,
          [ayahIndex]: nextCount,
        },
      },
      lastMemorizeBookmark: { suraIndex, ayahIndex },
    });
  };

  const resetHifzRepeat = async (suraIndex: number, ayahIndex: number) => {
    const currentRepetitions = quranState.hifzRepetitions || {};
    const suraRepetitions = { ...(currentRepetitions[suraIndex] || {}) };
    delete suraRepetitions[ayahIndex];

    await updateQuranState({
      hifzRepetitions: {
        ...currentRepetitions,
        [suraIndex]: suraRepetitions,
      },
    });
  };

  const setMemorizeBookmark = async (
    suraIndex: number | null,
    ayahIndex: number | null,
  ) => {
    const newBookmark =
      suraIndex && ayahIndex ? { suraIndex, ayahIndex } : null;
    await updateQuranState({ lastMemorizeBookmark: newBookmark });
  };

  return (
    <QuranContext.Provider
      value={{
        quranState,
        loading,
        currentPage,
        savedPage,
        isLoaded,
        setCurrentPage,
        setSavedPage,
        loadSavedPage,
        toggleJuzRead,
        setBookmark,
        toggleAyahMemorized,
        toggleSuraMemorized,
        incrementHifzRepeat,
        resetHifzRepeat,
        setMemorizeBookmark,
      }}
    >
      {children}
    </QuranContext.Provider>
  );
};

export const useQuran = () => useContext(QuranContext);
