import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The custom rules below come from mistakes made in this project. Each message says what to do instead.
const syntax = [
  {
    selector: "Literal[value=/prefers-color-scheme/], TemplateElement[value.raw=/prefers-color-scheme/]",
    message: "The theme is a choice, not only a system setting. Style with [data-theme] and read it with useTheme().",
  },
  {
    selector: "CallExpression[callee.property.name='slice'] > MemberExpression > CallExpression[callee.property.name='toISOString'] > MemberExpression > NewExpression[arguments.length=0]",
    message: "That is the day in UTC, which is wrong in the evening or morning elsewhere. Use toDay(new Date()) from lib/dates.",
  },
  {
    selector: "JSXOpeningElement[name.object.name='DropdownMenu'][name.property.name='Trigger'] JSXAttribute[name.name='className'] Literal[value=/\\bbtn\\b/]",
    message: "The menu is anchored to the trigger, so it would move with the press animation. Put btn on a span inside.",
  },
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx,mts}"],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: false }],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports", disallowTypeAnnotations: false }],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.*"],
    rules: {
      "no-restricted-syntax": ["error", ...syntax],
      "no-restricted-globals": [
        "error",
        ...["localStorage", "sessionStorage"].map((name) => ({
          name,
          message: "It throws when storage is blocked. Use readStored and store from lib/storage.",
        })),
      ],
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^|/)neon$",
              allowTypeImports: true,
              message: "It is large and only saving and signing in need it. Load it when used: const { neon } = await import(\"@/lib/neon\").",
            },
          ],
        },
      ],
    },
  },
  { files: ["src/lib/before-paint.ts"], rules: { "no-restricted-syntax": "off" } },
  { files: ["src/lib/storage.ts", "src/lib/timer.ts"], rules: { "no-restricted-globals": "off" } },
  globalIgnores([".next/**", ".next-e2e/**", "out/**", "build/**", "playwright-report/**", "test-results/**", "next-env.d.ts"]),
]);
