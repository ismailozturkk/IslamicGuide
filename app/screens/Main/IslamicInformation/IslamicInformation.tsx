import IconSymbol from "@/components/IconSymbol";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import hanefi from "./json/hanefi.json";
const NamazContent = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [selectedTab, setSelectedTab] = useState(0);
  const [showDetail, setShowDetail] = useState(0);
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
          gap: 10,
          marginBottom: 5,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: selectedTab === 0 ? "#41ffc03b" : theme.ui.level2,
            padding: 10,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: selectedTab === 0 ? theme.success : theme.ui.level2,
            shadowColor: selectedTab === 0 ? theme.success : theme.ui.level2,
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,

            elevation: 20,
          }}
          onPress={() => setSelectedTab(0)}
        >
          <Text
            allowFontScaling={false}
            style={{ color: selectedTab === 0 ? theme.success : theme.text.level1 }}
          >
            Vakit Namazları
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: selectedTab === 1 ? theme.ui.level4 : theme.ui.level2,
            padding: 10,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: selectedTab === 1 ? theme.warning : theme.ui.level2,
            shadowColor: selectedTab === 1 ? theme.warning : theme.ui.level2,
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,

            elevation: 20,
          }}
          onPress={() => setSelectedTab(1)}
        >
          <Text
            allowFontScaling={false}
            style={{ color: selectedTab === 1 ? theme.warning : theme.text.level1 }}
          >
            Özel Namazlar
          </Text>
        </TouchableOpacity>
      </View>
      <View>
        {selectedTab === 0 && (
          <View>
            <FlatList
              data={hanefi.hanefi}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
              renderItem={({ item }) => (
                <View>
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: 10,
                      backgroundColor: theme.ui.level2,
                      marginVertical: 5,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#3a4b6eff",
                    }}
                    onPress={() =>
                      setShowDetail(item.id === showDetail ? 0 : item.id)
                    }
                  >
                    <IconSymbol
                      family={
                        item.id === 1
                          ? "Feather"
                          : item.id === 2
                            ? "MaterialCommunityIcons"
                            : item.id === 3
                              ? "MaterialCommunityIcons"
                              : item.id === 4
                                ? "Feather"
                                : "Ionicons"
                      }
                      name={
                        item.id === 1
                          ? "sunrise"
                          : item.id === 2
                            ? "white-balance-sunny"
                            : item.id === 3
                              ? "weather-sunset"
                              : item.id === 4
                                ? "sunset"
                                : "moon"
                      }
                      size={16}
                      color={theme.success}
                    />
                    <Text
                      allowFontScaling={false}
                      style={{ color: theme.text.level1 }}
                    >
                      {item.title}
                    </Text>

                    <IconSymbol
                      family="Feather"
                      name={
                        item.id === showDetail ? "chevron-up" : "chevron-down"
                      }
                      size={16}
                      color={theme.success}
                    />
                  </TouchableOpacity>
                  {item.id === showDetail && (
                    <View style={{}}>
                      {item.details.map((detail) => (
                        <View
                          key={detail.type}
                          style={{
                            marginBottom: 5,
                            backgroundColor: "#065f465b",
                            borderRadius: 25,
                            paddingVertical: 5,
                            borderWidth: 1,
                            borderColor: "#A7F3D0",
                            gap: 5,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              alignItems: "center",
                              paddingHorizontal: 10,
                            }}
                          >
                            <Text
                              allowFontScaling={false}
                              style={{ color: "#A7F3D0" }}
                            >
                              {detail.type}
                            </Text>
                            <Text
                              allowFontScaling={false}
                              style={{ color: "#A7F3D0", fontSize: 12 }}
                            >
                              {detail.rakahs.length} Rekat
                            </Text>
                          </View>
                          {detail.rakahs.map((rakah) => (
                            <View
                              key={rakah.rakah}
                              style={{
                                gap: 5,
                                //backgroundColor: "#A7F3D0",
                                paddingVertical: 5,
                                paddingHorizontal: 10,
                                borderRadius: 10,
                              }}
                            >
                              <View
                                style={{
                                  width: 60,
                                  borderRadius: 10,
                                  justifyContent: "center",
                                  alignItems: "center",
                                  paddingHorizontal: 5,
                                  paddingVertical: 2,
                                  backgroundColor: "#A7F3D0",
                                }}
                              >
                                <Text
                                  allowFontScaling={false}
                                  style={{
                                    color: "#000000ff",
                                    fontSize: 12,
                                  }}
                                >
                                  {rakah.rakah}. Rekat
                                </Text>
                              </View>
                              {rakah.steps.map((step) => (
                                <View
                                  key={step}
                                  style={{
                                    gap: 5,
                                    backgroundColor: "#065f465b",
                                    paddingVertical: 5,
                                    paddingHorizontal: 10,
                                    borderRadius: 10,
                                  }}
                                >
                                  <Text
                                    allowFontScaling={false}
                                    style={{ color: "#A7F3D0" }}
                                  >
                                    {step}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            />
          </View>
        )}
        {selectedTab === 1 && (
          <View>
            <Text allowFontScaling={false}>Özel Namazlar İçeriği</Text>
          </View>
        )}
      </View>
    </View>
  );
};
const DATA = [
  {
    id: "1",
    title: "Fil Suresi",
    arabic:
      "أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ ﴿١﴾ أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ ﴿٢﴾ وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ ﴿٣﴾ تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ ﴿٤﴾ فَجَعَلَهُمْ كَعَصْفٍ مَّأْكُولٍ ﴿٥﴾",
    content:
      "Elem tera keyfe fe'ale Rabbüke bi-ashâbil-fîl. Elem yec'al keydehüm fî tadlîl. Ve ersele aleyhim tayran ebâbîl. Termîhim bi-hicâratin min siccîl. Fe-ce'alehüm ke-asfin me'kûl.",
  },
  {
    id: "2",
    title: "Kureyş Suresi",
    arabic:
      "لِإِيلافِ قُرَيْشٍ ﴿١﴾ إِيلافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ ﴿٢﴾ فَلْيَعْبُدُوا رَبَّ هَذَا الْبَيْتِ ﴿٣﴾ الَّذِي أَطْعَمَهُم مِّن جُوعٍ وَآمَنَهُم مِّنْ خَوْفٍ ﴿٤﴾",
    content:
      "Li îlafi Kureyş. Îlafihim rihleteş-şitâi ves-sayf. Felya'büdû Rabbe hâzel-beyt. Ellezî at'amehüm min cû'in ve âmenehüm min havf.",
  },
  {
    id: "3",
    title: "Maun Suresi",
    arabic:
      "أَرَأَيْتَ الَّذِي يُكَذِّبُ بِالدِّينِ ﴿١﴾ فَذَلِكَ الَّذِي يَدُعُّ الْيَتِيمَ ﴿٢﴾ وَلَا يَحُضُّ عَلَى طَعَامِ الْمِسْكِينِ ﴿٣﴾ فَوَيْلٌ لِّلْمُصَلِّينَ ﴿٤﴾ الَّذِينَ هُمْ عَن صَلَاتِهِمْ سَاهُونَ ﴿٥﴾ الَّذِينَ هُمْ يُرَاءُونَ ﴿٦﴾ وَيَمْنَعُونَ الْمَاعُونَ ﴿٧﴾",
    content:
      "Eraeytellezî yükezzibü bid-dîn. Fezâlikellezî yedü'ul-yetîm. Ve lâ yehuddu alâ ta'âmil-miskîn. Fe-veylün lil-musallîn. Ellezîne hüm an salâtihim sâhûn. Ellezîne hüm yurâûn. Ve yemne'ûnel-mâûn.",
  },
  {
    id: "4",
    title: "Kevser Suresi",
    arabic:
      "إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَانْحَرْ ﴿٢﴾ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ ﴿٣﴾",
    content:
      "İnnâ a'taynâkel-kevser. Fesalli li-Rabbike venhar. İnne şâni'eke hüvel-ebter.",
  },
  {
    id: "5",
    title: "Kafirun Suresi",
    arabic:
      "قُلْ يَا أَيُّهَا الْكَافِرُونَ ﴿١﴾ لَا أَعْبُدُ مَا تَعْبُدُونَ ﴿٢﴾ وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ ﴿٣﴾ وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ ﴿٤﴾ وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ ﴿٥﴾ لَكُمْ دِينُكُمْ وَلِيَ دِينِ ﴿٦﴾",
    content:
      "Kul yâ eyyühel-kâfirûn. Lâ a'büdü mâ ta'büdûn. Ve lâ entüm âbidûne mâ a'büd. Ve lâ ene âbidün mâ abedtüm. Ve lâ entüm âbidûne mâ a'büd. Leküm dînüküm veliye dîn.",
  },
  {
    id: "6",
    title: "Nasr Suresi",
    arabic:
      "إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ ﴿١﴾ وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا ﴿٢﴾ فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ إِنَّهُ كَانَ تَوَّابًا ﴿٣﴾",
    content:
      "İzâ câe nasrullâhi vel-feth. Ve raeyten-nâse yedhulûne fî dînillâhi efvâcâ. Fesebbih bi-hamdi Rabbike vestiğfirh. İnnehû kâne tevvâbâ.",
  },
  {
    id: "7",
    title: "Tebbet Suresi",
    arabic:
      "تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ ﴿١﴾ مَا أَغْنَى عَنْهُ مَالُهُ وَمَا كَسَبَ ﴿٢﴾ سَيَصْلَى نَارًا ذَاتَ لَهَبٍ ﴿٣﴾ وَامْرَأَتُهُ حَمَّالَةَ الْحَطَبِ ﴿٤﴾ فِي جِيدِهَا حَبْلٌ مِّن مَّسَدٍ ﴿٥﴾",
    content:
      "Tebbet yedâ ebî Lehebin ve tebb. Mâ ağnâ anhü mâlühû ve mâ keseb. Seyaslâ nâren zâte leheb. Vemraetühû hammâletel-hatab. Fî cîdihâ hablün min mesed.",
  },
  {
    id: "8",
    title: "İhlas Suresi",
    arabic:
      "قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾",
    content:
      "Kul hüvallâhü ehad. Allâhüssamed. Lem yelid ve lem yûled. Ve lem yekün lehû küfüven ehad.",
  },
  {
    id: "9",
    title: "Felak Suresi",
    arabic:
      "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبِ ﴿٣﴾ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ﴿٤﴾ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ﴿٥﴾",
    content:
      "Kul e'ûzü bi-Rabbil-felak. Min şerri mâ halak. Ve min şerri ğâsikin izâ vekab. Ve min şerrin-neffâsâti fil-ukad. Ve min şerri hâsidin izâ hased.",
  },
  {
    id: "10",
    title: "Nas Suresi",
    arabic:
      "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ﴿١﴾ مَلِكِ النَّاسِ ﴿٢﴾ إِلَهِ النَّاسِ ﴿٣﴾ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ﴿٤﴾ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ﴿٥﴾ مِنَ الْجِنَّةِ وَالنَّاسِ ﴿٦﴾",
    content:
      "Kul e'ûzü bi-Rabbinnâs. Melikinnâs. İlâhinnâs. Min şerril-vesvâsil-hannâs. Ellezî yüvesvisü fî sudûrinnâs. Minel-cinneti vennâs.",
  },
  {
    id: "11",
    title: "Ayetel Kürsi",
    arabic:
      "اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَئُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    content:
      "Allâhü lâ ilâhe illâ hüvel-hayyül-kayyûm. Lâ te'huzühû sinetün ve lâ nevm. Lehû mâ fis-semâvâti ve mâ fil-ard. Men zellezî yeşfe'u indehû illâ bi-iznih. Ya'lemü mâ beyne eydîhim ve mâ halfehüm. Ve lâ yuhîtûne bi-şey'in min ilmihî illâ bimâ şâ'. Vesi'a kürsiyyühüs-semâvâti vel-ard. Ve lâ yeûdühû hifzuhümâ ve hüvel-aliyyül-azîm.",
  },
  {
    id: "12",
    title: "Asr Suresi",
    arabic:
      "وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾",
    content:
      "Vel-asr. İnnel-insâne lefî husr. İllellezîne âmenû ve amilus-sâlihâti ve tevâsav bil-hakkı ve tevâsav bis-sabr.",
  },
  {
    id: "13",
    title: "İnşirah Suresi",
    arabic:
      "أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ ﴿١﴾ وَوَضَعْنَا عَنكَ وِزْرَكَ ﴿٢﴾ الَّذِي أَنقَضَ ظَهْرَكَ ﴿٣﴾ وَرَفَعْنَا لَكَ ذِكْرَكَ ﴿٤﴾ فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٥﴾ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٦﴾ فَإِذَا فَرَغْتَ فَانصَبْ ﴿٧﴾ وَإِلَى رَبِّكَ فَارْغَب ﴿٨﴾",
    content:
      "Elem neşrah leke sadrak. Ve vada'nâ anke vizrak. Ellezî enkada zahrak. Ve rafa'nâ leke zikrak. Fe-inne meal-usri yusrâ. İnne meal-usri yusrâ. Fe-izâ ferağte fensab. Ve ilâ Rabbike ferğab.",
  },
  {
    id: "14",
    title: "Tin Suresi",
    arabic:
      "وَالتِّينِ وَالزَّيْتُونِ ﴿١﴾ وَطُورِ سِينِينَ ﴿٢﴾ وَهَذَا الْبَلَدِ الْأَمِينِ ﴿٣﴾ لَقَدْ خَلَقْنَا الْإِنسَانَ فِي أَحْسَنِ تَقْوِيمٍ ﴿٤﴾ ثُمَّ رَدَدْنَاهُ أَسْفَلَ سَافِلِينَ ﴿٥﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ فَلَهُمْ أَجْرٌ غَيْرُ مَمْنُونٍ ﴿٦﴾ فَمَا يُكَذِّبُكَ بَعْدُ بِالدِّينِ ﴿٧﴾ أَلَيْسَ اللَّهُ بِأَحْكَمِ الْحَاكِمِينَ ﴿٨﴾",
    content:
      "Vettîni vezzeytûn. Ve tûri sînîn. Ve hâzel-beledil-emîn. Lekad halaknel-insâne fî ahseni takvîm. Sümme radednâhü esfele sâfilîn. İllellezîne âmenû ve amilus-sâlihâti felehüm ecrun ğayru memnûn. Femâ yükezzibüke ba'dü bid-dîn. Eleysallâhü bi-ahkemil-hâkimîn.",
  },
  {
    id: "15",
    title: "Kadir Suresi",
    arabic:
      "إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ ﴿١﴾ وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ ﴿٢﴾ لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ ﴿٣﴾ تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ ﴿٤﴾ سَلَامٌ هِيَ حَتَّى مَطْلَعِ الْفَجْرِ ﴿٥﴾",
    content:
      "İnnâ enzelnâhü fî leyletil-kadr. Ve mâ edrâke mâ leyletül-kadr. Leyletül-kadri hayrun min elfi şehr. Tenezzelül-melâiketü verrûhu fîhâ bi-izni Rabbihim min külli emr. Selâmün hiye hattâ matla'il-fecr.",
  },
];
const { width, height } = Dimensions.get("window");
const SurelerContent = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [ayetItem, setAyetItem] = useState<any>(null);
  const renderItem = ({ item, index }: any) => {
    return (
      <Animated.View style={[styles.card]}>
        <TouchableOpacity
          style={[styles.button]}
          onPress={() => setAyetItem(item)}
        >
          <Text allowFontScaling={false} style={[styles.textTitle]}>
            {item.title}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.textContentArabic]}
            numberOfLines={2}
          >
            {item.arabic}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.textContent]}
            numberOfLines={2}
          >
            {item.content}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };
  return (
    <View
      style={{
        flex: 1,
      }}
    >
      <FlatList
        data={DATA}
        numColumns={1}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridContainer}
      />
      {ayetItem && (
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setAyetItem(null)}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            top: 0,
            backgroundColor: "rgba(0, 0, 0, 0)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
            gap: 10,
          }}
        >
          <BlurView
            tint="dark"
            intensity={50}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <Text
            allowFontScaling={false}
            style={{
              color: "#aaccff",
              textAlign: "center",
              fontSize: 24,
              fontWeight: "bold",
            }}
          >
            {ayetItem?.title}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: "#ffc232",
              textAlign: "center",
              fontSize: 24,
              backgroundColor: "#0000005b",
              padding: 10,
              borderRadius: 20,
            }}
          >
            {ayetItem?.arabic}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              textAlign: "center",
              fontSize: 24,
              fontStyle: "italic",
            }}
          >
            " {ayetItem?.content} "
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const AbdestContent = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const abdest = [
    {
      id: "1",
      tur: "Namaz Abdesti (Vudu)",
      aciklama:
        "Belirli azaları usulüne uygun olarak yıkamak ve bazılarını meshetmekten ibaret olan manevi temizliktir.",
      uygulama: {
        niyet: "Niyet ettim Allah rızası için abdest almaya.",
        adimlar: [
          "Eûzü-Besmele çekilir ve eller bileklere kadar 3 kez yıkanır.",
          "Sağ el ile ağza 3 kez su verilip çalkalanır (Mazmaza).",
          "Sağ el ile burna 3 kez su çekilir, sol el ile temizlenir (İstinşak).",
          "Yüzün tamamı (alın çatısından çene altına kadar) 3 kez yıkanır.",
          "Önce sağ, sonra sol kol dirseklerle beraber 3 kez yıkanır.",
          "Sağ el ıslatılarak başın dörtte biri meshedilir.",
          "Kulaklar ve boyun uygun parmaklarla meshedilir.",
          "Önce sağ, sonra sol ayak topuklarla beraber yıkanır.",
        ],
      },
      ozellikler: [
        "Su israfından kaçınmak sünnetir.",
        "Abdest sırasında Kıble'ye dönmek faziletlidir.",
        "Sonunda Kelime-i Şehadet getirmek tavsiye edilir.",
      ],
    },
    {
      id: "2",
      tur: "Gusül Abdesti (Boy Abdesti)",
      aciklama:
        "Hükmî kirlilikten arınmak amacıyla tüm vücudun iğne ucu kadar kuru yer kalmadan yıkanmasıdır.",
      uygulama: {
        niyet: "Niyet ettim Allah rızası için gusül abdesti almaya.",
        adimlar: [
          "Eller yıkanır ve vücutta varsa kirlilikler temizlenir.",
          "Ağza bolca su verilip boğaza kadar çalkalanır (3 kez).",
          "Burna geniz sızlayacak şekilde su çekilip temizlenir (3 kez).",
          "Önce başa, sonra sağ ve sol omuza su dökülerek tüm vücut yıkanır.",
          "Vücutta suyun ulaşmadığı hiçbir nokta (göbek deliği, küpe deliği vb.) kalmamalıdır.",
        ],
      },
      ozellikler: [
        "Cuma ve Bayram namazları öncesi gusül almak sünnettir.",
        "Gusül alırken konuşmamak ve avret yerlerini örtmek edeptendir.",
        "Oruçlu olmayanların ağız ve burun temizliğini mübalağalı (gargara) yapması sünnettir.",
      ],
    },
    {
      id: "3",
      tur: "Teyemmüm",
      aciklama:
        "Su bulunmadığında veya kullanılamadığında toprakla yapılan sembolik temizliktir.",
      uygulama: {
        niyet:
          "Niyet ettim Allah rızası için teyemmüm almaya (veya namaz kılmaya).",
        adimlar: [
          "Eller temiz toprağa veya toprak cinsinden bir maddeye vurulur.",
          "Avuç içleriyle yüzün tamamı bir kez meshedilir.",
          "Eller tekrar toprağa vurulur ve fazla toz silkelenir.",
          "Sol el ile sağ kol, sağ el ile sol kol dirseklere kadar meshedilir.",
        ],
      },
      ozellikler: [
        "İslam'ın kolaylık dini olduğunun en büyük kanıtıdır.",
        "Su bulunduğu anda veya kullanım engeli kalktığında teyemmüm bozulur.",
        "Teyemmümü bozan durumlar, normal abdesti bozan durumlarla aynıdır.",
      ],
    },
  ];
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={{
            padding: 10,
            backgroundColor: "#142136",
            borderRadius: 30,
            marginBottom: 10,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#3a4b6eff",
          }}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10 }}
          >
            {abdest[0].tur}
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10, width: "100%" }}
          >
            {abdest[0].aciklama}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              marginBottom: 10,
              width: "100%",
              backgroundColor: "rgb(38, 53, 77)",
              padding: 5,
              borderRadius: 10,
            }}
          >
            "{abdest[0].uygulama.niyet}""
          </Text>
          {abdest[0].uygulama.adimlar.map((step, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{
                color: theme.text.level1,
                width: "100%",
                backgroundColor: "#0000005b",
                padding: 5,
                marginBottom: 5,
                borderRadius: 10,
              }}
            >
              {index + 1}-) {step}
            </Text>
          ))}
          {abdest[0].ozellikler.map((feature, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{ color: theme.text.level1, width: "100%", marginTop: 10 }}
            >
              {feature}
            </Text>
          ))}
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            padding: 10,
            backgroundColor: "#142136",
            borderRadius: 30,
            marginBottom: 10,

            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#3a4b6eff",
          }}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10 }}
          >
            {abdest[1].tur}
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10, width: "100%" }}
          >
            {abdest[1].aciklama}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              marginBottom: 10,
              width: "100%",
              backgroundColor: "rgb(38, 53, 77)",
              padding: 5,
              borderRadius: 10,
            }}
          >
            "{abdest[1].uygulama.niyet}""
          </Text>
          {abdest[1].uygulama.adimlar.map((step, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{
                color: theme.text.level1,
                width: "100%",
                backgroundColor: "#0000005b",
                padding: 5,
                marginBottom: 5,
                borderRadius: 10,
              }}
            >
              {index + 1}-) {step}
            </Text>
          ))}
          {abdest[1].ozellikler.map((feature, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{ color: theme.text.level1, width: "100%", marginTop: 10 }}
            >
              {feature}
            </Text>
          ))}
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            padding: 10,
            backgroundColor: "#142136",
            marginBottom: 40,
            borderRadius: 30,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#3a4b6eff",
          }}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10 }}
          >
            {abdest[2].tur}
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, marginBottom: 10, width: "100%" }}
          >
            {abdest[2].aciklama}
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              marginBottom: 10,
              width: "100%",
              backgroundColor: "rgb(38, 53, 77)",
              padding: 5,
              borderRadius: 10,
            }}
          >
            "{abdest[2].uygulama.niyet}""
          </Text>
          {abdest[2].uygulama.adimlar.map((step, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{
                color: theme.text.level1,
                width: "100%",
                backgroundColor: "#0000005b",
                padding: 5,
                marginBottom: 5,
                borderRadius: 10,
              }}
            >
              {index + 1}-) {step}
            </Text>
          ))}
          {abdest[2].ozellikler.map((feature, index) => (
            <Text
              allowFontScaling={false}
              key={index}
              style={{ color: theme.text.level1, width: "100%", marginTop: 10 }}
            >
              {feature}
            </Text>
          ))}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const IslamicInformation = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [category, setCategory] = useState(0);
  return (
    <SafeAreaView
      style={{ flex: 1, paddingHorizontal: 15, backgroundColor: theme.ui.level1 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginVertical: 10,
          justifyContent: "space-between",
        }}
      >
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <View>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, fontSize: 24, fontWeight: "bold" }}
          >
            İslami Bilgiler
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: theme.text.level1, fontSize: 14, fontWeight: "500" }}
          >
            Namaz, Sure Ve Abdest
          </Text>
        </View>

        <IconSymbol
          family="FontAwesome5"
          name="graduation-cap"
          size={24}
          color="#84b5ffff"
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          backgroundColor: theme.ui.level2,
          padding: 5,
          borderRadius: 15,
          marginBottom: 10,
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(0);
          }}
        >
          <IconSymbol
            family="FontAwesome5"
            name="pray"
            size={14}
            color={category === 0 ? "#7cec6dff" : theme.text.level1}
          />
          <Text
            allowFontScaling={false}
            style={{ color: category === 0 ? "#7cec6dff" : theme.text.level1 }}
          >
            Namaz
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(1);
          }}
        >
          <IconSymbol
            family="Entypo"
            name="open-book"
            size={14}
            color={category === 1 ? "#00f7ffff" : theme.text.level1}
          />
          <Text
            allowFontScaling={false}
            style={{ color: category === 1 ? "#00f7ffff" : theme.text.level1 }}
          >
            Sureler
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,

            paddingVertical: 10,
            paddingHorizontal: 15,
            backgroundColor: "#4a6691ff",
            borderRadius: 10,
            gap: 5,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => {
            setCategory(2);
          }}
        >
          <IconSymbol
            family="FontAwesome5"
            name="hand-holding-water"
            size={14}
            color={category === 2 ? "#aca2ffff" : theme.text.level1}
          />
          <Text
            allowFontScaling={false}
            style={{ color: category === 2 ? "#aca2ffff" : theme.text.level1 }}
          >
            Abdest
          </Text>
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        {category === 0 && <NamazContent />}
        {category === 1 && <SurelerContent />}
        {category === 2 && <AbdestContent />}
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const getStyles = (theme: any) => StyleSheet.create({
  gridContainer: {
    paddingVertical: 10,
    paddingBottom: 50,
    justifyContent: "center",
  },
  card: {
    margin: 5,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  card1: {
    width: width / 2 - 20,
    height: 150,
    margin: 10,
    borderRadius: 16,
    backgroundColor: theme.ui.level2,
    overflow: "hidden",
  },
  button: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 6,
    width: "100%",
    borderRadius: 12,
    gap: 5,
    alignItems: "center",
    justifyContent: "center",
    //backgroundColor: "#576d91",
    backgroundColor: "#142136",
    borderWidth: 1,
    borderColor: "#3a4b6eff",
  },
  textTitle: {
    color: theme.text.level1,
    fontSize: 18,
    fontWeight: "bold",
  },
  textContent: {
    color: theme.text.level1,
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    backgroundColor: "#00144175",
    padding: 5,
    borderRadius: 10,
  },
  textContentArabic: {
    color: "#ffc232",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    backgroundColor: "#0000005b",
    padding: 5,
    borderRadius: 10,
  },
});
