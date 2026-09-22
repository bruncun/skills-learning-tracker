"use client";

import { Dialog } from "@base-ui/react";
import { Flame, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  ConfirmationDialog,
  EditorDrawer,
  InlineFeedback,
  ListState,
  OptionalFieldGroup,
  SelectField,
  TextField,
} from "@/components/ui";
import { useFocusInvalidControl } from "@/hooks/use-focus-invalid-control";
import { useResourceEditorState } from "@/hooks/use-resource-editor-state";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import { SKILL_COLORS, skillColorName } from "./skill-colors";
import {
  goalProgress,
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

const streakIconTones: Record<SkillWithSummary["summary"]["streakStatus"], string> = {
  active: "text-[var(--color-accent-hover)] dark:text-[var(--color-accent)]",
  "at-risk": "text-amber-800 dark:text-amber-300",
  broken: "text-[var(--color-text-secondary)]",
  none: "text-[var(--color-text-secondary)]",
};

function ProgressRing({
  goal,
  color,
  summary,
  skillName,
}: Readonly<{
  goal: SkillWithSummary["goal"];
  color: string;
  summary: SkillWithSummary["summary"];
  skillName: string;
}>) {
  const progress = goalProgress(summary, goal);
  const fill = Math.min(Math.max(progress.value ?? 0, 0), 1) * 100;
  const circumference = 2 * Math.PI * 22;
  return (
    <div
      aria-label={`${skillName}: ${progress.copy}`}
      aria-valuemax={goal?.targetHours}
      aria-valuemin={0}
      aria-valuenow={
        goal ? (goal.type === "weekly" ? summary.weekHours : summary.totalHours) : undefined
      }
      className="relative grid size-14 shrink-0 place-items-center"
      role="progressbar"
    >
      <svg aria-hidden="true" className="absolute inset-0 size-full -rotate-90" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          fill="none"
          r="22"
          stroke="var(--color-bg-tertiary)"
          strokeWidth="6"
        />
        {goal ? (
          <circle
            cx="28"
            cy="28"
            fill="none"
            r="22"
            stroke={color}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - fill / 100)}
            strokeLinecap="round"
            strokeWidth="6"
          />
        ) : null}
      </svg>
      <span
        aria-hidden="true"
        className="relative grid size-10 place-items-center rounded-full bg-[var(--color-surface)] text-xs font-bold text-[#0A0E0C]"
      >
        {goal ? `${Math.round((progress.value ?? 0) * 100)}%` : "—"}
      </span>
    </div>
  );
}

