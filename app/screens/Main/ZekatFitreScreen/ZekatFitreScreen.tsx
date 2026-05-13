import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ─── Sabitler ────────────────────────────────────────────
const TROY_OZ = 31.1035;
const NISAP_G = 80.18;

const DISPLAY_CURRENCIES = [
  { code: "try", symbol: "₺", label: "TRY" },
  { code: "usd", symbol: "$", label: "USD" },
  { code: "eur", symbol: "€", label: "EUR" },
  { code: "gbp", symbol: "£", label: "GBP" },
] as const;

type DisplayCurrency = "try" | "usd" | "eur" | "gbp";

const CURRENCY_NAMES: Record<string, string> = {
  usd: "Amerikan Doları",
  eur: "Euro",
  gbp: "İngiliz Sterlini",
  sar: "Suudi Arabistan Riyali",
  aed: "BAE Dirhemi",
  chf: "İsviçre Frangı",
  cad: "Kanada Doları",
  aud: "Avustralya Doları",
  jpy: "Japon Yeni",
  cny: "Çin Yuanı",
  kwd: "Kuveyt Dinarı",
  qar: "Katar Riyali",
  rub: "Rus Rublesi",
  sgd: "Singapur Doları",
  nzd: "Yeni Zelanda Doları",
  xag: "Gümüş (Gram)",
};

// Modal'da ön planda gösterilecek para birimleri
const FEATURED = [
  "usd", "eur", "gbp", "sar", "aed",
  "chf", "cad", "aud", "jpy", "kwd", "qar", "cny", "xag",
];

// ─── InputRow ────────────────────────────────────────────
const InputRow = ({
  label, placeholder, value, onChangeText, icon, unit,
}: any) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
    <View style={styles.inputContainer}>
      <View style={styles.inputLabelRow}>
        <FontAwesome5 name={icon} size={14} color={theme.text.level3} />
        <Text allowFontScaling={false} style={styles.inputLabel}>{label}</Text>
      </View>
      <View style={styles.inputWrapper}>
        <TextInput
          allowFontScaling={false}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={theme.text.level4}
          keyboardType="numeric"
          value={value}
          onChangeText={onChangeText}
        />
        <Text allowFontScaling={false} style={styles.unitText}>{unit}</Text>
      </View>
    </View>
  );
};

// ─── AssetInputRow ───────────────────────────────────────
const AssetInputRow = ({ asset, updateAsset, removeAsset }: any) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
    <View style={styles.assetContainer}>
      <View style={styles.assetHeader}>
        <Text allowFontScaling={false} style={styles.assetName}>{asset.name}</Text>
        <TouchableOpacity onPress={removeAsset}>
          <Ionicons name="trash-outline" size={18} color={theme.error} />
        </TouchableOpacity>
      </View>
      <View style={styles.inputWrapper}>
        <TextInput
          allowFontScaling={false}
          style={styles.input}
          placeholder="Miktar girin..."
          placeholderTextColor={theme.text.level4}
          keyboardType="numeric"
          value={asset.amount}
          onChangeText={(text: string) => updateAsset(asset.id, text)}
        />
        <Text allowFontScaling={false} style={styles.unitText}>{asset.unit}</Text>
      </View>
      {asset.priceTRY > 0 && !asset.isManual && (
        <Text allowFontScaling={false} style={styles.assetPriceInfo}>
          1 {asset.unit} ≈ {asset.priceTRY.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
        </Text>
      )}
    </View>
  );
};

