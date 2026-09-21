import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";

import { DashboardClient } from "./dashboard-client";

const meta = {
  component: DashboardClient,
  title: "Dashboard/Composition",
} satisfies Meta<typeof DashboardClient>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  args: {
    sessions: createFixtureSessionsAdapter(),
    skills: createFixtureSkillsAdapter(),
  },
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const SessionWriteFailure: Story = {
  args: {
    sessions: createFixtureSessionsAdapter({ failMutations: true }),
    skills: createFixtureSkillsAdapter(),
  },
};
