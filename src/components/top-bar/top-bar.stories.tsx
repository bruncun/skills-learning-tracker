import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TopBar } from "./top-bar";

const meta = { component: TopBar, title: "Application/TopBar" } satisfies Meta<typeof TopBar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  args: { brand: "Skills", endContent: <span aria-label="Static avatar">AB</span> },
  globals: { theme: "light" },
};
export const Dark: Story = { args: Light.args, globals: { theme: "dark" } };
