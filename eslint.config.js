// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // supabase/functions Deno'da çalışır; uygulamanın kuralları geçerli değildir.
    ignores: ['dist/*', 'supabase/functions/**'],
  },
]);
