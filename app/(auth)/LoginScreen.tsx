import RamadanPattern from "@/components/RamadanPattern";
import { supabase } from "@/database/supabase";
import { useTheme } from "@/hooks/useTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Checkbox } from "expo-checkbox";
import { router } from "expo-router";
import LottieView from "lottie-react-native";
import React, { useEffect, useState } from "react";
import {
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
        } else {
          // If remember me was not checked, ensure fields are clear on load
          setEmail("");
          setPassword("");
          setUsername("");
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
        } catch (e) {
          console.error("Failed to save remembered credentials:", e);
        }
      } else {
        // If "Remember Me" is unchecked, clear any previously saved credentials
        // This is already handled by handleCheckboxChange, but good to have a fallback here too.
        // Or, more simply, just don't save if not checked.
        // The handleCheckboxChange is more immediate for user feedback.
      }

      router.replace("/(tabs)/MainScreen");
      Toast.show({
        type: "success",
        text1: `Hoşgeldin ${data?.user.user_metadata?.display_name || data?.user.email}`,
      });
    }
  };

  const handleRegister = () => {
    router.push("/(auth)/RegisterScreen");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 as any }}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <RamadanPattern />

        <Text
          allowFontScaling={false}
          style={{ color: theme.accent, fontSize: 48, fontWeight: "bold" }}
        >
          Giriş Ekranı
        </Text>
        {isChecked && (
          <TextInput
            allowFontScaling={false}
            style={styles.textInput}
            placeholder="Kullanıcı İsmi"
            placeholderTextColor={theme.accent}
            value={username}
            onChangeText={setUsername}
          />
        )}
        <TextInput
          allowFontScaling={false}
          style={styles.textInput}
          placeholder="Kullanıcı E-posta"
          placeholderTextColor={theme.accent}
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          allowFontScaling={false}
          style={styles.textInput}
          placeholder="Şifre"
          placeholderTextColor={theme.accent}
          secureTextEntry // Şifrenin görünmemesi için
          value={password}
          onChangeText={setPassword}
        />
        <View
          style={{
            width: 300,
            marginTop: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-start",
          }}
        >
          <Checkbox
            style={{ margin: 8, borderRadius: 8 }}
            value={isChecked}
            onValueChange={handleCheckboxChange}
            color={isChecked ? theme.accent : undefined}
          />
          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 16 }}
          >
            Beni hatırla
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.button, { overflow: "hidden" }]}
          onPress={handleLogin}
        >
          {loading ? (
            <LottieView
              autoPlay
              loop
              style={{
                width: 35,
                height: 35,
              }}
              source={require("@/lottie/loadingIndicator.json")}
            />
          ) : (
            <Text
              allowFontScaling={false}
              style={{ color: theme.accent, fontSize: 18, fontWeight: "bold" }}
            >
              Giriş Yap
            </Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={handleRegister}>
          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 18, fontWeight: "bold" }}
          >
            Kayıt Ol
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default LoginScreen;

const getStyles = (theme: any) =>
  StyleSheet.create({
    textInput: {
      width: 300,
      borderWidth: 1,
      borderColor: theme.accent as any,
      borderRadius: 12,
      marginTop: 15,
      paddingVertical: 10,
      paddingHorizontal: 10,
      color: theme.text.level1,
      backgroundColor: theme.ui.level3 as any,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 5,
    },
    button: {
      backgroundColor: theme.ui.level3 as any,
      width: 300,
      height: 40,
      justifyContent: "center",
      alignItems: "center",
      padding: 10,
      borderRadius: 12,
      marginTop: 10,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 5,
    },
  });
