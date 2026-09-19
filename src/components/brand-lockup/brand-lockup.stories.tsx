import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { BrandLockup } from "./brand-lockup";

const meta = { component: BrandLockup, title: "Application/BrandLockup" } satisfies Meta<
  typeof BrandLockup
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = { globals: { theme: "light" } };
export const Dark: Story = { globals: { theme: "dark" } };
