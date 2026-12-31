// app.config.js — Expo bu dosyayı işlerken .env otomatik yüklenir,
// bu sayede process.env değerleri derleme anında extra'ya gömülür.
// APK / AAB içindeki JS bundle'dan Constants.expoConfig.extra üzerinden erişilir.

module.exports = {
  expo: {
    name: "Islamic Guide",
    slug: "IslamicGuide",
    version: "1.0.15",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "islamicguide",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.smlztrkk.IslamicGuide",
      infoPlist: {
        // Yalnızca standart/muaf şifreleme (HTTPS) kullanılıyor.
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: "com.smlztrkk.IslamicGuide",
      adaptiveIcon: {
        backgroundColor: "#0F172A",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      permissions: [
        "NOTIFICATIONS",
        "POST_NOTIFICATIONS",
        "FOREGROUND_SERVICE",
        "FOREGROUND_SERVICE_SPECIAL_USE",
        "SCHEDULE_EXACT_ALARM",
        "USE_EXACT_ALARM",
        // Namaz vakti alarmlarının üretici pil yönetimi tarafından öldürülmemesi
        // için kullanıcıya muafiyet isteme diyaloğunu açabilmek üzere gerekli.
        "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
        "RECEIVE_BOOT_COMPLETED",
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
      ],
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "",
        },
      },
    },
    web: {
      output: "static",
      favicon: "./assets/images/favicon.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/android-icon-foreground.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#0F172A",
          dark: { backgroundColor: "#0F172A" },
        },
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/images/android-icon-foreground.png", // Varsa bildirim ikonunun yolu
          color: "#0F172A", // Bildirim ikonu arka plan rengi
          sounds: [
            // İleride ekleyeceğiniz özel ses dosyaları buraya tanımlanacak
            // "./assets/sounds/ezan.wav" gibi
          ],
        },
      ],
      "expo-web-browser",
      "expo-audio",
      "expo-asset",
      "expo-mail-composer",
      "expo-font",
      "./plugins/withRNScreensGamma.js",
    ],
    experiments: {
      typedRoutes: true,
      // React Compiler (deneysel) kapatıldı — Hermes'te bazı modüllerin
      // private class field'ları transpile edilmeden kalıp "private
      // properties are not supported" çökmesine yol açıyordu.
      reactCompiler: false,
    },
    // Buradaki her değer uygulama paketine gömülür ve herkesçe okunabilir;
    // gizli anahtar koymayın (Gemini anahtarı Supabase Edge Function'dadır).
    // Erişim: import Constants from 'expo-constants'
    //         Constants.expoConfig?.extra?.supabaseUrl
    extra: {
      eas: {
        projectId: "71bbdbe4-ed86-4ab8-8473-6379142ff09a",
      },
      router: {},
      opencageApiKey: process.env.EXPO_PUBLIC_OPENCAGE_API_KEY || "",
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || "",
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
    },
  },
};
