module.exports = function (api) {
  api.cache(true);
  return {
    presets: [["babel-preset-expo", { compiler: { enabled: false } }]],
    plugins: [
      // Bu satırı ekleyin. Reanimated'ın en sona eklenmesi önemlidir.
      "react-native-reanimated/plugin",
    ],
  };
};
