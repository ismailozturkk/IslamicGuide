import { authErrorMessage } from "@/utils/authErrors";
import AgePickerModal from "@/components/AgePickerModal";
import IconSymbol from "@/components/IconSymbol";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { supabase } from "../../database/supabase";

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

const AVATARS = [
  require("@/assets/avatars/0.png"),
  require("@/assets/avatars/1.png"),
];

interface DateValue {
  day: number;
  month: number;
  year: number;
}

const RegisterScreen = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const today = new Date();
  const [birthDate, setBirthDate] = useState<DateValue>({
    day: today.getDate(),
    month: today.getMonth() + 1,
    year: today.getFullYear() - 18,
  });
  // Hazır gelen tarih fark edilmeden kaydedilmesin (kaza hesabı buna dayanıyor).
  const [birthDateChosen, setBirthDateChosen] = useState(false);
  const [agePickerVisible, setAgePickerVisible] = useState(false);
  const [gender, setGender] = useState<"erkek" | "kadın" | null>(null);
  const [loading, setLoading] = useState(false);

  const birthDateLabel = !birthDateChosen
    ? "Seçin"
    : `${String(birthDate.day).padStart(2, "0")} ${MONTHS[birthDate.month - 1]} ${birthDate.year}`;

  const handleSignUp = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || !displayName.trim()) {
      Toast.show({ type: "warning", text1: "Lütfen tüm alanları doldurun." });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      Toast.show({ type: "warning", text1: "Geçerli bir e-posta adresi girin." });
      return;
    }
    if (password.length < 6) {
      Toast.show({ type: "warning", text1: "Şifre en az 6 karakter olmalı." });
      return;
    }
    if (!gender) {
      Toast.show({ type: "warning", text1: "Lütfen cinsiyetinizi seçin." });
      return;
    }
    if (!birthDateChosen) {
      Toast.show({ type: "warning", text1: "Lütfen doğum tarihinizi seçin." });
      return;
    }
    if (password !== confirmPassword) {
      Toast.show({ type: "warning", text1: "Şifreler eşleşmiyor." });
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            birth_day: birthDate.day,
            birth_month: birthDate.month,
            birth_year: birthDate.year,
            gender,
          },
        },
      });
      if (error) throw error;
      // Supabase, kayıtlı e-postada hata yerine boş kimlik listesi döndürür.
      if (data.user && data.user.identities?.length === 0) {
        throw new Error("User already registered");
      }
      Toast.show({
        type: "success",
        text1: "Kayıt oluşturuldu!",
        text2: data.session
          ? undefined
          : "E-postanıza gelen bağlantıyla hesabınızı doğrulayıp giriş yapın.",
      });
      router.replace("/(auth)/LoginScreen");
    } catch (error) {
      Toast.show({
        type: "error",
        text1: authErrorMessage(error, "Kayıt oluşturulamadı"),
      });
    } finally {
      setLoading(false);
    }
  };

  const renderInput = ({
    icon,
    placeholder,
    value,
    onChangeText,
    secureTextEntry,
    keyboardType,
    borderColor,
  }: {
    icon: string;
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    secureTextEntry?: boolean;
    keyboardType?: "default" | "email-address";
    borderColor?: string;
  }) => (
    <View
      style={[
        styles.inputShell,
        borderColor ? { borderColor: borderColor as any } : null,
      ]}
    >
      <IconSymbol
        family="Ionicons"
        name={icon as any}
        size={18}
        color={theme.text.level4}
      />
      <TextInput
        allowFontScaling={false}
        style={styles.textInput}
        placeholder={placeholder}
        placeholderTextColor={theme.text.level4}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <RamadanPattern opacity={0.28} />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 18}
      >
        <ScrollView
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.heroMark}>
            <View style={styles.heroIcon}>
              <IconSymbol
                family="Ionicons"
                name="person-add-outline"
                size={28}
                color={theme.accent}
              />
            </View>
            <Text allowFontScaling={false} style={styles.brandTitle}>
              Yeni Hesap
            </Text>
            <Text allowFontScaling={false} style={styles.brandSub}>
              Profilini oluştur, ibadet ve içeriklerini güvenle sakla.
            </Text>
          </View>

          <View style={styles.card}>
            <Text allowFontScaling={false} style={styles.cardTitle}>
              Kayıt Ol
            </Text>
            <Text allowFontScaling={false} style={styles.cardSub}>
              Temel bilgilerini girerek hesabını oluştur.
            </Text>

            {renderInput({
              icon: "person-outline",
              placeholder: "Kullanıcı ismi",
              value: displayName,
              onChangeText: setDisplayName,
            })}

            <View style={styles.profileTypeBox}>
              <Text allowFontScaling={false} style={styles.profileTypeLabel}>
                PROFİL TİPİ
              </Text>
              <View style={styles.genderRow}>
                {[
                  { key: "erkek" as const, label: "Erkek", avatar: 0, icon: "man" },
                  { key: "kadın" as const, label: "Kadın", avatar: 1, icon: "woman" },
                ].map((item) => {
                  const selected = gender === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setGender(item.key)}
                      activeOpacity={0.82}
                      style={[
                        styles.genderCard,
                        {
                          borderColor: selected
                            ? theme.accent
                            : theme.ui.level3,
                          backgroundColor: selected
                            ? theme.accent + "16"
                            : theme.ui.level2,
                        },
                      ]}
                    >
                      <Image
                        source={AVATARS[item.avatar]}
                        style={[
                          styles.genderAvatar,
                          {
                            borderColor: selected
                              ? theme.accent
                              : theme.ui.level4,
                          },
                        ]}
                        resizeMode="cover"
                      />
                      <View style={styles.genderTextArea}>
                        <View style={styles.genderTitleRow}>
                          <IconSymbol
                            family="Ionicons"
                            name={item.icon as any}
                            size={15}
                            color={selected ? theme.accent : theme.text.level4}
                          />
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.genderTitle,
                              {
                                color: selected
                                  ? theme.text.level1
                                  : theme.text.level3,
                              },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.genderSub,
                            {
                              color: selected ? theme.accent : theme.text.level5,
                            },
                          ]}
                        >
                          {selected ? "Seçili" : "Dokun ve seç"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {renderInput({
              icon: "mail-outline",
              placeholder: "E-posta",
              value: email,
              onChangeText: setEmail,
              keyboardType: "email-address",
            })}

            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setAgePickerVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.dateLeft}>
                <IconSymbol
                  family="Entypo"
                  name="cake"
                  size={18}
                  color={theme.text.level4}
                />
                <Text allowFontScaling={false} style={styles.dateLabel}>
                  Doğum Tarihi
                </Text>
              </View>
              <Text allowFontScaling={false} style={styles.dateValue}>
                {birthDateLabel}
              </Text>
            </TouchableOpacity>

            {renderInput({
              icon: "lock-closed-outline",
              placeholder: "Şifre",
              value: password,
              onChangeText: setPassword,
              secureTextEntry: true,
            })}

            {renderInput({
              icon: "shield-checkmark-outline",
              placeholder: "Şifre tekrar",
              value: confirmPassword,
              onChangeText: setConfirmPassword,
              secureTextEntry: true,
              borderColor:
                confirmPassword === ""
                  ? undefined
                  : confirmPassword === password
                    ? theme.success
                    : theme.error,
            })}

            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.primaryButton}
              onPress={handleSignUp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Text allowFontScaling={false} style={styles.primaryText}>
                    Kayıt Ol
                  </Text>
                  <IconSymbol
                    family="Ionicons"
                    name="arrow-forward"
                    size={16}
                    color="#fff"
                  />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text allowFontScaling={false} style={styles.footerText}>
                Zaten hesabın var mı?
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push("/(auth)/LoginScreen")}
              >
                <Text allowFontScaling={false} style={styles.footerLink}>
                  Giriş yap
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <AgePickerModal
        visible={agePickerVisible}
        value={birthDate}
        onConfirm={(date) => {
          setBirthDate(date);
          setBirthDateChosen(true);
          setAgePickerVisible(false);
        }}
        onClose={() => setAgePickerVisible(false)}
        theme={theme}
      />
    </SafeAreaView>
  );
};

