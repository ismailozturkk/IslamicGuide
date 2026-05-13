import IconSymbol from "@/components/IconSymbol";
import { useTheme } from "@/hooks/useTheme";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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
import prayerSurahData from "./json/prayerSurah.json";
import specialPrayers from "./json/specialPrayers.json";

const { width } = Dimensions.get("window");

// ─── Vakit ikon haritası ─────────────────────────────────
const VAKIT_ICONS: Record<number, { family: string; name: string }> = {
  1: { family: "Feather", name: "sunrise" },
  2: { family: "MaterialCommunityIcons", name: "white-balance-sunny" },
  3: { family: "MaterialCommunityIcons", name: "weather-sunset" },
  4: { family: "Feather", name: "sunset" },
  5: { family: "Ionicons", name: "moon" },
};

// ─── Özel namaz ikon/renk haritası ──────────────────────
const SPECIAL_META: Record<number, { icon: string; color: string }> = {
  1:  { icon: "star-outline",         color: "#81c784" }, // Kurban Bayramı
  2:  { icon: "star-outline",         color: "#f4c430" }, // Ramazan Bayramı
  3:  { icon: "moon-outline",         color: "#9575cd" }, // Teheccüd
  4:  { icon: "people-outline",       color: "#78909c" }, // Cenaze
  6:  { icon: "moon-outline",         color: "#7986cb" }, // Teravih
  7:  { icon: "heart-outline",        color: "#e57373" }, // Tövbe
  8:  { icon: "sync-outline",         color: "#26c6da" }, // Tesbih
  9:  { icon: "help-circle-outline",  color: "#ffa726" }, // İstihare
  10: { icon: "flag-outline",         color: "#66bb6a" }, // Hacet
  11: { icon: "home-outline",         color: "#42a5f5" }, // Tahiyyetü'l-Mescid
  12: { icon: "navigate-outline",     color: "#ff7043" }, // Yolculuk
  13: { icon: "water-outline",        color: "#29b6f6" }, // Abdest/Şükür
};

