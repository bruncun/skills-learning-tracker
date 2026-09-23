import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { SessionsView } from "@/features/sessions/sessions-view";
import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import type { Skill } from "@/features/skills/domain";

import {
  SessionTimer,
  SessionTimerProvider,
  TimerIndicator,
  useSessionTimer,
} from "./session-timer";

const skills: Skill[] = [
  {
    id: "skill-1",
    name: "Spanish",
    color: "#059669",
    goal: null,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "skill-2",
    name: "Guitar",
    color: "#8B5CF6",
    goal: null,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

function TimerStoryContent() {
  const { draft } = useSessionTimer();
  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4">
      <div className="flex justify-end">
        <TimerIndicator />
      </div>
      <SessionTimer skills={skills} />
      <SessionsView
        contract={createFixtureSessionsAdapter({ initialSessions: [] })}
        defaultContext={{ today: "2026-09-22" }}
        skills={skills}
        timerDraft={draft}
      />
    </div>
  );
}

const meta = {
  component: SessionTimer,
  title: "Features/Timer/SessionTimer",
} satisfies Meta<typeof SessionTimer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  args: { skills },
  render: () => (
    <SessionTimerProvider>
      <TimerStoryContent />
    </SessionTimerProvider>
  ),
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const Running: Story = {
  args: { skills },
  render: () => (
    <SessionTimerProvider
      initialState={{
        status: "running",
        skillId: "skill-1",
        elapsedMs: 61_000,
        startedAt: performance.now(),
      }}
    >
      <TimerStoryContent />
    </SessionTimerProvider>
  ),
};

export const Paused: Story = {
  args: { skills },
  render: () => (
    <SessionTimerProvider
      initialState={{ status: "paused", skillId: "skill-2", elapsedMs: 125_000, startedAt: null }}
    >
      <TimerStoryContent />
    </SessionTimerProvider>
  ),
};

export const StopToLog: Story = {
  ...Idle,
  parameters: { chromatic: { disableSnapshot: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.selectOptions(canvas.getByLabelText("Skill to practise"), "skill-2");
    await userEvent.click(canvas.getByRole("button", { name: "Start timer" }));
    await expect(canvas.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: /running timer/ })).toBeVisible();
    const closeWhileRunning = new Event("beforeunload", { cancelable: true });
    canvasElement.ownerDocument.defaultView?.dispatchEvent(closeWhileRunning);
    await expect(closeWhileRunning.defaultPrevented).toBe(true);
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
    await expect(canvas.getByText("Timer paused")).toBeInTheDocument();
    const closeWhilePaused = new Event("beforeunload", { cancelable: true });
    canvasElement.ownerDocument.defaultView?.dispatchEvent(closeWhilePaused);
    await expect(closeWhilePaused.defaultPrevented).toBe(false);
    await userEvent.click(canvas.getByRole("button", { name: "Resume" }));
    await userEvent.click(canvas.getByRole("button", { name: "Stop and log" }));
    await expect(page.getByRole("dialog", { name: "Log session" })).toBeVisible();
    await expect(page.getByLabelText("Skill *")).toHaveValue("skill-2");
    await expect(page.getByLabelText("Duration *")).toHaveValue("1");
    await userEvent.clear(page.getByLabelText("Duration *"));
    await userEvent.type(page.getByLabelText("Duration *"), "15");
    await expect(page.getByLabelText("Duration *")).toHaveValue("15");
  },
};
