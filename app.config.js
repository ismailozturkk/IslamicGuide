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
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#0F172A",
          dark: { backgroundColor: "#0F172A" },
        },
      ],
      "expo-web-browser",
      "expo-audio",
      "expo-mail-composer",
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    // Tüm anahtarlar derleme anında buraya gömülür.
    // Erişim: import Constants from 'expo-constants'
    //         Constants.expoConfig?.extra?.geminiApiKey
    extra: {
      eas: {
        projectId: "71bbdbe4-ed86-4ab8-8473-6379142ff09a",
      },
      router: {},
      geminiApiKey:     process.env.EXPO_PUBLIC_GEMINI_API_KEY     || "",
      opencageApiKey:   process.env.EXPO_PUBLIC_OPENCAGE_API_KEY   || "",
      supabaseUrl:      process.env.EXPO_PUBLIC_SUPABASE_URL       || "",
      supabaseAnonKey:  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY  || "",
    },
  },
};