// ─── SpecialNamazContent ─────────────────────────────────
const SpecialNamazContent = () => {
  const theme = useTheme();
  const [showDetail, setShowDetail] = useState(0);

  return (
    <FlatList
      data={specialPrayers}
      keyExtractor={(item) => item.id.toString()}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120, gap: 8 }}
      renderItem={({ item }) => {
        const meta = SPECIAL_META[item.id] ?? {
          icon: "ellipse",
          color: "#78909c",
        };
        const isOpen = item.id === showDetail;
        return (
          <View
            style={[
              styles.namazCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.namazCardHeader}
              onPress={() => setShowDetail(isOpen ? 0 : item.id)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.namazIconWrap,
                  { backgroundColor: `${meta.color}18` },
                ]}
              >
                <IconSymbol
                  family="Ionicons"
                  name={meta.icon as any}
                  size={18}
                  color={meta.color}
                />
              </View>
              <Text
                allowFontScaling={false}
                style={[styles.namazTitle, { color: theme.text.level1 }]}
              >
                {item.title}
              </Text>
              <IconSymbol
                family="Ionicons"
                name={isOpen ? "chevron-up" : "chevron-down"}
                size={16}
                color={theme.text.level4}
              />
            </TouchableOpacity>

            {isOpen && (
              <View style={styles.namazDetails}>
                {/* Bilgi */}
                {item.info && (
                  <View
                    style={[
                      styles.detailBlock,
                      { borderColor: `${meta.color}44` },
                    ]}
                  >
                    <View
                      style={[
                        styles.detailHeader,
                        { backgroundColor: `${meta.color}18` },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[styles.detailType, { color: meta.color }]}
                      >
                        Hakkında
                      </Text>
                    </View>
                    <View style={{ padding: 10 }}>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.stepText,
                          { color: theme.text.level3, lineHeight: 20 },
                        ]}
                      >
                        {item.info}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Detaylar */}
                {item.details.map((detail: any) => (
                  <View
                    key={detail.type}
                    style={[
                      styles.detailBlock,
                      { borderColor: `${meta.color}44` },
                    ]}
                  >
                    <View
                      style={[
                        styles.detailHeader,
                        { backgroundColor: `${meta.color}18` },
                      ]}
                    >
                      <Text
                        allowFontScaling={false}
                        style={[styles.detailType, { color: meta.color }]}
                      >
                        {detail.type}
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.detailRakatCount,
                          { color: meta.color },
                        ]}
                      >
                        {detail.rakahs.length} Rekat
                      </Text>
                    </View>

                    {detail.rakahs.map((rakah: any) => (
                      <View key={rakah.rakah} style={styles.rakatWrap}>
                        <View
                          style={[
                            styles.rakatBadge,
                            { backgroundColor: meta.color },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={styles.rakatBadgeText}
                          >
                            {rakah.rakah}. Rekat
                          </Text>
                        </View>
                        {rakah.steps.map((step: string) => (
                          <View
                            key={step}
                            style={[
                              styles.stepRow,
                              { backgroundColor: `${theme.ui.level3}` },
                            ]}
                          >
                            <View
                              style={[
                                styles.stepDot,
                                { backgroundColor: meta.color },
                              ]}
                            />
                            <Text
                              allowFontScaling={false}
                              style={[
                                styles.stepText,
                                { color: theme.text.level3 },
                              ]}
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
        );
      }}
    />
  );
};

// ─── NamazContent ────────────────────────────────────────
const NamazContent = () => {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState(0);
  const [showDetail, setShowDetail] = useState(0);

  return (
    <View style={{ flex: 1 }}>
      {/* Alt sekme: Vakit / Özel */}
      <View style={[styles.subTabRow, { backgroundColor: theme.ui.level2 }]}>
        {["Vakit Namazları", "Özel Namazlar"].map((lbl, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setSelectedTab(i)}
            style={[
              styles.subTab,
              selectedTab === i && {
                backgroundColor: theme.ui.level3,
                borderColor: theme.accent,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              allowFontScaling={false}
              style={[
                styles.subTabText,
                { color: selectedTab === i ? theme.accent : theme.text.level4 },
              ]}
            >
              {lbl}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {selectedTab === 0 && (
        <FlatList
          data={hanefi.hanefi}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120, gap: 8 }}
          renderItem={({ item }) => {
            const icon = VAKIT_ICONS[item.id] || {
              family: "Ionicons",
              name: "ellipse",
            };
            const isOpen = item.id === showDetail;
            return (
              <View
                style={[
                  styles.namazCard,
                  {
                    backgroundColor: theme.ui.level2,
                    borderColor: theme.ui.level3,
                  },
                ]}
              >
                {/* Başlık satırı */}
                <TouchableOpacity
                  style={styles.namazCardHeader}
                  onPress={() => setShowDetail(isOpen ? 0 : item.id)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.namazIconWrap,
                      { backgroundColor: `${theme.success}18` },
                    ]}
                  >
                    <IconSymbol
                      family={icon.family as any}
                      name={icon.name as any}
                      size={18}
                      color={theme.success}
                    />
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[styles.namazTitle, { color: theme.text.level1 }]}
                  >
                    {item.title}
                  </Text>
                  <IconSymbol
                    family="Ionicons"
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={theme.text.level4}
                  />
                </TouchableOpacity>

                {/* Detay */}
                {isOpen && (
                  <View style={styles.namazDetails}>
                    {(item as any).info && (
                      <View
                        style={[
                          styles.detailBlock,
                          { borderColor: `${theme.success}44` },
                        ]}
                      >
                        <View
                          style={[
                            styles.detailHeader,
                            { backgroundColor: `${theme.success}18` },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.detailType,
                              { color: theme.success },
                            ]}
                          >
                            Hakkında
                          </Text>
                        </View>
                        <View style={{ padding: 10 }}>
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.stepText,
                              { color: theme.text.level3, lineHeight: 20 },
                            ]}
                          >
                            {(item as any).info}
                          </Text>
                        </View>
                      </View>
                    )}
                    {item.details.map((detail: any) => (
                      <View
                        key={detail.type}
                        style={[
                          styles.detailBlock,
                          { borderColor: `${theme.success}44` },
                        ]}
                      >
                        {/* Tür başlığı */}
                        <View
                          style={[
                            styles.detailHeader,
                            { backgroundColor: `${theme.success}18` },
                          ]}
                        >
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.detailType,
                              { color: theme.success },
                            ]}
                          >
                            {detail.type}
                          </Text>
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.detailRakatCount,
                              { color: theme.success },
                            ]}
                          >
                            {detail.rakahs.length} Rekat
                          </Text>
                        </View>

                        {/* Rekatlar */}
                        {detail.rakahs.map((rakah: any) => (
                          <View key={rakah.rakah} style={styles.rakatWrap}>
                            <View
                              style={[
                                styles.rakatBadge,
                                { backgroundColor: theme.accent },
                              ]}
                            >
                              <Text
                                allowFontScaling={false}
                                style={styles.rakatBadgeText}
                              >
                                {rakah.rakah}. Rekat
                              </Text>
                            </View>
                            {rakah.steps.map((step: string) => (
                              <View
                                key={step}
                                style={[
                                  styles.stepRow,
                                  { backgroundColor: `${theme.ui.level3}` },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.stepDot,
                                    { backgroundColor: theme.success },
                                  ]}
                                />
                                <Text
                                  allowFontScaling={false}
                                  style={[
                                    styles.stepText,
                                    { color: theme.text.level3 },
                                  ]}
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
            );
          }}
        />
      )}

      {selectedTab === 1 && <SpecialNamazContent />}
    </View>
  );
};

// ─── SurelerContent ──────────────────────────────────────
const SurelerContent = () => {
  const theme = useTheme();
  const [selected, setSelected] = useState<any>(null);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={prayerSurahData}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, gap: 8 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setSelected(item)}
            style={[
              styles.sureCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            <View
              style={[
                styles.sureNumBadge,
                { backgroundColor: `${theme.accent}18` },
              ]}
            >
              <Text
                allowFontScaling={false}
                style={[styles.sureNum, { color: theme.accent }]}
              >
                {item.id}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                allowFontScaling={false}
                style={[styles.sureTitle, { color: theme.text.level1 }]}
              >
                {item.title}
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.sureArabicPreview, { color: theme.warning }]}
                numberOfLines={1}
              >
                {item.arabic}
              </Text>
              <Text
                allowFontScaling={false}
                style={[styles.sureLatin, { color: theme.text.level4 }]}
                numberOfLines={1}
              >
                {item.content}
              </Text>
            </View>
            <IconSymbol
              family="Ionicons"
              name="chevron-forward"
              size={16}
              color={theme.text.level5}
            />
          </TouchableOpacity>
        )}
      />

      {/* Modal: Detay */}
      {selected && (
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setSelected(null)}
          style={StyleSheet.absoluteFillObject}
        >
          <BlurView
            tint="dark"
            intensity={55}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.modalContent}>
            <View
              style={[
                styles.modalInner,
                {
                  backgroundColor: theme.ui.level2,
                  borderColor: theme.ui.level3,
                },
              ]}
            >
              {/* Başlık */}
              <Text
                allowFontScaling={false}
                style={[styles.modalTitle, { color: theme.accent }]}
              >
                {selected.title}
              </Text>
              {/* Arapça */}
              <View
                style={[
                  styles.arabicBox,
                  {
                    backgroundColor: `${theme.warning}12`,
                    borderColor: `${theme.warning}44`,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.arabicText, { color: theme.warning }]}
                >
                  {selected.arabic}
                </Text>
              </View>
              {/* Latin */}
              <Text
                allowFontScaling={false}
                style={[styles.latinText, { color: theme.text.level3 }]}
              >
                {selected.content}
              </Text>

              <TouchableOpacity
                onPress={() => setSelected(null)}
                style={[styles.closeBtn, { backgroundColor: theme.ui.level3 }]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.closeBtnText, { color: theme.text.level2 }]}
                >
                  Kapat
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ─── Abdest verisi ───────────────────────────────────────
const ABDEST_DATA = [
  {
    id: "1",
    tur: "Namaz Abdesti (Vudu)",
    icon: "water-outline",
    iconFamily: "Ionicons",
    color: "#4fc3f7",
    aciklama:
      "Belirli azaları usulüne uygun olarak yıkamak ve bazılarını meshetmekten ibaret olan manevi temizliktir.",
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
    ozellikler: [
      "Su israfından kaçınmak sünnetir.",
      "Abdest sırasında Kıble'ye dönmek faziletlidir.",
      "Sonunda Kelime-i Şehadet getirmek tavsiye edilir.",
    ],
  },
  {
    id: "2",
    tur: "Gusül Abdesti (Boy Abdesti)",
    icon: "shower-outline",
    iconFamily: "Ionicons",
    color: "#81c784",
    aciklama: "Tüm vücudun iğne ucu kadar kuru yer kalmadan yıkanmasıdır.",
    niyet: "Niyet ettim Allah rızası için gusül abdesti almaya.",
    adimlar: [
      "Eller yıkanır ve vücutta varsa kirlilikler temizlenir.",
      "Ağza bolca su verilip boğaza kadar çalkalanır (3 kez).",
      "Burna geniz sızlayacak şekilde su çekilip temizlenir (3 kez).",
      "Önce başa, sonra sağ ve sol omuza su dökülerek tüm vücut yıkanır.",
      "Suyun ulaşmadığı hiçbir nokta kalmamalıdır.",
    ],
    ozellikler: [
      "Cuma ve Bayram namazları öncesi gusül almak sünnettir.",
      "Gusül alırken konuşmamak ve avret yerlerini örtmek edeptendir.",
    ],
  },
  {
    id: "3",
    tur: "Teyemmüm",
    icon: "leaf-outline",
    iconFamily: "Ionicons",
    color: "#ffb74d",
    aciklama:
      "Su bulunmadığında veya kullanılamadığında toprakla yapılan sembolik temizliktir.",
    niyet: "Niyet ettim Allah rızası için teyemmüm almaya.",
    adimlar: [
      "Eller temiz toprağa veya toprak cinsinden bir maddeye vurulur.",
      "Avuç içleriyle yüzün tamamı bir kez meshedilir.",
      "Eller tekrar toprağa vurulur ve fazla toz silkelenir.",
      "Sol el ile sağ kol, sağ el ile sol kol dirseklere kadar meshedilir.",
    ],
    ozellikler: [
      "İslam'ın kolaylık dini olduğunun en büyük kanıtıdır.",
      "Su bulunduğu anda teyemmüm bozulur.",
    ],
  },
];

// ─── AbdestContent ───────────────────────────────────────
const AbdestContent = () => {
  const theme = useTheme();
  const [openId, setOpenId] = useState<string | null>("1");

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 10, paddingBottom: 120 }}
    >
      {ABDEST_DATA.map((item) => {
        const isOpen = openId === item.id;
        return (
          <View
            key={item.id}
            style={[
              styles.abdestCard,
              {
                backgroundColor: theme.ui.level2,
                borderColor: theme.ui.level3,
              },
            ]}
          >
            {/* Başlık */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setOpenId(isOpen ? null : item.id)}
              style={styles.abdestHeader}
            >
              <View
                style={[
                  styles.abdestIconWrap,
                  { backgroundColor: `${item.color}18` },
                ]}
              >
                <IconSymbol
                  family={item.iconFamily as any}
                  name={item.icon as any}
                  size={20}
                  color={item.color}
                />
              </View>
              <Text
                allowFontScaling={false}
                style={[styles.abdestTitle, { color: theme.text.level1 }]}
              >
                {item.tur}
              </Text>
              <IconSymbol
                family="Ionicons"
                name={isOpen ? "chevron-up" : "chevron-down"}
                size={16}
                color={theme.text.level4}
              />
            </TouchableOpacity>

            {isOpen && (
              <View style={styles.abdestBody}>
                <Text
                  allowFontScaling={false}
                  style={[styles.abdestAciklama, { color: theme.text.level4 }]}
                >
                  {item.aciklama}
                </Text>

                {/* Niyet */}
                <View
                  style={[
                    styles.niyetBox,
                    {
                      backgroundColor: `${item.color}12`,
                      borderLeftColor: item.color,
                    },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[styles.niyetLabel, { color: item.color }]}
                  >
                    Niyet
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={[styles.niyetText, { color: theme.text.level3 }]}
                  >
                    "{item.niyet}"
                  </Text>
                </View>

                {/* Adımlar */}
                <Text
                  allowFontScaling={false}
                  style={[styles.sectionLabel, { color: theme.text.level5 }]}
                >
                  ADIMLAR
                </Text>
                {item.adimlar.map((step, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.stepRow,
                      { backgroundColor: theme.ui.level3 },
                    ]}
                  >
                    <View
                      style={[styles.stepNum, { backgroundColor: item.color }]}
                    >
                      <Text allowFontScaling={false} style={styles.stepNumText}>
                        {idx + 1}
                      </Text>
                    </View>
                    <Text
                      allowFontScaling={false}
                      style={[styles.stepText, { color: theme.text.level3 }]}
                    >
                      {step}
                    </Text>
                  </View>
                ))}

                {/* Özellikler */}
                <Text
                  allowFontScaling={false}
                  style={[styles.sectionLabel, { color: theme.text.level5 }]}
                >
                  BİLGİ
                </Text>
                {item.ozellikler.map((f, idx) => (
                  <View key={idx} style={styles.featureRow}>
                    <IconSymbol
                      family="Ionicons"
                      name="checkmark-circle"
                      size={14}
                      color={item.color}
                    />
                    <Text
                      allowFontScaling={false}
                      style={[styles.featureText, { color: theme.text.level4 }]}
                    >
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
};

// ─── Ana Ekran ───────────────────────────────────────────
const CATEGORIES = [
  { label: "Namaz", icon: "pray", family: "FontAwesome5" },
  {
    label: "Sureler",
    icon: "book-open-variant",
    family: "MaterialCommunityIcons",
  },
  { label: "Abdest", icon: "water-outline", family: "Ionicons" },
];

const IslamicInformation = () => {
  const theme = useTheme();
  const [category, setCategory] = useState(0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backBtn}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level3}
          />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text
            allowFontScaling={false}
            style={[styles.headerTitle, { color: theme.text.level1 }]}
          >
            İslami Bilgiler
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.headerSub, { color: theme.text.level5 }]}
          >
            Namaz · Sure · Abdest
          </Text>
        </View>
        <IconSymbol
          family="FontAwesome5"
          name="graduation-cap"
          size={22}
          color={theme.accent}
        />
      </View>

      {/* Kategori sekmeler */}
      <View style={[styles.catRow, { backgroundColor: theme.ui.level2 }]}>
        {CATEGORIES.map((c, i) => {
          const active = category === i;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => setCategory(i)}
              style={[
                styles.catBtn,
                active && { backgroundColor: theme.ui.level3 },
              ]}
              activeOpacity={0.8}
            >
              <IconSymbol
                family={c.family as any}
                name={c.icon as any}
                size={16}
                color={active ? theme.accent : theme.text.level4}
              />
              <Text
                allowFontScaling={false}
                style={[
                  styles.catLabel,
                  {
                    color: active ? theme.accent : theme.text.level4,
                    fontWeight: active ? "700" : "500",
                  },
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* İçerik */}
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 10 }}>
        {category === 0 && <NamazContent />}
        {category === 1 && <SurelerContent />}
        {category === 2 && <AbdestContent />}
      </View>
    </SafeAreaView>
  );
};

export default IslamicInformation;

const styles = StyleSheet.create({
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  headerSub: { fontSize: 11, marginTop: 1 },

  // Kategori sekmesi
  catRow: {
    flexDirection: "row",
    marginHorizontal: 14,
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginBottom: 4,
  },
  catBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  catLabel: { fontSize: 13 },

  // Alt sekme (Namaz)
  subTabRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
    gap: 3,
    marginBottom: 10,
  },
  subTab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 9,
  },
  subTabText: { fontSize: 12, fontWeight: "600" },

  // Namaz kartı
  namazCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  namazCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    gap: 10,
  },
  namazIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  namazTitle: { flex: 1, fontSize: 15, fontWeight: "600" },
  namazDetails: { paddingHorizontal: 12, paddingBottom: 12, gap: 10 },
  detailBlock: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailType: { fontSize: 13, fontWeight: "700" },
  detailRakatCount: { fontSize: 11, fontWeight: "500" },
  rakatWrap: { paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  rakatBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
  },
  rakatBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 8,
    borderRadius: 8,
  },
  stepDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  stepText: { flex: 1, fontSize: 13, lineHeight: 19 },

  // Sure kart
  sureCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  sureNumBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  sureNum: { fontSize: 13, fontWeight: "700" },
  sureTitle: { fontSize: 14, fontWeight: "700" },
  sureArabicPreview: { fontSize: 13 },
  sureLatin: { fontSize: 11 },

  // Modal
  modalContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalInner: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalTitle: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  arabicBox: { borderRadius: 12, borderWidth: 1, padding: 14 },
  arabicText: { fontSize: 20, textAlign: "center", lineHeight: 34 },
  latinText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    fontStyle: "italic",
  },
  closeBtn: {
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  closeBtnText: { fontSize: 14, fontWeight: "600" },

  // Abdest
  abdestCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  abdestHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    gap: 10,
  },
  abdestIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  abdestTitle: { flex: 1, fontSize: 15, fontWeight: "600" },
  abdestBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  abdestAciklama: { fontSize: 13, lineHeight: 20 },
  niyetBox: { borderLeftWidth: 3, borderRadius: 10, padding: 10, gap: 4 },
  niyetLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  niyetText: { fontSize: 13, lineHeight: 19, fontStyle: "italic" },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: -4,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepNumText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  featureText: { flex: 1, fontSize: 13, lineHeight: 19 },

  // Boş
  emptyPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 60,
  },
  emptyText: { fontSize: 14 },
});