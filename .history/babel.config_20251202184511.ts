import { ConfigAPI } from "@babel/core";

// babel.config.ts
module.exports = function (api: ConfigAPI) {
  api.cache.forever();
  return {
    presets: ["babel-preset-expo"],
  };
};
