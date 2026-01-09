import { Redirect } from "expo-router";

export default function Index() {
  // Uygulama açıldığında doğrudan (tabs) grubuna yönlendir.
  return <Redirect href={{ pathname: "/(tabs)/MainScreen" } as any} />;
}
