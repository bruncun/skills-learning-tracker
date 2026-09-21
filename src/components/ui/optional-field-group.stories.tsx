import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { OptionalFieldGroup } from "./optional-field-group";
import { TextField } from "./text-field";

const meta = { component: OptionalFieldGroup, title: "UI/OptionalFieldGroup" } satisfies Meta<
  typeof OptionalFieldGroup
>;
export default meta;
type Story = StoryObj<typeof meta>;

function OptionalFieldStory({ error }: Readonly<{ error?: string }>) {
  const [expanded, setExpanded] = useState(false);
  return (
    <OptionalFieldGroup
      error={error}
      expanded={expanded}
      label="notes (optional)"
      onExpandedChange={setExpanded}
    >
      <TextField id="story-notes" label="Notes" />
    </OptionalFieldGroup>
  );
}

const args = {
  children: <TextField id="optional-field-story" label="Notes" />,
  expanded: false,
  label: "notes (optional)",
  onExpandedChange: () => undefined,
};

export const Closed: Story = { args, render: () => <OptionalFieldStory /> };
export const ErrorExpanded: Story = {
  args: { ...args, error: "Notes must be 2,000 characters or fewer." },
  render: () => <OptionalFieldStory error="Notes must be 2,000 characters or fewer." />,
};
