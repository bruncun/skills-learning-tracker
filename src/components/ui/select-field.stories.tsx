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
const noLabelArgs = {
  args: {
    accessibleName: "Experience level",
    children,
    id: "level-no-label",
    labelPresentation: "no-label" as const,
  },
};
const noLabelErrorArgs = {
  args: {
    accessibleName: "Experience level",
    children,
    error: "Select a level.",
    id: "level-no-label-error",
    labelPresentation: "no-label" as const,
  },
};
const noLabelDisabledArgs = {
  args: {
    accessibleName: "Experience level",
    children,
    disabled: true,
    id: "level-no-label-disabled",
    labelPresentation: "no-label" as const,
  },
};

export const DefaultLight: Story = { args: defaultArgs, globals: { theme: "light" } };
export const DefaultDark: Story = { args: defaultArgs, globals: { theme: "dark" } };
export const ErrorLight: Story = { ...errorArgs, globals: { theme: "light" } };
export const ErrorDark: Story = { ...errorArgs, globals: { theme: "dark" } };
export const DisabledLight: Story = { ...disabledArgs, globals: { theme: "light" } };
export const DisabledDark: Story = { ...disabledArgs, globals: { theme: "dark" } };
export const NoLabelLight: Story = { ...noLabelArgs, globals: { theme: "light" } };
export const NoLabelDark: Story = { ...noLabelArgs, globals: { theme: "dark" } };
export const NoLabelErrorLight: Story = { ...noLabelErrorArgs, globals: { theme: "light" } };
export const NoLabelErrorDark: Story = { ...noLabelErrorArgs, globals: { theme: "dark" } };
export const NoLabelDisabledLight: Story = {
  ...noLabelDisabledArgs,
  globals: { theme: "light" },
};
export const NoLabelDisabledDark: Story = {
  ...noLabelDisabledArgs,
  globals: { theme: "dark" },
};
