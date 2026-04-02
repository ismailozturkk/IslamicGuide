import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

// --- YARDIMCI BİLEŞENLER ---

// 1. Standart Input (Borçlar ve Fitre için)
const InputRow = ({ label, placeholder, value, onChangeText, icon, unit }: any) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
  <View style={styles.inputContainer}>
    <View style={styles.inputLabelRow}>
      <FontAwesome5 name={icon} size={14} color={theme.text.level3} />
      <Text allowFontScaling={false} style={styles.inputLabel}>
        {label}
      </Text>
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
      <Text allowFontScaling={false} style={styles.unitText}>
        {unit}
      </Text>
    </View>
  </View>
  );
};

// 2. Dinamik Varlık Inputu (Altın, Döviz, Manuel TL için)
const AssetInputRow = ({ asset, updateAsset, removeAsset }: any) => {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
    <View style={styles.assetContainer}>
      <View style={styles.assetHeader}>
        <Text allowFontScaling={false} style={styles.assetName}>
          {asset.name}
        </Text>
        <TouchableOpacity onPress={removeAsset}>
          <Ionicons name="trash-outline" size={18} color={theme.error} />
        </TouchableOpacity>
      </View>
      <View style={styles.inputWrapper}>
        <TextInput
          allowFontScaling={false}
          style={styles.input}
          placeholder="Miktar / Adet girin..."
          placeholderTextColor={theme.text.level4}
          keyboardType="numeric"
          value={asset.amount}
          onChangeText={(text) => updateAsset(asset.id, text)}
        />
        <Text allowFontScaling={false} style={styles.unitText}>
          {asset.isManual ? "TL" : asset.type === "Altın" ? "Adet/Gr" : "Birim"}
        </Text>
      </View>
      {!asset.isManual && asset.price > 0 && (
        <Text allowFontScaling={false} style={styles.assetPriceInfo}>
          1 {asset.name} = {asset.price.toLocaleString("tr-TR")} ₺
        </Text>
      )}
    </View>
  );
};

