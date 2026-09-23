import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { createFixtureSkillsAdapter } from "@/features/skills/fixture-adapter";
import { createFixtureStreaksAdapter } from "@/features/streaks/fixture-adapter";
import { createFixtureHeatmapAdapter } from "@/features/heatmap/fixture-adapter";

import { DashboardClient } from "./dashboard-client";
import { GuestDashboardClient } from "./guest-dashboard-client";
import { SessionTimerProvider } from "@/features/timer/session-timer";

const meta = {
  component: DashboardClient,
  title: "Dashboard/Composition",
  decorators: [
    (Story) => (
      <SessionTimerProvider>
        <Story />
      </SessionTimerProvider>
    ),
  ],
} satisfies Meta<typeof DashboardClient>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  args: {
    sessions: createFixtureSessionsAdapter(),
    skills: createFixtureSkillsAdapter(),
    streaks: createFixtureStreaksAdapter(),
    heatmap: createFixtureHeatmapAdapter(),
    heatmapContext: { today: "2026-09-21", timezone: "UTC" },
  },
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const SessionWriteFailure: Story = {
  args: {
    sessions: createFixtureSessionsAdapter({ failMutations: true }),
    skills: createFixtureSkillsAdapter(),
    streaks: createFixtureStreaksAdapter(),
    heatmap: createFixtureHeatmapAdapter(),
    heatmapContext: { today: "2026-09-21", timezone: "UTC" },
  },
};

export const Guest: Story = {
  args: {
    sessions: createFixtureSessionsAdapter(),
    skills: createFixtureSkillsAdapter(),
    streaks: createFixtureStreaksAdapter(),
  },
  render: () => <GuestDashboardClient />,
};
