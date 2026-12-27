// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Skill } from "@/lib/data";
import { toDay } from "@/lib/dates";
import { AuthForm } from "./auth-form";
import { SessionDialog } from "./session-dialog";
import { SkillDialog } from "./skill-dialog";

const skill = (id: string, name: string): Skill => ({
  id,
  name,
  color: "#059669",
  goal_type: null,
  goal_hours: null,
  created_at: "2026-01-01",
});
const skills = [skill("guitar", "Guitar"), skill("spanish", "Spanish")];

afterEach(cleanup);

describe("logging a session", () => {
  function open(props: Partial<React.ComponentProps<typeof SessionDialog>> = {}) {
    const onSave = vi.fn(async () => true);
    const onClose = vi.fn();
    render(<SessionDialog skills={skills} onSave={onSave} onClose={onClose} {...props} />);
    return { onSave, onClose, user: userEvent.setup() };
  }

  it("saves the skill, typed time and note, dated today", async () => {
    const { onSave, onClose, user } = open();
    await user.click(screen.getByLabelText("Spanish"));
    await user.type(screen.getByLabelText("How long?"), "1h 30m");
    await user.click(screen.getByRole("button", { name: "+ Add a note" }));
    await user.type(screen.getByLabelText("Notes"), "  Verbs  ");
    await user.click(screen.getByRole("button", { name: "Log 1h 30m" }));
    expect(onSave).toHaveBeenCalledWith({
      skill_id: "spanish",
      duration_minutes: 90,
      practiced_on: toDay(new Date()),
      notes: "Verbs",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("stays open and explains when the time can't be read", async () => {
    const { onSave, onClose, user } = open();
    await user.type(screen.getByLabelText("How long?"), "a while{Enter}");
    expect(screen.getByText(/Enter a time like/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("How long?"));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps what was typed when saving fails, and can try again", async () => {
    let answer: (saved: boolean) => void = () => {};
    const onSave = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const { onClose, user } = open({ onSave });
    await user.type(screen.getByLabelText("How long?"), "45{Enter}");
    await user.keyboard("{Enter}"); // a second press while saving must not log it twice
    expect(screen.getByRole("button", { name: "Saving…" })).toBeTruthy();
    expect(onSave).toHaveBeenCalledOnce();

    await act(async () => answer(false));
    expect(screen.getByRole("alert").textContent).toMatch(/^Couldn't save/);
    expect(screen.getByLabelText<HTMLInputElement>("How long?").value).toBe("45");
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Log 45m" }));
    expect(screen.getByRole("alert").textContent).toBe("");
    await act(async () => answer(true));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("leaves other dialogs alone when it was closed while saving", async () => {
    let answer: (saved: boolean) => void = () => {};
    const { onClose, user } = open({ onSave: () => new Promise<boolean>((resolve) => (answer = resolve)) });
    await user.type(screen.getByLabelText("How long?"), "45{Enter}");
    cleanup();
    await act(async () => answer(true));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("asks before deleting", async () => {
    const onDelete = vi.fn();
    const session = { id: "1", skill_id: "guitar", duration_minutes: 45, practiced_on: "2026-03-18", notes: null, created_at: "" };
    const { user } = open({ session, onDelete });
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Delete" })); // the one in the confirmation
    expect(onDelete).toHaveBeenCalledOnce();
  });
});

describe("adding a skill", () => {
  it("needs a name, then saves it with its goal", async () => {
    const onSave = vi.fn(async () => true);
    const user = userEvent.setup();
    render(<SkillDialog onSave={onSave} onClose={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Add skill" }));
    expect(screen.getByText("Give your skill a name.")).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("What are you learning?"), " Piano ");
    await user.click(screen.getByLabelText("Weekly"));
    await user.click(screen.getByRole("button", { name: "More hours" }));
    await user.click(screen.getByRole("button", { name: "Add skill" }));
    expect(onSave).toHaveBeenCalledWith({ name: "Piano", color: "#059669", goal_type: "weekly", goal_hours: 6 });
  });
});

describe("account forms", () => {
  function open(onSubmit: React.ComponentProps<typeof AuthForm>["onSubmit"]) {
    render(
      <AuthForm
        title="Create your account"
        intro=""
        submitLabel="Sign up"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
        ]}
        onSubmit={onSubmit}
      />,
    );
    return userEvent.setup();
  }

  it("checks the fields before sending anything", async () => {
    const onSubmit = vi.fn();
    const user = open(onSubmit);
    await user.type(screen.getByLabelText("Email"), "ana@example");
    await user.type(screen.getByLabelText("Password"), "short{Enter}");
    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
    expect(screen.getByText("Use at least 8 characters.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ["the server's reason when it refuses", Object.assign(new Error("Email already in use"), { status: 422 }), "Email already in use"],
    ["a connection message when it can't be reached", new TypeError("Failed to fetch"), "Couldn't reach the server. Check your connection and try again."],
  ])("shows %s", async (_, error, message) => {
    const user = open(() => Promise.reject(error));
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "long enough{Enter}");
    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Sign up" }).disabled).toBe(false);
  });
});
