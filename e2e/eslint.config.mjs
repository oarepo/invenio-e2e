// Lints this repository's e2e code (tests, fixtures, locators).
import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import tseslint from "typescript-eslint";

export default defineConfig([
  { ignores: ["node_modules/**", "playwright-report/**", "test-results/**", "translations/**"] },
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommended, eslintConfigPrettier],
  },
]);
