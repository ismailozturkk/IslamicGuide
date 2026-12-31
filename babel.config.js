module.exports = function (api) {
  api.cache(true);
  return {
    // "react-compiler": false => React Compiler (deneysel) kapatılır.
    // babel-preset-expo (SDK 57) react-native-worklets kurulu olduğunda
    // worklets eklentisini otomatik ekler; "react-native-reanimated/plugin"
    // ayrıca yazılırsa worklets eklentisi iki kez çalışır.
    presets: [["babel-preset-expo", { "react-compiler": false }]],
    plugins: [],
  };
};
