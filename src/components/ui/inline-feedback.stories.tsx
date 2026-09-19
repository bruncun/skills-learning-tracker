import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { InlineFeedback } from "./inline-feedback";

const meta = { component: InlineFeedback, title: "UI/InlineFeedback" } satisfies Meta<
  typeof InlineFeedback
>;
export default meta;
type Story = StoryObj<typeof meta>;
const info = { children: "Your changes are saved." };
const success = { children: "Your sign-in link is sent.", severity: "success" as const };
const warning = { children: "This link expires soon.", severity: "warning" as const };
const error = { children: "We could not save your changes.", severity: "error" as const };

export const InfoLight: Story = { args: info, globals: { theme: "light" } };
export const InfoDark: Story = { args: info, globals: { theme: "dark" } };
export const SuccessLight: Story = { args: success, globals: { theme: "light" } };
export const SuccessDark: Story = { args: success, globals: { theme: "dark" } };
export const WarningLight: Story = { args: warning, globals: { theme: "light" } };
export const WarningDark: Story = { args: warning, globals: { theme: "dark" } };
export const ErrorLight: Story = { args: error, globals: { theme: "light" } };
export const ErrorDark: Story = { args: error, globals: { theme: "dark" } };
