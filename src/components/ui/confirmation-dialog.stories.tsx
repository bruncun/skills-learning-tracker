import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ConfirmationDialog } from "./confirmation-dialog";

const meta = { component: ConfirmationDialog, title: "UI/ConfirmationDialog" } satisfies Meta<
  typeof ConfirmationDialog
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    confirmLabel: "Delete skill",
    description: "This will remove the skill and its associated sessions.",
    error: null,
    onConfirm: () => undefined,
    onOpenChange: () => undefined,
    open: true,
    pending: false,
    title: "Delete Spanish?",
  },
};

export const PendingError: Story = {
  args: {
    ...Default.args,
    error: "We could not delete this skill. Try again.",
    pending: true,
  },
};
