import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Which layer may use which. See "How the code is organised" in the README. */
const keepOut = (files, group, message) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  keepOut(["src/lib/**"], ["@/app/*", "@/features/*", "@/components/*", "@/hooks/*", "react", "react-dom"], "lib/ is the core: no React, and nothing from the layers above it."),
  keepOut(["src/components/**", "src/hooks/**"], ["@/app/*", "@/features/*"], "Shared parts can't depend on one feature. Pass it in, or move the part into that feature."),
  keepOut(["src/features/**"], ["@/app/*"], "Features don't know about pages. Pages put features together."),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
