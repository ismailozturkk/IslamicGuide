import RamadanPattern from "@/components/RamadanPattern";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { supabase } from "../../database/supabase"; // Oluşturduğumuz dosya

const RegisterScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const handleSignUp = async () => {
    // Parametreleri buradan almamıza gerek yok, state'ten okuyoruz
    // 1. Alanların boş olup olmadığını kontrol et
    if (!email || !password || !displayName) {
      Toast.show({
        type: "warning",
        text1: `Lütfen tüm alanları doldurun.`,
      });
      return;
    }

    // 2. Şifre eşleşmesini kontrol et (Supabase'e gitmeden önce!)
    if (password !== confirmPassword) {
      Toast.show({
        type: "warning",
        text1: `Şifreler eşleşmiyor.`,
      });
      return;
    }

    setLoading(true); // Yükleniyor durumunu başlat

    // 3. Her şey tamamsa Supabase'e gönder
    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          display_name: displayName, // Key ismini 'display_name' (snake_case) yapmak standarttır
        },
      },
    });

    if (error) {
      Toast.show({
        type: "warning",
        text1: `Kayıt Hatası ${error.message}`,
      });
    } else {
      // Kayıt başarılı
      Toast.show({
        type: "success",
        text1: `Kayıt oluşturuldu! Giriş yapabilirsiniz.`,
      });
      router.replace("/(auth)/LoginScreen");
    }

    setLoading(false);
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0F172A" }}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <RamadanPattern />
        <Text style={{ color: "#3e5791", fontSize: 48, fontWeight: "bold" }}>
          Kayıt Ekranı
        </Text>

        <TextInput
          style={{
            width: 300,
            borderWidth: 1,
            borderColor: "#3e5791",
            borderRadius: 12,
            marginTop: 20,
            paddingVertical: 10,
            paddingHorizontal: 10,
            color: "#ffffff",
            backgroundColor: "#1d2c4e",
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          placeholder="Kullanıcı İsmi"
          placeholderTextColor={"#3e5791"}
          value={displayName}
          onChangeText={setDisplayName}
        />
        <TextInput
          style={{
            width: 300,
            borderWidth: 1,
            borderColor: "#3e5791",
            borderRadius: 12,
            marginTop: 20,
            paddingVertical: 10,
            paddingHorizontal: 10,
            color: "#ffffff",
            backgroundColor: "#1d2c4e",
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          placeholder="Kullanıcı E-posta"
          placeholderTextColor={"#3e5791"}
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={{
            width: 300,
            borderWidth: 1,
            borderColor: "#3e5791",
            borderRadius: 12,
            marginTop: 20,
            paddingVertical: 10,
            paddingHorizontal: 10,
            color: "#ffffff",
            backgroundColor: "#1d2c4e",
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          placeholder="Şifre"
          placeholderTextColor={"#3e5791"}
          secureTextEntry // Şifrenin görünmemesi için
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          style={{
            width: 300,
            borderWidth: 1,
            borderColor:
              confirmPassword === ""
                ? "#3e5791" // Alan boşsa varsayılan mavi tonu
                : confirmPassword === password
                  ? "#a8ff96" // Eşleşiyorsa yeşil
                  : "#ff0000", // Yanlışsa/Eşleşmiyorsa kırmızı
            borderRadius: 12,
            marginTop: 20,
            paddingVertical: 10,
            paddingHorizontal: 10,
            color: "#ffffff",
            backgroundColor: "#1d2c4e",
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          placeholder="Şifre Tekrar"
          placeholderTextColor={"#3e5791"}
          secureTextEntry // Şifrenin görünmemesi için
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <TouchableOpacity
          style={{
            backgroundColor: "#1d2c4e",
            width: 300,
            justifyContent: "center",
            alignItems: "center",
            padding: 10,
            borderRadius: 12,
            marginTop: 20,
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          onPress={() => router.push("/(auth)/LoginScreen")}
        >
          <Text style={{ color: "#3e5791", fontSize: 18, fontWeight: "bold" }}>
            Giriş Yap Ekranına Git
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            backgroundColor: "#1d2c4e",
            width: 300,
            justifyContent: "center",
            alignItems: "center",
            padding: 10,
            borderRadius: 12,
            marginTop: 20,
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          onPress={() => handleSignUp(email, password)}
        >
          <Text style={{ color: "#3e5791", fontSize: 18, fontWeight: "bold" }}>
            Kayıt Ol
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({});