export default RegisterScreen;

const getStyles = (theme: any) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.ui.level1 as any,
    },
    keyboard: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 22,
      paddingTop: 30,
      paddingBottom: 64,
      gap: 20,
    },
    heroMark: {
      alignItems: "center",
      gap: 8,
    },
    heroIcon: {
      width: 62,
      height: 62,
      borderRadius: 22,
      backgroundColor: theme.accent + "18",
      borderWidth: 1,
      borderColor: theme.accent + "35",
      alignItems: "center",
      justifyContent: "center",
    },
    brandTitle: {
      color: theme.text.level1,
      fontSize: 29,
      fontWeight: "900",
    },
    brandSub: {
      maxWidth: 320,
      color: theme.text.level4,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
      textAlign: "center",
    },
    card: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
      backgroundColor: theme.ui.level2 as any,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      padding: 18,
      gap: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 5,
    },
    cardTitle: {
      color: theme.text.level1,
      fontSize: 22,
      fontWeight: "900",
    },
    cardSub: {
      color: theme.text.level4,
      fontSize: 12,
      fontWeight: "600",
      marginTop: -6,
      marginBottom: 2,
    },
    inputShell: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      borderRadius: 16,
      paddingHorizontal: 14,
      backgroundColor: theme.ui.level3 as any,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    textInput: {
      flex: 1,
      color: theme.text.level1,
      fontSize: 15,
      fontWeight: "700",
      paddingVertical: 12,
    },
    profileTypeBox: {
      backgroundColor: theme.ui.level1 as any,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      padding: 10,
      gap: 10,
    },
    profileTypeLabel: {
      color: theme.text.level4,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 0.2,
    },
    genderRow: {
      flexDirection: "row",
      gap: 10,
    },
    genderCard: {
      flex: 1,
      minHeight: 82,
      borderRadius: 16,
      borderWidth: 1.5,
      padding: 9,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    genderAvatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 2,
      backgroundColor: theme.ui.level3 as any,
    },
    genderTextArea: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    genderTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    genderTitle: {
      fontSize: 13,
      fontWeight: "900",
    },
    genderSub: {
      fontSize: 10,
      fontWeight: "700",
    },
    dateButton: {
      minHeight: 52,
      borderWidth: 1,
      borderColor: theme.ui.level3 as any,
      borderRadius: 16,
      paddingHorizontal: 14,
      backgroundColor: theme.ui.level3 as any,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    dateLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flex: 1,
    },
    dateLabel: {
      color: theme.text.level4,
      fontSize: 14,
      fontWeight: "700",
    },
    dateValue: {
      color: theme.accent,
      fontSize: 13,
      fontWeight: "900",
    },
    primaryButton: {
      height: 52,
      borderRadius: 16,
      backgroundColor: theme.accent as any,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      shadowColor: theme.accent,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.24,
      shadowRadius: 10,
      elevation: 4,
    },
    primaryText: {
      color: "#fff",
      fontSize: 15,
      fontWeight: "900",
    },
    footerRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 5,
      paddingTop: 2,
    },
    footerText: {
      color: theme.text.level4,
      fontSize: 13,
      fontWeight: "600",
    },
    footerLink: {
      color: theme.accent,
      fontSize: 13,
      fontWeight: "900",
    },
  });
