import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { BrandLockup } from "@/components/brand-lockup/brand-lockup";
import { TopBar } from "@/components/top-bar/top-bar";
import { createFixtureSessionsAdapter } from "@/features/sessions/fixture-adapter";
import { SessionsView } from "@/features/sessions/sessions-view";
import type { Skill } from "@/features/skills/domain";

import { SessionTimerProvider, TimerWidget, useSessionTimer } from "./session-timer";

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
    <>
      <TopBar
        action={<TimerWidget />}
        brand={<BrandLockup compactOnMobile />}
        endContent={
          <>
            <a className="text-sm font-semibold text-[var(--color-text-primary)]" href="/sign-in">
              Sign in
            </a>
            <span
              aria-label="Guest user"
              className="grid size-11 place-items-center rounded-full bg-[var(--color-bg-tertiary)] font-semibold text-[var(--color-text-secondary)]"
            >
              ?
            </span>
          </>
        }
      />
      <div className="mx-auto max-w-3xl p-4">
        <SessionsView
          contract={createFixtureSessionsAdapter({ initialSessions: [] })}
          defaultContext={{ today: "2026-09-22" }}
          skills={skills}
          timerDraft={draft}
        />
      </div>
    </>
  );
}

const meta = {
  component: TimerWidget,
  title: "Features/Timer/TopBarWidget",
} satisfies Meta<typeof TimerWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  render: () => (
    <SessionTimerProvider>
      <TimerStoryContent />
    </SessionTimerProvider>
  ),
  parameters: { chromatic: { viewports: [375, 1440] } },
};

export const Running: Story = {
  render: () => (
    <SessionTimerProvider
      initialState={{ status: "running", elapsedMs: 61_000, startedAt: performance.now() }}
    >
      <TimerStoryContent />
    </SessionTimerProvider>
  ),
};

export const Paused: Story = {
  render: () => (
    <SessionTimerProvider initialState={{ status: "paused", elapsedMs: 125_000, startedAt: null }}>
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
    await userEvent.click(canvas.getByRole("button", { name: "Start timer" }));
    await expect(canvas.getByRole("button", { name: "Pause timer" })).toBeVisible();
    await expect(canvas.getByRole("timer")).toBeVisible();
    const closeWhileRunning = new Event("beforeunload", { cancelable: true });
    canvasElement.ownerDocument.defaultView?.dispatchEvent(closeWhileRunning);
    await expect(closeWhileRunning.defaultPrevented).toBe(true);
    await userEvent.click(canvas.getByRole("button", { name: "Pause timer" }));
    await expect(canvas.getByText("Timer paused")).toBeInTheDocument();
    const closeWhilePaused = new Event("beforeunload", { cancelable: true });
    canvasElement.ownerDocument.defaultView?.dispatchEvent(closeWhilePaused);
    await expect(closeWhilePaused.defaultPrevented).toBe(true);
    await userEvent.click(canvas.getByRole("button", { name: "Resume timer" }));
    await userEvent.click(canvas.getByRole("button", { name: "Stop timer and log session" }));
    await expect(page.getByRole("dialog", { name: "Log session" })).toBeVisible();
    await expect(page.getByLabelText("Skill *")).toHaveValue("");
    await userEvent.selectOptions(page.getByLabelText("Skill *"), "skill-2");
    await expect(page.getByLabelText("Duration *")).toHaveValue("1");
    await userEvent.clear(page.getByLabelText("Duration *"));
    await userEvent.type(page.getByLabelText("Duration *"), "15");
    await expect(page.getByLabelText("Duration *")).toHaveValue("15");
  },
};
