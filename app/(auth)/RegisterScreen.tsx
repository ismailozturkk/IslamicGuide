import AgePickerModal from "@/components/AgePickerModal";
import RamadanPattern from "@/components/RamadanPattern";
import { useTheme } from "@/hooks/useTheme";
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

interface DateValue {
  day: number;
  month: number;
  year: number;
}

const RegisterScreen = () => {
  const theme = useTheme();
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
  const [agePickerVisible, setAgePickerVisible] = useState(false);
  const [gender, setGender] = useState<"erkek" | "kadın" | null>(null);
  const [loading, setLoading] = useState(false);

  const birthDateLabel = `${String(birthDate.day).padStart(2, "0")} ${MONTHS[birthDate.month - 1]} ${birthDate.year}`;

  const handleSignUp = async () => {
    if (!email || !password || !displayName) {
      Toast.show({ type: "warning", text1: "Lütfen tüm alanları doldurun." });
      return;
    }
    if (!gender) {
      Toast.show({ type: "warning", text1: "Lütfen cinsiyetinizi seçin." });
      return;
    }
    if (password !== confirmPassword) {
      Toast.show({ type: "warning", text1: "Şifreler eşleşmiyor." });
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          birth_day: birthDate.day,
          birth_month: birthDate.month,
          birth_year: birthDate.year,
          gender,
        },
      },
    });

    if (error) {
      Toast.show({ type: "warning", text1: `Kayıt Hatası: ${error.message}` });
    } else {
      Toast.show({
        type: "success",
        text1: "Kayıt oluşturuldu! Giriş yapabilirsiniz.",
      });
      router.replace("/(auth)/LoginScreen");
    }

    setLoading(false);
  };

  const inputStyle = {
    width: 300,
    borderWidth: 1,
    borderColor: theme.accent as any,
    borderRadius: 12,
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 10,
    color: theme.text.level1,
    backgroundColor: theme.ui.level3 as any,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.ui.level1 as any }}>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <RamadanPattern />
        <Text
          allowFontScaling={false}
          style={{ color: theme.accent, fontSize: 48, fontWeight: "bold" }}
        >
          Kayıt Ekranı
        </Text>

        {/* Kullanıcı İsmi */}
        <TextInput
          allowFontScaling={false}
          style={inputStyle}
          placeholder="Kullanıcı İsmi"
          placeholderTextColor={theme.accent}
          value={displayName}
          onChangeText={setDisplayName}
        />

        {/* Cinsiyet Seçimi */}
        <View style={{ width: 300, flexDirection: "row", gap: 10, marginTop: 20 }}>
          {(["erkek", "kadın"] as const).map((g) => (
            <TouchableOpacity
              key={g}
              onPress={() => setGender(g)}
              activeOpacity={0.8}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 14,
                borderRadius: 12,
                borderWidth: 2,
                gap: 6,
                borderColor: gender === g ? theme.accent : (theme.ui.level4 as any),
                backgroundColor: gender === g ? (theme.accent + "22") : (theme.ui.level3 as any),
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.12,
                shadowRadius: 3,
                elevation: 3,
              }}
            >
              <Text style={{ fontSize: 26 }}>{g === "erkek" ? "👨" : "👩"}</Text>
              <Text style={{
                color: gender === g ? theme.accent : (theme.text.level3 as any),
                fontSize: 14,
                fontWeight: "700",
              }}>
                {g === "erkek" ? "Erkek" : "Kadın"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* E-posta */}
        <TextInput
          allowFontScaling={false}
          style={inputStyle}
          placeholder="Kullanıcı E-posta"
          placeholderTextColor={theme.accent}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {/* Doğum Tarihi Seçici */}
        <TouchableOpacity
          style={[
            inputStyle,
            {
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              paddingHorizontal: 14,
            },
          ]}
          onPress={() => setAgePickerVisible(true)}
          activeOpacity={0.8}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 15 }}
          >
            Doğum Tarihi
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              color: theme.text.level1,
              fontSize: 15,
              fontWeight: "700",
              letterSpacing: -0.3,
            }}
          >
            {birthDateLabel}
          </Text>
        </TouchableOpacity>

        <AgePickerModal
          visible={agePickerVisible}
          value={birthDate}
          onConfirm={(date) => {
            setBirthDate(date);
            setAgePickerVisible(false);
          }}
          onClose={() => setAgePickerVisible(false)}
          theme={theme}
        />

        {/* Şifre */}
        <TextInput
          allowFontScaling={false}
          style={inputStyle}
          placeholder="Şifre"
          placeholderTextColor={theme.accent}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {/* Şifre Tekrar */}
        <TextInput
          allowFontScaling={false}
          style={[
            inputStyle,
            {
              borderColor:
                confirmPassword === ""
                  ? (theme.accent as any)
                  : confirmPassword === password
                    ? (theme.success as any)
                    : (theme.error as any),
            },
          ]}
          placeholder="Şifre Tekrar"
          placeholderTextColor={theme.accent}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {/* Giriş Yap'a Git */}
        <TouchableOpacity
          style={{
            backgroundColor: theme.ui.level3 as any,
            width: 300,
            justifyContent: "center",
            alignItems: "center",
            padding: 10,
            borderRadius: 12,
            marginTop: 20,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          onPress={() => router.push("/(auth)/LoginScreen")}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 18, fontWeight: "bold" }}
          >
            Giriş Yap Ekranına Git
          </Text>
        </TouchableOpacity>

        {/* Kayıt Ol */}
        <TouchableOpacity
          style={{
            backgroundColor: theme.ui.level3 as any,
            width: 300,
            justifyContent: "center",
            alignItems: "center",
            padding: 10,
            borderRadius: 12,
            marginTop: 20,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
          onPress={handleSignUp}
          disabled={loading}
        >
          <Text
            allowFontScaling={false}
            style={{ color: theme.accent, fontSize: 18, fontWeight: "bold" }}
          >
            {loading ? "Kaydediliyor..." : "Kayıt Ol"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({});
