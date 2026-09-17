import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AppShell } from "./app-shell";

const meta = {
  component: AppShell,
  title: "Application/AppShell",
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Light: Story = {
  globals: { theme: "light" },
};

export const Dark: Story = {
  globals: { theme: "dark" },
};
