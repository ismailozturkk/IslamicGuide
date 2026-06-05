export default function QuranAudioData() {
  return null;
}

export type QuranAudioReciter =
  | "Alafasy_128kbps"
  | "Abdurrahmaan_As-Sudais_192kbps"
  | "Husary_128kbps"
  | "Abu_Bakr_Ash-Shaatree_128kbps"
  | "Muhammad_Ayyoub_128kbps";

export const DEFAULT_QURAN_AUDIO_RECITER: QuranAudioReciter =
  "Alafasy_128kbps";

export const QURAN_AUDIO_RECITERS: {
  id: QuranAudioReciter;
  label: string;
  bitrate: string;
}[] = [
  {
    id: "Alafasy_128kbps",
    label: "Mishary Alafasy",
    bitrate: "128 kbps",
  },
  {
    id: "Abdurrahmaan_As-Sudais_192kbps",
    label: "Abdurrahman As-Sudais",
    bitrate: "192 kbps",
  },
  {
    id: "Husary_128kbps",
    label: "Mahmoud Khalil Al-Husary",
    bitrate: "128 kbps",
  },
  {
    id: "Abu_Bakr_Ash-Shaatree_128kbps",
    label: "Abu Bakr Ash-Shaatree",
    bitrate: "128 kbps",
  },
  {
    id: "Muhammad_Ayyoub_128kbps",
    label: "Muhammad Ayyoub",
    bitrate: "128 kbps",
  },
];

export const getAyahAudioUrl = (
  reciter: QuranAudioReciter,
  suraIndex: string | number,
  ayahIndex: string | number,
) => {
  const sura = String(suraIndex).padStart(3, "0");
  const ayah = String(ayahIndex).padStart(3, "0");
  return `https://everyayah.com/data/${reciter}/${sura}${ayah}.mp3`;
};

