import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { SkillsOverview } from "./skills-overview";

const fixedNow = () => new Date("2026-03-19T12:00:00Z");
const renderSkills = (options?: Parameters<typeof createFixtureSkillsAdapter>[0]) => (
  <SkillsOverview adapter={createFixtureSkillsAdapter({ now: fixedNow, ...options })} />
);
const interactionOnly = { chromatic: { disableSnapshot: true } };

const meta = {
  component: SkillsOverview,
  title: "Features/Skills/SkillsOverview",
} satisfies Meta<typeof SkillsOverview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  render: () => renderSkills(),
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const PopulatedDark: Story = {
  render: () => renderSkills(),
  globals: { theme: "dark" },
};

export const Empty: Story = {
  render: () => renderSkills({ initialSkills: [], initialSessions: [] }),
};

export const Loading: Story = {
  render: () => renderSkills({ pendingList: true }),
};

export const ListFailureAndRetry: Story = {
  render: () => renderSkills({ failListCount: 1 }),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Skills are unavailable. Try again later.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(canvas.getByRole("heading", { name: "Skills" })).toBeVisible();
  },
};

export const AddForm: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add skill" }));
    await expect(within(canvasElement.ownerDocument.body).getByText("Add a skill")).toBeVisible();
  },
};

export const EditForm: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getAllByRole("button", { name: "Edit" })[0]);
    await expect(within(canvasElement.ownerDocument.body).getByText("Edit skill")).toBeVisible();
  },
};

export const ValidationAndDuplicateName: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    const name = page.getByLabelText("Skill name *");
    await expect(name).toHaveFocus();
    await userEvent.type(name, "Spanish");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(page.getByText("A skill with this name already exists.")).toBeVisible();
  },
};

export const MutationFailure: Story = {
  render: () => renderSkills({ failMutations: true }),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    await userEvent.type(page.getByLabelText("Skill name *"), "Drawing");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(page.getByText("We could not save your change. Try again.")).toBeVisible();
  },
};

export const DeleteConfirmation: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    await userEvent.click(page.getByRole("button", { name: "Delete" }));
    await expect(page.getByText("Delete Spanish?")).toBeVisible();
  },
};

export const CreateAndEdit: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    await userEvent.type(page.getByLabelText("Skill name *"), "Drawing");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("heading", { name: "Drawing" })).toBeVisible();
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" }).at(-1)!);
    await userEvent.clear(page.getByLabelText("Skill name *"));
    await userEvent.type(page.getByLabelText("Skill name *"), "Sketching");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("heading", { name: "Sketching" })).toBeVisible();
  },
};

export const DeleteSkill: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    await userEvent.click(page.getByRole("button", { name: "Delete" }));
    await userEvent.click(page.getByRole("button", { name: "Delete skill" }));
    await expect(canvas.queryByRole("heading", { name: "Spanish" })).not.toBeInTheDocument();
  },
};

export const KeyboardColorNavigation: Story = {
  render: () => renderSkills(),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add skill" }));
    const emerald = page.getByRole("radio", { name: "Emerald" });
    await userEvent.click(emerald);
    await userEvent.keyboard("{ArrowRight}");
    const violet = page.getByRole("radio", { name: "Violet" });
    await expect(violet).toHaveAttribute("aria-checked", "true");
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await expect(violet).toHaveFocus();
  },
};

export const PendingSave: Story = {
  render: () => renderSkills({ pendingMutations: true }),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add skill" }));
    await userEvent.type(page.getByLabelText("Skill name *"), "Drawing");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(page.getByRole("status")).toHaveTextContent("Saving skill…");
  },
};

export const PendingDelete: Story = {
  render: () => renderSkills({ pendingMutations: true }),
  parameters: interactionOnly,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    await userEvent.click(page.getByRole("button", { name: "Delete" }));
    await userEvent.click(page.getByRole("button", { name: "Delete skill" }));
    await expect(page.getByRole("status")).toHaveTextContent("Deleting skill…");
  },
};
