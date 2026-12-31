import IconSymbol from "@/components/IconSymbol";
import { useAuth } from "@/context/AuthContext";
import { useHaptics } from "@/hooks/useHaptics";
import { useTheme } from "@/hooks/useTheme";
import Constants from "expo-constants";
import * as MailComposer from "expo-mail-composer";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Image, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Collapsible from "react-native-collapsible";
import Toast from "react-native-toast-message";
import { supabase } from "../../../../database/supabase";

const APP_VERSION = Constants.expoConfig?.version ?? "";

const FAQ = [
  { q: "Namaz vakitleri neden yanlış görünüyor?", a: "Konum iznini verdiğinizden emin olun ve Ayarlar → Konumu Güncelle butonuna basın." },
  { q: "Hangi vakit hesaplama yöntemini seçmeliyim?", a: "Türkiye'deyseniz Diyanet İşleri Başkanlığı (13) önerilir." },
  { q: "Kıble yönü nasıl kullanılır?", a: "Telefonu yere paralel tutun. Pusulada altın Kabe simgesi kıble yönünü gösterir." },
  { q: "Favorilere nasıl ayet ekleyebilirim?", a: "Kuran ekranında herhangi bir ayetin yanındaki kalp ikonuna dokunun." },
  { q: "Uygulama hangi veri kaynaklarını kullanıyor?", a: "Aladhan API, alquran.cloud API ve @fawazahmed0 currency-api kullanılmaktadır." },
  { q: "Yapay zeka özelliği nasıl çalışır?", a: "İmam Robo, Google Gemini AI üzerinde çalışır. Verilen cevaplar bilgi amaçlıdır; fetva niteliği taşımaz." },
  { q: "Uygulama verilerimi topluyor mu?", a: "Yalnızca namaz vakitlerini hesaplamak için konumunuzu kullanır. Kişisel verileriniz üçüncü taraflarla paylaşılmaz." },
];

