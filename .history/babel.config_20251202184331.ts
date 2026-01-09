import { ConfigAPI } from "@babel/core";

// babel.config.ts
module.exports = function (api: ConfigAPI) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
  };
};
