import RamadanPattern from "@/components/RamadanPattern";
import IconSymbol from "@/components/IconSymbol";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Checkbox } from "expo-checkbox";
import { router } from "expo-router";
import LottieView from "lottie-react-native";
import React, { useEffect, useState } from "react";
import {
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

const LoginScreen = () => {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isChecked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rememberedAccount, setRememberedAccount] = useState<{
    email: string;
    password: string;
    username?: string;
  } | null>(null);

  // Load remembered credentials on component mount
  useEffect(() => {
    const loadRememberedCredentials = async () => {
      try {
        const storedIsChecked = await AsyncStorage.getItem(
          "remember_me_checked",
        );
        if (storedIsChecked === "true") {
          setChecked(true);
          const storedEmail = await AsyncStorage.getItem("remembered_email");
          const storedPassword = await AsyncStorage.getItem(
            "remembered_password",
          );
          const storedUsername = await AsyncStorage.getItem(
            "remembered_username",
          );

          if (storedEmail) setEmail(storedEmail);
          if (storedPassword) setPassword(storedPassword);
          if (storedUsername) setUsername(storedUsername);
          if (storedEmail && storedPassword) {
            setRememberedAccount({
              email: storedEmail,
              password: storedPassword,
              username: storedUsername ?? undefined,
            });
          }
        } else {
          // If remember me was not checked, ensure fields are clear on load
          setEmail("");
          setPassword("");
          setUsername("");
          setRememberedAccount(null);
        }
      } catch (e) {
        console.error("Failed to load remembered credentials:", e);
      }
    };

    loadRememberedCredentials();
  }, []); // Run once on mount

  // Handler for checkbox change
  const handleCheckboxChange = async (newValue: boolean) => {
    setChecked(newValue);
    if (!newValue) {
      setRememberedAccount(null);
      // If "Remember Me" is unchecked, clear any previously saved credentials
      try {
        await AsyncStorage.removeItem("remember_me_checked");
        await AsyncStorage.removeItem("remembered_email");
        await AsyncStorage.removeItem("remembered_password");
        await AsyncStorage.removeItem("remembered_username");
      } catch (e) {
        console.error("Failed to clear credentials on uncheck:", e);
      }
    }
  };

  const completeLogin = (data: any) => {
    router.replace("/(tabs)/MainScreen");
    Toast.show({
      type: "success",
      text1: `Hoşgeldin ${data?.user.user_metadata?.display_name || data?.user.email}`,
    });
  };

  const handleRememberedLogin = async () => {
    if (!rememberedAccount || loading) return;

    setChecked(true);
    setEmail(rememberedAccount.email);
    setPassword(rememberedAccount.password);
    setUsername(rememberedAccount.username ?? "");

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: rememberedAccount.email,
      password: rememberedAccount.password,
    });
    setLoading(false);

    if (error) {
      Toast.show({
        type: "error",
        text1: "Kayıtlı hesapla giriş yapılamadı",
        text2: error.message,
      });
      return;
    }

    completeLogin(data);
  };

  const handleLogin = async () => {
    // 1. Ön Kontroller (İstek atılmadan önce)
    if (email.trim() === "" || password.trim() === "") {
      Toast.show({
        type: "warning",
        text1: `Lütfen e-posta ve şifrenizi giriniz.`,
      });
      return;
    }

    if (isChecked && username.trim() === "") {
      Toast.show({
        type: "warning",
        text1: "Lütfen kullanıcı adı giriniz.",
      });
      return;
    }

    setLoading(true);
    // 2. Giriş İşlemi
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    setLoading(false);

    if (error) {
      // If login fails, and remember me was checked, we might want to clear it
      // or at least not save the current (failed) attempt.
      Toast.show({
        type: "error",
        text1: error.message,
      });
    } else {
      // Login successful
      if (isChecked) {
        try {
          await AsyncStorage.setItem("remember_me_checked", "true");
          await AsyncStorage.setItem("remembered_email", email);
          await AsyncStorage.setItem("remembered_password", password);
          if (username.trim() !== "") {
            await AsyncStorage.setItem("remembered_username", username);
          } else {
            await AsyncStorage.removeItem("remembered_username"); // Clear if it was previously saved but not provided now
          }
          setRememberedAccount({
            email,
            password,
            username: username.trim() || undefined,
          });
        } catch (e) {
          console.error("Failed to save remembered credentials:", e);
        }
      } else {
        // If "Remember Me" is unchecked, clear any previously saved credentials
        // This is already handled by handleCheckboxChange, but good to have a fallback here too.
        // Or, more simply, just don't save if not checked.
        // The handleCheckboxChange is more immediate for user feedback.
      }

      completeLogin(data);
    }
  };

  const handleRegister = () => {
    router.push("/(auth)/RegisterScreen");
  };

  const renderInput = ({
    icon,
    placeholder,
    value,
    onChangeText,
    secureTextEntry,
    keyboardType,
    textContentType,
  }: {
    icon: string;
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    secureTextEntry?: boolean;
    keyboardType?: "default" | "email-address";
    textContentType?: "emailAddress" | "password" | "username";
  }) => (
    <View style={styles.inputShell}>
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
        textContentType={textContentType}
        keyboardType={keyboardType}
        autoCapitalize="none"
        secureTextEntry={secureTextEntry}
        value={value}
        onChangeText={onChangeText}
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
                family="FontAwesome6"
                name="mosque"
                size={26}
                color={theme.accent}
              />
            </View>
            <Text
              allowFontScaling={false}
              style={styles.brandTitle}
            >
              İslami Rehber
            </Text>
            <Text allowFontScaling={false} style={styles.brandSub}>
              Hesabına giriş yap, takibine kaldığın yerden devam et.
            </Text>
          </View>

          {rememberedAccount && (
            <TouchableOpacity
              activeOpacity={0.84}
              disabled={loading}
              onPress={handleRememberedLogin}
              style={styles.savedAccountChip}
            >
              <View style={styles.savedAvatar}>
                <IconSymbol
                  family="Ionicons"
                  name="person"
                  size={16}
                  color={theme.accent}
                />
              </View>
              <View style={styles.savedChipTextArea}>
                <Text allowFontScaling={false} style={styles.savedChipLabel}>
                  Kayıtlı hesap
                </Text>
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={styles.savedChipName}
                >
                  {rememberedAccount.username || rememberedAccount.email}
                </Text>
              </View>
              <View style={styles.savedChipAction}>
                <Text allowFontScaling={false} style={styles.savedChipActionText}>
                  Giriş
                </Text>
                <IconSymbol
                  family="Ionicons"
                  name="arrow-forward"
                  size={12}
                  color={theme.accent}
                />
              </View>
            </TouchableOpacity>
          )}

          <View style={styles.card}>
            <Text allowFontScaling={false} style={styles.cardTitle}>
              Giriş Yap
            </Text>
            <Text allowFontScaling={false} style={styles.cardSub}>
              E-posta ve şifrenle oturum aç.
            </Text>

            {isChecked &&
              renderInput({
                icon: "person-outline",
                placeholder: "Kullanıcı adı",
                value: username,
                onChangeText: setUsername,
                textContentType: "username",
              })}
            {renderInput({
              icon: "mail-outline",
              placeholder: "E-posta",
              value: email,
              onChangeText: setEmail,
              keyboardType: "email-address",
              textContentType: "emailAddress",
            })}
            {renderInput({
              icon: "lock-closed-outline",
              placeholder: "Şifre",
              value: password,
              onChangeText: setPassword,
              secureTextEntry: true,
              textContentType: "password",
            })}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleCheckboxChange(!isChecked)}
              style={styles.rememberRow}
            >
              <Checkbox
                style={styles.checkbox}
                value={isChecked}
                onValueChange={handleCheckboxChange}
                color={isChecked ? theme.accent : undefined}
              />
              <Text allowFontScaling={false} style={styles.rememberText}>
                Beni hatırla
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.primaryButton}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <LottieView
                  autoPlay
                  loop
                  style={styles.loadingAnim}
                  source={require("@/lottie/loadingIndicator.json")}
                />
              ) : (
                <>
                  <Text allowFontScaling={false} style={styles.primaryText}>
                    Giriş Yap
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
                Hesabın yok mu?
              </Text>
              <TouchableOpacity activeOpacity={0.8} onPress={handleRegister}>
                <Text allowFontScaling={false} style={styles.footerLink}>
                  Kayıt ol
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;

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
      paddingTop: 34,
      paddingBottom: 56,
      gap: 22,
    },
    heroMark: {
      alignItems: "center",
      gap: 8,
    },
    heroIcon: {
      width: 64,
      height: 64,
      borderRadius: 22,
      backgroundColor: theme.accent + "18",
      borderWidth: 1,
      borderColor: theme.accent + "35",
      alignItems: "center",
      justifyContent: "center",
    },
    brandTitle: {
      color: theme.text.level1,
      fontSize: 30,
      fontWeight: "900",
    },
    brandSub: {
      maxWidth: 310,
      color: theme.text.level4,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
      textAlign: "center",
    },
    savedAccountChip: {
      width: "100%",
      maxWidth: 420,
      alignSelf: "center",
      minHeight: 58,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.accent + "35",
      backgroundColor: theme.accent + "12",
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    savedAvatar: {
      width: 38,
      height: 38,
      borderRadius: 14,
      backgroundColor: theme.ui.level2 as any,
      borderWidth: 1,
      borderColor: theme.accent + "28",
      alignItems: "center",
      justifyContent: "center",
    },
    savedChipTextArea: {
      flex: 1,
      minWidth: 0,
    },
    savedChipLabel: {
      color: theme.text.level5,
      fontSize: 10,
      fontWeight: "900",
      textTransform: "uppercase",
      letterSpacing: 0.2,
    },
    savedChipName: {
      color: theme.text.level1,
      fontSize: 13,
      fontWeight: "900",
      marginTop: 2,
    },
    savedChipAction: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: theme.ui.level2 as any,
    },
    savedChipActionText: {
      color: theme.accent,
      fontSize: 11,
      fontWeight: "900",
    },
    card: {
      width: "100%",
      maxWidth: 420,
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
    rememberRow: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 2,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 7,
    },
    rememberText: {
      color: theme.text.level3,
      fontSize: 13,
      fontWeight: "700",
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
    loadingAnim: {
      width: 36,
      height: 36,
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
