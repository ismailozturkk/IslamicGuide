npm install --save-dev @types/babel__core
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Sayfa Bulunamadı' }} />
      <View style={styles.container}>
        <Text style={styles.title}>Aradığınız ekran bulunamadı.</Text>
        <Text style={styles.subtitle}>
            Uygulama açılış rotasını (app/index.tsx) bulamıyor olabilir.
        </Text>
        
        <Link href="/(tabs)/MainScreen" style={styles.link}>
          <Text style={styles.linkText}>Ana Ekrana Gitmeyi Dene</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#0F172A',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
  linkText: {
    fontSize: 16,
    color: '#10b981',
    textDecorationLine: 'underline',
  },
});