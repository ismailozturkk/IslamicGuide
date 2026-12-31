import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// Uygulama genelinde beklenmeyen render hatalarını yakalar. Bağlam (tema vb.)
// sağlayıcılarının da üstünde durduğu için kendi kendine yeten, sabit renkli bir
// yedek arayüz kullanır.

interface Props {
  children: React.ReactNode;
}
interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Geliştirme sırasında konsola yaz; üretimde sessiz kalır.
    if (__DEV__) {
      console.error("[ErrorBoundary]", error, info?.componentStack);
    }
  }

  handleRetry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={styles.emoji}>🤲</Text>
        <Text style={styles.title}>Bir şeyler ters gitti</Text>
        <Text style={styles.message}>
          Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin. Sorun
          sürerse uygulamayı kapatıp yeniden açın.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={this.handleRetry}
        >
          <Text style={styles.buttonText}>Tekrar Dene</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emoji: { fontSize: 48, marginBottom: 16 },
  title: { color: "#F8FAFC", fontSize: 20, fontWeight: "800", marginBottom: 10, textAlign: "center" },
  message: { color: "#94A3B8", fontSize: 14, lineHeight: 21, textAlign: "center", marginBottom: 28 },
  button: {
    backgroundColor: "#10B981",
    paddingVertical: 13,
    paddingHorizontal: 36,
    borderRadius: 14,
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
