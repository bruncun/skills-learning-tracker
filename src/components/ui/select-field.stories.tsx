import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SelectField } from "./select-field";

const meta = { component: SelectField, title: "UI/SelectField" } satisfies Meta<typeof SelectField>;
export default meta;
type Story = StoryObj<typeof meta>;

const children = (
  <>
    <option>Beginner</option>
    <option>Intermediate</option>
  </>
);
export const Default: Story = { args: { children, id: "level", label: "Level" } };
export const Error: Story = {
  args: { children, error: "Select a level.", id: "level-error", label: "Level" },
};
export const Disabled: Story = {
  args: { children, disabled: true, id: "level-disabled", label: "Level" },
};