const ZakatFitreScreen = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [activeTab, setActiveTab] = useState("zekat");
  const [loading, setLoading] = useState(true);

  // API Verisi ve Temel Değerler
  const [apiData, setApiData] = useState<any>({}); // Tüm API json'u
  const [baseGoldPrice, setBaseGoldPrice] = useState(0); // Nisap hesaplamak için 24 ayar has altın fiyatı
  const [fitreRate, setFitreRate] = useState("240"); // Fitre Bedeli (Kullanıcı değiştirebilsin diye string)

  // Zekat Varlıkları Listesi (Dinamik)
  // Örnek obje: { id: 1, key: "USD", name: "Amerikan Doları", amount: "100", price: 34.5, type: "Döviz", isManual: false }
  const [assets, setAssets] = useState<any[]>([]);

  // Sabit Giderler
  const [debts, setDebts] = useState("");

  // Sonuçlar
  const [zakatResult, setZakatResult] = useState<any>(null);
  const [familyMembers, setFamilyMembers] = useState("");
  const [fitreResult, setFitreResult] = useState<any>(null);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState(""); // YENİ: Arama çubuğu için state

  useEffect(() => {
    fetchLiveRates();
  }, []);

  const fetchLiveRates = async () => {
    try {
      setLoading(true);

      const response = await fetch("https://finans.truncgil.com/today.json", {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();
      setApiData(data); // Tüm veriyi state'e at

      const parsePrice = (val: any) => {
        if (!val) return 0;
        let rawPrice = String(val);
        // Örn: $4.676,70 ise $ işaretini at
        rawPrice = rawPrice.replace("$", "");
        if (rawPrice.includes(",")) {
          rawPrice = rawPrice.split(".").join("");
          rawPrice = rawPrice.replace(",", ".");
        }
        return parseFloat(rawPrice) || 0;
      };

      // Nisap miktarını hesaplamak için baz alınacak altın (Has Altın veya 24 Ayar Gram)
      const currentGold = parsePrice(
        data["gram-has-altin"]?.Satış || data["gram-altin"]?.Satış,
      );

      if (currentGold <= 0) throw new Error("Altın verisi okunamadı");

      setBaseGoldPrice(currentGold);

      // Başlangıç olarak kullanıcının önüne Nakit TL alanını otomatik ekleyelim
      setAssets([
        {
          id: Date.now().toString(),
          key: "MANUAL_TL",
          name: "Nakit Para (TL)",
          amount: "",
          price: 1,
          type: "Nakit",
          isManual: true, // Sadece TL olanlar true
        },
        {
          id: Date.now().toString() + "1", // Benzersiz ID için string birleştirme
          key: "gram-altin",
          name: "GRAM ALTIN",
          amount: "",
          price: currentGold,
          type: "Altın",
          isManual: false, // API destekli olduğu için FALSE olmalı!
        },
      ]);

      setLoading(false);
    } catch (error) {
      console.log("Kurlar çekilemedi:", error);
      Alert.alert(
        "Hata",
        "Canlı kurlar çekilemedi. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.",
      );
      setLoading(false);
    }
  };

  // --- ZEKAT HESAPLAMA MANTIĞI ---
  const calculateZakat = () => {
    let totalAssetsValue = 0;

    // Listedeki her varlığın miktarını fiyatıyla çarpıp topluyoruz
    assets.forEach((item) => {
      const amount = parseFloat(item.amount) || 0;
      totalAssetsValue += amount * item.price;
    });

    const totalDebts = parseFloat(debts) || 0;
    const netWealth = totalAssetsValue - totalDebts;

    // Nisap: 80.18 Gram Has Altın
    const nisapThreshold = 80.18 * baseGoldPrice;

    if (netWealth >= nisapThreshold) {
      setZakatResult({
        isEligible: true,
        amount: (netWealth * 0.025).toFixed(2), // 1/40
        netWealth: netWealth.toFixed(2),
        nisap: nisapThreshold.toFixed(2),
      });
    } else {
      setZakatResult({
        isEligible: false,
        amount: 0,
        netWealth: netWealth.toFixed(2),
        nisap: nisapThreshold.toFixed(2),
      });
    }
  };

  // --- FİTRE HESAPLAMA MANTIĞI ---
  const calculateFitre = () => {
    const members = parseInt(familyMembers) || 0;
    const currentFitreRate = parseFloat(fitreRate) || 0;

    if (members > 0 && currentFitreRate > 0) {
      setFitreResult(members * currentFitreRate);
    } else {
      setFitreResult(0);
    }
  };

  // --- YENİ VARLIK EKLEME ---
  const handleAddAsset = (key: any, name: any, rawPrice: any, type: any, isManual: any) => {
    // rawPrice formatını düzelt
    let parsedPrice = 1; // Manuel TL ise 1 kalacak
    if (!isManual) {
      let strPrice = String(rawPrice).replace("$", "");
      if (strPrice.includes(",")) {
        strPrice = strPrice.split(".").join("");
        strPrice = strPrice.replace(",", ".");
      }
      parsedPrice = parseFloat(strPrice) || 0;
    }

    const newAsset = {
      id: Date.now().toString() + Math.random().toString(), // Benzersiz ID
      key: key,
      name: name,
      amount: "",
      price: parsedPrice,
      type: type,
      isManual: isManual,
    };

    setAssets([...assets, newAsset]);
    setModalVisible(false);
    setSearchText(""); // Modalı kapatırken aramayı sıfırla
  };

  const updateAssetAmount = (id: any, newAmount: any) => {
    setAssets(
      assets.map((a) => (a.id === id ? { ...a, amount: newAmount } : a)),
    );
  };

  const removeAsset = (id: any) => {
    setAssets(assets.filter((a) => a.id !== id));
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={theme.accent} />
        <Text
          allowFontScaling={false}
          style={{ color: theme.text.level3, marginTop: 10 }}
        >
          Veriler Çekiliyor...
        </Text>
      </View>
    );
  }

  // Modalda listelenecek API verilerini Dizi formatına çevirme
  // Modalda listelenecek API verilerini Dizi formatına çevirme
  const availableOptions = Object.keys(apiData)
    .filter((key) => key !== "Update_Date")
    .map((key) => ({
      key: key,
      name: key.toUpperCase().replace(/-/g, " "), // "ceyrek-altin" -> "CEYREK ALTIN"
      price: apiData[key].Satış,
      type: apiData[key].Tür,
    }));

  // YENİ: Arama metnine göre listeyi filtrele
  const filteredOptions = availableOptions.filter(
    (item) =>
      item.name.toLowerCase().includes(searchText.toLowerCase()) ||
      item.key.toLowerCase().includes(searchText.toLowerCase()),
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <RamadanPattern opacity={0.1} />

      <View style={styles.header}>
        <TouchableOpacity onPress={router.back}>
          <IconSymbol
            family="MaterialCommunityIcons"
            name="keyboard-backspace"
            size={32}
            color={theme.text.level1}
          />
        </TouchableOpacity>
        <Text allowFontScaling={false} style={styles.headerTitle}>
          Hesaplamalar
        </Text>
        <IconSymbol
          family="Entypo"
          name="calculator"
          size={24}
          color={theme.text.level1}
        />
      </View>

      {/* --- TAB MENÜSÜ --- */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "zekat" && styles.tabActive]}
          onPress={() => setActiveTab("zekat")}
        >
          <MaterialCommunityIcons
            name="gold"
            size={20}
            color={activeTab === "zekat" ? theme.text.level1 : theme.text.level3}
          />
          <Text
            allowFontScaling={false}
            style={[
              styles.tabText,
              activeTab === "zekat" && styles.tabTextActive,
            ]}
          >
            Zekat
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "fitre" && styles.tabActive]}
          onPress={() => setActiveTab("fitre")}
        >
          <FontAwesome5
            name="hand-holding-heart"
            size={18}
            color={activeTab === "fitre" ? theme.text.level1 : theme.text.level3}
          />
          <Text
            allowFontScaling={false}
            style={[
              styles.tabText,
              activeTab === "fitre" && styles.tabTextActive,
            ]}
          >
            Fitre
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* === ZEKAT BÖLÜMÜ === */}
        {activeTab === "zekat" && (
          <View>
            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={20} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={styles.infoText}>
                  Güncel Nisap Sınırı (80.18 gr Has Altın):
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{ color: theme.text.level1, fontWeight: "bold", fontSize: 16 }}
                >
                  {(80.18 * baseGoldPrice).toLocaleString("tr-TR")} ₺
                </Text>
              </View>
            </View>

            {zakatResult && (
              <View
                style={[
                  styles.resultCard,
                  zakatResult.isEligible
                    ? styles.resultSuccess
                    : styles.resultWarning,
                ]}
              >
                <Text allowFontScaling={false} style={styles.resultTitle}>
                  {zakatResult.isEligible
                    ? "Zekat Vermeniz Gerekiyor"
                    : "Zekat Düşmüyor"}
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetail}>
                  Net Varlığınız:{" "}
                  {parseFloat(zakatResult.netWealth).toLocaleString("tr-TR")} ₺
                </Text>
                {zakatResult.isEligible ? (
                  <Text allowFontScaling={false} style={styles.resultAmount}>
                    {parseFloat(zakatResult.amount).toLocaleString("tr-TR")} ₺
                  </Text>
                ) : (
                  <Text
                    allowFontScaling={false}
                    style={styles.resultDetailText}
                  >
                    Net varlığınız, nisap miktarının (
                    {parseFloat(zakatResult.nisap).toLocaleString("tr-TR")} ₺)
                    altında olduğu için zekat farz değildir.
                  </Text>
                )}
              </View>
            )}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text allowFontScaling={false} style={styles.cardSectionTitle}>
                  Mal Varlıklarınız
                </Text>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => setModalVisible(true)}
                >
                  <IconSymbol
                    family="Ionicons"
                    name="add"
                    size={18}
                    color={theme.text.level1}
                  />
                  <Text allowFontScaling={false} style={styles.addBtnText}>
                    Ekle
                  </Text>
                </TouchableOpacity>
              </View>

              {assets.length === 0 ? (
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.text.level3,
                    textAlign: "center",
                    marginBottom: 20,
                  }}
                >
                  Henüz varlık eklemediniz.
                </Text>
              ) : (
                assets.map((item) => (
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
                style={[
                  styles.cardSectionTitle,
                  { marginTop: 10, color: theme.error },
                ]}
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

              <TouchableOpacity
                style={styles.calculateBtn}
                onPress={calculateZakat}
              >
                <Text allowFontScaling={false} style={styles.calculateBtnText}>
                  Zekatı Hesapla
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* === FİTRE BÖLÜMÜ === */}
        {activeTab === "fitre" && (
          <View>
            <View style={styles.infoCardFitre}>
              <Ionicons name="information-circle" size={20} color={theme.success} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={styles.infoText}>
                  Güncel Fitre Bedeli:{"  "}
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
                style={[
                  styles.resultCard,
                  styles.resultSuccess,
                  { borderColor: theme.success },
                ]}
              >
                <Text allowFontScaling={false} style={styles.resultTitle}>
                  Toplam Fitre Miktarı
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.resultAmount, { color: theme.success }]}
                >
                  {fitreResult.toLocaleString("tr-TR")} ₺
                </Text>
                <Text allowFontScaling={false} style={styles.resultDetailText}>
                  Kişi başı {fitreRate} ₺ üzerinden {familyMembers} kişi için
                  hesaplanmıştır.
                </Text>
              </View>
            )}
            <View style={styles.card}>
              <Text allowFontScaling={false} style={styles.cardSectionTitle}>
                Fitre Ayarları
              </Text>
              <InputRow
                label="Kişi Başı Günlük Fitre Tutarı"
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

      {/* === VARLIK EKLEME MODALI === */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(false);
          setSearchText("");
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false} style={styles.modalTitle}>
                Ne Eklemek İstiyorsunuz?
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setSearchText("");
                }}
              >
                <Ionicons name="close" size={24} color={theme.text.level3} />
              </TouchableOpacity>
            </View>
            {/* YENİ: Arama Çubuğu */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={theme.text.level4} />
              <TextInput
                allowFontScaling={false}
                style={styles.searchInput}
                placeholder="Altın veya Döviz Ara..."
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
            <View style={styles.modalManualSection}>
              <TouchableOpacity
                style={styles.modalManualBtn}
                onPress={() =>
                  handleAddAsset(
                    "MANUAL_TL",
                    "Özel Varlık (TL Karşılığı)",
                    1,
                    "Manuel",
                    true,
                  )
                }
              >
                <Ionicons name="cash-outline" size={20} color={theme.success} />
                <Text
                  allowFontScaling={false}
                  style={styles.modalManualBtnText}
                >
                  Manuel Varlık Ekle (Örn: Ev, Araç, Nakit TL){" "}
                </Text>
                <IconSymbol
                  family="Ionicons"
                  name="add"
                  size={18}
                  color={theme.success}
                />
              </TouchableOpacity>
            </View>

            {/* data'yı filteredOptions olarak değiştirdik */}
            <FlatList
              data={filteredOptions}
              keyExtractor={(item) => item.key}
              keyboardShouldPersistTaps="handled" // Arama yaparken tıklamaları hemen algılaması için
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() =>
                    handleAddAsset(
                      item.key,
                      item.name,
                      item.price,
                      item.type,
                      false,
                    )
                  }
                >
                  <View>
                    <Text
                      allowFontScaling={false}
                      style={styles.modalOptionName}
                    >
                      {item.name}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={styles.modalOptionType}
                    >
                      {item.type}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={styles.modalOptionPrice}
                  >
                    {item.price} ₺
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={() => (
                <Text
                  allowFontScaling={false}
                  style={{
                    color: theme.text.level3,
                    textAlign: "center",
                    marginTop: 20,
                  }}
                >
                  Sonuç bulunamadı.
                </Text>
              )}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default ZakatFitreScreen;

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.ui.level1, paddingHorizontal: 16 },
  header: {
    marginTop: 60,
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: { color: theme.text.level1, fontSize: 26, fontWeight: "bold" },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: theme.ui.level2,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  tabActive: { backgroundColor: theme.accent },
  tabText: { color: theme.text.level3, fontSize: 16, fontWeight: "600" },
  tabTextActive: { color: theme.text.level1 },

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${theme.accent}1A`,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${theme.accent}4D`,
    gap: 10,
  },
  infoCardFitre: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${theme.success}1A`,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${theme.success}4D`,
    gap: 10,
  },
  infoText: { color: theme.text.level2, fontSize: 13, marginBottom: 4 },

  card: {
    backgroundColor: theme.ui.level2,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: theme.ui.level4,
    paddingBottom: 8,
    marginBottom: 16,
  },
  cardSectionTitle: { color: theme.text.level1, fontSize: 16, fontWeight: "bold" },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addBtnText: { color: theme.text.level1, fontWeight: "bold", fontSize: 12 },

  // Input Row Stilleri
  inputContainer: { marginBottom: 16 },
  inputLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  inputLabel: { color: theme.text.level3, fontSize: 14, fontWeight: "500" },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.ui.level1,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: theme.ui.level4,
    paddingHorizontal: 12,
  },
  input: { flex: 1, color: theme.text.level1, height: 45, fontSize: 16 },
  unitText: {
    color: theme.text.level4,
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 8,
  },

  // Dinamik Asset Stilleri
  assetContainer: {
    backgroundColor: theme.ui.level1,
    padding: 12,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.ui.level4,
  },
  assetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  assetName: { color: theme.accent, fontWeight: "bold", fontSize: 14 },
  assetPriceInfo: {
    color: theme.success,
    fontSize: 11,
    marginTop: 6,
    textAlign: "right",
  },

  calculateBtn: {
    backgroundColor: theme.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  calculateBtnText: { color: theme.text.level1, fontSize: 16, fontWeight: "bold" },

  resultCard: {
    backgroundColor: theme.glass,
    borderRadius: 16,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
  },
  resultSuccess: { borderColor: theme.accent },
  resultWarning: { borderColor: theme.warning },
  resultTitle: {
    color: theme.text.level1,
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  resultDetail: { color: theme.text.level3, fontSize: 14, marginBottom: 10 },
  resultAmount: {
    color: theme.accent,
    fontSize: 32,
    fontWeight: "bold",
  },
  resultDetailText: {
    color: theme.text.level3,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },

  // Modal Stilleri
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.glass,
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: theme.ui.level2,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: "70%",
    paddingVertical: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  modalTitle: { color: theme.text.level1, fontSize: 18, fontWeight: "bold" },
  modalManualSection: { paddingHorizontal: 16, marginBottom: 16 },
  modalManualBtn: {
    flexDirection: "row",
    backgroundColor: `${theme.success}1A`,
    borderColor: theme.success,
    borderWidth: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    gap: 10,
  },
  modalManualBtnText: { color: theme.success, fontWeight: "bold" },
  modalOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.ui.level4,
  },
  modalOptionName: { color: theme.text.level1, fontSize: 15, fontWeight: "bold" },
  modalOptionType: { color: theme.text.level4, fontSize: 12, marginTop: 2 },
  modalOptionPrice: { color: theme.accent, fontWeight: "bold" }, // Modal Arama Çubuğu Stilleri
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.ui.level1,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.ui.level4,
    height: 45,
  },
  searchInput: {
    flex: 1,
    color: theme.text.level1,
    marginLeft: 10,
    fontSize: 15,
  },
});
