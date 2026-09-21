"use client";

import { AlertDialog, Dialog } from "@base-ui/react";
import { useEffect, useRef, useState } from "react";
import { Button, InlineFeedback, SelectField, TextField } from "@/components/ui";
import { useFocusInvalidControl } from "@/hooks/use-focus-invalid-control";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { SKILL_COLORS, skillColorName } from "./skill-colors";
import {
  formatGoal,
  formatHours,
  SKILL_PALETTE,
  type CreateSkillInput,
  type SkillColor,
  type SkillWithSummary,
  type SkillsContract,
  type ValidationErrors,
  fieldErrorsFor,
  skillInputSchema,
} from "./domain";

type FormState = {
  name: string;
  color: SkillColor;
  goalType: "weekly" | "total";
  targetHours: string;
};
type InitialState = {
  deleting?: SkillWithSummary;
  editing?: SkillWithSummary | "new";
  error?: string;
  fieldErrors?: ValidationErrors;
  form?: Partial<FormState>;
  pendingOperation?: "save" | "delete";
};
const blankForm = (): FormState => ({
  name: "",
  color: SKILL_COLORS[0].value,
  goalType: "weekly",
  targetHours: "",
});
const fixtureAdapter = createFixtureSkillsAdapter();

function formFor(skill: SkillWithSummary | "new" | null): FormState {
  if (!skill || skill === "new") return blankForm();
  return {
    name: skill.name,
    color: skill.color,
    goalType: skill.goal?.type ?? "weekly",
    targetHours: skill.goal ? String(skill.goal.targetHours) : "",
  };
}

