import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TextField } from "./text-field";

const meta = { component: TextField, title: "UI/TextField" } satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { id: "name", label: "Name" } };
export const HintAndRequired: Story = {
  args: {
    hint: "We only use this to sign you in.",
    id: "email",
    label: "Email address",
    required: true,
  },
};
export const Error: Story = {
  args: { error: "Enter a valid email address.", id: "email-error", label: "Email address" },
};
export const Disabled: Story = {
  args: { disabled: true, id: "disabled", label: "Email address", value: "me@example.com" },
};
