import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StreakSummary } from "./streak-summary";

const meta = {
  component: StreakSummary,
  title: "Features/Streaks/StreakSummary",
} satisfies Meta<typeof StreakSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {
  args: { metrics: { currentDays: 12, longestDays: 18, status: "active" }, name: "Guitar" },
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const AtRisk: Story = {
  args: { metrics: { currentDays: 11, longestDays: 18, status: "at-risk" }, name: "Guitar" },
};

export const Broken: Story = {
  args: { metrics: { currentDays: 0, longestDays: 18, status: "broken" }, name: "Guitar" },
};

export const NoHistory: Story = {
  args: { metrics: { currentDays: 0, longestDays: 0, status: "none" }, name: "Guitar" },
};

export const ExtensionCelebration: Story = {
  args: {
    celebrate: true,
    metrics: { currentDays: 13, longestDays: 18, status: "active" },
    name: "Guitar",
  },
  parameters: { chromatic: { disableSnapshot: true } },
};