export function SkillsOverview({
  adapter = fixtureAdapter,
  initialState,
  title = "Skills",
}: Readonly<{ adapter?: SkillsContract; initialState?: InitialState; title?: string }>) {
  const [skills, setSkills] = useState<SkillWithSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SkillWithSummary | "new" | null>(
    initialState?.editing ?? null,
  );
  const [deleting, setDeleting] = useState<SkillWithSummary | null>(initialState?.deleting ?? null);
  const [form, setForm] = useState<FormState>(() => ({
    ...formFor(initialState?.editing ?? null),
    ...initialState?.form,
  }));
  const [error, setError] = useState<string | null>(initialState?.error ?? null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>(initialState?.fieldErrors ?? {});
  const [pendingOperation, setPendingOperation] = useState<"save" | "delete" | null>(
    initialState?.pendingOperation ?? null,
  );
  const colorButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const focusTarget = useRef<"name" | "goal" | "color" | null>(null);
  const load = async () => {
    setLoadError(null);
    setSkills(null);
    try {
      const response = await adapter.list();
      if (response.ok) setSkills(response.value);
      else setLoadError(response.message);
    } catch {
      setLoadError("Skills are unavailable. Try again later.");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  useFocusInvalidControl(fieldErrors, () => {
    const target = focusTarget.current;
    if (!target) return null;
    focusTarget.current = null;
    if (target === "name") return document.getElementById("skill-name");
    if (target === "goal") return document.getElementById("target-hours");
    return colorButtons.current.find(Boolean);
  });
  const begin = (skill: SkillWithSummary | "new") => {
    setEditing(skill);
    setError(null);
    setFieldErrors({});
    setForm(formFor(skill));
  };
  const chooseColor = (color: SkillColor, index: number) => {
    setForm((current) => ({ ...current, color }));
    requestAnimationFrame(() => colorButtons.current[index]?.focus());
  };
  const handleColorKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? SKILL_PALETTE.length - 1
          : (index +
              (event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1) +
              SKILL_PALETTE.length) %
            SKILL_PALETTE.length;
    chooseColor(SKILL_PALETTE[nextIndex], nextIndex);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const input: CreateSkillInput = {
      name: form.name,
      color: form.color,
      goal: form.targetHours
        ? { type: form.goalType, targetHours: Number(form.targetHours) }
        : null,
    };
    const parsed = skillInputSchema.safeParse(input);
    if (!parsed.success) {
      const errors = fieldErrorsFor(parsed.error);
      focusTarget.current = errors.name ? "name" : errors.goal ? "goal" : "color";
      setFieldErrors(errors);
      return;
    }
    setPendingOperation("save");
    try {
      const response =
        editing === "new"
          ? await adapter.create(parsed.data)
          : await adapter.update(editing!.id, parsed.data);
      if (!response.ok) {
        if (response.fieldErrors) {
          focusTarget.current = response.fieldErrors.name
            ? "name"
            : response.fieldErrors.goal
              ? "goal"
              : response.fieldErrors.color
                ? "color"
                : null;
          setFieldErrors(response.fieldErrors);
        } else setError(response.message);
        return;
      }
      await load();
      setEditing(null);
    } finally {
      setPendingOperation(null);
    }
  };
  const remove = async () => {
    if (!deleting) return;
    setError(null);
    setPendingOperation("delete");
    try {
      const response = await adapter.remove(deleting.id);
      if (!response.ok) {
        setError(response.message);
        return;
      }
      setDeleting(null);
      setEditing(null);
      await load();
    } finally {
      setPendingOperation(null);
    }
  };
  return (
    <section className="mx-auto max-w-page px-4 py-6 sm:px-5 sm:py-10" aria-label="Skills">
      <header className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold leading-[var(--leading-snug)]">
            {title}
          </h1>
        </div>
        <Button onClick={() => begin("new")}>Add skill</Button>
      </header>
      <div className="min-h-[143px]">
        {loadError ? (
          <div className="flex min-h-[143px] flex-col items-center justify-center gap-4 text-center">
            <p role="alert" className="m-0 text-[var(--color-error)]">
              {loadError}
            </p>
            <Button size="compact" variant="secondary" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : !skills ? (
          <p
            className="flex min-h-[143px] items-center justify-center text-center text-[var(--color-text-secondary)]"
            role="status"
          >
            Loading skills…
          </p>
        ) : skills.length === 0 ? (
          <p className="flex min-h-[143px] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-8 text-center text-[var(--color-text-secondary)]">
            Add your first skill to start tracking your practice.
          </p>
        ) : (
          <ul
            className="m-0 grid min-h-[143px] list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4"
            aria-label="Skill cards"
          >
            {skills.map((skill) => (
              <li
                className="relative rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 shadow-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md"
                key={skill.id}
              >
                <div className="grid min-h-10 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3">
                  <span
                    className="grid size-10 place-items-center rounded-[var(--radius-md)] font-bold text-white"
                    style={{ backgroundColor: skill.color }}
                    role="img"
                    aria-label={`${skill.name} color: ${skillColorName(skill.color)}`}
                  >
                    {skill.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <h2 className="truncate font-[family-name:var(--font-heading)] text-sm font-semibold leading-[var(--leading-normal)]">
                      {skill.name}
                    </h2>
                    <p className="m-0 text-sm text-[var(--color-text-secondary)]">
                      {formatGoal(skill.goal)}
                    </p>
                  </div>
                  <Button
                    className="min-h-8"
                    size="compact"
                    variant="ghost"
                    onClick={() => begin(skill)}
                  >
                    Edit
                  </Button>
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-2">
                  <div>
                    <dt className="text-xs text-[var(--color-text-secondary)]">Total</dt>
                    <dd className="mt-1 text-lg font-bold">
                      {formatHours(skill.summary.totalHours)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-text-secondary)]">Sessions</dt>
                    <dd className="mt-1 text-lg font-bold">{skill.summary.sessionCount}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--color-text-secondary)]">Streak</dt>
                    <dd className="mt-1 text-lg font-bold">{skill.summary.currentStreak}d</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog.Root
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 bg-black/42 backdrop-blur-[3px]" />
          <Dialog.Viewport className="pointer-events-none fixed inset-0 flex justify-stretch sm:justify-end">
            <Dialog.Popup className="pointer-events-auto flex w-full flex-col overflow-auto bg-[var(--color-surface)] p-6 shadow-lg sm:w-[min(100%,30rem)]">
              <Dialog.Title className="font-[family-name:var(--font-heading)] text-xl font-semibold leading-[var(--leading-normal)]">
                {editing === "new" ? "Add a skill" : "Edit skill"}
              </Dialog.Title>
              <Dialog.Description className="sr-only">Edit skill details.</Dialog.Description>
              {pendingOperation === "save" && (
                <p className="sr-only" role="status">
                  Saving skill…
                </p>
              )}
              <form className="mt-5 grid gap-4" id="skill-editor" noValidate onSubmit={save}>
                {error && <InlineFeedback severity="error">{error}</InlineFeedback>}
                <TextField
                  autoFocus
                  id="skill-name"
                  label="Skill name"
                  required
                  error={fieldErrors.name}
                  maxLength={80}
                  placeholder="e.g. Spanish, Guitar, React"
                  value={form.name}
                  onChange={(event) => {
                    setFieldErrors((current) => ({ ...current, name: undefined }));
                    setForm({ ...form, name: event.target.value });
                  }}
                />
                <div>
                  <p
                    className="mb-2 text-base font-medium text-[var(--color-text-primary)]"
                    id="skill-color-label"
                  >
                    Color
                  </p>
                  <div
                    aria-labelledby="skill-color-label"
                    className="flex flex-wrap gap-2"
                    role="radiogroup"
                  >
                    {SKILL_COLORS.map(({ name, value: color }, index) => (
                      <button
                        aria-checked={form.color === color}
                        aria-label={name}
                        className={`size-7 rounded-full p-0 outline-offset-4 focus-visible:outline-[3px] focus-visible:outline-[var(--color-text-primary)] ${
                          form.color === color
                            ? "outline-[3px] outline-[var(--color-text-primary)]"
                            : ""
                        }`}
                        key={color}
                        onClick={() => chooseColor(color, index)}
                        onKeyDown={(event) => handleColorKey(event, index)}
                        ref={(element) => {
                          colorButtons.current[index] = element;
                        }}
                        role="radio"
                        style={{ backgroundColor: color }}
                        tabIndex={form.color === color ? 0 : -1}
                        type="button"
                      />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <TextField
                    id="target-hours"
                    label="Goal"
                    error={fieldErrors.goal}
                    placeholder="Hours"
                    type="number"
                    min="0.25"
                    max={form.goalType === "weekly" ? "168" : "10000"}
                    step="0.25"
                    value={form.targetHours}
                    onChange={(event) => {
                      setFieldErrors((current) => ({ ...current, goal: undefined }));
                      setForm({ ...form, targetHours: event.target.value });
                    }}
                  />
                  <SelectField
                    id="goal-type"
                    label="Period"
                    value={form.goalType}
                    onChange={(event) => {
                      setFieldErrors((current) => ({ ...current, goal: undefined }));
                      setForm({ ...form, goalType: event.target.value as FormState["goalType"] });
                    }}
                  >
                    <option value="weekly">Per week</option>
                    <option value="total">Total hours</option>
                  </SelectField>
                </div>
              </form>
              <div className="mt-auto flex flex-col items-stretch gap-3 pt-5 sm:flex-row sm:items-center sm:justify-end">
                <div className="order-1 flex justify-end gap-3 sm:order-2">
                  <Dialog.Close
                    render={
                      <Button disabled={pendingOperation === "save"} variant="ghost">
                        Cancel
                      </Button>
                    }
                  />
                  <Button disabled={pendingOperation === "save"} type="submit" form="skill-editor">
                    {pendingOperation === "save" ? "Saving…" : "Save"}
                  </Button>
                </div>
                {editing !== "new" && editing && (
                  <Button
                    className="order-2 w-full sm:order-1 sm:mr-auto sm:w-auto"
                    variant="destructive"
                    type="button"
                    disabled={pendingOperation === "save"}
                    onClick={() => setDeleting(editing)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
      <AlertDialog.Root
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 bg-black/42 backdrop-blur-[3px]" />
          <AlertDialog.Viewport className="pointer-events-none fixed inset-0 flex justify-center">
            <AlertDialog.Popup className="pointer-events-auto m-4 h-fit w-[min(100%,30rem)] self-center overflow-auto rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-lg">
              <AlertDialog.Title className="truncate font-[family-name:var(--font-heading)] text-xl font-semibold leading-[var(--leading-normal)]">
                Delete {deleting?.name}?
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-3 text-[var(--color-text-secondary)]">
                This will remove the skill and its associated sessions. This cannot be undone.
              </AlertDialog.Description>
              {error && <InlineFeedback severity="error">{error}</InlineFeedback>}
              {pendingOperation === "delete" && (
                <p className="sr-only" role="status">
                  Deleting skill…
                </p>
              )}
              <div className="mt-5 flex justify-end gap-3 pt-5">
                <AlertDialog.Close
                  render={
                    <Button disabled={pendingOperation === "delete"} variant="ghost">
                      Cancel
                    </Button>
                  }
                />
                <Button
                  disabled={pendingOperation === "delete"}
                  variant="destructive"
                  onClick={() => void remove()}
                >
                  {pendingOperation === "delete" ? "Deleting…" : "Delete skill"}
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
