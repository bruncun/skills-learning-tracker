import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AppShell } from "./app-shell";

import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";

const meta = {
  component: AppShell,
  title: "Application/AppShell",
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Light: Story = {
  args: {
    children: <p className="p-6">Page content</p>,
    header: (
      <TopBar brand={<BrandLockup />} endContent={<span aria-label="Static avatar">AB</span>} />
    ),
  },
  globals: { theme: "light" },
};

export const Dark: Story = {
  args: Light.args,
  globals: { theme: "dark" },
};
