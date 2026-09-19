import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AppShell } from "@/components/app-shell/app-shell";

import { DashboardConfirmation } from "./dashboard-confirmation";

const meta = {
  component: DashboardConfirmation,
  decorators: [
    (Story) => (
      <AppShell>
        <Story />
      </AppShell>
    ),
  ],
  title: "Authentication/DashboardConfirmation",
} satisfies Meta<typeof DashboardConfirmation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Light: Story = { globals: { theme: "light" } };
export const Dark: Story = { globals: { theme: "dark" } };
