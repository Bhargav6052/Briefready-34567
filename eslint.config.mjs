import { defineConfig, globalIgnores } from "eslint/config";
import nextPlugin from "@next/eslint-plugin-next";
import typescript from "typescript-eslint";

export default defineConfig([
  ...typescript.configs.recommended,
  nextPlugin.configs["core-web-vitals"],
  globalIgnores([".next/**", "node_modules/**", "coverage/**"]),
]);

