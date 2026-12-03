import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Garde-fous qualité (défi Toyota / SonarCloud) : sans dépendance supplémentaire.
const qualityRules = {
  "no-console": "error",
  eqeqeq: ["error", "always"],
  complexity: ["error", 12],
  "max-depth": ["error", 4],
  "@typescript-eslint/no-explicit-any": "error",
  "no-unused-vars": "off",
  "@typescript-eslint/no-unused-vars": [
    "error",
    {
      argsIgnorePattern: "^_",
      varsIgnorePattern: "^_",
      caughtErrorsIgnorePattern: "^_",
      destructuredArrayIgnorePattern: "^_",
    },
  ],
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: qualityRules },
  // Exception temporaire : matchesFilter (complexité 15) sera découpée lors d'un
  // refactor de src/lib/data ; ne pas étendre cette liste.
  {
    files: ["src/lib/data/index.ts"],
    rules: { complexity: ["error", 15] },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "node_modules/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
