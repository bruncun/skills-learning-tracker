import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { addIsoLocalDays, isoLocalDateAtTimezone } from "@/lib/local-date";
import { createFixtureHeatmapAdapter } from "./fixture-adapter";
import { desktopHeatmapQuery, type HeatmapSkill } from "./domain";
import { HeatmapCalendar } from "./heatmap-calendar";

function isoDateDaysAgo(days: number): string {
  return addIsoLocalDays(isoLocalDateAtTimezone(new Date(), "UTC"), -days);
}

const skills: HeatmapSkill[] = [
  { id: "guitar", name: "Guitar", color: "#059669" },
  { id: "spanish", name: "Spanish", color: "#34D399" },
];
const now = () => new Date();
const adapter = createFixtureHeatmapAdapter({
  now,
  sessions: [
    { date: isoDateDaysAgo(1), durationMinutes: 20, skillId: "guitar" },
    { date: isoDateDaysAgo(2), durationMinutes: 40, skillId: "spanish" },
    { date: isoDateDaysAgo(4), durationMinutes: 75, skillId: "guitar" },
    { date: isoDateDaysAgo(8), durationMinutes: 60, skillId: "spanish" },
    { date: isoDateDaysAgo(12), durationMinutes: 120, skillId: "guitar" },
  ],
  skills,
  timezone: "UTC",
});
const query = desktopHeatmapQuery(now(), "UTC");
const result = await adapter.getDataset(query);
const dataset = result.ok ? result.value : undefined;
const emptyResult = await createFixtureHeatmapAdapter({
  now,
  sessions: [],
  skills,
  timezone: "UTC",
}).getDataset(query);
const emptyDataset = emptyResult.ok ? emptyResult.value : undefined;

const meta = {
  component: HeatmapCalendar,
  title: "Features/Heatmap/HeatmapCalendar",
} satisfies Meta<typeof HeatmapCalendar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Activity: Story = {
  args: { dataset, skills },
  parameters: { chromatic: { viewports: [375, 1440] } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("combobox", { name: "Filter practice activity by skill" }),
    ).toBeVisible();
  },
};
export const Empty: Story = {
  args: { dataset: emptyDataset, skills },
};
export const Loading: Story = { args: { isLoading: true, skills } };
export const Failure: Story = {
  args: {
    error: "Practice activity is unavailable. Try again later.",
    onRetry: () => undefined,
    skills,
  },
};
