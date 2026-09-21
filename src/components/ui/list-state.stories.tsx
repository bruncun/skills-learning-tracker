import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ListState } from "./list-state";

const meta = { component: ListState, title: "UI/ListState" } satisfies Meta<typeof ListState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    emptyMessage: "No sessions yet.",
    error: null,
    onRetry: () => undefined,
  },
};

export const Loading: Story = {
  args: {
    emptyMessage: "No sessions yet.",
    error: null,
    loadingLabel: "Loading items…",
    onRetry: () => undefined,
  },
};

export const Failure: Story = {
  args: {
    emptyMessage: "No sessions yet.",
    error: "Sessions are unavailable. Try again.",
    loadingLabel: undefined,
    onRetry: () => undefined,
  },
};
