import { authErrorMessage } from "@/utils/authErrors";
import IconSymbol from "@/components/IconSymbol";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

export default function ForgotPaswordScreen() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => setHasRecoverySession(Boolean(data.session)))
      .catch(() => setHasRecoverySession(false))
      .finally(() => setCheckingSession(false));
  }, []);

  const sendResetEmail = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      Toast.show({ type: "warning", text1: "Geçerli bir e-posta adresi girin" });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: Linking.createURL("/(auth)/ForgotPaswordScreen"),
      });
      if (error) throw error;
      Toast.show({
        type: "success",
        text1: "Şifre yenileme bağlantısı e-postanıza gönderildi",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: authErrorMessage(error, "E-posta gönderilemedi"),
      });
    } finally {
      setLoading(false);
    }
  };

  const updatePassword = async () => {
    if (newPassword.length < 6) {
      Toast.show({ type: "warning", text1: "Şifre en az 6 karakter olmalı" });
      return;
    }
    if (newPassword !== confirmPassword) {
      Toast.show({ type: "warning", text1: "Şifreler eşleşmiyor" });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await supabase.auth.signOut();
      Toast.show({ type: "success", text1: "Şifreniz başarıyla güncellendi" });
      router.replace("/(auth)/LoginScreen");
    } catch (error) {
      Toast.show({
        type: "error",
        text1: authErrorMessage(error, "Şifre güncellenemedi"),
      });
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.card}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <IconSymbol family="Ionicons" name="arrow-back" size={20} color={theme.accent} />
          </TouchableOpacity>
          <View style={styles.iconCircle}>
            <IconSymbol family="Ionicons" name="key-outline" size={26} color={theme.accent} />
          </View>
          <Text style={styles.title}>
            {hasRecoverySession ? "Yeni şifrenizi belirleyin" : "Şifrenizi yenileyin"}
          </Text>
          <Text style={styles.subtitle}>
            {hasRecoverySession
              ? "Hesabınız için güçlü ve hatırlayabileceğiniz bir şifre seçin."
              : "E-posta adresinize güvenli bir şifre yenileme bağlantısı gönderelim."}
          </Text>

          {hasRecoverySession ? (
            <>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Yeni şifre"
                placeholderTextColor={theme.text.level5}
                secureTextEntry
                textContentType="newPassword"
                style={styles.input}
              />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Yeni şifreyi tekrar girin"
                placeholderTextColor={theme.text.level5}
                secureTextEntry
                textContentType="newPassword"
                style={styles.input}
              />
            </>
          ) : (
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="E-posta"
              placeholderTextColor={theme.text.level5}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              style={styles.input}
            />
          )}

          <TouchableOpacity
            disabled={loading}
            onPress={hasRecoverySession ? updatePassword : sendResetEmail}
            style={[styles.button, loading && styles.buttonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {hasRecoverySession ? "Şifreyi Güncelle" : "Bağlantı Gönder"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (theme: ReturnType<typeof useTheme>) => StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.ui.level1 },
  center: { flex: 1, justifyContent: "center", padding: 20 },
  card: {
    backgroundColor: theme.ui.level2,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.ui.level3,
    padding: 22,
    gap: 14,
  },
  backButton: { alignSelf: "flex-start", padding: 6, marginLeft: -6 },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${theme.accent}18`,
  },
  title: { color: theme.text.level1, fontSize: 21, fontWeight: "900" },
  subtitle: { color: theme.text.level4, fontSize: 13, lineHeight: 20, marginBottom: 4 },
  input: {
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: theme.ui.level4,
    backgroundColor: theme.ui.level3,
    color: theme.text.level1,
    paddingHorizontal: 15,
    fontSize: 15,
  },
  button: {
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.accent,
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "900" },
});
