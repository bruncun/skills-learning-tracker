import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The custom rules below come from mistakes made in this project. Each message says what to do instead.
const text = (pattern) => `Literal[value=${pattern}], TemplateElement[value.raw=${pattern}]`;
const syntax = [
  {
    selector: text(/prefers-(color-scheme|reduced-motion|contrast)|(^|\s)(dark|motion-reduce|contrast-more):[a-z]/),
    message: "Theme, motion and contrast are the person's choice, not only a system setting. Use [data-theme], [data-motion] or [data-contrast] (motion-safe: follows the choice), and useTheme() or isStill() in code.",
  },
  {
    selector: text(/(^|[\s:])(bg|text|border|fill|stroke|ring|from|to)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d/),
    message: "Tailwind's own colors ignore dark and high contrast. Use a token from globals.css.",
  },
  {
    selector: text(/(^|[\s:])(text|leading|gap|size|(min-|max-)?[wh]|[pm][xytrbl]?)-\[(\d{2,}|[4-9])px\]/),
    message: "Size in rem, so larger text scales the layout too.",
  },
  {
    selector: text(/(^|\s)btn(\s.*)?\s(rounded|shadow|font(?!-heading)|bg|min-h|text-(xs|sm|base|lg))(-|\s|$)/),
    message: "Buttons come from one set. Use or add a btn- class in globals.css instead of restyling one here.",
  },
  {
    selector: "JSXOpeningElement[name.name='main']",
    message: "Use Main from parts.tsx, so the skip link has somewhere to go.",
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
      "no-console": "error", // report() from lib/report, or reportOnServer(), logs it and sends it to Sentry
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "next/dynamic", message: "While a part loads, React replaces everything up to the nearest Suspense, often the whole page. Import it normally, or give it its own Suspense and disable this line." },
            { name: "react", importNames: ["lazy"], message: "While a part loads, React replaces everything up to the nearest Suspense, often the whole page. Import it normally, or give it its own Suspense and disable this line." },
          ],
        },
      ],
      "no-restricted-syntax": ["error", ...syntax],
      "no-restricted-globals": [
        "error",
        ...["localStorage", "sessionStorage"].map((name) => ({
          name,
          message: "It throws when storage is blocked. Use readStored and store from lib/storage.",
        })),
      ],
    },
  },
  { files: ["src/lib/before-paint.ts"], rules: { "no-restricted-syntax": "off" } },
  { files: ["src/lib/report.ts", "src/lib/report-server.ts"], rules: { "no-console": "off" } },
  { files: ["src/lib/storage.ts"], rules: { "no-restricted-globals": "off" } },
  globalIgnores([".next/**", ".next-e2e/**", "out/**", "build/**", "playwright-report/**", "test-results/**", "next-env.d.ts"]),
]);
