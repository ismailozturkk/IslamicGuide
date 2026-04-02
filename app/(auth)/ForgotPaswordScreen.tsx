import { supabase } from "@/database/supabase";
import { useRouter } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import React, { useState } from "react";
import { Button, StyleSheet, TextInput, View } from "react-native";
import Toast from "react-native-toast-message";

const ForgotPaswordScreen = () => {
  const theme = useTheme();
  const [newPassword, setNewPassword] = useState("");
  const router = useRouter();

  const handleUpdate = async () => {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      Toast.show({
        type: "error",
        text1: `Hata ${error.message}`,
      });
    } else {
      Toast.show({
        type: "success",
        text1: `Şifreniz başarıyla güncellendi.`,
      });
      router.replace("/(auth)/LoginScreen");
    }
  };

  return (
    <View style={{ padding: 20, flex: 1, justifyContent: "center", backgroundColor: theme.ui.level1 as any }}>
      <TextInput
        allowFontScaling={false}
        placeholder="Yeni Şifre"
        secureTextEntry
        onChangeText={setNewPassword}
        style={{
          borderWidth: 1,
          borderColor: theme.accent as any,
          padding: 10,
          marginBottom: 20,
          borderRadius: 5,
          color: theme.text.level1,
        }}
      />
      <Button title="Şifreyi Güncelle" onPress={handleUpdate} />
    </View>
  );
};

export default ForgotPaswordScreen;

const styles = StyleSheet.create({});
