import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import type { SkillWithSummary } from "./domain";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { SkillsOverview } from "./skills-overview";

const fixedNow = () => new Date("2026-03-19T12:00:00Z");
const spanish: SkillWithSummary = {
  id: "skill-1",
  name: "Spanish",
  color: "#059669",
  goal: { type: "weekly", targetHours: 5 },
  createdAt: "2025-11-01T10:00:00Z",
  summary: { totalHours: 9.42, sessionCount: 14, currentStreak: 8 },
};
type FixtureOptions = Parameters<typeof createFixtureSkillsAdapter>[0];
type InitialState = NonNullable<Parameters<typeof SkillsOverview>[0]["initialState"]>;

const renderSkills = (options?: FixtureOptions, initialState?: InitialState) => (
  <SkillsOverview
    adapter={createFixtureSkillsAdapter({ now: fixedNow, ...options })}
    initialState={initialState}
  />
);
const interactionProof = { chromatic: { disableSnapshot: true } };

const meta = {
  component: SkillsOverview,
  title: "Features/Skills/SkillsOverview",
} satisfies Meta<typeof SkillsOverview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  render: () => renderSkills(),
  parameters: {
    chromatic: {
      modes: { dark: { globals: { theme: "dark" } } },
      viewports: [375, 1440],
    },
  },
};

export const Empty: Story = {
  render: () => renderSkills({ initialSkills: [], initialSessions: [] }),
};

export const Loading: Story = {
  render: () => renderSkills({ pendingList: true }),
};

export const ListFailure: Story = {
  render: () => renderSkills({ failList: true }),
};

export const AddForm: Story = {
  render: () => renderSkills(undefined, { editing: "new" }),
};

export const EditForm: Story = {
  render: () => renderSkills(undefined, { editing: spanish }),
};

export const DuplicateName: Story = {
  render: () =>
    renderSkills(undefined, {
      editing: "new",
      fieldErrors: { name: "A skill with this name already exists." },
      form: { name: "TypeScript" },
    }),
};

export const MutationFailure: Story = {
  render: () =>
    renderSkills(
      { failMutations: true },
      {
        editing: "new",
        error: "We could not save your change. Try again.",
        form: { name: "Drawing" },
      },
    ),
};

export const DeleteConfirmation: Story = {
  render: () => renderSkills(undefined, { deleting: spanish }),
};

export const PendingSave: Story = {
  render: () =>
    renderSkills(undefined, {
      editing: "new",
      form: { name: "Drawing" },
      pendingOperation: "save",
    }),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(page.getByRole("status")).toHaveTextContent("Saving skill…");
    await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
  },
};

export const PendingDelete: Story = {
  render: () => renderSkills(undefined, { deleting: spanish, pendingOperation: "delete" }),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(page.getByRole("status")).toHaveTextContent("Deleting skill…");
    await expect(page.getByRole("button", { name: "Deleting…" })).toBeDisabled();
  },
};

export const RetryList: Story = {
  render: () => renderSkills({ failListCount: 1 }),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Skills are unavailable. Try again later.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(canvas.getByRole("heading", { name: "Skills" })).toBeVisible();
  },
};

export const SubmitNewSkill: Story = {
  render: () => renderSkills(),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    const emerald = page.getByRole("radio", { name: "Emerald" });
    await userEvent.click(emerald);
    await userEvent.keyboard("{ArrowRight}");
    const violet = page.getByRole("radio", { name: "Violet" });
    await expect(violet).toHaveAttribute("aria-checked", "true");
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await expect(violet).toHaveFocus();
    await userEvent.type(page.getByLabelText("Skill name *"), "Drawing");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("heading", { name: "Drawing" })).toBeVisible();
  },
};

export const SubmitEditedSkill: Story = {
  render: () => renderSkills(),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    const name = page.getByLabelText("Skill name *");
    await userEvent.clear(name);
    await userEvent.type(name, "Spanish conversation");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("heading", { name: "Spanish conversation" })).toBeVisible();
  },
};

export const SubmitDuplicateName: Story = {
  render: () => renderSkills(),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    const name = page.getByLabelText("Skill name *");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(name).toHaveFocus();
    await userEvent.type(name, "TypeScript");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(page.getByText("A skill with this name already exists.")).toBeVisible();
  },
};

export const SubmitMutationFailure: Story = {
  render: () => renderSkills({ failMutations: true }),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add skill" }));
    await userEvent.type(page.getByLabelText("Skill name *"), "Drawing");
    await userEvent.click(page.getByRole("button", { name: "Save" }));
    await expect(page.getByText("We could not save your change. Try again.")).toBeVisible();
  },
};

export const ConfirmDelete: Story = {
  render: () => renderSkills(),
  parameters: interactionProof,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    await userEvent.click(page.getByRole("button", { name: "Delete" }));
    await userEvent.click(page.getByRole("button", { name: "Delete skill" }));
    await expect(canvas.queryByRole("heading", { name: "Spanish" })).not.toBeInTheDocument();
  },
};
