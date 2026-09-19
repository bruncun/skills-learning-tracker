import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "./button";

const meta = { component: Button, title: "UI/Button" } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { children: "Continue", variant: "primary" } };
export const SecondaryCompact: Story = {
  args: { children: "Cancel", size: "compact", variant: "secondary" },
};
export const Ghost: Story = { args: { children: "Learn more", variant: "ghost" } };
export const Destructive: Story = { args: { children: "Delete", variant: "destructive" } };
export const Disabled: Story = { args: { children: "Continue", disabled: true } };
