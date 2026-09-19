"use client";

import { AlertDialog, Dialog } from "@base-ui/react";
import { Flame } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, SelectField, TextField } from "@/components/ui";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import {
  formatGoal,
  formatHours,
  SKILL_PALETTE,
  type CreateSkillInput,
  type SkillColor,
  type SkillWithSummary,
  type ValidationErrors,
  validateSkillInput,
} from "./domain";

type FormState = {
  name: string;
  color: SkillColor;
  goalType: "weekly" | "total";
  targetHours: string;
};
const blankForm = (): FormState => ({
  name: "",
  color: SKILL_PALETTE[0],
  goalType: "weekly",
  targetHours: "",
});
const adapter = createFixtureSkillsAdapter();
const colorNames: Record<SkillColor, string> = {
  "#059669": "Emerald",
  "#8B5CF6": "Violet",
  "#3178C6": "Blue",
  "#EF4444": "Red",
  "#F97316": "Orange",
  "#EC4899": "Pink",
  "#0EA5E9": "Sky blue",
  "#EAB308": "Amber",
};

export function SkillsOverview() {
  const [skills, setSkills] = useState<SkillWithSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SkillWithSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<SkillWithSummary | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const colorButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const load = async () => {
    const response = await adapter.list();
    if (response.ok) setSkills(response.value);
    else setLoadError(response.message);
  };
  useEffect(() => {
    void load();
  }, []);
  const begin = (skill: SkillWithSummary | "new") => {
    setEditing(skill);
    setError(null);
    setFieldErrors({});
    setForm(
      skill === "new"
        ? blankForm()
        : {
            name: skill.name,
            color: skill.color,
            goalType: skill.goal?.type ?? "weekly",
            targetHours: skill.goal ? String(skill.goal.targetHours) : "",
          },
    );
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
    const errors = validateSkillInput(input);
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    const response =
      editing === "new" ? await adapter.create(input) : await adapter.update(editing!.id, input);
    if (!response.ok) {
      setError(response.message);
      return;
    }
    await load();
    setEditing(null);
  };
  const remove = async () => {
    if (!deleting) return;
    const response = await adapter.remove(deleting.id);
    if (!response.ok) {
      setError(response.message);
      return;
    }
    setDeleting(null);
    setEditing(null);
    await load();
  };
  if (loadError)
    return (
      <section className="skills-page" aria-label="Skills">
        <p role="alert">{loadError}</p>
        <button onClick={() => void load()}>Try again</button>
      </section>
    );
  if (!skills)
    return (
      <section className="skills-page" aria-label="Skills" aria-busy="true">
        <p>Loading skills…</p>
      </section>
    );
  return (
    <section className="skills-page" aria-label="Skills">
      <header className="skills-header">
        <div>
          <h1>Skills</h1>
        </div>
        <Button onClick={() => begin("new")}>Add skill</Button>
      </header>
      {skills.length === 0 ? (
        <p className="empty">Add your first skill to start tracking your practice.</p>
      ) : (
        <ul className="skills-grid" aria-label="Skill cards">
          {skills.map((skill) => {
            const progress = skill.goal
              ? Math.min(100, Math.round((skill.summary.totalHours / skill.goal.targetHours) * 100))
              : null;
            return (
              <li className="skill-card" key={skill.id}>
                <div className="skill-card__heading">
                  <span
                    className="skill-color"
                    style={{ backgroundColor: skill.color }}
                    role="img"
                    aria-label={`${skill.name} color ${skill.color}`}
                  >
                    {skill.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <h2>{skill.name}</h2>
                    <p>{formatGoal(skill.goal)}</p>
                  </div>
                  <Button size="compact" variant="ghost" onClick={() => begin(skill)}>
                    Edit
                  </Button>
                </div>
                <div className="skill-card__summary">
                  <dl>
                    <div>
                      <dt>Total</dt>
                      <dd>{formatHours(skill.summary.totalHours)}</dd>
                    </div>
                    <div>
                      <dt>Sessions</dt>
                      <dd>{skill.summary.sessionCount}</dd>
                    </div>
                    <div>
                      <dt>Streak</dt>
                      <dd className="skill-streak">
                        <Flame aria-hidden="true" size={16} /> {skill.summary.currentStreak}d
                      </dd>
                    </div>
                  </dl>
                  {progress !== null && (
                    <div
                      className="skill-progress"
                      role="img"
                      aria-label={`${skill.name} goal progress: ${progress}%`}
                    >
                      <svg aria-hidden="true" viewBox="0 0 36 36">
                        <circle className="skill-progress__track" cx="18" cy="18" r="15.5" />
                        <circle
                          className="skill-progress__value"
                          cx="18"
                          cy="18"
                          r="15.5"
                          pathLength="100"
                          stroke={skill.color}
                          strokeDasharray={`${progress} ${100 - progress}`}
                        />
                      </svg>
                      <span>{progress}%</span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog.Root
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="overlay" />
          <Dialog.Viewport className="dialog-viewport">
            <Dialog.Popup className="side-panel">
              <Dialog.Title>{editing === "new" ? "Add a skill" : "Edit skill"}</Dialog.Title>
              <Dialog.Description className="sr-only">Edit skill details.</Dialog.Description>
              <form id="skill-editor" onSubmit={save}>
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
                <div className="color-field">
                  <p id="skill-color-label">Color</p>
                  <div aria-labelledby="skill-color-label" className="palette" role="radiogroup">
                    {SKILL_PALETTE.map((color) => (
                      <button
                        aria-checked={form.color === color}
                        aria-label={colorNames[color]}
                        className="color-option"
                        key={color}
                        onClick={() => chooseColor(color, SKILL_PALETTE.indexOf(color))}
                        onKeyDown={(event) => handleColorKey(event, SKILL_PALETTE.indexOf(color))}
                        ref={(element) => {
                          colorButtons.current[SKILL_PALETTE.indexOf(color)] = element;
                        }}
                        role="radio"
                        style={{ backgroundColor: color }}
                        tabIndex={form.color === color ? 0 : -1}
                        type="button"
                      />
                    ))}
                  </div>
                </div>
                <fieldset className="goal-fields">
                  <TextField
                    id="target-hours"
                    label="Goal"
                    placeholder="Hours"
                    type="number"
                    min="0.25"
                    max="10000"
                    step="0.25"
                    value={form.targetHours}
                    onChange={(event) => setForm({ ...form, targetHours: event.target.value })}
                  />
                  <SelectField
                    id="goal-type"
                    label="Period"
                    value={form.goalType}
                    onChange={(event) =>
                      setForm({ ...form, goalType: event.target.value as FormState["goalType"] })
                    }
                  >
                    <option value="weekly">Per week</option>
                    <option value="total">Total hours</option>
                  </SelectField>
                </fieldset>
                {error && <p role="alert">{error}</p>}
              </form>
              <div className="editor-footer">
                {editing !== "new" && editing && (
                  <Button variant="destructive" type="button" onClick={() => setDeleting(editing)}>
                    Delete
                  </Button>
                )}
                <div className="actions">
                  <Dialog.Close render={<Button variant="ghost">Cancel</Button>} />
                  <Button type="submit" form="skill-editor">
                    Save
                  </Button>
                </div>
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
          <AlertDialog.Backdrop className="overlay" />
          <AlertDialog.Viewport className="dialog-viewport confirm-viewport">
            <AlertDialog.Popup className="confirm">
              <AlertDialog.Title>Delete {deleting?.name}?</AlertDialog.Title>
              <AlertDialog.Description>
                This will remove the skill and its associated sessions. This cannot be undone.
              </AlertDialog.Description>
              <div className="actions">
                <AlertDialog.Close render={<Button variant="ghost">Cancel</Button>} />
                <Button variant="destructive" onClick={() => void remove()}>
                  Delete skill
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
