import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "./button";
import { DashboardSection } from "./dashboard-section";

const meta = { component: DashboardSection, title: "UI/DashboardSection" } satisfies Meta<
  typeof DashboardSection
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = {
  args: {
    action: <Button size="compact">Add skill</Button>,
    children: <p className="text-[var(--color-text-secondary)]">Section content</p>,
    title: "Skills",
  },
};
