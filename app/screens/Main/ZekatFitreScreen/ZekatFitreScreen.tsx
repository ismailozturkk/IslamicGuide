import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { parseAmount } from "@/utils/parseAmount";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
const RATES_URL =
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json";
const RATES_CACHE_KEY = "zakat_rates_cache";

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
        <View style={styles.inputIconBadge}>
          <FontAwesome5 name={icon} size={12} color={theme.accent} />
        </View>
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
  const amount = parseAmount(asset.amount);
  const totalTRY = amount * asset.priceTRY;

  return (
    <View style={styles.assetContainer}>
      <View style={styles.assetHeader}>
        <View style={styles.assetTitleWrap}>
          <View style={styles.assetIconBadge}>
            <FontAwesome5 name={asset.key === "xau" || asset.key === "xau-gram" ? "coins" : "wallet"} size={13} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text allowFontScaling={false} style={styles.assetName}>{asset.name}</Text>
            {asset.priceTRY > 0 && !asset.isManual && (
              <Text allowFontScaling={false} style={styles.assetPriceInfo}>
                1 {asset.unit} ≈ {asset.priceTRY.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
              </Text>
            )}
          </View>
        </View>
        <TouchableOpacity onPress={removeAsset} style={styles.assetDeleteBtn}>
          <Ionicons name="trash-outline" size={18} color={theme.error} />
        </TouchableOpacity>
      </View>
      <View style={styles.assetBodyRow}>
        <View style={[styles.inputWrapper, { flex: 1 }]}>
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
        <View style={styles.assetTotalBox}>
          <Text allowFontScaling={false} style={styles.assetTotalLabel}>Değer</Text>
          <Text allowFontScaling={false} style={styles.assetTotalValue} numberOfLines={1}>
            {totalTRY.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} ₺
          </Text>
        </View>
      </View>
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

  // İnternet yokken kullanılan kayıtlı kurların tarihi (güncelse null)
  const [ratesDate, setRatesDate] = useState<string | null>(null);

  // Offline mod
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [manualGoldPrice, setManualGoldPrice] = useState("");

  // Görüntüleme para birimi
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>("try");

  // Varlıklar ve borç
  const [assets, setAssets] = useState<any[]>([]);
  const [debtTRY, setDebtTRY] = useState("");
  const [debtUSD, setDebtUSD] = useState("");
  const [debtGold, setDebtGold] = useState("");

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
  const applyRates = (r: Record<string, number>) => {
    // 1 TRY = r.xau troy oz → 1 gram = 1 / (r.xau × TROY_OZ) TRY
    const gpt = 1 / (r.xau * TROY_OZ);
    const usdPrice = r.usd ? 1 / r.usd : 0;
    setRates(r);
    setGoldPriceTRY(gpt);
    setIsOfflineMode(false);
    // Kullanıcının girdiği miktarlar korunur, yalnızca fiyatlar yenilenir.
    setAssets((prev) => {
      const priceOf = (key: string) =>
        key === "xau" || key === "xau-gram"
          ? gpt
          : key === "xag"
            ? 1 / (r.xag * TROY_OZ)
            : 1 / r[key];
      const kept = prev.map((a) => (a.isManual ? a : { ...a, priceTRY: priceOf(a.key) }));
      const defaults = [
        { id: "def-tl", key: "try", name: "Nakit Para (TL)", unit: "TL", amount: "", priceTRY: 1, isManual: true },
        { id: "def-usd", key: "usd", name: "Amerikan Doları", unit: "USD", amount: "", priceTRY: usdPrice, isManual: false },
        { id: "def-gold", key: "xau", name: "Altın", unit: "Gram", amount: "", priceTRY: gpt, isManual: false },
      ];
      return [...kept, ...defaults.filter((d) => !kept.some((a) => a.id === d.id))];
    });
  };

  const fetchRates = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      setLoading(true);
      const res = await fetch(RATES_URL, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.try?.xau) throw new Error("Altın verisi bulunamadı");
      applyRates(data.try);
      setRatesDate(null);
      AsyncStorage.setItem(
        RATES_CACHE_KEY,
        JSON.stringify({ rates: data.try, savedAt: Date.now() }),
      ).catch(() => {});
    } catch (e) {
      if (__DEV__) console.log("Kurlar alınamadı:", e);
      const cached = await AsyncStorage.getItem(RATES_CACHE_KEY)
        .then((raw) => (raw ? JSON.parse(raw) : null))
        .catch(() => null);
      if (cached?.rates?.xau) {
        applyRates(cached.rates);
        setRatesDate(new Date(cached.savedAt).toLocaleDateString("tr-TR"));
      } else {
        setIsOfflineMode(true);
        setAssets((prev) =>
          prev.length > 0
            ? prev
            : [{ id: "def-tl", key: "try", name: "Nakit Para (TL)", unit: "TL", amount: "", priceTRY: 1, isManual: true }],
        );
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  // ─── Türetilmiş değerler ──────────────────────────────
  const effectiveGoldPrice = isOfflineMode
    ? parseAmount(manualGoldPrice)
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

  const totalAssetsTRY = assets.reduce(
    (sum, asset) => sum + parseAmount(asset.amount) * asset.priceTRY,
    0,
  );
  const usdDebtTRY = parseAmount(debtUSD) * (rates.usd ? 1 / rates.usd : 0);
  const goldDebtTRY = parseAmount(debtGold) * effectiveGoldPrice;
  const debtsTRY = parseAmount(debtTRY) + usdDebtTRY + goldDebtTRY;
  const netPreviewTRY = totalAssetsTRY - debtsTRY;
  const nisapProgress = nisapTRY > 0
    ? Math.min(Math.max(netPreviewTRY / nisapTRY, 0), 1)
    : 0;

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
    assets.forEach(a => { totalTRY += parseAmount(a.amount) * a.priceTRY; });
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
    const r = parseAmount(fitreRate);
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
      <View style={styles.loadingScreen}>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text allowFontScaling={false} style={styles.loadingTitle}>
            Piyasa verileri hazırlanıyor
          </Text>
          <Text allowFontScaling={false} style={styles.loadingSubtitle}>
            Altın ve döviz kurları güncelleniyor.
          </Text>
        </View>
      </View>
    );
  }

  const Metric = ({
    label,
    value,
    tone = "default",
  }: {
    label: string;
    value: string;
    tone?: "default" | "success" | "danger";
  }) => (
    <View style={styles.metricBox}>
      <Text allowFontScaling={false} style={styles.metricLabel}>{label}</Text>
      <Text
        allowFontScaling={false}
        style={[
          styles.metricValue,
          tone === "success" && { color: theme.success },
          tone === "danger" && { color: theme.error },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );

  const SectionTitle = ({
    icon,
    title,
    subtitle,
  }: {
    icon: string;
    title: string;
    subtitle?: string;
  }) => (
    <View style={styles.sectionTitleRow}>
      <View style={styles.sectionIconBadge}>
        <IconSymbol family="Ionicons" name={icon} size={16} color={theme.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text allowFontScaling={false} style={styles.cardSectionTitle}>
          {title}
        </Text>
        {!!subtitle && (
          <Text allowFontScaling={false} style={styles.sectionSubtitle}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );

  // ─── Render ───────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <RamadanPattern opacity={0.1} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.headerAction}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={24}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text allowFontScaling={false} style={styles.headerEyebrow}>HESAPLAMA</Text>
          <Text allowFontScaling={false} style={styles.headerTitle}>Zekat & Fitre</Text>
        </View>
        <View style={styles.headerIcon}>
          <IconSymbol family="Entypo" name="calculator" size={20} color={theme.accent} />
        </View>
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
        contentContainerStyle={styles.scrollContent}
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
                <View style={styles.infoIconBadge}>
                  <Ionicons name="information-circle" size={18} color={theme.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text allowFontScaling={false} style={styles.infoText}>
                    Nisap Sınırı (80.18 gr Altın)
                  </Text>
                  <Text allowFontScaling={false} style={styles.infoValue}>
                    {displayInfo.symbol} {fmt(toDisplay(nisapTRY))} {displayInfo.label}
                  </Text>
                  <Text allowFontScaling={false} style={styles.infoMuted}>
                    1 gr altın ≈ {fmt(goldPriceTRY)} ₺
                    {ratesDate ? `  •  Çevrimdışı: ${ratesDate} kurları` : ""}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <SectionTitle
                  icon="create-outline"
                  title="Altın Fiyatı"
                  subtitle="İnternet yoksa gram altın fiyatını manuel girin."
                />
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
                    Nisap: {fmt(NISAP_G * parseAmount(manualGoldPrice))} ₺
                  </Text>
                )}
              </View>
            )}

            <View style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <View>
                  <Text allowFontScaling={false} style={styles.summaryTitle}>
                    Canlı Önizleme
                  </Text>
                  <Text allowFontScaling={false} style={styles.summarySubtitle}>
                    Girdiğiniz değerlere göre net varlık.
                  </Text>
                </View>
                <View style={styles.summaryPill}>
                  <Text allowFontScaling={false} style={styles.summaryPillText}>
                    {Math.round(nisapProgress * 100)}%
                  </Text>
                </View>
              </View>
              <View style={styles.metricGrid}>
                <Metric label="Varlık" value={`${displayInfo.symbol} ${fmt(toDisplay(totalAssetsTRY))}`} />
                <Metric label="Borç" value={`${displayInfo.symbol} ${fmt(toDisplay(debtsTRY))}`} tone="danger" />
                <Metric label="Net" value={`${displayInfo.symbol} ${fmt(toDisplay(netPreviewTRY))}`} tone="success" />
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${nisapProgress * 100}%` }]} />
              </View>
            </View>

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
                <SectionTitle
                  icon="wallet-outline"
                  title="Mal Varlıklarınız"
                  subtitle="Nakit, döviz, altın ve özel varlıklar."
                />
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

              <View style={styles.debtSection}>
                <SectionTitle
                  icon="remove-circle-outline"
                  title="Borçlarınız"
                  subtitle="TL, dolar ve altın borçları net varlıktan düşülür."
                />
                <View style={styles.debtSummary}>
                  <Text allowFontScaling={false} style={styles.debtSummaryLabel}>
                    Toplam Borç
                  </Text>
                  <Text allowFontScaling={false} style={styles.debtSummaryValue}>
                    {displayInfo.symbol} {fmt(toDisplay(debtsTRY))}
                  </Text>
                </View>
              </View>
              <View style={styles.debtGrid}>
                <InputRow
                  label="TL Borcu"
                  placeholder="0"
                  value={debtTRY}
                  onChangeText={setDebtTRY}
                  icon="lira-sign"
                  unit="₺"
                />
                <InputRow
                  label="Dolar Borcu"
                  placeholder="0"
                  value={debtUSD}
                  onChangeText={setDebtUSD}
                  icon="dollar-sign"
                  unit="$"
                />
                <InputRow
                  label="Altın Borcu"
                  placeholder="0"
                  value={debtGold}
                  onChangeText={setDebtGold}
                  icon="coins"
                  unit="gr"
                />
              </View>
              {isOfflineMode && (
                <Text allowFontScaling={false} style={styles.debtHint}>
                  Dolar borcu çevrimiçi kur verisi olmadan hesaplamaya dahil edilmez.
                </Text>
              )}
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
            <View style={styles.fitreHero}>
              <View style={styles.fitreHeroIcon}>
                <FontAwesome5 name="hand-holding-heart" size={22} color={theme.success} />
              </View>
              <View>
                <Text allowFontScaling={false} style={styles.fitreHeroLabel}>
                  Kişi Başı Fitre
                </Text>
                <Text allowFontScaling={false} style={styles.fitreHeroAmount}>
                  {fitreRate} ₺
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
              <SectionTitle
                icon="people-outline"
                title="Fitre Ayarları"
                subtitle="Kişi başı tutarı ve kişi sayısını girin."
              />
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
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false} style={styles.modalTitle}>
                Varlık Ekle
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
    loadingScreen: {
      flex: 1,
      backgroundColor: theme.ui.level1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    loadingCard: {
      width: "100%",
      backgroundColor: theme.ui.level2,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      padding: 24,
      alignItems: "center",
    },
    loadingTitle: {
      color: theme.text.level1,
      fontSize: 16,
      fontWeight: "800",
      marginTop: 12,
    },
    loadingSubtitle: {
      color: theme.text.level4,
      fontSize: 13,
      marginTop: 4,
      textAlign: "center",
    },
    scrollContent: { paddingBottom: 110 },
    header: {
      marginTop: 56,
      marginBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    headerAction: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: theme.ui.level2,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTextWrap: { flex: 1 },
    headerEyebrow: {
      color: theme.accent,
      fontSize: 12,
      fontWeight: "800",
    },
    headerTitle: {
      color: theme.text.level1,
      fontSize: 24,
      fontWeight: "900",
      marginTop: 1,
    },
    headerIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: `${theme.accent}18`,
      borderWidth: 1,
      borderColor: `${theme.accent}40`,
      justifyContent: "center",
      alignItems: "center",
    },

    tabContainer: {
      flexDirection: "row",
      backgroundColor: theme.ui.level2,
      borderRadius: 14,
      padding: 4,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    tabButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 11,
      borderRadius: 11,
      gap: 8,
    },
    tabActive: { backgroundColor: theme.accent },
    tabText: { color: theme.text.level3, fontSize: 15, fontWeight: "800" },
    tabTextActive: { color: theme.text.level1 },

    currencySelector: {
      flexDirection: "row",
      backgroundColor: theme.ui.level2,
      borderRadius: 14,
      padding: 4,
      gap: 4,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    currencyBtn: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 9,
      borderRadius: 10,
    },
    currencyBtnText: { fontSize: 12, fontWeight: "700" },

    infoCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: `${theme.accent}14`,
      padding: 14,
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: `${theme.accent}35`,
      gap: 12,
    },
    infoIconBadge: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: `${theme.accent}20`,
      alignItems: "center",
      justifyContent: "center",
    },
    infoText: { color: theme.text.level3, fontSize: 12, marginBottom: 2 },
    infoValue: {
      color: theme.text.level1,
      fontWeight: "900",
      fontSize: 17,
    },
    infoMuted: { color: theme.text.level4, fontSize: 11, marginTop: 2 },

    summaryCard: {
      backgroundColor: theme.ui.level2,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      padding: 14,
      marginBottom: 12,
    },
    summaryHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginBottom: 12,
    },
    summaryTitle: { color: theme.text.level1, fontSize: 16, fontWeight: "900" },
    summarySubtitle: { color: theme.text.level4, fontSize: 12, marginTop: 2 },
    summaryPill: {
      minWidth: 46,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: `${theme.success}1F`,
      alignItems: "center",
      borderWidth: 1,
      borderColor: `${theme.success}45`,
    },
    summaryPillText: { color: theme.success, fontSize: 12, fontWeight: "900" },
    metricGrid: { flexDirection: "row", gap: 8 },
    metricBox: {
      flex: 1,
      backgroundColor: theme.ui.level1,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    metricLabel: { color: theme.text.level4, fontSize: 11, fontWeight: "700" },
    metricValue: {
      color: theme.text.level1,
      fontSize: 12,
      fontWeight: "900",
      marginTop: 3,
    },
    progressTrack: {
      height: 7,
      borderRadius: 999,
      backgroundColor: theme.ui.level3,
      overflow: "hidden",
      marginTop: 12,
    },
    progressFill: {
      height: "100%",
      borderRadius: 999,
      backgroundColor: theme.success,
    },

    card: {
      backgroundColor: theme.ui.level2,
      borderRadius: 18,
      padding: 16,
      marginTop: 12,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    cardHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottomWidth: 1,
      borderBottomColor: theme.ui.level3,
      paddingBottom: 12,
      marginBottom: 16,
      gap: 12,
    },
    sectionTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flex: 1,
    },
    sectionIconBadge: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: `${theme.accent}18`,
      justifyContent: "center",
      alignItems: "center",
    },
    cardSectionTitle: { color: theme.text.level1, fontSize: 16, fontWeight: "900" },
    sectionSubtitle: { color: theme.text.level4, fontSize: 11, marginTop: 2 },

    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.accent,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 11,
      gap: 4,
    },
    addBtnText: { color: theme.text.level1, fontWeight: "bold", fontSize: 12 },

    inputContainer: { marginBottom: 16 },
    inputLabelRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
    inputIconBadge: {
      width: 24,
      height: 24,
      borderRadius: 8,
      backgroundColor: `${theme.accent}18`,
      alignItems: "center",
      justifyContent: "center",
    },
    inputLabel: { color: theme.text.level3, fontSize: 13, fontWeight: "800" },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.ui.level1,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      paddingHorizontal: 12,
    },
    input: { flex: 1, color: theme.text.level1, height: 46, fontSize: 16 },
    unitText: { color: theme.text.level4, fontSize: 14, fontWeight: "bold", marginLeft: 8 },

    assetContainer: {
      backgroundColor: theme.ui.level1,
      padding: 12,
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    assetHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 10,
      gap: 10,
    },
    assetTitleWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    assetIconBadge: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: `${theme.accent}18`,
      justifyContent: "center",
      alignItems: "center",
    },
    assetDeleteBtn: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: `${theme.error}14`,
      justifyContent: "center",
      alignItems: "center",
    },
    assetName: { color: theme.text.level1, fontWeight: "900", fontSize: 14 },
    assetPriceInfo: { color: theme.success, fontSize: 11, marginTop: 2 },
    assetBodyRow: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
    },
    assetTotalBox: {
      width: 92,
      borderRadius: 14,
      backgroundColor: `${theme.success}12`,
      borderWidth: 1,
      borderColor: `${theme.success}35`,
      paddingHorizontal: 8,
      justifyContent: "center",
    },
    assetTotalLabel: {
      color: theme.text.level4,
      fontSize: 10,
      fontWeight: "800",
      marginBottom: 2,
    },
    assetTotalValue: {
      color: theme.success,
      fontSize: 12,
      fontWeight: "900",
    },

    debtSection: {
      marginTop: 12,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: theme.ui.level3,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    debtSummary: {
      minWidth: 112,
      borderRadius: 14,
      backgroundColor: `${theme.error}12`,
      borderWidth: 1,
      borderColor: `${theme.error}35`,
      paddingHorizontal: 10,
      paddingVertical: 9,
      alignItems: "flex-end",
    },
    debtSummaryLabel: {
      color: theme.text.level4,
      fontSize: 10,
      fontWeight: "800",
    },
    debtSummaryValue: {
      color: theme.error,
      fontSize: 13,
      fontWeight: "900",
      marginTop: 2,
    },
    debtGrid: {
      marginTop: 14,
    },
    debtHint: {
      color: theme.warning,
      fontSize: 11,
      lineHeight: 16,
      marginTop: -4,
      marginBottom: 8,
    },

    calculateBtn: {
      backgroundColor: theme.accent,
      paddingVertical: 15,
      borderRadius: 14,
      alignItems: "center",
      marginTop: 10,
    },
    calculateBtnText: { color: theme.text.level1, fontSize: 16, fontWeight: "bold" },

    resultCard: {
      backgroundColor: theme.ui.level2,
      borderRadius: 18,
      padding: 16,
      alignItems: "center",
      borderWidth: 1,
    },
    resultSuccess: { borderColor: theme.accent },
    resultWarning: { borderColor: theme.warning },
    resultTitle: { color: theme.text.level1, fontSize: 18, fontWeight: "bold", marginBottom: 6 },
    resultDetail: { color: theme.text.level3, fontSize: 14, marginBottom: 4 },
    resultAmount: { color: theme.accent, fontSize: 32, fontWeight: "bold" },
    resultDetailText: {
      color: theme.text.level3, fontSize: 13, textAlign: "center", lineHeight: 20,
    },

    fitreHero: {
      backgroundColor: `${theme.success}16`,
      borderWidth: 1,
      borderColor: `${theme.success}42`,
      borderRadius: 18,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      marginBottom: 14,
    },
    fitreHeroIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: `${theme.success}20`,
      justifyContent: "center",
      alignItems: "center",
    },
    fitreHeroLabel: { color: theme.text.level3, fontSize: 12, fontWeight: "800" },
    fitreHeroAmount: {
      color: theme.success,
      fontSize: 28,
      fontWeight: "900",
      marginTop: 2,
    },

    modalOverlay: { flex: 1, backgroundColor: theme.glass, justifyContent: "flex-end" },
    modalContainer: {
      backgroundColor: theme.ui.level2,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      height: "78%",
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: theme.ui.level3,
    },
    modalHandle: {
      width: 42,
      height: 4,
      borderRadius: 999,
      backgroundColor: theme.ui.level4,
      alignSelf: "center",
      marginBottom: 12,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 16,
      marginBottom: 12,
    },
    modalTitle: { color: theme.text.level1, fontSize: 18, fontWeight: "900" },
    modalManualSection: { paddingHorizontal: 16, marginBottom: 12 },
    modalManualBtn: {
      flexDirection: "row",
      backgroundColor: `${theme.success}1A`,
      borderColor: `${theme.success}55`,
      borderWidth: 1,
      padding: 12,
      borderRadius: 14,
      alignItems: "center",
      gap: 10,
    },
    modalManualBtnText: { color: theme.success, fontWeight: "bold" },
    modalOption: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 13,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.ui.level3,
      gap: 10,
    },
    modalOptionName: { color: theme.text.level1, fontSize: 15, fontWeight: "bold" },
    modalOptionType: { color: theme.text.level4, fontSize: 12, marginTop: 2 },
    modalOptionPrice: { color: theme.accent, fontWeight: "bold" },

    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.ui.level1,
      marginHorizontal: 16,
      marginBottom: 10,
      paddingHorizontal: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.ui.level3,
      height: 46,
    },
    searchInput: { flex: 1, color: theme.text.level1, marginLeft: 10, fontSize: 15 },

    offlineBanner: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: `${theme.warning}1A`,
      borderWidth: 1,
      borderColor: `${theme.warning}4D`,
      borderRadius: 14,
      padding: 12,
      marginBottom: 12,
      gap: 8,
    },
    retryBtn: {
      backgroundColor: theme.warning,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
    },
    retryBtnText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  });
