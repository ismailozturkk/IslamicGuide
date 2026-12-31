import AssistantSheet, { AyahInfo } from "@/components/AssistantSheet";
import IconSymbol from "@/components/IconSymbol";
import { useUserContent } from "@/context/UserContentContext";
import { useTheme } from "@/hooks/useTheme";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type DailyVerseItem = {
  suraIndex: number;
  ayahIndex: number;
  suraName: string;
  revelationPlace: string;
  arabicText: string;
  translation: string;
};

const DAILY_VERSES: DailyVerseItem[] = [
  {
    suraIndex: 1,
    ayahIndex: 5,
    suraName: "Fâtiha",
    revelationPlace: "Mekke",
    arabicText: `إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ`,
    translation: `Ancak Sana kulluk eder ve yalnız Senden yardım dileriz.`,
  },
  {
    suraIndex: 2,
    ayahIndex: 45,
    suraName: "Bakara",
    revelationPlace: "Medine",
    arabicText: `وَٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى ٱلْخَـٰشِعِينَ`,
    translation: `Sabır ve namazla Allah'a sığınıp yardım isteyin; Rablerine kavuşacaklarını ve Ona döneceklerini umanlar ve huşu duyanlardan başkasına namaz elbette ağır gelir.`,
  },
  {
    suraIndex: 2,
    ayahIndex: 152,
    suraName: "Bakara",
    revelationPlace: "Medine",
    arabicText: `فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ`,
    translation: `Artık Beni anın, Ben de sizi anayım; Bana şükredin, nankörlük etmeyin.`,
  },
  {
    suraIndex: 2,
    ayahIndex: 153,
    suraName: "Bakara",
    revelationPlace: "Medine",
    arabicText: `يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ إِنَّ ٱللَّهَ مَعَ ٱلصَّـٰبِرِينَ`,
    translation: `Ey İnananlar! Sabır ve namazla yardım dileyin. Allah, muhakkak ki sabredenlerle beraberdir.`,
  },
  {
    suraIndex: 2,
    ayahIndex: 186,
    suraName: "Bakara",
    revelationPlace: "Medine",
    arabicText: `وَإِذَا سَأَلَكَ عِبَادِى عَنِّى فَإِنِّى قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ ٱلدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا۟ لِى وَلْيُؤْمِنُوا۟ بِى لَعَلَّهُمْ يَرْشُدُونَ`,
    translation: `Kullarım sana Beni sorarlarsa, bilsinler ki Ben, şüphesiz onlara yakınım. Benden isteyenin, dua ettiğinde duasını kabul ederim. Artık onlar da davetimi kabul edip Bana inansınlar ki doğru yolda yürüyenlerden olsunlar.`,
  },
  {
    suraIndex: 3,
    ayahIndex: 139,
    suraName: "Âl-i İmrân",
    revelationPlace: "Medine",
    arabicText: `وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ`,
    translation: `Gevşemeyin, üzülmeyin, inanmışsanız, mutlaka siz en üstünsünüzdür.`,
  },
  {
    suraIndex: 9,
    ayahIndex: 51,
    suraName: "Tevbe",
    revelationPlace: "Medine",
    arabicText: `قُل لَّن يُصِيبَنَآ إِلَّا مَا كَتَبَ ٱللَّهُ لَنَا هُوَ مَوْلَىٰنَا ۚ وَعَلَى ٱللَّهِ فَلْيَتَوَكَّلِ ٱلْمُؤْمِنُونَ`,
    translation: `De ki: "Allah'ın bize yazdığından başkası başımıza gelmez. O bizim Mevlamızdır, inananlar Allah'a güvensin."`,
  },
  {
    suraIndex: 10,
    ayahIndex: 57,
    suraName: "Yunus",
    revelationPlace: "Mekke",
    arabicText: `يَـٰٓأَيُّهَا ٱلنَّاسُ قَدْ جَآءَتْكُم مَّوْعِظَةٌ مِّن رَّبِّكُمْ وَشِفَآءٌ لِّمَا فِى ٱلصُّدُورِ وَهُدًى وَرَحْمَةٌ لِّلْمُؤْمِنِينَ`,
    translation: `Ey insanlar! Rabbinizden size bir öğüt ve kalblerde olana şifa, inananlara doğruyu gösteren bir rehber ve rahmet gelmiştir.`,
  },
  {
    suraIndex: 12,
    ayahIndex: 86,
    suraName: "Yusuf",
    revelationPlace: "Mekke",
    arabicText: `قَالَ إِنَّمَآ أَشْكُوا۟ بَثِّى وَحُزْنِىٓ إِلَى ٱللَّهِ وَأَعْلَمُ مِنَ ٱللَّهِ مَا لَا تَعْلَمُونَ`,
    translation: `Yakup: "Ben üzüntü ve tasamı yalnız Allah'a açarım. Allah katından, sizin bilmediklerinizi bilirim" dedi.`,
  },
  {
    suraIndex: 13,
    ayahIndex: 28,
    suraName: "Ra‘d",
    revelationPlace: "Medine",
    arabicText: `ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ`,
    translation: `Onlar inanmışlar, kalbleri Allah'ı anmakla huzura kavuşmuştur. Dikkat edin, kalbler ancak Allah'ı anmakla huzura kavuşur.`,
  },
  {
    suraIndex: 14,
    ayahIndex: 7,
    suraName: "İbrâhim",
    revelationPlace: "Mekke",
    arabicText: `وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِى لَشَدِيدٌ`,
    translation: `Rabbiniz: "Şükrederseniz and olsun ki, size karşılığını artıracağım; nankörlük ederseniz bilin ki azabım pek çetindir" diye bildirmişti.`,
  },
  {
    suraIndex: 16,
    ayahIndex: 90,
    suraName: "Nahl",
    revelationPlace: "Mekke",
    arabicText: `إِنَّ ٱللَّهَ يَأْمُرُ بِٱلْعَدْلِ وَٱلْإِحْسَـٰنِ وَإِيتَآئِ ذِى ٱلْقُرْبَىٰ وَيَنْهَىٰ عَنِ ٱلْفَحْشَآءِ وَٱلْمُنكَرِ وَٱلْبَغْىِ ۚ يَعِظُكُمْ لَعَلَّكُمْ تَذَكَّرُونَ`,
    translation: `Allah şüphesiz adaleti, iyilik yapmayı, yakınlara bakmayı emreder; hayasızlığı, fenalığı ve haddi aşmayı yasak eder. Tutasınız diye size öğüt verir.`,
  },
  {
    suraIndex: 17,
    ayahIndex: 80,
    suraName: "İsrâ",
    revelationPlace: "Mekke",
    arabicText: `وَقُل رَّبِّ أَدْخِلْنِى مُدْخَلَ صِدْقٍ وَأَخْرِجْنِى مُخْرَجَ صِدْقٍ وَٱجْعَل لِّى مِن لَّدُنكَ سُلْطَـٰنًا نَّصِيرًا`,
    translation: `De ki: "Rabbim! Beni dahil edeceğin yere hoşnutluk ve esenlikle dahil et; çıkaracağın yerden de hoşnutluk ve esenlikle çıkar. Katından beni destekleyecek bir kuvvet ver."`,
  },
  {
    suraIndex: 18,
    ayahIndex: 10,
    suraName: "Kehf",
    revelationPlace: "Mekke",
    arabicText: `إِذْ أَوَى ٱلْفِتْيَةُ إِلَى ٱلْكَهْفِ فَقَالُوا۟ رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا`,
    translation: `Birkaç genç mağaraya sığınmış: "Rabbimiz! Katından bize rahmet ver ve işimizde doğruyu göster, bizi başarılı kıl" demişlerdi.`,
  },
  {
    suraIndex: 20,
    ayahIndex: 114,
    suraName: "Tâhâ",
    revelationPlace: "Mekke",
    arabicText: `فَتَعَـٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًا`,
    translation: `Gerçek hükümdar olan Allah Yüce'dir. Kuran sana vahyedilirken, vahy bitmezden önce, unutmamak için, tekrarda acele edip durma, "Rabbim! ilmimi artır" de.`,
  },
  {
    suraIndex: 21,
    ayahIndex: 107,
    suraName: "Enbiyâ",
    revelationPlace: "Mekke",
    arabicText: `وَمَآ أَرْسَلْنَـٰكَ إِلَّا رَحْمَةً لِّلْعَـٰلَمِينَ`,
    translation: `Biz seni ancak alemlere rahmet olarak gönderdik.`,
  },
  {
    suraIndex: 23,
    ayahIndex: 1,
    suraName: "Mü’minûn",
    revelationPlace: "Mekke",
    arabicText: `قَدْ أَفْلَحَ ٱلْمُؤْمِنُونَ`,
    translation: `Müminler saadete ermişlerdir.`,
  },
  {
    suraIndex: 29,
    ayahIndex: 45,
    suraName: "Ankebut",
    revelationPlace: "Mekke",
    arabicText: `ٱتْلُ مَآ أُوحِىَ إِلَيْكَ مِنَ ٱلْكِتَـٰبِ وَأَقِمِ ٱلصَّلَوٰةَ ۖ إِنَّ ٱلصَّلَوٰةَ تَنْهَىٰ عَنِ ٱلْفَحْشَآءِ وَٱلْمُنكَرِ ۗ وَلَذِكْرُ ٱللَّهِ أَكْبَرُ ۗ وَٱللَّهُ يَعْلَمُ مَا تَصْنَعُونَ`,
    translation: `Kitap'tan sana vahyolunanı oku; namaz kıl; muhakkak ki namaz hayasızlıktan ve fenalıktan alıkor; Allah'ı anmak en büyük şeydir! Allah Yaptıklarınızı bilir.`,
  },
  {
    suraIndex: 33,
    ayahIndex: 41,
    suraName: "Ahzâb",
    revelationPlace: "Medine",
    arabicText: `يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱذْكُرُوا۟ ٱللَّهَ ذِكْرًا كَثِيرًا`,
    translation: `Ey inananlar! Allah'ı çok anın.`,
  },
  {
    suraIndex: 39,
    ayahIndex: 53,
    suraName: "Zümer",
    revelationPlace: "Mekke",
    arabicText: `قُلْ يَـٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ`,
    translation: `De ki: "Ey kendilerine kötülük edip aşırı giden kullarım! Allah'ın rahmetinden umudunuzu kesmeyin. Doğrusu Allah günahların hepsini bağışlar. Çünkü O, bağışlayandır, merhametlidir."`,
  },
  {
    suraIndex: 40,
    ayahIndex: 60,
    suraName: "Gâfir",
    revelationPlace: "Mekke",
    arabicText: `وَقَالَ رَبُّكُمُ ٱدْعُونِىٓ أَسْتَجِبْ لَكُمْ ۚ إِنَّ ٱلَّذِينَ يَسْتَكْبِرُونَ عَنْ عِبَادَتِى سَيَدْخُلُونَ جَهَنَّمَ دَاخِرِينَ`,
    translation: `Rabbiniz: "Bana dua edin ki duanıza icabet edeyim. Bana kulluk etmeyi büyüklüklerine yediremeyenler alçalmış olarak cehenneme gireceklerdir" buyurmuştur.`,
  },
  {
    suraIndex: 41,
    ayahIndex: 34,
    suraName: "Fussilet",
    revelationPlace: "Mekke",
    arabicText: `وَلَا تَسْتَوِى ٱلْحَسَنَةُ وَلَا ٱلسَّيِّئَةُ ۚ ٱدْفَعْ بِٱلَّتِى هِىَ أَحْسَنُ فَإِذَا ٱلَّذِى بَيْنَكَ وَبَيْنَهُۥ عَدَٰوَةٌ كَأَنَّهُۥ وَلِىٌّ حَمِيمٌ`,
    translation: `İyilik ve fenalık bir değildir. Ey inanan kişi: Sen, fenalığı en güzel şekilde sav; o zaman, seninle arasında düşmanlık bulunan kişinin yakın bir dost gibi olduğunu görürsün.`,
  },
  {
    suraIndex: 49,
    ayahIndex: 10,
    suraName: "Hucurât",
    revelationPlace: "Medine",
    arabicText: `إِنَّمَا ٱلْمُؤْمِنُونَ إِخْوَةٌ فَأَصْلِحُوا۟ بَيْنَ أَخَوَيْكُمْ ۚ وَٱتَّقُوا۟ ٱللَّهَ لَعَلَّكُمْ تُرْحَمُونَ`,
    translation: `Şüphesiz müminler birbiri ile kardeştirler; öyle ise dargın olan kardeşlerinizin arasını düzeltin; Allah'tan sakının ki size acısın.`,
  },
  {
    suraIndex: 55,
    ayahIndex: 13,
    suraName: "Rahmân",
    revelationPlace: "Medine",
    arabicText: `فَبِأَىِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ`,
    translation: `Ey insanlar ve cinler! Öyleyken, Rabbinizin nimetlerinden hangisini yalanlarsınız?`,
  },
  {
    suraIndex: 59,
    ayahIndex: 18,
    suraName: "Haşr",
    revelationPlace: "Medine",
    arabicText: `يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱتَّقُوا۟ ٱللَّهَ وَلْتَنظُرْ نَفْسٌ مَّا قَدَّمَتْ لِغَدٍ ۖ وَٱتَّقُوا۟ ٱللَّهَ ۚ إِنَّ ٱللَّهَ خَبِيرٌۢ بِمَا تَعْمَلُونَ`,
    translation: `Ey inananlar! Allah'tan sakının; herkes yarına ne hazırladığına baksın; Allah'tan sakının, çünkü Allah işlediklerinizden haberdardır.`,
  },
  {
    suraIndex: 93,
    ayahIndex: 3,
    suraName: "Duhâ",
    revelationPlace: "Mekke",
    arabicText: `مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ`,
    translation: `Rabbin seni ne bıraktı ve ne de sana darıldı.`,
  },
  {
    suraIndex: 94,
    ayahIndex: 5,
    suraName: "İnşirah",
    revelationPlace: "Mekke",
    arabicText: `فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا`,
    translation: `Elbette güçlükle beraber şüphesiz bir kolaylık vardır.`,
  },
  {
    suraIndex: 94,
    ayahIndex: 6,
    suraName: "İnşirah",
    revelationPlace: "Mekke",
    arabicText: `إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا`,
    translation: `Gerçekten, güçlükle beraber bir kolaylık vardır.`,
  },
  {
    suraIndex: 103,
    ayahIndex: 3,
    suraName: "Asr",
    revelationPlace: "Mekke",
    arabicText: `إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّـٰلِحَـٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ`,
    translation: `Ancak inanıp yararlı iş işleyenler, birbirlerine gerçeği tavsiye edenler ve sabırlı olmayı tavsiye edenler bunun dışındadır.`,
  },
];