function compactGoalCopy(skill: SkillWithSummary): string {
  if (!skill.goal) return "No goal";
  const current = skill.goal.type === "weekly" ? skill.summary.weekHours : skill.summary.totalHours;
  return skill.goal.type === "weekly"
    ? `${formatHours(current)} / ${formatHours(skill.goal.targetHours)} wk`
    : `${Math.round((current / skill.goal.targetHours) * 100)}% of ${formatHours(skill.goal.targetHours)}`;
}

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
  celebrateSkillIds,
  initialState,
  onSkillsChange,
  refreshSkillIds,
  refreshKey,
  title = "Skills",
}: Readonly<{
  adapter?: SkillsContract;
  celebrateSkillIds?: string[];
  initialState?: InitialState;
  onSkillsChange?: (skills: SkillWithSummary[]) => void;
  refreshKey?: number;
  refreshSkillIds?: string[];
  title?: string;
}>) {
  const [skills, setSkills] = useState<SkillWithSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {
    begin: beginEditor,
    clearFeedback,
    deleting,
    editing,
    error,
    fieldErrors,
    form,
    pendingOperation,
    setDeleting,
    setEditing,
    setError,
    setFieldErrors,
    setForm,
    setPendingOperation,
  } = useResourceEditorState<SkillWithSummary, FormState, ValidationErrors>({
    deleting: initialState?.deleting,
    editing: initialState?.editing,
    error: initialState?.error,
    fieldErrors: initialState?.fieldErrors,
    form: { ...formFor(initialState?.editing ?? null), ...initialState?.form },
    pendingOperation: initialState?.pendingOperation,
  });
  const [goalExpanded, setGoalExpanded] = useState(
    Boolean(
      initialState?.form?.targetHours ||
      (initialState?.editing !== "new" && initialState?.editing?.goal) ||
      initialState?.fieldErrors?.goal,
    ),
  );
  const colorButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const focusTarget = useRef<"name" | "goal" | "color" | null>(null);
  const load = async (preserveVisibleSkills = false, skillIds?: string[]) => {
    setLoadError(null);
    if (!preserveVisibleSkills) setSkills(null);
    try {
      const response = await adapter.list(skillIds);
      if (response.ok) {
        const nextSkills = skillIds
          ? (skills ?? []).map(
              (skill) => response.value.find((updated) => updated.id === skill.id) ?? skill,
            )
          : response.value;
        setSkills(nextSkills);
        onSkillsChange?.(nextSkills);
      } else setLoadError(response.message);
    } catch {
      setLoadError("Skills are unavailable. Try again later.");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (refreshKey !== undefined && skills !== null) void load(true, refreshSkillIds);
  }, [refreshKey]);
  useFocusInvalidControl(fieldErrors, () => {
    const target = focusTarget.current;
    if (!target) return null;
    focusTarget.current = null;
    if (target === "name") return document.getElementById("skill-name");
    if (target === "goal") return document.getElementById("target-hours");
    return colorButtons.current.find(Boolean);
  });
  const begin = (skill: SkillWithSummary | "new") => {
    beginEditor(skill, formFor(skill));
    setGoalExpanded(skill !== "new" && Boolean(skill.goal));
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
    clearFeedback();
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
    <section
      aria-label="Skills"
      className="min-h-[143px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-5"
    >
      <header className="mb-6 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="font-[family-name:var(--font-heading)] text-2xl font-bold leading-[var(--leading-snug)]">
            {title}
          </h2>
          {skills ? (
            <p className="m-0 text-base text-[var(--color-text-secondary)]">
              {skills.length} tracked
            </p>
          ) : null}
        </div>
        <Button onClick={() => begin("new")}>Add skill</Button>
      </header>
      <div>
        {loadError || !skills || skills.length === 0 ? (
          <ListState
            emptyMessage="Add your first skill to start tracking your practice."
            error={loadError}
            loadingLabel={!skills ? "Loading skills…" : undefined}
            onRetry={() => void load()}
          />
        ) : (
          <ul
            className="m-0 grid min-h-[143px] list-none grid-cols-1 gap-x-14 gap-y-5 p-0 sm:grid-cols-2 lg:grid-cols-4"
            aria-label="Skills"
          >
            {skills.map((skill) => (
              <li
                className="relative grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)_3.5rem] items-center gap-3"
                key={skill.id}
              >
                <span
                  className="grid size-11 place-items-center rounded-[var(--radius-md)] font-bold text-white"
                  style={{ backgroundColor: skill.color }}
                  role="img"
                  aria-label={`${skill.name} color: ${skillColorName(skill.color)}`}
                >
                  {skill.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="relative min-w-0 -top-0.75">
                  <div className="relative inline-flex min-h-6 max-w-full items-baseline gap-1.5 pr-10">
                    <h2 className="truncate font-[family-name:var(--font-heading)] text-base font-semibold leading-[var(--leading-normal)]">
                      {skill.name}
                    </h2>
                    {(() => {
                      return (
                        <span className="flex shrink-0 items-center gap-0.5 text-sm font-medium">
                          <Flame
                            aria-hidden="true"
                            className={
                              celebrateSkillIds?.includes(skill.id)
                                ? `motion-safe:animate-pulse ${streakIconTones[skill.summary.streakStatus]}`
                                : streakIconTones[skill.summary.streakStatus]
                            }
                            size={15}
                          />
                          {skill.summary.currentStreak > 0 ? (
                            <span className={streakIconTones[skill.summary.streakStatus]}>
                              {skill.summary.currentStreak}d
                            </span>
                          ) : null}
                          <span className="sr-only">
                            {skill.summary.currentStreak > 0
                              ? `${skill.summary.currentStreak} day streak`
                              : "No active streak"}
                            , status: {skill.summary.streakStatus}
                          </span>
                        </span>
                      );
                    })()}
                    <Button
                      className="absolute -top-1.75 right-0 min-h-6 min-w-6 p-1 opacity-70 hover:opacity-100"
                      size="compact"
                      variant="ghost"
                      aria-label={`Edit ${skill.name}`}
                      onClick={() => begin(skill)}
                    >
                      <Pencil aria-hidden="true" size={14} />
                    </Button>
                  </div>
                  <p className="m-0 mt-0.5 flex items-baseline gap-1 text-2xl font-bold leading-none tracking-tight">
                    <span>{formatHours(skill.summary.totalHours).slice(0, -1)}</span>
                    <span className="text-sm font-medium tracking-normal text-[var(--color-text-secondary)]">
                      hrs
                    </span>
                  </p>
                  <p className="m-0 mt-1 truncate text-sm text-[var(--color-text-secondary)]">
                    <span aria-hidden="true">{compactGoalCopy(skill)}</span>
                    <span className="sr-only">{goalProgress(skill.summary, skill.goal).copy}</span>
                  </p>
                </div>
                <div className="justify-self-end">
                  <ProgressRing
                    color={skill.color}
                    goal={skill.goal}
                    skillName={skill.name}
                    summary={skill.summary}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <EditorDrawer
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={editing === "new" ? "Add a skill" : "Edit skill"}
        description={<span className="sr-only">Edit skill details.</span>}
        footer={
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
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
        }
      >
        <>
          {pendingOperation === "save" && (
            <p className="sr-only" role="status">
              Saving skill…
            </p>
          )}
          <form className="grid gap-4" id="skill-editor" noValidate onSubmit={save}>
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
            <OptionalFieldGroup
              error={fieldErrors.goal}
              expanded={goalExpanded}
              label="goal (optional)"
              onExpandedChange={setGoalExpanded}
            >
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
                  accessibleName="Goal period"
                  id="goal-type"
                  labelPresentation="no-label"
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
            </OptionalFieldGroup>
          </form>
        </>
      </EditorDrawer>
      <ConfirmationDialog
        confirmLabel="Delete skill"
        description="This will remove the skill and its associated sessions. This cannot be undone."
        error={error}
        open={deleting !== null}
        pending={pendingOperation === "delete"}
        title={`Delete ${deleting?.name ?? "skill"}?`}
        onConfirm={() => void remove()}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      />
    </section>
  );
}
