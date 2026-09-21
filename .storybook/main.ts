import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: "@storybook/nextjs-vite",
  stories: [
    "../src/app/**/*.stories.@(ts|tsx)",
    "../src/components/**/*.stories.@(ts|tsx)",
    "../src/features/**/*.stories.@(ts|tsx)",
  ],
};

export default config;