const getDayOfYear = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
};

const findDailyVerse = (dayOfYear: number): DailyVerseItem => {
  return DAILY_VERSES[(dayOfYear - 1) % DAILY_VERSES.length];
};

const DailyVerse = () => {
  const theme = useTheme();
  const { favorites, setFavorites } = useUserContent();
  const dayOfYear = useMemo(getDayOfYear, []);
  const verse = useMemo(() => findDailyVerse(dayOfYear), [dayOfYear]);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiAyah, setAiAyah] = useState<AyahInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const reference = `${verse.suraName} Suresi, ${verse.ayahIndex}. Ayet`;

  const isFav = useMemo(
    () =>
      favorites.some(
        (f) =>
          f.item_type === "ayah_group" &&
          String(f.item_id) === String(verse.suraIndex) &&
          Array.isArray(f.content) &&
          f.content.some(
            (a: any) => String(a.ayahIndex) === String(verse.ayahIndex),
          ),
      ),
    [favorites, verse],
  );

  const handleToggleFavorite = () => {
    const suraIndexStr = String(verse.suraIndex);

    setFavorites((prevFavorites) => {
      const existingGroupIndex = prevFavorites.findIndex(
        (f) =>
          f.item_type === "ayah_group" && String(f.item_id) === suraIndexStr,
      );

      let newFavorites = [...prevFavorites];

      if (existingGroupIndex >= 0) {
        let currentGroup = { ...newFavorites[existingGroupIndex] };
        let currentAyahs = [...currentGroup.content];

        const ayahExistsIndex = currentAyahs.findIndex(
          (a) => String(a.ayahIndex) === String(verse.ayahIndex),
        );

        if (ayahExistsIndex >= 0) {
          currentAyahs.splice(ayahExistsIndex, 1);
          if (currentAyahs.length === 0) {
            newFavorites.splice(existingGroupIndex, 1);
          } else {
            currentGroup.content = currentAyahs;
            newFavorites[existingGroupIndex] = currentGroup;
          }
        } else {
          currentAyahs.push({
            suraIndex: suraIndexStr,
            ayahIndex: String(verse.ayahIndex),
            arabicText: verse.arabicText,
            translation: verse.translation,
            transliteration: null,
          });
          currentGroup.content = currentAyahs;
          newFavorites[existingGroupIndex] = currentGroup;
        }
      } else {
        newFavorites.push({
          id: "temp-" + Date.now(),
          item_type: "ayah_group",
          item_id: suraIndexStr,
          content: [
            {
              suraIndex: suraIndexStr,
              ayahIndex: String(verse.ayahIndex),
              arabicText: verse.arabicText,
              translation: verse.translation,
              transliteration: null,
            },
          ],
        });
      }

      return newFavorites;
    });
  };

  const handleCopy = async () => {
    const parts = [
      verse.arabicText,
      verse.translation ? `"${verse.translation}"` : "",
      `Kaynak: ${reference}`,
    ].filter(Boolean);

    try {
      await Clipboard.setStringAsync(parts.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Ayet kopyalama hatası:", error);
    }
  };

  const handleAskAi = () => {
    setAiAyah({
      arabicText: verse.arabicText,
      translation: verse.translation,
      suraIndex: String(verse.suraIndex),
      ayahIndex: String(verse.ayahIndex),
      suraName: verse.suraName,
    });
    setAiOpen(true);
  };

  const handleOpenSura = () => {
    router.push({
      pathname: "/screens/Quran/Sura/Sura",
      params: {
        index: String(verse.suraIndex),
        targetAyah: String(verse.ayahIndex),
      },
    });
  };

  return (
    <>
      <View style={styles.outer}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.ui.level2,
              borderColor: theme.ui.level4,
            },
          ]}
        >
          <View style={styles.topRow}>
            <View style={styles.titleWrap}>
              <Text
                allowFontScaling={false}
                style={[styles.dayNumber, { color: theme.brand.gold }]}
              >
                {dayOfYear}
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.title, { color: theme.text.level1 }]}
              >
                . Günün Ayeti
              </Text>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleToggleFavorite}
                style={[
                  styles.iconButton,
                  {
                    backgroundColor: isFav
                      ? `${theme.error}1f`
                      : `${theme.error}10`,
                    borderColor: isFav ? `${theme.error}66` : `${theme.error}30`,
                  },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name={isFav ? "heart" : "heart-outline"}
                  size={12}
                  color={theme.error}
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleAskAi}
                style={[
                  styles.iconButton,
                  {
                    backgroundColor: `${theme.accent}18`,
                    borderColor: `${theme.accent}40`,
                  },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="sparkles"
                  size={12}
                  color={theme.accent}
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleCopy}
                style={[
                  styles.iconButton,
                  {
                    backgroundColor: copied
                      ? `${theme.success}18`
                      : `${theme.accent}18`,
                    borderColor: copied
                      ? `${theme.success}40`
                      : `${theme.accent}40`,
                  },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name={copied ? "checkmark" : "copy-outline"}
                  size={12}
                  color={copied ? theme.success : theme.accent}
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={handleOpenSura}
                style={[
                  styles.iconButton,
                  {
                    backgroundColor: `${theme.brand.purple}18`,
                    borderColor: `${theme.brand.purple}40`,
                  },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name="open-outline"
                  size={12}
                  color={theme.brand.purple}
                />
              </TouchableOpacity>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: `${theme.brand.cyan}26`,
                    borderColor: theme.brand.cyan,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.badgeText, { color: theme.brand.cyan }]}
                >
                  Diyanet
                </Text>
              </View>
            </View>
          </View>

          <Text
            allowFontScaling={false}
            style={[styles.arabicText, { color: theme.brand.emerald }]}
          >
            {verse.arabicText}
          </Text>

          <Text
            allowFontScaling={false}
            style={[styles.translationText, { color: theme.text.level1 }]}
          >
            {verse.translation}
          </Text>

          <View style={styles.metaRow}>
            <View style={[styles.divider, { backgroundColor: theme.success }]} />
            <View
              style={[
                styles.metaBox,
                { backgroundColor: `${theme.secondaryAccent}26` },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.metaLabel, { color: theme.accent }]}
              >
                Sure
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.metaValue, { color: theme.text.level1 }]}
              >
                {verse.suraName}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.success }]} />
            <View
              style={[
                styles.metaBox,
                { backgroundColor: `${theme.brand.purple}26` },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.metaLabel, { color: theme.brand.purple }]}
              >
                Ayet
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.metaValue, { color: theme.text.level1 }]}
              >
                {verse.ayahIndex}
                {verse.revelationPlace ? ` · ${verse.revelationPlace}` : ""}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.success }]} />
          </View>
        </View>
      </View>

      <AssistantSheet
        visible={aiOpen}
        onClose={() => {
          setAiOpen(false);
          setAiAyah(null);
        }}
        ayahContext={aiAyah}
      />
    </>
  );
};

export default DailyVerse;

const styles = StyleSheet.create({
  outer: {
    width: "100%",
    paddingHorizontal: 15,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    elevation: 5,
    gap: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  topRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
  },
  titleWrap: {
    alignItems: "flex-end",
    flexDirection: "row",
    flex: 1,
    minWidth: 0,
  },
  dayNumber: {
    fontSize: 36,
    fontWeight: "bold",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    paddingBottom: 5,
  },
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 1,
    flexWrap: "wrap",
    gap: 6,
    justifyContent: "flex-end",
    maxWidth: "48%",
    paddingTop: 2,
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 28,
    minWidth: 28,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badge: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  arabicText: {
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 31,
    textAlign: "right",
  },
  translationText: {
    fontSize: 14,
    fontStyle: "italic",
    lineHeight: 20,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 5,
  },
  divider: {
    height: 2,
    width: 10,
  },
  metaBox: {
    borderRadius: 10,
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  metaLabel: {
    fontSize: 10,
    left: 10,
    position: "absolute",
    top: -7,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: "500",
  },
});
