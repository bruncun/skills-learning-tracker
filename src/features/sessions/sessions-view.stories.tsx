import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import type { Skill } from "@/features/skills/domain";

import type { Session } from "./domain";
import { createFixtureSessionsAdapter } from "./fixture-adapter";
import { SessionsView } from "./sessions-view";

const skills: Skill[] = [
  {
    color: "#059669",
    createdAt: "2026-01-01T12:00:00Z",
    goal: null,
    id: "skill-1",
    name: "Spanish",
  },
  {
    color: "#8B5CF6",
    createdAt: "2026-01-02T12:00:00Z",
    goal: null,
    id: "skill-2",
    name: "Guitar",
  },
];

const fixedContext = { today: "2026-03-19", timezone: "America/New_York" };
const recent: Session[] = [
  {
    createdAt: "2026-03-19T12:00:00Z",
    durationMinutes: 45,
    id: "session-1",
    notes: "Worked through a difficult conversation exercise.",
    practiceDate: "2026-03-19",
    skillId: "skill-1",
    updatedAt: "2026-03-19T12:00:00Z",
  },
  {
    createdAt: "2026-03-18T12:00:00Z",
    durationMinutes: 90,
    id: "session-2",
    notes: null,
    practiceDate: "2026-03-18",
    skillId: "skill-2",
    updatedAt: "2026-03-18T12:00:00Z",
  },
];

const renderSessions = (
  options?: Parameters<typeof createFixtureSessionsAdapter>[0],
  initialState?: NonNullable<Parameters<typeof SessionsView>[0]["initialState"]>,
  suppliedSkills = skills,
) => (
  <SessionsView
    contract={createFixtureSessionsAdapter({ initialSessions: recent, ...options })}
    defaultContext={fixedContext}
    initialState={initialState}
    skills={suppliedSkills}
  />
);

const meta = {
  args: {
    contract: createFixtureSessionsAdapter({ initialSessions: recent }),
    defaultContext: fixedContext,
    skills,
  },
  component: SessionsView,
  title: "Features/Sessions/SessionsView",
} satisfies Meta<typeof SessionsView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RecentSessions: Story = {
  render: () => renderSessions(),
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const EmptyHistory: Story = {
  render: () => renderSessions({ initialSessions: [] }),
};

export const Loading: Story = {
  render: () => renderSessions({ pendingList: true }),
};

export const ListFailure: Story = {
  render: () => renderSessions({ failList: true }),
};

export const NewSessionWithNotes: Story = {
  render: () => renderSessions(undefined, { editing: "new", notesExpanded: true }),
};

export const DurationAndDateErrors: Story = {
  render: () =>
    renderSessions(undefined, {
      editing: "new",
      fieldErrors: {
        duration: "Enter a positive duration, for example 45, 1h 30m, or 1.5.",
        practiceDate: "Choose today or an earlier date.",
      },
      form: { duration: "0", practiceDate: "2026-03-20" },
    }),
};

export const LongDurationWarning: Story = {
  render: () => renderSessions(undefined, { editing: "new", form: { duration: "8.5" } }),
};

export const PendingSave: Story = {
  render: () =>
    renderSessions(undefined, {
      editing: "new",
      form: { duration: "45" },
      pendingOperation: "save",
    }),
};

export const SaveFailure: Story = {
  render: () =>
    renderSessions(
      { failMutations: true },
      {
        editing: "new",
        error: "We could not save your session. Try again.",
        form: { duration: "45" },
      },
    ),
};

export const EditSession: Story = {
  render: () => renderSessions(undefined, { editing: recent[0], notesExpanded: true }),
};

export const DeleteConfirmation: Story = {
  render: () => renderSessions(undefined, { deleting: recent[0] }),
};

export const KeyboardSaveAndDelete: Story = {
  render: () => renderSessions(),
  parameters: { chromatic: { disableSnapshot: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Log session" }));
    const duration = page.getByLabelText("Duration *");
    await userEvent.click(page.getByRole("button", { name: "45m" }));
    await expect(duration).toHaveValue("45");
    await userEvent.click(page.getByRole("button", { name: "Add notes (optional)" }));
    await userEvent.type(page.getByLabelText("Notes"), "Focused pronunciation.");
    await userEvent.click(page.getByRole("button", { name: "Save session" }));
    await expect(canvas.getByText("Focused pronunciation.")).toBeVisible();
    await userEvent.click(canvas.getAllByRole("button", { name: /Edit .* session/ })[0]);
    await userEvent.click(page.getByRole("button", { name: "Delete" }));
    await userEvent.click(page.getByRole("button", { name: "Delete session" }));
    await expect(
      page.queryByRole("dialog", { name: "Delete this session?" }),
    ).not.toBeInTheDocument();
  },
};