// ─── ZakatFitreScreen ────────────────────────────────────
const ZakatFitreScreen = () => {
  const theme = useTheme();
  const styles = getStyles(theme);

  const [activeTab, setActiveTab] = useState("zekat");
  const [loading, setLoading] = useState(true);

  // Kurlar: key → (1 TRY cinsinden değer, örn: usd:0.028 = 1 TRY = 0.028 USD)
  const [rates, setRates] = useState<Record<string, number>>({});
  const [goldPriceTRY, setGoldPriceTRY] = useState(0); // TL / gram

  // Offline mod
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [manualGoldPrice, setManualGoldPrice] = useState("");

  // Görüntüleme para birimi
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>("try");

  // Varlıklar ve borç
  const [assets, setAssets] = useState<any[]>([]);
  const [debts, setDebts] = useState("");

  // Zekat sonucu
  const [zakatResult, setZakatResult] = useState<any>(null);

  // Fitre
  const [fitreRate, setFitreRate] = useState("240");
  const [familyMembers, setFamilyMembers] = useState("");
  const [fitreResult, setFitreResult] = useState<any>(null);

  // Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState("");

  useEffect(() => { fetchRates(); }, []);

  // ─── Kurları çek ─────────────────────────────────────
  const fetchRates = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json",
      );
      const data = await res.json();
      const r: Record<string, number> = data.try;

      if (!r?.xau) throw new Error("Altın verisi bulunamadı");

      // 1 TRY = r.xau troy oz → 1 gram = 1 / (r.xau × TROY_OZ) TRY
      const gpt = 1 / (r.xau * TROY_OZ);

      setRates(r);
      setGoldPriceTRY(gpt);
      setIsOfflineMode(false);
      setAssets([
        {
          id: "def-tl",
          key: "try",
          name: "Nakit Para (TL)",
          unit: "TL",
          amount: "",
          priceTRY: 1,
          isManual: true,
        },
        {
          id: "def-usd",
          key: "usd",
          name: "Amerikan Doları",
          unit: "USD",
          amount: "",
          priceTRY: r.usd ? 1 / r.usd : 0,
          isManual: false,
        },
        {
          id: "def-gold",
          key: "xau",
          name: "Altın",
          unit: "Gram",
          amount: "",
          priceTRY: gpt,
          isManual: false,
        },
      ]);
      setLoading(false);
    } catch (e) {
      console.log("Kurlar alınamadı:", e);
      setIsOfflineMode(true);
      setAssets([
        {
          id: "def-tl",
          key: "try",
          name: "Nakit Para (TL)",
          unit: "TL",
          amount: "",
          priceTRY: 1,
          isManual: true,
        },
      ]);
      setLoading(false);
    }
  };

  // ─── Türetilmiş değerler ──────────────────────────────
  const effectiveGoldPrice = isOfflineMode
    ? parseFloat(manualGoldPrice) || 0
    : goldPriceTRY;

  const nisapTRY = NISAP_G * effectiveGoldPrice;

  const displayInfo = DISPLAY_CURRENCIES.find(c => c.code === displayCurrency)!;

  // TRY miktarını seçili para birimine çevir
  const toDisplay = (amountTRY: number) => {
    if (displayCurrency === "try") return amountTRY;
    return amountTRY * (rates[displayCurrency] ?? 1);
  };

  const fmt = (v: number) =>
    v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ─── Modal seçenekleri ────────────────────────────────
  const availableOptions = useMemo(() => {
    if (!Object.keys(rates).length) return [];
    const goldEntry = {
      key: "xau-gram",
      name: "Altın (Gram)",
      unit: "Gram",
      type: "Değerli Metal",
      priceTRY: goldPriceTRY,
    };
    const featured = FEATURED
      .filter(k => rates[k])
      .map(k => ({
        key: k,
        name: CURRENCY_NAMES[k] ?? k.toUpperCase(),
        unit: k === "xag" ? "Gram" : k.toUpperCase(),
        type: k === "xag" ? "Değerli Metal" : "Döviz",
        priceTRY: k === "xag" ? 1 / (rates[k] * TROY_OZ) : 1 / rates[k],
      }));
    return [goldEntry, ...featured];
  }, [rates, goldPriceTRY]);

  const filteredOptions = availableOptions.filter(
    o =>
      o.name.toLowerCase().includes(searchText.toLowerCase()) ||
      o.key.toLowerCase().includes(searchText.toLowerCase()),
  );

  // ─── Hesaplama ────────────────────────────────────────
  const calculateZakat = () => {
    if (effectiveGoldPrice <= 0) {
      setZakatResult({ error: true });
      return;
    }
    let totalTRY = 0;
    assets.forEach(a => { totalTRY += (parseFloat(a.amount) || 0) * a.priceTRY; });
    const debtsTRY = parseFloat(debts) || 0;
    const netTRY = totalTRY - debtsTRY;
    const eligible = netTRY >= nisapTRY;
    setZakatResult({
      eligible,
      netTRY,
      zakatTRY: eligible ? netTRY * 0.025 : 0,
      nisapTRY,
    });
  };

  const calculateFitre = () => {
    const m = parseInt(familyMembers) || 0;
    const r = parseFloat(fitreRate) || 0;
    setFitreResult(m > 0 && r > 0 ? m * r : 0);
  };

  // ─── Varlık yönetimi ──────────────────────────────────
  const handleAddAsset = (option: any) => {
    setAssets(prev => [
      ...prev,
      {
        id: Date.now().toString() + Math.random(),
        key: option.key,
        name: option.name,
        unit: option.unit,
        amount: "",
        priceTRY: option.priceTRY,
        isManual: false,
      },
    ]);
    setModalVisible(false);
    setSearchText("");
  };

  const handleAddManual = () => {
    setAssets(prev => [
      ...prev,
      {
        id: Date.now().toString() + Math.random(),
        key: "manual",
        name: "Özel Varlık (TL)",
        unit: "TL",
        amount: "",
        priceTRY: 1,
        isManual: true,
      },
    ]);
    setModalVisible(false);
    setSearchText("");
  };

  const updateAssetAmount = (id: string, val: string) =>
    setAssets(prev => prev.map(a => a.id === id ? { ...a, amount: val } : a));

  const removeAsset = (id: string) =>
    setAssets(prev => prev.filter(a => a.id !== id));

  // ─── Loading ──────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text allowFontScaling={false} style={{ color: theme.text.level3, marginTop: 10 }}>
          Veriler Çekiliyor...
        </Text>
      </View>
    );
  }

  // ─── Render ───────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <RamadanPattern opacity={0.1} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={32}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <Text allowFontScaling={false} style={styles.headerTitle}>Hesaplamalar</Text>
        <IconSymbol family="Entypo" name="calculator" size={24} color={theme.text.level1} />
      </View>

      {/* Tab menüsü */}
      <View style={styles.tabContainer}>
        {(["zekat", "fitre"] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            {tab === "zekat"
              ? <MaterialCommunityIcons name="gold" size={20} color={activeTab === tab ? theme.text.level1 : theme.text.level3} />
              : <FontAwesome5 name="hand-holding-heart" size={18} color={activeTab === tab ? theme.text.level1 : theme.text.level3} />
            }
            <Text
              allowFontScaling={false}
              style={[styles.tabText, activeTab === tab && styles.tabTextActive]}
            >
              {tab === "zekat" ? "Zekat" : "Fitre"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ═══════════════ ZEKAT ═══════════════ */}
        {activeTab === "zekat" && (
          <View>
            {/* Offline banner */}
            {isOfflineMode && (
              <View style={styles.offlineBanner}>
                <Ionicons name="cloud-offline-outline" size={18} color={theme.warning} />
                <Text
                  allowFontScaling={false}
                  style={[styles.infoText, { color: theme.warning, flex: 1 }]}
                >
                  İnternet bağlantısı kurulamadı. Değerleri manuel girin.
                </Text>
                <TouchableOpacity onPress={fetchRates} style={styles.retryBtn}>
                  <Text allowFontScaling={false} style={styles.retryBtnText}>Tekrar Dene</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Para birimi seçici (online) */}
            {!isOfflineMode && (
              <View style={styles.currencySelector}>
                {DISPLAY_CURRENCIES.map(c => (
                  <TouchableOpacity
                    key={c.code}
                    style={[
                      styles.currencyBtn,
                      displayCurrency === c.code && { backgroundColor: theme.accent },
                    ]}
                    onPress={() => setDisplayCurrency(c.code as DisplayCurrency)}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.currencyBtnText,
                        { color: displayCurrency === c.code ? "#fff" : theme.text.level3 },
                      ]}
                    >
                      {c.symbol} {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Nisap bilgi kartı */}
            {!isOfflineMode ? (
              <View style={styles.infoCard}>
                <Ionicons name="information-circle" size={20} color={theme.accent} />
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={styles.infoText}>
                    Nisap Sınırı (80.18 gr Altın) — 1 gr ≈ {fmt(goldPriceTRY)} ₺
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level1, fontWeight: "bold", fontSize: 16 }}
                  >
                    {displayInfo.symbol} {fmt(toDisplay(nisapTRY))} {displayInfo.label}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <Text allowFontScaling={false} style={styles.cardSectionTitle}>
                  Altın Fiyatı (Manuel)
                </Text>
                <InputRow
                  label="Gram Has Altın Fiyatı"
                  placeholder="Örn: 4500"
                  value={manualGoldPrice}
                  onChangeText={setManualGoldPrice}
                  icon="coins"
                  unit="₺/gr"
                />
                {manualGoldPrice.length > 0 && (
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level4, fontSize: 12, marginTop: -8, marginBottom: 4 }}
                  >
                    Nisap: {fmt(NISAP_G * (parseFloat(manualGoldPrice) || 0))} ₺
                  </Text>
                )}
              </View>
            )}

            {/* Sonuç: hata */}
            {zakatResult?.error && (
              <View style={[styles.resultCard, styles.resultWarning, { marginTop: 12 }]}>
                <Ionicons name="warning-outline" size={22} color={theme.warning} />
                <Text
                  allowFontScaling={false}
                  style={[styles.resultTitle, { color: theme.warning }]}
                >
                  Altın fiyatını girin
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetailText}>
                  Hesaplama için geçerli bir gram altın fiyatı gereklidir.
                </Text>
              </View>
            )}

            {/* Sonuç: hesaplanmış */}
            {zakatResult && !zakatResult.error && (
              <View
                style={[
                  styles.resultCard,
                  zakatResult.eligible ? styles.resultSuccess : styles.resultWarning,
                  { marginTop: 12 },
                ]}
              >
                <Text allowFontScaling={false} style={styles.resultTitle}>
                  {zakatResult.eligible ? "Zekat Vermeniz Gerekiyor" : "Zekat Düşmüyor"}
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetail}>
                  Net Varlık: {displayInfo.symbol} {fmt(toDisplay(zakatResult.netTRY))}
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetail}>
                  Nisap Sınırı: {displayInfo.symbol} {fmt(toDisplay(zakatResult.nisapTRY))}
                </Text>
                {zakatResult.eligible ? (
                  <Text allowFontScaling={false} style={styles.resultAmount}>
                    {displayInfo.symbol} {fmt(toDisplay(zakatResult.zakatTRY))}
                  </Text>
                ) : (
                  <Text allowFontScaling={false} style={styles.resultDetailText}>
                    Net varlığınız nisap miktarının altında olduğu için zekat farz değildir.
                  </Text>
                )}
              </View>
            )}

            {/* Varlıklar kartı */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text allowFontScaling={false} style={styles.cardSectionTitle}>
                  Mal Varlıklarınız
                </Text>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => setModalVisible(true)}
                >
                  <IconSymbol family="Ionicons" name="add" size={18} color={theme.text.level1} />
                  <Text allowFontScaling={false} style={styles.addBtnText}>Ekle</Text>
                </TouchableOpacity>
              </View>

              {assets.length === 0 ? (
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level3, textAlign: "center", marginBottom: 20 }}
                >
                  Henüz varlık eklemediniz.
                </Text>
              ) : (
                assets.map(item => (
                  <AssetInputRow
                    key={item.id}
                    asset={item}
                    updateAsset={updateAssetAmount}
                    removeAsset={() => removeAsset(item.id)}
                  />
                ))
              )}

              <Text
                allowFontScaling={false}
                style={[styles.cardSectionTitle, { marginTop: 10, color: theme.error }]}
              >
                Giderleriniz
              </Text>
              <InputRow
                label="Borçlar"
                placeholder="0"
                value={debts}
                onChangeText={setDebts}
                icon="hand-holding-usd"
                unit="₺"
              />
              <TouchableOpacity style={styles.calculateBtn} onPress={calculateZakat}>
                <Text allowFontScaling={false} style={styles.calculateBtnText}>
                  Zekatı Hesapla
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ═══════════════ FİTRE ═══════════════ */}
        {activeTab === "fitre" && (
          <View>
            <View style={styles.infoCardFitre}>
              <Ionicons name="information-circle" size={20} color={theme.success} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={styles.infoText}>
                  Güncel Fitre Bedeli:{" "}
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level1, fontWeight: "bold", fontSize: 14 }}
                  >
                    {fitreRate} ₺
                  </Text>
                </Text>
              </View>
            </View>

            {fitreResult !== null && (
              <View
                style={[styles.resultCard, styles.resultSuccess, { borderColor: theme.success }]}
              >
                <Text allowFontScaling={false} style={styles.resultTitle}>Toplam Fitre Miktarı</Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.resultAmount, { color: theme.success }]}
                >
                  {fitreResult.toLocaleString("tr-TR")} ₺
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetailText}>
                  Kişi başı {fitreRate} ₺ × {familyMembers} kişi
                </Text>
              </View>
            )}

            <View style={styles.card}>
              <Text allowFontScaling={false} style={styles.cardSectionTitle}>Fitre Ayarları</Text>
              <InputRow
                label="Kişi Başı Fitre Tutarı"
                placeholder="Örn: 240"
                value={fitreRate}
                onChangeText={setFitreRate}
                icon="coins"
                unit="₺"
              />
              <InputRow
                label="Ailedeki Kişi Sayısı"
                placeholder="Örn: 4"
                value={familyMembers}
                onChangeText={setFamilyMembers}
                icon="users"
                unit="Kişi"
              />
              <TouchableOpacity
                style={[styles.calculateBtn, { backgroundColor: theme.success }]}
                onPress={calculateFitre}
              >
                <Text allowFontScaling={false} style={styles.calculateBtnText}>
                  Fitreyi Hesapla
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ═══════════════ VARLIK EKLEME MODALI ═══════════════ */}
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => { setModalVisible(false); setSearchText(""); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false} style={styles.modalTitle}>
                Ne Eklemek İstiyorsunuz?
              </Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); setSearchText(""); }}>
                <Ionicons name="close" size={24} color={theme.text.level3} />
              </TouchableOpacity>
            </View>

            {/* Arama */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={theme.text.level4} />
              <TextInput
                allowFontScaling={false}
                style={styles.searchInput}
                placeholder="Para birimi veya varlık ara..."
                placeholderTextColor={theme.text.level4}
                value={searchText}
                onChangeText={setSearchText}
              />
              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText("")}>
                  <Ionicons name="close-circle" size={20} color={theme.text.level4} />
                </TouchableOpacity>
              )}
            </View>

            {/* Manuel ekleme butonu */}
            <View style={styles.modalManualSection}>
              <TouchableOpacity style={styles.modalManualBtn} onPress={handleAddManual}>
                <Ionicons name="cash-outline" size={20} color={theme.success} />
                <Text
                  allowFontScaling={false}
                  style={[styles.modalManualBtnText, { flex: 1 }]}
                >
                  Manuel Varlık Ekle (Ev, Araç, Nakit TL...)
                </Text>
                <IconSymbol family="Ionicons" name="add" size={18} color={theme.success} />
              </TouchableOpacity>
            </View>

            {/* Para birimi listesi */}
            {isOfflineMode ? (
              <Text
                allowFontScaling={false}
                style={{ color: theme.text.level4, textAlign: "center", marginTop: 20 }}
              >
                Çevrimiçi olduğunuzda daha fazla varlık ekleyebilirsiniz.
              </Text>
            ) : (
              <FlatList
                data={filteredOptions}
                keyExtractor={item => item.key}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalOption}
                    onPress={() => handleAddAsset(item)}
                  >
                    <View>
                      <Text allowFontScaling={false} style={styles.modalOptionName}>
                        {item.name}
                      </Text>
                      <Text allowFontScaling={false} style={styles.modalOptionType}>
                        {item.type}
                      </Text>
                    </View>
                    <Text allowFontScaling={false} style={styles.modalOptionPrice}>
                      ≈ {item.priceTRY.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
                    </Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={() => (
                  <Text
                    allowFontScaling={false}
                    style={{ color: theme.text.level3, textAlign: "center", marginTop: 20 }}
                  >
                    Sonuç bulunamadı.
                  </Text>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default ZakatFitreScreen;

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.ui.level1, paddingHorizontal: 16 },
    header: {
      marginTop: 60, marginBottom: 20,
      flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10,
    },
    headerTitle: { color: theme.text.level1, fontSize: 26, fontWeight: "bold" },

    tabContainer: {
      flexDirection: "row", backgroundColor: theme.ui.level2,
      borderRadius: 12, padding: 4, marginBottom: 20,
    },
    tabButton: {
      flex: 1, flexDirection: "row", alignItems: "center",
      justifyContent: "center", paddingVertical: 12, borderRadius: 10, gap: 8,
    },
    tabActive: { backgroundColor: theme.accent },
    tabText: { color: theme.text.level3, fontSize: 16, fontWeight: "600" },
    tabTextActive: { color: theme.text.level1 },

    // Para birimi seçici
    currencySelector: {
      flexDirection: "row", backgroundColor: theme.ui.level2,
      borderRadius: 12, padding: 4, gap: 4, marginBottom: 12,
    },
    currencyBtn: {
      flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8,
    },
    currencyBtnText: { fontSize: 12, fontWeight: "700" },

    infoCard: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: `${theme.accent}1A`, padding: 12,
      borderRadius: 12, marginBottom: 12, borderWidth: 1,
      borderColor: `${theme.accent}4D`, gap: 10,
    },
    infoCardFitre: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: `${theme.success}1A`, padding: 12,
      borderRadius: 12, marginBottom: 16, borderWidth: 1,
      borderColor: `${theme.success}4D`, gap: 10,
    },
    infoText: { color: theme.text.level2, fontSize: 13, marginBottom: 4 },

    card: { backgroundColor: theme.ui.level2, borderRadius: 16, padding: 16, marginTop: 12 },
    cardHeaderRow: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center",
      borderBottomWidth: 1, borderBottomColor: theme.ui.level4,
      paddingBottom: 8, marginBottom: 16,
    },
    cardSectionTitle: { color: theme.text.level1, fontSize: 16, fontWeight: "bold" },

    addBtn: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: theme.accent, paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 8, gap: 4,
    },
    addBtnText: { color: theme.text.level1, fontWeight: "bold", fontSize: 12 },

    inputContainer: { marginBottom: 16 },
    inputLabelRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
    inputLabel: { color: theme.text.level3, fontSize: 14, fontWeight: "500" },
    inputWrapper: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: theme.ui.level1, borderRadius: 15,
      borderWidth: 1, borderColor: theme.ui.level4, paddingHorizontal: 12,
    },
    input: { flex: 1, color: theme.text.level1, height: 45, fontSize: 16 },
    unitText: { color: theme.text.level4, fontSize: 14, fontWeight: "bold", marginLeft: 8 },

    assetContainer: {
      backgroundColor: theme.ui.level1, padding: 12,
      borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: theme.ui.level4,
    },
    assetHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    assetName: { color: theme.accent, fontWeight: "bold", fontSize: 14 },
    assetPriceInfo: { color: theme.success, fontSize: 11, marginTop: 6, textAlign: "right" },

    calculateBtn: {
      backgroundColor: theme.accent, paddingVertical: 14,
      borderRadius: 12, alignItems: "center", marginTop: 10,
    },
    calculateBtnText: { color: theme.text.level1, fontSize: 16, fontWeight: "bold" },

    resultCard: {
      backgroundColor: theme.glass, borderRadius: 16,
      padding: 12, alignItems: "center", borderWidth: 1,
    },
    resultSuccess: { borderColor: theme.accent },
    resultWarning: { borderColor: theme.warning },
    resultTitle: { color: theme.text.level1, fontSize: 18, fontWeight: "bold", marginBottom: 6 },
    resultDetail: { color: theme.text.level3, fontSize: 14, marginBottom: 4 },
    resultAmount: { color: theme.accent, fontSize: 32, fontWeight: "bold" },
    resultDetailText: {
      color: theme.text.level3, fontSize: 13, textAlign: "center", lineHeight: 20,
    },

    modalOverlay: { flex: 1, backgroundColor: theme.glass, justifyContent: "flex-end" },
    modalContainer: {
      backgroundColor: theme.ui.level2, borderTopLeftRadius: 20,
      borderTopRightRadius: 20, height: "75%", paddingVertical: 16,
    },
    modalHeader: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center",
      paddingHorizontal: 16, marginBottom: 12,
    },
    modalTitle: { color: theme.text.level1, fontSize: 18, fontWeight: "bold" },
    modalManualSection: { paddingHorizontal: 16, marginBottom: 12 },
    modalManualBtn: {
      flexDirection: "row", backgroundColor: `${theme.success}1A`,
      borderColor: theme.success, borderWidth: 1, padding: 12,
      borderRadius: 10, alignItems: "center", gap: 10,
    },
    modalManualBtnText: { color: theme.success, fontWeight: "bold" },
    modalOption: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center",
      paddingVertical: 12, paddingHorizontal: 16,
      borderBottomWidth: 1, borderBottomColor: theme.ui.level4,
    },
    modalOptionName: { color: theme.text.level1, fontSize: 15, fontWeight: "bold" },
    modalOptionType: { color: theme.text.level4, fontSize: 12, marginTop: 2 },
    modalOptionPrice: { color: theme.accent, fontWeight: "bold" },

    searchContainer: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: theme.ui.level1, marginHorizontal: 16, marginBottom: 10,
      paddingHorizontal: 12, borderRadius: 10, borderWidth: 1,
      borderColor: theme.ui.level4, height: 45,
    },
    searchInput: { flex: 1, color: theme.text.level1, marginLeft: 10, fontSize: 15 },

    offlineBanner: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: `${theme.warning}1A`, borderWidth: 1,
      borderColor: `${theme.warning}4D`, borderRadius: 12,
      padding: 12, marginBottom: 12, gap: 8,
    },
    retryBtn: {
      backgroundColor: theme.warning, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
    },
    retryBtnText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  });