const OtherSection = ({ sectionStyle }: { sectionStyle: any }) => {
  const theme = useTheme();
  const { triggerHaptic } = useHaptics();
  const { signOut } = useAuth();
  const [otherModalVisible, setOtherModalVisible] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (e) {
      console.error("Logout error:", e);
    } finally {
      router.replace("/(auth)/LoginScreen");
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      // Sunucu tarafı: database/account_deletion.sql içindeki RPC kullanıcının
      // tüm verisini ve auth hesabını siler.
      const { error } = await supabase.rpc("delete_user_account");
      if (error) {
        Toast.show({ type: "error", text1: "Hesap silinemedi. Lütfen tekrar deneyin." });
        setDeleting(false);
        return;
      }
      await signOut().catch(() => {});
      setDeleteModalVisible(false);
      Toast.show({ type: "success", text1: "Hesabınız kalıcı olarak silindi." });
      router.replace("/(auth)/LoginScreen");
    } catch (e) {
      console.error("Delete account error:", e);
      Toast.show({ type: "error", text1: "Hesap silinemedi. Lütfen tekrar deneyin." });
    } finally {
      setDeleting(false);
    }
  };

  const openLegal = (doc: "privacy" | "terms") => {
    triggerHaptic();
    setOtherModalVisible(false);
    router.push({ pathname: "/screens/Legal/LegalScreen", params: { doc } } as any);
  };

  const handleEmail = async () => {
    const isAvailable = await MailComposer.isAvailableAsync();
    if (isAvailable) {
      MailComposer.composeAsync({
        recipients: ["islamicguideapp@gmail.com"],
        subject: "Uygulama Geri Bildirimi [Hata/Öneri]",
        body: "Merhabalar, uygulamada şöyle bir durumla karşılaştım: \n\n",
      });
    } else {
      Toast.show({ type: "error", text1: "Cihazınızda mail uygulaması kurulu değil." });
    }
  };

  return (
    <>
      {/* Diğer butonu */}
      <TouchableOpacity style={sectionStyle} onPress={() => { triggerHaptic(); setOtherModalVisible(true); }} activeOpacity={0.75}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            <IconSymbol family="Feather" name="more-horizontal" size={22} color={theme.accent} />
            <View>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "600", fontSize: 14 }}>Diğer (Destek & Bilgi)</Text>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 11, marginTop: 1 }}>Sıkça sorulan sorular, destek ve uygulama hakkında</Text>
            </View>
          </View>
          <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
        </View>
      </TouchableOpacity>

      {/* Çıkış Yap */}
      <View style={{ alignItems: "center" }}>
        <TouchableOpacity
          style={{ width: "100%", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 15, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 20, backgroundColor: theme.ui.level2, borderWidth: 1, borderColor: theme.ui.level3 }}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <IconSymbol family="AntDesign" name="logout" size={24} color={`${theme.text.level4}`} />
          <Text allowFontScaling={false} style={{ color: theme.error, fontSize: 16, fontWeight: "bold" }}>Çıkış Yap</Text>
        </TouchableOpacity>

        {/* Hesabı Sil */}
        <TouchableOpacity
          style={{ marginTop: 12, paddingVertical: 8, paddingHorizontal: 16 }}
          onPress={() => { triggerHaptic(); setDeleteModalVisible(true); }}
          activeOpacity={0.7}
        >
          <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 13, fontWeight: "600", textDecorationLine: "underline" }}>
            Hesabı Sil
          </Text>
        </TouchableOpacity>
      </View>

      {/* Destek & Bilgi Modalı */}
      <Modal visible={otherModalVisible} animationType="slide" transparent onRequestClose={() => setOtherModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: "#000000aa", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: theme.ui.level2, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: "85%", borderWidth: 1, borderColor: theme.ui.level3 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: theme.ui.level3 }}>
              <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "800", fontSize: 18 }}>Diğer (Destek & Bilgi)</Text>
              <TouchableOpacity onPress={() => { triggerHaptic(); setOtherModalVisible(false); }} style={{ padding: 4, borderRadius: 12, backgroundColor: theme.ui.level3 }}>
                <IconSymbol family="FontAwesome" name="close" size={18} color={theme.text.level3} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 10 }}>
                GERİ BİLDİRİM & İLETİŞİM
              </Text>
              <TouchableOpacity style={{ backgroundColor: theme.ui.level3, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: theme.ui.level4, marginBottom: 24 }} onPress={handleEmail} activeOpacity={0.75}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${theme.accent}18`, alignItems: "center", justifyContent: "center" }}>
                      <IconSymbol name="support-agent" family="MaterialIcons" size={22} color={theme.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "700", fontSize: 14 }}>Destek ve Geri Bildirim</Text>
                      <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 11, marginTop: 2 }}>Hata bildirimi, öneri ve talepleriniz için</Text>
                      <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 11, marginTop: 3, fontWeight: "500" }}>islamicguideapp@gmail.com</Text>
                    </View>
                  </View>
                  <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
                </View>
              </TouchableOpacity>

              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 10 }}>
                SIKÇA SORULAN SORULAR
              </Text>
              <View style={{ gap: 8, marginBottom: 24 }}>
                {FAQ.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <TouchableOpacity key={idx} activeOpacity={0.8}
                      onPress={() => { triggerHaptic(); setOpenFaq(isOpen ? null : idx); }}
                      style={{ borderRadius: 14, borderWidth: 1, overflow: "hidden", borderColor: isOpen ? `${theme.accent}44` : theme.ui.level3, backgroundColor: isOpen ? `${theme.accent}08` : theme.ui.level3 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", padding: 12, gap: 10 }}>
                        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: `${theme.accent}22`, alignItems: "center", justifyContent: "center" }}>
                          <Text allowFontScaling={false} style={{ color: theme.accent, fontSize: 10, fontWeight: "800" }}>?</Text>
                        </View>
                        <Text allowFontScaling={false} style={{ flex: 1, color: theme.text.level2, fontSize: 13, fontWeight: "600", lineHeight: 18 }}>{item.q}</Text>
                        <IconSymbol family="Ionicons" name={isOpen ? "chevron-up" : "chevron-down"} size={14} color={theme.text.level5} />
                      </View>
                      <Collapsible collapsed={!isOpen}>
                        <View style={{ paddingHorizontal: 12, paddingBottom: 12, paddingTop: 2 }}>
                          <View style={{ height: 1, backgroundColor: `${theme.accent}22`, marginBottom: 10 }} />
                          <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 13, lineHeight: 20 }}>{item.a}</Text>
                        </View>
                      </Collapsible>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Yasal */}
              <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 10 }}>
                YASAL
              </Text>
              <View style={{ gap: 8, marginBottom: 24 }}>
                <TouchableOpacity
                  style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: theme.ui.level3, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.ui.level4 }}
                  onPress={() => openLegal("privacy")}
                  activeOpacity={0.75}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <IconSymbol family="Feather" name="shield" size={18} color={theme.accent} />
                    <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "600" }}>Gizlilik Politikası</Text>
                  </View>
                  <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: theme.ui.level3, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.ui.level4 }}
                  onPress={() => openLegal("terms")}
                  activeOpacity={0.75}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <IconSymbol family="Feather" name="file-text" size={18} color={theme.accent} />
                    <Text allowFontScaling={false} style={{ color: theme.text.level2, fontSize: 13, fontWeight: "600" }}>Kullanım Koşulları</Text>
                  </View>
                  <IconSymbol name="chevron-right" family="FontAwesome" size={14} color={theme.text.level4} />
                </TouchableOpacity>
              </View>

              <View style={{ alignItems: "center", paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: theme.ui.level3 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: `${theme.accent}18`, alignItems: "center", justifyContent: "center", marginTop: 10 }}>
                  <Image source={require("@/assets/images/android-icon-foreground.png")} style={{ width: 48, height: 48, borderRadius: 20 }} />
                </View>
                <Text allowFontScaling={false} style={{ color: theme.text.level1, fontWeight: "800", fontSize: 16, letterSpacing: 0.3 }}>İslami Rehber</Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level4, fontSize: 12 }}>Sürüm {APP_VERSION}</Text>
                <Text allowFontScaling={false} style={{ color: theme.text.level5, fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 6 }}>
                  © 2025 Islamic Guide. Tüm haklar saklıdır.{"\n"}Bu uygulama yalnızca bilgi amaçlıdır; fetva niteliği taşımaz.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Hesap Silme Onay Modalı */}
      <Modal visible={deleteModalVisible} animationType="fade" transparent onRequestClose={() => !deleting && setDeleteModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", alignItems: "center", padding: 24 }}>
          <View style={{ width: "100%", maxWidth: 360, backgroundColor: theme.ui.level2, borderRadius: 22, borderWidth: 1, borderColor: theme.ui.level3, padding: 22, alignItems: "center", gap: 10 }}>
            <View style={{ width: 58, height: 58, borderRadius: 16, backgroundColor: `${theme.error}18`, alignItems: "center", justifyContent: "center" }}>
              <IconSymbol family="Ionicons" name="trash-outline" size={28} color={theme.error} />
            </View>
            <Text allowFontScaling={false} style={{ color: theme.text.level1, fontSize: 18, fontWeight: "800" }}>Hesabı Sil</Text>
            <Text allowFontScaling={false} style={{ color: theme.text.level3, fontSize: 14, textAlign: "center", lineHeight: 20 }}>
              Hesabınız ve tüm verileriniz (dua istekleri, notlar, favoriler, hatırlatıcılar ve ibadet kayıtları) kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </Text>
            <View style={{ flexDirection: "row", gap: 10, width: "100%", marginTop: 6 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: theme.ui.level3 }}
                onPress={() => setDeleteModalVisible(false)}
                disabled={deleting}
              >
                <Text allowFontScaling={false} style={{ color: theme.text.level2, fontWeight: "700", fontSize: 15 }}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", backgroundColor: theme.error, opacity: deleting ? 0.7 : 1 }}
                onPress={handleDeleteAccount}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text allowFontScaling={false} style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>Kalıcı Olarak Sil</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default OtherSection;
