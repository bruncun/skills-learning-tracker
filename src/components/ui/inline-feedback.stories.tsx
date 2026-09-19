import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { InlineFeedback } from "./inline-feedback";

const meta = { component: InlineFeedback, title: "UI/InlineFeedback" } satisfies Meta<
  typeof InlineFeedback
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Info: Story = { args: { children: "Your changes are saved." } };
export const Success: Story = {
  args: { children: "Your sign-in link is sent.", severity: "success" },
};
export const Warning: Story = {
  args: { children: "This link expires soon.", severity: "warning" },
};
export const Error: Story = {
  args: { children: "We could not save your changes.", severity: "error" },
};
