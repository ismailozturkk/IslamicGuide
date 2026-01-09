import { Redirect } from "expo-router";

export default function Index() {
  // Uygulama açılınca doğrudan (tabs) içindeki MainScreen'e yönlendiriyoruz.
  // Eğer tab yapın düzgün kuruluysa sadece href="/(tabs)" de diyebilirsin.
  return <Redirect href="/(tabs)/MainScreen" />;
}
