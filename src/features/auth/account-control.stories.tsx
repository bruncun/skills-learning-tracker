import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { AccountControl } from "./account-control";

const meta = {
  component: AccountControl,
  title: "Features/Auth/AccountControl",
} satisfies Meta<typeof AccountControl>;
export default meta;
type Story = StoryObj<typeof meta>;

const args = {
  authenticatedEmail: "avery@example.com",
  signOutAction: async () => {},
};

export const Authenticated: Story = {
  args,
  globals: { theme: "light" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("Signed in as avery@example.com")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Sign out" })).toBeEnabled();
  },
};

export const PendingSignOut: Story = {
  args: { ...args, pending: true },
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Signing out…" })).toBeDisabled();
  },
};
