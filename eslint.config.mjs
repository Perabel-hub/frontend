import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const aliasImportPattern = {
  group: ["./**", "../**"],
  message: "Use @/ paths from the frontend root for project imports.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.{ts,tsx}", "features/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}", "config/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [aliasImportPattern],
      }],
    },
  },
  {
    files: ["features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [aliasImportPattern, { group: ["@/app/**", "**/app/**"], message: "Features must not depend on routes. Compose features in app/." }],
      }],
    },
  },
  {
    files: ["components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}", "config/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [aliasImportPattern, { group: ["@/app/**", "**/app/**", "@/features/**", "**/features/**"], message: "Shared modules must not depend on routes or features. Compose feature-specific behavior in app/." }],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The decoder that comes with three.js, as it is
    "public/mahjong/draco/**",
  ]),
]);

export default eslintConfig;
