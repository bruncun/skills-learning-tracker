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
const defaultArgs = { children, id: "level", label: "Level" };
const errorArgs = {
  args: { children, error: "Select a level.", id: "level-error", label: "Level" },
};
const disabledArgs = {
  args: { children, disabled: true, id: "level-disabled", label: "Level" },
};

export const DefaultLight: Story = { args: defaultArgs, globals: { theme: "light" } };
export const DefaultDark: Story = { args: defaultArgs, globals: { theme: "dark" } };
export const ErrorLight: Story = { ...errorArgs, globals: { theme: "light" } };
export const ErrorDark: Story = { ...errorArgs, globals: { theme: "dark" } };
export const DisabledLight: Story = { ...disabledArgs, globals: { theme: "light" } };
export const DisabledDark: Story = { ...disabledArgs, globals: { theme: "dark" } };
