// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toDay } from "@/lib/dates";
import { aSession, aSkill } from "@/lib/fixtures";
import { AuthForm } from "./auth-form";
import { SessionDialog } from "./session-dialog";
import { SkillDialog } from "./skill-dialog";

const skills = [aSkill({ id: "guitar", name: "Guitar" }), aSkill({ id: "spanish", name: "Spanish" })];

afterEach(cleanup);

describe("logging a session", () => {
  function open(props: Partial<React.ComponentProps<typeof SessionDialog>> = {}) {
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(<SessionDialog skills={skills} onSave={onSave} onClose={onClose} {...props} />);
    return { onSave, onClose, user: userEvent.setup() };
  }

  it("saves the skill, typed time and note, dated today", async () => {
    const { onSave, onClose, user } = open();
    await user.click(screen.getByLabelText("Spanish"));
    await user.type(screen.getByLabelText("How long?"), "1h 30m");
    await user.type(screen.getByLabelText("Note"), "  Verbs  ");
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

  it("asks the chosen skill's question, but not about a session that has a note", async () => {
    const questions = { guitar: "How were the scales?", spanish: "Which words stuck?" };
    const { user } = open({ questions });
    expect(screen.getByLabelText("Note: How were the scales?")).toBeTruthy();
    await user.click(screen.getByLabelText("Spanish"));
    expect(screen.getByLabelText("Note: Which words stuck?")).toBeTruthy();
    cleanup();
    open({ questions, session: aSession({ skill_id: "guitar", notes: "Scales" }) });
    expect(screen.getByLabelText<HTMLTextAreaElement>("Note").value).toBe("Scales");
  });

  it("asks before deleting", async () => {
    const onDelete = vi.fn();
    const session = aSession({ skill_id: "guitar" });
    const { user } = open({ session, onDelete });
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Delete" })); // the one in the confirmation
    expect(onDelete).toHaveBeenCalledOnce();
  });
});

describe("adding a skill", () => {
  it("needs a name, then saves it with its goal", async () => {
    const onSave = vi.fn();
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
    ["the server's reason when it refuses", async () => ({ error: "Email already in use" }), "Email already in use"],
    ["a connection message when it can't be reached", () => Promise.reject(new TypeError("Failed to fetch")), "Couldn't reach the server. Check your connection and try again."],
  ])("shows %s, and keeps what was typed", async (_, onSubmit, message) => {
    const user = open(onSubmit);
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "long enough{Enter}");
    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Sign up" }).disabled).toBe(false);
    expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe("ana@example.com");
  });
});
